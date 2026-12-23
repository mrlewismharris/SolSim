import * as T from "three";
import { group } from "./falcon.js";
import { griffinMount } from "./griffin-orbit.js";
import {
  plate,
  rod,
  wire,
  panel,
  part,
  optic,
  ring,
  bake,
  v,
  nameplate,
} from "./griffin-hardware.js";
const pi = Math.PI;

// Illustrative payload adapter. Its origin is Griffin's foot plane, above
// the tapered fairing skirt. The open collar clears the seven engine bells.
export function griffinAdapter(upper, m) {
  const mount = group(upper, 0, griffinMount);
  mount.name = "Griffin payload adapter";
  const base = 14.65 - mount.position.y; // top of Falcon's forward fitting
  part(mount, new T.CylinderGeometry(1.12, 1.49, -base, 48, 1, true),
    m.black, 0, base / 2, 0);
  for (const [y, radius, finish] of [
    [base + .04, 1.48, m.alloy], [0, 1.12, m.alloy],
    [.71, 1.12, m.bronze], [.79, 1.12, m.alloy],
  ]) ring(mount, 0, y, 0, radius, .045, finish).rotation.x = pi / 2;
  const at = (angle, y) => v(1.12 * Math.cos(angle), y, 1.12 * Math.sin(angle));
  for (let i = 0; i < 12; i++) {
    const a = i * pi / 6;
    rod(mount, at(a, 0), at(a + (i % 2 ? -1 : 1) * pi / 6, .75), .045, m.alloy);
  }
  return bake(mount);
}

// Deck height and foot plane also anchor both deployment animations.
export function landerBody(parent, m) {
  const body = group(parent);
  for (const y of [0.92, 1.98]) {
    plate(body, 0, y, 0, 2.65, 0.17, 2.65, m.black, 0.045);
    for (const s of [-1, 1]) {
      plate(body, 0, y + s * 0.076, 0, 2.69, 0.028, 2.69, m.alloy, 0.012);
      plate(body, s * 1.331, y, 0, 0.018, 0.12, 2.64, m.white);
      plate(body, 0, y, s * 1.331, 2.64, 0.12, 0.018, m.white);
      for (let i = -7; i <= 7; i++) {
        rod(
          body,
          v(1.34 * s, y, i * 0.174),
          v(1.35 * s, y, i * 0.174),
          0.019,
          m.black,
          0.019,
          6,
        );
        rod(
          body,
          v(i * 0.174, y, 1.34 * s),
          v(i * 0.174, y, 1.35 * s),
          0.019,
          m.black,
          0.019,
          6,
        );
      }
    }
  }
  plate(body, 0, 1.45, 0, 1.82, 0.88, 1.82, m.foil, 0.08);
  for (const s of [-1, 1]) {
    for (let i = -3; i <= 3; i++) {
      plate(body, s * 0.352, 2.074, i * 0.362, 0.68, 0.008, 0.345, m.silver);
      for (const j of [-1, 1])
        rod(
          body,
          v(s * 0.678, 2.078, i * 0.362 + j * 0.123),
          v(s * 0.678, 2.089, i * 0.362 + j * 0.123),
          0.014,
          m.black,
          0.014,
          6,
        );
    }
    for (const j of [-1, 1]) {
      const pack = group(body, s * 0.985, 0.823, j * 0.936);
      plate(pack, 0, -0.041, 0, 0.46, 0.089, 0.295, m.foil, 0.022);
      for (const x of [-0.15, 0.15])
        plate(pack, x, -0.084, 0, 0.026, 0.027, 0.3, m.chrome);
    }
    rod(
      body,
      v(1.039 * s, 2.106, 1.332),
      v(1.102 * s, 2.106, 1.332),
      0.036,
      m.bronze,
    );
    plate(body, s * 0.91, 2.077, 0, 0.36, 0.014, 2.63, m.black);
    for (const j of [-1, 1])
      plate(body, s * 0.91 + j * 0.19, 2.09, 0, 0.016, 0.036, 2.64, m.chrome);
    panel(body, m, 0, 1.45, 1.416 * s, 2.12, 0.78).rotation.y = s > 0 ? 0 : pi;
    for (const dx of [-0.99, 0, 0.99])
      rod(body, v(dx, 1.04, 1.446 * s), v(dx, 1.85, 1.446 * s), 0.009, m.alloy);
    for (const z of [-1, 1]) leg(body, m, s, z);
  }
  // Equipment bays and heat rejection panels on the opposite face.
  for (let i = -2; i <= 2; i++) {
    plate(body, -1.22, 1.45, i * 0.413, 0.32, 0.79, 0.392, m.white, 0.024);
    for (let k = -2; k <= 2; k++)
      plate(
        body,
        -1.386,
        1.45,
        i * 0.413 + k * 0.07,
        0.014,
        0.74,
        0.009,
        m.alloy,
      );
  }
  const bay = group(body, 1.28, 1.44, 0);
  bay.rotation.y = pi / 2;
  plate(bay, 0, 0, 0, 2.15, 0.84, 0.15, m.foil, 0.04);
  for (const s of [-1, 1]) {
    plate(bay, s * 0.32, 0, 0.09, 0.04, 0.86, 0.03, m.alloy);
    wire(
      bay,
      [
        [s * 0.28, -0.33, 0.13],
        [s * 0.48, -0.35, 0.13],
        [s * 0.6, -0.22, 0.14],
        [s * 0.65, 0.05, 0.18],
      ],
      0.024,
      m.black,
    );
    rod(
      bay,
      v(s * 0.28, -0.33, 0.075),
      v(s * 0.28, -0.33, 0.153),
      0.038,
      m.alloy,
      0.031,
      6,
    );
    plate(bay, s * 0.248, 0.12, 0.22, 0.035, 0.46, 0.4, m.black, 0.015);
    plate(bay, s * 0.248, 0.12, 0.43, 0.04, 0.45, 0.018, m.alloy);
  }
  plate(bay, 0, 0.34, 0.24, 0.57, 0.14, 0.55, m.silver, 0.02);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      plate(
        bay,
        s * 0.25,
        0.255 - i * 0.084,
        0.445,
        0.025,
        0.028,
        0.014,
        m.black,
      );
    }
    rod(
      bay,
      v(s * 0.113, 0.25, 0.31),
      v(s * 0.113, 0.28, 0.31),
      0.016,
      m.bronze,
    );
  }
  plate(bay, 0, 0.34, 0.525, 0.61, 0.117, 0.02, m.black);
  for (let i = -4; i <= 4; i++)
    plate(bay, i * 0.062, 0.34, 0.54, 0.025, 0.077, 0.015, m.alloy);
  plate(bay, 0.71, 0.1, 0.13, 0.53, 0.48, 0.18, m.white, 0.04);
  optic(bay, m, 0.73, 0.15, 0.22, 0.152);
  optic(bay, m, 0.51, 0.01, 0.22, 0.051);
  dish(bay, m);
  nameplate(bay, "GRIFFIN-1", 0, 0.54, 0.068, 0.73);
  for (let i = 0; i < 7; i++) {
    const x = i ? 0.72 * Math.cos((i * pi) / 3) : 0,
      z = i ? 0.72 * Math.sin((i * pi) / 3) : 0;
    const bell = group(body, x, 0.43, z);
    rod(bell, v(0, 0.34, 0), v(0, 0.377, 0), 0.101, m.black, 0.172, 24);
    rod(bell, v(0, 0.377, 0), v(0, 0.4, 0), 0.173, m.bronze, 0.192, 24);
    for (let j = 0; j < 4; j++) {
      const mount = group(bell);
      mount.rotation.y = (j * pi) / 2;
      rod(mount, v(0.09, 0.275, 0), v(0.24, 0.405, 0), 0.015, m.chrome);
    }
    part(
      bell,
      new T.LatheGeometry(
        [
          [0.168, 0],
          [0.175, 0.014],
          [0.165, 0.087],
          [0.13, 0.2],
          [0.064, 0.31],
          [0.067, 0.4],
        ].map((p) => new T.Vector2(...p)),
        32,
      ),
      m.black,
    );
    for (const [y, r] of [
      [0.011, 0.175],
      [0.088, 0.165],
      [0.2, 0.13],
      [0.31, 0.068],
    ])
      ring(bell, 0, y, 0, r, 0.009, m.alloy).rotation.x = pi / 2;
    wire(
      bell,
      [
        [0.1, 0.4, 0],
        [0.14, 0.27, 0],
        [0.18, 0.14, 0],
        [0.17, 0.09, 0],
      ],
      0.012,
      m.copper,
    );
  }
  return bake(body);
}

function leg(body, m, s, z) {
  const tank = group(body, s * 0.89, 1.45, z * 0.89);
  part(tank, new T.SphereGeometry(0.516, 32, 20), m.foil).scale.y = 0.9;
  for (const angle of [0, pi / 2]) {
    const band = ring(tank, 0, 0, 0, 0.516, 0.018, m.alloy);
    band.rotation.y = angle;
    band.scale.y = 0.91;
  }
  ring(tank, 0, 0, 0, 0.518, 0.016, m.bronze).rotation.x = pi / 2;
  const foot = v(s * 1.57, 0.07, z * 1.57);
  const base = group(body, foot.x, 0, foot.z);
  rod(base, v(0, 0, 0), v(0, 0.032, 0), 0.212, m.black, 0.218, 28);
  rod(base, v(0, 0.032, 0), v(0, 0.095, 0), 0.215, m.alloy, 0.09, 28);
  for (let j = 0; j < 8; j++) {
    const a = (j * pi) / 4;
    rod(
      base,
      v(0, 0.102, 0),
      v(0.2 * Math.cos(a), 0.034, 0.2 * Math.sin(a)),
      0.011,
      m.chrome,
    );
  }
  part(base, new T.SphereGeometry(0.082, 16, 10), m.black, 0, 0.122, 0);
  for (const [i, anchor] of [
    v(s * 1.28, 1.93, z * 1.28),
    v(s * 0.53, 0.92, z * 1.29),
    v(s * 1.29, 0.92, z * 0.53),
  ].entries()) {
    const at = (u) => foot.clone().lerp(anchor, u);
    const r = i ? 0.033 : 0.067;
    rod(body, at(0.02), anchor, 0.7 * r, m.chrome);
    rod(body, at(0.24), at(0.92), r, i ? m.black : m.white, r, 16);
    for (const u of [0.21, 0.26, 0.81, 0.92])
      rod(
        body,
        at(u),
        at(u + 0.028),
        1.18 * r,
        u === 0.26 ? m.bronze : m.alloy,
      );
    part(
      body,
      new T.SphereGeometry(r * 1.45, 12, 8),
      m.alloy,
      anchor.x,
      anchor.y,
      anchor.z,
    );
  }
  wire(
    body,
    [
      [1.3 * s, 1.84, 1.24 * z],
      [1.46 * s, 1.42, 1.41 * z],
      [1.53 * s, 0.75, 1.42 * z],
      [1.58 * s, 0.48, 1.47 * z],
    ],
    0.015,
    m.black,
  );
  rod(
    body,
    v(1.58 * s, 0.48, 1.47 * z),
    v(1.5 * s, 0.48, 1.5 * z),
    0.021,
    m.alloy,
  );
  const jets = group(body, s * 1.34, 1.79, z * 1.34);
  plate(jets, 0, 0, 0, 0.17, 0.17, 0.17, m.silver, 0.022);
  for (const dir of [v(s, 0, 0), v(0, 0, z), v(0, 1, 0)]) {
    const at = (t) => dir.clone().multiplyScalar(t);
    rod(jets, at(0.07), at(0.16), 0.042, m.bronze);
    rod(jets, at(0.15), at(0.25), 0.036, m.black, 0.071, 20);
    rod(jets, at(0.248), at(0.26), 0.074, m.alloy, 0.074, 20);
    rod(jets, at(0.258), at(0.261), 0.067, m.black, 0.067, 20);
  }
  plate(body, s * 1.16, 0.786, z * 1.16, 0.22, 0.14, 0.23, m.silver, 0.024);
  optic(body, m, s * 1.16, 0.712, z * 1.16, 0.087).rotation.x = pi / 2;
}

function dish(bay, m) {
  const mount = group(bay, -0.75, 0.06, 0.09);
  rod(mount, v(), v(0, 0, 0.21), 0.095, m.black);
  const bowl = group(mount, 0, 0, 0.19);
  bowl.rotation.x = pi / 2 - 0.26;
  const profile = Array.from(
    { length: 16 },
    (_, i) => new T.Vector2((0.342 * i) / 15, 0.118 * (i / 15) ** 2),
  );
  part(bowl, new T.LatheGeometry(profile, 48), m.white);
  ring(bowl, 0, 0.118, 0, 0.342, 0.01, m.alloy).rotation.x = pi / 2;
  for (let i = 0; i < 3; i++)
    rod(
      bowl,
      v(
        0.31 * Math.cos((i * 2 * pi) / 3),
        0.105,
        0.31 * Math.sin((i * 2 * pi) / 3),
      ),
      v(0, 0.328, 0),
      0.006,
      m.black,
    );
  for (let j = 0; j < 12; j++) {
    const a = (pi * j) / 6;
    rod(
      bowl,
      v(0.32 * Math.cos(a), 0.102, 0.32 * Math.sin(a)),
      v(0.32 * Math.cos(a), 0.114, 0.32 * Math.sin(a)),
      0.007,
      m.alloy,
      0.007,
      6,
    );
  }
  rod(bowl, v(0, 0.28, 0), v(0, 0.35, 0), 0.032, m.bronze, 0.024);
  rod(bowl, v(0, 0.35, 0), v(0, 0.38, 0), 0.029, m.black);
}
