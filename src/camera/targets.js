import * as T from "three";
import { focusTarget, logZoom } from "./guide-focus.mjs";
import { cameraTime } from "./photo.js";
import { distance } from "../ui/units.mjs";
import { aimLunarView, beginLunarView, endLunarView, manualLunarZoom } from "../ui/lunar-view.js";
import { record } from "../ui/history.js";
import { stars } from "../../data/sky-data.json";
import { starDirection } from "../rendering/stars.js";
import { sites, localTargets } from "../rendering/surface.js";
import { planets } from "../rendering/planets.js";
import { orbiterByName } from "../spacecraft/orbiters.js";
import { earthZoom, flightDuration, orbitAngles, pairOrbit } from "./view-flight.js";
import { moonBlocksColumbia } from "../spacecraft/apollo-columbia.mjs";

const $ = (id) => document.getElementById(id);
const select = $("object");
let custom, activeView;
let observerId;
export function selectedSatellite(view) {
  if (view.pair?.apollo) return;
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
let remember = () => {};
let selection;
function selected() {
  const o = select.selectedOptions[0];
  return { value: select.value, text: o?.text, satellite: o?.satellite, site: o?.surfaceSite, custom };
}
export function targetSnapshot() {
  const state = selection ?? selected();
  const tracking = focused, clear = $("clearEarth").checked;
  return () => {
    $("pickedOption")?.remove();
    $("catalogTarget")?.remove();
    custom = state.custom;
    select.value = state.value;
    if (state.value && !select.value) {
      const option = new Option(state.text, state.value);
      option.id = state.value === "picked" ? "pickedOption" : "catalogTarget";
      option.satellite = state.satellite;
      option.surfaceSite = state.site;
      select.append(option);
      select.value = state.value;
    }
    selection = selected();
    if (tracking) $("track").click();
    $("clearEarth").checked = clear;
  };
}
export function targetResult(item, animate) {
  if (item.constellation) return lockPick(item, animate);
  remember();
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
  remember();
  const clear = $("clearEarth").checked;
  stopTracking();
  const usePicked = item.point || item.index != null || item.constellation || item.radiant;
  if (usePicked) {
    custom = item;
    $("pickedOption")?.remove();
    const option = new Option(item.name, "picked");
    option.id = "pickedOption";
    select.append(option);
  }
  select.value = usePicked ? "picked" : item.name;
  $(animate ? "goto" : "track").click();
  if (flight && animate) flight.duration = duration;
  $("clearEarth").checked = clear && !item.point && item.name !== "ISS";
}
export function focusSkyEvent(event) {
  const fit = Math.min(1, innerWidth / innerHeight);
  if (event.type === "meteor") {
    const ra = T.MathUtils.degToRad(event.ra);
    const dec = T.MathUtils.degToRad(event.dec);
    const radiant = {
      x: Math.cos(ra) * Math.cos(dec), y: Math.sin(ra) * Math.cos(dec), z: Math.sin(dec),
      direction: new T.Vector3(), peak: event.viewTime ?? event.time,
    };
    lockPick({ name: event.title, radiant });
    zoomChanged(Math.min(.8, 1.2 * fit));
  } else if (event.type === "lunar") {
    lockPick({ name: event.target });
    beginLunarView(activeView);
  } else {
    lockPick({ name: event.target });
    // Reserve the outer quarter of the frame for controls and the label.
    const zoom = event.type === "zodiac" ? .94 : event.type === "eclipse" ? 48 : 12 / (event.separation + .35);
    zoomChanged(Math.max(.4, zoom * fit));
  }
  activeView.skyEvent = event;
  // This temporary toggle clears simulated weather only while tracking.
  $("clearEarth").checked = true;
}
export function selectedRadiant() {
  return custom?.radiant;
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
  return focused || !!activeView?.pair?.apollo;
}
// Mission broadcasts need their own aim while the live view stays intact.
// A normal stop/start cycle would dispatch UI actions and restart the flight.
export function suspendTracking() {
  const wasFocused = focused, pending = flight, orientation = lastOrientation.clone();
  focused = false;
  flight = null;
  return () => {
    focused = wasFocused;
    flight = pending;
    lastOrientation.copy(orientation);
  };
}
export function focusApollo(name) {
  const view = activeView;
  previousHint = $("hint").textContent;
  $("hint").textContent = "Tracking " + name + " · Drag or zoom to release";
  view.departure = null;
  view.orbitPivot = null;
  view.turn = 0;
  view.pair = { apollo: name, start: lastOrientation.clone(), z: view.zoom,
    offset: view.offset.clone(), time: performance.now(), duration: flightDuration() };
  document.querySelector('#apolloTrack [data-focus="' + name + '"]').setAttribute("aria-pressed", "true");
}
export function focusedReceiver() {
  if (focused && select.value === "picked" && custom?.type === "Ground receiver")
    return custom.point;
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
  if (!body) { selection = selected(); return; }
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
  selection = selected();
}
function open(value) {
  panel.hidden = !value;
  $("skyBtn").setAttribute("aria-expanded", String(value));
  if (value) $("timePanel").hidden = true;
}
export function stopTracking() {
  endLunarView();
  if (activeView?.pair?.apollo) {
    $("hint").textContent = previousHint;
    $("aimPoint").classList.remove("obscured");
    document.querySelector('#apolloTrack [data-focus="' + activeView.pair.apollo + '"]').setAttribute("aria-pressed", "false");
  }
  const orbit = activeView?.pair?.orbit;
  if (activeView) {
    activeView.pair = null;
    activeView.skyEvent = null;
  }
  if (orbit?.eye && activeView.body === "Earth") {
    // Hand the camera back to Earth's altitude-based zoom at the same scale.
    const distance = orbit.eye.length();
    activeView.earthLat = T.MathUtils.radToDeg(Math.asin(orbit.eye.y / distance));
    activeView.earthLon = T.MathUtils.radToDeg(Math.atan2(-orbit.eye.z, orbit.eye.x));
    activeView.pitch = activeView.yaw = 0;
  }
  delete $("aimPoint").dataset.landmark;
  delete $("aimPoint").dataset.craft;
  $("aimPoint").style.left = $("aimPoint").style.top = "";
  $("aimPoint").classList.remove("satelliteTarget");
  if (trackingStation) $("lock").checked = false;
  trackingStation = false;
  if (focused) $("hint").textContent = previousHint;
  focused = false;
  $("pickLock").textContent = "Focus";
  $("pickStatus").textContent = "";
  flight = null;
  $("track").setAttribute("aria-pressed", "false");
  $("track").querySelector("span").textContent = "Focus";
  $("clearEarth").checked = false;
  $("clearLabel").hidden = true;
  $("aimPoint").hidden = true;
}
export function cancelFlight() {
  manualLunarZoom();
  flight = null;
}
export function setupTargets(view, change, sync, saveView) {
  remember = saveView;
  activeView = view;
  zoomChanged = sync;
  group("Solar system", ["Moon", "Sun", ...Object.keys(planets), "Pluto"]);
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
  selection = selected();
  select.onchange = () => {
    remember();
    selection = selected();
    stopTracking();
  };
  $("clearEarth").onchange = () => {
    record(() => () => $("clearEarth").click());
    if (view.pair) view.pair.manualVisibility = true;
  };
  function aim(animate) {
    remember();
    if (view.pair?.apollo) stopTracking();
    selection = selected();
    const start = lastOrientation.clone(),
      z = view.zoom,
      offset = view.offset.clone();
    if (view.lock) $("lock").click();
    const station = select.value === "ISS" && !view.body && !view.satellite;
    const pair = !animate && !station && view.mode === "third";
    view.departure = null;
    if (station) {
      if (view.mode !== "ground") change("ground");
    } else if (!pair && view.mode !== "ground" && view.mode !== "free") change("free");
    if (!focused) previousHint = $("hint").textContent;
    focused = true;
    view.turn = 0;
    trackingStation = station;
    if (trackingStation) $("lock").checked = true;
    $("hint").textContent = "Tracking " + select.selectedOptions[0].text +
      (pair ? " · Drag or zoom to release" : " · Drag to release");
    $("track").setAttribute("aria-pressed", "true");
    $("track").querySelector("span").textContent = "Unlock";
    view.offset.set(0, 0);
    view.orbitPivot = null;
    zoomChanged(z);
    flight = animate || pair
      ? { start, z, offset, time: performance.now(), duration: pair ? flightDuration() : 2000 }
      : null;
    if (pair) {
      const craft = orbiterByName.get(select.value);
      if (view.body && (craft?.parent === view.body ||
          (view.body === "Earth" && selectedSatellite(view)))) {
        flight.orbit = { craft };
        view.thirdRotation = null;
        if (view.body === "Earth") {
          const lat = view.orbitSite?.[1] ?? view.earthLat;
          const lon = view.orbitSite?.[2] ?? view.earthLon;
          if (lat != null && lon != null)
            flight.from = new T.Vector3().setFromSphericalCoords(
              1, T.MathUtils.degToRad(90 - lat), T.MathUtils.degToRad(90 + lon),
            );
          if (view.navigatingEarth) flight.startRange = 6371 + view.altitude;
        }
      }
      $("reset").classList.add("showLabel");
      if (view.orbitSite) previousHint = "Drag to orbit · Middle drag to turn";
      view.orbitSite = null;
      view.pair = flight;
      if (view.body === "Earth" && select.value === "picked")
        view.pair.nearby = custom.point;
    }
  }
  $("track").onclick = () => {
    remember();
    if (focused) stopTracking();
    else aim(false);
  };
  $("goto").onclick = () => aim(true);
}
const smooth = (t, a, b) => T.MathUtils.smoothstep(t, a, b);
function framePair(camera, view, sky, vertical, north, side, size, companion) {
  const pair = view.pair;
  pair.target = target.clone();
  if (!view.body) {
    pairOrbit(pair, camera.position, target, vertical, north);
    if (companion) {
      // Eagle can be on the surface while Columbia passes overhead.
      const height = camera.position.dot(vertical);
      const floor = 1 - companion.altitude * 1000;
      if (height < floor) {
        const radius = camera.position.length();
        camera.position.projectOnPlane(vertical);
        if (camera.position.lengthSq() < 1e-8) camera.position.copy(north);
        camera.position.setLength(Math.sqrt(radius * radius - floor * floor))
          .addScaledVector(vertical, floor);
      }
      target.copy(pair.position).sub(camera.position).normalize();
      size = 6 / camera.position.distanceTo(pair.position);
    }
    orbitAngles(view, camera.position.clone().normalize(), vertical, north, side);
    camera.up.copy(vertical);
    camera.lookAt(0, 0, 0);
    camera.rotateZ(0.095);
  }
  const base = camera.quaternion.clone();
  const subject = view.body
    ? sky.bodies[view.body].dir
    : camera.position.clone().normalize().negate();
  // The sum of two unit directions bisects their shorter great-circle arc.
  const center = subject.clone().add(target);
  if (center.lengthSq() < 1e-10) center.copy(north);
  center.normalize();
  const up = target.clone().sub(subject);
  if (up.lengthSq() < 1e-10) up.copy(vertical);
  camera.up.copy(up);
  camera.lookAt(center.add(camera.position));
  camera.quaternion.slerp(pair.start, 1 - pair.progress);
  view.thirdRotation = base.invert().multiply(camera.quaternion);
  view.offset.copy(pair.offset).multiplyScalar(1 - pair.progress);

  const radius = view.body
    ? sky.bodies[view.body].radius * (view.body === "Saturn" ? 2.4 : 1)
    : (companion ? 7 : 60) / camera.position.length();
  const extent = Math.asin(Math.min(1, Math.max(radius, size)));
  const half = subject.angleTo(target) / 2;
  const fit = (companion ? .64 : view.body ? 0.74 : 0.86) * Math.tan(23 * Math.PI / 180) /
    Math.max(Math.tan(Math.min(1.5, half + extent)), Math.tan(extent) / camera.aspect);
  const progress = pair.z > 2 ? smooth(pair.progress, 0, 0.55) : pair.progress;
  zoomChanged(logZoom(pair.z, Math.min(1, fit), progress));
  if (pair.progress === 1) flight = null;
}
export function frameApollo(camera, view, state, orientation) {
  const pair = view.pair;
  const { offset } = state.eagle ?? state.columbia;
  pair.position = offset.clone().applyQuaternion(orientation);
  target.copy(pair.position).normalize();
  if (!target.lengthSq()) target.copy(state.forward);
  framePair(camera, view, null, state.up, state.forward, state.right, 0, state);
  pair.blocked = moonBlocksColumbia(
    camera.position.clone().applyQuaternion(orientation.clone().invert()), offset, state.altitude);
  lastOrientation.copy(camera.quaternion);
}

// Project after the mission panel's view offset has been applied.
export function markLandmark(camera, landmark) {
  const marker = $("aimPoint");
  if (!landmark?.pin) {
    if (marker.hasAttribute("data-landmark")) {
      delete marker.dataset.landmark;
      marker.hidden = true;
      marker.style.left = marker.style.top = "";
    }
    return;
  }
  const screen = landmark.target.clone().project(camera);
  marker.hidden = Math.max(Math.abs(screen.x), Math.abs(screen.y), Math.abs(screen.z)) > 1;
  marker.style.left = (50 + screen.x * 50) + "%";
  marker.style.top = (50 - screen.y * 50) + "%";
  if (marker.dataset.landmark !== landmark.name) marker.dataset.landmark = landmark.name;
}

export function markApollo(camera, pair) {
  const marker = $("aimPoint");
  marker.hidden = pair.progress < 1 || pair.position.length() < 120;
  if (marker.hidden) return;
  const screen = pair.position.clone().project(camera);
  marker.style.left = (50 + screen.x * 50) + "%";
  marker.style.top = (50 - screen.y * 50) + "%";
  marker.classList.toggle("obscured", pair.blocked);
  marker.classList.toggle("satelliteTarget", !pair.blocked && pair.position.length() > 800);
  marker.dataset.craft = pair.apollo + (pair.blocked ? " · Behind Moon" : "");
}

// Sky directions already originate at the eye. Apply only the camera's
// rotation, then the final projection including the mission and guide offsets.
const screenDirection = new T.Vector3();
export function markSkyTarget(camera, direction, obscured = false) {
  const marker = $("aimPoint");
  const screen = screenDirection.copy(direction).transformDirection(camera.matrixWorldInverse);
  if (obscured || screen.z >= 0) {
    marker.hidden = true;
    return;
  }
  screen.applyMatrix4(camera.projectionMatrix);
  marker.hidden = Math.abs(screen.x) > 1 || Math.abs(screen.y) > 1;
  if (marker.hidden) return;
  marker.style.left = (50 + 50 * screen.x) + "%";
  marker.style.top = (50 - 50 * screen.y) + "%";
}

export function markConjunction(camera, name, sky) {
  const marker = $("aimPoint");
  const dir = planets[name].dir;
  markSkyTarget(camera, dir, dir.distanceTo(sky.moon.value) < sky.moonRadius.value);
  if (!marker.hidden && marker.dataset.craft !== name) marker.dataset.craft = name;
}
// Average unit directions so patterns crossing zero right ascension stay
// together. Fit the outermost star regardless of how the sky is rotated.
const member = new T.Vector3();
function frameConstellation(ids) {
  target.set(0, 0, 0);
  for (const id of ids) {
    if (!starDirection(id, member)) return null;
    target.add(member);
  }
  target.normalize();
  let minDot = 1;
  for (const id of ids)
    minDot = Math.min(minDot, target.dot(starDirection(id, member)));
  return Math.acos(Math.max(-1, minDot));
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
  if (view.pair?.apollo) {
    sky.clearSky.value = false;
    return;
  }
  const picked = select.value === "picked" ? custom : null;
  const name = remote?.item.name ?? picked?.name ?? select.value;
  const planet = sky.bodies
    ? sky.bodies[select.value]
    : (sky.extraBody ?? planets[select.value]);
  const place = picked?.point;
  const pattern = picked?.constellation;
  const ground = view.mode === "ground";
  const isISS = name === "ISS";
  const eye = sky.eye.value;
  const orbit = view.pair?.orbit;
  if (orbit?.position) {
    const pair = view.pair;
    const marker = $("aimPoint");
    marker.classList.add("satelliteTarget");
    marker.hidden = pair.progress < 1;
    view.offset.copy(pair.offset).multiplyScalar(1 - pair.progress);
    if (view.body === "Earth") {
      // Earth navigation zooms by altitude, even while tracking from space.
      zoomChanged(earthZoom(orbit.eye.length() - orbit.radius));
    } else zoomChanged(logZoom(pair.z, 1, pair.progress));
    if (pair.progress === 1) flight = null;
    const altitude = orbit.position.length() - orbit.radius;
    const status = "Tracking " + name + " · " + distance(altitude) + " above " + view.body;
    if ($("visibility").textContent !== status) $("visibility").textContent = status;
    sky.clearSky.value = false;
    $("clearLabel").hidden = true;
    lastOrientation.copy(camera.quaternion);
    return;
  }
  const margin = ground || view.body ? 0 : Math.acos(6371 / eye.length());
  let zoom = 8;
  const landmark = landmarks.get(select.value);
  let patternRadius;
  if (picked?.radiant) {
    target.copy(picked.radiant.direction);
    zoom = .8;
  } else if (pattern) {
    patternRadius = frameConstellation(pattern.ids);
    if (patternRadius == null) {
      $("visibility").textContent = "Loading catalogue…";
      return;
    }
    if (pattern.ids.length > 1)
      zoom = 0.76 * Math.tan(23 * Math.PI / 180) /
        Math.tan(T.MathUtils.clamp(patternRadius, 0.005, 1.5));
  } else if (remote) {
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
    if (sky.bodies) zoom = 0.244 / sky.bodies.Earth.radius;
    if (ground && !view.body)
      target
        .projectOnPlane(vertical)
        .normalize()
        .addScaledVector(vertical, 0.065);
    target.normalize();
  } else if (name === "Earth" && !sky.bodies) {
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
    if (sky.lunarLesson.value) aimLunarView(target, sky, zoomChanged);
    zoom = 0.255 / (name === "Moon" ? sky.moonRadius.value : 0.00465);
  } else if (!starDirection(picked?.index ?? stars[name], target)) {
    $("visibility").textContent = "Loading catalogue…";
    return;
  }
  const pitch = Math.asin(T.MathUtils.clamp(vertical.dot(target), -1, 1));
  const hidden =
    name === "Earth" && !sky.bodies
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
  if (view.pair && !view.body && canClear && !view.pair.manualVisibility)
    $("clearEarth").checked = hidden;
  if (pattern && flight && !view.pair && canClear && !flight.visibilitySet) {
    $("clearEarth").checked = pitch + margin < patternRadius;
    flight.visibilitySet = true;
  }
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
      distance(remote.delta.length()) +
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
            ? distance(planet.distance) + " away"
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
  let markerDirection;
  if (focused) {
    const size = pattern ? Math.sin(patternRadius) : remote
      ? 0.05 / remote.delta.length()
      : (sky.siteTarget?.radius ??
        planet?.radius ??
        (name === "Moon"
          ? sky.moonRadius.value
          : name === "Sun"
            ? 0.00465
            : 0));
    if (view.pair) {
      framePair(camera, view, sky, vertical, north, side, size);
      lastOrientation.copy(camera.quaternion);
      const marker = $("aimPoint");
      marker.classList.toggle("satelliteTarget", !!remote);
      marker.hidden = !!flight || (hidden && !sky.clearSky.value) ||
        (!remote && (size * innerHeight * view.zoom > 9 || (name === "Sun" && !view.body)));
      return marker.hidden ? null : target;
    }
    if (!sky.lunarLesson.value && view.skyEvent?.type !== "conjunction") {
      const marker = $("aimPoint");
      marker.hidden =
        !!flight ||
        !!pattern ||
        !!picked?.radiant ||
        view.skyEvent?.type === "zodiac" ||
        (isISS && !remote) ||
        (hidden && !sky.clearSky.value) ||
        size * innerHeight * view.zoom > 9;
      if (!marker.hidden) markerDirection = target;
    }
    const top = Math.abs(vertical.dot(target)) > 0.99999999 ? north : vertical;
    if (flight) {
      const t = flight.duration
        ? Math.min(1, (cameraTime(view) - flight.time) / flight.duration)
        : 1;
      view.offset.copy(flight.offset).multiplyScalar(1 - smooth(t, 0, 0.4));
      const fit = zoom * Math.min(1, camera.aspect);
      zoomChanged(focusTarget(camera, target, top, flight.start, flight.z, fit, t));
      if (t >= 1) flight = null;
    } else {
      camera.up.copy(top);
      camera.lookAt(target);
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
  return markerDirection;
}
