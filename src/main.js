import { record } from "./ui/history.js";
import { beginFrame } from "./ui/profiler.js";
import { beginOrbit, departure, dragGlobe, zoomGlobe } from "./camera/view-flight.js";
import { setupGlobalSearch } from "./ui/global-search.js";
import { starlink62, missionOrbit, times, handoff } from "./spacecraft/missions.js";
import { replayControls } from "./ui/replay.js";
import { sites, defaultSite } from "./rendering/surface.js";
import { setupSubjects, showSubject, satelliteById } from "./ui/subjects.js";
import { apollo11 } from "./spacecraft/apollo-events.mjs";
import { apolloOrbit } from "./spacecraft/apollo-orbit.js";
import { moonPosition } from "./rendering/scene.js";
import { drawRelay } from "./ui/relay.mjs";
import {
  createIcons,
  Activity,
  CalendarDays,
  ChevronDown,
  Info,
  Maximize,
  Plus,
  Minus,
  RotateCcw,
  Globe2,
  Mouse,
  Scan,
  Sunset,
  Move3d,
  Satellite,
  MapPin,
  Pause,
  Play,
  SlidersHorizontal,
  Radio,
  Telescope,
  Search,
  Crosshair,
  Navigation,
} from "lucide";
import { setPlanetLabels } from "./ui/panels.js";
import {
  targetSnapshot,
  surfaceTargets,
  selectedSatellite,
  satelliteTargets,
  setupTargets,
  isTracking,
  stopTracking,
  cancelFlight,
} from "./camera/targets.js";
import { twoline2satrec, propagate, eciToGeodetic, gstime } from "satellite.js";
import land from "world-atlas/land-110m.json";
import { feature } from "topojson-client";
import { groundCoverage } from "./ui/tracker.js";
import { view, reset, render, pickFrame } from "./rendering/scene.js";
import fallback from "../data/fallback.txt?raw";

const $ = (id) => document.getElementById(id);
const icons = {
  Activity,
  CalendarDays,
  ChevronDown,
  Info,
  Maximize,
  Plus,
  Minus,
  RotateCcw,
  Globe2,
  Mouse,
  Scan,
  Sunset,
  Move3d,
  Satellite,
  MapPin,
  Pause,
  Play,
  SlidersHorizontal,
  Radio,
  Telescope,
  Search,
  Crosshair,
  Navigation,
};
const deg = 180 / Math.PI;
let activeEpoch,
  viewerElements,
  epoch,
  geo,
  lastUpdate = -Infinity;
function elementsFor(tle) {
  const [, a, b] = tle.trim().split(/\r?\n/);
  const sat = twoline2satrec(a, b);
  return {
    tle,
    sat,
    ballistic: twoline2satrec(a.slice(0, 53) + " 00000-0" + a.slice(61), b),
    epoch: (sat.jdsatepoch - 2440587.5) * 86400000,
    stamp: a.slice(18, 32),
  };
}
function load(data) {
  const next = elementsFor(data);
  if (!Number.isFinite(next.epoch)) return;
  viewerElements = next;
  activeEpoch = next.stamp;
  epoch = next.epoch;
  if ($("about").open) orbitInfo();
  $("source").textContent = $("epoch").textContent =
    "Orbit epoch " +
    new Date(epoch).toISOString().slice(0, 16).replace("T", " ") +
    " UTC.";
}
let issData = fallback;
load(issData);
async function refresh() {
  try {
    const r = await fetch("/api/tle");
    if (r.ok) {
      issData = await r.text();
      if (!view.satellite) load(issData);
    }
  } catch {
    /* keep last valid elements */
  }
}
refresh();
setInterval(refresh, 900000);

const modes = document.querySelectorAll("nav button");
let targetZoom = 1,
  anchorX = 0,
  anchorY = 0,
  lastFrame = 0;
const minZoom = 0.38;
const siteZoom = 24;
const maxZoom = () =>
  ["ground", "free"].includes(view.mode) ? 100000 : !view.navigatingEarth && view.body === "Earth" ? 32768 : 48;
function change(mode) {
  stopTracking();
  if (mode === "ground" && (view.body === "Earth" || view.satellite)) {
    const earth = view.body === "Earth";
    selectOrbit({});
    view.returnEarth = earth;
  } else if (mode !== "ground" && view.returnEarth)
    selectOrbit({ body: "Earth", name: "Earth" });
  const local = mode === "ground" && view.body;
  if (local) {
    view.surfaceSite = view.locations[local] ?? defaultSite(local);
    $("location").querySelector("span").textContent = view.surfaceSite[0];
    $("elevation").textContent =
      local +
      " · " +
      view.surfaceSite
        .slice(1)
        .map((v) => v.toFixed(3) + "°")
        .join(", ");
  } else if (mode === "ground") {
    site(view.site.lat, view.site.lon, view.site.name);
  }
  surfaceTargets(
    local,
    view.surfaceSite,
    mode === "ground" ? null : view.subject?.id,
  );
  if (mode !== "ground") view.lock = $("lock").checked = false;
  view.mode = mode;
  setPlanetLabels(!!view.body && mode !== "ground");
  document.body.classList.toggle("ground", mode === "ground");
  $("observer").hidden = mode !== "ground";
  $("hint").textContent = {
    third: "Drag to orbit · Middle drag to turn",
    bird: "Shift + drag to pan · Middle drag to rotate",
    horizon: "Drag to turn",
    free: "Drag to look around",
    ground: view.lock ? "Tracking ISS" : "Drag to look around",
  }[mode];
  for (const el of modes) {
    el.classList.toggle("active", el.dataset.mode === mode);
    el.setAttribute("aria-pressed", el.dataset.mode === mode);
  }
  reset();
  $("reset").classList.remove("showLabel");
  if (view.body && mode === "free") view.yaw = 180;
  if (mode === "ground" && !local) showSubject(view.site);
  else showSubject(view.subject || { name: "ISS" });
  targetZoom = 1;
  showZoom();
}
for (const el of modes) el.onclick = () => {
  rememberView();
  change(el.dataset.mode);
};
function showZoom() {
  const p =
    (100 * Math.log(view.zoom / minZoom)) / Math.log(maxZoom() / minZoom);
  $("fov").value = p;
  $("fov").style.setProperty("--fill", p + "%");
  if (view.navigatingEarth) {
    const h = view.altitude;
    $("factor").value =
      h < 1 ? Math.round(h * 1000) + " m" : h.toFixed(h < 10 ? 1 : 0) + " km";
    $("hint").textContent =
      h < 0.1
        ? "Drag to look around · Scroll to ascend"
        : "Drag to orbit · Scroll to descend";
    return;
  }
  $("factor").value = view.zoom.toFixed(view.zoom < 10 ? 1 : 0) + "×";
}
function spacecraftOrbit() {
  return view.mode === "third" && !view.body && view.subject?.id !== starlink62.id;
}
function requestZoom(value, x = 0, y = 0, group) {
  if (Math.max(minZoom, Math.min(maxZoom(), value)) !== targetZoom || view.pair)
    rememberView(group);
  if (view.pair) stopTracking();
  view.departure = null;
  targetZoom = Math.max(minZoom, Math.min(maxZoom(), value));
  cancelFlight();
  const tracking = isTracking() || (view.mode === "ground" && view.lock);
  anchorX = tracking ? 0 : x;
  anchorY = tracking ? 0 : y;
  if (spacecraftOrbit() && targetZoom !== view.zoom) {
    view.orbitPivot = targetZoom > 1 || view.offset.lengthSq() > 0
      ? { x: anchorX, y: anchorY } : null;
  }
}
function applyZoom(next) {
  if (view.mode === "third" && view.body && !view.offset.lengthSq()) {
    if (!view.navigatingEarth) zoomGlobe(view, pickFrame(), anchorX, anchorY, next);
    view.zoom = next;
    showZoom();
    return;
  }
  // Scale the projected image about the anchor, not about the optical axis.
  const ratio = next / view.zoom;
  function scaled(offset, anchor, extent) {
    const value = anchor + (offset - anchor) * ratio;
    if (ratio >= 1) return value;
    // A manual pan can extend past the usual zoom bounds. Ease it back
    // towards the widest framing without snapping on the next wheel tick.
    const limit =
      (next - minZoom) *
      Math.max(extent / minZoom, Math.abs(offset) / (view.zoom - minZoom));
    return Math.max(-limit, Math.min(limit, value));
  }
  view.offset.x = scaled(view.offset.x, anchorX, innerWidth / innerHeight);
  view.offset.y = scaled(view.offset.y, anchorY, 1);
  if (next === minZoom) view.orbitPivot = null;
  view.zoom = next;
  showZoom();
}
function animateZoom(now) {
  if (view.orbitSite && view.departure) {
    const { start, duration } = view.departure;
    const t = Math.min(1, (now - start) / duration);
    const u = Math.max(0, (t - 0.35) / 0.65);
    targetZoom = view.zoom = siteZoom ** (u * u * (3 - 2 * u));
    showZoom();
  }
  const dt = Math.min(40, now - lastFrame);
  lastFrame = now;
  if (targetZoom === view.zoom) return;
  const remaining = Math.log(targetZoom / view.zoom);
  const step = remaining * (1 - Math.exp(-dt / 72));
  applyZoom(
    Math.abs(remaining) < 0.0005 ? targetZoom : view.zoom * Math.exp(step),
  );
}
$("fov").oninput = (e) => {
  requestZoom(minZoom * (maxZoom() / minZoom) ** (e.target.value / 100), 0, 0, sliderGroup);
  applyZoom(targetZoom);
};
function stepZoom(inward, group) {
  requestZoom(inward ? targetZoom * 1.25 : targetZoom / 1.25, 0, 0, group);
}
$("plus").onclick = () => stepZoom(true);
$("minus").onclick = () => stepZoom(false);
let zoomKeyGroup;
$("reset").onclick = () => { rememberView(); change(view.mode); };
change("third");
setupTargets(view, change, (zoom) => {
  targetZoom = Math.min(maxZoom(), Math.max(minZoom, zoom));
  if (view.zoom === targetZoom) return;
  view.zoom = targetZoom;
  showZoom();
}, rememberView);
function toggleMission(show) {
  $("mission").hidden = !show;
  $("launchSelected").setAttribute("aria-expanded", String(show));
  document.body.classList.toggle("mission-open", show);
}
$("launchButton").onclick = () => {
  const m = starlink62;
  const item = satelliteById(m.id);
  if (!item) return;
  chooseSubject(item);
  setTime(m.start + times(m).countdown * 1000, 1);
  toggleMission(true);
};
$("apolloLaunch").onclick = () => {
  chooseSubject({ id: apollo11.id, name: apollo11.title, mission: apollo11 });
  setTime(apollo11.start - 5000, 1);
  toggleMission(true);
};
$("launchSelected").onclick = () => { rememberView(); toggleMission($("mission").hidden); };
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("mission").hidden) {
    rememberView();
    toggleMission(false);
  }
});
const canvas = $("space");
let wheelGroup, lastWheel = -Infinity, sliderGroup, arrowGroup;
for (const id of ["fov", "missionScrub"]) {
  $(id).addEventListener("pointerdown", () => { sliderGroup = {}; });
  $(id).addEventListener("lostpointercapture", () => { sliderGroup = null; });
  $(id).addEventListener("change", () => { sliderGroup = null; });
}
canvas.onwheel = canvas.ondblclick = (e) => {
  e.preventDefault();
  const wheel = e.type === "wheel";
  if (wheel && e.timeStamp - lastWheel > 300) wheelGroup = {};
  if (wheel) lastWheel = e.timeStamp;
  const rect = canvas.getBoundingClientRect();
  const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? rect.height : 1;
  requestZoom(
    targetZoom * (e.type === "dblclick" ? 2 : Math.exp(-e.deltaY * unit * 0.0015)),
    (2 * (e.clientX - rect.left) - rect.width) / rect.height,
    1 - (2 * (e.clientY - rect.top)) / rect.height,
    wheel ? wheelGroup : null,
  );
};
let drag;
canvas.onauxclick = (e) => {
  if (e.button === 1) e.preventDefault();
};
canvas.onpointerdown = (e) => {
  if (!e.isPrimary || (e.button !== 0 && e.button !== 1)) return;
  if (e.button === 1) e.preventDefault(); // Suppress browser autoscroll.
  if (view.mode === "ground" && view.lock) return;
  canvas.setPointerCapture(e.pointerId);
  drag = {
    id: e.pointerId,
    middle: e.button === 1,
    x: e.clientX,
    y: e.clientY,
  };
};
canvas.onlostpointercapture = (e) => {
  if (drag?.id === e.pointerId) drag = null;
};
canvas.onpointermove = (e) => {
  if (drag?.id !== e.pointerId || (view.mode === "ground" && view.lock)) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  drag.x = e.clientX;
  drag.y = e.clientY;
  moveCamera(dx, dy, drag.middle, e.shiftKey, e.clientX, e.clientY);
};
function moveCamera(dx, dy, middle, pan, x, y) {
  if (!dx && (!dy || middle)) return;
  rememberView(drag ?? arrowGroup);
  view.departure = null;
  if (isTracking()) stopTracking();
  if (view.mode === "third") targetZoom = view.zoom;
  if (view.navigatingEarth && !middle && !pan) {
    const h = view.altitude;
    if (h < 0.1) {
      view.yaw -= (dx * 55) / innerHeight;
      view.pitch = Math.max(
        -79,
        Math.min(99, view.pitch + (dy * 55) / innerHeight),
      );
    } else {
      const step = Math.min(120, (49 * h) / 6371) / innerHeight;
      view.earthLon -=
        (dx * step) / Math.max(0.01, Math.cos((view.earthLat * Math.PI) / 180));
      view.earthLat = Math.max(
        -89.99,
        Math.min(89.99, view.earthLat + dy * step),
      );
    }
    return;
  }
  let scale = 65 / innerHeight / (view.navigatingEarth ? 1 : view.zoom);
  if (middle) {
    view.orbitPivot = null;
    // Positive local Y turns left. Locked views use their permitted axis.
    if (view.mode === "bird") view.yaw -= (dx * 180) / innerHeight;
    else if (view.mode === "horizon") view.yaw += dx * scale;
    else view.turn -= dx * scale;
    return;
  }
  if (pan && !(view.body && view.mode === "third")) {
    // The projection offset is in half-viewport heights, regardless of FOV.
    view.offset.x += (2 * dx) / innerHeight;
    view.offset.y -= (2 * dy) / innerHeight;
    if (spacecraftOrbit()) view.orbitPivot = { x: 0, y: 0 };
    return;
  }
  if (view.mode === "bird") return;
  // Orbit moves the camera around the subject. Other views turn in place.
  if (view.body && view.mode === "third") {
    if (view.orbitSite?.[0])
      $("hint").textContent = "Drag to orbit · Middle drag to turn";
    dragGlobe(view, pickFrame(), x, y, dx, dy);
    return;
  }
  if (spacecraftOrbit() && view.orbitPivot) {
    beginOrbit(view, pickFrame());
    if (view.orbitPivot) scale = 65 / innerHeight;
  }
  view.yaw += (view.mode === "third" ? 1 : -1) * dx * scale;
  if (view.mode !== "horizon")
    view.pitch = Math.max(-89.9, Math.min(89.9, view.pitch + dy * scale));
}

// Integrate held arrows on the render clock, including while time is paused.
const arrows = new Set();
let panKeys = false, lastArrowFrame = 0;
function steer(seconds) {
  const right = arrows.has("ArrowRight") - arrows.has("ArrowLeft");
  const up = arrows.has("ArrowUp") - arrows.has("ArrowDown");
  if ((!right && !up) || (view.mode === "ground" && view.lock)) return;
  const step = (seconds * innerHeight * 0.55) / Math.hypot(right, up);
  const dx = right * step, dy = up * step;
  const globe = view.mode === "third" && view.body;
  if (panKeys && !globe) {
    moveCamera(-dx, dy, false, true);
  } else if (view.mode === "bird" || view.mode === "horizon") {
    if (dx) moveCamera(dx, 0, true, false);
    if (dy) moveCamera(0, dy, false, true);
  } else {
    moveCamera(-dx, dy, false, false, innerWidth / 2, innerHeight / 2);
  }
}
function releaseArrows() {
  arrows.clear();
  arrowGroup = null;
}
window.addEventListener("blur", releaseArrows);
document.addEventListener("visibilitychange", releaseArrows);
document.addEventListener("focusin", releaseArrows);
document.addEventListener("keyup", (e) => {
  arrows.delete(e.key);
  if (!arrows.size) arrowGroup = null;
  panKeys = e.shiftKey;
});
function utc(value) {
  return new Date(value).toISOString().slice(0, 16).replace("T", " ") + " UTC";
}
let infoRequest = 0,
  infoTimer;
$("about").addEventListener("close", () => clearTimeout(infoTimer));
async function orbitInfo() {
  clearTimeout(infoTimer);
  const request = ++infoRequest;
  $("orbitInfo").hidden = !!view.body || !!view.subject?.mission;
  if ($("orbitInfo").hidden) return;
  const id = view.subject?.id || "25544";
  $("orbitName").textContent = (view.satellite || "ISS") + " · NORAD " + id;
  $("provider").textContent = "Checking…";
  $("attempt").textContent = $("refreshStatus").textContent = "—";
  $("refreshErrors").hidden = true;
  $("updated").textContent = $("nextRefresh").textContent = "—";
  try {
    const response = await fetch(
      "/api/orbit-info?id=" + encodeURIComponent(id),
    );
    if (!response.ok) throw Error(response.status);
    const info = await response.json();
    if (request !== infoRequest) return;
    const report = info.report;
    $("attempt").textContent = report?.status
      ? utc(report.started)
      : "No attempt yet";
    $("refreshStatus").textContent = report?.status || "Pending";
    $("refreshErrors").textContent = report?.errors?.join("\n") || "";
    $("refreshErrors").hidden = !report?.errors?.length;
    if ($("about").open) {
      const untilRefresh = new Date(info.next) - Date.now();
      const delay =
        report?.status === "In progress"
          ? 3000
          : Math.max(3000, untilRefresh + 1000);
      infoTimer = setTimeout(orbitInfo, delay);
    }
    const current = info.epoch === activeEpoch;
    $("provider").textContent = current ? info.provider : "Local copy";
    $("updated").textContent =
      current && info.updated ? utc(info.updated) : "Unknown";
    $("nextRefresh").textContent =
      new Date(info.next) > Date.now() ? utc(info.next) : "Due now";
  } catch {
    if (request === infoRequest) $("provider").textContent = "Unavailable";
  }
}
$("info").onclick = () => {
  orbitInfo();
  $("about").showModal();
};
$("full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
document
  .querySelectorAll(".close")
  .forEach((el) => (el.onclick = () => el.parentElement.close()));
$("lock").onchange = (e) => {
  rememberView();
  stopTracking();
  view.lock = e.target.checked;
  if (view.lock) {
    view.turn = 0;
    view.offset.set(0, 0);
    requestZoom(view.zoom);
  }
  $("hint").textContent = view.lock ? "Tracking ISS" : "Drag to look around";
};
function site(lat, lon, name) {
  view.lat = lat;
  view.lon = lon;
  $("lat").value = lat;
  $("lon").value = lon;
  $("location").querySelector("span").textContent =
    lat.toFixed(3) + "°, " + lon.toFixed(3) + "°";
  view.site = {
    lat,
    lon,
    name: name || $("location").querySelector("span").textContent,
  };
  if (view.mode === "ground") showSubject(view.site);
  $("place").close();
}
function selectOrbit(item) {
  view.returnEarth = false;
  const apollo = item.id === apollo11.id;
  document.body.classList.toggle("apollo", apollo);
  if (apollo || item.id === starlink62.id)
    updateMission = controlsFor(apollo ? apollo11 : starlink62);
  $("launchSelected").hidden = !apollo && item.id !== starlink62.id;
  if ($("launchSelected").hidden) toggleMission(false);
  view.body = item.body;
  view.satellite = item.tle || apollo ? item.name : null;
  view.subject = item.body || item.tle || apollo ? item : null;
  load(item.tle || issData);
  document.body.classList.toggle("solar", !!view.body);
  document.body.classList.toggle("satellite", !!view.satellite);
  $("followLabel").lastChild.textContent = view.satellite
    ? "Centre satellite"
    : "Centre ISS";
  lastUpdate = -Infinity;
}
function chooseSubject(item, teleport) {
  rememberView();
  stopTracking();
  view.lock = $("lock").checked = false;
  if (!teleport && (item.site || item.lat != null)) {
    const flight = departure(pickFrame());
    const body = item.world || "Earth";
    const location = item.site || [item.name, item.lat, item.lon];
    if (body === "Earth") site(location[1], location[2], location[0]);
    else {
      view.locations[body] = location;
      $("location").querySelector("span").textContent = location[0];
    }
    selectOrbit({ body, name: body });
    change("third");
    view.orbitSite = location;
    view.departure = flight;
    if (!flight) targetZoom = view.zoom = siteZoom;
    showZoom();
    $("hint").textContent = location[0] + " · Ground to visit";
    $("closeSky").click();
    return;
  }
  selectOrbit(item);
  if (item.lat != null) {
    site(item.lat, item.lon, item.name);
    change("ground");
    if (teleport) $("lock").click();
  } else change("third");
  $("closeSky").click();
}
const refreshSearch = setupGlobalSearch(view, chooseSubject);
setupSubjects(
  chooseSubject,
  (updates) => {
    refreshSearch();
    $("launchButton").disabled = !updates.has(starlink62.id);
    const selected = view.subject;
    if (!selected?.tle) return;
    const next = updates.get(selected.id);
    if (next && next.tle !== selected.tle) {
      selected.tle = next.tle;
      load(next.tle);
    }
  },
  satelliteTargets,
);
view.locations = {};
site(view.lat, view.lon);
$("location").onclick = () => {
  const list = $("landmarks");
  list.hidden = !view.body;
  $("place").querySelector("h2").textContent =
    (view.body || "Earth") + " location";
  const [, lat, lon] = view.body ? view.surfaceSite : ["", view.lat, view.lon];
  $("lat").value = lat;
  $("lon").value = lon;
  if (view.body) {
    const options = sites[view.body] ?? [defaultSite(view.body)];
    list.replaceChildren(new Option("Custom coordinates", ""));
    options.forEach(([name], i) => list.add(new Option(name, String(i))));
    list.value =
      options.findIndex(([name]) => name === view.surfaceSite[0]) + "";
    if (list.selectedIndex < 0) list.value = "";
    list.onchange = () => {
      if (list.value === "") return;
      const [, lat, lon] = options[list.value];
      $("lat").value = lat;
      $("lon").value = lon;
    };
  }
  $("coords").oninput = () => (list.value = "");
  $("place").showModal();
};
$("coords").onsubmit = (e) => {
  rememberView();
  e.preventDefault();
  const lat = +$("lat").value,
    lon = +$("lon").value;
  if (view.body) {
    const options = sites[view.body] ?? [defaultSite(view.body)];
    view.locations[view.body] = options.find(
      ([, a, b]) => lat === a && lon === b,
    ) ?? ["Custom location", lat, lon];
    $("place").close();
    change("ground");
  } else site(lat, lon);
};
$("under").onclick = () => {
  rememberView();
  if (!view.lock) $("lock").click();
  site(geo.latitude * deg, geo.longitude * deg);
};

// Keep the camera independent of the clock. A mission launch records both.
function rememberView(group) {
  record(cameraSnapshot, group);
}
function cameraSnapshot() {
  const { subject, mode, site: location, orbitPivot } = view;
  const locations = { ...view.locations };
  const target = targetSnapshot();
  const state = {
    yaw: view.yaw, pitch: view.pitch, turn: view.turn, zoom: view.zoom,
    lock: view.lock, returnEarth: view.returnEarth, orbitSite: view.orbitSite,
    earthLat: view.earthLat, earthLon: view.earthLon,
    thirdRotation: view.thirdRotation?.clone(),
    orbitPivot: orbitPivot && { ...orbitPivot, point: orbitPivot.point?.clone() },
  };
  const offset = view.offset.clone();
  const zoom = view.orbitSite && view.departure ? siteZoom : targetZoom;
  const x = anchorX, y = anchorY;
  const mission = !$("mission").hidden;
  const booster = $("followBooster").checked;
  return () => {
    releaseArrows();
    stopTracking();
    selectOrbit(subject?.tle ? satelliteById(subject.id) ?? subject : subject ?? {});
    site(location.lat, location.lon, location.name);
    view.locations = locations;
    view.lock = false;
    change(mode);
    Object.assign(view, state);
    view.offset.copy(offset);
    $("lock").checked = view.lock;
    targetZoom = zoom;
    anchorX = x;
    anchorY = y;
    showZoom();
    target();
    $("followBooster").checked = booster;
    toggleMission(mission);
  };
}
$("followBooster").addEventListener("change", () => {
  record(() => () => $("followBooster").click());
});
let resumeSpeed = 1;
function clockSnapshot() {
  const t = current(), speed = rate, realTime = live, selected = resumeSpeed;
  return () => {
    $("rate").value = resumeSpeed = selected;
    setTime(realTime ? Date.now() : t, speed, realTime);
  };
}
let live = true,
  base,
  anchor,
  rate = 1;
const current = () =>
  live ? Date.now() : base + (performance.now() - anchor) * rate;
function playback() {
  $("pause").innerHTML = rate
    ? '<i data-lucide="pause"></i>'
    : '<i data-lucide="play"></i>';
  createIcons({ icons });
}
function setTime(t, speed, isLive = false) {
  record(clockSnapshot, sliderGroup);
  lastUpdate = -Infinity;
  base = t;
  anchor = performance.now();
  rate = speed;
  live = isLive;
  if (speed) $("rate").value = resumeSpeed = speed;
  $("live").classList.toggle("shift", !live);
  $("live").textContent = live ? "LIVE" : rate ? speedLabel(rate) : "PAUSED";
  $("when").value = new Date(t).toISOString().slice(0, 19);
  playback();
}
const speeds = [
  -100000, -10000, -1000, -100, -10, -1, 0.25, 1, 5, 10, 20,
  100, 1000, 10000, 100000,
];
const speedLabel = (speed) => speed.toLocaleString("en-US") + "×";
for (const speed of speeds) {
  const percent = (speed * 100).toLocaleString("en-US") + "%";
  $("rate").add(new Option(speedLabel(speed) + " (" + percent + ")", speed));
  $("missionRate").add(new Option(speedLabel(speed), speed));
}
$("rate").value = 1;
playback();
$("dateBtn").onclick = () => {
  $("when").value = new Date(current()).toISOString().slice(0, 19);
  $("timePanel").hidden = !$("timePanel").hidden;
};
document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest("#timePanel,.time")) $("timePanel").hidden = true;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") $("timePanel").hidden = true;
  if (
    e.defaultPrevented ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    e.isComposing ||
    e.target.closest(
      "input:not([type=range]),textarea,[contenteditable],dialog",
    ) ||
    (e.target.closest("select") && !e.target.matches("#rate,#missionRate"))
  )
    return;
  if (e.key === "Shift") panKeys = true;
  if (e.key.startsWith("Arrow")) {
    if (e.target.closest("input,select,#globalBox,#matches,#subjectMatches")) return;
    e.preventDefault();
    if (e.repeat) return;
    panKeys = e.shiftKey;
    if (!arrows.size) { lastArrowFrame = performance.now(); arrowGroup = {}; }
    arrows.add(e.key);
    steer(1 / 30); // Short taps can start and end between frames.
    return;
  }
  if (e.key === " ") {
    e.preventDefault();
    if (!e.repeat) $("pause").click();
    return;
  }
  if (e.shiftKey) {
    // Shift changes the reported key to > or < on many keyboards.
    const inward = e.code === "Period" || e.key === "." || e.key === ">";
    if (inward || e.code === "Comma" || e.key === "," || e.key === "<") {
      e.preventDefault();
      if (!e.repeat) zoomKeyGroup = {};
      stepZoom(inward, zoomKeyGroup);
    }
    return;
  }
  if (e.key !== "." && e.key !== ",") return;
  e.preventDefault();
  const next = speeds[$("rate").selectedIndex + (e.key === "." ? 1 : -1)];
  if (next === undefined) return;
  record(clockSnapshot);
  $("rate").value = resumeSpeed = next;
  if (rate) setTime(current(), next);
});
$("timeForm").onsubmit = (e) => {
  e.preventDefault();
  const time = Date.parse($("when").value + "Z");
  setTime(time, 0);
  $("timePanel").hidden = true;
};
$("live").onclick = $("now").onclick = () => {
  setTime(Date.now(), 1, true);
  $("timePanel").hidden = true;
};
$("back").onclick = () => setTime(current() - 600000, rate);
$("ahead").onclick = () => setTime(current() + 600000, rate);
$("pause").onclick = () => setTime(current(), rate ? 0 : +$("rate").value);
$("rate").onchange = (e) => setTime(current(), +e.target.value);

let updateMission;
const controlsFor = (mission) =>
  replayControls(
    mission,
    () => { rememberView(); toggleMission(false); },
    current,
    setTime,
    () => rate,
  );
const ctx = document.querySelector("#map canvas").getContext("2d");
const coast = new Path2D();
for (const polygon of feature(land, land.objects.land).features[0].geometry
  .coordinates) {
  for (const ring of polygon) {
    ring.forEach(([lon, lat], i) =>
      coast[i ? "lineTo" : "moveTo"](
        330 + (lon * 660) / 360,
        165 - (lat * 660) / 360,
      ),
    );
    coast.closePath();
  }
}
let targetElements;
function targetOrbit(date) {
  const item = selectedSatellite(view);
  if (!item) return;
  const tle = item.id === "25544" ? issData : item.tle;
  if (targetElements?.tle !== tle) targetElements = elementsFor(tle);
  return { item, ...orbit(date, targetElements, item) };
}
function orbit(date, elements = viewerElements, item = view.subject) {
  if (item?.id === apollo11.id) return apolloOrbit(date, moonPosition(date));
  if (item?.id === starlink62.id) {
    const launch = missionOrbit(
      starlink62,
      date,
      gstime(date),
      item === view.subject && $("followBooster").checked,
    );
    if (launch) return launch;
    return handoff(
      starlink62,
      date,
      elements,
      propagatedOrbit(date, elements),
      gstime(date),
      propagatedOrbit,
    );
  }
  return propagatedOrbit(date, elements);
}
function propagatedOrbit(date, { sat, ballistic, epoch }) {
  let pos = propagate(
    Math.abs(+date - epoch) > 30 * 86400000 ? ballistic : sat,
    date,
  );
  if (!pos?.position) {
    // Bound the drag term outside SGP4's useful window.
    pos = propagate(
      sat,
      new Date(epoch + ((+date - epoch) % (((2 * Math.PI) / sat.no) * 60000))),
    );
  }
  if (!pos?.position) pos = propagate(ballistic, new Date(epoch));
  return { pos, geo: eciToGeodetic(pos.position, gstime(date)) };
}
function map(date, currentGeo) {
  ctx.clearRect(0, 0, 660, 330);
  const center = [
    330 + (currentGeo.longitude * 330) / Math.PI,
    165 - (currentGeo.latitude * 330) / Math.PI,
  ];
  const zoom = $("followISS").checked ? 2.5 : 1;
  ctx.save();
  if (zoom > 1) {
    ctx.translate(330, 165);
    ctx.scale(zoom, zoom);
    ctx.translate(-center[0], -center[1]);
  }
  const paths = [new Path2D(), new Path2D()];
  let last;
  for (let i = -92; i <= 92; i++) {
    const g = i === 0 ? currentGeo : orbit(new Date(+date + i * 30000)).geo;
    const x = 330 + (g.longitude * 330) / Math.PI,
      y = 165 - (g.latitude * 330) / Math.PI;
    const path = paths[i > 0 ? 1 : 0];
    if (Math.abs(last - x) > 330) {
      const wrap = last > x ? 660 : -660;
      path.lineTo(x + wrap, y);
      path.moveTo(x, y);
    } else path.lineTo(x, y);
    if (i === 0) paths[1].moveTo(x, y);
    last = x;
  }
  for (const shift of zoom > 1 ? [-660, 0, 660] : [0]) {
    ctx.save();
    ctx.translate(shift, 0);
    ctx.fillStyle = "#43576b";
    ctx.fill(coast, "evenodd");
    ctx.strokeStyle = "#55e0ff";
    ctx.lineWidth = 3 / zoom;
    ctx.stroke(paths[0]);
    ctx.setLineDash([9 / zoom, 7 / zoom]);
    ctx.stroke(paths[1]);
    ctx.restore();
  }
  if ($("relay").offsetWidth)
    drawRelay(ctx, center, currentGeo, $("relay"), zoom);
  const { camera, sky } = pickFrame();
  const site =
    view.mode === "ground"
      ? { latitude: view.lat / deg, longitude: view.lon / deg }
      : null;
  groundCoverage(ctx, currentGeo, center, zoom, camera, sky.eye.value, site);
  ctx.restore();
  const marker = zoom > 1 ? [330, 165] : center;
  for (const [radius, color] of [
    [16, "#52dbff55"],
    [10, "#46deff"],
    [6, "white"],
  ]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(...marker, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}
const stats = ["Altitude", "Velocity", "Latitude", "Longitude"].map((label) => {
  const el = document.createElement("div");
  el.className = "stat";
  el.innerHTML = "<label>" + label + "</label><div></div>";
  $("stats").append(el);
  return el.lastChild;
});
const formatDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  month: "short",
  day: "2-digit",
  year: "numeric",
});
function frame(now) {
  const profile = beginFrame(now);
  if (arrows.size) {
    steer(Math.max(0, Math.min(0.05, (now - lastArrowFrame) / 1000)));
    lastArrowFrame = now;
  }
  animateZoom(now);
  const date = new Date(current());
  const state = orbit(date);
  if (!$("mission").hidden) updateMission(date, state.pos.flight);
  geo = state.geo;
  const el = render(date, state.pos, geo, rate, targetOrbit(date), profile);
  profile?.phase("Telemetry");
  if (now - lastUpdate > 150) {
    lastUpdate = now;
    $("clock").textContent = date.toISOString().slice(11, 19);
    $("date").textContent = formatDate.format(date);
    $("warning").hidden =
      !!state.pos.flight || Math.abs(+date - epoch) < 3 * 86400000;
    const v = state.pos.velocity;
    const location = state.pos.flight?.lunarGeo ?? geo;
    const values = [
      (state.pos.flight?.altitude ?? geo.height).toFixed(1),
      (state.pos.flight?.speed ?? Math.hypot(v.x, v.y, v.z)).toFixed(2),
      Math.abs(location.latitude * deg).toFixed(2) + "°",
      Math.abs(location.longitude * deg).toFixed(2) + "°",
    ];
    const units = [
      "km",
      "km/s",
      location.latitude >= 0 ? "N" : "S",
      location.longitude >= 0 ? "E" : "W",
    ];
    stats.forEach(
      (s, i) => (s.innerHTML = values[i] + " <span>" + units[i] + "</span>"),
    );
    if (el != null)
      $("elevation").textContent =
        (el < 0 ? "Below horizon" : "Elevation") + " · " + el.toFixed(2) + "°";
    profile?.phase("Ground track");
    if (!state.pos.apollo && $("map").offsetWidth) map(date, geo);
  }
  profile?.end();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
import "./ui/inspect.js";
