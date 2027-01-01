// Lockheed SR-71A 61-7958. Metres from the mid-length station, with X
// forward, Y up and Z starboard. See docs/sr71-aircraft.md.
import * as T from "three";
import { v, plate, group, part, bake, ring, rod } from "./griffin-hardware.js";
import { afterburner } from "./sr71-model-exhaust.js";
import { sr71Finishes } from "./sr71-model-skin.js";
import { landingGear, dragChute } from "./sr71-model-recovery.js";

const { sin, cos, PI } = Math;
const { clamp, lerp } = T.MathUtils;
const sides = [-1, 1];

// Sample two coordinates on a lofted skin. Positions and UVs are shared
// across stations so the highlights can roll across the titanium sheets.
function surface(parent, mat, m, n, point) {
  const pos = [],
    uv = [],
    indices = [];
  for (let i = 0; i <= m; i++)
    for (let j = 0; j <= n; j++) {
      const [x, y, z, u = (17 + x) / 34, w = 0.5 - z / 17] = point(i, j);
      if (i && j) {
        const a = pos.length / 3;
        indices.push(a - n - 2, a - 1, a, a, a - n - 1, a - n - 2);
      }
      pos.push(x, y, z);
      uv.push(u, w);
    }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return part(parent, geometry, mat);
}

function fuselage(body, m) {
  // x, half breadth to the chine edge, edge height, crown, keel.
  const rows = [
    [15.45, 0.015, -0.36, -0.32, -0.4],
    [14.92, 0.61, -0.32, -0.07, -0.55],
    [14.15, 0.98, -0.29, 0.11, -0.65],
    [12.1, 1.45, -0.24, 0.365, -0.75],
    [11.05, 1.59, -0.21, 0.49, -0.77],
    [9.81, 1.71, -0.18, 0.55, -0.77],
    [8.45, 1.81, -0.16, 0.66, -0.75],
    [7, 1.86, -0.16, 0.86, -0.73],
    [5.52, 1.87, -0.15, 0.99, -0.72],
    [3.1, 1.87, -0.14, 1.01, -0.71],
    [-0.15, 1.87, -0.14, 1.01, -0.69],
    [-4.2, 1.87, -0.1, 1.02, -0.57],
    [-8.5, 1.82, 0, 1.02, -0.39],
    [-11.67, 1.45, 0.11, 0.98, -0.19],
    [-13, 0.82, 0.17, 0.91, 0.025],
    [-14.5, 0.69, 0.26, 0.84, 0.19],
    [-15.7, 0.41, 0.35, 0.72, 0.29],
    [-16.37, 0.115, 0.5, 0.61, 0.41],
  ];
  // Refine the NASA stations without introducing breaks in the chine.
  // Keep the fuselage on the measured stations at each knot.
  const columns = rows[0].map((_, k) => new T.SplineCurve(rows.map((r, i) => new T.Vector2(i, r[k]))));
  const skin = Array.from({ length: (rows.length - 1) * 4 + 1 }, (_, i) =>
    columns.map((c) => c.getPoint(i / ((rows.length - 1) * 4)).y),
  );
  for (const face of [1, -1]) {
    surface(body, face > 0 ? m.upper : m.lower, skin.length - 1, 40, (i, j) => {
      const [x, half, h, crown, keel] = skin[i];
      const a = (j - 20) / 20,
        b = Math.abs(a);
      const narrow = clamp((x - 10) / 5, 0, 1) + clamp((-x - 11) / 2, 0, 1);
      const contour = Math.exp(-((face > 0 ? 5.2 : 2.8) - 2.25 * narrow) * b * b) * (1 - b ** 4);
      return [x, lerp(h, face > 0 ? crown : keel, contour), a * half];
    });
  }
  rod(body, v(15.39, -0.36, 0), v(16.37, -0.394, 0), 0.043, m.alloy, 0.008, 16);
  rod(body, v(15.4, -0.36, 0), v(15.85, -0.375, 0), 0.046, m.panel, 0.034);
  rod(body, v(-16.37, 0.51, 0), v(-16.26, 0.51, 0), 0.114, m.seam, 0.14, 24);
  plate(body, -9.83, 1.022, 0, 1.5, 0.028, 0.61, m.seam, 0.012);
  plate(body, -9.83, 1.037, 0, 1.465, 0.024, 0.58, m.panel, 0.01);
  for (const sign of sides) {
    plate(body, -10.55, 1.045, 0.212 * sign, 0.06, 0.032, 0.05, m.alloy);
  }
  // Refuelling receptacle on the spine between the two chines.
  plate(body, 4.9, 1.004, 0, 1.19, 0.038, 0.585, m.edge, 0.013);
  plate(body, 4.9, 1.03, 0, 0.76, 0.018, 0.48, m.inlet);
  rod(body, v(4.9, 1.03, 0), v(4.9, 1.055, 0), 0.18, m.alloy, 0.18, 32);
  rod(body, v(4.9, 1.05, 0), v(4.9, 1.06, 0), 0.127, m.inlet, 0.127, 32);
  for (const sign of sides) {
    rod(body, v(5.33, 1.04, 0.246 * sign), v(5.66, 1.033, 0.05 * sign), 0.016, m.platinum);
  }
}

function wing(body, m, s) {
  // z, forward edge, trailing edge, thickness. The tip droops towards
  // the front spar and curves back up along the outboard elevon.
  const stations = [
    [0.7, 0, -13.91, 0.48],
    [1.82, -0.1, -14.19, 0.43],
    [3.15, -2.53, -14.56, 0.35],
    [3.55, -3.05, -12.74, 0.35],
    [4.78, -3.05, -12.74, 0.35],
    [5.18, -3.44, -14.13, 0.33],
    [5.65, -7.93, -13.96, 0.3],
    [7.87, -12.41, -13.46, 0.21],
    [8.17, -12.69, -13.28, 0.16],
    [8.4, -12.84, -13.12, 0.11],
    [8.47, -12.91, -13.01, 0.055],
  ];
  for (const face of sides) {
    surface(body, face > 0 ? m.upper : m.lower, stations.length - 1, 32, (i, j) => {
      const [z, fore, aft, thick] = stations[i],
        u = j / 32;
      const x = lerp(fore, aft, u);
      const y = -0.125 - x * 0.018 - Math.max(0, z - 4.3) * 0.077;
      const profile = Math.sqrt(u) * (1 - u) * 1.3;
      return [x, y + face * thick * profile, s * z];
    });
  }
  // All-moving vertical surface, canted 15 degrees towards the centre.
  const fin = [
    [1, -9.49, -14.23],
    [1.48, -9.9, -14.57],
    [1.76, -10.02, -14.48],
    [3.51, -11.95, -14.02],
    [3.62, -12.12, -13.94],
  ];
  for (const face of sides) {
    surface(body, m.tail, fin.length - 1, 12, (i, j) => {
      const [y, a, b] = fin[i],
        u = j / 12,
        x = lerp(a, b, u);
      const thickness = (3.83 - y) * 0.052 * Math.sqrt(u) * (1 - u) * 2.65;
      const z = s * (4.22 - (y - 1) * 0.268 + face * thickness);
      return [x, y, z, 0.43 + (s * face * (x + 12.52)) / 6, (y - 0.68) / 3];
    });
  }
}

function cockpit(body, m) {
  // Individual pressure suits and gold visors behind the smoked glazing.
  for (const [x, y] of [
    [10.41, 0.761],
    [8.686, 1.054],
  ]) {
    plate(body, x - 0.27, y - 0.1, 0, 0.15, 0.68, 0.58, m.seam, 0.042);
    part(body, new T.SphereGeometry(0.198, 20, 12), m.orange, x, y, 0);
    part(body, new T.SphereGeometry(0.179, 20, 12), m.visor, x + 0.061, y + 0.014, 0).scale.y = 0.86;
    for (const s of sides) {
      rod(body, v(x, y - 0.68, s * 0.23), v(x, y - 0.11, s * 0.145), 0.15, m.orange, 0.14);
      rod(body, v(x, y, s * 0.162), v(x, y, s * 0.205), 0.073, m.trim, 0.065, 18);
      rod(body, v(x, y, s * 0.207), v(x, y, s * 0.211), 0.026, m.strut, 0.03, 14);
      rod(body, v(x + 0.14, y - 0.119, s * 0.11), v(x + 0.26, y - 0.38, s * 0.22), 0.036, m.seam);
      rod(body, v(x - 0.036, y - 0.2, s * 0.22), v(x + 0.112, y - 0.43, s * 0.12), 0.034, m.strut);
      plate(body, x + 0.416, y - 0.23, s * 0.11, 0.227, 0.188, 0.16, m.seam, 0.014);
    }
  }
  // Angular pressure-glass frames and the two canopy latches.
  for (const [x, y, width] of [
    [10.38, 0.34, 0.567],
    [8.77, 0.533, 0.551],
  ]) {
    for (const s of sides) {
      plate(body, x, y, s * width, 0.32, 0.044, 0.017, m.trim, 0.005);
      plate(body, x, y, s * (width + 0.01), 0.16, 0.019, 0.014, m.orange);
      for (const offset of [-0.216, 0.216]) {
        rod(body, v(x + offset, y, s * (width - 0.023)), v(x + offset, y, s * width), 0.011, m.platinum);
      }
    }
  }
  // Canopy stations at the front, canopy bow, pilot's hatch, second bow,
  // observation windows and aft fairing. Side panes are cut between posts.
  const sections = [
    [11.62, 0.4, 0.33, 0.29],
    [10.91, 1.01, 0.54, 0.35],
    [10.13, 1.07, 0.555, 0.44],
    [9.76, 1.04, 0.553, 0.49],
    [9.21, 1.346, 0.49, 0.52],
    [8.85, 1.36, 0.53, 0.56],
    [8.48, 1.37, 0.54, 0.62],
    [7.87, 1.347, 0.529, 0.71],
    [7.33, 1.275, 0.48, 0.75],
    [6.75, 1.155, 0.414, 0.79],
    [6.29, 1.038, 0.332, 0.817],
    [6.1, 0.975, 0.28, 0.83],
  ];
  const points = sections.map(([x, y, width, base]) => [
    v(x, base - 0.315, -width * 1.27),
    v(x, base, -width),
    v(x, y - 0.14, -0.64 * width),
    v(x, y, 0),
    v(x, y - 0.14, 0.64 * width),
    v(x, base, width),
    v(x, base - 0.315, width * 1.27),
  ]);
  // A curved fairing blends the rear of the second hood into the spine.
  for (const s of sides) {
    const strip = s > 0 ? 5 : 1;
    for (let i = 0; i < points.length - 1; i++) {
      rod(body, points[i][strip], points[i + 1][strip], 0.017, m.gasket);
    }
  }
  // Adjacent panes share a bow and its fasteners. Build each edge only
  // once so the two sets of triangles cannot compete in the depth pass.
  const bows = new Set(), rails = new Set();
  for (let i = 0; i < sections.length - 1; i++) {
    for (let j = 0; j < 6; j++) {
      const glass =
        ((i === 0 || i === 3) && j >= 1 && j <= 4) || ((i === 1 || i === 5) && (j === 1 || j === 4));
      if (i >= 6 && j >= 1 && j <= 4) {
        if (j > 1) continue;
        surface(body, m.panel, 1, 16, (a, b) => {
          const [x, y, w, base] = sections[a + i];
          if (a + i === 6) {
            const k = Math.min(3, Math.floor(b / 4));
            return points[6][k + 1]
              .clone()
              .lerp(points[6][k + 2], b / 4 - k)
              .toArray();
          }
          const angle = ((b - 8) * PI) / 16;
          return [x, base + (y - base) * cos(angle), w * sin(angle)];
        });
      } else {
        surface(body, glass ? m.quartz : m.panel, 1, 1, (a, b) => points[a + i][b + j].toArray());
      }
      if (glass) {
        for (const side of [i, i + 1]) {
          const key = side * 7 + j;
          if (bows.has(key)) continue;
          bows.add(key);
          const a = points[side][j],
            b = points[side][j + 1];
          rod(body, a, b, 0.032, m.edge, 0.032, 12);
          if (j === 1 || j === 4)
            for (let k = 1; k < 6; k++) {
              const p = a.clone().lerp(b, k / 6);
              part(
                body,
                new T.SphereGeometry(0.0096, 6, 4),
                m.alloy,
                p.x,
                p.y,
                p.z + Math.sign(p.z) * 0.029,
              );
            }
        }
        for (const edge of [j, j + 1]) {
          const key = i * 7 + edge;
          if (rails.has(key)) continue;
          rails.add(key);
          rod(body, points[i][edge], points[i + 1][edge], 0.02, m.edge);
        }
      }
    }
  }
}

function engine(body, root, m, s) {
  const housing = group(body, -2.12, 0.2, s * 4.22);
  housing.rotation.z = -0.027;
  const stations = [
    [0, 0.766],
    [0.12, 0.812],
    [0.45, 0.86],
    [1.87, 0.883],
    [4.44, 0.931],
    [6.49, 0.945],
    [8.42, 0.936],
    [9.37, 0.915],
    [10.04, 0.89],
    [11.12, 0.785],
  ];
  surface(housing, m.intake, stations.length - 1, 64, (i, j) => {
    const [x, r] = stations[i],
      a = (j * PI) / 32;
    return [-x, r * sin(a), r * cos(a), x / 12, 1 - j / 64];
  });
  surface(housing, m.inlet, 1, 64, (i, j) => {
    const r = i ? 0.673 : 0.766;
    return [-1.38 * i, r * sin((j * PI) / 32), r * cos((j * PI) / 32)];
  });
  ring(housing, 0, 0, 0, 0.766, 0.011, m.edge).rotation.y = PI / 2;
  for (let i = 0; i < 6; i++) {
    const bracket = group(housing);
    bracket.rotation.x = ((i + 0.5) * PI) / 3;
    plate(bracket, -1, 0.575, 0, 0.46, 0.32, 0.035, m.edge);
    for (let j = 0; j < 8; j++) {
      plate(bracket, -1.56 - j * 0.106, 0.886, 0, 0.061, 0.017, 0.285, m.seam, 0.004);
    }
    plate(bracket, -0.96, 0.87, 0, 0.08, 0.025, 0.117, m.trim);
  }
  rod(housing, v(-1.4, 0, 0), v(-1.55, 0, 0), 0.71, m.inlet, 0.71, 48);
  const spike = group(root, -2.12, 0.2, 4.22 * s);
  spike.name = s === 1 ? "Starboard spike" : "Port spike";
  spike.rotation.z = -0.027;
  part(spike, new T.CylinderGeometry(.555, .6, 1.38, 64, 1, true), m.seam, -.91).rotation.z = -PI / 2;
  rod(spike, v(-0.22, 0, 0), v(1.52, 0, 0), 0.555, m.panel, 0.009, 64);
  ring(spike, -0.08, 0, 0, 0.513, 0.008, m.edge).rotation.y = PI / 2;
  for (let i = 0; i < 6; i++) {
    const mount = group(spike);
    mount.rotation.x = ((i + 0.5) * PI) / 3;
    // Narrow chine running up the shock cone.
    rod(mount, v(-0.15, 0.535, 0), v(1.44, 0.034, 0), 0.009, m.edge, 0.002, 6);
  }
  bake(spike);
  const end = group(housing, -11.32);
  const core = new T.MeshBasicMaterial({ color: 0x362217 });
  rod(end, v(0.77, 0, 0), v(0.78, 0, 0), 0.705, core, 0.705, 48);
  for (let i = 0; i < 24; i++) {
    const p = group(end);
    p.rotation.x = (i * PI) / 12;
    plate(p, 0.605, 0.805, 0, 1.22, 0.055, 0.22, i % 2 ? m.trim : m.petal).rotation.z = 0.118;
    plate(p, 0.66, 0.851, 0, 0.99, 0.023, 0.042, m.trim).rotation.z = 0.118;
    plate(p, 0.41, 0.72, 0, 0.87, 0.064, 0.193, m.seam).rotation.z = -0.058;
    rod(p, v(0.726, 0.22, 0), v(0.726, 0.69, 0), 0.017, m.trim);
  }
  for (const r of [0.226, 0.39, 0.59, 0.74]) ring(end, 0.708, 0, 0, r, 0.032, m.trim).rotation.y = PI / 2;
  const jet = afterburner(root, s);
  const lit = new T.Color(0xffa148);
  return ({ t = 0, mach = 0, burner = 0, unstart = 0, spikeLoss = unstart }) => {
    const loss = s === 1 ? unstart : 0;
    const stroke = 0.6604 * clamp((mach - 1.6) / 1.6, 0, 1) * (s === 1 ? 1 - spikeLoss : 1);
    spike.position.x = -2.12 - stroke * cos(0.027);
    spike.position.y = 0.2 + stroke * sin(0.027);
    const power = burner * (1 - loss);
    core.color.set(0x281a11).lerp(lit, power);
    jet(t, power, mach);
  };
}

export function createSR71Model() {
  const root = new T.Group(),
    body = group(root),
    m = sr71Finishes();
  root.name = "Lockheed SR-71A · 61-7958";
  body.name = "Titanium airframe";
  fuselage(body, m);
  cockpit(body, m);
  const updates = [landingGear(root, m), dragChute(root)];
  for (const s of sides) {
    wing(body, m, s);
    updates.push(engine(body, root, m, s), landingGear(root, m, s));
    const door = plate(root, 4.9, 1.073, s * 0.125, 0.79, 0.022, 0.249, m.panel);
    updates.push(({ port = 0 }) => {
      door.position.z = s * (0.125 + 0.242 * port);
    });
  }
  bake(body);
  for (const mesh of body.children) if (mesh.material.transparent) mesh.castShadow = false;
  return {
    group: root,
    update(f) {
      for (const fn of updates) fn(f);
    },
  };
}
