import { Vector3, Vector4 } from "three";
import { windLayers } from "./wind.js";
import { stormCells, flashesAt, flashLight, boltPath } from "./lightning-model.mjs";

const enabled = document.getElementById("lightning");
const flashes = Array.from({ length: 16 }, () => new Vector4());
// Match boltSize in earth.glsl: 65 trunk points, four forks and two twigs.
const channel = Array.from({ length: 65 + 4 * 9 + 2 * 5 }, () => new Vector4());
const strike = new Vector4(0, 0, 0, 0);
export const lightningUniforms = {
  flashCount: { value: 0 },
  flashes: { value: flashes },
  boltPoints: { value: channel },
  strike: { value: strike },
};

const up = new Vector3(), east = new Vector3(), north = new Vector3();
const vertex = new Vector3();
let lastSeed, path;
function placeBolt(event, eye, power) {
  if (lastSeed !== event.seed) {
    path = boltPath(event.seed);
    lastSeed = event.seed;
  }
  up.copy(position).normalize();
  east.set(up.z, 0, -up.x).normalize();
  north.crossVectors(up, east);
  // Subtract the camera in double precision to keep small forks stable.
  strike.set(position.x - eye.x, position.y - eye.y, position.z - eye.z, power);
  path.forEach((p, i) => {
    vertex.copy(strike).addScaledVector(east, p.x)
      .addScaledVector(north, p.y).addScaledVector(up, p.z);
    channel[i].set(vertex.x, vertex.y, vertex.z, p.power);
  });
}

// Downsample the existing imagery only when a new weather map arrives.
// ImageBitmaps are already flipped for WebGL, unlike HTML images.
function samples(image) {
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 360;
  const ctx = canvas.getContext("2d");
  if (typeof ImageBitmap !== "undefined" && image instanceof ImageBitmap)
    ctx.setTransform(1, 0, 0, -1, 0, 360);
  ctx.drawImage(image, 0, 0, 720, 360);
  return ctx.getImageData(0, 0, 720, 360).data;
}

const position = new Vector3();
let layers, map, waterMask, cells, tick, events, storms;
export function updateLightning(date, uniforms) {
  const count = lightningUniforms.flashCount;
  count.value = 0;
  strike.w = 0;
  const live = uniforms.weatherMix.value >= .5 && uniforms.weather.value;
  const image = (live || uniforms.clouds.value).image;
  const water = uniforms.waterMap.value.image;
  if (!enabled.checked || !windLayers || !image || !water ||
      uniforms.clearSky.value || !uniforms.layerOpacity.value.lengthSq()) return;
  if (windLayers !== layers || map !== image) {
    // Seeking between live time and a replay switches maps. Reuse each
    // storm population until its wind grid or cloud image is replaced.
    if (windLayers !== layers) {
      layers = windLayers;
      storms = new WeakMap();
    }
    cells = storms.get(image);
    if (!cells) {
      waterMask ??= samples(water);
      cells = stormCells(layers, samples(image), waterMask);
      storms.set(image, cells);
    }
    map = image;
    tick = undefined;
  }
  const time = +date / 1000;
  const second = Math.floor(time);
  if (tick !== second) {
    // Include trailing pulses across the second boundary.
    events = flashesAt(cells, second - 1).concat(flashesAt(cells, second));
    tick = second;
  }

  const eye = uniforms.eye.value;
  // Follow the cloud shader's two overlapping mid-level wind packets.
  const phase = uniforms.windPhase.value;
  const drift = phase.x + (phase.y - phase.x) * phase.z;
  const wind = layers[1];
  // Cull beyond the geometric horizon, allowing for cloud tops and scatter.
  const horizon = Math.sqrt(Math.max(0, eye.lengthSq() - 6371 ** 2)) + 420;
  // Resolve the nearest channel locally. Distant storms still light the
  // cloud tops, where the channel itself is obscured by the overcast.
  let closest = 180 ** 2;
  for (const event of events) {
    const light = flashLight(event, time);
    if (light < .015) continue;
    const lat = event.lat + (event.north + wind.v[event.j] * drift) / 6371;
    const lon = event.lon + (event.east + wind.u[event.j] * drift) / (6371 * Math.cos(lat));
    position.setFromSphericalCoords(6371, Math.PI / 2 - lat, Math.PI / 2 + lon);
    const distanceSq = eye.distanceToSquared(position);
    if (distanceSq > horizon ** 2) continue;
    if (event.ground && distanceSq < closest) {
      closest = distanceSq;
      const opacity = Math.max(...uniforms.layerOpacity.value);
      placeBolt(event, eye, light * opacity * Math.exp(-Math.sqrt(distanceSq) / 70));
    }
    flashes[count.value++].set(position.x, position.y, position.z, light);
    if (count.value === flashes.length) break;
  }
}
