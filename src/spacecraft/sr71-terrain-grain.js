import * as T from "three";

// Periodic, band-limited surface grain. Mipmap the combined octaves once
// rather than letting individual high frequencies crawl at Mach 3.
let texture;
export function surfaceGrain() {
  if (texture) return texture;
  const size = 512;
  const field = new Float32Array(size * size);
  let seed = 19760728;
  for (let n = 8; n <= size; n *= 2) {
    const samples = Float32Array.from({ length: n * n }, () => {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return seed / 4294967296 - .5;
    });
    for (let j = 0; j < size; j++) {
      const y = j * n / size, ty = y % 1;
      const a = Math.floor(y) * n;
      const b = (a + n) % samples.length;
      for (let i = 0; i < size; i++) {
        const x = i * n / size, tx = x % 1;
        const k = Math.floor(x), l = (k + 1) % n;
        const top = T.MathUtils.lerp(samples[a + k], samples[a + l], tx);
        const bottom = T.MathUtils.lerp(samples[b + k], samples[b + l], tx);
        field[j * size + i] += T.MathUtils.lerp(top, bottom, ty);
      }
    }
  }
  const pixels = Uint8Array.from(field, n => T.MathUtils.clamp(127 + n * 79, 0, 255));
  texture = new T.DataTexture(pixels, size, size, T.RedFormat);
  texture.generateMipmaps = true;
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipMapLinearFilter;
  texture.needsUpdate = true;
  return texture;
}
