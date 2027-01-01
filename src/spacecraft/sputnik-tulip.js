import * as T from "three";
import { events as e, grade, sputnik1 } from "./sputnik-events.mjs";
import { bake, group, part, plate, rod, v, wire } from "./griffin-hardware.js";

const pi = Math.PI;
const smooth = T.MathUtils.smoothstep;
const sides = [-1, 1];
// Local +X is east, positive yaw turns it north. The first shoe is in
// the B–G pitch plane. The railway, deck and flame channel stay fixed.
const supportYaw = pi / 2 - T.MathUtils.degToRad(sputnik1.heading);
export const tableYaw = supportYaw - pi / 4;

export function sitePart(node, name, description) {
  node.name = name;
  node.userData.inspection = {
    name,
    facts: "Sputnik 1 · Tyuratam · Site 1/5",
    description,
    article: "Gagarin's Start",
    viewOnly: true,
  };
  return node;
}

// All moving assemblies are built along local +X, pointing away from
// the rocket. Bake each once, then share geometry between opposite arms.
function bearing(frame, m, x, y, span) {
  const axle = (a, b, r, mat) => rod(frame, v(x, y, a), v(x, y, b), r, mat, r, 24);
  axle(0.6 - span, span - 0.6, 0.2, m.steel);
  for (const s of sides) {
    plate(frame, x, (y + 6) / 2, s * (span - 0.32), 1.1, y - 6, 0.45, m.paint);
    plate(frame, x, 6.26, s * (span - 0.32), 1.9, 0.46, 0.82, m.iron);
    axle((span - 0.6) * s, (span - 0.06) * s, 0.54, m.paint);
    axle((span - 0.06) * s, span * s, 0.42, m.iron);
    axle(span * s, (span + 0.08) * s, 0.28, m.steel);
    for (let i = 0; i < 8; i++) {
      const a = (i * pi) / 4;
      plate(frame, x + 0.35 * Math.sin(a), y + 0.35 * Math.cos(a), span * s, 0.06, 0.06, 0.08, m.steel);
    }
  }
}

// The supported stack hangs by four shoes on the cones of the side blocks.
// The long upper chord leads to a pair of short outboard counterweights.
function petal(m) {
  const arm = sitePart(
    new T.Group(),
    "Tulip support arm",
    "Each arm carries one booster at its upper attachment. When thrust takes the load off the shoes, the counterweights swing all four trusses clear.",
  );
  arm.position.set(7.2, 8.9, 0);
  const nose = v(-5.1, 18 - grade - 2.9, 0);
  for (const s of sides) {
    const pivot = v(0, 0, s * 1.13),
      tail = v(3.85, 3.18, s * 1.48);
    const shoe = nose.clone().setZ(s * 0.32);
    rod(arm, pivot, shoe, 0.2, m.paint, 0.105);
    rod(arm, tail, shoe, 0.125, m.paint, 0.082);
    rod(arm, pivot, tail, 0.145, m.paint);
    // Warren webs narrow at the shoe. Transverse ties span both trusses.
    const lower = (u) => pivot.clone().lerp(shoe, u);
    const upper = (u) => tail.clone().lerp(shoe, u);
    for (let i = 0; i < 6; i++) {
      const a = lower(i / 6),
        b = lower((i + 1) / 6),
        c = upper((i + 0.5) / 6);
      rod(arm, a, c, 0.061, m.paint);
      rod(arm, b, c, 0.061, m.paint);
      if (s > 0) {
        rod(arm, a, a.clone().setZ(-a.z), 0.082, m.paint);
        rod(arm, c, c.clone().setZ(-c.z), 0.062, m.paint);
      }
      rod(arm, a, b.clone().setZ(-b.z), 0.048, m.iron);
      plate(arm, a.x, a.y, a.z, 0.32, 0.38, 0.24, m.paint).rotation.z = 0.52;
    }
    const weight = (a, b, r, mat) => rod(arm, tail.clone().setZ(a * s), tail.clone().setZ(b * s), r, mat, r, 24);
    weight(0.31, 2.01, 0.55, m.ochre);
    weight(2.01, 2.07, 0.42, m.iron);
    weight(2.07, 2.16, 0.22, m.steel);
    for (const d of [0.45, 0.63, 1.32, 1.87]) weight(d, d + 0.08, 0.569, m.iron);
    wire(
      arm,
      [
        [0, 0, s],
        [-0.15, 1.32, s],
        [-3.42, 6.32, s * 0.62],
        [-4.9, nose.y - 0.1, s * 0.28],
      ],
      0.043,
      m.rubber,
    );
  }
  rod(arm, v(3.85, 3.18, -1), v(3.85, 3.18, 1), 0.25, m.iron);
  plate(arm, -4.92, nose.y - 0.06, 0, 0.38, 0.46, 0.93, m.ochre, 0.055);
  plate(arm, -5.09, nose.y - 0.02, 0, 0.06, 0.28, 0.63, m.steel);
  return bake(arm);
}

// The two service towers carry open work decks. Chertok's 1957 image
// shows three levels, with the top bridge below the conical nose.
function access(m, clearance) {
  const tower = sitePart(
    new T.Group(),
    "Access tower",
    "Technicians used the upper platform to reach the fairing. On launch day a hose supplied cool air to keep the satellite from overheating.",
  );
  tower.position.set(9.6, 7.5, 0);
  for (const s of sides) {
    const corner = (u, d) => v(-6.48 * u + d * 0.57, 18.6 * u, s * (1.13 - 0.5 * u));
    for (const j of sides) {
      rod(tower, corner(0, j), corner(1, j), 0.105, m.paint);
      for (let i = 0; i < 12; i++) {
        const u = i / 12,
          f = i % 2 ? 1 : -1;
        const foot = corner(u, j);
        if (j > 0) {
          rod(tower, foot, corner(u, -j), 0.065, m.paint);
          rod(tower, corner(u, f), corner((i + 1) / 12, -f), 0.05, m.paint);
        }
        if (s > 0) {
          rod(tower, foot, foot.clone().setZ(-foot.z), 0.066, m.paint);
          const end = corner((i + 1) / 12, j);
          rod(tower, foot, end.setZ(-end.z), 0.05, m.paint);
        }
      }
    }
    // Ladder, water and air lines on the outside of the truss.
    const rail = (u) => corner(u, 1.36).setZ(0.26 * s);
    rod(tower, rail(0), rail(1), 0.046, m.steel);
    for (let i = 1; i < 58 && s > 0; i++) {
      const a = rail(i / 58);
      rod(tower, a, a.clone().setZ(-0.26), 0.022, m.steel, 0.022, 6);
    }
    for (const d of [0.21, 0.6]) rod(tower, corner(0, d), corner(1, d), 0.073, m.steel);
  }
  for (const [height, inner, half, clear] of [
    [5, 3.93, 1.96, 3.12],
    [12.2, 2.11, 1.85, 1.68],
    [18.6, clearance + 0.01, 2.3, clearance],
  ]) {
    const edge = 9.6 - (6.48 * height) / 18.6 + 1.03,
      w = edge - inner;
    const cx = (inner + edge) / 2 - 9.6;
    // The ladder passes through the outer edge of each landing. Leave
    // the hatch clear all the way up, including the kick plates below.
    plate(tower, cx - 0.35, height, 0, w - 0.7, 0.16, half * 2, m.iron);
    // The two halves of each bridge wrap around the skin. The opening
    // between the lower halves lets the cable mast pass through.
    const angle = height === 5 ? 1.42 : 1.49;
    const radius = Math.hypot(inner, half);
    const band = new T.Shape();
    band.absarc(0, 0, radius, -angle, angle, false);
    band.absarc(0, 0, clear, angle, -angle, true);
    band.closePath();
    const landing = new T.ExtrudeGeometry(band, { depth: 0.19, bevelEnabled: false, curveSegments: 12 });
    part(tower, landing.rotateX(-pi / 2), m.paint, -9.6, height - 0.098, 0);
    for (const s of sides) {
      const outer = v(edge - 9.6, height, half * s);
      const nose = v(inner - 9.6, height, half * s);
      let start = nose;
      for (let k = 1; k <= 4; ++k) {
        const a = T.MathUtils.lerp(Math.atan2(half, inner), angle, k / 4);
        const p = v(radius * Math.cos(a) - 9.6, height, s * radius * Math.sin(a));
        rod(tower, start, p, 0.093, m.paint, 0.093, 6);
        rod(tower, p, p.clone().setY(height + 1.06), 0.027, m.steel, 0.027, 6);
        for (const h of [0.55, 1.06])
          rod(tower, start.clone().setY(height + h), p.clone().setY(height + h), 0.025, m.steel, 0.025, 6);
        start = p;
      }
      const wing = (half + 0.39) * 0.5 * s;
      plate(tower, outer.x - 0.35, height, wing, 0.7, 0.16, half - 0.39, m.iron);
      plate(tower, outer.x, height, wing, 0.09, 0.25, half - 0.51, m.paint);
      for (let k = 0; k < 4; k++) {
        plate(tower, cx - 0.35, height - 0.1275, ((k + 0.5) * half * s) / 4, w - 0.74, 0.095, 0.058, m.zinc);
      }
      plate(tower, cx, height - 0.11, half * s, w - 0.04, 0.22, 0.11, m.paint);
      rod(tower, nose, v(edge - 10.6, height - 2.1, 0.8 * s), 0.063, m.paint);
      for (let i = 0; i <= 4; i++) {
        const foot = outer.clone().lerp(nose, i / 4);
        rod(tower, foot, foot.clone().setY(height + 1.06), 0.029, m.steel);
      }
      for (const h of [0.55, 1.06]) {
        rod(tower, nose.clone().setY(height + h), outer.clone().setY(height + h), 0.026, m.steel);
        rod(tower, outer.clone().setY(height + h), v(edge - 9.6, height + h, 0.39 * s), 0.026, m.steel);
      }
      plate(tower, cx, height - 0.18, 1.48 * s, 0.98, 0.17, 0.25, m.paint);
      plate(tower, cx, height - 0.28, 1.48 * s, 0.8, 0.065, 0.15, m.lamp);
      for (const z of [0.53, half - 0.09]) {
        rod(tower, v(outer.x, height, z * s), v(outer.x, height + 1.06, z * s), 0.029, m.steel);
      }
    }
  }
  return bake(tower);
}

function coolingLine(tower, m) {
  // One hose supplied cold air to the fairing during the countdown.
  wire(
    tower,
    [
      [0, 0, 1.13],
      [-1.25, 4.96, 1.14],
      [-3.61, 12.1, 0.94],
      [-5.98, 18.2, 0.74],
      [-6.35, 18.92, 0.71],
      [-7.76, 18.93, 0.56],
      [-8.55, 18.8, 0.32],
    ],
    0.091,
    m.rubber,
  );
}

function mast(m) {
  const boom = sitePart(
    new T.Group(),
    "Cable mast",
    "The mast carried ground connections to the R-7. These had to disengage before the rocket cleared the turntable.",
  );
  boom.position.set(6.2, 7.22, 0);
  for (const s of sides) {
    rod(boom, v(0, 0, s * 0.34), v(-3.9, 9.3, s * 0.22), 0.104, m.paint);
    for (let i = 0; i < 4; i++) {
      const z = s * (0.05 + i * 0.085);
      wire(
        boom,
        [
          [-0.23, 0, z],
          [-0.7, 1, z],
          [-2.4, 5.45, z],
          [-3.78, 9.06, z],
          [-4.14, 9.36, z],
          [-4.72, 9.36, z],
        ],
        0.036,
        i === 2 ? m.steel : m.rubber,
      );
    }
  }
  plate(boom, -4.09, 9.33, 0, 0.53, 0.48, 0.87, m.ochre);
  for (let i = 1; i <= 9; i++) plate(boom, -i * 0.39, i * 0.93, 0, 0.1, 0.09, 0.74 - i * 0.016, m.iron);
  return bake(boom);
}

// The range report distinguishes the tail guides from the load-bearing
// upper supports. Each fork leaves a slot for the block's air rudder.
// The air and cold connectors release separately before the fork swings.
function tailHardware(m) {
  const fork = sitePart(
    new T.Group(),
    "Lower guide",
    "The lower guides restrained sideways movement at the engines. The four blocks cleared them within 0.05 seconds of one another.",
  );
  fork.position.set(5.91, 4.45, 0);
  rod(fork, v(0, 0, -0.73), v(0, 0, 0.73), 0.17, m.iron);
  for (const s of sides) {
    const foot = v(0, 0, 0.59 * s);
    const pad = v(-1.72, -1.92, 0.36 * s);
    rod(fork, foot, pad, 0.13, m.paint);
    rod(fork, v(-0.45, -0.5, 0.57 * s), v(-1.74, -1.6, 0.36 * s), 0.071, m.steel);
    plate(fork, pad.x, pad.y, pad.z, 0.24, 0.61, 0.26, m.iron);
    rod(fork, pad.clone().add(v(-0.07, 0, -0.16)), pad.clone().add(v(-0.07, 0, 0.16)), 0.084, m.steel);
  }
  const umbilical = sitePart(
    new T.Group(),
    "Air and cold connectors",
    "The ground connectors dropped away as the side engines stepped up at about T−0.28 seconds.",
  );
  umbilical.position.set(5.91, 4.45, 0.92);
  for (const z of [-0.086, 0.086]) {
    wire(
      umbilical,
      [
        [0, 0, z],
        [-0.28, -1.61, z],
        [-1.22, -2.43, z],
        [-2.03, -2.43, z - 0.1],
      ],
      0.067,
      m.rubber,
    );
    rod(umbilical, v(-1.83, -2.43, z - 0.1), v(-2.04, -2.43, z - 0.1), 0.084, m.steel);
  }
  plate(umbilical, -2.04, -2.43, -0.1, 0.18, 0.25, 0.39, m.ochre).rotation.y = -0.55;
  return [bake(fork), bake(umbilical)];
}

// Access steps and pipework along the outside of each fixed cross-head.
function stairs(base, m) {
  for (let i = 0; i < 10; i++) {
    plate(base, 11.06 - i * 0.29, 6.19 + i * 0.195, 0, 0.31, 0.088, 1.26, m.iron);
    plate(base, 11.19 - i * 0.29, 6.228 + i * 0.195, 0, 0.064, 0.02, 1.22, m.steel);
  }
  for (const s of sides) {
    const z = 0.67 * s;
    rod(base, v(11.15, 6, z), v(8.34, 7.91, z), 0.076, m.paint);
    rod(base, v(11.15, 7, z), v(8.34, 8.91, z), 0.032, m.steel);
    for (let i = 0; i <= 3; i++) {
      const x = 11.15 - i * 0.9367,
        y = 6 + i * 0.6367;
      rod(base, v(x, y, z), v(x, y + 1, z), 0.036, m.paint);
    }
    rod(base, v(7.4, 8.38, 1.48 * s), v(9.6, 6.17, 1.48 * s), 0.123, m.paint);
    rod(base, v(7.85, 7.96, 1.48 * s), v(9.6, 6.17, 1.48 * s), 0.198, m.iron);
    wire(
      base,
      [
        [7.66, 8.27, 1.86 * s],
        [8.56, 7.76, 1.86 * s],
        [9.05, 6.66, 1.91 * s],
        [10.8, 6.13, 1.91 * s],
      ],
      0.057,
      m.rubber,
    );
  }
  plate(base, 7.7, 7.91, 0, 1.21, 0.18, 1.67, m.paint);
}

export function tulipHardware(deck, m, yaw, clearance) {
  const parent = group(deck);
  parent.rotation.y = yaw;
  const base = group(parent),
    arms = [],
    guides = [],
    connectors = [],
    towers = [];
  const [guide, umbilical] = tailHardware(m);
  const support = petal(m),
    bridge = access(m, clearance),
    cable = mast(m);
  parent.add(cable);
  bearing(base, m, 6.2, 7.22, 0.91);
  for (let i = 0; i < 4; ++i) {
    const angle = pi / 4 + (i * pi) / 2;
    const pivot = group(base),
      carrier = group(parent);
    pivot.rotation.y = carrier.rotation.y = angle;
    bearing(pivot, m, 7.2, 8.9, 1.83);
    stairs(pivot, m);
    const arm = support.clone();
    carrier.add(arm);
    arms.push(arm);
    const fork = guide.clone(),
      coupling = umbilical.clone();
    carrier.add(fork, coupling);
    guides.push(fork);
    connectors.push(coupling);
    if (i % 2) continue;
    const foot = group(base),
      service = group(parent);
    foot.rotation.y = service.rotation.y = pi / 2 + (i * pi) / 2;
    bearing(foot, m, 9.6, 7.5, 1.92);
    const tower = bridge.clone();
    service.add(tower);
    towers.push(tower);
  }
  bake(base);
  return { towers, cable, connectors, guides, arms };
}

export function tulip(deck, m) {
  const { towers, cable, connectors, guides, arms } = tulipHardware(deck, m, tableYaw, 1.29);
  coolingLine(towers[0], m);
  return (t) => {
    // Drive even the mechanical stops from elapsed time for reverse replay.
    for (const tower of towers) tower.rotation.z = -1.79 * smooth(t, e.retract, e.retract + 66);
    cable.rotation.z = -1.29 * smooth(t, -4.6, -0.75);
    for (const coupling of connectors) coupling.rotation.z = 0.66 * smooth(t, e.second, e.second + 0.47);
    for (const fork of guides) fork.rotation.z = 0.79 * smooth(t, e.lift, e.lift + 0.92);
    // The upper guides cleared after the lower ones. Contemporary R-7
    // photographs show the released trusses standing almost upright.
    for (const arm of arms) arm.rotation.z = -0.64 * smooth(t, e.lift + 0.06, e.lift + 2.05);
  };
}
