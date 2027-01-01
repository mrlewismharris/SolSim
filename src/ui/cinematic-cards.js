import { properties } from "./cinematic-keys.js";
import { ArrowDown, ArrowUp, Camera, ChevronDown, Clock3, Copy, Crosshair, GripVertical, Plus, Trash2, createElement } from "lucide";
import { elapsedClock, parseElapsed } from "./replay-timeline.mjs";
import { formatUtc, parseUtc } from "./cinematic-clock.js";
import { setupOverlayFields } from "./cinematic-overlay.js";
import "../styles/cinematic-insert.css";

const $ = id => document.getElementById(id);
const role = (card, name) => card.querySelector('[data-role="' + name + '"]');
export const seconds = t => +t.toFixed(3) + " s";
const types = { static: "Static", fixed: "Fixed", orbit: "Orbit" };

function tool(icon, label, command) {
  const button = document.createElement("button");
  button.type = "button";
  button.title = button.ariaLabel = label;
  button.dataset.command = command;
  button.append(createElement(icon));
  return button;
}

function insertControls() {
  const controls = document.createElement("div");
  controls.className = "segmentInsert";
  const add = tool(Plus, "Insert before this segment", "insert");
  add.ariaExpanded = "false";
  const camera = tool(Camera, "Insert a camera before this segment", "insertCamera");
  const time = tool(Clock3, "Insert a time action before this segment", "insertTime");
  camera.append("Camera");
  time.append("Time action");
  controls.append(add, camera, time);
  return controls;
}

// Keep the choices inline so the insertion point stays visible while the
// timeline scrolls. Escape closes just this choice, leaving the editor open.
export function setupInsertion(list) {
  const dialog = list.closest("dialog");
  let open;
  function toggle(button) {
    const previous = open;
    if (open) {
      open.ariaExpanded = "false";
      open.title = open.ariaLabel = "Insert before this segment";
      open = null;
    }
    if (button && button !== previous) {
      open = button;
      open.ariaExpanded = "true";
      open.title = open.ariaLabel = "Cancel insertion";
    }
  }
  function dismiss(event) {
    if (open && !open.parentElement.contains(event.target)) toggle();
  }
  dialog.addEventListener("focusin", dismiss);
  dialog.addEventListener("pointerdown", dismiss);
  dialog.addEventListener("cancel", event => {
    if (!open) return;
    event.preventDefault();
    open.focus({ preventScroll: true });
    toggle();
  });
  return toggle;
}

function timeFields(card, action, mission) {
  const type = role(card, "timeOperation"), value = role(card, "timeValue");
  type.querySelector('[value="mission"]').disabled = !mission;
  type.value = action.operation;
  const speed = action.operation === "speed", utc = action.operation === "utc";
  value.parentElement.hidden = value.disabled = !speed && !utc && action.operation !== "mission";
  value.setCustomValidity("");
  const hint = card.querySelector(".timeHint");
  if (value.disabled) {
    hint.textContent = action.operation === "pause"
      ? "Freeze the scene from the next shot. Camera movements continue."
      : "Resume the previous simulation speed from the next shot.";
    return;
  }
  value.value = "";
  value.type = speed ? "number" : "text";
  value.step = "any";
  value.parentElement.firstElementChild.textContent = speed ? "Speed (×)" : utc ? "UTC date and time" : "Mission time";
  value.value = speed ? action.value : utc ? formatUtc(action.value) : elapsedClock(action.value);
  hint.textContent = value.title = speed
    ? "Use a negative speed to rewind. This starts playback at the next cut."
    : utc ? "Enter a UTC date and time or just HH:MM:SS for the current UTC day."
    : "Enter T+00:20:00, T−00:00:10 or signed seconds relative to mission start.";
}

export function editTime(card, action, input, state, mission, bounds) {
  if (input.dataset.role === "timeOperation") {
    action.operation = input.value;
    const time = Math.max(bounds.start, Math.min(bounds.end, Math.round(state.startTime)));
    if (input.value === "utc") action.value = time;
    else if (input.value === "mission") action.value = (time - mission.start) / 1000;
    else if (input.value === "speed") action.value = state.rate || 1;
    else delete action.value;
    timeFields(card, action, mission);
    return;
  }
  const speed = action.operation === "speed";
  const value = speed ? input.valueAsNumber : action.operation === "utc"
    ? parseUtc(input.value, state.startTime) : parseElapsed(input.value);
  const utc = action.operation === "mission" ? mission.start + value * 1000 : value;
  const invalid = !Number.isFinite(value) || (speed ? !value : utc < bounds.start || utc > bounds.end);
  const message = speed ? "Enter a nonzero speed, or use Pause simulation."
    : "Choose a valid time within this scene’s time range.";
  input.setCustomValidity(invalid ? message : "");
  if (!invalid) action.value = value;
}

// A fractional min can start an empty spinner at 0.001, then 1.001, etc.
// Keep the steps anchored at zero and validate typed fractions separately.
export function validateCameraMinimum(input) {
  const { minimum } = input.dataset;
  if (!minimum) return;
  input.setCustomValidity(input.valueAsNumber < Number(minimum) ? "Enter at least " + minimum + "." : "");
}

export function updateCameraFields(card, shot) {
  for (const row of card.querySelectorAll("[data-types], [data-aims]"))
    row.hidden = !(row.dataset.types?.split(" ").includes(shot.type) || row.dataset.aims?.split(" ").includes(shot.aim));
  for (const input of card.querySelectorAll("[data-field]")) {
    input.disabled = input.parentElement.hidden;
    input.value = shot[input.dataset.field] ?? "";
    validateCameraMinimum(input);
  }
}

// Keep quick movements for unkeyed properties. A track becomes the
// single source of truth until the user removes it from the shot.
export function reflectMotion(card, shot, number) {
  if (!card) return;
  const { tracks = {}, aim } = shot;
  card.classList.toggle("hasMount", !!tracks.mount);
  card.classList.toggle("hasAim", !!tracks[aim] || !!tracks.aim && ["static", "focused"].includes(aim));
  card.classList.toggle("hasOrbit", !!tracks.orbit);
  const label = number + " · " + (shot.tracks ? "Animated" : types[shot.type]);
  const title = card.querySelector(".segmentTitle span");
  if (title.textContent !== label) title.textContent = label;
  let summary = card.querySelector(".motionSummary");
  if (shot.tracks) {
    if (!summary) {
      summary = document.createElement("div");
      summary.className = "wide motionSummary";
      card.querySelector(".segmentFields").prepend(summary);
    }
    summary.textContent = Object.keys(tracks).map(k => properties[k]).join("  ·  ");
  } else summary?.remove();
}

export function createCard(action, mission, targets, map) {
  const time = action.type === "time";
  const card = document.createElement("div");
  card.className = "segment " + (time ? "timeSegment" : "cameraSegment");
  const head = document.createElement("div");
  head.className = "segmentHead";
  const title = document.createElement("button");
  title.className = "segmentTitle";
  title.type = "button";
  title.dataset.command = "select";
  title.title = "Select this segment or drag it to a new position";
  title.append(createElement(GripVertical), createElement(time ? Clock3 : Camera),
    document.createElement("span"), document.createElement("small"));
  const stamp = document.createElement("div");
  stamp.className = "segmentStamp";
  const up = tool(ArrowUp, "Move segment earlier", "earlier");
  const down = tool(ArrowDown, "Move segment later", "later");
  const collapse = tool(ChevronDown, "Collapse settings", "expand");
  collapse.ariaExpanded = "true";
  const duplicate = tool(Copy, time ? "Duplicate this time action" : "Duplicate this camera", "duplicate");
  head.append(title, stamp, up, down, duplicate, tool(Trash2, "Remove this segment", "remove"), collapse);
  const fields = document.createElement("div");
  fields.className = "cinematicFields segmentFields";
  fields.append($(time ? "timeTemplate" : "shotTemplate").content.cloneNode(true));
  card.append(insertControls(), head, fields);
  if (time) timeFields(card, action, mission);
  else {
    for (const id of ["shotFocus", "shotTarget"])
      for (const [key, name] of targets) role(card, id).add(new Option(name, key));
    role(card, "placeCamera").prepend(createElement(Camera));
    role(card, "pickAnchor").prepend(createElement(Crosshair));
    if (map) for (const unit of fields.querySelectorAll(".distanceUnit")) unit.textContent = "units";
    updateCameraFields(card, action);
    setupOverlayFields(card, action);
    if (action.tracks) reflectMotion(card, action, 1);
  }
  return card;
}

export function updateHeader(card, action, state, number, mission) {
  const time = action.type === "time";
  const title = card.querySelector(".segmentTitle");
  title.querySelector("span").textContent = time
    ? role(card, "timeOperation").selectedOptions[0].text : number + " · " + (action.tracks ? "Animated" : types[action.type]);
  title.querySelector("small").textContent = time ? "At " + seconds(state.start) : seconds(action.duration);
  const stamp = card.querySelector(".segmentStamp");
  const date = Number.isFinite(+new Date(state.startTime)) ? formatUtc(Math.round(state.startTime)) : null;
  const instant = !date ? "Out of range" : mission ? elapsedClock((state.startTime - mission.start) / 1000)
    : date.split(" ")[1].slice(0, 8) + " UTC";
  stamp.textContent = instant + " · " + (state.rate ? state.rate + "×" : "Paused");
  stamp.title = "At " + seconds(state.start) + (date ? " · " + date + " UTC" : "");
}

export function expand(card, open) {
  const button = card.querySelector('[data-command="expand"]');
  button.ariaExpanded = String(open);
  button.title = button.ariaLabel = open ? "Collapse settings" : "Expand settings";
  card.querySelector(".segmentFields").hidden = !open;
}

// The drag handle leaves the fields and the sides of a card available for
// scrolling on touchscreens. Reordering by button uses the same checks.
export function enableDrag(list, reorder) {
  const scroll = $("cinematicSettings");
  // A wheel or touchpad can scroll a different segment under the pointer.
  // Measure movement in the list, including any scroll during the drag.
  const listY = event => event.clientY + scroll.scrollTop;
  const segmentAt = event => document.elementFromPoint(event.clientX, event.clientY)?.closest("#shotTimeline .segment");
  let drag;
  list.onpointerdown = event => {
    const handle = event.target.closest(".segmentTitle");
    if (!handle || event.button || !event.isPrimary) return;
    handle.setPointerCapture(event.pointerId);
    drag = { item: handle.closest(".segment"), y: listY(event), id: event.pointerId };
  };
  list.onpointermove = event => {
    if (event.pointerId !== drag?.id || Math.abs(listY(event) - drag.y) < 5 && !drag.to) return;
    const rect = scroll.getBoundingClientRect();
    const top = Math.max(rect.top, list.previousElementSibling.getBoundingClientRect().bottom);
    if (event.clientY < top + 32) scroll.scrollTop -= 16;
    if (event.clientY > rect.bottom - 32) scroll.scrollTop += 16;
    const to = segmentAt(event);
    drag.item.classList.add("dragging");
    drag.to?.classList.remove("destination");
    drag.to = to;
    to?.classList.add("destination");
  };
  list.onlostpointercapture = list.onpointercancel = list.onpointerup = event => {
    if (event.pointerId !== drag?.id) return;
    const { item, to, y } = drag;
    const drop = event.type === "pointerup" && (to || Math.abs(listY(event) - y) >= 5) && segmentAt(event);
    drag = null;
    item.classList.remove("dragging");
    to?.classList.remove("destination");
    if (drop) reorder(+item.dataset.index, +drop.dataset.index);
  };
}
