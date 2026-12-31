import { windUniforms, updateWind } from "./wind.js";
import * as T from "three";

// Periodic noise volumes give continuous Earth-fixed detail across
// the poles and date line. The GPU interpolates and filters the octaves.
function noiseVolumes() {
  const n = 64;
  const data = new Uint8Array(4 * n ** 3);
  let seed = 7919;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    data[i] = seed >>> 24;
  }
  // Shadow rays and visible clouds both sample Worley lobes and fine
  // detail repeatedly. R8 volumes keep these scalar reads compact while
  // preserving the seeded RGB displacement and the same mip filtering.
  const lobes = new Uint8Array(n ** 3);
  const detail = new Uint8Array(n ** 3);
  const cell = 8;
  const grid = n / cell;
  const mask = grid - 1;
  for (let i = 0; i < n ** 3; i++) {
    const x = (i % n) / cell,
      y = (Math.floor(i / n) % n) / cell,
      z = Math.floor(i / (n * n)) / cell;
    let nearest = 1;
    for (let k = Math.floor(z) - 1; k <= Math.floor(z) + 1; k++)
      for (let j = Math.floor(y) - 1; j <= Math.floor(y) + 1; j++)
        for (let h = Math.floor(x) - 1; h <= Math.floor(x) + 1; h++) {
          const index =
            4 * ((h & mask) + grid * ((j & mask) + grid * (k & mask)));
          const dx = h + data[index] / 256 - x,
            dy = j + data[index + 1] / 256 - y,
            dz = k + data[index + 2] / 256 - z;
          nearest = Math.min(nearest, dx * dx + dy * dy + dz * dz);
        }
    detail[i] = data[4 * i];
    lobes[i] = Math.round(255 * (1 - Math.sqrt(nearest)));
  }
  return {
    cloudNoise: { value: volume(data, n, T.RGBAFormat) },
    lobeNoise: { value: volume(lobes, n, T.RedFormat) },
    detailNoise: { value: volume(detail, n, T.RedFormat) },
  };
}

function volume(data, n, format) {
  const tex = new T.Data3DTexture(data, n, n, n);
  tex.format = format;
  tex.wrapS = tex.wrapT = tex.wrapR = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

const hour = 3600000;
const source = document.getElementById("cloudSource");
const shadows = document.getElementById("cloudShadows");
export const cloudUniforms = {
  ...windUniforms,
  ...noiseVolumes(),
  weather: { value: null },
  weatherMix: { value: 0 },
  cloudShadows: { value: true },
};
let received = 0,
  lastFrame = 0;
async function refresh() {
  let retry = 15 * 60000;
  try {
    const response = await fetch(
      "https://clouds.matteason.co.uk/images/4096x2048/clouds.jpg",
      {
        cache: "no-cache",
        signal: AbortSignal.timeout(25000),
      },
    );
    if (!response.ok) throw Error("Cloud map unavailable");
    const image = await createImageBitmap(await response.blob(), {
      imageOrientation: "flipY",
      colorSpaceConversion: "none",
    });
    if (image.width !== 4096 || image.height !== 2048) {
      image.close();
      throw Error("Invalid cloud dimensions");
    }
    const tex = new T.Texture(image);
    tex.wrapS = T.RepeatWrapping;
    tex.needsUpdate = true;
    const old = cloudUniforms.weather.value;
    cloudUniforms.weather.value = tex;
    old?.dispose();
    old?.image.close();
    received = Date.now();
    retry = 3 * hour;
  } catch {
    // Retain the last good map briefly during an outage.
  } finally {
    setTimeout(refresh, retry);
  }
}
refresh();
export function updateClouds(date, frameStep) {
  updateWind(date);
  const now = Date.now();
  const recent = Math.abs(+date - now) < 3 * hour;
  const available = received > 0 && now - received < 6 * hour;
  const target = recent && available ? 1 : 0;
  const mix = cloudUniforms.weatherMix;
  const step = frameStep == null
    ? Math.min(0.12, Math.max(0, now - lastFrame) / 1600)
    : frameStep / 1600;
  lastFrame = now;
  mix.value += T.MathUtils.clamp(target - mix.value, -step, step);
  cloudUniforms.cloudShadows.value = shadows.checked;
  const status = !recent
    ? "Reference map · time shifted"
    : available
      ? "Satellite · fetched " +
        new Date(received).toISOString().slice(11, 16) +
        " UTC"
      : "Reference map · local";
  if (source.textContent !== status) source.textContent = status;
}
