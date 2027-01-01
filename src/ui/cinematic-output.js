import { Check, Link2, Monitor, Pencil, Plus, Settings2, Trash2, X, createElement } from "lucide";
import { previewVideo } from "../rendering/scene.js";
import { presetMenu } from "./cinematic-presets.js";

const $ = id => document.getElementById(id);
const storageKey = "solsim-cinematic-output-v1";
const builtins = [
  { name: "Full HD", width: 1920, height: 1080, fps: 30 },
  { name: "4K UHD", width: 3840, height: 2160, fps: 60 },
  { name: "Square", width: 1080, height: 1080, fps: 30 },
];
const dimension = n => Number.isInteger(n) && n >= 16 && n <= 8192 && n % 2 === 0;
const valid = ({ width, height, fps }) =>
  dimension(width) && dimension(height) && Number.isInteger(fps) && fps >= 1 && fps <= 240;
const format = ({ width, height, fps }) => width + " × " + height + " · " + fps + " fps";

function read() {
  const items = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
  if (!Array.isArray(items)) throw new Error("Invalid output preset library");
  return items.filter(item => typeof item?.name === "string" && item.name.trim() && valid(item));
}

function current() {
  const size = $("cinematicSize").value;
  const [width, height] = size === "custom"
    ? [$("cinematicWidth").valueAsNumber, $("cinematicHeight").valueAsNumber]
    : size.split("x").map(Number);
  return { width, height, fps: $("cinematicFps").valueAsNumber };
}

// Change all three inputs before the single validation and encoder check.
// The existing controls remain the source of truth for previews and exports.
function apply({ width, height, fps }) {
  const size = $("cinematicSize"), value = width + "x" + height;
  size.value = Array.from(size.options).some(o => o.value === value) ? value : "custom";
  $("cinematicWidth").value = width;
  $("cinematicHeight").value = height;
  $("cinematicFps").value = fps;
  size.dispatchEvent(new Event("input", { bubbles: true }));
}

function outputEditor(summary) {
  const dialog = document.createElement("dialog");
  dialog.id = "outputEditor";
  dialog.setAttribute("aria-labelledby", "outputTitle");
  dialog.innerHTML = `
    <form>
      <div class="presetHeading">
        <strong id="outputTitle"></strong>
        <button title="Close without applying" aria-label="Close" type="button" id="closeOutputEditor"></button>
      </div>
      <label>Name<input type="text" id="outputName" title="Name this output preset" autocomplete="off" required maxlength="80" placeholder="Lunar ultrawide"></label>
      <div class="outputDimensions">
        <label>Width (px)<input type="number" id="outputWidth" title="Even width in pixels" min="16" max="8192" step="2" required></label>
        <button type="button" aria-label="Lock aspect ratio" aria-pressed="false" title="Lock aspect ratio" id="outputLock"></button>
        <label>Height (px)<input type="number" id="outputHeight" title="Even height in pixels" min="16" max="8192" step="2" required></label>
      </div>
      <div class="outputDimensions">
        <label>Frame rate (fps)<input type="number" id="outputFps" title="Frames per second" min="1" max="240" required list="cinematicRates"></label>
        <div class="outputFrame">
          <canvas id="outputPreview" aria-label="Proposed framing"></canvas>
          <output id="outputRatio" for="outputWidth outputHeight"></output>
        </div>
      </div>
      <p>Even dimensions from 16 to 8192 px. Whole frame rates from 1 to 240 fps.</p>
      <p id="outputNotice" role="status"></p>
      <div class="presetActions">
        <button type="button" id="cancelOutput" title="Discard output changes">Cancel</button>
        <button type="submit" id="saveOutputPreset" title="Apply these output settings"></button>
      </div>
    </form>`;
  // A separate form keeps incomplete draft numbers out of render validation.
  $("cinematicMode").append(dialog);
  const name = $("outputName"), width = $("outputWidth"), height = $("outputHeight"), fps = $("outputFps");
  const lock = $("outputLock"), canvas = $("outputPreview"), notice = $("outputNotice"), source = $("space");
  const form = dialog.querySelector("form");
  let editing, ratio, frame, previous;
  $("closeOutputEditor").append(createElement(X));
  $("closeOutputEditor").onclick = $("cancelOutput").onclick = () => dialog.close();
  lock.append(createElement(Link2));
  lock.onclick = () => {
    ratio = ratio ? 0 : width.valueAsNumber / height.valueAsNumber;
    lock.ariaPressed = String(!!ratio);
    lock.title = lock.ariaLabel = ratio ? "Unlock aspect ratio" : "Lock aspect ratio";
  };
  function draft() {
    return { name: name.value.trim(), width: width.valueAsNumber, height: height.valueAsNumber, fps: fps.valueAsNumber };
  }
  function preview() {
    cancelAnimationFrame(frame);
    const { width: w, height: h } = draft();
    const ready = dimension(w) && dimension(h);
    lock.disabled = !ratio && !ready;
    canvas.hidden = !ready;
    $("outputRatio").value = !ready ? "—" : w >= h ? (w / h).toFixed(2) + "∶1" : "1∶" + (h / w).toFixed(2);
    if (!ready) return;
    // Use the actual camera projection instead of stretching a screenshot.
    previewVideo(w, h);
    frame = requestAnimationFrame(() => {
      const scale = Math.min(360 / w, 176 / h);
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      canvas.getContext("2d").drawImage(source, 0, 0, canvas.width, canvas.height);
    });
  }
  form.oninput = ({ target }) => {
    name.setCustomValidity("");
    if (target !== width && target !== height) return;
    if (ratio && target.validity.valid) {
      if (target === width) height.value = Math.round(width.valueAsNumber / ratio / 2) * 2;
      else width.value = Math.round(height.valueAsNumber * ratio / 2) * 2;
    }
    preview();
  };
  form.onsubmit = event => {
    event.preventDefault();
    const entry = draft();
    if (!valid(entry)) return;
    if (!name.disabled) {
      if (!entry.name) {
        name.setCustomValidity("Enter a preset name.");
        return name.reportValidity();
      }
      try {
        const saved = read().filter(item => item.name !== editing);
        if (saved.some(item => item.name === entry.name) && !confirm("Replace “" + entry.name + "”?")) return;
        localStorage.setItem(storageKey, JSON.stringify([entry, ...saved.filter(item => item.name !== entry.name)]));
      } catch {
        notice.textContent = "Couldn’t save this preset. Check browser storage and available space.";
        return;
      }
    }
    dialog.close();
    apply(entry);
    previous = null;
  };
  dialog.onclose = () => {
    cancelAnimationFrame(frame);
    if (previous) previewVideo(previous.width, previous.height);
    summary.focus({ preventScroll: true });
  };
  return (entry, custom = false) => {
    editing = entry?.name;
    previous = current();
    if (!dimension(previous.width) || !dimension(previous.height))
      previous = { width: source.width, height: source.height };
    const settings = entry ?? current();
    $("outputTitle").replaceChildren(createElement(Monitor), custom ? "Custom output" :
      editing ? "Edit output preset" : "New output preset");
    name.disabled = name.parentElement.hidden = custom;
    name.value = editing ?? "";
    name.setCustomValidity("");
    width.value = settings.width || 1920;
    height.value = settings.height || 1080;
    fps.value = settings.fps || 60;
    if (ratio) lock.click();
    notice.textContent = custom ? "Applies to this render without saving a preset." : "Saves only resolution and frame rate.";
    $("saveOutputPreset").replaceChildren(createElement(Check), custom ? "Apply" : "Save & apply");
    dialog.showModal();
    (custom ? width : name).select();
    preview();
  };
}

export function setupOutput(container) {
  const menu = document.createElement("details");
  menu.id = "outputPresets";
  menu.innerHTML = `
    <summary title="Choose or save resolution and frame rate"></summary>
    <div class="presetHeading"><strong>Output presets</strong>
      <button type="button" id="newOutputPreset" title="Save a custom output size and frame rate">New preset</button>
    </div>
    <strong>Saved</strong>
    <div id="savedOutputs"></div>
    <strong>Built-in</strong>
    <div id="defaultOutputs"></div>
    <div class="presetActions">
      <button type="button" id="manageOutputs" aria-pressed="false" title="Edit or delete saved output presets"></button>
      <button type="button" id="customOutput" title="Apply custom settings without saving them">Custom…</button>
    </div>
    <p id="outputInfo" role="status"></p>`;
  container.append(menu);
  const { label, summary } = presetMenu(menu, Monitor, "Output presets");
  const open = outputEditor(summary), manage = $("manageOutputs"), info = $("outputInfo");
  let managing = false;
  function edit(entry, custom) {
    menu.open = false;
    open(entry, custom);
  }
  function list(parent, items, saved) {
    parent.replaceChildren();
    const active = format(current());
    for (const item of items) {
      const row = document.createElement("div"), button = document.createElement("button");
      row.className = "outputRow";
      button.type = "button";
      button.title = "Apply " + item.name + " · " + format(item);
      button.ariaPressed = String(active === format(item));
      const title = document.createElement("span"), dimensions = document.createElement("span");
      title.textContent = item.name;
      dimensions.textContent = format(item);
      button.append(createElement(Check), title, dimensions);
      button.onclick = () => {
        menu.open = false;
        apply(item);
        summary.focus({ preventScroll: true });
      };
      row.append(button);
      if (saved && managing) {
        for (const [verb, icon, action] of [["Edit", Pencil, edit], ["Delete", Trash2, remove]]) {
          const tool = document.createElement("button");
          tool.type = "button";
          tool.title = tool.ariaLabel = verb + " " + item.name;
          tool.append(createElement(icon));
          tool.onclick = () => action(item);
          row.append(tool);
        }
      }
      parent.append(row);
    }
  }
  function remove(item) {
    if (!confirm("Delete “" + item.name + "” from this browser?")) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(read().filter(entry => entry.name !== item.name)));
      refresh();
      manage.focus();
    } catch {
      info.textContent = "Couldn’t delete this preset. Check browser storage.";
    }
  }
  function refresh() {
    let saved = [];
    info.textContent = "Available in all scenes in this browser.";
    try {
      saved = read();
    } catch {
      info.textContent = "Couldn’t read saved presets. Built-in and custom output are still available.";
    }
    if (!saved.length) managing = false;
    list($("savedOutputs"), saved, true);
    list($("defaultOutputs"), builtins, false);
    manage.ariaPressed = String(managing);
    manage.disabled = !saved.length;
    manage.replaceChildren(createElement(Settings2), managing ? "Done" : "Manage presets");
  }
  $("newOutputPreset").prepend(createElement(Plus));
  $("newOutputPreset").onclick = () => edit();
  $("customOutput").onclick = () => edit(null, true);
  manage.onclick = () => {
    managing = !managing;
    refresh();
  };
  menu.addEventListener("toggle", () => {
    managing = false;
    if (menu.open) refresh();
  });
  return () => {
    const output = current();
    label.textContent = valid(output) ? format(output) : "Output";
    summary.ariaLabel = "Output presets · " + label.textContent;
  };
}
