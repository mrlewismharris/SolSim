import * as T from "three";

// One periodic height field for both the orbital shading and the vertices
// around Eagle. Heights are in texels. The smaller octaves cover the same
// ground at eight times the resolution, with independent offsets.
export const moonMetres = 1737400;
export const basePeriod = (2 * Math.PI * moonMetres) / 80;
const size = 512,
  mask = size - 1;
const at = (x, z) => (x & mask) + size * (z & mask);
let relief;

export function lunarRelief() {
  if (relief) return relief;
  let seed = 11071969;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const data = new Float32Array(size * size);
  // Broad undulations under overlapping, partly eroded impact bowls.
  for (let cell = 64; cell >= 1; cell /= 2) {
    const n = size / cell;
    const knots = Float32Array.from({ length: n * n }, () => random() - 0.5);
    const h = (x, z) => knots[(x % n) + (z % n) * n];
    const amplitude = 0.074 * cell ** 0.8;
    for (let j = 0; j < size; j++) {
      const z = Math.floor(j / cell),
        t = T.MathUtils.smoothstep(j / cell - z, 0, 1);
      for (let i = 0; i < size; i++) {
        const x = Math.floor(i / cell),
          s = T.MathUtils.smoothstep(i / cell - x, 0, 1);
        const a = T.MathUtils.lerp(h(x, z), h(x + 1, z), s);
        const b = T.MathUtils.lerp(h(x, z + 1), h(x + 1, z + 1), s);
        data[at(i, j)] += amplitude * T.MathUtils.lerp(a, b, t);
      }
    }
  }
  for (let i = 0; i < 720; i++) {
    const x = random() * size,
      z = random() * size;
    const r = 1.25 + 17 * random() ** 9,
      depth = 0.055 + 0.24 * random();
    const aspect = 0.89 + 0.22 * random();
    for (let j = Math.floor(z - 1.7 * r); j < z + 1.7 * r; j++)
      for (let k = Math.floor(x - 1.7 * r); k < x + 1.7 * r; k++) {
        const d = Math.hypot((k - x) * aspect, j - z) / r;
        if (d > 1.55) continue;
        const rim = 0.23 * Math.exp(-23 * (d - 1) ** 2);
        const bowl = Math.max(0, 1 - d * d) ** 1.45;
        data[at(k, j)] += r * depth * (rim - bowl);
      }
  }
  // Bake slopes and a little cavity shading. Filtering the slopes before
  // lighting lets small craters disappear continuously at orbital distance.
  const pixels = new Uint8ClampedArray(size * size * 4);
  for (let z = 0; z < size; z++)
    for (let x = 0; x < size; x++) {
      const i = at(x, z),
        a = data[at(x - 1, z)],
        b = data[at(x + 1, z)],
        c = data[at(x, z - 1)],
        d = data[at(x, z + 1)];
      pixels[4 * i] = 128 + 160 * (a - b);
      pixels[4 * i + 1] = 128 + 160 * (c - d);
      pixels[4 * i + 2] =
        128 + 14 * data[i] + 180 * (data[i] - (a + b + c + d) * 0.25);
      pixels[4 * i + 3] = 255;
    }
  const texture = new T.DataTexture(new Uint8Array(pixels.buffer), size, size);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  function height(x, z, period, u, v) {
    const spacing = period / size;
    const a = x / spacing + u * size - 0.5,
      b = z / spacing + v * size - 0.5;
    const i = Math.floor(a),
      j = Math.floor(b);
    return (
      spacing *
      T.MathUtils.lerp(
        T.MathUtils.lerp(data[at(i, j)], data[at(i + 1, j)], a - i),
        T.MathUtils.lerp(data[at(i, j + 1)], data[at(i + 1, j + 1)], a - i),
        b - j,
      )
    );
  }
  relief = { texture, height };
  return relief;
}
