import * as T from "three";
import { bake, plate, rod, texture, v } from "./griffin-hardware.js";
import { apolloPart } from "./apollo-inspection.js";
import { padDeparture, rolloutStart } from "./apollo-launch.mjs";

// Long runs of insulated aluminium siding. The 1969 walls predate the
// giant flag and emblems. Keep the fine vertical ribs in a mipmapped tile.
function aluminium() {
  const map = texture(512, 512, (c) => {
    c.fillStyle = "#d4d3ca";
    c.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 8) {
      c.fillStyle = x % 64 ? "#606c792f" : "#38445299";
      c.fillRect(x, 0, 2, 512);
      c.fillStyle = "#ffffffe0";
      c.fillRect(x + 2, 0, 1, 512);
      c.fillStyle = "#51462d12";
      c.fillRect(x, 0, 6, (x * 17) % 113);
    }
    c.fillStyle = "#46423e80";
    c.fillRect(0, 0, 512, 2);
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.04,
    roughness: 0.78,
  });
}

export function assemblyBuilding(
  parent,
  { steel, dark, ivory, concrete, deck, oxide },
  camera,
) {
  const site = new T.Group(),
    hall = new T.Group(),
    control = new T.Group();
  parent.add(site);
  site.add(hall, control);
  apolloPart(hall, "vab");
  apolloPart(control, "control");
  const siding = aluminium();
  function wall(x, y, z, w, h, d) {
    const { uv, position, normal } = plate(hall, x, y, z, w, h, d, siding)
      .geometry.attributes;
    for (let i = 0; i < uv.count; i++) {
      const u = normal.getX(i) ? position.getZ(i) + z : position.getX(i) + x;
      const t = normal.getY(i) ? position.getZ(i) + z : position.getY(i) + y;
      uv.setXY(i, u / 18, t / 15);
    }
  }

  // Local origin at the foot of the east rollout door. The high bay is
  // 518 ft across, with a 274 ft long low bay adjoining its south wall.
  plate(hall, -79, 80, -33.75, 134, 160, 135, dark);
  for (const s of [-1, 1]) {
    const x = -79 + s * 73;
    for (const z of [0, -67.5]) {
      const open = s === 1 && z === 0;
      // Inverted T opening. A recessed interior behind the open door
      // allows the side returns and work platforms to cast real shadows.
      wall(x, 149.5, z, 12, 21, 67.5);
      for (const t of [-1, 1]) {
        wall(x, 17.4, z + t * 28.45, 12, 34.8, 10.6);
        wall(x, 86.9, z + t * 22.65, 12, 104.2, 22.2);
        plate(hall, x + s * 6, 86.9, z + t * 11.8, 1.6, 104, 0.72, steel);
        plate(hall, x + s * 6, 17.4, z + t * 23.25, 1.6, 34.6, 0.7, steel);
        if (open) {
          for (let y = 38; y < 139; y += 9)
            plate(hall, x - 2, y, z + t * 10, 8, 0.7, 3, steel);
          plate(hall, x + 7, 17.4, z + t * 27, 1.5, 34.8, 7.4, ivory);
        }
      }
      if (!open) {
        for (let i = 0; i < 4; i++)
          wall(x + s * 5, 17.4, z + (i - 1.5) * 11.6, 1, 34.8, 11.48);
        for (let i = 0; i < 7; i++) {
          const y = 34.8 + (i * 104.2) / 7;
          plate(
            hall,
            x + s * (4 + i * 0.24),
            y + 7.45,
            z,
            1,
            14.8,
            23.1,
            steel,
          );
          plate(hall, x + s * 6, y, z, 1.5, 0.48, 24, ivory);
        }
      }
      plate(hall, x + s * 6, 139, z, 2, 1.2, 25, ivory);
    }
    const z = -33.75 + s * 67.5;
    // End caps start at the edge of the high bay, leaving the outer
    // cladding flush without doubling the wall at the corners.
    wall(-79, 80, z + s * 0.175, 158, 160, 0.35);
    for (let i = 0; i < 10; i++)
      plate(hall, -146.5 + 15 * i, 161.3, z - s * 6, 9, 2, 6, steel);
    // High-bay ventilation louvres and roof fascia.
    for (let i = 0; i < 15; i++) {
      const xVent = -149 + 10 * i;
      plate(hall, xVent, 151, z + s * 0.42, 7.7, 3.7, 0.48, dark);
      for (let j = 0; j < 4; j++)
        plate(
          hall,
          xVent,
          149.8 + 0.85 * j,
          z + s * 0.76,
          7.9,
          0.43,
          0.4,
          steel,
        );
    }
    for (const y of [7, 36, 68, 108, 140]) {
      plate(hall, -79, y, z + s * 0.4, 157.8, 0.65, 0.45, steel);
      plate(hall, x + s * 6, y, -33.75, 0.8, 0.65, 11, steel);
    }
  }
  plate(hall, -79, 160.2, -33.75, 159, 0.45, 136, ivory);
  wall(-79, 32, 75.675, 135, 64, 83.15);
  plate(hall, -79, 64.2, 75.5, 136, 0.6, 84, ivory);
  for (let i = 0; i < 8; i++) {
    const x = -138 + i * 16.8;
    plate(hall, x, 65.6, 79, 8, 2.4, 64, steel);
    plate(hall, x, 67, 79, 8.2, 0.4, 64, ivory);
    plate(hall, x, 9, 117.475, 11, 18, 0.45, steel);
  }
  // Concrete threshold and the twin crawlerway lanes.
  plate(hall, -15, 0.02, -10, 310, 0.2, 200, concrete);
  for (const z of [-12.5, 12.5]) plate(hall, 85, 0.17, z, 192, 0.1, 13, deck);

  // Four firing rooms facing the pads, with projecting sunshades and
  // the enclosed footbridge back to the assembly building.
  plate(control, 14, 11, 73, 52, 4, 4, ivory);
  for (const x of [0, 16, 32]) plate(control, x, 4.5, 73, 1.5, 9, 3.5, steel);
  plate(control, 14, 11, 73, 51.8, 1.6, 4.2, dark);
  plate(control, 64, 9, 94, 52, 18, 108, ivory);
  for (const y of [4, 8, 17.9]) plate(control, 64, y, 94, 53, 0.5, 109, steel);
  for (let i = 0; i < 4; i++) {
    const z = 53.5 + i * 27;
    plate(control, 90, 12.4, z, 1, 6.3, 25.5, dark);
    for (let j = 0; j < 13; j++)
      plate(control, 91, 12.4, z - 12 + 2 * j, 2, 6.6, 0.21, ivory);
    plate(control, 92, 15.75, z, 5, 0.4, 26.9, ivory);
    plate(control, 59, 19, z, 20, 2, 16, steel);
  }
  for (const z of [-97, 29])
    rod(hall, v(-5, 160, z), v(-5, 168, z), 0.24, oxide, 0.09);
  bake(hall);
  bake(control);

  // Project a fixed Earth point into the same moving basis as the stack.
  // The replay starts with the crawler already clear of the east doors.
  const [lat, lon] = rolloutStart;
  const anchor = v().setFromSphericalCoords(
    6371000,
    T.MathUtils.degToRad(90 - lat),
    T.MathUtils.degToRad(90 + lon),
  );
  anchor.addScaledVector(v(0, 1, 0).cross(anchor).normalize(), -110);
  const offset = v();
  const highBay = new T.Box3(v(-158, 0, -101.25), v(0, 160, 33.75));
  const line = new T.Ray(),
    hit = v();
  return ({ t, point, forward, up, right }) => {
    site.visible = t < padDeparture;
    if (!site.visible) return;
    offset.copy(anchor).addScaledVector(point, -1000);
    site.position.set(offset.dot(forward), offset.dot(up), offset.dot(right));
    // An orbit around the departing stack can put the eye inside or
    // behind the high bay. Cut it away only if it obscures the stack.
    if (camera && site.position.x > -600) {
      line.origin.copy(site.position).negate();
      parent.worldToLocal(line.direction.copy(camera.position));
      const range = line.direction.length();
      line.direction.normalize();
      if (
        line.intersectBox(highBay, hit) &&
        hit.distanceTo(line.origin) < range
      )
        site.visible = false;
    }
  };
}
