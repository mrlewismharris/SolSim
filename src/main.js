import { setText as updateText } from "./ui/readout.js";
import { distance } from "./ui/units.mjs";
import { telemetryValues } from "./ui/telemetry-values.mjs";
import { setupKeybindings, shortcutTitle } from "./ui/keybindings.js";
import { record } from "./ui/history.js";
import { setupEquinox, writeTime } from "./ui/equinox.js";
import { playbackBounds, playbackTime, speedLabel, speeds } from "./ui/playback.mjs";
import { beginFrame } from "./ui/profiler.js";
import { beginOrbit, departure, dragGlobe, zoomGlobe, earthZoom } from "./camera/view-flight.js";
import { updateGimbal } from "./ui/navball.js";
import { trackVisible, updateEngineDisplay } from "./ui/engine-display.js";
import { apolloPower } from "./spacecraft/apollo-burns.js";
import { falconPower } from "./spacecraft/falcon-flight.js";
import { raptorState } from "./spacecraft/raptors.js";
import { falconRecovery } from "./camera/falcon-broadcast.mjs";
import { flight16Subjects } from "./camera/starship-broadcast.mjs";
import { cameraMotion, response } from "./camera/smoothing.js";
import { previousGlobe, startGlobe, moveGlobe } from "./ui/planet-view.js";
import { setupLearn } from "./ui/learn.js";
import { setupCinematicMode } from "./ui/cinematic-mode.js";
import { clearInstruments, displayInstruments } from "./ui/cinematic-instruments.js";
import { hasInstruments } from "./camera/cinematic-instruments.mjs";
import { cameraPose } from "./camera/cinematic.mjs";
import { cutAt } from "./camera/cinematic-time.mjs";
import { clearOverlay, displayOverlay, overlayCompositor, prepareOverlays } from "./rendering/cinematic-overlay.js";
import { createVideoAccumulator } from "./rendering/video-accumulator.js";
import { exposureShots, pixelOffsets, sampleCount, SampleDate } from "./rendering/video-sampling.mjs";
import { exportVideo } from "./rendering/video-export.js";
import { setupPhotoMode } from "./ui/photo-mode.js";
import { setupMainMenu } from "./ui/main-menu.js";
import { setupTooltips } from "./ui/tooltips.js";
import { setupGlobalSearch } from "./ui/global-search.js";
import { starlink313, release313 } from "./spacecraft/starship-flight.js";
import { missions, starlink62, payloadMission, payloadOrbit, replayLimit, times } from "./spacecraft/missions.js";
import { payloadFor, isStarlink } from "./spacecraft/starlink.js";
import { nearbyStarlinks } from "./spacecraft/starlink-links.js";
import { missionGuide } from "./ui/mission-guide.js";
import { setupMissionLayout } from "./ui/mission-layout.js";
import { replayBounds } from "./ui/replay-timeline.mjs";
import { manualCamera, broadcastControls, replayControls } from "./ui/replay.js";
import { sites, defaultSite } from "./rendering/surface.js";
import { findPlaces, setupSubjects, currentPayload, showSubject, satelliteById, satelliteCatalogue } from "./ui/subjects.js";
import { artemis2 } from "./spacecraft/artemis2-events.mjs";
import { artemis2Orbit } from "./spacecraft/artemis2-orbit.js";
import { artemis2Power } from "./spacecraft/artemis2-power.mjs";
import { artemis1 } from "./spacecraft/artemis-events.mjs";
import { artemisOrbit, artemisSpeedLabel } from "./spacecraft/artemis-orbit.js";
import { artemisStage } from "./spacecraft/artemis-pose.mjs";
import { artemisPower } from "./spacecraft/artemis-power.mjs";
import { apollo11 } from "./spacecraft/apollo-events.mjs";
import { griffin1 } from "./spacecraft/griffin-events.mjs";
import { spirit } from "./spacecraft/spirit-events.mjs";
import { spiritOrbit } from "./spacecraft/spirit-flight.js";
import { updateSpiritTrack } from "./ui/spirit-track.js";
import { sr71 } from "./spacecraft/sr71-events.mjs";
import { sr71Orbit } from "./spacecraft/sr71-flight.js";
import { updateSR71Track } from "./ui/sr71-track.js";
import { wrightFlyer } from "./spacecraft/wright-events.mjs";
import { wrightOrbit } from "./spacecraft/wright-flight.js";
import { setupWrightTrack, updateWrightTrack } from "./ui/wright-track.js";
import { isSoyuz, soyuzScenarios, compareReplayTime } from "./spacecraft/soyuz-scenarios.mjs";
import { soyuzGeo, soyuzOrbit } from "./spacecraft/soyuz-orbit.js";
import { soyuzPower } from "./spacecraft/soyuz-power.mjs";
import { soyuzPose } from "./camera/soyuz-broadcast.mjs";
import { updateSoyuzTrack, updateRecorder } from "./ui/soyuz-track.js";
import { vostok1 } from "./spacecraft/vostok-events.mjs";
import { vostokGeo, vostokOrbit } from "./spacecraft/vostok-orbit.js";
import { vostokPower } from "./spacecraft/vostok-power.mjs";
import { followVostok, vostokPose } from "./camera/vostok-broadcast.mjs";
import { updateVostokTrack } from "./ui/vostok-track.js";
import { sts31 } from "./spacecraft/sts31-events.mjs";
import { sts31Geo, sts31Orbit } from "./spacecraft/sts31-orbit.js";
import { sts31Power } from "./spacecraft/sts31-power.mjs";
import { sts31Pose } from "./spacecraft/sts31-pose.mjs";
import { sputnik1, events as sputnikEvents } from "./spacecraft/sputnik-events.mjs";
import { sputnikGeo, sputnikOrbit } from "./spacecraft/sputnik-orbit.js";
import { sputnikPower } from "./spacecraft/sputnik-power.mjs";
import { sputnikPose } from "./camera/sputnik-broadcast.mjs";
import { aralSea } from "./rendering/sputnik-atlas.js";
import { setupSputnikLog, updateSputnikTrack } from "./ui/sputnik-track.js";
import { griffinOrbit } from "./spacecraft/griffin-orbit.js";
import { lunarReadout } from "./ui/lunar-telemetry.mjs";
import { apolloOrbit } from "./spacecraft/apollo-orbit.js";
import { moonPosition, stationReady } from "./rendering/scene.js";
import { orbiterState } from "./rendering/solar.js";
import { createArtemisTrack } from "./ui/artemis-track.js";
import { createApolloGlobe } from "./ui/apollo-globe.js";
import { createTrackGlobe } from "./ui/track-globe.js";
import { drawRelay } from "./ui/relay.mjs";
import { setupTrackDetails } from "./ui/track-details.js";
import {
  createIcons,
  Camera, Clapperboard, Download,
  Activity,
  Orbit,
  CalendarDays,
  Newspaper,
  ChevronDown,
  Info,
  Maximize,
  Plus,
  Minus,
  RotateCcw,
  RotateCw,
  Globe2,
  Mouse,
  Scan,
  Sunset,
  Move3d,
  Satellite,
  MapPin,
  Pause,
  Play,
  Keyboard,
  SlidersHorizontal,
  Radio,
  Telescope,
  Rocket,
  Menu,
  ArrowRight,
  ArrowUpRight,
  BookOpen, GraduationCap, ArrowLeft,
  Search,
  Crosshair,
  Navigation,
  Mic, Volume2, VolumeX, X,
} from "lucide";
import { cinematicQuality, setPlanetLabels } from "./ui/panels.js";
import {
  targetSnapshot,
  surfaceTargets,
  selectedSatellite,
  satelliteTargets,
  setupTargets,
  focusSkyEvent,
  focusApollo,
  isTracking,
  stopTracking,
  suspendTracking,
  cancelFlight,
} from "./camera/targets.js";
import { missionLandmark } from "./camera/mission-landmarks.mjs";
import { ommElements } from "./spacecraft/starlink-v3.mjs";
import { twoline2satrec, propagate, eciToGeodetic, gstime } from "satellite.js";
import land from "world-atlas/land-110m.json";
import { feature } from "topojson-client";
import { groundCoverage } from "./ui/tracker.js";
import { view, reset, beginVideoRender, render, renderSystem, pickFrame } from "./rendering/scene.js";
import { systemBodies } from "./rendering/system-view.js";
import fallback from "../data/fallback.txt?raw";

const $ = (id) => document.getElementById(id);
const icons = {
  Camera, Clapperboard, Download,
  Activity,
  Orbit,
  CalendarDays,
  Newspaper,
  ChevronDown,
  Info,
  Maximize,
  Plus,
  Minus,
  RotateCcw,
  RotateCw,
  Globe2,
  Mouse,
  Scan,
  Sunset,
  Move3d,
  Satellite,
  MapPin,
  Pause,
  Play,
  Keyboard,
  SlidersHorizontal,
  Radio,
  Telescope,
  Rocket,
  Menu,
  ArrowRight,
  ArrowUpRight,
  BookOpen, GraduationCap, ArrowLeft,
  Search,
  Crosshair,
  Navigation,
  Mic, Volume2, VolumeX, X,
};
const deg = 180 / Math.PI;
let activeEpoch,
  viewerElements,
  epoch,
  geo,
  lastUpdate = -Infinity;
function elementsFor(tle) {
  if (typeof tle === "object") return ommElements(tle);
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
      const data = await r.text();
      if (view.cinematic) return; // Keep one set of orbital elements throughout a shot.
      issData = data;
      if (!view.satellite) load(issData);
    }
  } catch {
    /* keep last valid elements */
  }
}
refresh();
setInterval(refresh, 900000);

const guide = missionGuide(current, setTime, () => rate, () => anchor);
const modes = document.querySelectorAll("nav button");
const motion = cameraMotion(applyMovement);
const arrows = new Map();
const smoothToggle = $("smoothCamera"), smoothAmount = $("cameraSmoothness");
function smoothness() {
  return smoothToggle.checked ? smoothAmount.valueAsNumber / 100 : 0;
}
let targetZoom = 1,
  anchorX = 0,
  anchorY = 0,
  lastFrame = 0;
const minZoom = 0.38;
const systemMin = .55, systemMax = 16;
let wheelPressure = 0, pressureStart = 0, cooldown = 0, bumpTimer;
function defaultSystem() {
  return { yaw: .28, pitch: .69, zoom: 1, target: 1, x: 0, y: 0 };
}
function setSystem(state) {
  motion.clear();
  view.system = state;
  document.body.classList.toggle("systemView", !!state);
  $("systemLabels").hidden = $("systemPanel").hidden = !state;
  $("systemButton").setAttribute("aria-pressed", String(!!state));
  $("systemButton").title = state ? "Return to previous view" : "Solar system view";
  $("zoom").classList.remove("bump");
  wheelPressure = 0;
  if (state) {
    if (!$("guide").hidden) guide.suspend();
    $("dismissPick").click();
    $("closeSky").click();
    $("hint").textContent = "Drag to rotate · Shift + drag to pan · Select a planet to visit";
    // Keep hit testing in sync even if a click arrives before the next frame.
    renderSystem(new Date(current()), state, $("systemLines").checked);
  } else {
    $("hint").textContent = previousHint;
    lastUpdate = -Infinity;
  }
  showZoom();
}
let previousHint;
function toggleSystem() {
  rememberView();
  if (!view.system) previousHint = $("hint").textContent;
  setSystem(view.system ? null : defaultSystem());
}
$("systemButton").onclick = $("exitSystem").onclick = toggleSystem;
$("skyBtn").addEventListener("click", () => {
  if (view.system) toggleSystem();
}, true);
function visitBody(name) {
  chooseSubject({ name, body: name });
}
$("systemLabels").onclick = (e) => {
  if (e.target.dataset.body) visitBody(e.target.dataset.body);
};
function floorZoom() {
  return globeOrbit() && systemBodies.has(view.body) ? .4 : minZoom;
}
const siteZoom = 24;
const maxZoom = () =>
  [wrightFlyer, sr71, spirit].includes(view.subject?.mission) && view.mode !== "ground" ? 8 :
  ["ground", "free"].includes(view.mode) ? 100000 :
    !view.navigatingEarth && !view.pair?.orbit && view.body === "Earth" ? 32768 : 48;
function change(mode) {
  guide.releaseCamera();
  motion.clear();
  if (view.system) setSystem(null);
  stopTracking();
  if (mode === "ground" && view.subject?.parent) {
    const orbiter = view.subject;
    const body = orbiter.parent;
    selectOrbit({ body, name: body });
    view.returnOrbiter = orbiter;
  } else if (mode !== "ground" && view.returnOrbiter)
    selectOrbit(view.returnOrbiter);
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
  setPlanetLabels(!!view.body && !view.subject?.parent && mode !== "ground");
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
  if (view.body && !view.subject?.parent && mode === "free") view.yaw = 180;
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
  const z = view.system?.zoom ?? view.zoom;
  const low = view.system ? systemMin : floorZoom();
  const high = view.system ? systemMax : maxZoom();
  // While dragging the slider, keep its thumb under the pointer even
  // though the camera and its zoom readout are still catching up.
  const thumb = smoothness() && document.activeElement === $("fov")
    ? view.system?.target ?? targetZoom : z;
  const p = Math.max(0, (100 * Math.log(thumb / low)) / Math.log(high / low));
  $("fov").value = p;
  $("fov").style.setProperty("--fill", p + "%");
  const showAltitude = view.navigatingEarth || (view.body === "Earth" && view.pair?.orbit);
  $("factor").classList.toggle("distance", !!(!view.system && showAltitude && view.altitude >= 1));
  if (view.system) {
    $("factor").value = z.toFixed(1) + "×";
    return;
  }
  if (showAltitude) {
    const h = view.altitude;
    $("factor").value =
      h < 1 ? Math.round(h * 1000) + " m" : distance(h, h < 10 ? 1 : 0);
    if (view.pair?.orbit) return;
    $("hint").textContent =
      h < 0.1
        ? "Drag to look around · Scroll to ascend"
        : "Drag to orbit · Scroll to descend";
    return;
  }
  $("factor").value = view.zoom.toFixed(view.zoom < 10 ? 1 : 0) + "×";
}
function globeOrbit() {
  return view.mode === "third" && view.body && !view.subject?.parent;
}
function spacecraftOrbit() {
  return view.mode === "third" && !globeOrbit() && !payloadFor(view.subject) && ![wrightFlyer, sr71, spirit].includes(view.subject?.mission);
}
function requestZoom(value, x = 0, y = 0, group) {
  guide.releaseCamera(true);
  if (view.lessonShot) view.lessonShot.flight = null;
  if (view.system) {
    rememberView(group);
    view.system.target = Math.max(systemMin, Math.min(systemMax, value));
    view.system.ax = x * innerHeight / 2;
    view.system.ay = -y * innerHeight / 2;
    return;
  }
  if (Math.max(floorZoom(), Math.min(maxZoom(), value)) !== targetZoom || view.pair)
    rememberView(group);
  if (view.pair) stopTracking();
  view.departure = null;
  targetZoom = Math.max(floorZoom(), Math.min(maxZoom(), value));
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
  if (view.system) {
    const s = view.system;
    s.x = s.ax + (s.x - s.ax) * next / s.zoom;
    s.y = s.ay + (s.y - s.ay) * next / s.zoom;
    s.zoom = next;
    showZoom();
    return;
  }
  if (globeOrbit() && !view.offset.lengthSq()) {
    zoomGlobe(view, pickFrame(), anchorX, anchorY, next);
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
function animateZoom(now, dt, strength) {
  if (!view.system && view.lessonShot?.flight && !$("learnGuide").hidden) {
    targetZoom = view.zoom = moveGlobe(view, now);
    showZoom();
  }
  if (!view.system && view.orbitSite && view.departure) {
    const { start, duration } = view.departure;
    const t = Math.min(1, (now - start) / duration);
    const u = Math.max(0, (t - 0.35) / 0.65);
    targetZoom = view.zoom = siteZoom ** (u * u * (3 - 2 * u));
    showZoom();
  }
  const target = view.system?.target ?? targetZoom;
  const zoom = view.system?.zoom ?? view.zoom;
  if (target === zoom) return;
  const remaining = Math.log(target / zoom);
  const step = remaining * response(strength ? dt : Math.min(40, dt), 72 + 220 * strength);
  applyZoom(
    Math.abs(remaining) < 0.0005 ? target : zoom * Math.exp(step),
  );
}
$("fov").oninput = (e) => {
  const low = view.system ? systemMin : floorZoom();
  const high = view.system ? systemMax : maxZoom();
  requestZoom(low * (high / low) ** (e.target.value / 100), 0, 0, sliderGroup);
  if (smoothness()) showZoom();
  else applyZoom(view.system?.target ?? targetZoom);
};
function stepZoom(inward, group) {
  const target = view.system?.target ?? targetZoom;
  requestZoom(inward ? target * 1.25 : target / 1.25, 0, 0, group);
}
$("plus").onclick = () => stepZoom(true);
$("minus").onclick = () => stepZoom(false);
let zoomKeyGroup;
$("reset").onclick = () => {
  rememberView();
  if (view.system) setSystem(defaultSystem());
  else change(view.mode);
};
change("third");
setupTargets(view, change, (zoom) => {
  // A surface observer needs a wider lens to include an overhead pass.
  targetZoom = Math.min(maxZoom(), Math.max(view.pair?.apollo ? .12 : minZoom, zoom));
  if (view.zoom === targetZoom) return;
  view.zoom = targetZoom;
  showZoom();
}, rememberView);
const missionDock = $("missionDock");
// Fit the open drawer and camera controls together. Keep the requested
// dock and zoom independent of the fallback used on a smaller viewport.
let preferredDock = "left";
function fitDock() {
  const requested = $("uiScale").valueAsNumber / 100;
  const height = innerHeight - $("windowRibbon").offsetHeight;
  const landscape = height / requested < 630 && innerWidth >= height * 1.18;
  const portrait = !landscape && (innerWidth < 800 || innerWidth / requested < 740);
  const dock = portrait ? "bottom" : landscape && preferredDock === "bottom" ? "left" : preferredDock;
  const fit = dock === "bottom"
    ? Math.min(innerWidth / 348, height / 706)
    : Math.min(innerWidth / 700, height / 400);
  const effective = Math.min(requested, fit);
  $("ui").style.setProperty("--mission-scale", effective);
  const hint = $("missionScaleHint");
  hint.hidden = effective === requested;
  hint.textContent = "Mission controls fit this window at " + Math.round(effective * 100) + "%.";
  missionDock.value = dock;
  for (const option of missionDock.options)
    option.disabled = option.value === "bottom" ? landscape : portrait;
  if (!$("mission").hidden) document.body.dataset.missionDock = missionDock.value;
}
fitDock();
window.addEventListener("resize", fitDock);
// Includes restoring a size with Reset or Undo.
new MutationObserver(fitDock).observe($("uiScale"), { attributeFilter: ["aria-valuetext"] });
missionDock.onchange = () => {
  preferredDock = missionDock.value;
  fitDock();
};
function toggleMission(show) {
  if (show) {
    learn.close();
    document.body.dataset.missionDock = missionDock.value;
  } else delete document.body.dataset.missionDock;
  $("mission").hidden = !show;
  $("launchSelected").setAttribute("aria-expanded", String(show));
  document.body.classList.toggle("mission-open", show);
}
const payloadPicker = $("starlinkPayload");
const followShip = $("followShip");
const flight16Events = times(starlink313);
function watchSeparation(time, camera) {
  rememberView();
  change("third");
  view.broadcast = camera;
  followShip.checked = $("followBooster").checked = false;
  setTime(starlink313.start + (time - 4) * 1000, 1);
}
$("watchStaging").onclick = () => watchSeparation(flight16Events.split, "staging");
$("payloadRelease").onclick = () => watchSeparation(release313(payloadFor(view.subject).index), "auto");
payloadPicker.onchange = () => {
  const payload = payloadFor({ id: payloadPicker.value });
  rememberView();
  stopTracking();
  followShip.checked = false;
  selectOrbit(currentPayload(payload));
  manualCamera("payload");
  showSubject(view.subject);
  if (payload.replayOnly && current() >= replayLimit)
    setTime(starlink62.start + times(starlink62).deploy * 1000, 0);
};
function launchMission(mission, guided = false, payload = payloadFor(mission) ?? mission.payloads?.[0]) {
  const item = mission.payloads ? currentPayload(payload) :
    { id: mission.id, name: mission.title, mission };
  if (!item) return;
  if (!$("guide").hidden) $("guideClose").click();
  followShip.checked = $("followBooster").checked = false;
  chooseSubject(item);
  const start = guided && (mission === starlink313 || mission === starlink62) ? -60 : times(mission).countdown;
  setTime(mission.start + start * 1000, 1);
  toggleMission(true);
  if (guided) {
    view.broadcast = "auto";
    layout.startGuide();
    guide.start(mission, { fresh: true });
  }
}
$("launchSelected").onclick = () => { rememberView(); toggleMission($("mission").hidden); };
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !e.defaultPrevented && $("viewMenu").hidden && $("timePanel").hidden &&
      !$("mission").hidden && !e.target.closest("dialog,#globalBox,#replaySeek")) {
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
  const speed = $(view.system || globeOrbit() ? "planetScrollSpeed" : "scrollSpeed");
  const sensitivity = 0.0015 * (speed.valueAsNumber / 100);
  const delta = e.deltaY * unit;
  // Absorb the first notch at the detent. Only sustained outward
  // motion can cross it, independent of the user's zoom sensitivity.
  if (view.system && wheel && delta > 0 && e.timeStamp < cooldown) return;
  if (!view.system && wheel && delta > 0 && targetZoom <= .40001 && floorZoom() === .4) {
    if (e.timeStamp - pressureStart > 260 || !wheelPressure) {
      pressureStart = e.timeStamp;
      wheelPressure = 0;
      $("zoom").classList.add("bump");
      clearTimeout(bumpTimer);
      bumpTimer = setTimeout(() => $("zoom").classList.remove("bump"), 750);
    }
    wheelPressure += Math.min(delta, 125);
    if (wheelPressure >= 280 && view.zoom < .45) {
      cooldown = e.timeStamp + 350;
      toggleSystem();
    }
    return;
  }
  wheelPressure = 0;
  requestZoom(
    (view.system?.target ?? targetZoom) * (wheel ? Math.exp(-delta * sensitivity) : 2),
    (2 * (e.clientX - rect.left) - rect.width) / rect.height - 2 * pickFrame().replayShift,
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
  if (!view.system && view.mode === "ground" && view.lock) return;
  canvas.setPointerCapture(e.pointerId);
  drag = {
    id: e.pointerId,
    middle: e.button === 1,
    startX: e.clientX, startY: e.clientY,
    x: e.clientX,
    y: e.clientY,
  };
};
canvas.addEventListener("pointerup", (e) => {
  if (!view.system || drag?.id !== e.pointerId || drag.middle || e.shiftKey ||
      Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 4) return;
  const hit = view.system.targets?.find(({x,y,r}) =>
    Math.hypot(x-e.clientX, y-e.clientY) < Math.max(12,r+3));
  if (hit) visitBody(hit.name);
});
canvas.onlostpointercapture = (e) => {
  if (drag?.id === e.pointerId) drag = null;
};
canvas.onpointermove = (e) => {
  if (drag?.id !== e.pointerId || (!view.system && view.mode === "ground" && view.lock)) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  drag.x = e.clientX;
  drag.y = e.clientY;
  moveCamera(dx, dy, drag.middle, e.shiftKey, e.clientX, e.clientY);
};
function moveCamera(dx, dy, middle, pan, x, y) {
  if (!dx && (!dy || middle)) return;
  if (view.lessonShot) view.lessonShot.flight = null;
  rememberView(drag ?? arrowGroup);
  const smooth = smoothness();
  if (!view.system) {
    guide.releaseCamera();
    manualCamera("drag");
    view.broadcast = "";
    view.departure = null;
    if (isTracking()) stopTracking();
    if (!smooth && view.mode === "third") targetZoom = view.zoom;
  }
  if (smooth) motion.queue(dx, dy, middle, pan, x, y);
  else applyMovement(dx, dy, middle, pan, x, y);
}
function applyMovement(dx, dy, middle, pan, x = innerWidth / 2, y = innerHeight / 2) {
  if (view.system) {
    const s = view.system;
    if (pan) {
      s.x += dx;
      s.y += dy;
    } else {
      s.yaw -= dx * .005;
      s.pitch = Math.max(-1.56, Math.min(1.56, s.pitch + dy * .005));
    }
    return;
  }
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
  if (pan && !globeOrbit()) {
    // The projection offset is in half-viewport heights, regardless of FOV.
    view.offset.x += (2 * dx) / innerHeight;
    view.offset.y -= (2 * dy) / innerHeight;
    if (spacecraftOrbit()) view.orbitPivot = { x: 0, y: 0 };
    return;
  }
  if (view.mode === "bird") return;
  // Orbit moves the camera around the subject. Other views turn in place.
  if (globeOrbit()) {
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
let lastArrowFrame = 0;
function steer(seconds) {
  const panKeys = [...arrows.values()].some(key => key.pan);
  const right = arrows.has("ArrowRight") - arrows.has("ArrowLeft");
  const up = arrows.has("ArrowUp") - arrows.has("ArrowDown");
  if ((!right && !up) || (!view.system && view.mode === "ground" && view.lock)) return;
  const step = (seconds * innerHeight * 0.55) / Math.hypot(right, up);
  const dx = right * step, dy = up * step;
  if (view.system) {
    moveCamera(-dx, dy, false, panKeys);
  } else if (panKeys && !globeOrbit()) {
    moveCamera(-dx, dy, false, true);
  } else if (view.mode === "bird" || view.mode === "horizon") {
    if (dx) moveCamera(dx, 0, true, false);
    if (dy) moveCamera(0, dy, false, true);
  } else {
    moveCamera(-dx, dy, false, false);
  }
}
function releaseArrows() {
  arrows.clear();
  arrowGroup = null;
}
function cancelMotion() {
  releaseArrows();
  motion.clear();
}
window.addEventListener("blur", cancelMotion);
document.addEventListener("visibilitychange", cancelMotion);
document.addEventListener("focusin", releaseArrows);
document.addEventListener("keyup", (e) => {
  for (const [direction, key] of arrows) {
    if (key.code === (e.code || e.key)) arrows.delete(direction);
  }
  if (!arrows.size) arrowGroup = null;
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
  $("orbitInfo").hidden = !!view.body || !!view.subject?.mission || !!view.subject?.replayOnly;
  if ($("orbitInfo").hidden) return;
  const id = view.subject?.id || "25544";
  $("orbitName").textContent = (view.satellite || "ISS") + " · NORAD " + id;
  $("provider").textContent = "Checking…";
  $("attempt").textContent = $("refreshStatus").textContent = "—";
  $("refreshErrors").hidden = true;
  $("updated").textContent = $("nextRefresh").textContent = "—";
  if (view.subject?.launch && typeof view.subject.tle === "object") {
    $("orbitName").textContent = view.satellite + " · " + view.subject.type;
    $("provider").textContent = "CelesTrak SupGP · SpaceX ephemerides";
    $("updated").textContent = utc(new Date(epoch));
    $("refreshStatus").textContent = "Element epoch shown";
    return;
  }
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
let followColumbia = false;
function selectOrbit(item) {
  motion.clear();
  if (view.system) setSystem(null);
  view.station = null;
  $("stationKey").hidden = true;
  followColumbia = false;
  document.querySelector("#map h1 span").textContent =
    item.mission === spirit ? "Atlantic crossing" :
    item.mission === sr71 ? "Record course" :
    item.mission === wrightFlyer ? "Flight profile" :
    item.mission === apollo11 ? "Mission track" :
      item.parent ? item.parent + " ground track" : "Ground track";
  view.returnEarth = false;
  view.returnOrbiter = null;
  const payload = payloadFor(item);
  const mission = item.mission ?? payloadMission(payload);
  $("starlinkOption").hidden = !isStarlink(item);
  if (payload) {
    payloadPicker.replaceChildren(...mission.payloads.map(p =>
      new Option(p.name + (p.replayOnly ? " · replay only" : ""), p.id)));
    payloadPicker.value = payload.id;
  }
  const artemis = item.mission === artemis1 || item.mission === artemis2;
  document.body.classList.toggle("lunarMission", item.mission === apollo11 || item.mission === griffin1 || artemis);
  document.body.classList.toggle("artemis", artemis);
  $("artemisTrack").hidden = true;
  document.body.classList.toggle("sputnik", item.mission === sputnik1);
  document.body.classList.toggle("vostok", item.mission === vostok1);
  document.body.classList.toggle("soyuz", isSoyuz(mission));
  $("soyuzTrack").hidden = true;
  updateRecorder(null);
  document.body.classList.toggle("wright", item.mission === wrightFlyer);
  $("wrightTrack").hidden = true;
  document.body.classList.toggle("sr71", item.mission === sr71);
  $("sr71Track").hidden = true;
  document.body.classList.toggle("spirit", item.mission === spirit);
  $("spiritTrack").hidden = true;
  $("vostokTrack").hidden = true;
  $("sputnikTrack").hidden = true;
  document.body.classList.toggle("apollo", item.mission === apollo11);
  document.body.classList.toggle("flight16", mission === starlink313);
  if (mission) updateMission = controlsFor(mission);
  if (payload) $("missionSite").textContent = mission.site + " · " + mission.count + " payloads";
  $("launchSelected").hidden = !mission;
  if (!mission) toggleMission(false);
  view.body = item.body;
  view.satellite = item.tle || mission || item.parent ? item.name : null;
  view.subject = item.body || item.tle || mission ? item : null;
  if (item.parent) {
    $("source").textContent = $("epoch").textContent = item.type;
    if ($("about").open) orbitInfo();
  } else if (!item.replayOnly) load(item.tle || issData);
  document.body.classList.toggle("solar", !!view.body && !item.parent);
  document.body.classList.toggle("satellite", !!view.satellite);
  // A replay can switch between vehicles, stages and payloads without a new selection.
  const target = mission ? "selected object" : view.satellite || "ISS";
  $("followLabel").lastChild.textContent = "Centre " + target;
  $("trackGlobe").setAttribute("aria-label",
    (item.parent || "Earth") + " and ground track centred on " + (mission ? "the " : "") + target);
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
function visitSkyEvent(event) {
  const { lat, lon, location } = event;
  const time = event.viewTime ?? event.time;
  if (![lat, lon, time].every(Number.isFinite) || Math.abs(lat) > 90 || Math.abs(lon) > 180)
    return false;
  rememberView();
  if (!$("guide").hidden) $("guideClose").click();
  $("dismissPick").click();
  $("closeSky").click();
  selectOrbit({});
  view.lock = $("lock").checked = false;
  site(lat, lon, location);
  change("ground");
  setTime(time, 0);
  // The first Play should show the event, even after a high-speed orbit tour.
  selectSpeed(event.speed ?? 1);
  if (event.type === "aurora") {
    view.skyEvent = event;
    view.pitch = 14;
    view.yaw = lat > 0 ? 0 : 180;
    $("hint").textContent = "Simulated aurora · Drag to look around";
  } else if (event.type === "launch") {
    view.skyEvent = event;
    view.pitch = 35;
    $("hint").textContent = "Launch site · Sky view only · Drag to look around";
  } else focusSkyEvent(event);
  return true;
}

function replayCalendarMission(id) {
  const mission = missions.find(item => item.id === id);
  if (!mission || (mission === starlink62 && !satelliteById(id))) return false;
  launchMission(mission);
  return true;
}

function demonstrate(example) {
  if (example.type !== "camera") return visitSkyEvent(example);
  if (!$("guide").hidden) $("guideClose").click();
  $("dismissPick").click();
  const previous = example.planet && previousGlobe(view, pickFrame().sky, example);
  const mission = example.mission;
  if (mission) {
    toggleMission(false);
    chooseSubject({ id: mission.id, name: mission.title, mission });
  } else if (example.orbiter) chooseSubject(example.orbiter);
  else chooseSubject(example.body ? { name: example.body, body: example.body } : { name: "ISS" });
  if (example.mode && example.mode !== "third") change(example.mode);
  setTime(example.time ?? Date.now(), 0);
  selectSpeed(example.speed ?? 1);
  if (example.system) {
    previousHint = $("hint").textContent;
    setSystem({ ...defaultSystem(), focus: example.planet, pitch: 1.17 });
  } else if (example.planet && !example.orbiter) {
    targetZoom = view.zoom = startGlobe(view, example, previous);
  } else if (example.body === "Earth") {
    view.earthLat = 0;
    view.earthLon = 85;
    targetZoom = view.zoom = earthZoom(16000 / Math.min(1, innerWidth / innerHeight));
  } else if (!example.orbiter && (example.body || mission)) {
    view.yaw = example.yaw;
    view.pitch = example.pitch;
  }
  showZoom();
}
const learn = setupLearn(demonstrate, replayCalendarMission, chooseSubject);
setupTooltips();
const openPhoto = setupPhotoMode(view, freezeForCapture);
const openCinematic = setupCinematicMode(view, freezeForCapture, renderVideo, previewTimeline, editTimeline);
const refreshMissions = setupMainMenu(launchMission, visitSkyEvent, replayCalendarMission, learn.open, openPhoto, openCinematic);
const refreshSearch = setupGlobalSearch(view, chooseSubject, launchMission, () => {
  if (view.system) toggleSystem();
});
setupSubjects(
  chooseSubject,
  (updates) => {
    refreshSearch();
    refreshMissions();
    const selected = view.subject;
    if (!selected?.tle) return;
    const next = updates.get(selected.id) ?? (selected.launch &&
      Array.from(updates.values()).find(item => item.launch === selected.launch && item.name === selected.name));
    if (next && next.tle !== selected.tle) {
      if (selected.id !== next.id) {
        Object.assign(selected, next);
        showSubject(selected);
      }
      selected.tle = next.tle;
      load(next.tle);
    }
  },
  satelliteTargets,
);
view.locations = {};
site(view.lat, view.lon);
const placeName = $("placeName");
const placeMatches = $("placeMatches");
let selectedPlace;
function resetPlaceSearch(place) {
  selectedPlace = place;
  placeName.value = place?.name ?? "";
  placeMatches.replaceChildren();
  $("placeMessage").textContent = "";
}
function selectPlace(place) {
  resetPlaceSearch(place);
  $("lat").value = place.lat;
  $("lon").value = place.lon;
  placeName.focus();
}
placeName.oninput = async () => {
  const query = placeName.value;
  selectedPlace = null;
  placeMatches.replaceChildren();
  $("placeMessage").textContent = "";
  if (!query.trim()) return;
  const matches = await findPlaces(query);
  if (query !== placeName.value || selectedPlace) return;
  if (!matches.length) {
    $("placeMessage").textContent = "No match. Try another name or enter coordinates.";
    return;
  }
  placeMatches.replaceChildren(...matches.map((place) => {
    const button = document.createElement("button");
    button.type = "button";
    const details = document.createElement("small");
    const coords = place.lat.toFixed(3) + "°, " + place.lon.toFixed(3) + "°";
    details.textContent = place.type ? place.type + " · " + coords : coords;
    button.append(place.name, details);
    button.onclick = () => selectPlace(place);
    return button;
  }));
};
$("placeSearch").onkeydown = (event) => {
  if (!placeMatches.childElementCount) return;
  const current = event.target.closest("button");
  if (event.key === "ArrowDown") {
    event.preventDefault();
    (current?.nextElementSibling ?? placeMatches.firstElementChild).focus();
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    (current?.previousElementSibling ?? placeName).focus();
  }
};
$("location").onclick = () => {
  resetPlaceSearch();
  $("placeSearch").hidden = !!view.body;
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
  $("lat").oninput = $("lon").oninput = () => {
    list.value = "";
    resetPlaceSearch();
  };
  $("place").showModal();
};
$("coords").onsubmit = (e) => {
  e.preventDefault();
  if (!view.body && placeName.value.trim() && !selectedPlace) {
    if (!placeMatches.firstElementChild) {
      placeName.focus();
      return;
    }
    placeMatches.firstElementChild.click();
  }
  rememberView();
  const lat = +$("lat").value,
    lon = +$("lon").value;
  if (view.body) {
    const options = sites[view.body] ?? [defaultSite(view.body)];
    view.locations[view.body] = options.find(
      ([, a, b]) => lat === a && lon === b,
    ) ?? ["Custom location", lat, lon];
    $("place").close();
    change("ground");
  } else site(lat, lon, selectedPlace?.name);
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
  const system = view.system && { ...view.system, targets: null };
  const { subject, mode, site: location, orbitPivot } = view;
  const locations = { ...view.locations };
  const target = targetSnapshot();
  const state = {
    yaw: view.yaw, pitch: view.pitch, turn: view.turn, zoom: view.zoom,
    lock: view.lock, returnEarth: view.returnEarth, orbitSite: view.orbitSite,
    returnOrbiter: view.returnOrbiter,
    earthLat: view.earthLat, earthLon: view.earthLon,
    orbitRange: view.orbitRange,
    thirdRotation: view.thirdRotation?.clone(),
    broadcast: view.broadcast,
    skyEvent: view.skyEvent,
    orbitPivot: orbitPivot && { ...orbitPivot, point: orbitPivot.point?.clone() },
  };
  const offset = view.offset.clone();
  const zoom = view.orbitSite && view.departure ? siteZoom : targetZoom;
  const x = anchorX, y = anchorY;
  const mission = !$("mission").hidden;
  const booster = $("followBooster").checked;
  const ship = followShip.checked;
  const columbia = followColumbia;
  const restoreCamera = updateBroadcast.snapshot();
  const companion = view.pair?.apollo;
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
    followShip.checked = ship;
    followColumbia = columbia;
    restoreCamera();
    if (companion) focusApollo(companion);
    toggleMission(mission);
    if (system) {
      previousHint = $("hint").textContent;
      setSystem(system);
    }
  };
}
$("followBooster").addEventListener("change", () => {
  manualCamera("booster");
  view.broadcast = "";
  record(() => () => $("followBooster").click());
});
followShip.onchange = () => {
  manualCamera("ship");
  view.broadcast = "";
  record(() => () => followShip.click());
};
const speedMenus = [$("rate"), $("quickRate"), $("missionRate")];
let resumeSpeed = 1;
function clockSnapshot() {
  const t = current(), speed = rate, realTime = live, selected = resumeSpeed;
  return () => {
    resumeSpeed = selected;
    setTime(realTime ? Date.now() : t, speed, realTime);
  };
}
let live = true,
  base,
  anchor,
  rate = 1;
// Clamp the clock itself, including reads between animation frames. The
// catalogue, live time and dates chosen outside a replay stay independent.
function missionBounds() {
  if (view.system || live) return null;
  return replayBounds(view.subject?.mission);
}
function readClock() {
  if (live) return { time: Date.now(), looped: false };
  const delta = (performance.now() - anchor) * rate;
  const bounds = rate && missionBounds();
  if (bounds && base >= bounds.start && base <= bounds.end) {
    const issue = rate > 0 && guide.nextIssue(view.subject.mission);
    if (issue && base + delta >= issue.time)
      return { time: issue.time, looped: false, issue };
    const limit = rate > 0 ? bounds.end : bounds.start;
    if (rate > 0 ? base + delta >= limit : base + delta <= limit)
      return { time: limit, looped: false, stopped: true };
  }
  return playbackTime(base, delta);
}
function current() { return readClock().time; }
function playback() {
  const icon = rate ? "pause" : "play";
  const speed = speedLabel(rate || resumeSpeed);
  const action = rate ? "Pause simulation" : "Play at " + speed;
  for (const button of [$("pause"), $("quickPlayback")]) {
    button.title = shortcutTitle(action, "pause");
    button.setAttribute("aria-label", action);
    button.innerHTML = '<i data-lucide="' + icon + '"></i>';
  }
  for (const menu of speedMenus) menu.value = resumeSpeed;
  createIcons({ icons });
}
function updateTimeStatus(time, looped = false) {
  const button = $("live");
  let status = "LIVE";
  if (!rate) status = "PAUSED";
  else if (looped) status = "LOOPING";
  else if (!live) status = time > Date.now() ? "PREDICTION" : "REPLAY";
  if (button.dataset.status === status) return;
  button.dataset.status = status;
  button.firstElementChild.textContent = status;
  button.setAttribute("aria-label", status + " · Return to LIVE");
}
// Capture is a temporary pause. Seeking would write an undo entry and
// release a guided mission's inspection camera.
function freezeForCapture() {
  cancelMotion();
  drag = null;
  const speed = rate, wasLive = live;
  const bounds = missionBounds();
  const mission = view.system ? null : payloadMission(payloadFor(view.subject)) ?? view.subject?.mission;
  base = current();
  const frozenAt = performance.now();
  anchor = frozenAt;
  rate = 0;
  live = false;
  updateTimeStatus(base);
  playback();
  // The cinematic editor owns the render loop even in Simple mode.
  // Pause guide audio once at the live time before sampling the scene.
  if (mission) guide.frame(new Date(base), mission, false);
  return {
    date: new Date(base),
    mission: mission && !outsideTimeline(mission, base) ? mission : null,
    get frameDate() { return new Date(current()); },
    rate: speed || resumeSpeed,
    bounds: bounds && base >= bounds.start && base <= bounds.end ? bounds : playbackBounds,
    resume() {
      // Space can change playback while the capture dialog is open.
      // Only undo the temporary pause if the clock is still untouched.
      if (anchor !== frozenAt) return;
      rate = speed;
      live = wasLive;
      anchor = performance.now();
      lastUpdate = -Infinity;
      updateTimeStatus(current());
      playback();
    },
  };
}
function setTime(t, speed, isLive = false) {
  record(clockSnapshot, sliderGroup);
  lastUpdate = -Infinity;
  base = playbackTime(t).time;
  anchor = performance.now();
  rate = speed;
  live = isLive;
  if (speed) resumeSpeed = speed;
  guide.seek(view.system || live ? undefined : base);
  updateTimeStatus(base);
  writeTime(base);
  playback();
}
for (const menu of speedMenus) {
  for (const speed of speeds) menu.add(new Option(speedLabel(speed), speed));
  menu.onchange = () => selectSpeed(+menu.value);
  menu.value = resumeSpeed;
}
$("dateBtn").onclick = () => {
  writeTime(current());
  $("timePanel").hidden = !$("timePanel").hidden;
};
document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest('#timePanel,.time,[data-shortcut="dateBtn"]')) $("timePanel").hidden = true;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !e.defaultPrevented && !$("timePanel").hidden) {
    e.preventDefault();
    $("timePanel").hidden = true;
    $("dateBtn").focus({ preventScroll: true });
  }
});
setupKeybindings({
  playback, togglePlayback,
  move(e, direction, pan) {
    if (!arrows.size) { lastArrowFrame = performance.now(); arrowGroup = {}; }
    arrows.set(direction, { code: e.code || e.key, pan });
    steer(1 / 30); // Short taps can start and end between frames.
  },
  zoom(inward, repeat) {
    if (!repeat) zoomKeyGroup = {};
    stepZoom(inward, zoomKeyGroup);
  },
  speed(delta) {
    const next = speeds[$("rate").selectedIndex + delta];
    if (next !== undefined) selectSpeed(next);
  },
});
function selectSpeed(speed) {
  if (rate) return setTime(current(), speed);
  record(clockSnapshot);
  resumeSpeed = speed;
  playback();
}
const updateAge = setupEquinox(current, setTime, visitSkyEvent, view);
$("live").onclick = $("now").onclick = () => {
  setTime(Date.now(), 1, true);
  $("timePanel").hidden = true;
};
function stepClock(delta) {
  const t = current();
  const bounds = missionBounds();
  if (bounds && t >= bounds.start && t <= bounds.end) {
    const target = Math.max(bounds.start, Math.min(t + delta, bounds.end));
    setTime(target, target === bounds.start || target === bounds.end ? 0 : rate);
  } else setTime(t + delta, rate);
}
$("back").onclick = () => stepClock(-600000);
$("ahead").onclick = () => stepClock(600000);
function togglePlayback() {
  if (view.cinematic) return;
  setTime(current(), rate ? 0 : resumeSpeed);
}
$("quickPlayback").onclick = $("pause").onclick = togglePlayback;

setupSputnikLog(time => setTime(time, 0));
setupWrightTrack(time => setTime(time, rate));
const layout = setupMissionLayout();
function inspectIssue(issue) {
  if (!issue) return false;
  setTime(issue.time, 0);
  if (view.mode !== "third" || isTracking()) change("third");
  if ($("mission").hidden) toggleMission(true);
  layout.startGuide();
  guide.showIssue(issue);
  return true;
}
function outsideTimeline(mission, time) {
  if (!mission) return "";
  const t = (time - mission.start) / 1000;
  return t < mission.events[0][1] ? "before" : t > mission.events.at(-1)[1] ? "after" : "";
}
$("returnToReplay").onclick = () => {
  if (!view.subject?.mission) return;
  launchMission(view.subject.mission);
  $("playReplay").focus({ preventScroll: true });
};
$("guideStart").onclick = event => {
  const mission = view.subject?.mission ?? payloadMission(payloadFor(view.subject));
  if (!mission) return;
  if (live || ($("guide").hidden && outsideTimeline(mission, current()))) {
    launchMission(mission, true, payloadFor(view.subject));
  } else if (!layout.switchPane()) {
    if ($("guide").hidden) {
      change("third");
      view.broadcast = "auto";
    }
    guide.start(mission);
  }
  if (event.detail === 0) layout.focusPane();
};
const updateBroadcast = broadcastControls(view, (mode) => {
  rememberView();
  change("third");
  view.broadcast = mode;
}, {
  isColumbia: () => followColumbia,
  setColumbia: (enabled) => { followColumbia = enabled; },
});
let updateMission;
const controlsFor = (mission) =>
  replayControls(
    mission,
    () => { rememberView(); toggleMission(false); },
    current,
    setTime,
    () => rate,
    key => inspectIssue(guide.issueFor(key)),
  );
$("replayScenario").onchange = event => {
  const from = view.subject?.mission;
  const mission = soyuzScenarios.find(m => m.id === event.target.value);
  if (!isSoyuz(from) || !mission || mission === from) return;
  const now = current();
  const guided = !$("guide").hidden;
  const highlights = $("guideHighlights").checked;
  const restoreCamera = updateBroadcast.snapshot();
  rememberView();
  if (guided) $("guideClose").click();
  $("dismissPick").click();
  selectOrbit({ id: mission.id, name: mission.title, mission });
  showSubject(view.subject);
  restoreCamera();
  if (!outsideTimeline(from, now)) {
    setTime(compareReplayTime(now, from, mission), rate);
  }
  if (guided) {
    guide.start(mission);
    if (highlights !== $("guideHighlights").checked) $("guideHighlights").click();
  }
};
const ctx = $("flatTrack").getContext("2d");
const coast = new Path2D();
const continents = feature(land, land.objects.land).features[0];
const drawGlobe = createTrackGlobe($("trackGlobe"), continents);
const updateTrackDetails = setupTrackDetails(ctx.canvas, $("trackGlobe"), $("relay"));
const drawArtemisTrack = createArtemisTrack($("artemisTrack"), drawGlobe.earth);
const drawApolloGlobe = createApolloGlobe($("apolloTrack"), drawGlobe.earth);
for (const button of $("apolloTrack").querySelectorAll("button"))
  button.onclick = () => {
    const focus = button.dataset.focus;
    const next = focus ? focus === "Eagle" : button.value === "Columbia";
    if (!focus && next === followColumbia && !view.pair?.apollo) return;
    rememberView();
    manualCamera("apollo");
    const release = focus && view.pair?.apollo === focus;
    if ((focus && view.mode !== "third") || (view.pair?.apollo && (!focus || release))) change("third");
    else if (focus) stopTracking();
    followColumbia = next;
    if (focus && !release) focusApollo(focus);
    lastUpdate = -Infinity;
  };
function traceMapPolygon(path, polygon) {
  for (const ring of polygon) {
    ring.forEach(([lon, lat], i) =>
      path[i ? "lineTo" : "moveTo"](
        330 + (lon * 660) / 360,
        165 - (lat * 660) / 360,
      ),
    );
    path.closePath();
  }
}
for (const polygon of continents.geometry.coordinates) traceMapPolygon(coast, polygon);
const aralCoast = new Path2D();
traceMapPolygon(aralCoast, aralSea.coordinates);
const baseMap = document.createElement("canvas");
baseMap.width = 1650;
baseMap.height = 825;
const baseContext = baseMap.getContext("2d");
baseContext.scale(2.5, 2.5);
baseContext.fillStyle = "#43576b";
baseContext.fill(coast, "evenodd");

// Fixed UTC samples can be reused during forward and reverse playback.
let trackCache;
function trackSamples(date, currentGeo, period, capsule) {
  const booster = $("followBooster").checked;
  // Span one orbit. On long orbits at the gas giants limit the window
  // to roughly one planetary rotation to avoid dozens of overlapping laps.
  const giant = ["Jupiter", "Saturn"].includes(view.subject?.parent);
  const span = giant ? Math.min(period, 10 * 3600000) : period;
  const step = span ? Math.round(span / 184) : 30000;
  const anchor = Math.floor(+date / step) * step;
  if (
    trackCache?.elements !== viewerElements ||
    trackCache?.subject !== view.subject ||
    trackCache?.capsule !== capsule || trackCache?.booster !== booster || trackCache?.ship !== followShip.checked
  ) {
    trackCache = { elements: viewerElements, subject: view.subject, capsule, booster, ship: followShip.checked };
  }
  if (anchor !== trackCache.anchor) {
    const points = new Map();
    const samples = [];
    for (let i = -91; i <= 92; i++) {
      const time = anchor + i * step;
      const point = trackCache.points?.get(time) ?? (view.subject?.mission === sputnik1
        ? sputnikGeo((time - sputnik1.start) / 1000)
        : view.subject?.mission === vostok1
          ? vostokGeo((time - vostok1.start) / 1000, capsule)
          : isSoyuz(view.subject?.mission)
            ? soyuzGeo((time - view.subject.mission.start) / 1000, view.subject.mission)
            : view.subject?.mission === sts31
              ? sts31Geo((time - sts31.start) / 1000)
              : orbit(new Date(time), viewerElements, view.subject, true).geo);
      points.set(time, point);
      samples.push(point);
    }
    samples.splice(92, 0, currentGeo);
    Object.assign(trackCache, { anchor, points, samples });
  }
  trackCache.samples[92] = currentGeo;
  return trackCache.samples;
}

let targetElements;
function targetOrbit(date) {
  const item = selectedSatellite(view);
  if (!item) return;
  const tle = item.id === "25544" ? issData : item.tle;
  if (targetElements?.tle !== tle) targetElements = elementsFor(tle);
  const elements = targetElements;
  return {
    item, ...orbit(date, elements, item),
    period: (2 * Math.PI / elements.sat.no) * 60000,
    sample: (time) => orbit(time, elements, item).geo,
  };
}
function orbit(date, elements = viewerElements, item = view.subject, exactMoon = false) {
  if (item?.parent) return orbiterState(date, item);
  if (item?.id === spirit.id) return spiritOrbit(date);
  if (item?.id === sr71.id) return sr71Orbit(date);
  if (item?.id === wrightFlyer.id) return wrightOrbit(date);
  if (isSoyuz(item?.mission)) return soyuzOrbit(date, item.mission);
  if (item?.id === vostok1.id) return followVostok(vostokOrbit(date), updateBroadcast.vostokSubject());
  if (item?.id === sts31.id) return sts31Orbit(date);
  if (item?.id === sputnik1.id) return sputnikOrbit(date);
  if (item?.id === artemis1.id || item?.id === artemis2.id) {
    const state = item.id === artemis2.id ? artemis2Orbit(date) : artemisOrbit(date);
    const { flight } = state.pos;
    flight.stage = artemisStage(flight.t, flight.e);
    return state;
  }
  if (item?.id === griffin1.id) return griffinOrbit(date, moonPosition(date, exactMoon));
  if (item?.id === apollo11.id) return apolloOrbit(date, moonPosition(date, exactMoon), item === view.subject && followColumbia);
  const payload = payloadFor(item);
  if (payload) return payloadOrbit(payload, date, elements, propagatedOrbit,
    item === view.subject && $("followBooster").checked &&
      (payloadMission(payload) === starlink62 && updateBroadcast.recoveryFeed() ? "broadcast" : true),
    item === view.subject && followShip.checked);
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
// Reuse each member's SGP4 state across frames. A catalogue refresh
// invalidates the cache by replacing the TLE string.
const memberElements = new Map();
function memberOrbit(item, date) {
  let elements = memberElements.get(item.id);
  if (item.tle && elements?.tle !== item.tle) {
    elements = elementsFor(item.tle);
    memberElements.set(item.id, elements);
  }
  if (item.group === "31-3") return payloadOrbit(payloadFor(item), date, elements, propagatedOrbit);
  return orbit(date, elements, item);
}
function starlinkFrame(date, state) {
  const item = view.subject;
  if (!isStarlink(item) || state.pos.absent) return;
  const payload = payloadFor(item);
  const mission = payloadMission(payload);
  const t = mission && (+date - mission.start) / 1000;
  const e = mission && times(mission);
  const early = mission && t < e.catalogue;
  const release = p => mission === starlink313 ? release313(p.index) : e.deploy;
  const flight = state.pos.flight;
  const onShip = flight?.starship && !flight.deployed;
  const watchingShip = onShip || (flight?.starship && ["sat", "slot", "bay"].includes(flight.cameraId));
  if (watchingShip && $("rocketLinks").checked && !view.system) {
    // A departing V3 is the orbit focus for the look-back shot. Keep the
    // radio source on Ship 43 as the payload moves away.
    const source = onShip ? state.geo :
      payloadOrbit(payload, date, viewerElements, propagatedOrbit, false, true).geo;
    state.pos.rocketLinks = nearbyStarlinks(item, date, source, satelliteCatalogue(), memberOrbit, null, true);
  }
  if (mission && (t < e.deploy || state.pos.flight?.returning)) return;
  if (mission && (early || !$("mission").hidden)) {
    state.train = mission.payloads.filter(p => (p !== payload || onShip) && t >= release(p) && (!p.replayOnly || early))
      .map(p => ({ item: p, geo: memberOrbit(currentPayload(p), date).geo, age: t - release(p) }));
    state.pos.train = state.train;
    state.pos.trainAge = t - release(payload);
  }
  if (onShip) return;
  if ($("starlinkLinks").checked && !view.system) {
    state.pos.links = nearbyStarlinks(item, date, state.geo, satelliteCatalogue(), memberOrbit,
      early ? state.train : null);
  }
}
let lastTrack, sputnikRelease;
function map(date, { geo: currentGeo, pos, period, train }) {
  const samples = trackSamples(date, currentGeo, period, pos.flight?.followCapsule);
  if (pos.soyuz) updateSoyuzTrack(pos.flight);
  if (pos.vostok) updateVostokTrack(pos.flight);
  if (pos.sputnik) updateSputnikTrack(pos.flight, samples);
  const { camera, sky } = pickFrame();
  const parent = view.subject?.parent;
  const body = parent && sky.bodies[parent];
  const image = body?.image;
  const relayVisible = !!$("relay").offsetWidth;
  const follow = $("followISS").checked;
  // While paused the track only changes with camera bearing, field of
  // view, observer, or panel controls (including the scaled link width).
  if (!rate) {
    const rect = ctx.canvas.getBoundingClientRect();
    const inputs = [
      samples, +date, follow, relayVisible, rect.width, rect.height, image,
      view.mode, view.lat, view.lon, ...sky.eye.value.toArray(),
      ...camera.quaternion.toArray(), ...camera.projectionMatrix.elements,
    ];
    if (lastTrack && inputs.every((value, i) => value === lastTrack[i])) return;
    lastTrack = inputs;
  } else lastTrack = null;
  ctx.clearRect(0, 0, 660, 330);
  const center = [
    330 + (currentGeo.longitude * 330) / Math.PI,
    165 - (currentGeo.latitude * 330) / Math.PI,
  ];
  const zoom = follow ? 2.5 : 1;
  ctx.save();
  if (zoom > 1) {
    ctx.translate(330, 165);
    ctx.scale(zoom, zoom);
    ctx.translate(-center[0], -center[1]);
  }
  const paths = [new Path2D(), new Path2D()];
  let last;
  for (const [index, g] of samples.entries()) {
    const i = index - 92;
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
    if (!parent) {
      ctx.drawImage(baseMap, 0, 0, 660, 330);
      if (pos.sputnik || pos.vostok || pos.soyuz) {
        ctx.globalCompositeOperation = "destination-out";
        ctx.fill(aralCoast);
        ctx.globalCompositeOperation = "source-over";
      }
    } else if (image) {
      ctx.globalAlpha = 0.68;
      ctx.drawImage(image, 0, 0, 660, 330);
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = "#55e0ff";
    ctx.lineWidth = 3 / zoom;
    ctx.stroke(paths[0]);
    ctx.setLineDash([9 / zoom, 7 / zoom]);
    ctx.stroke(paths[1]);
    ctx.fillStyle = "#ffc267";
    for (const { geo } of train ?? []) {
      ctx.beginPath();
      ctx.arc(330 + geo.longitude * 330 / Math.PI, 165 - geo.latitude * 330 / Math.PI,
        4 / zoom, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.restore();
  }
  const flat = relayVisible
    ? drawRelay(ctx, center, currentGeo, $("relay"), zoom)
    : null;
  const globe = drawGlobe(currentGeo, samples, flat?.relay, body, pos.sputnik || pos.vostok || pos.soyuz ? aralSea : undefined);
  updateTrackDetails(flat, globe);
  const site =
    view.mode === "ground"
      ? { latitude: view.lat / deg, longitude: view.lon / deg }
      : null;
  groundCoverage(ctx, currentGeo, center, zoom, camera, sky.eye.value, site,
    pos.bodyRadius, body?.orientation);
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
  const value = document.createTextNode("");
  const unit = document.createElement("span");
  const metric = document.createElement("span");
  metric.className = "metric";
  el.lastChild.append(value, " ", unit, metric);
  return { el, label, value, unit, metric };
});
const lunarStats = document.createElement("dl");
lunarStats.id = "lunarStats";
lunarStats.hidden = true;
const lunarFields = ["Lunar Altitude", "Lat", "Lon"].map((text) => {
  const label = document.createElement("dt");
  label.textContent = text;
  const field = document.createElement("dd");
  lunarStats.append(label, field);
  return field;
});
stats[0].el.append(lunarStats);
const formatDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  month: "short",
  day: "2-digit",
  year: "numeric",
});
let displayedSecond;
// Both clocks must resolve the same vehicle, camera cut, pose and engine
// levels. Export skips live telemetry, guide seeks, audio and history.
function sceneState(date, payloadFlight, profile) {
  const flight16 = payloadFlight === starlink313;
  if (payloadFlight === starlink62 && view.broadcast === "auto") {
    $("followBooster").checked = falconRecovery((+date - starlink62.start) / 1000);
  }
  if (flight16 && (view.broadcast === "auto" || view.broadcast === "staging")) {
    // Follow the ship through hot staging, then cut to the booster feed.
    // Keep the user's dispenser choice during the deployment window.
    const t = (+date - starlink313.start) / 1000;
    const subjects = flight16Subjects(t, flight16Events, followShip.checked);
    $("followBooster").checked = subjects.booster;
    followShip.checked = subjects.ship;
  }
  if (!view.cinematic?.advanced) updateBroadcast.follow(payloadFlight ?? view.subject?.mission, date);
  profile?.phase("Orbit & mission");
  const state = orbit(date);
  const vehicle = state.pos.flight;
  if ((state.pos.vostok || state.pos.soyuz) && !state.pos.absent) {
    vehicle.pose = state.pos.soyuz ? soyuzPose(vehicle) : vostokPose(vehicle);
    vehicle.top = vehicle.pose.top;
  } else if (state.pos.sts31 && !state.pos.absent) {
    vehicle.pose = sts31Pose(vehicle);
    vehicle.top = vehicle.pose.axis;
  } else if (state.pos.sputnik && !state.pos.absent) {
    sputnikRelease ??= sputnikOrbit(new Date(sputnik1.start + sputnikEvents.deploy * 1000)).pos.flight;
    vehicle.pose = sputnikPose(vehicle, sputnikRelease);
    vehicle.top = vehicle.pose.top;
  }
  const mission = payloadFlight ?? state.pos.mission;
  if (mission) {
    if (vehicle && !state.pos.absent && view.broadcast === "auto" && view.mode === "third" && !isTracking()) {
      const step = guide.chapterAt(mission, vehicle.t);
      if (step) vehicle.landmark = missionLandmark(mission.id, step, vehicle);
    }
    const id = updateBroadcast(mission, vehicle, date);
    if (vehicle) {
      vehicle.cameraId = id;
      vehicle.guideFocus = guide.focus;
    }
  }
  profile?.phase("Engine display");
  if (vehicle && !state.pos.absent && !state.pos.wright) {
    vehicle.engines = state.pos.sr71 ? { j58: [vehicle.throttle, vehicle.throttle * (1 - vehicle.unstart)] }
      : state.pos.spirit ? { j5: [vehicle.throttle] }
      : state.pos.sts31 ? sts31Power(vehicle.t)
      : state.pos.soyuz ? soyuzPower(vehicle.t, vehicle.e)
      : state.pos.vostok ? vostokPower(vehicle.t) : state.pos.sputnik ? sputnikPower(vehicle.t) : vehicle.starship ? raptorState(vehicle.t, vehicle.e)
      : vehicle.artemis2 ? artemis2Power(vehicle.t) : state.pos.artemis ? artemisPower(vehicle.t)
      : state.pos.mission === apollo11 ? apolloPower(vehicle.t) : falconPower(vehicle);
  }
  if (!view.cinematic) updateEngineDisplay(state.pos.absent ? null : vehicle);
  profile?.phase("Starlink updates");
  starlinkFrame(date, state);
  return state;
}

// Mission cameras may switch vehicles mid-shot and tracking can move the
// camera itself. Keep these changes local to the capture, even on cancellation.
function saveCaptureView(autoCamera) {
  const restoreBroadcast = updateBroadcast.snapshot();
  const booster = $("followBooster").checked, ship = followShip.checked, columbia = followColumbia;
  const clear = $("clearEarth").checked, zoom = targetZoom;
  const shot = $("broadcastCamera").value, auto = $("autoBroadcast").checked;
  const camera = {
    mode: view.mode, broadcast: view.broadcast, zoom: view.zoom, yaw: view.yaw, pitch: view.pitch,
    turn: view.turn, lock: view.lock, skyEvent: view.skyEvent,
    thirdRotation: view.thirdRotation, pair: view.pair, departure: view.departure,
    orbitRange: view.orbitRange, orbitSite: view.orbitSite, orbitPivot: view.orbitPivot,
    earthLat: view.earthLat, earthLon: view.earthLon, lessonShot: view.lessonShot,
    offset: view.offset, system: view.system,
  };
  view.offset = view.offset.clone();
  for (const key of ["pair", "departure", "lessonShot", "system", "orbitPivot"]) {
    if (view[key]) view[key] = { ...view[key] };
  }
  if (view.pair?.orbit) view.pair.orbit = { ...view.pair.orbit };
  if (view.pair?.tangent) view.pair.tangent = view.pair.tangent.clone();
  // Use the same third-person framing as the live Auto switch without
  // changing the live camera buttons, guide, tracking controls or undo stack.
  if (autoCamera) {
    view.mode = "third";
    view.pair = view.skyEvent = null;
    view.lock = false;
    reset();
    targetZoom = view.zoom;
    view.broadcast = "auto";
  }
  return () => {
    Object.assign(view, camera);
    targetZoom = zoom;
    $("clearEarth").checked = clear;
    $("broadcastCamera").value = shot;
    $("autoBroadcast").checked = auto;
    $("followBooster").checked = booster;
    followShip.checked = ship;
    followColumbia = columbia;
    restoreBroadcast();
    showZoom();
  };
}

// Use the sampled vehicle and date rather than reading numbers or canvases
// from the paused simulator. Expensive orbit samples are only requested by
// the map and gimbal when those instruments are visible.
function instrumentFrame({ date, state }) {
  const subject = view.subject;
  const sky = pickFrame().sky;
  const lunar = state?.pos.flight?.lunarGeo;
  return {
    date, state, subject, mission: payloadMission(payloadFor(subject)) ?? subject?.mission,
    sample: time => orbit(time, viewerElements, subject, true),
    track: () => trackSamples(date, state.geo, state.period, state.pos.flight?.followCapsule),
    baseMap, aralCoast, followColumbia,
    bodyImage: lunar ? sky.moonMap.value?.image : sky.bodies?.[subject?.parent]?.image,
  };
}

// The editor, realtime preview and encoder share a private presentation
// clock. Never seek the simulator to inspect a shot or render a sample.
function captureTimeline(cameraMode, editing = false) {
  if (view.cinematic) throw new Error("A cinematic capture is already in progress.");
  const clock = rate ? freezeForCapture() : null;
  const payload = payloadMission(payloadFor(view.subject));
  const advanced = cameraMode === "advanced", autoCamera = cameraMode === "auto";
  const restoreTracking = autoCamera ? suspendTracking() : null;
  let restore = saveCaptureView(autoCamera);
  const origin = performance.now();
  const video = view.cinematic = { advanced, cameraMode };
  let previousTime = 0;
  if (advanced) {
    // Keep the current broadcast framing as a starting point, without
    // switching vehicles underneath a placed camera on later cuts.
    if (view.broadcast === "auto" || view.broadcast === "staging") view.broadcast = $("broadcastCamera").value;
    if (view.mode !== "ground" || [wrightFlyer, sr71, spirit].includes(view.subject?.mission)) view.mode = "third";
  }

  function prepare(options, elapsed, motionBlur = false) {
    const { cuts, bounds } = options;
    const cut = cutAt(cuts, elapsed / 1000);
    const rate = options.editRate ?? cut?.rate ?? options.rate;
    const delta = elapsed * rate;
    let utc = options.editTime ?? cut?.utc ?? (options.startTime + (motionBlur ? delta : Math.round(delta)));
    // A seek can land at the very end of a shot, beyond its last frame.
    if (bounds && (cuts || editing)) utc = Math.max(bounds.start, Math.min(bounds.end, utc));
    const date = motionBlur ? new SampleDate(utc) : new Date(Math.round(utc));
    const state = view.system ? null : sceneState(date, payload);
    const flight = state?.pos.flight;
    const shot = cut?.index ?? (flight && [flight.cameraId, flight.landmark?.name, flight.booster,
      flight.ship, flight.followCapsule, followColumbia].join("/"));
    return { date, state, shot, cut, rate };
  }

  // Advance animation once per shutter instant, never per pixel sample.
  function stage(options, elapsed, { date, state, cut, rate }, director) {
    Object.assign(video, options);
    video.rate = rate;
    video.director = director ?? (cut && (frame => cameraPose(cut.shot, cut.time, frame)));
    video.now = origin + elapsed;
    video.dt = editing ? 0 : elapsed - previousTime;
    previousTime = elapsed;
    if (!advanced) animateZoom(video.now, video.dt, smoothness());
    const flight = state?.pos.flight;
    if (!view.system && view.pair?.apollo && (!flight?.columbia || flight.t >= flight.e.redock)) view.pair = null;
    const remote = !view.system && targetOrbit(date);
    return (jitterX = 0, jitterY = 0) => {
      video.jitterX = jitterX;
      video.jitterY = jitterY;
      if (view.system) renderSystem(date, view.system, $("systemLines").checked);
      else render(date, state.pos, state.geo, rate, remote);
      video.dt = 0;
    };
  }

  return {
    hasCuts: advanced || (!view.system && !!(payload || view.subject?.mission)),
    prepare, stage,
    draw(options, seconds, director, seeking = false) {
      const elapsed = seconds * 1000;
      if (seeking) {
        // Seeking must restore the starting camera and vehicle choices
        // before evaluating the broadcast at the requested instant.
        previousTime = elapsed;
        if (!advanced) {
          restore();
          restore = saveCaptureView(autoCamera);
        }
      }
      const sample = prepare(options, elapsed);
      stage(options, elapsed, sample, director)();
      if (editing) {
        if (!options.hideInstruments && hasInstruments(options.instruments))
          displayInstruments(instrumentFrame(sample), options, true);
        else clearInstruments();
      }
      return sample;
    },
    close() {
      if (view.cinematic !== video) return;
      view.cinematic = null;
      clearOverlay();
      clearInstruments();
      restore();
      restoreTracking?.();
      clock?.resume();
      lastFrame = performance.now();
      lastUpdate = -Infinity;
    },
  };
}

function editTimeline(cameraMode) {
  return captureTimeline(cameraMode, true);
}

function timelineLimit({ cuts, startTime, rate, bounds }) {
  // Advanced shots have individual UTC ranges and may jump or reverse.
  if (cuts || !rate) return Infinity;
  return ((rate > 0 ? bounds.end : bounds.start) - startTime) / rate;
}

async function previewTimeline(options, play) {
  const scale = Math.min(1, 480 / Math.max(options.width, options.height));
  const width = Math.max(1, Math.round(options.width * scale));
  const height = Math.max(1, Math.round(options.height * scale));
  const playback = { ...options, width, height, bloom: 0 };
  const limit = timelineLimit(options) / 1000;
  const capture = captureTimeline(options.cameraMode);
  let surface, restoreQuality;
  try {
    await prepareOverlays(options);
    restoreQuality = cinematicQuality(true);
    surface = beginVideoRender(width, height);
    await play((seconds, seeking) => {
      const sample = capture.draw(playback, Math.min(seconds, limit), undefined, seeking);
      displayOverlay(sample.cut, options);
      if (hasInstruments(options.instruments)) displayInstruments(instrumentFrame(sample), options, false);
      return sample;
    });
  } finally {
    restoreQuality?.();
    surface?.restore();
    capture.close();
  }
}

async function renderVideo(options, signal, onProgress) {
  const { width, height, format } = options;
  const filename = "SolSim-" + new Date(options.startTime).toISOString().replaceAll(":", "-") + "." + format;
  const limit = timelineLimit(options);
  const offsets = pixelOffsets(options.spatialSamples);
  const samples = sampleCount(options);
  const motionBlur = samples > offsets.length;
  const composite = overlayCompositor();
  const withInstruments = hasInstruments(options.instruments);
  const capture = captureTimeline(options.cameraMode);
  let surface, accumulator, queued = 0;
  const prepare = elapsed => capture.prepare(options, elapsed, motionBlur);

  try {
    return await exportVideo({
      ...options, filename, signal, onProgress,
      async renderFrame(index) {
        // Wait until the file and encoder are ready before taking over WebGL.
        if (!surface) {
          await prepareOverlays(options);
          signal.throwIfAborted();
          surface = beginVideoRender(width, height);
          if (samples > 1) accumulator = createVideoAccumulator(surface.renderer, samples);
        }
        const centre = index * 1000 / options.fps;
        let done = 0, nearest, closestDelta = Infinity;
        for (const { elapsed, sample, reset } of exposureShots(index, options, limit, prepare, capture.hasCuts)) {
          if (withInstruments && (reset || Math.abs(elapsed - centre) < closestDelta)) {
            closestDelta = Math.abs(elapsed - centre);
            nearest = sample;
          }
          const draw = capture.stage(options, elapsed, sample);
          for (const [i, [jitterX, jitterY]] of offsets.entries()) {
            draw(jitterX, jitterY);
            accumulator?.add(reset && i === 0);
            done++;
            if (accumulator && ++queued >= accumulator.batchSize) {
              await accumulator.waitForGpu(signal);
              queued = 0;
              if (done < samples) onProgress(index, done);
            }
          }
        }
        accumulator?.resolve();
        let instruments;
        if (withInstruments) {
          // A shutter can straddle a second or stage boundary. Read clocks
          // and telemetry at the frame timestamp. Some vehicle models only
          // expose their up axis when drawn, so retain it from the closest
          // rendered sample of this same shot.
          const timed = closestDelta ? capture.prepare(options, centre) : nearest;
          const pos = timed.state?.pos;
          if (closestDelta && pos && nearest.state) {
            if (pos.flight) pos.flight.top ??= nearest.state.pos.flight?.top;
            else pos.top ??= nearest.state.pos.top;
          }
          instruments = instrumentFrame(timed);
        }
        return composite(surface.canvas, cutAt(options.cuts, index / options.fps), options.instruments, instruments);
      },
    });
  } finally {
    accumulator?.dispose();
    surface?.restore();
    capture.close();
  }
}

function frame(now) {
  if (view.cinematic) {
    requestAnimationFrame(frame);
    return;
  }
  const profile = beginFrame(now);
  const dt = Math.max(0, Math.min(100, now - lastFrame));
  lastFrame = now;
  if (arrows.size) {
    steer(Math.max(0, Math.min(0.05, (now - lastArrowFrame) / 1000)));
    lastArrowFrame = now;
  }
  const strength = smoothness();
  if (!strength || (!view.system && (isTracking() || view.lock || view.broadcast))) motion.clear();
  else motion.advance(dt, strength);
  if (!view.photo) animateZoom(now, dt, strength);
  const { time, looped, stopped, issue } = readClock();
  if (issue) inspectIssue(issue);
  else if (stopped) setTime(time, 0);
  const date = new Date(time);
  if (!live && rate) updateTimeStatus(time, looped);
  updateAge(date, now);
  // At high replay rates the telemetry interval can span hours of UTC.
  const second = Math.floor(+date / 1000);
  if (second !== displayedSecond) {
    displayedSecond = second;
    updateText($("clock"), date.toISOString().slice(-13, -5));
    updateText($("date"), formatDate.format(date) + (date.getUTCFullYear() < 1 ? " BC" : ""));
  }
  if (view.system) {
    updateGimbal(view);
    view.photo?.capture?.(() => renderSystem(date, view.system, $("systemLines").checked));
    renderSystem(date, view.system, $("systemLines").checked, profile);
    profile?.end(date, view, rate);
    requestAnimationFrame(frame);
    return;
  }
  profile?.phase("Mission guide");
  const payloadFlight = payloadMission(payloadFor(view.subject));
  const mission = payloadFlight ?? view.subject?.mission;
  const outside = outsideTimeline(mission, time);
  // Catalogue satellites still have a valid orbit after their guided replay.
  const absent = !!outside && !!replayBounds(mission);
  layout.setOutside(mission, outside, absent && view.mode === "third");
  guide.frame(date, mission, live || absent);
  const state = sceneState(date, payloadFlight, profile);
  const vehicle = state.pos.flight;
  if (state.pos.sputnik || state.pos.vostok || state.pos.soyuz) {
    const panel = $(state.pos.soyuz ? "soyuzTrack" : state.pos.vostok ? "vostokTrack" : "sputnikTrack");
    if (panel.hidden !== state.pos.absent) panel.hidden = state.pos.absent;
    $("map").classList.toggle("outsideSputnik", state.pos.absent);
    const sputnikEnded = state.pos.mission === sputnik1 && vehicle.t >= vehicle.e.end;
    $("telemetry").classList.toggle("outsideSputnik", state.pos.absent || sputnikEnded);
  }
  if (state.pos.soyuz) updateRecorder(state.pos.absent ? null : vehicle);
  profile?.phase("Mission UI");
  if (state.pos.artemis) {
    const { t, e } = vehicle;
    const transfer = t >= e.tli && t < e.entry;
    $("map").classList.toggle("outsideArtemis", state.pos.absent);
    $("artemisTrack").hidden = !transfer;
    updateText(document.querySelector("#map h1 span"), transfer ? "Earth–Moon track" : "Ground track");
  }
  if (state.pos.mission === apollo11) {
    const flight = state.pos.flight;
    if (!flight.eagle) followColumbia = false;
    if (view.pair?.apollo && (!flight.columbia || flight.t >= flight.e.redock)) change("third");
    if ($("apolloTrack").hidden !== state.pos.absent) $("apolloTrack").hidden = state.pos.absent;
  }
  if (!$("mission").hidden) {
    updateMission(date, state.pos.flight, state);
    const bounds = missionBounds();
    const edge = !rate && bounds && (time === bounds.end ? "end" : time === bounds.start ? "start" : "");
    layout.setBoundary(edge || "");
  }
  geo = state.geo;
  profile?.phase("Target orbit");
  view.photo?.capture?.(() => render(date, state.pos, geo, rate, targetOrbit(date)));
  const el = render(date, state.pos, geo, rate, targetOrbit(date), profile);
  profile?.phase("Telemetry");
  updateGimbal(view, date, state, time => orbit(time, viewerElements, view.subject, true));
  if (state.pos.wright || now - lastUpdate > 150 || (vehicle && Math.abs(rate) > 1)) {
    lastUpdate = now;
    const hideWarning = !view.subject?.parent && !view.subject?.replayOnly &&
      (!!state.pos.flight || Math.abs(+date - epoch) < 3 * 86400000);
    updateText($("warning"), view.subject?.replayOnly
      ? (+date >= replayLimit ? "Replay ended · select a mission event" : "Replay only · estimated orbit")
      : view.subject?.parent ? "Illustrative orbit" : "Extrapolated orbit");
    if ($("warning").hidden !== hideWarning) $("warning").hidden = hideWarning;
    const lunar = lunarReadout(state.pos.flight);
    const hideLunar = !lunar;
    if (lunarStats.hidden !== hideLunar) {
      lunarStats.hidden = hideLunar;
      for (const { el, label } of stats) {
        const reference = label === "Velocity" ? "Lunar" : "Earth";
        updateText(el.firstChild, lunar ? reference + " " + label.toLowerCase() : label);
      }
    }
    if (lunar) {
      updateText(lunarFields[0], lunar.altitude);
      updateText(lunarFields[1], lunar.latitude);
      updateText(lunarFields[2], lunar.longitude);
    }
    if (!lunar) {
      updateText(stats[0].el.firstChild, state.pos.wright ? "Height" : "Altitude");
      updateText(stats[1].el.firstChild, state.pos.wright || state.pos.sr71 || state.pos.spirit ? "Ground speed"
        : state.pos.artemis ? artemisSpeedLabel(vehicle)
        : state.pos.sts31 || state.pos.sputnik || state.pos.vostok || state.pos.soyuz ? "Earth-fixed speed" : "Velocity");
    }
    const values = telemetryValues(state, lunar);
    stats.forEach(({ value, unit, metric }, i) => {
      const [amount, symbol, conversion] = values[i];
      updateText(value, amount);
      updateText(unit, symbol);
      if (conversion) updateText(metric, " " + conversion);
    });
    if (el != null)
      updateText(
        $("elevation"),
        (view.skyEvent ? "ISS · " : "") + (el < 0 ? "Below horizon" : "Elevation") +
          " · " + el.toFixed(2) + "°",
      );
  }
  if (state.pos.sr71 || state.pos.spirit) {
    const panel = $(state.pos.spirit ? "spiritTrack" : "sr71Track");
    if (panel.hidden !== state.pos.absent) panel.hidden = state.pos.absent;
    if (!state.pos.absent && trackVisible) {
      if (state.pos.spirit) updateSpiritTrack(vehicle);
      else updateSR71Track(vehicle);
    }
  } else if (state.pos.wright) {
    const panel = $("wrightTrack");
    if (panel.hidden !== state.pos.absent) panel.hidden = state.pos.absent;
    if (!state.pos.absent && trackVisible) updateWrightTrack(vehicle.wright);
  } else if (state.pos.artemis && !state.pos.absent && trackVisible) {
    profile?.phase("Mission track");
    if ($("artemisTrack").hidden) map(date, state);
    else drawArtemisTrack(vehicle);
  } else if (state.pos.mission === apollo11 && !state.pos.absent && trackVisible) {
    profile?.phase("Mission track");
    drawApolloGlobe(state.pos.flight, now);
  } else if (!state.pos.lunarMission && !((state.pos.sputnik || state.pos.vostok || state.pos.soyuz) && state.pos.absent) && trackVisible) {
    profile?.phase("Ground track");
    map(date, state);

  }
  profile?.end(date, view, rate, vehicle);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// The queued frame draws the station or its fallback before the UI is revealed.
stationReady.then(() => requestAnimationFrame(() => $("loading").remove()));
