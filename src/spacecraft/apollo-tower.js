import * as T from "three";
import { bake, part, plate, rod, v, wire } from "./griffin-hardware.js";
import { events } from "./apollo-events.mjs";

const ft = 0.3048;
const roof = 380 * ft;
const smooth = T.MathUtils.smoothstep;

// A box section keeps the broad, flat highlights of painted structural steel.
function girder(parent, a, b, size, finish) {
  const axis = b.clone().sub(a);
  const beam = plate(parent, 0, 0, 0, size, axis.length(), size, finish);
  beam.position.lerpVectors(a, b, 0.5);
  beam.quaternion.setFromUnitVectors(v(0, 1, 0), axis.normalize());
}

// The first two bays are 30 ft high, then 20 ft up to the crane deck.
export function umbilicalTower(frame, finishes) {
  const { red, oxide, steel, ivory, dark, siding } = finishes;
  const tower = new T.Group();
  tower.position.x = -15.6;
  frame.add(tower);
  const shaft = 340 * ft;
  plate(tower, -2.4, shaft / 2, 0, 3.7, shaft, 5, oxide);
  for (let level = 0; level < 380; level += level < 60 ? 30 : 20) {
    const y = level * ft,
      h = (level < 60 ? 30 : 20) * ft;
    // Keep one continuous underside below the beams and post ends.
    plate(tower, 0, y + 0.06, 0, 10.7, 0.24, 10.7, dark);
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) {
        // Each post starts at the top of its foot, above the edge beams.
        const x = s * 4.8, z = t * 4.8;
        const top = Math.min(y + h, roof - 0.8);
        plate(tower, x, (y + 1.1 + top) / 2, z, 0.64, top - y - 1.1, 0.64, red);
        plate(tower, x, y + 0.64, z, 0.84, 0.92, 0.84, oxide);
      }
      // Split K bracing on the broad faces, alternating diagonals at the ends.
      const a = level % 40 ? 4.8 : -4.8;
      girder(tower, v(s * 4.8, y + 0.3, a), v(s * 4.8, y + h - 0.06, -a), 0.32, red);
      for (const t of [-1, 1])
        girder(
          tower,
          v(t * 4.8, y + 0.3, s * 4.8),
          v(0, y + h, s * 4.8),
          t < 0 ? 0.32 : 0.3,
          red,
        );
      plate(tower, 0, y + 0.28, s * 5.12, 10.6, 0.56, 0.36, red);
      plate(tower, s * 5.12, y + 0.28, 0, 0.36, 0.56, 9.88, red);
      for (const dy of [0.82, 1.32])
        plate(tower, 0, y + dy, s * 5.22, 10.5, 0.065, 0.065, red);
      for (let x = -5; x <= 5; x += 2)
        plate(tower, x, y + 0.9, s * 5.22, 0.07, 0.92, 0.07, red);
      // Pipe bands and recessed equipment cabinets behind the lattice.
      plate(tower, 2, y + 1.5, s * 3.25, 4.7, 0.17, 0.22, steel);
      plate(
        tower,
        -2,
        y + 1.55,
        s * 3.48,
        2.6,
        2.72,
        1.6,
        level % 60 ? oxide : siding,
      );
    }
  }
  for (let i = 0; i < 10; i++) {
    const x = 0.23 + (i % 5) * 0.85,
      z = i < 5 ? 3.73 : -3.73;
    rod(
      tower,
      v(x, 0, z),
      v(x, shaft, z),
      i % 3 ? 0.16 : 0.34,
      i % 2 ? steel : ivory,
    );
  }
  // Paired lift machinery rooms, turntable and hammerhead. The long
  // jib parks away from Saturn V. Its outer hook radius is 85 feet.
  plate(tower, -1.3, shaft + 2.4, 0, 6, 4.8, 8, red);
  plate(tower, 0, roof - 0.4, 0, 11.6, 0.8, 11.6, red);
  rod(tower, v(0, roof, 0), v(0, roof + 1.35, 0), 3.6, oxide, 2.5, 24);
  const jib = new T.Group();
  tower.add(jib);
  jib.position.y = roof + 1.35;
  jib.rotation.y = 0.26;
  const reach = 85 * ft;
  for (const z of [-1.28, 1.28]) {
    for (const y of [0, 2.65])
      plate(jib, (10 - reach) / 2, y, z, 10 + reach, 0.26, 0.25, red);
    for (let i = 0; i < 16; i++) {
      const x = 10 - (i * (10 + reach)) / 16,
        y = (i % 2) * 2.65;
      girder(jib, v(x, y, z), v(x - (10 + reach) / 16, 2.65 - y, z), i % 2 ? 0.2 : 0.22, red);
      if (z > 0 && !(i % 2)) plate(jib, x, 2.65, 0, 0.18, 0.18, 2.6, oxide);
    }
    rod(jib, v(-22, 0, z * 0.4), v(-22, -3, z * 0.4), 0.042, dark);
  }
  plate(jib, -22, -3, 0, 0.53, 0.72, 1.3, dark);
  plate(jib, 6.7, 1.3, 0, 6, 3.2, 3.6, oxide);
  plate(jib, -2.1, 1.6, 0, 6.6, 3.25, 3.1, red);
  plate(jib, -4.4, -0.95, 0, 2.4, 1.9, 2.5, red);
  plate(jib, -4.8, -0.65, 0, 1.7, 0.75, 2.57, dark);
  rod(jib, v(0, 3, 0), v(0, 17.9, 0), 0.28, ivory, 0.08);
}

// Contact heights and radii in metres on the scaled SaturnV.glb.
// Arms 1–3 leave before ignition, 4–8 break away at first motion.
const stations = [
  [19.4, 5.32, -30],
  [38.3, 5.32, -19],
  [41.3, 5.32, -1800],
  [46, 5.32],
  [64, 5.32],
  [71.6, 4.2],
  [82.5, 3.55],
  [94.8, 2.15],
  [320 * ft, 1.95, -240],
];

export function serviceArms(mobile, frame, { red, oxide, ivory, steel, dark }) {
  const arms = stations.map(([y, radius], i) => {
    const arm = new T.Group();
    arm.name = "Swing arm " + (i + 1);
    arm.position.set(-9.35, y, -0.85);
    mobile.add(arm);
    const length = 9.35 - radius,
      crew = i === 8;
    // Keep the hinge bracket fixed to the tower, even between landings.
    plate(frame, -10.75, y + 0.6, -0.85, 2.9, 2.1, 2.24, oxide);
    // Neighbouring hinge brackets share uprights at the close stations.
    const low = y + 0.65 - Math.min(3.2, (y - (stations[i - 1]?.[0] ?? 0)) / 2);
    const high = y + 0.65 + Math.min(3.2, ((stations[i + 1]?.[0] ?? roof) - y) / 2);
    for (const z of [-2.14, 0.44])
      plate(frame, -10.8, (low + high) / 2, z, 0.48, high - low, 0.38, red);
    // Arms 8 and 9 swing on the same axis just 2.736 m apart.
    const pinTop = Math.min(2.15, (stations[i + 1]?.[0] ?? roof) - y - 0.8);
    rod(arm, v(0, -0.8, 0), v(0, pinTop, 0), 0.36, steel);
    // Terminate the deck and handrails inside the end fitting.
    const span = length - 0.12;
    plate(arm, span / 2, 0, 0, span, 0.25, 2.08, red);
    for (const z of [-0.96, 0.96]) {
      plate(arm, span / 2, 1.78, z, span, 0.21, 0.19, red);
      for (let j = 0; j < 4; j++) {
        const h = (j % 2) * 1.78;
        girder(
          arm,
          v((j * length) / 4, h, z),
          v(((j + 1) * length) / 4, 1.78 - h, z),
          j % 2 ? 0.13 : 0.14,
          red,
        );
      }
      rod(arm, v(0, 0.54, z), v(span, 0.54, z), 0.115, steel);
    }
    if (crew) {
      plate(arm, length - 1.5, 1.35, 0, 3, 2.7, 3.1, ivory);
      plate(arm, length - 1.5, 2.72, 0, 3.2, 0.16, 3.32, steel);
      plate(arm, length - 2.4, 1.72, 0, 0.64, 0.63, 3.14, dark);
    } else {
      plate(arm, length - 0.52, 0.78, 0, 1.04, 1.75, 2.28, oxide);
      for (const z of [-0.48, 0.48])
        wire(
          arm,
          [
            [0, 1.1, z],
            [length / 2, 1.2, z],
            [length - 1, 1.48, z],
            [length - 0.27, 0.94, z],
          ],
          i === 3 || i === 5 ? 0.26 : 0.16,
          ivory,
        );
    }
    return bake(arm);
  });
  return (t, crawl) => {
    arms.forEach((arm, i) => {
      const start = stations[i][2] ?? events.lift;
      let turn = 1.52 * smooth(t, start, start + (i < 3 ? 8 : 2.5));
      if (i === 8) {
        // The White Room travels folded, then parks at 12° during the count.
        if (crawl < 1) turn = 1.52;
        else
          turn = Math.max(
            turn,
            T.MathUtils.degToRad(12) * smooth(t, -2580, -2568),
          );
      }
      arm.rotation.y = turn;
    });
  };
}

// Camera 005 looks across the outboard face of the tail service mast.
// Local X points away from the stage, Y is height above the mobile launcher.
// The trestle stays bolted to the deck as the carrier swings into the hood.
function tailServiceMast(base, carrier, socketRadius, { steel, ivory, dark }) {
  const pin = 8.65,
    height = 4.02;
  const reach = pin - socketRadius;
  carrier.position.set(pin, height, 0);
  plate(base, 9.12, 0.15, 0, 2.56, 0.3, 2.13, dark);
  rod(base, v(pin, height, -0.59), v(pin, height, 0.59), 0.14, steel);
  for (const side of [-1, 1]) {
    const z = side * 0.7;
    // Plate cheeks with inset inspection doors and a ram in the open back.
    plate(base, 8.87, 2.1, z, 1.35, 3.74, 0.15, steel).rotation.z = 0.12;
    const door = new T.Group();
    door.position.set(8.9, 1.87, z + side * 0.08);
    door.rotation.z = 0.12;
    base.add(door);
    plate(door, 0, 0, 0, 0.74, 1.36, 0.06, dark, 0.03);
    plate(door, 0, 0, side * 0.04, 0.61, 1.23, 0.05, steel, 0.025);
    for (const y of [-0.48, 0.48])
      plate(door, 0.32, y, side * 0.06, 0.12, 0.14, 0.06, ivory);
    girder(base, v(10.1, 0.3, z), v(9.24, height, z), 0.12, ivory);
    rod(base, v(9.86, 0.3, z), v(9.19, 2.61, z), 0.124, dark);
    rod(base, v(9.19, 2.61, z), v(8.81, 3.92, z), 0.083, steel);
    for (const y of [0.48, 2.48]) {
      const x = 9.86 - (y - 0.3) * 0.29;
      rod(base, v(x, y, z), v(x - 0.018, y + 0.063, z), 0.14, steel);
    }
    plate(base, pin, 3.58, z, 1.44, 0.23, 0.23, ivory);
    rod(base, v(pin, height, z * 0.8), v(pin, height, z * 1.2), 0.26, steel);
    rod(base, v(pin, height, z * 1.2), v(pin, height, z * 1.26), 0.135, dark);
    for (const x of [pin - 0.54, pin + 0.54])
      rod(base, v(x, 3.58, z), v(x, 3.58, side * 0.85), 0.046, dark, 0.046, 6);

    // Three open bays. Keep the inward face clear for the rising connector.
    const levels = [3.58, 4.36, 5.69, 6.97];
    const corner = (sign, y) =>
      v(pin + sign * 0.59 - (y - height) * 0.065, y, z * 0.9);
    for (const sign of [-1, 1])
      girder(
        base,
        corner(sign, levels[0]),
        corner(sign, levels[3]),
        0.083,
        steel,
      );
    levels.forEach((y, i) => {
      const outer = corner(1, y),
        inner = corner(-1, y);
      girder(base, outer, inner, 0.067, steel);
      if (side === 1)
        girder(base, outer, v(outer.x, y, -outer.z), 0.063, steel);
      if (!i) return;
      girder(base, outer, corner(-1, levels[i - 1]), 0.059, steel);
      if (side === 1) {
        const lower = corner(1, levels[i - 1]);
        girder(base, outer, v(lower.x, lower.y, -lower.z), 0.059, steel);
      }
    });
  }
  // The arched blast shield has a dark open throat, rolled roof and end plates.
  const hood = new T.Group();
  base.add(hood);
  hood.position.set(8.46, 6.97, 0);
  const cheek = new T.Shape();
  cheek.moveTo(-0.72, 0);
  cheek.lineTo(0.73, 0);
  cheek.lineTo(0.68, 0.76);
  cheek.absarc(0, 0.76, 0.68, 0, Math.PI, false);
  cheek.closePath();
  for (const side of [-1, 1]) {
    part(
      hood,
      new T.ExtrudeGeometry(cheek, { depth: 0.065, bevelEnabled: false }),
      steel,
      0,
      0,
      side * 0.695 - 0.0325,
    );
    plate(hood, 0, 0, side * 0.7, 1.55, 0.09, 0.12, dark);
    rod(hood, v(0, 0.76, side * 0.72), v(0, 0.76, side * 0.76), 0.1, steel);
  }
  plate(hood, 0.7, 0.39, 0, 0.072, 0.82, 1.4, ivory);
  plate(hood, 0.74, 0.028, 0, 0.06, 0.065, 1.48, steel);
  const roof = new T.Shape();
  roof.absarc(0, 0.76, 0.77, 0, Math.PI, false);
  roof.absarc(0, 0.76, 0.68, Math.PI, 0, true);
  roof.closePath();
  part(
    hood,
    new T.ExtrudeGeometry(roof, { depth: 1.61, bevelEnabled: false }),
    ivory,
    0,
    0,
    -0.805,
  );
  for (const x of [-0.74, 0.74])
    rod(hood, v(x, 0.76, -0.81), v(x, 0.76, 0.81), 0.06, steel);
  plate(hood, -0.31, 1.54, 0, 0.13, 0.25, 0.12, steel);

  // The short counterweight and connector rotate together about the trunnions.
  plate(carrier, 0.23, 0, 0, 2.14, 0.32, 1.02, steel);
  plate(carrier, 1.29, -0.22, 0, 0.66, 0.8, 1.07, ivory, 0.06);
  plate(carrier, 1.29, -0.4, 0, 0.68, 0.43, 1.09, steel, 0.025);
  for (const z of [-0.38, 0.38]) {
    girder(carrier, v(0, 0.28, z), v(1.54, 0, z), 0.087, ivory);
    wire(
      carrier,
      [
        [0.23, -0.21, z],
        [-0.67, -0.26, z],
        [-1.48, -0.31, z],
        [-reach + 0.47, -0.18, z],
      ],
      0.066,
      dark,
    );
  }
  plate(carrier, -reach / 2, 0, 0, reach - 0.26, 0.55, 0.95, steel, 0.04);
  plate(carrier, -reach / 2, 0.278, 0, reach - 0.18, 0.041, 1.01, ivory);
  plate(carrier, -reach + 0.41, 0, 0, 0.59, 0.89, 1.04, dark, 0.05);
  plate(carrier, -reach + 0.1, 0, 0, 0.2, 0.98, 1.1, steel, 0.035);
}

// Work radially outwards from the exhaust opening. The four fins in the
// supplied model point at 35° + n * 90°, with hold-downs between them.
export function deckHardware(mobile, frame, finishes) {
  const { steel, dark, oxide } = finishes;
  const pivots = [];
  const holdDowns = [-10, 80, 170, 260];
  // Azimuth and radius of the imported S-IC skin at each connection.
  const sockets = new Map([
    [61, 5.19],
    [-78, 5.21],
    [-123, 5.28],
  ]);
  for (const degrees of [...holdDowns, ...sockets.keys()]) {
    const mast = sockets.has(degrees);
    const footing = new T.Group();
    footing.rotation.y = -T.MathUtils.degToRad(degrees);
    frame.add(footing);
    const pivot = new T.Group();
    pivot.rotation.y = footing.rotation.y;
    mobile.add(pivot);
    const head = new T.Group();
    head.name = mast ? "Umbilical carrier" : "Hold-down arm";
    pivot.add(head);
    pivots.push({ head, mast });
    if (mast) {
      tailServiceMast(footing, head, sockets.get(degrees), finishes);
    } else {
      const radius = 7.42;
      pivot.position.set(radius, 0.72, 0).applyQuaternion(pivot.quaternion);
      plate(footing, radius, 0.18, 0, 2.55, 0.36, 2.36, dark);
      rod(footing, v(radius, 0.72, -1.24), v(radius, 0.72, 1.24), 0.38, steel);
      for (const z of [-0.91, 0.91]) {
        plate(footing, radius, 0.64, z, 1.88, 0.81, 0.32, steel);
        rod(footing, v(radius, 0.72, z), v(radius, 0.72, z * 1.41), 0.22, dark);
      }
      // Heavy cheek plates, knee links and the retaining jaw.
      for (const z of [-0.69, 0.69]) {
        girder(head, v(0, 0, z), v(-1.28, 2.58, z), 0.47, steel);
        girder(head, v(0.74, 0, z), v(-0.36, 2.58, z), 0.34, steel);
        girder(head, v(-1.28, 2.17, z), v(0.46, 0.7, z), 0.29, steel);
      }
      plate(head, -0.83, 2.42, 0, 1.65, 0.55, 1.86, steel);
      plate(head, -1.74, 2.62, 0, 1.05, 0.33, 1.35, dark);
      rod(head, v(-0.69, 2.37, -1.04), v(-0.69, 2.37, 1.04), 0.21, dark);
      rod(head, v(0.6, 0, 0), v(-0.52, 2.23, 0), 0.37, oxide);
    }
    bake(head);
  }
  return (t) => {
    for (const { head, mast } of pivots)
      head.rotation.z = mast
        ? -1.52 * smooth(t, events.lift, events.lift + 1.5)
        : -0.94 * smooth(t, events.release, events.release + 0.45);
  };
}
