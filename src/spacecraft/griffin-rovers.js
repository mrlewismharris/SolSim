import * as T from "three";
import { group } from "./falcon.js";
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

// Model one wheel in unit radii with the axle along X, then share its
// geometry across all four driven hubs. Keep both faces open on FLIP.
function wheel(m, small) {
  const w = new T.Group();
  const axle = (a, b, r, mat) => rod(w, v(a, 0, 0), v(b, 0, 0), r, mat, r, 36);
  axle(-0.39, 0.39, 0.32, m.black);
  axle(-0.41, 0.41, 0.23, m.bronze);
  axle(-0.43, 0.43, 0.16, m.alloy);
  axle(-0.44, 0.44, 0.09, m.black);
  const hoop = (x, r, width, mat) =>
    (ring(w, x, 0, 0, r, width, mat).rotation.y = pi / 2);
  for (const s of [-1, 1]) {
    hoop(s * 0.36, 0.32, 0.032, m.alloy);
    hoop(s * 0.34, 0.75, 0.045, m.alloy);
    hoop(s * 0.36, 0.93, 0.028, small ? m.bronze : m.black);
    for (let i = 0; i < 8; i++) {
      const a = (i * pi) / 4;
      const radial = (x, r, angle = a) =>
        v(s * x, r * Math.cos(angle), r * Math.sin(angle));
      rod(
        w,
        radial(0.38, 0.26),
        radial(0.415, 0.26),
        0.027,
        m.chrome,
        0.027,
        6,
      );
      for (const d of [-1, 1])
        rod(
          w,
          radial(0.32, 0.29),
          radial(0.34, 0.75, a + d * 0.27),
          small ? 0.035 : 0.042,
          small ? m.alloy : m.bronze,
          0.026,
          6,
        );
    }
  }
  if (small) {
    part(
      w,
      new T.CylinderGeometry(0.93, 0.93, 0.7, 40, 1, true),
      m.black,
    ).rotation.z = pi / 2;
  } else {
    // Spaced transverse ribs and a woven, compliant outer tread.
    for (let i = -4; i <= 4; i++)
      hoop(i * 0.084, 0.952 - 0.045 * (i / 4) ** 2, 0.016, m.rubber);
  }
  const count = small ? 18 : 40;
  for (let j = 0; j < count; j++) {
    const spoke = group(w);
    spoke.rotation.x = (j * 2 * pi) / count;
    if (!small) {
      for (const s of [-1, 1])
        rod(
          spoke,
          v(s * 0.34, 0.75, 0),
          v(s * 0.36, 0.93, 0.086),
          0.024,
          m.alloy,
          0.017,
          5,
        );
    }
    for (const s of [-1, 1]) {
      const rib = plate(
        spoke,
        // Leave a narrow central groove between CubeRover tread blocks.
        s * (small ? 0.195 : 0.18),
        0.957,
        0,
        0.38,
        0.057,
        small ? 0.059 : 0.047,
        small ? m.chrome : m.alloy,
      );
      rib.rotation.y = s * 0.18;
      if (!small) rib.rotation.z = -s * 0.115;
    }
  }
  return bake(w);
}

function cubeBus(body, m) {
  plate(body, 0, 0.043, 0, 0.283, 0.124, 0.337, m.foil, 0.018);
  for (const y of [-0.015, 0.108])
    plate(body, 0, y, 0, 0.294, 0.009, 0.356, m.alloy, 0.003);
  for (const s of [-1, 1]) {
    rod(body, v(0.113 * s, 0.126, 0), v(0.113 * s, 0.149, 0), 0.009, m.bronze);
    ring(body, 0.113 * s, 0.151, 0, 0.009, 0.003, m.alloy);
    for (const z of [-0.155, 0.155])
      plate(body, s * 0.14, 0.045, z, 0.012, 0.122, 0.022, m.black);
    for (const z of [-0.088, 0.084])
      plate(body, s * 0.142, 0.046, z, 0.009, 0.11, 0.013, m.bronze);
    wire(
      body,
      [
        [s * 0.147, 0.082, -0.146],
        [s * 0.157, 0.061, -0.075],
        [s * 0.155, 0.036, 0.052],
        [s * 0.147, 0.078, 0.145],
      ],
      0.004,
      m.copper,
    );
    for (let j = -2; j <= 2; j++)
      rod(
        body,
        v(s * 0.127, 0.109, j * 0.071),
        v(s * 0.127, 0.116, j * 0.071),
        0.005,
        m.black,
        0.005,
        6,
      );
    plate(body, s * 0.122, 0.057, 0.175, 0.033, 0.083, 0.016, m.alloy, 0.003);
    for (const y of [0.032, 0.081])
      rod(body, v(s * 0.122, y, 0.181), v(s * 0.122, y, 0.186), 0.006, m.black);
  }
  panel(body, m, 0, 0.121, 0, 0.278, 0.334, 0.011).rotation.x = -pi / 2;
  plate(body, 0, 0.075, 0.182, 0.195, 0.052, 0.041, m.black, 0.008);
  for (const x of [-0.065, 0.065]) optic(body, m, x, 0.075, 0.2, 0.021);
  plate(body, 0, 0.075, 0.206, 0.046, 0.019, 0.009, m.silver);
  nameplate(body, "CubeRover", 0, 0.016, 0.171, 0.177);
  for (const x of [-0.083, 0.083]) {
    plate(body, x, 0.048, -0.179, 0.092, 0.075, 0.022, m.silver, 0.006);
    optic(body, m, x, 0.05, -0.192, 0.021).rotation.y = pi;
  }
}

function flipBus(body, m) {
  plate(body, 0, 0.156, 0, 1.34, 0.397, 1.51, m.silver, 0.064);
  plate(body, 0, 0.401, 0, 1.43, 0.102, 1.65, m.white, 0.023);
  plate(body, 0, 0.463, 0, 1.35, 0.025, 1.58, m.black);
  const array = panel(body, m, 0, 0.99, -0.79, 1.39, 1.03);
  array.rotation.y = pi;
  nameplate(body, "ASTROLAB", 0, 1.071, -0.75, 0.81);
  for (const s of [-1, 1]) {
    rod(
      body,
      v(s * 0.57, 0.462, -0.33),
      v(s * 0.57, 1.3, -0.775),
      0.024,
      m.chrome,
    );
    rod(
      body,
      v(s * 0.57, 0.444, -0.765),
      v(s * 0.57, 1.5, -0.765),
      0.025,
      m.alloy,
    );
    plate(body, s * 0.44, 0.58, -0.12, 0.35, 0.205, 0.83, m.foil, 0.025);
    plate(body, s * 0.44, 0.694, -0.12, 0.334, 0.023, 0.815, m.white);
    for (let i = 0; i < 9; i++)
      plate(
        body,
        s * 0.44,
        0.712,
        0.048 * i - 0.36,
        0.25,
        0.013,
        0.017,
        m.alloy,
      );
    plate(body, s * 0.67, 0.176, 0, 0.06, 0.311, 1.34, m.white, 0.014);
    plate(body, s * 0.466, 0.187, 0.808, 0.363, 0.301, 0.171, m.black, 0.021);
    optic(body, m, s * 0.474, 0.205, 0.889, 0.107);
    optic(body, m, s * 0.321, 0.136, 0.89, 0.035);
    plate(body, s * 0.61, 0.54, 0.598, 0.134, 0.13, 0.314, m.bronze, 0.012);
    for (const y of [0.07, 0.31])
      rod(
        body,
        v(s * 0.704, y, -0.666),
        v(s * 0.704, y, 0.666),
        0.019,
        m.alloy,
      );
    for (const mat of [m.copper, m.black]) {
      const x = s * (mat === m.copper ? 0.196 : 0.158);
      wire(
        body,
        [
          [x, 0.504, -0.72],
          [x, 0.59, -0.43],
          [x, 0.51, 0.07],
          [x * 1.5, 0.513, 0.31],
          [s * 0.57, 0.55, 0.49],
        ],
        0.014,
        mat,
      );
    }
  }
  for (const side of [-1, 1]) {
    const rail = group(body, side * 0.707, 0.189, 0);
    rail.rotation.y = (side * pi) / 2;
    plate(rail, 0, 0, 0, 0.764, 0.213, 0.02, m.alloy, 0.008);
    plate(rail, 0, 0, 0.012, 0.701, 0.163, 0.025, m.black);
    nameplate(rail, "FLIP", 0, 0, 0.026, 0.35);
    for (const h of [-0.047, 0.047]) optic(rail, m, 0.224, h, 0.025, 0.037);
    for (const j of [-1, 1]) {
      plate(
        body,
        side * 0.443,
        0.583,
        -0.12 + 0.215 * j,
        0.353,
        0.212,
        0.026,
        m.alloy,
      );
      rod(
        body,
        v(side * 0.443, 0.704, -0.12 + 0.215 * j),
        v(side * 0.443, 0.724, -0.12 + 0.215 * j),
        0.021,
        m.black,
      );
    }
    for (let j = 0; j < 8; j++) {
      rod(
        body,
        v(side * 0.715, 0.4, 0.196 * j - 0.686),
        v(side * 0.724, 0.4, 0.196 * j - 0.686),
        0.013,
        m.black,
        0.013,
        6,
      );
    }
  }
  plate(body, 0, 0.2, 0.789, 0.52, 0.222, 0.09, m.white, 0.018);
  nameplate(body, "FLIP", 0, 0.206, 0.836, 0.445);
  plate(body, 0, 0.51, 0.416, 0.32, 0.074, 0.33, m.alloy, 0.02);
}

function sensorHead(head, m) {
  plate(head, 0, 0, 0, 0.58, 0.19, 0.197, m.silver, 0.022);
  plate(head, 0, 0, 0.101, 0.556, 0.162, 0.025, m.black);
  for (const x of [-0.193, 0.193]) optic(head, m, x, 0, 0.115, 0.071);
  optic(head, m, 0, 0, 0.115, 0.049);
  for (const [y, h, r, mat] of [
    [0.09, 0.032, 0.132, m.alloy],
    [0.122, 0.11, 0.114, m.lens],
    [0.232, 0.03, 0.129, m.white],
  ])
    rod(head, v(0, y, 0), v(0, y + h, 0), r, mat, r, 32);
  plate(head, 0, -0.117, 0, 0.23, 0.051, 0.179, m.black, 0.015);
}

export function rover(parent, m, small) {
  const root = group(parent),
    chassis = group(root),
    body = group(chassis),
    wheels = [];
  const radius = small ? 0.081 : 0.345,
    track = small ? 0.19 : 0.91,
    axle = small ? 0.155 : 0.75;
  chassis.position.y = radius;
  const tire = wheel(m, small);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const hub = tire.clone();
      hub.scale.setScalar(radius);
      hub.position.set(x * track, 0, z * axle);
      chassis.add(hub);
      wheels.push(hub);
      const drive = group(body, hub.position.x, 0, hub.position.z);
      // Mirror only across X so the arms on both sides point inboard.
      drive.scale.setScalar(radius);
      if (x < 0) drive.rotation.y = pi;
      const inward = -z * x;
      rod(drive, v(-0.79, 0, 0), v(-0.36, 0, 0), 0.29, m.black, 0.29, 20);
      rod(drive, v(-0.67, 0, 0), v(-0.61, 0, 0), 0.313, m.chrome, 0.313, 20);
      if (!small) {
        for (const y of [0.21, 0.74]) {
          rod(
            drive,
            v(-0.64, 0.12, 0),
            v(-0.69, y, inward * 1.36),
            0.096,
            m.alloy,
            0.068,
          );
          rod(
            drive,
            v(-0.69, y, inward * 1.36),
            v(-0.49, y, inward * 1.36),
            0.142,
            m.black,
          );
        }
        wire(
          drive,
          [
            [-0.52, 0.17, 0],
            [-0.53, 0.54, inward * 0.42],
            [-0.56, 0.57, inward * 1.21],
            [-0.7, 0.63, inward * 1.5],
          ],
          0.034,
          m.copper,
        );
      }
    }
  let mast;
  if (small) cubeBus(body, m);
  else {
    flipBus(body, m);
    const support = group(body, 0, 0.546, 0.414);
    rod(support, v(), v(0, 0.83, 0), 0.045, m.alloy, 0.036, 20);
    for (const h of [0.008, 0.072, 0.42, 0.74])
      rod(support, v(0, h, 0), v(0, h + 0.043, 0), 0.061, m.black);
    wire(
      support,
      [
        [0.1, 0, 0],
        [0.05, 0.18, 0.046],
        [0.04, 0.59, 0.043],
        [0.07, 0.81, 0],
      ],
      0.012,
      m.bronze,
    );
    mast = group(chassis, 0, 1.49, 0.414);
    sensorHead(mast, m);
    bake(mast);
  }
  bake(body);
  return { root, chassis, mast, wheels, radius, track };
}
