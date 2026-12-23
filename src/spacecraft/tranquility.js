import * as T from "three";
import { lunarRelief, moonMetres, basePeriod } from "./lunar-relief.js";

// Metres west and north of Eagle. Keep even spacing under the feet and
// sample progressively farther apart beyond the astronaut traverses.
const inner = 96,
  outer = 144,
  half = inner + outer,
  spacing = 0.75;
const edge = 4200;
// Expand whole square rings together so the cells retain comparable
// dimensions in both directions, even several kilometres from the centre.
const rates = Float64Array.from({ length: half + 1 }, (_, i) =>
  i <= inner
    ? spacing
    : (inner * spacing * (edge / (inner * spacing)) ** ((i - inner) / outer)) /
      i,
);
// Approximate dimensions from the Apollo Lunar Surface Journal. The west
// rim of Little West is about 60 m east of Eagle. The other small craters
// and the terrain between them are a deterministic reconstruction.
function bowl(x, z, r, depth) {
  const d = (x * x + z * z) / (r * r);
  if (d > 2.6) return 0;
  return (
    depth * (0.13 * Math.exp(-6 * (d - 1) ** 2) - Math.max(0, 1 - d) ** 1.35)
  );
}
export function tranquilityFloor(random) {
  const { height } = lunarRelief();
  const floor = new T.PlaneGeometry(2, 2, 2 * half, 2 * half).rotateX(
    -Math.PI / 2,
  );
  const { position, uv } = floor.attributes;
  const color = new Float32Array(position.count * 3);
  const stride = half * 2 + 1;

  for (let i = 0; i < position.count; i++) {
    const u = (i % stride) - half,
      v = Math.floor(i / stride) - half;
    const scale = rates[Math.max(Math.abs(u), Math.abs(v))];
    const x = u * scale,
      z = v * scale;
    const r = Math.hypot(x, z);
    const apron = T.MathUtils.smoothstep(r, 6.5, 15);
    const regional = height(x, z, basePeriod / 64, 0.31, 0.58);
    const medium = height(x, z, basePeriod / 512, 0.76, 0.19);
    const fine = height(x, z, basePeriod / 4096, 0.16, 0.43);
    // Let the mip-filtered surface material take over once a feature
    // becomes smaller than the triangles. Never alias a pit into a ridge.
    const elevation =
      regional *
        0.52 *
        T.MathUtils.smoothstep(r, 80, 340) *
        (1 - T.MathUtils.smoothstep(r, 700, 2050)) +
      medium * 0.69 * (1 - T.MathUtils.smoothstep(r, 75, 290)) +
      fine * (1 - T.MathUtils.smoothstep(r, 65, 90)) +
      bowl(x + 75, z, 15, 4) +
      bowl(x + 505, z + 32, 88, 25);
    const curvature =
      -(r * r) / (moonMetres + Math.sqrt(moonMetres ** 2 - r * r));
    position.setXYZ(i, x, curvature + apron * elevation - 0.001, z);
    uv.setXY(i, 0.5 + x / 240, 0.5 - z / 240);
    const c =
      0.244 +
      (1 - T.MathUtils.smoothstep(r, 65, 180)) *
        (0.028 * (random() - 0.5) + 0.019 * Math.tanh(medium * 2 + fine * 5));
    color[3 * i] = c;
    color[3 * i + 1] = c * 0.98;
    color[3 * i + 2] = c * 0.95;
  }
  floor.computeVertexNormals();
  floor.setAttribute("color", new T.BufferAttribute(color, 3));
  // All scatter lies inside the uniform grid. Match the triangle split
  // exactly so even centimetre-sized rocks are seated on the ground.
  return { floor, stride, step: spacing };
}
