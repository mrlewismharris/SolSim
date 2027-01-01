import { Camera, ChevronDown, Layers, Monitor, Trash2, createElement } from "lucide";
import { validShot } from "../camera/cinematic.mjs";
import { validTimeAction } from "../camera/cinematic-time.mjs";
import { validInstruments } from "../camera/cinematic-instruments.mjs";
import "../styles/cinematic-presets.css";

const $ = id => document.getElementById(id);
const storageKey = "solsim-cinematic-presets-v1";

// Keep the native disclosure (including its keyboard behavior), but put
// the list above the independently scrollable inspector and timeline.
export function presetMenu(details, icon, title) {
  const dialog = $("cinematicMode"), summary = details.querySelector("summary");
  const panel = document.createElement("div"), label = document.createElement("span");
  panel.className = "presetMenu";
  panel.append(...Array.from(details.children).slice(1));
  details.append(panel);
  details.classList.add("presetPicker");
  summary.replaceChildren(createElement(icon), label, createElement(ChevronDown));
  label.textContent = summary.ariaLabel = title;
  if (panel.showPopover) panel.popover = "manual";
  function position() {
    if (!details.open || !panel.showPopover) return;
    const { bottom, right } = summary.getBoundingClientRect();
    panel.style.top = bottom + 7 + "px";
    panel.style.right = Math.min(innerWidth - panel.offsetWidth - 8, Math.max(8, innerWidth - right)) + "px";
    panel.style.maxHeight = Math.max(0, innerHeight - bottom - 16) + "px";
  }
  details.addEventListener("toggle", () => {
    if (!panel.showPopover) return;
    if (details.open) {
      panel.showPopover();
      position();
    } else if (panel.matches(":popover-open")) panel.hidePopover();
  });
  window.addEventListener("resize", position);
  function dismiss(event) {
    if (details.open && !details.contains(event.target)) details.open = false;
  }
  dialog.addEventListener("pointerdown", dismiss);
  dialog.addEventListener("focusin", dismiss);
  dialog.addEventListener("close", dismiss);
  dialog.addEventListener("cancel", event => {
    if (event.target !== dialog || !details.open) return;
    event.preventDefault();
    details.open = false;
    summary.focus({ preventScroll: true });
  }, true);
  return { label, panel, summary };
}

function read() {
  const entries = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
  if (!Array.isArray(entries)) throw new Error("Invalid preset library");
  return entries;
}

function valid(entry) {
  return typeof entry?.name === "string" && typeof entry.scene === "string"
    && (entry.kind === "camera" ? validShot(entry.shot)
      : entry.kind === "scene" && Array.isArray(entry.shots) && entry.shots.length > 0
        && validShot(entry.shots.at(-1)) && entry.shots.every(item => validShot(item) || validTimeAction(item))
        && Number.isFinite(entry.startTime) && Number.isFinite(+new Date(entry.startTime))
        && Number.isFinite(entry.rate) && entry.rate !== 0
        && validInstruments(entry.instruments)
        && [entry.exposure, entry.bloom, entry.dof].every(Number.isFinite));
}

export function setupPresets(getScene, load, report) {
  const name = $("presetName"), list = $("presetList"), info = $("presetInfo");
  const loadButton = $("loadPreset"), remove = $("deletePreset");
  const library = $("cinematicPresets");
  const { panel, summary } = presetMenu(library, Layers, "Cameras & scenes");
  const heading = document.createElement("div"), tabs = document.createElement("div");
  heading.className = "presetHeading";
  heading.innerHTML = "<strong>Cameras &amp; scenes</strong><small>This browser</small>";
  heading.lastChild.prepend(createElement(Monitor));
  panel.prepend(heading);
  tabs.className = "presetTabs";
  tabs.innerHTML = `<button type="button" id="presetCameras" title="Browse saved camera shots">Cameras</button>
    <button type="button" id="presetScenes" title="Browse saved scenes">Scenes</button>`;
  list.parentElement.before(tabs);
  list.parentElement.classList.add("presetEntries");
  list.parentElement.replaceChildren(list);
  list.setAttribute("aria-label", "Saved in this browser");
  list.size = 3;
  for (const [button, icon, text] of [
    [$("saveCamera"), Camera, "Current shot and keyframes"],
    [$("saveScene"), Layers, "Timeline, clock, instruments and lens"],
  ]) {
    const description = document.createElement("small");
    description.textContent = text;
    button.prepend(createElement(icon));
    button.append(description);
  }
  remove.prepend(createElement(Trash2));
  loadButton.before(remove);
  let scene, items, kind = "camera";

  function browse(tab, selected) {
    kind = tab;
    $("presetCameras").ariaPressed = String(kind === "camera");
    $("presetScenes").ariaPressed = String(kind === "scene");
    list.replaceChildren();
    for (const [i, entry] of items.entries()) {
      if (entry.kind !== kind) continue;
      const title = (kind === "camera" ? "Camera" : "Scene") + " · " + entry.name;
      const option = new Option(title + (entry.scene === scene ? "" : " (" + entry.label + ")"), i);
      const seconds = kind === "camera" ? entry.shot.duration
        : entry.shots.reduce((sum, shot) => sum + (shot.type === "time" ? 0 : shot.duration), 0);
      option.dataset.caption = entry.label + " · " + +seconds.toFixed(3) + " s";
      if (typeof entry.thumbnail === "string" && /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(entry.thumbnail))
        option.style.backgroundImage = 'url("' + entry.thumbnail + '")';
      list.add(option);
      if (entry.scene === scene && (!selected || entry.name === selected.name) && list.selectedIndex < 0)
        option.selected = true;
    }
    list.disabled = !list.length;
    if (!list.length) list.add(new Option(kind === "camera" ? "No saved cameras" : "No saved scenes", ""));
    if (list.selectedIndex < 0) list.selectedIndex = 0;
    loadButton.textContent = kind === "camera" ? "Load camera" : "Load scene";
    describe();
  }
  $("presetCameras").onclick = () => browse("camera");
  $("presetScenes").onclick = () => browse("scene");

  function describe() {
    const entry = items[list.value];
    loadButton.disabled = !entry || scene !== entry.scene;
    remove.disabled = !entry;
    info.textContent = !entry ? "Save a camera or scene here. Output presets stay separate."
      : entry.scene !== scene ? "Open " + entry.label + " to use this preset."
      : entry.kind === "camera" ? "Load adds this camera to the end of the timeline."
      : "Load restores the timeline, start time, speed, instrument layout and lens settings.";
  }

  function refresh(selected) {
    try {
      items = read().filter(valid);
    } catch {
      items = [];
      report("Couldn’t read camera presets in this browser.", true);
    }
    browse(selected?.kind ?? items.find(item => item.scene === scene)?.kind ?? items[0]?.kind ?? kind, selected);
  }

  function write(entry, deleting = false) {
    try {
      const library = read();
      const i = library.findIndex(e => e?.scene === entry.scene && e.kind === entry.kind && e.name === entry.name);
      if (deleting) {
        if (i < 0 || !confirm("Delete “" + entry.name + "” from this browser?")) return;
        library.splice(i, 1);
      } else if (i < 0) library.unshift(entry);
      else {
        if (!confirm("Replace the saved " + entry.kind + " “" + entry.name + "”?")) return;
        library[i] = entry;
      }
      try {
        localStorage.setItem(storageKey, JSON.stringify(library));
      } catch (error) {
        // The optional preview can take more space than the shot itself.
        if (deleting || !entry.thumbnail || error.name !== "QuotaExceededError") throw error;
        delete entry.thumbnail;
        localStorage.setItem(storageKey, JSON.stringify(library));
      }
      refresh(entry);
      info.textContent = deleting ? "Preset deleted." : "Saved “" + entry.name + "” in this browser.";
    } catch {
      info.textContent = "Couldn’t update presets. Check the browser’s storage settings and available space.";
    }
  }
  function save(kind) {
    if (!name.value.trim()) {
      info.textContent = "Enter a name for the preset.";
      return name.focus();
    }
    const data = getScene(kind);
    if (!data) {
      info.textContent = $("cinematicStatus").textContent || "Check the camera settings before saving.";
      return;
    }
    const entry = { ...structuredClone(data), scene, kind, name: name.value.trim() };
    // Copy after the next scene draw, before WebGL clears its drawing buffer.
    requestAnimationFrame(() => {
      const preview = document.createElement("canvas");
      preview.width = 128;
      preview.height = 72;
      const source = $("space");
      const scale = Math.max(128 / source.width, 72 / source.height);
      const w = source.width * scale, h = source.height * scale;
      try {
        preview.getContext("2d").drawImage(source, (128 - w) / 2, (72 - h) / 2, w, h);
        entry.thumbnail = preview.toDataURL("image/jpeg", .72);
      } catch { /* A blocked canvas read should never prevent saving. */ }
      write(entry);
    });
  }
  $("saveCamera").onclick = () => save("camera");
  $("saveScene").onclick = () => save("scene");
  list.onchange = describe;
  remove.onclick = () => write(items[list.value], true);
  loadButton.onclick = () => {
    const entry = items[list.value];
    if (entry?.scene === scene && load(structuredClone(entry))) {
      name.value = entry.name;
      info.textContent = "Loaded “" + entry.name + "”.";
      library.open = false;
      summary.focus({ preventScroll: true });
    }
  };
  return id => {
    scene = id;
    name.value = "";
    refresh();
  };
}
