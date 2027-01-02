// LC-39B, November 2022 and April 2026. Metres from the SRB exit plane. +X south,
// +Z west. The hardstand and the mobile launcher have separate datums.
// See docs/artemis-pad.md for dimensions and reconstructed travel.
import * as T from "three";
import { bake, group, part, plate, rod, v, wire } from "./griffin-hardware.js";
import { launchNoise } from "./launch-clouds.js";
import { hardwareDetail } from "./hardware-detail.js";
import { artemisWater } from "./artemis-water.js";
import { artemisTerrain } from "./artemis-terrain.js";

const ft = 0.3048,
  deck = 0.32,
  stand = deck - 47 * ft,
  bed = stand - 42 * ft;
const base = deck - 25 * ft,
  width = 135 * ft,
  length = 165 * ft;
const slot = 34 * ft,
  opening = 64 * ft;
const mastX = -20.8,
  centreX = -10;
const sides = [-1, 1],
  pi = Math.PI;
const { smoothstep: smooth } = T.MathUtils;
const metal = (color, metalness = 0.2) =>
  new T.MeshStandardMaterial({
    color,
    roughness: 0.68,
    metalness,
  });
const silver = metal(0xb3b8ba),
  steel = metal(0x666d77),
  black = metal(0x252934);
const white = metal(0xe8e9e6),
  yellow = metal(0xd59b30),
  plateGrey = metal(0x4e5863);
const concrete = metal(0x96928b, 0),
  brick = metal(0x7f6152, 0);
const warm = new T.MeshBasicMaterial({ color: 0xffcc80 });
const work = new T.MeshBasicMaterial({ color: 0xf2faff });

function balustrade(p, x, y, z, w, angle = 0, endPosts = true) {
  const g = group(p, x, y, z);
  g.rotation.y = angle;
  for (const h of [0.51, 1.02]) plate(g, 0, h, 0, w, 0.045, 0.045, silver);
  const n = Math.ceil(w / 2.35);
  const first = endPosts ? 0 : 1;
  for (let i = first; i <= n - first; ++i) plate(g, w * (i / n - 0.5), 0.52, 0, 0.055, 1.05, 0.055, silver);
}

// Replace the slab's upper face with adjoining strips. Raised markings
// competed with the concrete in the distant, downward-looking cameras.
function surfaceBands(slab, centres, width, finish, margin = 0) {
  const box = slab.geometry;
  const { width: span, height, depth } = box.parameters;
  box.setIndex([...box.index.array].filter(i => box.attributes.normal.getY(i) < 1));
  box.clearGroups();
  const face = new T.PlaneGeometry(1, 1).rotateX(-pi / 2);
  function strip(a, b, material, z = 0, d = depth) {
    part(slab, face, material, (a + b) / 2, height / 2, z).scale.set(b - a, 1, d);
  }
  let edge = -span / 2;
  for (const x of centres) {
    const start = x - width / 2;
    strip(edge, start, slab.material);
    edge = x + width / 2;
    strip(start, edge, finish, 0, depth - 2 * margin);
    if (margin) for (const s of sides) strip(start, edge, slab.material, s * (depth - margin) / 2, margin);
  }
  strip(edge, span / 2, slab.material);
}

// Six mounts carry the launcher above the two service buildings. The
// intervening space stays open down to the refractory trench floor.
export function civilWorks(p, shuttle = false) {
  const trench = 58 * ft,
    span = 450 * ft,
    top = 351 * ft;
  plate(p, 0, bed - 0.3, 0, span, 0.6, trench, black);
  for (const s of sides) {
    const half = (top - trench) / 2;
    const slab = plate(p, 0, (stand + bed) / 2, (s * (trench + half)) / 2, span, stand - bed, half, concrete);
    const joints = Array.from({ length: 23 }, (_, i) => ((i - 11) * span) / 23);
    surfaceBands(slab, joints, 0.038, steel);
    plate(p, -span / 4, (stand + bed) / 2, s * (trench / 2 - ft / 4), span / 2, stand - bed, ft / 2, brick);
    for (const x of joints) {
      if (x < 0) plate(p, x, bed + 6.5, s * (trench / 2 - 0.18), 0.13, 12.96, 0.07, steel);
    }
    // Sloping faces on the east and west sides of the raised pad.
    const bank = plate(p, 0, (stand + bed) / 2, (s * (top + 29)) / 2, span, stand - bed, 29, concrete);
    const points = bank.geometry.attributes.position;
    for (let i = 0; i < points.count; i++)
      if (points.getY(i) > 0) points.setZ(i, points.getZ(i) * 0.04 - s * 13.92);
    bank.geometry.computeVertexNormals();
    // Each base is centred at its own station along the trench.
    for (const x of (shuttle ? [-21, -1, 19] : [-30, -10, 10])) {
      const z = 16.6 * s;
      plate(p, x, stand + 0.4, z, 4.9, 0.8, 4.5, steel);
      rod(p, v(x, stand + 0.8, z), v(x, base - 0.8, z), 1.88, silver, 1.13, 12);
      plate(p, x, base - 0.4, z, 3.6, 0.8, 3.4, steel);
    }
    for (const z of [25, 26.4, 27.3]) {
      rod(p, v(-60, stand + 1.4, s * z), v(52, stand + 1.4, s * z), z === 25 ? 0.55 : 0.3, silver);
      for (let i = -5; i <= 5; ++i) plate(p, i * 10, stand + 0.58, s * z, 0.42, 1.16, 0.8, steel);
    }
    for (let i = 0; i < 5; i++) {
      const x = -45 + i * 22;
      const row = 39.5; // Keep the eaves clear of the floodlight posts at 37 m.
      plate(p, x, stand + 1.3, row * s, 6, 2.6, 4, plateGrey);
      plate(p, x, stand + 2.68, row * s, 6.2, 0.16, 4.2, silver);
      plate(p, x, stand + 1.25, (row - 2.05) * s, 1.3, 2.5, 0.1, steel);
    }
  }
  if (!shuttle) slsDeflector(p, span, trench);
  // Crawlerway ramp. The laser survey resumes underneath the lower end.
  const ramp = Math.atan2(13.85, 292);
  for (const s of sides) {
    const z = s * 45 * ft;
    plate(p, span / 2 + 146, stand - 7.35, z, Math.hypot(292, 13.85), 0.85, 40 * ft, concrete).rotation.z = -ramp;
  }
}

function slsDeflector(p, span, trench) {
  // Extrude the ramp and its backplate together. Two intersecting
  // slabs previously drew both side faces twice at the crest.
  const height = 43 * ft,
    angle = (58 * pi) / 180,
    run = height / Math.tan(angle),
    lip = 0.225 / Math.sin(angle),
    wall = 0.23;
  const profile = new T.Shape();
  profile.moveTo(-run / 2 - lip, 0);
  profile.lineTo(run / 2 - lip, height);
  profile.lineTo(run / 2 + wall, height);
  profile.lineTo(run / 2 + wall, 0);
  profile.lineTo(run / 2 - wall, 0);
  profile.lineTo(run / 2 - wall, height - (lip + wall) * Math.tan(angle));
  profile.lineTo(-run / 2 + lip, 0);
  profile.closePath();
  part(p, new T.ExtrudeGeometry(profile, { depth: 57 * ft, bevelEnabled: false }), steel, 0, bed, -57 * ft / 2);
  plate(p, (span + run) / 4, stand - 0.14, 0, (span - run) / 2, 0.28, trench, concrete);
}

function launcher(p, bulbs) {
  // Cut one throat through both layers. The previous four boxes left
  // seams in the deck and a pair of internal walls at every joint.
  const rectangle = (x, w, d) => [
    new T.Vector2(x - w / 2, -d / 2), new T.Vector2(x - w / 2, d / 2),
    new T.Vector2(x + w / 2, d / 2), new T.Vector2(x + w / 2, -d / 2),
  ];
  const plan = new T.Shape(rectangle(centreX, length, width));
  plan.holes.push(new T.Path(rectangle(0, slot, opening).reverse()));
  for (const [y, depth, finish] of [[base, deck - base - 0.13, plateGrey], [deck - 0.13, 0.13, steel]]) {
    const slab = new T.ExtrudeGeometry(plan, { depth, bevelEnabled: false });
    part(p, slab.rotateX(-pi / 2), finish, 0, y, 0);
  }
  for (const s of sides) {
    const edge = centreX + (s * length) / 2;
    for (let i = -10; i <= 10; ++i) {
      plate(p, edge + 0.1 * s, (base + deck) / 2, i * 1.95, 0.18, deck - base, 0.22, steel);
      plate(p, centreX + i * 2.42, (base + deck) / 2, s * (width / 2 + 0.1), 0.22, deck - base, 0.18, steel);
    }
    for (const y of [-3.7, -1.05]) {
      plate(p, edge + 0.32 * s, y, 0, 0.59, 0.14, width, silver);
      plate(p, centreX, y, s * (width / 2 + 0.32), length, 0.14, 0.59, silver);
      for (let i = -2; i <= 2; i++) {
        const x = centreX + i * 9;
        plate(p, x, y + 1.05, s * (width / 2 + 0.4), 1.22, 0.11, 0.13, warm);
        bulbs.push([x, y + 1.05, s * (width / 2 + 0.5), 0xffbb5d, 3]);
      }
    }
    // Each pair of perpendicular rails shares one corner post.
    balustrade(p, edge - s * 0.17, deck, 0, width - 0.34, pi / 2);
    balustrade(p, centreX, deck, s * (width / 2 - 0.17), length - 0.34 - 0.055, 0, false);
    // Deck edge conduits and equipment enclosures.
    for (let i = 0; i < 7; i++) {
      const x = centreX + i * 6 - 18;
      plate(p, x, deck + 0.32, s * 18.7, 4.15, 0.64, 1.42, plateGrey);
      plate(p, x, deck + 0.7, s * 18.7, 4.2, 0.12, 1.49, silver);
      for (const a of sides) {
        plate(p, x + 1.77 * a, deck + 0.31, s * 19.43, 0.16, 0.48, 0.06, yellow);
        plate(p, x + 1.14 * a, deck + 0.32, s * 19.43, 0.72, 0.35, 0.05, black);
      }
    }
    for (const z of [-6.4, 0, 6.4]) {
      const x = centreX + s * (length / 2 - 0.84);
      plate(p, x, deck + 0.43, z, 1.26, 0.86, 5.7, steel);
      for (const offset of [-2, -1, 0, 1, 2]) plate(p, x, deck + 0.91, z + offset, 1.22, 0.1, 0.95, silver);
    }
    // The beams sit below deck at the exit plane. Each post extends
    // five feet from the beam to the underside of the aft skirt.
    for (const sign of sides) {
      const z = sign * 6.4,
        x = s * 1.5;
      for (const offset of [-1.5, 1.5]) {
        const at = z + offset;
        plate(p, s * 3.58, -0.24, at, 4.6, 0.48, 0.85, black);
        plate(p, x, 0.085, at, 0.79, 0.17, 0.79, silver);
        rod(p, v(x, 0.17, at), v(x, 1.42, at), 0.34, steel, 0.26, 16);
        rod(p, v(x, 1.42, at), v(x, 1.524, at), 0.32, silver, 0.32, 16);
        for (const a of sides)
          for (const b of sides)
            rod(
              p,
              v(x + 0.28 * a, 0.17, at + 0.28 * b),
              v(x + 0.28 * a, 0.24, at + 0.28 * b),
              0.055,
              black,
              0.055,
              6,
            );
      }
    }
    // Sound suppression manifolds to either side of the flame hole.
    for (const x of [-5.65, 5.65]) {
      rod(p, v(x, 0.62, 0), v(x, 0.62, 11 * s), 0.28, silver);
      for (const offset of [1.3, 3.9, 6.5, 9.1]) {
        const z = s * offset;
        rod(p, v(x, 0.62, z), v(x, 0.98, z), 0.21, steel);
        rod(p, v(x, 0.94, z), v(x * 0.94, 1, z), 0.12, silver);
      }
    }
    for (const z of [13, 14.1, 14.9, 15.6]) {
      wire(
        p,
        [
          [-23, 3, s * 5],
          [-25, 2.4, s * z],
          [-23, 1.1, s * z],
          [7, 1.1, s * z],
          [10, 0.45, s * 11],
        ],
        0.22,
        silver,
      );
      for (const x of [-15, -7, 1, 6]) plate(p, x, 0.61, s * z, 0.52, 0.58, 0.6, plateGrey);
    }
    plate(p, 0, 1.24, 11 * s, 2.9, 1.84, 1.58, steel);
    plate(p, 0, 2.22, 11 * s, 3.1, 0.12, 1.62, silver);
    // The two tail service masts each shelter a tilting feed arm.
    plate(p, 9, 4.98, s * 1.67, 2.4, 9.32, 2.44, steel);
    plate(p, 8.26, 9.93, s * 1.67, 4, 0.65, 2.62, silver).rotation.z = 0.16;
    for (let i = 0; i < 5; i++) plate(p, 9, i * 1.68 + 1.2, s * 1.67, 2.5, 0.12, 2.58, silver);
    for (const z of [1, 1.7, 2.4])
      wire(
        p,
        [
          [12, 0.6, s * 3],
          [11, 1.5, s * z],
          [10.75, 6, s * z],
          [9.3, 7, s * z],
        ],
        0.15,
        silver,
      );
    bulbs.push([7.62, 7.9, 1.67 * s, 0xffc875, 2.9]);
  }
}

function tower(p, bulbs) {
  const w = 40 * ft,
    half = w / 2,
    level = 20 * ft,
    h = 355 * ft,
    roof = 0.48,
    ceiling = h - roof;
  const g = group(p, mastX, deck, 0);
  for (const a of sides)
    for (const b of sides) {
      const x = a * half,
        z = b * half;
      plate(g, x, ceiling / 2, z, 0.51, ceiling, 0.51, silver);
      rod(g, v(x * 1.76, 0, z * 2.79), v(x, level * 4, z), 0.42, silver, 0.3, 8);
      bulbs.push([mastX + x, h + deck + 0.4, z, 0xff250a, 6, true]);
      for (let i = 0; i < 17; ++i) {
        const y = i * level;
        const side = i % 2 ? -1 : 1;
        rod(g, v(x, y, z), v(0, y + level, z), 0.128, silver, 0.128, 6);
        if (b === side) {
          // Terminate inside the columns before consecutive braces meet.
          const inset = z - b * 0.16;
          rod(g, v(x, y + 0.08, inset), v(x, y + level - 0.08, -inset), 0.16, silver, 0.16, 6);
        }
        bulbs.push([mastX + x * 1.08, y + level - 0.66, z * 1.05, i % 3 ? 0xffba6a : 0xedfaff, 2.2]);
      }
    }
  for (let i = 1; i <= 17; i++) {
    const y = i * level;
    plate(g, 0, y - 0.18, 0, w + 0.63, 0.36, w + 0.63, steel);
    for (const s of sides) {
      plate(g, 0, y - 0.49, s * 5.46, 11.3, 0.44, 0.38, plateGrey);
      plate(g, -1, y - 0.74, s * 5.56, 3.45, 0.12, 0.25, i % 3 ? warm : work);
      balustrade(g, 6.3 * s, y, 0, w, pi / 2);
      balustrade(g, 0, y, 6.3 * s, w);
      // Opposed stair flights around a shared landing.
      const stairs = plate(g, 3.23 + s * 0.82, y - level / 2 + (s * level) / 4, 0, 1.28, 0.23, 5.8, steel);
      stairs.rotation.x = s * 0.55;
    }
    plate(g, 3.23, y - level / 2, -2.8, 3.08, 0.18, 1.1, silver);
    if (i % 4 === 2) {
      plate(g, -2.5, y - 2.56, -0.65, 5, 4.93, 7.44, plateGrey);
      plate(g, -2.5, y - 2.31, -4.4, 3.6, 0.7, 0.12, warm);
    }
  }
  // West-side elevators and vertical service lines on the two flanks.
  plate(g, -2.7, ceiling / 2, 5.76, 5.62, ceiling, 2.37, steel);
  for (let i = 1; i <= 17; i++) {
    const y = i * level;
    for (const s of sides) {
      // Stop the sills at the uprights on each side of the lift doors.
      plate(g, -2.7 + 1.435 * s, y, 6.99, 2.73, 0.17, 0.14, silver);
      plate(g, -2.7 + 1.35 * s, y - 2.35, 6.98, 2.38, 4.49, 0.08, plateGrey);
      plate(g, -2.7 + 1.35 * s, y - 0.45, 7.04, 1.46, 0.14, 0.05, i % 2 ? warm : work);
    }
  }
  for (const x of [-5.57, -2.7, 0.17]) plate(g, x, ceiling / 2, 7.025, 0.14, ceiling, 0.16, silver);
  for (let i = 0; i < 9; i++) {
    const x = i * 1.13 - 4.5;
    rod(g, v(x, 0, -5.1), v(x, h - 3, -5.1), 0.19, i % 3 ? silver : black);
  }
  // Keep the surveyed 355 ft roof height. The columns and shaft end
  // beneath the cap, including its short overhang above the lift doors.
  plate(g, 0, h - roof / 2, 0, w + 0.63, roof, w + 0.63, silver);
  plate(g, -2.7, h - roof / 2, (w + 0.63 + 0.76) / 2, 6, roof, 0.76, silver);
  // The crew arm is already parked for the final minute of both flights.
  plate(g, -1.75, 274 * ft + 1.55, -8.03, 17.4, 3.15, 3.1, white);
  plate(g, -1.75, 274 * ft + 1.78, -9.62, 16.8, 1.15, 0.12, black);
  for (let i = -5; i <= 5; i++) plate(g, i * 1.5 - 1.75, 274 * ft + 1.78, -9.72, 0.09, 1.27, 0.1, white);
  plate(g, -10.55, 274 * ft + 1.6, -8, 4, 4.1, 4.4, white, 0.27);
}

// Four evacuation baskets on the west side of the 274 ft level.
// Reconstruct a gentle cable sag to the pad perimeter, clear of the
// west lightning masts. The baskets stayed at the launcher for liftoff.
function emergencyEgress(root) {
  const station = deck + 274 * ft;
  const frame = group(root, mastX, station, 0);
  describe(frame, "Emergency egress", "Artemis II · Four baskets",
    "In an emergency on the pad, astronauts and the closeout crew could ride these cables to waiting vehicles at the perimeter.");
  plate(frame, 0, -.17, 8.13, 13.38, .34, 3.83, steel);
  const landing = plate(frame, 0, -station - 28.27, 398, 33, 1.4, 30, metal(0x405974));
  const lanes = [];
  for (const s of sides) {
    balustrade(frame, 6.57 * s, 0, 8.1, 3.78, pi / 2);
    rod(frame, v(s * 6.38, 0, 9.81), v(s * 6.38, 3.83, 9.81), .144, yellow);
    rod(frame, v(s * 6.38, -.31, 9.81), v(s * 5.91, -5.42, 6.02), .15, silver);
  }
  plate(frame, 0, 3.83, 9.81, 13.1, .29, .28, yellow);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 3.11;
    const basket = group(frame, x, 0, 11.08);
    plate(basket, 0, .044, 0, 1.91, .12, 1.83, black);
    for (const s of sides) {
      // Butt the side panels and rails into the ends at the corners.
      plate(basket, s * .91, .57, 0, .074, 1.04, 1.746, white);
      plate(basket, 0, .57, s * .91, 1.81, 1.04, .074, silver);
      for (const a of sides) {
        const top = v(s * .91, 2.09, a * .91);
        rod(basket, v(s * .91, 0, a * .91), top, .046, steel);
        rod(basket, top, v(0, 2.62, 0), .038, silver);
      }
      for (let j = -4; j <= 4; j++) {
        rod(basket, v(j * .19, 1, s * .91), v(j * .19, 2.09, s * .91), .022, silver);
        rod(basket, v(s * .91, 1, j * .19), v(s * .91, 2.09, j * .19), .022, silver);
      }
      plate(basket, 0, 2.09, s * .91, 1.86, .06, .059, white);
      plate(basket, s * .91, 2.09, 0, .059, .06, 1.761, white);
    }
    plate(basket, 0, .61, .97, 1.02, .83, .057, yellow);
    rod(basket, v(0, 2.59, 0), v(0, 3.17, 0), .093, black);
    const run = 388;
    const drop = 3.83 + station + 24.19;
    const cable = Array.from({ length: 13 }, (_, j) => {
      const u = j / 12;
      return [x * (1 + .91 * u), 3.83 - drop * u - 93 * u * (1 - u), 9.81 + run * u];
    });
    wire(frame, cable, .032, steel);
    const end = v(...cable.at(-1));
    rod(frame, end.clone().setY(-station - 27.57), end, .13, steel);
    lanes.push(end.x);
  }
  surfaceBands(landing, lanes, .26, yellow, .5);
  bake(frame);
}

function describe(part, name, facts, description) {
  part.name = name;
  part.userData.inspection = {
    name,
    facts,
    description,
    article: "Kennedy Space Center Launch Complex 39B",
    viewOnly: true,
  };
}

// Each swing tip starts on the north tangent. Its off-axis hinge pulls
// away immediately. The stabilizer folds down separately in a vertical arc.
function arms(root) {
  const travel = [];
  function hinge(name, x, y, z, axis, angle, start, duration) {
    const g = group(root, x, y, z);
    describe(
      g,
      name,
      "Mobile Launcher 1 · Release hardware",
      name === "Vehicle stabilizer"
        ? "This brace steadies the core stage in the wind. It folds down as the rocket lifts away."
        : name.startsWith("Aft")
          ? "Release of the electrical connection at the booster skirt signals liftoff to the ground systems."
          : name.startsWith("Tail")
            ? "A pair of retracting service masts provides the core stage with liquid oxygen, liquid hydrogen and electrical connections."
            : "This arm connects the rocket to ground systems during countdown. It swings away to leave a clear path for the ascending vehicle.",
    );
    travel.push({ g, axis, angle, start, duration });
    return g;
  }
  for (const [name, level, r, s] of [
    ["Intertank", 140, 4.278, -1],
    ["Forward skirt", 180, 4.2, 1],
    ["ICPS", 240, 2.54, -1],
    ["Orion service module", 268, 2.6, 1],
  ]) {
    const joint = -13.32;
    const g = hinge(name + " umbilical", joint, deck + level * ft, 3 * s, "y", s * 1.28, 0, 3.05);
    const n = -joint - r;
    const boom = group(g);
    boom.rotation.y = Math.atan2(3 * s, n);
    const end = Math.hypot(n, 3);
    for (const side of sides) {
      for (const y of [-0.68, 0.68]) plate(boom, end / 2 - 0.62, y, side * 0.78, end - 1.24, 0.14, 0.13, silver);
      for (let k = 0; k < 5; k++) {
        const d = (end - 1.24) / 5;
        rod(boom, v(k * d, -0.68, side * 0.78), v((k + 1) * d, 0.68, side * 0.78), 0.08, steel, 0.08, 6);
      }
      rod(boom, v(0, 0.31, side * 0.45), v(end - 0.9, 0.31, side * 0.45), 0.16, white);
    }
    plate(boom, end / 2 - 0.55, -0.49, 0, end - 1.1, 0.21, 1.8, plateGrey);
    plate(g, n - 0.65, 0, -3 * s, 1.08, 1.42, 1.44, silver);
    rod(g, v(n - 0.32, 0, -3 * s), v(n, 0, -3 * s), 0.32, black, 0.32, 16);
    for (const dz of [-0.67, 0.67]) {
      // The yellow rail sits on the top chord at 0.75 m.
      plate(boom, end / 2 - 0.68, 0.785, dz, end - 1.31, 0.07, 0.18, yellow);
      for (let i = 0; i < 8; i++) plate(boom, 0.46 + (i * (end - 2.23)) / 7, 0.035, dz, 0.09, 1.43, 0.09, steel);
    }
    for (let i = 0; i < 6; i++) {
      const x = 1 + (i * (end - 2.66)) / 5;
      plate(boom, x, 0.36, 0, 0.07, 0.55, 1.38, silver);
    }
    rod(g, v(0, -1.6, 0), v(0, 1.6, 0), 0.43, steel);
  }
  const strut = hinge("Vehicle stabilizer", -13.32, deck + 200 * ft, 0, "z", -1.19, 0, 2.25);
  rod(strut, v(8.83, -0.24, 0), v(9.12, -0.24, 0), 0.24, black);
  for (const s of sides) {
    rod(strut, v(0, 0, s * 1.82), v(8.94, -0.24, 0), 0.17, silver);
    rod(strut, v(0, 1.7, s * 1.82), v(8.94, -0.24, 0), 0.14, steel);
    const tilt = hinge("Tail service mast " + s, 7.549, 5.45, 1.67 * s, "z", -1.35, 0, 0.91);
    for (const dz of [-0.32, 0, 0.32]) rod(tilt, v(0.31, 0, dz), v(-3.15, 0.34, dz), 0.147, silver, 0.147, 12);
    plate(tilt, -3.33, 0.44, 0, 0.37, 0.84, 1, black);
    const aft = hinge("Aft skirt " + s, 0, 1.71, 10.45 * s, "x", s * 1.15, 0, 0.6);
    for (const x of [-0.36, 0.36]) rod(aft, v(x, 0, 0), v(x, 0.32, -1.775 * s), 0.12, silver);
    plate(aft, 0, 0.32, -1.68 * s, 1.21, 0.58, 0.22, plateGrey);
  }
  for (const { g } of travel) bake(g);
  return (t) => {
    for (const { g, axis, angle, start, duration } of travel)
      g.rotation[axis] = angle * smooth(t, start, start + duration);
  };
}

// Bases read off the 2023-01-09 NAIP image, correcting for the lean of
// tall structures. The horizontal wires are supported around the pad.
function field(p, bulbs) {
  const masts = [
    [-73, 142],
    [-47, -131],
    [110, 90],
  ];
  const floor = -28.56,
    tip = floor + 600 * ft;
  for (const [x, z] of masts) {
    plate(p, x, floor - 0.25, z, 18, 1.5, 18, concrete);
    for (const a of sides)
      for (const b of sides) {
        const point = (j, s = a, t = b) => v(x + s * (6.8 - 0.29 * j), floor + 9 * j, z + t * (6.8 - 0.29 * j));
        rod(p, point(0), point(16), 0.36, silver, 0.17, 6);
        for (let j = 0; j < 16; j++) {
          rod(p, point(j), point(j + 1, -a), 0.12, steel, 0.12, 6);
          rod(p, point(j), point(j + 1, a, -b), 0.12, steel, 0.12, 6);
        }
        rod(p, point(16), v(x, tip - 31, z), 0.18, silver);
      }
    rod(p, v(x, tip - 31, z), v(x, tip, z), 0.88, white, 0.35);
    bulbs.push([x, tip, z, 0xff2710, 8, true], [x, tip - 31, z, 0xff3815, 5, true]);
  }
  // Keep the ascent corridor clear of the protection system.
  for (const [a, b] of [
    [0, 1],
    [0, 2],
  ]) {
    const [x, z] = masts[a],
      [u, w] = masts[b];
    wire(
      p,
      [
        [x, tip, z],
        [(x + u) / 2, tip - 11, (z + w) / 2],
        [u, tip, w],
      ],
      0.042,
      steel,
    );
  }
  const water = group(p, -117, floor, -111);
  for (let i = 0; i < 8; i++) {
    const foot = (j, y) =>
      v((12 - y * 0.064) * Math.sin((j * pi) / 4), y, (12 - y * 0.064) * Math.cos((j * pi) / 4));
    rod(water, foot(i, -2), foot(i, 74), 0.48, white, 0.33);
    for (let j = 0; j < 4; j++) {
      rod(water, foot(i, j * 18), foot(i + 1, j * 18 + 18), 0.08, silver, 0.08, 6);
      rod(water, foot(i, j * 18 + 18), foot(i + 1, j * 18 + 18), 0.18, white);
    }
  }
  rod(water, v(0, -1, 0), v(0, 71, 0), 2.17, silver, 1.7);
  part(water, new T.SphereGeometry(10.5, 32, 18), white, 0, 78, 0).scale.y = 0.88;
  rod(water, v(0, 87, 0), v(0, 88.4, 0), 0.81, steel);
  bulbs.push([-117, floor + 88.5, -111, 0xff2f0a, 5, true]);
  for (const [x, z, r] of [
    [-251, 395, 12],
    [-239, -374, 12],
    [-327, -238, 14],
  ]) {
    const tank = group(p, x, floor, z);
    plate(tank, 0, -0.65, 0, 36, 2.6, 36, concrete);
    for (let i = 0; i < 12; i++) {
      const leg = group(tank);
      leg.rotation.y = (i * pi) / 6;
      rod(leg, v(r * 0.93, 0, 0), v(r * 0.93, r + 3.3, 0), 0.35, silver);
    }
    part(tank, new T.SphereGeometry(r, 24, 12), white, 0, r + 3.3, 0);
    bulbs.push([x, floor + 2 * r + 4, z, 0xff250a, 6, true]);
  }
  for (const s of sides) {
    for (let i = -5; i <= 5; i++)
      bulbs.push([i * 50, -22, s * 392, 0xffa636, 5.5], [s * 364, -22, i * 48, 0xffa636, 5.5]);
    for (let i = 0; i < 7; i++) bulbs.push([77 + i * 42, -9.5 - i * 2, 25 * s, 0xffc783, 4.8]);
  }
}

// A single point draw is enough for the warning beacons, lens halos and
// utility lights. The four spotlights illuminate the SLS and steelwork.
function lighting(root, p, bulbs, crewed) {
  const floodlights = [];
  for (const s of sides)
    for (const b of sides) {
      const high = s === b;
      const x = 41 * s,
        z = 37 * b,
        y = 17;
      rod(p, v(x, stand, z), v(x, y, z), 0.35, steel, 0.2);
      const spot = new T.SpotLight(high ? 0xd7e9ff : 0xffe5c6, high ? 35700 : 16700, 184, 0.66, 0.78);
      spot.position.set(x, y, z);
      spot.target.position.set(0, high ? 73 : 18, 0);
      root.add(spot, spot.target);
      floodlights.push([spot, spot.intensity]);
      const bank = plate(p, x, y, z, 3.8, 1.85, 0.63, black);
      bank.lookAt(spot.target.position);
      for (const u of [-1.35, -0.45, 0.45, 1.35])
        for (const j of sides) {
          const pt = v(u, 0.4 * j, 0.4)
            .applyQuaternion(bank.quaternion)
            .add(bank.position);
          bulbs.push([pt.x, pt.y, pt.z, high ? 0xc7deff : 0xffe5ba, 3.65]);
        }
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      bulbs.flatMap((b) => b.slice(0, 3)),
      3,
    ),
  );
  geo.setAttribute(
    "lamp",
    new T.Float32BufferAttribute(
      bulbs.flatMap(([, , , color, size, blink]) => [...new T.Color(color).toArray(), blink ? -size : size]),
      4,
    ),
  );
  const seconds = { value: 0 },
    pixels = { value: 0 },
    viewport = new T.Vector2();
  const halo = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms: { seconds, pixels },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      attribute vec4 lamp;
      uniform float seconds,pixels;
      varying vec3 tint;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        float diameter=abs(lamp.w)*pixels*projectionMatrix[1][1]/max(gl_Position.w,.05);
        float power=lamp.w<0.? .08+.92*smoothstep(.35,.99,cos(3.141593*seconds)) : 1.;
        tint=lamp.rgb*power*smoothstep(.15,4.,diameter);
        gl_PointSize=clamp(diameter,10.,96.);
      }`,
      fragmentShader: `
      varying vec3 tint;
      void main(){
        vec2 uv=gl_PointCoord*2.-1.;
        float r=length(uv);
        float glow=2.9*exp(-225.*r*r)+.59*exp(-4.8*r);
        glow+=.18*exp(-2.8*abs(uv.x)-41.*abs(uv.y));
        gl_FragColor=vec4(glow*tint*(1.-smoothstep(.65,1.,r)),1.);
      }`,
    }),
  );
  root.add(halo);
  return (renderer, t, cameraId) => {
    // The close broadcast lenses expose for ignition. Attenuate the
    // floodlit surfaces while leaving the exhaust and sparks bright.
    const exposure = cameraId === "skirts" ? .22 : cameraId === "icps" || cameraId === "profile" ? .46 : 1;
    for (const [spot, intensity] of floodlights) spot.intensity = crewed ? 0 : intensity * exposure;
    seconds.value = t;
    pixels.value = renderer.getDrawingBufferSize(viewport).y * (crewed ? .13 : 1);
  };
}

export function createArtemisPad(root, turbulence = { value: launchNoise() }, crewed = false) {
  root.name = "Kennedy Space Center · Launch Complex 39B";
  const site = group(root),
    structure = group(root),
    bulbs = [];
  civilWorks(site);
  field(site, bulbs);
  launcher(structure, bulbs);
  tower(structure, bulbs);
  if (crewed) emergencyEgress(root);
  const lights = lighting(root, site, bulbs, crewed);
  describe(
    bake(site),
    "Launch Complex 39B",
    "Kennedy Space Center",
    "Three lightning towers surround the pad. At liftoff a steel deflector turns the exhaust of all six engines north through the flame trench.",
  );
  describe(
    bake(structure),
    "Mobile Launcher 1",
    "SLS Block 1 · Launch platform",
    "Six mounts support the mobile launcher. The weight of the rocket rests on eight steel posts, four under each solid booster.",
  );
  artemisTerrain(root, crewed);
  const retract = arms(root);
  root.traverse(hardwareDetail(turbulence));
  const water = artemisWater(root, turbulence, crewed);
  return (flight, camera, renderer, sun) => {
    retract(flight.t - flight.e.lift);
    lights(renderer, flight.t, flight.cameraId);
    water(flight, camera, sun);
  };
}
