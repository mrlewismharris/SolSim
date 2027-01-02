import { gstime } from "satellite.js";
import { Vector3 } from "three";
import { isStarlink } from "./starlink.js";

export function earthPoint(geo) {
  return new Vector3().setFromSphericalCoords(
    6371 + geo.height, Math.PI / 2 - geo.latitude, Math.PI / 2 + geo.longitude,
  );
}

// Cheap circular estimates with secular nodal drift for the broad search.
// Only the shortlist needs full SGP4 propagation. These are candidate optical
// paths, not measured traffic or a reconstruction of SpaceX routing.
function candidate(item) {
  const omm = typeof item.tle === "object" ? item.tle : null;
  const [, a, b] = omm ? [] : item.tle.split("\n");
  const rad = Math.PI / 180;
  const epoch = omm ? Date.parse(omm.EPOCH + "Z") : Date.UTC(2000 + Number(a.slice(18, 20)), 0, 1) +
    (Number(a.slice(20, 32)) - 1) * 86400000;
  const motion = (omm?.MEAN_MOTION ?? Number(b.slice(52, 63))) * Math.PI * 2;
  const radius = Math.cbrt(398600.44 / (motion / 86400) ** 2);
  const inclination = (omm?.INCLINATION ?? Number(b.slice(8, 16))) * rad;
  const cos = Math.cos(inclination);
  const j2 = 1.5 * .00108263 * (6378 / radius) ** 2 * motion;
  return {
    item, epoch, radius, cos, sin: Math.sin(inclination),
    node: (omm?.RA_OF_ASC_NODE ?? Number(b.slice(17, 25))) * rad, drift: -j2 * cos,
    phase: omm ? (omm.ARG_OF_PERICENTER + omm.MEAN_ANOMALY) * rad : (Number(b.slice(34, 42)) + Number(b.slice(43, 51))) * rad,
    motion: motion + j2 * (5 * cos * cos - 1) / 2,
    year: omm ? Number(item.launch.slice(0, 4)) : 2000 + Number(a.slice(9, 11)),
  };
}
const peerLimit = 32;
let catalogue, candidates, shortlist, lastTime, lastId, lastRocket;
export function nearbyStarlinks(item, date, geo, items, orbit, train, rocket = false) {
  const source = earthPoint(geo);
  if (items !== catalogue) {
    catalogue = items;
    candidates = shortlist = null;
  }
  let peers = train;
  if (!peers) {
    if (!shortlist || lastId !== item.id || lastRocket !== rocket || Math.abs(+date - lastTime) >= 10000) {
      // During deployment the train already supplies every peer.
      candidates ??= Array.from(items.values()).filter(isStarlink).map(candidate);
      lastTime = +date;
      lastId = item.id;
      lastRocket = rocket;
      const theta = gstime(date);
      const year = date.getUTCFullYear();
      const ranked = [];
      for (const c of candidates) {
        if (c.item.id === item.id || year < c.year || (rocket && c.item.group === item.group)) continue;
        const days = (lastTime - c.epoch) / 86400000;
        const node = c.node + days * c.drift - theta;
        const u = c.phase + days * c.motion;
        const sinU = Math.sin(u), sinNode = Math.sin(node), cosNode = Math.cos(node);
        const x = Math.cos(u), y = sinU * c.cos;
        const dx = source.x - c.radius * (x * cosNode - y * sinNode);
        const dy = source.y - c.radius * sinU * c.sin;
        const dz = source.z + c.radius * (x * sinNode + y * cosNode);
        const distance = dx * dx + dy * dy + dz * dz;
        // Only the nearest 32 get propagated. Insert after ties to preserve
        // catalogue order without allocating and sorting thousands of rows.
        if (!Number.isFinite(distance) ||
            (ranked.length === peerLimit && distance >= ranked[peerLimit - 1].distance)) continue;
        let index = ranked.length;
        while (index && ranked[index - 1].distance > distance) index--;
        ranked.splice(index, 0, { item: c.item, distance });
        if (ranked.length > peerLimit) ranked.pop();
      }
      shortlist = ranked.map(row => row.item);
    }
    peers = [];
    for (const other of shortlist) {
      const state = orbit(other, date);
      const flight = state.pos.flight;
      if (state.pos.absent || (flight && (flight.starship ? !flight.deployed : flight.t < flight.e.deploy))) continue;
      peers.push({ item: other, geo: state.geo });
    }
  }
  const links = [];
  for (const peer of peers) {
    const target = earthPoint(peer.geo);
    const delta = target.clone().sub(source);
    const distance = delta.length();
    if (!(distance > 0 && distance < 5000)) continue;
    // Restrict illustrative vehicle links to the local sky. Orbital
    // neighbours can still see each other below their local horizontal.
    if (rocket && source.dot(delta) <= 0) continue;
    const nearest = Math.max(0, Math.min(1, -source.dot(delta) / delta.lengthSq()));
    if (source.clone().addScaledVector(delta, nearest).length() < 6371) continue;
    links.push({ target, distance, name: peer.item.name });
  }
  return links.sort((a, b) => a.distance - b.distance).slice(0, 3);
}
