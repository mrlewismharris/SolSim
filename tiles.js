import { CanvasTexture, Vector2, Vector3 } from "three";

// NASA GIBS EPSG:4326 WMTS. At level 7 the globe spans 160 x 80 tiles.
const base = "https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/";
const layers = [
  "BlueMarble_ShadedRelief/default/500m",
  "VIIRS_Night_Lights/default/2016-01-01/500m",
  "Landsat_WELD_CorrectedReflectance_TrueColor_Global_Annual/default/2000-12-01/31.25m",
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
    image: surface(),
    water: surface(),
    origin: new Vector2(),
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
    Map: slot.image.texture,
    Water: slot.water.texture,
    Origin: slot.origin,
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
function footprint(camera, eye, sun) {
  const hits = [],
    ray = new Vector3();
  const c = eye.lengthSq() - 6371 ** 2;
  let light = 0,
    glint = false;
  for (let j = -8; j <= 8; j++)
    for (let i = -10; i <= 10; i++) {
      ray
        .set(i / 9, j / 7, 1)
        .applyMatrix4(camera.projectionMatrixInverse)
        .transformDirection(camera.matrixWorld);
      const b = eye.dot(ray),
        h = b * b - c;
      if (b >= 0 || h < 40000) continue;
      const halfLength = Math.sqrt(Math.max(0, 2 - 2 * ray.dot(sun)));
      ray
        .multiplyScalar(-b - Math.sqrt(h))
        .add(eye)
        .normalize();
      let u = 0.5 - Math.atan2(ray.z, ray.x) / (2 * Math.PI);
      if (hits.length) u += Math.round(hits[0].u - u);
      hits.push({ u, v: 0.5 - Math.asin(ray.y) / Math.PI });
      light += ray.dot(sun);
      // Dot the surface normal with the Sun / observer half-vector.
      if (
        halfLength > 0 &&
        ray.dot(sun) > 0 &&
        ray.dot(sun) + Math.sqrt(h) / 6371 > 0.92 * halfLength
      )
        glint = true;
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
  // Hysteresis avoids bouncing between datasets near a zoom threshold.
  const lod = Math.log2(3.75 / (1.25 * span));
  if (lod < 4.25) return;
  const maxLevel = night ? 7 : 11;
  if (
    lastLevel === undefined ||
    lod < lastLevel - 0.18 ||
    lod >= lastLevel + 1.18
  )
    lastLevel = Math.floor(lod);
  const level = Math.min(maxLevel, Math.max(5, lastLevel));
  const layer = night ? 1 : level > 7 ? 2 : 0;
  const cols = 1.25 * 2 ** level;
  const x = Math.round(((xs[trim] + xs.at(-1 - trim)) * cols) / 2) - 2;
  const y = Math.round(((ys[trim] + ys.at(-1 - trim)) * cols) / 4) - 2;
  const tiles = new Map();
  for (const hit of hits) {
    const col = Math.floor(hit.u * cols),
      row = Math.floor((hit.v * cols) / 2);
    if (col < x || col >= x + 4 || row < y || row >= y + 4) continue;
    const path =
      [layers[layer], level, row, (col + cols) % cols].join("/") +
      (night ? ".png" : ".jpeg");
    tiles.set(path, [(col - x) * 512, (row - y) * 512]);
  }
  // MODIS stops at level 8. One parent tile can cover multiple Landsat tiles.
  const masks = new Map();
  if (glint || night) {
    const scale = 2 ** Math.max(0, level - 8);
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
  }
  return {
    x,
    y,
    cols,
    layer,
    tiles,
    masks,
    key: [layer, level, x, y, glint, ...[...tiles.keys()].sort()].join(":"),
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

function remember(key, image) {
  cache.delete(key);
  cache.set(key, image);
  if (cache.size > 48) {
    const oldest = cache.keys().next().value;
    cache.get(oldest).close();
    cache.delete(oldest);
  }
}

async function download(key, controller) {
  const signal = controller.signal;
  try {
    const response = await fetch(base + key, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]),
      cache: "force-cache",
    });
    if (!response.ok) throw new Error(response.status);
    const image = await createImageBitmap(await response.blob());
    if (signal.aborted) {
      image.close();
      return;
    }
    remember(key, image);
    dirty = true;
  } catch {
    if (!signal.aborted) failures.set(key, performance.now() + 15000);
  } finally {
    inflight.delete(key);
    if (signal.aborted && plan && (plan.tiles.has(key) || plan.masks.has(key)))
      pending.push(key);
    pump();
  }
}
function pump() {
  while (inflight.size < 4 && pending.length) {
    const key = pending.shift();
    if (cache.has(key) || inflight.has(key)) continue;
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
    if (!plan || (!plan.tiles.has(key) && !plan.masks.has(key)))
      controller.abort();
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
    draw(back.image.ctx, plan.tiles);
    back.image.texture.needsUpdate = true;
    back.origin.set(plan.x, plan.y);
    back.columns = plan.cols;
    back.layer = plan.layer;
    back.hasMask = masks;
    if (masks) {
      draw(back.water.ctx, plan.masks);
      back.water.texture.needsUpdate = true;
    }
  } else back.columns = 0;
  [front, back] = [back, front];
  bind("previous", back);
  bind("current", front);
  detail.tileMix.value = 0;
}

export function updateTiles(camera, eye, sun, enabled) {
  const now = performance.now();
  // Limit the visual step even if a GPU upload or slow frame takes a while.
  const elapsed = Math.min(60, now - lastFrame);
  lastFrame = now;
  detail.tileMix.value = Math.min(1, detail.tileMix.value + elapsed / 620);
  if (now - lastCheck >= 90) {
    lastCheck = now;
    const next =
      enabled && !document.hidden ? footprint(camera, eye, sun) : null;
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
    ((!pending.length && !inflight.size) ||
      now - (waitingSince ?? changed) > 850)
  )
    commit();
}
