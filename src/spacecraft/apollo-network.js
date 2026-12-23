import { Vector3 } from "three";
import { events as e } from "./apollo-events.mjs";

// Apollo 11 Technical Air-to-Ground Voice Transcription, tapes 1–3, 66
// and 125. GET switches between named passes are approximate. The mobile
// ship positions are from the Apollo 11 Press Kit, MSFN section. Aircraft
// are shown schematically, never pinned to an invented ground position.
function station(name, lat, lon) {
  if (lat == null) return { name };
  const latitude = (lat * Math.PI) / 180,
    longitude = (lon * Math.PI) / 180;
  const up = new Vector3().setFromSphericalCoords(
    1,
    Math.PI / 2 - latitude,
    Math.PI / 2 + longitude,
  );
  return { name, latitude, longitude, up };
}
export const houston = station("Houston", 29.56, -95.09);
const goldstone = station("Goldstone", 35.34, -116.88);
const madrid = station("Madrid", 40.46, -4.17);
const honeysuckle = station("Honeysuckle", -35.58, 148.98);
const parkes = station("Parkes", -33, 148.26);
const deep = [goldstone, madrid, honeysuckle];
const bahama = station("Grand Bahama", 26.6, -78.36);
const vanguard = station("Vanguard", 25, -49);
const canary = station("Canary", 27.74, -15.6);
const tan = station("Tananarive", -19.01, 47.3);
const carnarvon = station("Carnarvon", -24.9, 113.72);
const aria4 = station("ARIA 4");
const bermuda = station("Bermuda", 32.35, -64.66);
const hawaii = station("Hawaii", 22.13, -159.67);
const redstone = station("Redstone", -2.25, 166.8);
const mercury = station("Mercury", 10, -175.2);
const hornet = station("USS Hornet", 13.3, -169.15);
const get = (h, m, s = 0) => h * 3600 + m * 60 + s;
// Where the two disagree, prefer two-way tracking events in the
// Apollo 11 Mission Report Supplement 10, sections 3.1–3.2 and 3.8–3.9.
// A named voice pass may overlap the active S-band tracking station.
const passes = [
  [0, station("MILA", 28.51, -80.69)],
  [get(0, 3), bahama],
  [get(0, 6, 1), bermuda, "Uplink interrupted"],
  [get(0, 6, 33), bermuda],
  [get(0, 11), vanguard],
  [get(0, 16), null],
  [get(0, 16, 30), canary],
  [get(0, 23, 37), null],
  [get(0, 37, 4), tan],
  [get(0, 43, 13), null],
  [get(0, 52, 15), carnarvon],
  [get(0, 58, 27), null],
  [get(0, 59, 33), honeysuckle],
  [get(1, 5, 35), null],
  [get(1, 29, 2), station("Guaymas", 27.96, -110.72)],
  [get(1, 32, 27), goldstone],
  [get(1, 33, 11), station("Texas", 27.66, -97.38)],
  [get(1, 43, 36), bahama],
  [get(1, 44, 26), vanguard],
  [get(1, 49, 19), null],
  [get(1, 50, 13), canary],
  [get(1, 55, 5), null],
  [get(2, 9, 18), tan],
  [get(2, 16, 23), null],
  [get(2, 25, 30), carnarvon],
  [get(2, 32, 20), aria4],
  [get(2, 37, 21), station("ARIA 3")],
  [get(2, 40, 20), redstone],
  [get(2, 46, 50), mercury, "Acquiring lock"],
  [get(2, 47, 40), mercury, "Intermittent"],
  [get(2, 48, 7), mercury],
  [get(2, 49, 46), hawaii, "Downlink only"],
  [get(2, 50, 10), hawaii],
  [get(3, 0), goldstone],
  [get(3, 19, 30), goldstone, "Antenna blocked"],
  [get(3, 24), goldstone],
  [get(4, 0), madrid, "Downlink only"],
  [get(4, 0, 20), madrid],
  [get(4, 1, 47), madrid, "Signal lost"],
  [get(4, 2, 6), madrid],
];
// Houston asked Collins to pass instructions while Eagle's high gain
// link was down. These are voice relays, not relayed LM telemetry.
const relays = [
  [18, 25, 19, 8],
  [22, 37, 23, 57],
  [28, 22, 28, 51],
  [33, 41, 34, 16],
].map(([m1, s1, m2, s2]) => [get(102, m1, s1), get(102, m2, s2)]);

// Houston TV selections relative to the 02:54 GMT "TV online" call
// on the Honeysuckle Net 2 and Alpha tape. Very brief cuts are omitted.
const pictures = [
  [0, goldstone],
  [102, honeysuckle],
  [285, goldstone],
  [339, honeysuckle],
  [410, goldstone],
  [533, parkes],
];
function elevation(site, point) {
  const ray = point.clone().addScaledVector(site.up, -6371);
  return ray.normalize().dot(site.up);
}

// Line-of-sight from each vehicle independently, including views past
// the limb from altitude. Lunar longitude zero faces Earth in apolloOrbit.
function shadowed({ lunarGeo, altitude }) {
  if (!lunarGeo) return false;
  const cosine = Math.cos(lunarGeo.latitude) * Math.cos(lunarGeo.longitude);
  return cosine < 0 && (1737.4 + altitude) ** 2 * (1 - cosine * cosine) < 1737.4 ** 2;
}

// The vehicles can still see one another when both are behind the Moon.
// Test the two horizon distances without implying that the radios are on.
function intervehicleSight(a, b) {
  const horizon = (v) => Math.sqrt(v.altitude * (3474.8 + v.altitude));
  return a.point.distanceTo(b.point) <= horizon(a) + horizon(b);
}

export function apolloLinks(flight) {
  const { t, point, columbia, eagle } = flight;
  const separate = t >= e.undock && t < e.redock;
  const eva = t >= e.porch && t < e.inside2;
  let receiver,
    loss = "",
    source = "Tracking log",
    tv;
  if (t < 0) {
    receiver = passes[0][1];
    source = "Prelaunch";
    if (t < e.arrive) loss = "Rollout";
  } else if (t < get(4, 3)) {
    const i = passes.findLastIndex(([start]) => t >= start);
    receiver = passes[i][1];
    const condition = passes[i][2];
    if (
      condition === "Downlink only" ||
      condition === "Intermittent" ||
      condition === "Uplink interrupted"
    )
      source = condition;
    else if (condition) loss = condition;
    if (!receiver) {
      loss = "Between passes";
      receiver = passes[i + 1][1];
    }
    if (t >= get(0, 16) && t < get(2, 40, 20)) source = "Voice passes · approx.";
  } else if (t >= get(195, 15, 3)) {
    receiver = hornet;
    source = "Recovery";
  } else if (t >= get(195, 3, 24)) {
    receiver = aria4;
    if (t < get(195, 6, 59)) loss = "Entry blackout";
    else if (t < get(195, 12, 31)) loss = "Awaiting reply";
    source = "Recovery";
  } else if (t >= get(154, 30) && t < get(154, 40, 58)) {
    receiver = goldstone;
    loss = "Antenna lock lost";
  } else if (
    (t >= get(10, 28) && t < e.tvEnd) ||
    (t >= e.tv3 && t < e.tv3End) ||
    (t >= e.tv4 && t < e.tv4End) ||
    (t >= e.tv6 && t < e.tv6End) ||
    (t >= e.tv7 && t < e.tv7End) ||
    (t >= e.tv8 && t < e.tv8End)
  ) {
    receiver = goldstone;
    source = "TV reception";
  } else {
    // A representative receiving station, not a claim of antenna lock.
    receiver = deep.reduce((a, b) => (elevation(a, point) >= elevation(b, point) ? a : b));
    source = "Est. coverage";
    if ((t >= e.pdi && t < e.touch + 60) || (t >= e.ascent && t < e.insert)) {
      receiver = madrid;
      source = "Tracking support";
    }
    if (elevation(receiver, point) < 0) loss = "Below horizon";
    if (t >= e.tvMoon && t < e.close) {
      // TV and the voice circuit do not necessarily use the same site.
      tv = pictures.findLast(([start]) => t >= e.tvMoon + start)[1];
    }
  }
  const relay = separate && relays.some(([a, b]) => t >= a && t < b);
  const path = (name, body) => ({
    name,
    body,
    loss: loss || (shadowed(body) ? "Lunar blackout" : ""),
  });
  const primary = path(
    separate ? (eagle ? "Columbia" : "Eagle") : t < e.detach ? "Apollo 11" : "Columbia",
    flight,
  );
  const other = separate ? path(eagle ? "Eagle" : "Columbia", eagle ?? columbia) : null;
  if (relay) (eagle ? other : primary).loss = "Voice via CSM";
  const tvRoute =
    tv && (tv === goldstone ? "Goldstone → Houston" : tv.name + " → Sydney → Intelsat → Houston");
  const vhf = separate && intervehicleSight(primary.body, other.body);
  return { receiver, primary, other, source, tv, tvRoute, relay, vhf, eva };
}
