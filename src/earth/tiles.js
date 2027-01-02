import { aerialPlan, canRequest, tileURL, failedTile, showCredits } from "./aerial.js";
import { flight } from "../spacecraft/missions.js";
import { CanvasTexture, Vector2, Vector3 } from "three";

// NASA GIBS EPSG:4326 WMTS. At level 7 the globe spans 160 x 80 tiles.
const base = "https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/";
const landsat = (year) =>
  `Landsat_WELD_CorrectedReflectance_TrueColor_Global_Annual/default/${year}-12-01/31.25m`;
const japan = landsat(1999);
const layers = [
  "BlueMarble_ShadedRelief/default/500m",
  "VIIRS_Night_Lights/default/2016-01-01/500m",
  landsat(2000),
];
// Two independently georeferenced sets let the camera keep moving during a fade.
function surface() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 2048;
  const texture = new CanvasTexture(canvas);
  texture.anisotropy = 4;
  return { texture, ctx: canvas.getContext("2d") };
}
function slot() {
  return {
    image: null,
    water: null,
    origin: new Vector2(),
    eyeTile: new Vector2(),
    inset: new Vector2(),
    columns: 0,
    layer: 0,
    hasMask: false,
  };
}
let front = slot(),
  back = slot();
export const detail = { tileMix: { value: 1 } };
function bind(prefix, slot) {
  const values = {
    // Three uploads bound samplers even when the shader bypasses them.
    // Leave the 2048² surfaces unallocated until real tiles are ready.
    Map: slot.columns ? slot.image.texture : null,
    Water: slot.columns && slot.hasMask ? slot.water.texture : null,
    Origin: slot.origin,
    EyeTile: slot.eyeTile,
    Inset: slot.inset,
    Columns: slot.columns,
    Layer: slot.layer,
    HasMask: slot.hasMask,
  };
  for (const [name, value] of Object.entries(values)) {
    const key = prefix + name;
    detail[key] ??= {};
    detail[key].value = value;
  }
}
bind("current", front);
bind("previous", back);

let lastLevel;
// Sample the same sphere intersections as the shader, skipping grazing rays.
// Unwrap around the first hit to keep the footprint continuous at ±180°.
function footprint(camera, eye, sun, mission, preview = false) {
  const hits = [],
    ray = new Vector3();
  const c = eye.lengthSq() - 6371 ** 2;
  let light = 0;
  for (let j = -8; j <= 8; j++)
    for (let i = -10; i <= 10; i++) {
      ray
        .set(i / 9, j / 7, 1)
        .applyMatrix4(camera.projectionMatrixInverse)
        .transformDirection(camera.matrixWorld);
      const b = eye.dot(ray),
        h = b * b - c;
      if (b >= 0 || h < 40000) continue;
      ray
        .multiplyScalar(-b - Math.sqrt(h))
        .add(eye)
        .normalize();
      let u = 0.5 - Math.atan2(ray.z, ray.x) / (2 * Math.PI);
      if (hits.length) u += Math.round(hits[0].u - u);
      hits.push({ u, v: 0.5 - Math.asin(ray.y) / Math.PI });
      light += ray.dot(sun);
    }
  if (hits.length < 3) return;
  const night = light < 0;
  const xs = hits.map((p) => p.u).sort((a, b) => a - b),
    ys = hits.map((p) => p.v).sort((a, b) => a - b);
  const trim = Math.floor(hits.length * 0.05);
  const span = Math.max(
    xs.at(-1 - trim) - xs[trim],
    (ys.at(-1 - trim) - ys[trim]) / 2,
  );
  // Keep regional imagery at wide mission FOVs, even when the horizon
  // spans more than the atlas. Prioritise the centre over distant edges.
  const lod = Math.max(mission ? 6 : 0, Math.log2(3.75 / (1.25 * span)));
  if (lod < 4.25) return;
  if (!night && lod >= 11) {
    // The median hit keeps the local pad selected even when oblique rays
    // extend several kilometres beyond the rocket.
    const mid = Math.floor(hits.length / 2);
    const aerial = aerialPlan(xs[trim], xs.at(-1 - trim), ys[trim], ys.at(-1 - trim), preview, failures, xs[mid], ys[mid]);
    if (aerial) return aerial;
  }
  const maxLevel = night ? 7 : 11;
  // Forecasts must not change the hysteresis of the live view.
  let selected = lastLevel;
  if (
    lastLevel === undefined ||
    lod < lastLevel - 0.18 ||
    lod >= lastLevel + 1.18
  )
    selected = Math.floor(lod);
  if (!preview) lastLevel = selected;
  const level = Math.min(maxLevel, Math.max(5, selected));
  const layer = night ? 1 : level > 7 ? 2 : 0;
  const cols = 1.25 * 2 ** level;
  const x = Math.round(((xs[trim] + xs.at(-1 - trim)) * cols) / 2) - 2;
  const y = Math.round(((ys[trim] + ys.at(-1 - trim)) * cols) / 4) - 2;
  // Use the same level-8 footprint for regional imagery and its water mask.
  const scale = 2 ** Math.max(0, level - 8);
  const tiles = new Map();
  for (const hit of hits) {
    const col = Math.floor(hit.u * cols),
      row = Math.floor((hit.v * cols) / 2);
    if (col < x || col >= x + 4 || row < y || row >= y + 4) continue;
    const wrapped = (col + cols) % cols;
    // The 2000 WELD mosaic has diagonal scan stripes from Izu through
    // Hokkaido. Keep all descendants on the clean 1999 mosaic at every zoom.
    const easternJapan = layer === 2 &&
      wrapped >= 283 * scale && wrapped < 288 * scale &&
      row >= 40 * scale && row < 50 * scale;
    const path =
      [easternJapan ? japan : layers[layer], level, row, wrapped].join("/") +
      (night ? ".png" : ".jpeg");
    tiles.set(path, [(col - x) * 512, (row - y) * 512]);
  }
  // MODIS stops at level 8. One parent tile can cover multiple Landsat tiles.
  const masks = new Map();
  // Both daytime layers need the coastline, even outside sun glint.
  for (const [i, j] of tiles.values()) {
    const col = Math.floor((x + i / 512) / scale),
      row = Math.floor((y + j / 512) / scale);
    const width = cols / scale;
    const key =
      "MODIS_Water_Mask/default/250m/" +
      Math.min(level, 8) +
      "/" +
      row +
      "/" +
      ((col + width) % width) +
      ".png";
    masks.set(key, [
      (col * scale - x) * 512,
      (row * scale - y) * 512,
      512 * scale,
      512 * scale,
    ]);
  }
  return {
    x,
    y,
    cols,
    layer,
    tiles,
    masks,
    key: [layer, level, x, y, ...[...tiles.keys()].sort()].join(":"),
  };
}

// Keep shared downloads alive across nearby camera positions. Only requests
// that have left the footprint are cancelled.
const cache = new Map(),
  inflight = new Map(),
  failures = new Map();
let plan,
  pending = [],
  displayed,
  lastCheck = -Infinity,
  lastFrame = 0,
  changed = 0;
let waitingSince = null;
let dirty = false;

// A full 2048px Cape image costs as much as sixteen 512px tiles.
let cachedPixels = 0;
function remember(key, image) {
  if (!cache.delete(key)) cachedPixels += image.width * image.height;
  cache.set(key, image);
  while (cache.size > 72 || cachedPixels > 72 * 512 ** 2) {
    const oldest = [...cache.keys()].find((k) => !visible(k) && !ahead.has(k));
    if (!oldest) break;
    const expired = cache.get(oldest);
    cachedPixels -= expired.width * expired.height;
    expired.close();
    cache.delete(oldest);
  }
}

async function download(key, controller) {
  const signal = controller.signal;
  try {
    const response = await fetch(tileURL(key, base), {
      signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]),
      cache: key.startsWith("maptiler/") ? "default" : "force-cache",
    });
    if (!response.ok) {
      failedTile(key, response.status);
      throw new Error(response.status);
    }
    const image = await createImageBitmap(await response.blob());
    if (signal.aborted) {
      image.close();
      return;
    }
    remember(key, image);
    if (visible(key)) dirty = true;
  } catch {
    if (!signal.aborted) {
      failedTile(key);
      failures.set(key, performance.now() + 15000);
    }
  } finally {
    inflight.delete(key);
    if (signal.aborted && visible(key)) pending.push(key);
    pump();
  }
}
const visible = (key) => plan?.tiles.has(key) || plan?.masks.has(key);
const ahead = new Set();
let lastPreview = -Infinity;

// Rotate the current camera with the mission's great-circle track. Sample
// altitude and distance from the same trajectory used for playback.
function previewRoute(camera, eye, sun, route) {
  ahead.clear();
  const { mission, state, right, rate, followBooster } = route;
  const future = camera.clone();
  const direction = rate < 0 ? -1 : 1;
  const stride = Math.max(6, Math.min(60, Math.abs(rate)));
  for (const step of [0.5, 1, 2, 4]) {
    const t = state.t + direction * stride * step;
    if (t > state.e.end || t < state.e.pad) break;
    const sample = flight(mission, t, followBooster);
    if (sample.altitude < 0.35) continue;
    const arc = state.arc - sample.arc;
    const point = eye
      .clone()
      .applyAxisAngle(right, arc)
      .setLength(6371.05 + sample.altitude);
    future.matrixWorld
      .makeRotationAxis(right, arc)
      .multiply(camera.matrixWorld);
    const next = footprint(future, point, sun, true, true);
    if (!next) continue;
    for (const key of [...next.tiles.keys(), ...next.masks.keys()]) {
      if (!visible(key)) ahead.add(key);
      if (ahead.size >= 32) return;
    }
  }
}
function pump() {
  // Reserve capacity for a seek or a sudden change of camera.
  while (inflight.size < 4) {
    const key =
      pending.shift() ??
      (inflight.size < 2
        ? [...ahead].find(
            (k) => !cache.has(k) && !failures.has(k) && !inflight.has(k),
          )
        : undefined);
    if (!key) break;
    if (!canRequest(key) || cache.has(key) || inflight.has(key)) continue;
    const controller = new AbortController();
    inflight.set(key, controller);
    download(key, controller);
  }
}

function schedule(next, now) {
  plan = next;
  changed = now;
  // Bound the wait even if the footprint changes on every camera update.
  waitingSince = plan ? (waitingSince ?? now) : null;
  pending = [];
  dirty = true;
  for (const [key, controller] of inflight) {
    if (!visible(key) && !ahead.has(key)) controller.abort();
  }
  if (!plan) return;
  const distance = (key) =>
    Math.hypot(...plan.tiles.get(key).map((n) => n - 768));
  for (const key of [
    ...[...plan.tiles.keys()].sort((a, b) => distance(a) - distance(b)),
    ...plan.masks.keys(),
  ]) {
    if (cache.has(key)) remember(key, cache.get(key));
    else if (!inflight.has(key) && !failures.has(key)) pending.push(key);
  }
}

function draw(ctx, tiles) {
  ctx.clearRect(0, 0, 2048, 2048);
  for (const [key, rect] of tiles) {
    const image = cache.get(key);
    if (!image) continue;
    // VIIRS alpha measures brightness. Reserve atlas transparency for
    // missing tiles so dim streets never reveal the coarse fallback.
    if (key.startsWith("VIIRS_")) {
      ctx.fillStyle = "black";
      ctx.fillRect(...rect, 512, 512);
    }
    ctx.drawImage(image, ...rect);
  }
}

function commit() {
  dirty = false;
  waitingSince = null;
  const available =
    plan && [...plan.tiles.keys()].filter((key) => cache.has(key));
  // Don't replace the last good view with blank tiles on a network failure.
  if (plan && !available.length) return;
  const masks =
    plan &&
    plan.masks.size > 0 &&
    [...plan.masks.keys()].every((k) => cache.has(k));
  const stamp = plan ? [plan.key, masks, ...available].join("|") : null;
  if (stamp === displayed) return;
  displayed = stamp;
  if (plan) {
    back.image ??= surface();
    draw(back.image.ctx, plan.tiles);
    back.image.texture.needsUpdate = true;
    back.origin.set(plan.x, plan.y);
    if (plan.inset) back.inset.fromArray(plan.inset);
    back.columns = plan.cols;
    back.layer = plan.layer;
    back.source = plan.source;
    back.hasMask = masks;
    if (masks) {
      back.water ??= surface();
      draw(back.water.ctx, plan.masks);
      back.water.texture.needsUpdate = true;
    }
  } else {
    back.columns = 0;
    back.source = null;
  }
  [front, back] = [back, front];
  bind("previous", back);
  bind("current", front);
  showCredits(front.source, back.source);
  detail.tileMix.value = 0;
}

// Subtract the atlas origin before converting to GPU floats. At street
// level a single step in a global float UV can span several screen pixels.
function locateEye(slot, u, latitude) {
  const v = slot.layer === 3
    ? 0.5 - Math.asinh(Math.tan(latitude)) / (2 * Math.PI)
    : 0.25 - latitude / (2 * Math.PI);
  if (!slot.columns) return;
  const x = u * slot.columns - slot.origin.x;
  // Choose the copy of the atlas nearest the camera at the date line.
  const wrap = Math.round((x - 2) / slot.columns);
  slot.eyeTile.set(x - wrap * slot.columns, v * slot.columns - slot.origin.y);
}

export function updateTiles(camera, eye, sun, enabled, route, frameStep) {
  const now = performance.now();
  // Requests use wall time, but the visible blend follows video frames.
  const elapsed = frameStep ?? Math.min(60, now - lastFrame);
  lastFrame = now;
  if (detail.tileMix.value < 1) {
    detail.tileMix.value = Math.min(1, detail.tileMix.value + elapsed / 620);
    if (detail.tileMix.value === 1) showCredits(front.source);
  }
  if (now - lastCheck >= 90) {
    lastCheck = now;
    // Exported frames still need terrain when the user switches tabs.
    const hidden = document.hidden && frameStep == null;
    const next = enabled && !hidden ? footprint(camera, eye, sun, route) : null;
    if (!route || hidden) ahead.clear();
    else if (now - lastPreview >= 300 || next?.key !== plan?.key) {
      lastPreview = now;
      previewRoute(camera, eye, sun, route);
    }
    let retry = false;
    for (const [key, end] of failures)
      if (now >= end) {
        failures.delete(key);
        if (next?.tiles.has(key) || next?.masks.has(key)) retry = true;
      }
    if (next?.key !== plan?.key || retry) schedule(next, now);
  }
  if (
    now - changed >= 70 ||
    (waitingSince !== null && now - waitingSince >= 180)
  )
    pump();
  // Finish an in-progress blend before reusing its source buffer. If one
  // server response is slow, expose the cached imagery first.
  if (
    dirty &&
    detail.tileMix.value === 1 &&
    ((!pending.length && ![...inflight.keys()].some(visible)) ||
      now - (waitingSince ?? changed) > 850)
  )
    commit();
  if (eye.lengthSq() < 6391 ** 2 && (front.columns || back.columns)) {
    const u = 0.5 - Math.atan2(eye.z, eye.x) / (2 * Math.PI);
    const latitude = Math.atan2(eye.y, Math.hypot(eye.x, eye.z));
    locateEye(front, u, latitude);
    locateEye(back, u, latitude);
  }
}
