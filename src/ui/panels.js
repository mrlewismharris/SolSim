import { setResolution, previewResolution } from "../rendering/resolution.js";
import { record as recordAction } from "./history.js";
import { setupWindows } from "./windows.js";
const $ = (id) => document.getElementById(id);
const menu = $("viewMenu");
const ui = $("ui");
const options = [
  ["Sky controls", "#skyBtn", true],
  ["Place labels", "#labels", false],
  ["Telemetry", "#telemetry", true],
  ["Gimbal", "#navball", true],
  ["Ground track", "#map", true],
  ["Satellite orbit lines", "#orbitTrajectory", true],
  ["Estimated TDRS link", "#relay", true],
  ["Zoom", "#zoom", true],
  ["Camera views", "nav", true],
  ["Camera hint", ".hint", true],
  ["Clock & time controls", ".time", true],
  ["Ground controls", "#observer", true],
  ["ISS marker", "#target", true],
  ["Info & fullscreen", "#info,#full", true],
  ["Hotkey ribbon", "#windowRibbon", true],
  ["Network activity", "#traffic", false],
  ["FPS counter", "#fps", false],
  ["Frame profiler", "#profiler", false],
];
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem("orbit-panels") || "{}") || {};
} catch {}
let previous = { ...saved };
function panelSnapshot() {
  const state = previous;
  return () => {
    saved = { ...state };
    persist();
    resets.forEach((reset) => reset());
  };
}
function persist() {
  recordAction(panelSnapshot);
  previous = { ...saved };
  try {
    localStorage.setItem("orbit-panels", JSON.stringify(saved));
  } catch {}
}
const density = $("uiDensity");
function previewDensity() {
  document.documentElement.dataset.density = density.value;
}
function loadDensity() {
  density.value = saved.density ?? "compact";
  if (density.selectedIndex < 0) density.value = "compact";
  previewDensity();
}
loadDensity();
density.oninput = previewDensity;
density.onchange = () => {
  previewDensity();
  saved.density = density.value;
  persist();
  // A roomier preset can move the selector below the fold on a short screen.
  if (!menu.hidden) density.scrollIntoView({ block: "nearest" });
};
const slider = $("uiScale");
function previewSize() {
  document.documentElement.style.setProperty(
    "--scale",
    slider.valueAsNumber / 100,
  );
  $("scaleValue").value = slider.value + "%";
  slider.setAttribute("aria-valuetext", slider.value + "%");
}
// Keep the slider stationary under the pointer until the drag ends.
function commitSize() {
  document.documentElement.style.setProperty("--menu-scale", slider.valueAsNumber / 100);
}
function loadSize() {
  slider.value = Number.isFinite(saved.scale)
    ? saved.scale
    : slider.defaultValue;
  previewSize();
  commitSize();
}
loadSize();
slider.oninput = previewSize;
slider.onchange = () => {
  commitSize();
  saved.scale = slider.valueAsNumber;
  persist();
};
const lowQuality = $("lowQuality");
// Browsers may omit either hint. An explicit choice always wins.
const automaticLow = navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4;
const levels = [
  ...document.querySelectorAll('#cloudLevels input[type="checkbox"]'),
].map((toggle) => {
  const row = toggle.closest("label").nextElementSibling;
  const slider = row.querySelector("input");
  const output = row.querySelector("output");
  function preview() {
    slider.disabled = !toggle.checked;
    output.value = slider.value + "%";
    slider.setAttribute("aria-valuetext", output.value);
  }
  slider.oninput = preview;
  toggle.onchange = slider.onchange = () => {
    preview();
    saved[toggle.id] = toggle.checked;
    saved[slider.id] = slider.valueAsNumber;
    persist();
  };
  return () => {
    toggle.checked = !lowQuality.checked && saved[toggle.id] !== false;
    slider.value = saved[slider.id] ?? 100;
    preview();
  };
});
const atmosphere = ["windDrift", "cloudShadows", "aurora", "rayleigh", "lightning"].map($);
$("lightning").defaultChecked = !matchMedia("(prefers-reduced-motion: reduce)").matches;
function loadAtmosphereSettings() {
  for (const reset of levels) reset();
  for (const toggle of atmosphere)
    toggle.checked = !lowQuality.checked && (saved[toggle.id] ?? toggle.defaultChecked);
}
for (const toggle of atmosphere) {
  toggle.onchange = () => {
    saved[toggle.id] = toggle.checked;
    persist();
  };
}
function loadFollow() {
  $("followISS").checked = saved.followISS === true;
}
loadFollow();
$("followISS").onchange = () => {
  saved.followISS = $("followISS").checked;
  persist();
};
const animate = $("animateView"),
  duration = $("viewDuration");
function showDuration() {
  const ms = duration.valueAsNumber;
  const label = ms < 1000 ? ms + " ms" : ms / 1000 + " s";
  $("durationLabel").value = label;
  duration.setAttribute("aria-valuetext", label);
  duration.disabled = !animate.checked;
}
function loadFlights() {
  animate.checked = saved.animateView !== false;
  duration.value = saved.viewDuration ?? duration.defaultValue;
  showDuration();
}
loadFlights();
duration.oninput = showDuration;
animate.onchange = duration.onchange = () => {
  saved.animateView = animate.checked;
  saved.viewDuration = duration.valueAsNumber;
  showDuration();
  persist();
};
const smoothCamera = $("smoothCamera");
function loadSmoothing() {
  smoothCamera.checked = saved.smoothCamera === true;
  $("cameraSmoothness").disabled = !smoothCamera.checked;
}
loadSmoothing();
let cameraStatusTimer;
smoothCamera.onchange = () => {
  saved.smoothCamera = smoothCamera.checked;
  loadSmoothing();
  persist();
  const status = $("cameraStatus");
  clearTimeout(cameraStatusTimer);
  status.hidden = !menu.hidden;
  if (menu.hidden) {
    status.textContent = smoothCamera.checked ? "Smooth camera on" : "Smooth camera off";
    cameraStatusTimer = setTimeout(() => { status.hidden = true; }, 1400);
  }
};
const fxaa = $("fxaa");
function loadFXAA() {
  fxaa.checked = !lowQuality.checked && (saved.fxaa ?? fxaa.defaultChecked);
}
fxaa.onchange = () => {
  saved.fxaa = fxaa.checked;
  persist();
};
const resetWindows = setupWindows();
const resets = [loadDensity, loadSize, loadFollow, loadFlights, loadSmoothing];
const resolution = $("resolution");
const stretch = $("stretchFilter");
function loadDisplay() {
  stretch.value = lowQuality.checked ? "low" : saved.stretchFilter ?? "high";
  if (stretch.selectedIndex < 0) stretch.selectedIndex = 0;
  setResolution(lowQuality.checked ? 75 : saved.resolutionPercent ?? 100);
  menu.dispatchEvent(new Event("displaychange"));
}

resolution.oninput = previewResolution;
resolution.onchange = () => {
  saved.resolutionPercent = resolution.valueAsNumber;
  persist();
  loadDisplay();
};
stretch.onchange = () => {
  saved.stretchFilter = stretch.value;
  persist();
  loadDisplay();
};
let loadBloom;
for (const id of ["scrollSpeed", "planetScrollSpeed", "bloomAmount", "cameraSmoothness"]) {
  const control = $(id);
  const output = menu.querySelector(`output[for="${id}"]`);
  const preview = () => {
    output.value = control.value + "%";
    control.setAttribute("aria-valuetext", output.value);
  };
  const load = () => {
    control.value = id === "bloomAmount" && lowQuality.checked ? 0 : saved[id] ?? control.defaultValue;
    preview();
  };
  if (id === "bloomAmount") loadBloom = load;
  else {
    load();
    resets.push(load);
  }
  control.oninput = preview;
  control.onchange = () => {
    saved[id] = control.valueAsNumber;
    persist();
  };
}
let planetLabels = false;
export function setPlanetLabels(enabled) {
  planetLabels = enabled;
  if (!("#labels" in saved)) {
    $("labels").hidden = !enabled;
    $("placeLabels").checked = enabled;
  }
}
const panelDefaults = new Map();
for (const [name, selector, initial] of options) {
  const label = document.createElement("label");
  const input = document.createElement("input");
  input.type = "checkbox";
  input.dataset.panel = selector;
  if (selector === "#labels") input.id = "placeLabels";
  if (selector === "#orbitTrajectory") {
    input.id = "satelliteOrbitLines";
    label.title = "Show the orbit of the satellite in focus around its parent body";
  }
  if (selector === "#fps") {
    input.id = "fpsToggle";
    input.setAttribute("aria-keyshortcuts", "F");
    label.title = "Toggle FPS counter (F)";
  }
  label.append(name, input);
  const performance = ["#traffic", "#fps", "#profiler"].includes(selector);
  $(performance ? "performanceOptions" : "panelOptions").append(label);
  const elements = document.querySelectorAll(selector);
  const apply = (value) => {
    if (selector === "#labels" && !(selector in saved)) value = planetLabels;
    const autoMap = selector === "#map" && !(selector in saved);
    if (autoMap && document.body.dataset.missionDock) {
      // The default track must fit between telemetry, engines and cameras.
      // The ribbon can still open a movable map on a crowded screen.
      const bottom = document.body.dataset.missionDock === "bottom";
      const minHeight = bottom ? (ui.clientWidth < 1100 ? 1120 : 820)
        : ui.clientWidth < 640 ? 825 : 625;
      if (ui.clientHeight < minHeight) value = false;
    }
    input.checked = autoMap
      ? value && (document.body.classList.contains("apollo") || (ui.clientWidth > 980 && ui.clientHeight > 680))
      : value;
    for (const el of elements) {
      if (["#labels", "#traffic", "#fps", "#profiler"].includes(selector))
        el.hidden = !value;
      else el.classList.toggle("suppressed", !value);
    }
    if (selector === ".time" && !value) $("timePanel").hidden = true;
    if (selector === "#skyBtn" && !value && !$("skyPanel").hidden)
      $("closeSky").click();
    if (selector === "#map") {
      $("map").classList.toggle("explicit", value && selector in saved);
    }
  };
  if (selector === "#map") {
    const update = () => apply(saved[selector] ?? initial);
    new ResizeObserver(update).observe(ui);
    new MutationObserver(update).observe(document.body, { attributeFilter: ["class", "data-mission-dock"] });
  }
  input.onchange = () => {
    saved[selector] = input.checked;
    apply(input.checked);
    persist();
  };
  const loadPanel = () => {
    apply(saved[selector] ?? initial);
  };
  loadPanel();
  resets.push(loadPanel);
  // Removing the override restores adaptive defaults for labels and the map.
  panelDefaults.set(input, () => {
    delete saved[selector];
    loadPanel();
    persist();
  });
}
function resetQuality() {
  delete saved.lowQuality;
  persist();
  loadQuality();
}
panelDefaults.set(lowQuality, resetQuality);
function resetSetting(control) {
  if (control.type === "checkbox") control.checked = control.defaultChecked;
  else if (control.tagName === "SELECT")
    control.selectedIndex = Math.max(0, Array.from(control.options).findIndex(option => option.defaultSelected));
  else control.value = control.defaultValue;
  control.dispatchEvent(new Event("input", { bubbles: true }));
  control.dispatchEvent(new Event("change", { bubbles: true }));
}

const resetButtons = new Map();
for (const control of menu.querySelectorAll("input, select")) {
  const label = control.labels[0];
  const name = control.getAttribute("aria-label") ?? label.firstChild.textContent.trim();
  const clearKey = control.id === "maptilerKey";
  const button = clearKey ? $("clearMapKey") : document.createElement("button");
  button.type = "button";
  button.className = "resetSetting";
  button.title = clearKey ? "Remove MapTiler API key" : "Reset " + name + " to default";
  button.innerHTML = '<i data-lucide="rotate-cw" aria-hidden="true"></i>';
  // Preserve a name even when the tooltip temporarily owns the title.
  const caption = document.createElement("span");
  caption.className = "visuallyHidden";
  caption.textContent = button.title;
  button.append(caption);
  if (!clearKey) button.onclick = panelDefaults.get(control) ?? (() => resetSetting(control));

  const content = label ?? control.closest(".cloudOpacity") ?? control;
  const row = document.createElement("div");
  row.className = "settingRow";
  content.replaceWith(row);
  row.append(content, button);
  resetButtons.set(control, button);
}
// Apply overrides to the effective controls only. Keep the user's individual
// settings intact for switching back, history restoration and future sessions.
const qualityControls = [
  resolution, stretch, fxaa, $("bloomAmount"), ...atmosphere,
  ...menu.querySelectorAll("#cloudLevels input"),
];
// The editor and export use full quality. Playback temporarily overrides
// that choice without writing preferences or adding a history entry.
export function cinematicQuality(low = false) {
  const previous = lowQuality.checked;
  if (previous === low) return;
  loadQuality(low);
  return () => loadQuality(previous);
}
function loadQuality(low = saved.lowQuality ?? automaticLow) {
  lowQuality.checked = low;
  $("qualityHint").textContent = (automaticLow && saved.lowQuality == null ? "Enabled automatically. " : "") +
    "75% 3D resolution with clouds and extra effects off.";
  for (const control of qualityControls) {
    control.disabled = low;
    resetButtons.get(control).disabled = low;
  }
  for (const button of $("resolutionPresets").children) button.disabled = low;
  loadAtmosphereSettings();
  loadFXAA();
  loadBloom();
  loadDisplay();
}
lowQuality.onchange = () => {
  saved.lowQuality = lowQuality.checked;
  persist();
  loadQuality();
};
loadQuality();
resets.push(loadQuality);
$("restore").onclick = () => {
  saved = {};
  resetWindows();
  persist();
  resets.forEach((reset) => reset());
};
function openMenu(open) {
  if (open === !menu.hidden) return;
  if (!open && menu.contains(document.activeElement)) $("viewBtn").focus();
  menu.inert = !open;
  menu.hidden = !open;
  $("viewBtn").setAttribute("aria-expanded", String(open));
  if (open) $("timePanel").hidden = true;
}
$("closeView").onclick = () => openMenu(false);
$("viewBtn").onclick = () => openMenu(menu.hidden);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !menu.hidden) {
    e.preventDefault();
    openMenu(false);
  }
});
// Let a control receive its click before the layout moves back.
document.addEventListener("click", (e) => {
  if (!e.target.closest("#viewBtn,#viewMenu")) openMenu(false);
});

// Record completed browser resource loads, including startup entries. The
// simulation clock can run backwards, so traces use performance time.
const lanes = [
  ["Orbit data", "#5de6ff"],
  ["Imagery", "#53e9ae"],
  ["Other", "#cea5ff"],
].map(([name, color]) => {
  const row = document.createElement("div");
  row.className = "trace";
  row.style.setProperty("--trace", color);
  row.innerHTML =
    '<div><b></b><output>0</output><small>Waiting</small></div><canvas width="440" height="60"></canvas>';
  row.querySelector("b").textContent = name;
  $("traces").append(row);
  return {
    row,
    color,
    events: [],
    ctx: row.querySelector("canvas").getContext("2d"),
  };
});
const sources = [
  ["BlueMarble", "Blue Marble"],
  ["VIIRS", "Night lights"],
  ["Landsat", "Landsat"],
  ["MODIS", "Water mask"],
];
function record(entry) {
  const url = new URL(entry.name);
  if (!/^https?:$/.test(url.protocol)) return;
  const path = url.pathname;
  const nasa = url.hostname === "gibs.earthdata.nasa.gov";
  const orbital = path === "/api/tle" || path === "/api/satellites" || path === "/api/starlink-v3";
  const usgs = url.hostname === "basemap.nationalmap.gov";
  const image = nasa || usgs || /\.(avif|jpg|jpeg|png|webp)$/i.test(path);
  const lane = lanes[orbital ? 0 : image ? 1 : 2];
  let source = path.split("/").pop() || "SolSim";
  if (usgs) source = "USGS · Aerial";
  else if (url.hostname === "cyberjapandata.gsi.go.jp") source = "GSI · Aerial";
  else if (url.hostname === "api.maptiler.com") source = "MapTiler · Satellite";
  else if (orbital) source = "Orbital data via Go";
  else if (url.hostname === "noaa-gfs-bdp-pds.s3.amazonaws.com")
    source = "NOAA · Wind";
  else if (url.hostname === "clouds.matteason.co.uk")
    source = "Matt Eason · Clouds";
  else if (nasa)
    source =
      "NASA · " +
      (sources.find(([match]) => path.includes(match))?.[1] || "GIBS");
  else if (url.origin === location.origin)
    source = "Local · " + source.replace("8k_earth_", "");
  if (entry.responseStatus >= 400) source += " (" + entry.responseStatus + ")";
  lane.events.push(entry.responseEnd);
  lane.row.querySelector("small").textContent = source;
  lane.row.title = "Latest request · " + url.host + path;
}
const observer = new PerformanceObserver((list) =>
  list.getEntries().forEach(record),
);
observer.observe({ type: "resource", buffered: true });
const pulse = [0, 0, 1, 3, 0, -4, 19, -11, 3, 0, 1, 5, 2, 0];
setInterval(() => {
  const now = performance.now();
  for (const lane of lanes) {
    lane.events = lane.events.filter((t) => t > now - 30000);
    if ($("traffic").hidden) continue;
    const { ctx, color, events } = lane;
    lane.row.querySelector("output").textContent = events.length;
    ctx.clearRect(0, 0, 440, 60);
    const heights = new Float32Array(440);
    for (const t of events) {
      const start = Math.floor(439 - ((now - t) * 439) / 30000);
      for (let j = 0; j < pulse.length; j++) {
        const x = start - pulse.length + j;
        if (x >= 0 && Math.abs(pulse[j]) > Math.abs(heights[x]))
          heights[x] = pulse[j];
      }
    }
    ctx.beginPath();
    for (let x = 0; x < 440; x++) ctx.lineTo(x, 33 - heights[x] * 1.45);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(435, 33, 4, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }
}, 66);
