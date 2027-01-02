// OV-103, in metres. Origin midway between nose and tail at the door
// hinge line, X forward, Y dorsal, Z starboard. HAER TX-116-A, sheets 4–8.
import * as T from "three";
import { v, group, part, plate, rod, ring, bake } from "./griffin-hardware.js";
import { events as e } from "./sts31-events.mjs";
import { rolloutMetres } from "./sts31-orbit.js";
import { shuttleFinishes } from "./sts31-finishes.js";
import { buildHubble } from "./sts31-hubble.js";

const { sin, cos, PI } = Math;
const { lerp, smoothstep } = T.MathUtils;
const sides = [-1, 1];
export const ssme = [v(-16.06, 1.44, 0), v(-16.72, -1.41, -1.5), v(-16.72, -1.41, 1.5)];
export const ssmeAxes = ssme.map((p, i) => v(-1, i ? 0.18 : 0.28, Math.sign(p.z) * 0.06).normalize());
export const oms = sides.map((s) => v(-16.07, 2.19, s * 2.2));
export const rcs = sides
  .flatMap((s) => [2.86, 3.19, 3.52].map((z) => v(-14.7, 0.53, s * z)))
  .concat(v(18.16, -1.52, 0));
export const doorLatch = v(-8.74, 0.32, 2.706);
export const gearHeight = (pitch) => 5.33 * sin(pitch) + 5.96 * cos(pitch) + 0.6;

// Shared edges within each strip. Keep separate normals at breaks in
// slope, including RCC leading edges, the door sills and the base shield.
function strip(parent, finish, n, m, sample) {
  const geometry = new T.BufferGeometry();
  const xyz = [],
    uv = [],
    index = [];
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      const [x, y, z, u = 0, w = 0] = sample(i, j);
      const k = xyz.length / 3;
      if (i && j) index.push(k - m - 2, k - 1, k, k, k - m - 1, k - m - 2);
      xyz.push(x, y, z);
      uv.push(u, 1 - w);
    }
  geometry.setIndex(index);
  geometry.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return part(parent, geometry, finish);
}

// x, half breadth, crown, sill, keel. Lower corners become squarer
// as the section approaches the box of the payload bay.
const stations = [
  [-14.37, 3.12, 1.93, 0.08, -3.67],
  [-13.92, 3.05, 2.1, 0.05, -3.81],
  [-12.1, 2.87, 2.33, 0, -4.02],
  [-10.18, 2.77, 2.35, 0, -4.09],
  [-9.45, 2.72, 2.31, 0, -4.1],
  [-8.78, 2.68, 2.27, 0, -4.1],
  [-5, 2.68, 2.27, 0, -4.08],
  [0, 2.68, 2.27, 0, -3.99],
  [4.38, 2.68, 2.27, 0, -3.9],
  [8.2, 2.68, 2.27, 0, -3.8],
  [9.52, 2.68, 2.27, 0, -3.77],
  [10.45, 2.64, 2.28, 0, -3.73],
  [11.58, 2.52, 2.22, -0.07, -3.69],
  [12.2, 2.41, 2.05, -0.15, -3.64],
  [12.58, 2.35, 1.82, -0.19, -3.6],
  [13.52, 2.15, 0.87, -0.35, -3.54],
  [14.35, 1.97, 0.51, -0.62, -3.48],
  [15.66, 1.61, -0.04, -0.92, -3.39],
  [16.85, 1.2, -0.59, -1.24, -3.25],
  [17.75, 0.81, -1.11, -1.75, -3.09],
  [18.09, 0.64, -1.39, -1.92, -2.96],
  [18.37, 0.411, -1.68, -2.02, -2.72],
  [18.49, 0.188, -1.98, -2.11, -2.38],
  [18.52, 0, -2.17, -2.17, -2.17],
];

function section([x, width, crown, sill, keel], j, s) {
  const t = j <= 20 ? j / 20 : (j - 20) / 28;
  const a = (PI * t) / 2;
  const narrow = smoothstep(x, 9.4, 17.6);
  const profile = lerp(4.8, 2, narrow);
  const z = width * s * (j <= 20 ? sin(a) : Math.pow(Math.max(0, cos(a)), 2 / profile));
  const y = j <= 20 ? lerp(sill, crown, cos(a)) : lerp(sill, keel, Math.pow(sin(a), 2 / profile));
  return [
    x,
    y,
    z,
    (x + 16) / 35,
    (j <= 20 ? 4 * t : 4 + 7 * (0.47 * t + 0.53 * Math.pow(sin(a), 2 / profile))) / 11,
  ];
}

function fuselage(body, m) {
  for (const [i, s] of sides.entries()) {
    const skin = m.hull[i];
    const cap = 20;
    strip(body, skin, cap, 28, (k, j) => section(stations[k], j + 20, s));
    strip(body, m.edge, stations.length - 1 - cap, 48, (k, j) => section(stations[k + cap], j, s));
    for (const [a, b] of [
      [0, 5],
      [10, cap],
    ]) {
      strip(body, skin, b - a, 20, (k, j) => section(stations[a + k], j, s));
    }
    // Close the two bulkheads and the engine heat shield only.
    for (const k of [0, 5, 10]) {
      strip(body, k === 0 ? m.tile : m.white, 1, 48, (u, j) => {
        const [x, y, z] = section(stations[k], j, s);
        return [x, y, z * u, (3 + z * u) / 6, (2.4 - y) / 6.6];
      });
    }
  }
  // Aft facing windows, tunnel hatch and IMAX cargo bay camera.
  for (const s of sides) {
    plate(body, 9.483, 1.37, s * 0.54, 0.084, 0.66, 0.81, m.nickel, 0.035);
    plate(body, 9.435, 1.37, s * 0.54, 0.036, 0.55, 0.68, m.glass, 0.016);
    rod(body, v(9.47, 0.26, s * 1.52), v(9.2, 0.26, s * 1.52), 0.114, m.steel);
  }
  ring(body, 9.485, -1.46, 0, 0.65, 0.055, m.steel).rotation.y = PI / 2;
  plate(body, -7.69, -0.18, -1.62, 1.11, 0.81, 0.79, m.white, 0.054);
  rod(body, v(-7.66, 0.12, -1.62), v(-7.66, 0.33, -1.62), 0.225, m.nickel, 0.18, 18);
  rod(body, v(-7.66, 0.31, -1.62), v(-7.66, 0.34, -1.62), 0.148, m.glass);
  // Payload liner, longitudinal cable runs, keel and sill cradles.
  for (const s of sides) {
    for (const z of [1.42, 1.81, 2.35]) {
      const y = -2.91 + 0.115 * z;
      rod(body, v(-8.77, y, s * z), v(9.51, y, s * z), 0.049, m.steel);
    }
    for (const x of [-4.94, -2.18, 4.17]) {
      const r = x < 0 ? 2.055 : 1.53;
      rod(body, v(x, -3.15, s * 0.74), v(x, -r * 0.8, s * r * 0.6), 0.081, m.steel);
      rod(body, v(x, -2.55, s * 2.28), v(x, -r * 0.8, s * r * 0.6), 0.069, m.white);
      plate(body, x, -r * 0.81, s * r * 0.6, 0.31, 0.12, 0.27, m.gold, 0.02);
    }
    for (let i = 0; i < 13; i++) {
      const x = -8.22 + i * 1.42;
      plate(body, x, -0.16, 2.59 * s, 0.143, 0.27, 0.11, m.steel);
      plate(body, x, -0.065, 2.68 * s, 0.235, 0.126, 0.048, m.black);
    }
  }
  for (let i = 0; i < 14; i++) {
    const x = -8.59 + i * 1.373;
    strip(body, m.steel, 1, 24, (u, j) => {
      const a = (PI * j) / 24;
      return [x + u * 0.06, -2.81 * sin(a), 2.48 * cos(a)];
    });
  }
  strip(body, m.foil, 12, 32, (i, j) => {
    const a = (PI * j) / 32;
    return [lerp(-8.78, 9.52, i / 12), -2.85 * sin(a) - 0.055, 2.52 * cos(a), i / 6, j / 12];
  });
  // Aft right bulkhead fitting, including the visible latch carrier.
  plate(body, -8.898, 0.31, 2.64, 0.223, 0.225, 0.183, m.nickel, 0.021);
  for (const y of [0.207, 0.412]) rod(body, v(-8.958, y, 2.677), v(-8.958, y, 2.747), 0.022, m.steel);
  rod(body, v(-8.836, 0.32, 2.718), v(-8.72, 0.32, 2.718), 0.047, m.gold);
}
function latch(root, m) {
  const carrier = group(root, doorLatch.x, doorLatch.y, doorLatch.z - 2.68);
  plate(carrier, 0.118, 0, -0.047, 0.132, 0.114, 0.185, m.steel, 0.017);
  rod(carrier, v(-0.051, 0, 0.052), v(0.122, 0, 0.052), 0.039, m.nickel);
  ring(carrier, 0, 0, 0.052, 0.042, 0.011, m.gold).rotation.y = PI / 2;
  bake(carrier);
  return (t) => {
    const open = smoothstep(t, e.doors - 12, e.doors) - smoothstep(t, e.manual, e.closed);
    carrier.position.x = doorLatch.x + 0.158 * open;
  };
}

function bayDoor(root, m, s) {
  const door = group(root, 0, 0, s * 2.68);
  door.name = s === 1 ? "Starboard door" : "Port door";
  // Separate exposed radiator and outer blanket surfaces joined by
  // edge strips. Leave a small centreline joint between the two leaves.
  function at(x, j, outer) {
    const a = (j * PI) / 48;
    const r = outer ? 2.68 : 2.58,
      h = outer ? 2.27 : 2.165;
    return [x, h * cos(a), s * (0.004 + (r - 0.004) * sin(a) - 2.68), (x + 8.76) / 18.26, j / 24];
  }
  strip(door, m.door, 1, 24, (i, j) => at(i ? 9.5 : -8.76, j, true));
  strip(door, m.radiator, 1, 24, (i, j) => at(i ? 9.5 : -8.76, j, false));
  for (const j of [0, 24]) strip(door, m.steel, 1, 1, (i, k) => at(i ? 9.5 : -8.76, j, !!k));
  for (const x of [-8.76, 9.5]) strip(door, m.steel, 1, 24, (i, j) => at(x, j, !!i));
  for (let i = 0; i < 8; i++) {
    const x = -8.52 + i * 2.3;
    strip(door, m.white, 1, 24, (u, j) => {
      const [a, b, c] = at(x + 0.066 * u, j, false);
      return [a, b * 0.995, (c + s * 2.68) * 0.995 - s * 2.68];
    });
  }
  bake(door);
  const secure = s === 1 ? latch(door, m) : null;
  return (t) => {
    secure?.(t);
    const delay = s === 1 ? 0 : 60;
    const open = smoothstep(t, e.doors + delay, e.doors + delay + 60);
    const close = smoothstep(t, e.close + 60 - delay, e.close + 120 - delay);
    door.rotation.x = s * PI * 0.963 * (open - close);
  };
}

// Double delta planform, root fillet blending into the 45-degree outer
// panel. Keep the carbon edge as its own range of the upper contour.
function wing(body, m, s) {
  const sections = [
    [1.87, 10.4, -13.7, -3.29, 1.4],
    [2.58, 10.1, -13.72, -3.34, 1.32],
    [3.23, 6.47, -13.52, -3.39, 1.19],
    [4.12, 0.94, -13.36, -3.42, 1.04],
    [4.46, -0.52, -13.27, -3.45, 0.95],
    [4.98, -1.96, -13.18, -3.44, 0.91],
    [5.46, -2.85, -13.1, -3.44, 0.88],
    [7.85, -5.24, -12.73, -3.4, 0.73],
    [10.58, -7.97, -12.25, -3.37, 0.61],
    [11.15, -8.65, -12.12, -3.35, 0.58],
    [11.65, -9.86, -12.01, -3.34, 0.53],
    [11.9, -10.52, -11.98, -3.32, 0.48],
  ];
  const sectionAt = (i, j, side) => {
    const [z, fore, aft, h, d] = sections[i];
    const a = j / 24;
    const edge = Math.min(0.84, (fore - aft) * 0.26);
    const x = j <= 4 ? fore - edge * (j / 4) ** 2 : lerp(fore - edge, aft, (j - 4) / 20);
    const u = (fore - x) / (fore - aft);
    const t = Math.sqrt(u) * (1 - u) * 2.59;
    const y = h - 0.14 * (1 - u) + side * (d * 0.5 * t + 0.072 * a);
    return [x, y, z * s];
  };
  const end = sections.length - 1;
  strip(body, m.wing, end, 20, (i, j) => {
    const [x, y, z] = sectionAt(i, j + 4, 1);
    return [x, y, z, (z + 12) / 24, (10 - x) / 24];
  });
  for (const dir of sides) {
    strip(body, m.edge, end, 4, (i, j) => sectionAt(i, j, dir));
  }
  strip(body, m.tile, end, 20, (i, j) => {
    const [x, y, z] = sectionAt(i, j + 4, -1);
    return [x, y, z, (x - z) / 8.48, (x + z) / 8.48];
  });
  strip(body, m.black, end, 1, (i, j) => sectionAt(i, 24, j === 0 ? 1 : -1));
  strip(body, m.black, 1, 24, (i, j) => sectionAt(end, j, i === 0 ? 1 : -1));
}

function rudder(root, m) {
  // The split trailing edge swings on a swept hinge.
  const edge = v(-13.96, 4.11, 0),
    axis = v(-3.08, 5.05, 0).normalize();
  const hinges = [];
  for (const s of sides) {
    const fin = group(root);
    const rows = [
      [1.89, -8.69, -13.45, 0.365],
      [2.86, -8.94, -13.7, 0.339],
      [4.11, -10.08, -13.96, 0.315],
      [8.97, -14.99, -16.92, 0.166],
      [9.6, -15.71, -17.27, 0.157],
      [9.98, -16.52, -17.52, 0.14],
    ];
    for (const [a, b, material] of [
      [0, 2, m.tile],
      [2, 16, m.blanket],
    ]) {
      strip(fin, material, rows.length - 1, b - a, (i, j) => {
        const [y, front, back, r] = rows[i],
          u = (a + j) / 16;
        const x = lerp(front, back, u);
        return [x, y, s * r * Math.sqrt(u) * (1.9 - 1.3 * u), -x / 6, y / 6];
      });
    }
    strip(fin, m.black, 1, rows.length - 1, (k, j) => {
      const [y, , x, r] = rows[j];
      return [x, y, k * 0.6 * s * r];
    });
    strip(fin, m.edge, 16, 1, (i, j) => {
      const u = i / 16;
      return [lerp(-16.52, -17.52, u), 9.98, s * j * 0.14 * Math.sqrt(u) * (1.9 - 1.3 * u)];
    });
    bake(fin);
    const leaf = group(root, ...edge);
    const brake = [
      [4.105, -13.99, -15.72, 0.183],
      [8.97, -16.96, -18.37, 0.096],
      [9.6, -17.31, -18.52, 0.091],
      [9.98, -17.56, -18.43, 0.079],
    ];
    for (const side of [0, 1]) {
      strip(leaf, side ? m.rudder : m.nickel, brake.length - 1, 1, (i, j) => {
        const [y, fore, aft, r] = brake[i];
        const x = lerp(fore, aft, j);
        return [x - edge.x, y - edge.y, s * (0.008 + side * r * (1 - 0.57 * j)), j, (y - 4.105) / 5.875];
      });
    }
    for (const j of [0, 1]) {
      strip(leaf, m.black, brake.length - 1, 1, (i, k) => {
        const [y, fore, aft, r] = brake[i];
        return [lerp(fore, aft, j) - edge.x, y - edge.y, s * (0.008 + k * r * (1 - 0.57 * j))];
      });
    }
    for (const i of [0, brake.length - 1])
      strip(leaf, m.black, 1, 1, (k, j) => {
        const [y, fore, aft, r] = brake[i];
        return [lerp(fore, aft, j) - edge.x, y - edge.y, s * (0.008 + k * r * (1 - 0.57 * j))];
      });
    bake(leaf);
    hinges.push(leaf);
  }
  return (t) => {
    const spread = 0.13 * smoothstep(t, e.taem, e.approach) + 0.64 * smoothstep(t, e.touch, e.touch + 2.7);
    hinges.forEach((leaf, i) => leaf.quaternion.setFromAxisAngle(axis, sides[i] * spread));
  };
}

function engine(body, m, exit, radius, length) {
  // One return profile for the lip, both sides of the bell and throat.
  const g = group(body, ...exit);
  const profile = [
    [0, 0.29],
    [0.09, 0.27],
    [0.47, 0.42],
    [0.73, 0.66],
    [0.87, 0.87],
    [0.96, 1],
    [1, 1],
    [0.925, 0.87],
    [0.812, 0.67],
    [0.64, 0.49],
    [0.51, 0.34],
    [0.52, 0.25],
    [0.62, 0.1],
    [0.62, 0],
  ];
  const points = profile.map(([r, u]) => new T.Vector2(r * radius, (1 - u) * length));
  part(g, new T.LatheGeometry(points, 48), m.nickel).rotation.z = -PI / 2;
  for (const i of [6, 7, 8, 9]) {
    const { x, y } = points[i];
    ring(g, y, 0, 0, x, radius * 0.023, m.steel).rotation.y = PI / 2;
  }
  if (radius > 1) {
    for (let i = 0; i < 24; i++) {
      const loop = group(g);
      loop.rotation.x = (i * PI) / 12;
      for (let j = 6; j < 9; j++) {
        const a = points[j],
          b = points[j + 1];
        rod(loop, v(a.y, a.x, 0), v(b.y, b.x, 0), 0.015, m.steel);
      }
    }
    ring(g, 0.59 * length, 0, 0, 0.582 * radius, 0.105, m.black).rotation.y = PI / 2;
  }
  return g;
}

function engines(body, m) {
  for (const [i, p] of ssme.entries()) {
    const axis = ssmeAxes[i];
    const attach = p.clone().addScaledVector(axis, (-14.41 - p.x) / axis.x);
    const bell = engine(body, m, p, 1.19, (p.x + 14.04) / axis.x);
    bell.quaternion.setFromUnitVectors(v(-1, 0, 0), axis);
    ring(body, ...attach, 0.733, 0.104, m.black).rotation.y = PI / 2;
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8,
        y = attach.y + 0.79 * cos(a),
        z = attach.z + 0.79 * sin(a);
      rod(body, v(-14.356, y, z), v(-14.439, y, z), 0.038, m.steel);
    }
  }
  for (const p of oms) {
    engine(body, m, p, 0.59, 1.65);
    ring(body, -14.542, p.y, p.z, 0.38, 0.041, m.steel).rotation.y = PI / 2;
  }
  for (const s of sides) {
    const pod = [
      [-14.52, 2.62, 1.44, 0.95, 1.22],
      [-13.78, 2.54, 1.53, 1.27, 1.45],
      [-11.15, 2.39, 1.44, 1.36, 1.72],
      [-10.16, 2.28, 1.33, 1.19, 1.51],
      [-9.33, 2.17, 1.04, 1.02, 1.21],
      [-8.88, 2.06, 0.89, 0.72, 0.84],
      [-8.75, 1.97, 0.77, 0, 0],
    ];
    strip(body, m.blanket, pod.length - 1, 32, (i, j) => {
      const [x, z, y, rz, ry] = pod[i];
      const a = (2 * PI * j) / 32;
      return [x, y + ry * cos(a), s * (z + rz * sin(a)), (x + 15) / 6, j / 16];
    });
    strip(body, m.tile, 1, 32, (u, j) => {
      const [x, z, y, rz, ry] = pod[0];
      const a = (2 * PI * j) / 32;
      return [x, y + ry * u * cos(a), s * (z + rz * u * sin(a)), 0.5 + 0.5 * u * sin(a), 0.5 + 0.5 * u * cos(a)];
    });
    plate(body, -13.938, 0.62, 3.17 * s, 1.374, 1.22, 1.27, m.black, 0.09);
    plate(body, -14.601, 0.53, 3.19 * s, 0.085, 0.41, 1.038, m.nickel, 0.027);
    for (let i = 0; i < 3; i++) {
      const z = (2.86 + 0.33 * i) * s;
      ring(body, -14.65, 0.53, z, 0.152, 0.009, m.steel).rotation.y = PI / 2;
      for (const d of sides)
        rod(body, v(-14.632, 0.53 + d * 0.164, z), v(-14.672, 0.53 + d * 0.164, z), 0.014, m.steel);
    }
    for (let i = 0; i < 4; i++) {
      const x = -14.36 + 0.344 * i;
      rod(body, v(x, 0.62, s * 3.54), v(x, 0.62, s * 3.837), 0.091, m.nickel, 0.135, 18);
      ring(body, x, 0.62, s * 3.84, 0.131, 0.013, m.edge);
    }
  }
  for (const p of rcs) {
    const s = Math.sign(p.x);
    rod(body, p.clone().add(v(-s * 0.28, 0, 0)), p, 0.068, m.black, 0.126, 24);
    ring(body, p.x, p.y, p.z, 0.126, 0.014, m.nickel).rotation.y = PI / 2;
  }
  // Aft body flap and the two external-tank propellant disconnects.
  plate(body, -15.33, -3.73, 0, 2.23, 0.248, 5.35, m.black, 0.084).rotation.z = 0.22;
  for (const s of sides) {
    ring(body, -9.45, -4.116, s * 1.83, 0.307, 0.049, m.nickel).rotation.x = PI / 2;
    plate(body, -12.25, -1.25, s * 2.839, 0.89, 0.76, 0.08, m.nickel, 0.03);
    for (const y of [-1.07, -1.43])
      rod(body, v(-12.25, y, s * 2.85), v(-12.25, y, s * 2.933), 0.122, m.black, 0.16, 18);
  }
}

function undercarriage(root, m, side) {
  const nose = side === 0;
  const x = nose ? 14.96 : -5.33,
    z = side * 3.48,
    height = nose ? 5.09 : 5.96;
  const r = nose ? 0.41 : 0.6,
    width = nose ? 0.235 : 0.478;
  const pivot = group(root, x, nose ? -2.93 : -3.51, z);
  pivot.name = nose ? "Nose gear" : side < 0 ? "Port gear" : "Starboard gear";
  const axle = pivot.position.y + height;
  const strut = group(pivot);
  const wheels = group(pivot, 0, -axle, 0);
  wheels.name = "Wheels";
  rod(strut, v(), v(0, -axle, 0), 0.13, m.steel, 0.09, 20);
  for (const s of sides) {
    const d = width * s;
    rod(strut, v(0, -axle, 0.045 * s), v(0, -axle, d), 0.128, m.nickel, 0.11, 16);
    rod(strut, v(0.38, -0.26, s * 0.61), v(0, -axle + 0.69, 0), 0.054, m.white);
    ring(strut, 0, -axle + 0.48 + 0.18 * s, 0, 0.145, 0.027, m.nickel).rotation.x = PI / 2;
    const tyre = group(wheels, 0, 0, d);
    // Revolved tyre shoulders, raised rim and inset carbon brake.
    const cross = [
      [0.54, -0.37],
      [0.73, -0.45],
      [0.89, -0.425],
      [0.975, -0.32],
      [1, -0.252],
      [1, -0.12],
      [0.975, -0.11],
      [1, -0.094],
      [1, 0.094],
      [0.975, 0.11],
      [1, 0.12],
      [1, 0.252],
      [0.975, 0.32],
      [0.89, 0.425],
      [0.73, 0.45],
      [0.54, 0.37],
    ];
    const points = cross.map(([a, b]) => new T.Vector2(r * a, width * b));
    part(tyre, new T.LatheGeometry(points, 96), m.black).rotation.x = PI / 2;
    rod(tyre, v(0, 0, -width * 0.404), v(0, 0, width * 0.404), r * 0.55, m.steel, r * 0.55, 24);
    ring(tyre, 0, 0, d * 0.416, r * 0.43, r * 0.043, m.white);
    for (let i = 0; i < 8; i++) {
      const a = r * 0.301 * cos((i * PI) / 4),
        b = r * 0.301 * sin((i * PI) / 4);
      rod(tyre, v(a, b, d * 0.39), v(a, b, d * 0.416), r * 0.061, m.nickel);
    }
  }
  bake(strut);
  bake(wheels);
  const dirs = nose ? sides : [side];
  const doors = dirs.map((s) => {
    const g = group(root, x + 1.01, nose ? -3.19 : -3.91, z + s * (nose ? 0.73 : 0.98));
    const d = nose ? 0.71 : 1.86;
    const length = nose ? 2.95 : 3.83;
    const skin = plate(g, 0, 0, (-s * d) / 2, length, 0.097, d, m.tile);
    const uv = skin.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * length) / 6, (uv.getY(i) * d) / 6);
    plate(g, 0, 0.049, (-s * d) / 2, nose ? 2.74 : 3.69, 0.048, d - 0.16, m.white);
    bake(g);
    return (angle) => {
      g.visible = angle > 0;
      g.rotation.x = -s * angle;
    };
  });
  return (t) => {
    const opening = smoothstep(t, e.gear, e.gear + 2.2);
    const lowered = smoothstep(t, e.gear + 0.88, e.locked);
    pivot.visible = lowered > 0;
    pivot.rotation.z = ((1 - lowered) * PI) / 2;
    for (const set of doors) set(1.522 * opening);
    // Raise the folded strut to clear the underside of the wing.
    pivot.position.y = axle - height + 0.57 * (1 - lowered);
    const contact = nose ? e.nose : e.touch;
    wheels.rotation.z = t <= contact ? 0 : -(rolloutMetres(t) - rolloutMetres(contact)) / r;
  };
}

export function buildOrbiter() {
  const vehicle = new T.Group(),
    body = group(vehicle);
  vehicle.name = "Discovery";
  body.name = "OV-103";
  const m = shuttleFinishes();
  if (m.tile.map) {
    m.tile.map.wrapS = m.tile.map.wrapT = m.blanket.map.wrapS = m.blanket.map.wrapT = T.RepeatWrapping;
  }
  fuselage(body, m);
  engines(body, m);
  for (const s of sides) wing(body, m, s);
  bake(body);
  const brakes = rudder(vehicle, m);
  const doors = sides.map((s) => bayDoor(vehicle, m, s));
  const trucks = [...sides, 0].map((s) => undercarriage(vehicle, m, s));
  const hubble = buildHubble(vehicle, m);
  function update(t) {
    for (const set of doors) set(t);
    for (const set of trucks) set(t);
    brakes(t);
    hubble.update(t);
  }
  update(e.pad);
  return { group: vehicle, body, hst: hubble.hst, update };
}
