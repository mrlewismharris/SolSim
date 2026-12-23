import * as T from "three";
import { fetchWind, levels } from "./wind-data.mjs";

const hour = 3600000;
const cycle = 6 * hour;
const fallbackTime = Date.UTC(2026, 11, 18, 6);
const status = document.getElementById("windStatus");
const enabled = document.getElementById("windDrift");
const pixels = new Uint16Array(360 * 181 * 4 * levels.length);
const grid = new T.DataTexture(
  pixels,
  360,
  181 * levels.length,
  T.RGBAFormat,
  T.HalfFloatType,
);
grid.wrapS = T.RepeatWrapping;
grid.minFilter = grid.magFilter = T.LinearFilter;
grid.needsUpdate = true;
export const windUniforms = {
  layerOpacity: { value: new T.Vector3(1, 1, 1) },
  windMap: { value: grid },
  windSeeds: { value: new T.Vector2() },
  windPhase: { value: new T.Vector3() },
};
let loaded = 0,
  reference = false;
export let windLayers;
function install(layers, time, bundled) {
  if (loaded && (bundled || (!reference && time <= loaded))) return;
  windLayers = layers;
  // Rotate zonal/east and meridional/north components into the same
  // Earth-fixed basis as the terrain before interpolation at the poles.
  layers.forEach(({ u, v, cover }, layer) => {
    for (let i = 0; i < 360 * 181; i++) {
      const offset = 4 * (layer * 360 * 181 + i);
      const lon = ((i % 360) * Math.PI) / 180,
        lat = ((90 - Math.floor(i / 360)) * Math.PI) / 180;
      const x = -Math.sin(lon) * u[i] - Math.sin(lat) * Math.cos(lon) * v[i];
      const y = Math.cos(lat) * v[i];
      const z = -Math.cos(lon) * u[i] + Math.sin(lat) * Math.sin(lon) * v[i];
      pixels[offset] = T.DataUtils.toHalfFloat(x);
      pixels[offset + 1] = T.DataUtils.toHalfFloat(y);
      pixels[offset + 2] = T.DataUtils.toHalfFloat(z);
      pixels[offset + 3] = T.DataUtils.toHalfFloat(cover[i] / 100);
    }
  });
  grid.needsUpdate = true;
  loaded = time;
  reference = bundled;
}
async function fallback() {
  const r = await fetch("/gfs-layers-20261218-06.bin");
  if (!r.ok) return;
  const data = new Int16Array(await r.arrayBuffer());
  const count = 360 * 181;
  if (data.length !== count * 3 * levels.length) return;
  let j = 0;
  const layers = levels.map(() => {
    const u = new Float32Array(count),
      v = new Float32Array(count),
      cover = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      u[i] = data[j++] / 100;
      v[i] = data[j++] / 100;
      cover[i] = data[j++] / 10;
    }
    return { u, v, cover };
  });
  install(layers, fallbackTime, true);
}
async function refresh() {
  // Allow for publication latency, retaining the previous run on failure.
  const latest = Math.floor((Date.now() - 4 * hour) / cycle) * cycle;
  for (const time of [latest, latest - cycle]) {
    if (time <= loaded && !reference) break;
    try {
      install(await fetchWind(time), time, false);
      break;
    } catch {
      /* try preceding analysis */
    }
  }
  setTimeout(refresh, loaded === latest && !reference ? hour : 15 * 60000);
}
fallback().catch(() => {});
refresh();
const opacity = [
  ...document.querySelectorAll("#cloudLevels input[type=range]"),
];
let last = "";
export function updateWind(date) {
  opacity.forEach((el, i) =>
    windUniforms.layerOpacity.value.setComponent(
      i,
      el.disabled ? 0 : el.valueAsNumber / 100,
    ),
  );
  const active = enabled.checked && loaded !== 0;
  // Each packet is traced backwards at the local velocity. Blend into the
  // next packet before shear can stretch a cloud indefinitely. Kiloseconds
  // convert m/s to scene km. UTC makes reverse playback deterministic.
  const t = T.MathUtils.euclideanModulo(+date, 3600000) / 3600000;
  const generation = Math.floor(+date / hour);
  const seed = (i) => T.MathUtils.euclideanModulo(i * 73, 997);
  windUniforms.windSeeds.value.set(
    active ? seed(generation) : 0,
    active ? seed(generation + 1) : 0,
  );
  const phase = windUniforms.windPhase.value;
  if (active)
    phase.set(3.6 * t, 3.6 * (t - 1), T.MathUtils.smoothstep(t, 0.22, 0.78));
  else phase.set(0, 0, 0);
  const key = [
    enabled.checked,
    loaded,
    reference,
    Math.abs(+date - loaded) > 12 * hour,
  ].join(":");
  if (last === key) return;
  last = key;
  const label = !enabled.checked
    ? "Wind off"
    : !loaded
      ? "Wind unavailable"
      : (reference || Math.abs(+date - loaded) > 12 * hour
          ? "Reference"
          : "NOAA GFS") +
        " · 850/600/300 hPa · " +
        new Date(loaded).toISOString().slice(5, 13).replace("T", " ") +
        "Z";
  status.textContent = label;
  status.title = loaded
    ? "NOAA GFS analysis " + new Date(loaded).toUTCString()
    : "";
}
