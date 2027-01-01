import { Move, createElement } from "lucide";
import { defaultInstruments, hasInstruments, instrumentRect, instrumentSizes } from "../camera/cinematic-instruments.mjs";
import { drawPanel } from "../rendering/cinematic-panels.js";
import "../styles/cinematic-instruments.css";

const $ = id => document.getElementById(id);
const layer = $("cinematicInstrumentsLayer");
const names = {
  telemetry: "Telemetry", map: "Ground track map", gimbal: "Gimbal", clock: "UTC clock", mission: "Mission time",
};
const hints = {
  telemetry: "Show live flight data",
  map: "Show the ground track on a map",
  gimbal: "Show the flight gimbal",
  clock: "Show the simulation date and time in UTC",
  mission: "Show elapsed mission time and the current stage",
};
const panels = [];
let width, height, drag;

// Match object-fit: contain on the video and its caption canvas. The
// visible rectangle also changes when resizing a paused preview.
function fitVideo() {
  if (layer.hidden) return;
  const box = $("space").getBoundingClientRect();
  const scale = Math.min(box.width / width, box.height / height);
  const w = width * scale, h = height * scale;
  layer.style.left = box.left + (box.width - w) / 2 + "px";
  layer.style.top = box.top + (box.height - h) / 2 + "px";
  layer.style.width = w + "px";
  layer.style.height = h + "px";
}

function position(panel, item) {
  const last = panel.last;
  if (last && last.x === item.x && last.y === item.y && last.scale === item.scale
      && last.width === width && last.height === height) return;
  panel.last = { ...item, width, height };
  const rect = instrumentRect(panel.id, item, width, height);
  const { box, canvas } = panel;
  if (canvas.width !== rect.width) canvas.width = rect.width;
  if (canvas.height !== rect.height) canvas.height = rect.height;
  box.style.left = rect.x / width * 100 + "%";
  box.style.top = rect.y / height * 100 + "%";
  box.style.width = rect.width / width * 100 + "%";
  box.style.height = rect.height / height * 100 + "%";
}

// Release the backing stores for large output sizes. Keep the same canvas
// elements and event handlers across preview, placement and export.
function hidePanel(panel) {
  if (panel.box.hidden) return;
  panel.box.hidden = panel.move.disabled = true;
  panel.canvas.width = 0;
  panel.last = null;
}

export function displayInstruments(frame, settings, editing = false) {
  const { instruments, width: w, height: h } = settings;
  if (!frame || settings.hideInstruments || !hasInstruments(instruments)
      || !(w > 0 && h > 0 && w <= 8192 && h <= 8192)) return clearInstruments();
  if (layer.hidden || width !== w || height !== h) {
    width = w;
    height = h;
    layer.hidden = false;
    fitVideo();
  }
  const readOnly = !editing;
  if (layer.inert !== readOnly) layer.inert = readOnly;
  for (const panel of panels) {
    const { id, box, canvas, context, move } = panel;
    const item = instruments[id];
    if (!item.enabled) {
      hidePanel(panel);
      continue;
    }
    if (box.hidden) box.hidden = false;
    if (move.disabled !== readOnly) move.disabled = readOnly;
    position(panel, item);
    context.clearRect(0, 0, canvas.width, canvas.height);
    drawPanel(context, id, { x: 0, y: 0, width: canvas.width, height: canvas.height }, frame);
  }
}

export function clearInstruments() {
  if (layer.hidden) return;
  layer.hidden = true;
  for (const panel of panels) hidePanel(panel);
  drag = null;
}

const clamp = fraction => Math.max(0, Math.min(1, fraction));
function movable(panel, getItem) {
  const { box, canvas } = panel;
  box.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0 || layer.inert) return;
    event.preventDefault();
    canvas.focus({ preventScroll: true });
    const r = canvas.getBoundingClientRect();
    drag = { id: event.pointerId, dx: event.clientX - r.left, dy: event.clientY - r.top };
    box.setPointerCapture(event.pointerId);
  };
  box.onpointermove = event => {
    if (drag?.id !== event.pointerId || layer.inert) return;
    const item = getItem();
    const video = layer.getBoundingClientRect(), r = canvas.getBoundingClientRect();
    if (r.width < video.width) item.x = clamp((event.clientX - video.left - drag.dx) / (video.width - r.width));
    if (r.height < video.height) item.y = clamp((event.clientY - video.top - drag.dy) / (video.height - r.height));
    position(panel, item);
  };
  box.onlostpointercapture = box.onpointercancel = box.onpointerup = event => {
    if (drag?.id === event.pointerId) drag = null;
  };
  canvas.onkeydown = event => {
    if (layer.inert || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    const item = getItem();
    const step = event.shiftKey ? 10 : 1;
    const x = (event.key === "ArrowRight") - (event.key === "ArrowLeft");
    const y = (event.key === "ArrowDown") - (event.key === "ArrowUp");
    if (width > canvas.width) item.x = clamp(item.x + step * x / (width - canvas.width));
    if (height > canvas.height) item.y = clamp(item.y + step * y / (height - canvas.height));
    position(panel, item);
  };
}

function createPanel(id, getItem) {
  const name = names[id], row = document.createElement("div");
  row.className = "instrumentChoice";
  row.innerHTML = `
    <label><input type="checkbox" data-instrument="${id}">${name}</label>
    <input type="range" data-scale="${id}" min="50" max="200" step="1"
      aria-label="${name} size" title="Scale this panel between 50% and 200% of its normal size">
    <output></output>
    <button type="button" title="Select ${name} in the video to move it with the arrow keys" aria-label="Move ${name}"></button>`;
  const [check, scale] = row.querySelectorAll("input");
  const output = row.querySelector("output"), move = row.querySelector("button");
  move.append(createElement(Move));
  const box = document.createElement("div"), canvas = document.createElement("canvas");
  canvas.dataset.instrument = id;
  canvas.tabIndex = 0;
  canvas.ariaLabel = name;
  canvas.ariaRoleDescription = "movable instrument panel";
  canvas.title = "Drag " + name + " or use the arrow keys. Hold Shift to move 10 pixels at a time.";
  box.hidden = true;
  box.append(canvas);
  layer.append(box);
  const panel = { id, row, check, move, box, canvas, context: canvas.getContext("2d") };
  movable(panel, getItem);
  move.onclick = () => canvas.focus({ preventScroll: true });
  panel.update = () => {
    const item = getItem();
    check.checked = item.enabled;
    move.disabled = box.hidden || !item.enabled;
    scale.disabled = !item.enabled;
    scale.value = Math.round(item.scale * 100);
    output.value = scale.ariaValueText = scale.value + "%";
  };
  check.oninput = () => {
    getItem().enabled = check.checked;
    panel.update();
  };
  scale.oninput = () => {
    getItem().scale = scale.valueAsNumber / 100;
    output.value = scale.ariaValueText = scale.value + "%";
  };
  return panel;
}

export function setupInstruments() {
  const chooser = $("cinematicInstruments");
  let layout;
  const explanation = document.createElement("p");
  chooser.append(explanation);
  for (const id of Object.keys(instrumentSizes)) {
    const panel = createPanel(id, () => layout[id]);
    panels.push(panel);
    chooser.append(panel.row);
  }
  const reset = document.createElement("button");
  reset.id = "resetInstruments";
  reset.type = "button";
  reset.textContent = "Reset positions";
  reset.title = "Return all panels to their starting positions and keep their sizes";
  reset.onclick = () => {
    const initial = defaultInstruments();
    for (const { id } of panels) {
      layout[id].x = initial[id].x;
      layout[id].y = initial[id].y;
    }
  };
  chooser.append(reset);
  new ResizeObserver(fitVideo).observe($("space"));

  function load(saved) {
    layout = saved ? structuredClone(saved) : defaultInstruments();
    for (const panel of panels) {
      if (panel.check.disabled) layout[panel.id].enabled = false;
      panel.update();
    }
  }
  return {
    open(view, clock) {
      chooser.open = false;
      const flight = !view.system && (!view.body || view.subject?.parent) && !view.navigatingEarth;
      for (const { id, check } of panels) {
        const available = id === "clock" || flight && (id !== "mission" || clock.mission);
        check.disabled = !available;
        check.title = available ? hints[id] : id === "mission" ? "Requires a mission replay"
          : "Requires a flight or satellite view";
      }
      explanation.textContent = "Panels appear throughout the video. Drag them in the frame or select Move and use the arrow keys."
        + (!flight ? " Only the UTC clock is available in this view."
          : !clock.mission ? " Mission time needs a mission replay." : "");
      load();
    },
    get layout() { return layout; },
    load,
    close: clearInstruments,
  };
}
