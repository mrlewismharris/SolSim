import { setText } from "./readout.js";
import { Vector3, Matrix3, Matrix4, Box3 } from "three";
import { distance } from "./units.mjs";
import { sites } from "../rendering/surface.js";

const root = document.getElementById("labels");
const rad = Math.PI / 180;
const rotation = new Matrix3();
const point = new Vector3(),
  up = new Vector3();
let places,
  loading = false;
const landmarks = new Map();
for (const [world, locations] of Object.entries(sites)) {
  landmarks.set(world, locations.map((site) => ({
    site, world, name: site[0],
    vector: new Vector3().setFromSphericalCoords(
      1, (90 - site[1]) * rad, (90 + site[2]) * rad,
    ),
  })));
}
async function load() {
  loading = true;
  try {
    const res = await fetch("/places.json");
    if (!res.ok) throw new Error();
    places = (await res.json()).map(([name, lon, lat, country]) => ({
      name,
      country,
      vector: new Vector3().setFromSphericalCoords(
        1,
        (90 - lat) * rad,
        (90 + lon) * rad,
      ),
    }));
  } catch {
    root.textContent = "Place labels unavailable";
    setTimeout(() => {
      loading = false;
      root.textContent = "";
    }, 15000);
  }
}
const nodes = [];
const measure = document.createElement("canvas").getContext("2d");

// Keep only the last measurement per place, including changing ground distances.
let widths = new WeakMap();
document.fonts.addEventListener("loadingdone", () => {
  widths = new WeakMap();
});
function labelHalfWidth(place, text) {
  const cached = widths.get(place);
  if (cached?.text === text) return cached.half;
  measure.font = place.country
    ? "600 13px Inter Variable"
    : "500 12px Inter Variable";
  const half = measure.measureText(text).width / 2 + 12;
  widths.set(place, { text, half });
  return half;
}

// Find the horizontal room on either side before doing any text layout.
// Even an empty label needs 12 px of padding on each side.
function availableHalfWidth(x, y, width, occupied, rects) {
  let room = Math.min(x, width - x);
  for (const label of occupied) {
    if (Math.abs(label.y - y) >= 35) continue;
    room = Math.min(room, Math.abs(label.x - x) - label.half - 12);
    if (room < 12) return room;
  }
  for (const rect of rects) {
    if (y + 15 <= rect.top || y - 15 >= rect.bottom) continue;
    room = Math.min(room, Math.max(rect.left - x, x - rect.right) - 4);
    if (room < 12) return room;
  }
  return room;
}

const obstacles = document.querySelectorAll(
  "header,footer,#traffic,#observer,#map,#telemetry,#navball,#engineStatus,#zoom,#viewMenu,#timePanel,#skyPanel,#mission,#aimPoint",
);
const modelProjection = new Matrix4();
const box = new Box3();
// Split the truss into sections so the exclusion zone follows the silhouette
// when the station is viewed obliquely.
function stationBounds(camera, station, width, height, rects) {
  station.updateMatrix();
  modelProjection
    .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    .multiply(station.matrix);
  for (let z = -54; z < 54; z += 9) {
    const outer = Math.abs(z + 4.5) > 26;
    box.min.set(-37, outer ? -4 : -22, z);
    box.max.set(outer ? 37 : 17, 10, z + 9);
    box.applyMatrix4(modelProjection);
    rects.push({
      left: ((1 + box.min.x) * width) / 2,
      right: ((1 + box.max.x) * width) / 2,
      top: ((1 - box.max.y) * height) / 2,
      bottom: ((1 - box.min.y) * height) / 2,
    });
  }
}
export function drawLabels(camera, eye, view, station, body) {
  if (root.hidden) return;
  const world = view.subject?.parent ?? view.body;
  const local = world && world !== "Earth";
  if (!local && !places) {
    if (!loading) load();
  }
  const entries = local ? landmarks.get(world) : places;
  if (!entries || (local && !body?.orientation)) {
    for (const node of nodes) node.hidden = true;
    return;
  }
  const ground = view.mode === "ground";
  const width = innerWidth,
    height = innerHeight;
  const occupied = [];
  const rects = Array.from(obstacles, (el) =>
    el.getBoundingClientRect(),
  ).filter((r) => r.width && r.height);
  if (view.mode === "third" && station.visible)
    stationBounds(camera, station, width, height, rects);
  const limit = width < 700 ? 7 : 17;
  if (local) up.copy(body.dir).negate();
  else up.copy(eye).normalize();
  rotation.setFromMatrix4(camera.matrixWorldInverse);
  const limb = local ? body.radius : 6371 / eye.length();
  let used = 0;
  for (const place of entries) {
    const { vector, country, name } = place;
    point.copy(vector);
    if (local) point.applyQuaternion(body.orientation);
    const cosine = point.dot(up);
    if (cosine < (ground ? 0.99925 : limb)) continue;
    let text = name;
    if (ground) {
      // A bearing along the local horizon, not a claim of line of sight.
      if (country || cosine > 0.99999998) continue;
      const km = 6371 * Math.acos(cosine);
      point.addScaledVector(up, -cosine).normalize().addScaledVector(up, 0.065);
      text = name + " · " + distance(km);
    } else if (local) {
      point.multiplyScalar(body.radius).add(body.dir);
    } else {
      point.multiplyScalar(6371).sub(eye);
    }
    // The shader eye already includes the camera displacement. Apply only
    // the view rotation, then the full projection including the timeline shift.
    point.applyMatrix3(rotation);
    if (point.z >= 0) continue;
    point.applyMatrix4(camera.projectionMatrix);
    const x = ((1 + point.x) * width) / 2,
      y = ((1 - point.y) * height) / 2;
    if (x < 8 || x > width - 8 || y < 12 || y > height - 14) continue;
    const room = availableHalfWidth(x, y, width, occupied, rects);
    if (room < 12) continue;
    const half = labelHalfWidth(place, text);
    if (half > room) continue;
    occupied.push({ x, y, half });
    let el = nodes[used];
    if (!el) {
      el = document.createElement("span");
      nodes.push(el);
      root.append(el);
    }
    if (el.hidden) el.hidden = false;
    el.place = place;
    setText(el, text);
    el.classList.toggle("country", Boolean(country));
    el.style.transform =
      "translate(" +
      x.toFixed(1) +
      "px," +
      y.toFixed(1) +
      "px) translate(-50%,-100%)";
    if (++used === limit) break;
  }
  for (let j = used; j < nodes.length; j++) {
    if (nodes[j].hidden) break;
    nodes[j].hidden = true;
  }
}
