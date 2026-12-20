import * as T from "three";
import { stars } from "./sky-data.json";
import { starDirection } from "./stars";
import { sites, localTargets } from "./surface";
import { planets } from "./planets";

const $ = (id) => document.getElementById(id);
const select = $("object");
let custom;
let observerId;
export function selectedSatellite(view) {
  if (select.value === "ISS" && (view.satellite || view.body))
    return { id: "25544", name: "ISS" };
  return select.selectedOptions[0]?.satellite;
}
export function satelliteTargets(groups, updates) {
  const previous = select.value;
  const extra = $("catalogTarget");
  if (extra && updates.has(extra.value))
    extra.satellite = updates.get(extra.value);
  const wasSatellite = !!select.selectedOptions[0]?.satellite;
  select.querySelectorAll("[data-fleet]").forEach((g) => g.remove());
  const anchor = Array.from(select.children).find(
    (g) => g.label === "Named stars",
  );
  for (const group of groups) {
    const copy = group.cloneNode(true);
    copy.dataset.fleet = "";
    for (const option of copy.children) {
      option.satellite = updates.get(option.value);
      option.disabled = option.value === observerId;
    }
    select.insertBefore(copy, anchor ?? null);
  }
  if (
    extra &&
    select.querySelector(
      'optgroup[data-fleet] option[value="' + extra.value + '"]',
    )
  )
    extra.remove();
  select.value = previous;
  if (wasSatellite && !select.value) {
    stopTracking();
    select.value = "Moon";
  }
}
export function targetResult(item, animate) {
  stopTracking();
  if (item.lat != null) {
    const point = new T.Vector3().setFromSphericalCoords(
      1,
      ((90 - item.lat) * Math.PI) / 180,
      ((90 + item.lon) * Math.PI) / 180,
    );
    lockPick({ ...item, point }, animate);
    return;
  }
  $("catalogTarget")?.remove();
  const value = item.id ?? item.name;
  if (!Array.from(select.options).some((o) => o.value === value)) {
    const option = new Option(item.name, value);
    option.id = "catalogTarget";
    if (item.tle) option.satellite = item;
    if (item.site) option.surfaceSite = item;
    select.append(option);
  }
  select.value = value;
  $(animate ? "goto" : "track").click();
}
export function lockPick(item, animate = false, duration = 2000) {
  const clear = $("clearEarth").checked;
  stopTracking();
  if (item.point || item.index != null) {
    custom = item;
    $("pickedOption")?.remove();
    const option = new Option(item.name, "picked");
    option.id = "pickedOption";
    select.append(option);
  }
  select.value = item.point || item.index != null ? "picked" : item.name;
  $(animate ? "goto" : "track").click();
  if (flight) flight.duration = duration;
  $("clearEarth").checked = clear && !item.point && item.name !== "ISS";
}
const panel = $("skyPanel");
const lastOrientation = new T.Quaternion();
const target = new T.Vector3(),
  zenith = new T.Vector3();
let flight = null,
  focused = false,
  trackingStation = false,
  zoomChanged,
  previousHint;
export function isTracking() {
  return focused;
}
function group(label, names) {
  const el = document.createElement("optgroup");
  el.label = label;
  for (const name of names) el.append(new Option(name, name));
  select.append(el);
}
let landmarks = new Map();
export function surfaceTargets(body, site, observer) {
  observerId = observer;
  $("surfaceOptions")?.remove();
  landmarks.clear();
  $("clearLabel").firstChild.textContent = "See through " + (body || "Earth");
  for (const option of select.options)
    option.disabled = option.value === body || option.value === observerId;
  if (select.value === observerId) select.value = "Moon";
  if (!body) return;
  const options = document.createElement("optgroup");
  options.id = "surfaceOptions";
  options.label = "From " + body;
  for (const key of localTargets(body)) options.append(new Option(key, key));
  for (const landmark of sites[body] ?? []) {
    if (landmark[0] === site[0]) continue;
    landmarks.set(landmark[0], landmark);
    options.append(new Option(landmark[0], landmark[0]));
  }
  select.prepend(options);
  if (!select.value || select.value === body) select.value = "Earth";
}
function open(value) {
  panel.hidden = !value;
  $("skyBtn").setAttribute("aria-expanded", String(value));
  if (value) $("timePanel").hidden = true;
}
export function stopTracking() {
  if (trackingStation) $("lock").checked = false;
  trackingStation = false;
  if (focused) $("hint").textContent = previousHint;
  focused = false;
  $("pickLock").textContent = "Lock on";
  $("pickStatus").textContent = "";
  flight = null;
  $("track").setAttribute("aria-pressed", "false");
  $("track").querySelector("span").textContent = "Lock on";
  $("clearEarth").checked = false;
  $("clearLabel").hidden = true;
  $("aimPoint").hidden = true;
}
export function cancelFlight() {
  flight = null;
}
export function setupTargets(view, change, sync) {
  zoomChanged = sync;
  group("Solar system", ["Moon", "Sun", ...Object.keys(planets)]);
  group("Earth orbit", ["ISS"]);
  group(
    "Named stars",
    Object.keys(stars).sort((a, b) => a.localeCompare(b)),
  );
  $("skyBtn").onclick = () => open(panel.hidden);
  $("closeSky").onclick = () => open(false);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") open(false);
  });
  $("viewBtn").addEventListener("click", () => open(false));
  $("dateBtn").addEventListener("click", () => open(false));
  select.onchange = () => stopTracking();
  function aim(animate) {
    const start = lastOrientation.clone(),
      z = view.zoom,
      offset = view.offset.clone();
    if (view.lock) $("lock").click();
    if (select.value === "ISS" && !view.body && !view.satellite) {
      if (view.mode !== "ground") change("ground");
    } else if (view.mode !== "ground" && view.mode !== "free") change("free");
    if (!focused) previousHint = $("hint").textContent;
    focused = true;
    view.turn = 0;
    trackingStation = select.value === "ISS" && !view.body && !view.satellite;
    if (trackingStation) $("lock").checked = true;
    $("hint").textContent =
      "Tracking " + select.selectedOptions[0].text + " · Drag to release";
    $("track").setAttribute("aria-pressed", "true");
    $("track").querySelector("span").textContent = "Unlock";
    view.offset.set(0, 0);
    zoomChanged(z);
    flight = animate
      ? { start, z, offset, time: performance.now(), duration: 2000 }
      : null;
  }
  $("track").onclick = () => (focused ? stopTracking() : aim(false));
  $("goto").onclick = () => aim(true);
}
const smooth = (t, a, b) => T.MathUtils.smoothstep(t, a, b);
function logZoom(a, b, t) {
  return a * Math.pow(b / a, t);
}
export function pointCamera(
  camera,
  view,
  vertical,
  north,
  side,
  iss,
  sky,
  remote,
) {
  const picked = select.value === "picked" ? custom : null;
  const name = remote?.item.name ?? picked?.name ?? select.value;
  const planet = view.body
    ? sky.bodies[select.value]
    : (sky.extraBody ?? planets[select.value]);
  const place = picked?.point;
  const ground = view.mode === "ground";
  const isISS = name === "ISS";
  const eye = sky.eye.value;
  const margin = ground || view.body ? 0 : Math.acos(6371 / eye.length());
  let zoom = 8;
  const landmark = landmarks.get(select.value);
  if (remote) {
    target.copy(remote.delta).normalize();
    zoom = Math.max(1, remote.delta.length() * 4.3);
  } else if (landmark) {
    const [, a, b] = view.surfaceSite;
    const [, lat, lon] = landmark;
    const rad = Math.PI / 180,
      delta = (lon - b) * rad;
    const bearing = Math.atan2(
      Math.sin(delta) * Math.cos(lat * rad),
      Math.cos(a * rad) * Math.sin(lat * rad) -
        Math.sin(a * rad) * Math.cos(lat * rad) * Math.cos(delta),
    );
    target
      .copy(north)
      .multiplyScalar(Math.cos(bearing))
      .addScaledVector(side, Math.sin(bearing))
      .addScaledVector(vertical, 0.065)
      .normalize();
    zoom = 2;
  } else if (sky.siteTarget) {
    target.copy(sky.siteTarget.dir);
    zoom = 0.244 / sky.siteTarget.radius;
  } else if (place) {
    target.copy(place).multiplyScalar(6371).sub(eye);
    if (view.body) zoom = 0.244 / sky.bodies.Earth.radius;
    if (ground && !view.body)
      target
        .projectOnPlane(vertical)
        .normalize()
        .addScaledVector(vertical, 0.065);
    target.normalize();
  } else if (name === "Earth" && !view.body) {
    target.copy(eye).negate().normalize();
    zoom = 1;
  } else if (planet) {
    target.copy(planet.dir);
    zoom = (name === "Saturn" ? 0.109 : 0.244) / planet.radius;
  } else if (isISS) {
    target.copy(iss).normalize();
    zoom = iss.length() * 0.0043;
  } else if (name === "Moon" || name === "Sun") {
    target.copy(sky[name.toLowerCase()].value);
    zoom = 0.255 / (name === "Moon" ? sky.moonRadius.value : 0.00465);
  } else if (!starDirection(picked?.index ?? stars[name], target)) {
    $("visibility").textContent = "Loading catalogue…";
    return;
  }
  const pitch = Math.asin(T.MathUtils.clamp(vertical.dot(target), -1, 1));
  const hidden =
    name === "Earth" && !view.body
      ? false
      : remote
        ? remote.hidden
        : view.body
          ? ground && pitch < 0
          : place
            ? !ground && place.dot(eye) < 6371
            : pitch + margin < 0;
  const canClear = remote
    ? true
    : view.body
      ? ground && !landmark
      : !place && !isISS;
  sky.clearSky.value = canClear && focused && $("clearEarth").checked;
  $("clearLabel").hidden = !(
    canClear &&
    focused &&
    (hidden || ground || sky.clearSky.value)
  );
  const visibility = remote
    ? (hidden
        ? ground && pitch < 0
          ? "Below horizon"
          : "Behind Earth"
        : "In view") +
      " · " +
      Math.round(remote.delta.length()).toLocaleString() +
      " km" +
      (ground ? " · " + ((pitch * 180) / Math.PI).toFixed(1) + "°" : "")
    : landmark
      ? "Local bearing"
      : view.body && ground
        ? (hidden ? "Below horizon" : "Above horizon") +
          " · " +
          ((pitch * 180) / Math.PI).toFixed(1) +
          "°"
        : view.body
          ? planet
            ? Math.round(planet.distance).toLocaleString() + " km away"
            : "From " + view.body
          : place
            ? ground
              ? "Local bearing"
              : hidden
                ? "Beyond horizon"
                : "In view"
            : isISS && !ground
              ? "From a ground location"
              : (hidden
                  ? ground
                    ? "Below horizon"
                    : "Behind Earth"
                  : "Above horizon") +
                " · " +
                (((pitch + margin) * 180) / Math.PI).toFixed(1) +
                "°";
  const status =
    (flight ? "Flying to " : focused ? "Tracking " : "") +
    name +
    " · " +
    visibility;
  if ($("visibility").textContent !== status)
    $("visibility").textContent = status;
  if (focused && $("pickLock").textContent === "Unlock")
    $("pickStatus").textContent = flight ? "Flying to " + name : visibility;
  if (focused) {
    const size = remote
      ? 0.05 / remote.delta.length()
      : (sky.siteTarget?.radius ??
        planet?.radius ??
        (name === "Moon"
          ? sky.moonRadius.value
          : name === "Sun"
            ? 0.00465
            : 0));
    $("aimPoint").hidden =
      !!flight ||
      (isISS && !remote) ||
      (hidden && !sky.clearSky.value) ||
      size * innerHeight * view.zoom > 9;
    camera.up.copy(vertical);
    if (Math.abs(vertical.dot(target)) > 0.99999999) camera.up.copy(north);
    camera.lookAt(target);
    if (flight) {
      const t = flight.duration
        ? Math.min(1, (performance.now() - flight.time) / flight.duration)
        : 1;
      // Pull back from a telescope view before turning, then resolve the target.
      const wide = Math.min(flight.z, 1);
      camera.quaternion.slerp(flight.start, 1 - smooth(t, 0, 0.59));
      view.offset.copy(flight.offset).multiplyScalar(1 - smooth(t, 0, 0.4));
      const fit = zoom * Math.min(1, camera.aspect);
      zoomChanged(
        t < 0.38
          ? logZoom(flight.z, wide, smooth(t, 0, 0.38))
          : logZoom(wide, fit, smooth(t, 0.38, 1)),
      );
      if (t >= 1) flight = null;
    }
    // Hand the current orientation back to free look without a jump on unlock.
    zenith.set(0, 0, -1).applyQuaternion(camera.quaternion);
    view.yaw =
      (Math.atan2(zenith.dot(side), zenith.dot(north)) * 180) / Math.PI;
    view.pitch =
      (Math.asin(T.MathUtils.clamp(zenith.dot(vertical), -1, 1)) * 180) /
      Math.PI;
  }
  lastOrientation.copy(camera.quaternion);
}
