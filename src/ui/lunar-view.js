import { MathUtils, Vector3 } from "three";
import { cameraTime } from "../camera/photo.js";
import { flightDuration, halfFovTangent } from "../camera/view-flight.js";
import "../styles/lunar-view.css";

// The same clear, nearly full Moon for every landmark. The date on the
// clock is the observing night, independent of historical landing dates.
export function lunarView({ time = Date.UTC(2026, 11, 24), field, ...feature } = {}) {
  // Switching ground sites clears tracking and resets the zoom. Save the
  // last rendered view before that happens, including an interrupted pan.
  // Resetting the same landmark still replays its full-disc approach.
  const previous = observer?.skyEvent;
  let from;
  if (feature.label && previous?.feature && previous.time === time && previous.feature.label !== feature.label)
    from = start === null ? previous.from : { offset: focusOffset.clone(), zoom: observer.zoom };
  return {
    type: "lunar", target: "Moon", location: "Greenwich", lat: 51.4779, lon: 0,
    time, field, feature: feature.label ? feature : null, from,
  };
}

const marker = document.getElementById("aimPoint");
const direction = new Vector3(), screen = new Vector3(), focusOffset = new Vector3();
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let observer, start, duration, manual, sideLabel, fit = 1;

export function beginLunarView(view) {
  observer = view;
  manual = false;
  start = null;
  duration = reducedMotion.matches ? 0 : flightDuration();
}
export function lunarViewActive(view) {
  return observer === view && view.skyEvent?.type === "lunar";
}
export function endLunarView() {
  if (!observer) return;
  if (observer.skyEvent?.type === "lunar") observer.skyEvent = null;
  observer = null;
  marker.classList.remove("sideLabel");
  marker.hidden = true;
  delete marker.dataset.lunar;
  marker.removeAttribute("role");
  marker.removeAttribute("aria-label");
  marker.style.removeProperty("--ring");
  marker.style.left = marker.style.top = "";
}
export function manualLunarZoom() {
  manual = true;
}

// Fit between the actual controls, including the scaled mobile drawer.
// Read the layout only when the guide or window changes size.
export function fitLunarView(offset, bottom) {
  const top = document.querySelector("#ui header").getBoundingClientRect().bottom;
  const footer = document.querySelector("#ui footer").getBoundingClientRect();
  if (footer.height) bottom = Math.min(bottom, footer.top);
  const zoom = document.getElementById("zoom").getBoundingClientRect();
  const right = zoom.width ? zoom.left : innerWidth;
  const width = 2 * (right - offset) - innerWidth;
  sideLabel = bottom - top < 155 && width > 345;
  fit = Math.max(64, Math.min(width, bottom - top) - 16) / innerHeight;
  // Other shots in the lesson already fit roughly 70% of the short side.
  // Pull back only when the guide would obscure a lander or the far side.
  return {
    lift: (innerHeight - top - bottom) / 2,
    scale: Math.min(1, fit / (.7 * Math.min(1, innerWidth / innerHeight))),
  };
}

export function aimLunarView(target, sky, setZoom) {
  const { feature, field, from } = observer.skyEvent;
  const radius = sky.moonRadius.value;
  const halfField = field ? Math.tan(MathUtils.degToRad(field / 2)) : radius / .94;
  let zoom = halfFovTangent * fit / halfField;
  if (feature) {
    const { lat, lon, zoom: scale = 2.6 } = feature;
    const pole = sky.lunarPole.value;
    // Observer-to-centre direction plus the local surface normal in units
    // of observer distance. Use the same moving axes as the texture.
    const latitude = MathUtils.degToRad(lat);
    direction.copy(sky.lunarFace.value).applyAxisAngle(pole, MathUtils.degToRad(lon))
      .multiplyScalar(Math.cos(latitude)).addScaledVector(pole, Math.sin(latitude));
    marker.hidden = direction.dot(target) >= -radius;
    direction.multiplyScalar(radius).add(target).normalize();
    const now = cameraTime(observer);
    start ??= now;
    const progress = duration ? MathUtils.smoothstep(now - start, 0, duration) : 1;
    // Keep the pan relative to the moving Moon, with constant framing
    // for two equally magnified sites and logarithmic zoom otherwise.
    if (from) target.addScaledVector(from.offset, radius).normalize();
    target.lerp(direction, progress).normalize();
    focusOffset.copy(target).sub(sky.moon.value).divideScalar(radius);
    const initial = from?.zoom ?? zoom;
    zoom = initial * (zoom * scale / initial) ** progress;
  } else marker.hidden = true;
  if (!manual) setZoom(zoom);
}

// Project through the final camera, including the guide's view offset.
export function markLunarView(camera, sky) {
  const feature = observer.skyEvent.feature;
  if (!feature || marker.hidden) return;
  screen.copy(direction).transformDirection(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
  marker.style.left = 50 + 50 * screen.x + "%";
  marker.style.top = 50 - 50 * screen.y + "%";
  marker.classList.toggle("sideLabel", sideLabel);
  if (marker.dataset.lunar !== feature.label) {
    marker.dataset.lunar = feature.label;
    marker.setAttribute("role", "img");
    const lat = Math.abs(feature.lat) + "° " + (feature.lat < 0 ? "S" : "N");
    const lon = Math.abs(feature.lon) + "° " + (feature.lon < 0 ? "W" : "E");
    marker.setAttribute("aria-label", feature.label + " · " + lat + ", " + lon);
  }
  if (feature.diameter) {
    const radius = sky.moonRadius.value * camera.projectionMatrix.elements[5] * innerHeight / 2;
    marker.style.setProperty("--ring", (feature.diameter * radius / 1737.4 + 12) + "px");
  }
}
