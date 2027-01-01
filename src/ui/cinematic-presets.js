import { validShot } from "../camera/cinematic.mjs";
import { validTimeAction } from "../camera/cinematic-time.mjs";
import { validInstruments } from "../camera/cinematic-instruments.mjs";

const $ = id => document.getElementById(id);
const storageKey = "solsim-cinematic-presets-v1";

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
  let scene, items;

  function describe() {
    const entry = items[list.value];
    loadButton.disabled = !entry || scene !== entry.scene;
    remove.disabled = !entry;
    info.textContent = !entry ? "Save a camera or a whole timeline in this browser."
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
    list.replaceChildren();
    for (const [i, entry] of items.entries()) {
      const label = (entry.kind === "camera" ? "Camera" : "Scene") + " · " + entry.name;
      list.add(new Option(label + (entry.scene === scene ? "" : " (" + entry.label + ")"), i));
    }
    list.disabled = !items.length;
    if (!items.length) list.add(new Option("No saved presets", ""));
    const index = items.findIndex(item => item.scene === scene &&
      (!selected || (item.kind === selected.kind && item.name === selected.name)));
    if (index >= 0) list.selectedIndex = index;
    describe();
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
      localStorage.setItem(storageKey, JSON.stringify(library));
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
    if (!data) return;
    write({ ...data, scene, kind, name: name.value.trim() });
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
    }
  };
  return id => {
    scene = id;
    name.value = "";
    refresh();
  };
}
