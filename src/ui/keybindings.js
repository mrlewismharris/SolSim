import "../styles/keybindings.css";

const $ = (id) => document.getElementById(id);
const storage = "solsim-keybindings";
const bindings = new Map();
const modifiers = ["Control", "Alt", "Shift", "Meta"];
const punctuation = { Period: ".", Comma: ",", Slash: "/", Equal: "=", Minus: "-", Semicolon: ";",
  Quote: "'", Backquote: "`", BracketLeft: "[", BracketRight: "]", Backslash: "\\" };

function chord(e) {
  if (modifiers.includes(e.key) || ["AltGraph", "Dead", "Unidentified"].includes(e.key)) return "";
  const key = punctuation[e.code] || (e.key === " " ? "Space" :
    e.key.length === 1 ? e.key.toUpperCase() : e.key);
  return [...modifiers.filter(m => e.getModifierState(m)), key].join("+");
}
function display(key) {
  return key.replace("Control+", "Ctrl+").replaceAll("+", " + ");
}
export function shortcutTitle(title, id) {
  const key = bindings.get(id);
  if (id === "pause") return title + (key ? " (Space or " + display(key) + ")" : " (Space)");
  return key ? title + " (" + display(key) + ")" : title;
}

// Use the same actions as the shortcut editor, including the Settings checkboxes.
const windowShortcuts = [
  ["panel:#telemetry", "T"],
  ["panel:#map", "G"],
  ["panel:#navball", "B"],
  ["launchSelected", "M", "#mission"],
  ["panel:#observer", "O"],
  ["skyBtn", "K", "#skyPanel"],
  ["panel:nav", "V"],
  ["panel:#zoom", "Z"],
  ["panel:.time", "L", ".time", "Clock"],
  ["dateBtn", "D", "#timePanel"],
  ["panel:#traffic", "N"],
  ["fpsToggle", "F"],
  ["panel:#profiler", "R"],
  ["viewBtn", "S", "#viewMenu"],
];

function setupRibbon(actions) {
  const ribbon = $("windowRibbon");
  const items = windowShortcuts.map(([id, key, selector, shortName]) => {
    const action = actions.find(a => a.id === id);
    action.initial = key;
    const panel = document.querySelector(selector || action.target.dataset.panel);
    const button = document.createElement("button");
    const name = shortName || action.label;
    button.dataset.shortcut = id;
    button.setAttribute("aria-label", name);
    if (panel.id) button.setAttribute("aria-controls", panel.id);
    button.onclick = event => {
      // Only the forwarded click should reach the drawer's outside-click handler.
      event.stopPropagation();
      action.run();
      if (event.detail) button.blur();
    };
    ribbon.append(button);
    return { action, panel, button, name };
  });
  ribbon.addEventListener("wheel", event => {
    if (!event.deltaX && !event.ctrlKey) ribbon.scrollLeft += event.deltaY;
  }, { passive: true });

  // Layout, camera mode and undo can all change visibility without a click.
  function syncVisibility() {
    for (const { action, panel, button } of items) {
      if (panel.id === "observer" || panel.id === "navball") button.hidden = panel.hidden;
      if (panel.id === "mission") button.hidden = !action.target.getClientRects().length;
      const visible = !panel.hidden && panel.getClientRects().length > 0 &&
        getComputedStyle(panel).visibility === "visible";
      if (button.ariaPressed !== String(visible)) button.ariaPressed = String(visible);
    }
  }
  const sizes = new ResizeObserver(syncVisibility);
  for (const { panel } of items) sizes.observe(panel);
  sizes.observe($("launchSelected"));
  const changes = new MutationObserver(syncVisibility);
  // Removing the loading screen reveals the UI without resizing its panels.
  changes.observe(document.body, { childList: true, attributeFilter: ["class"] });
  changes.observe($("navball"), { attributeFilter: ["hidden"] });
  changes.observe($("observer"), { attributeFilter: ["hidden"] });
  changes.observe($("viewMenu"), { attributeFilter: ["hidden"] });
  syncVisibility();

  return function refreshRibbon() {
    for (const { action, button, name } of items) {
      const key = bindings.get(action.id);
      button.title = shortcutTitle(action.label, action.id);
      button.textContent = name;
      if (!key) {
        button.removeAttribute("aria-keyshortcuts");
        continue;
      }
      button.setAttribute("aria-keyshortcuts", key);
      const index = key.length === 1 ? name.toUpperCase().indexOf(key) : -1;
      const mark = document.createElement("strong");
      if (index >= 0) {
        mark.textContent = name[index];
        button.replaceChildren(name.slice(0, index), mark, name.slice(index + 1));
      } else {
        mark.textContent = display(key);
        button.prepend("[", mark, "] ");
      }
    }
  };
}

export function setupKeybindings({ move, zoom, speed, playback, togglePlayback }) {
  const dialog = $("keybindings"), list = $("keyList"), filter = $("keyFilter");
  const actions = [];
  function add(group, id, label, initial = "", run, target = $(id)) {
    actions.push({ group, id, label, initial, target, run: run || (() => target.click()) });
  }
  function controls(group, names, contextual = false) {
    for (const [id, label] of Object.entries(names)) {
      const target = $(id);
      add(group, id, label, "", () => {
        if (!contextual || target.getClientRects().length) target.click();
      });
    }
  }

  add("Time", "pause", "Additional play / pause shortcut", "", togglePlayback);
  add("Time", "faster", "Increase simulation speed", ".", () => speed(1));
  add("Time", "slower", "Decrease simulation speed", ",", () => speed(-1));
  controls("Time", { dateBtn: "Date and time", openCalendar: "Calendar", back: "Back 10 minutes", ahead: "Forward 10 minutes", live: "Return to live" });

  add("Camera", "plus", "Zoom in", "Shift+.", e => zoom(true, e.repeat));
  add("Camera", "minus", "Zoom out", "Shift+,", e => zoom(false, e.repeat));
  add("Camera", "zoomInAlt", "Zoom in (alternate)", "Control+ArrowUp", e => zoom(true, e.repeat));
  add("Camera", "zoomOutAlt", "Zoom out (alternate)", "Control+ArrowDown", e => zoom(false, e.repeat));
  add("Camera", "openPhoto", "Photo mode", "P");
  add("Camera", "smoothCamera", "Smooth camera", "C");
  for (const pan of [false, true]) {
    for (const direction of ["Left", "Right", "Up", "Down"]) {
      const arrow = "Arrow" + direction;
      add("Camera", (pan ? "pan" : "move") + direction,
        (pan ? "Pan " : "Rotate ") + direction.toLowerCase(),
        (pan ? "Shift+" : "") + arrow, e => move(e, arrow, pan));
    }
  }
  controls("Camera", { reset: "Reset view", systemButton: "Solar system view", location: "Observer location" });
  for (const button of document.querySelectorAll("nav [data-mode]")) {
    add("Camera", "mode-" + button.dataset.mode, button.textContent.trim(), "", undefined, button);
  }
  controls("Camera", { systemLines: "Solar system orbit lines", lock: "Ground camera lock",
    followISS: "Centre ground track", relay: "Ground station details" }, true);

  add("Interface", "globalSearch", "Search objects and programs", "/", () => {
    $("closeSky").click();
    $("timePanel").hidden = true;
    $("globalSearch").focus();
    $("globalSearch").select();
  });
  add("Interface", "viewBtn", "Settings");
  add("Interface", "interface", "Hide / show interface", "H", () => document.body.classList.toggle("ui-hidden"));
  controls("Interface", { menuBtn: "Main menu", keybindingsBtn: "Keybindings", skyBtn: "Sky", info: "About SolSim",
    full: "Toggle fullscreen", undo: "Undo", redo: "Redo" });
  controls("Sky", { track: "Focus selected object", goto: "Zoom to selected object",
    clearEarth: "See through Earth", patterns: "Constellations" });
  add("Sky", "starlinkLinks", "Estimated Starlink links", "", () => {
    if (!$("starlinkOption").hidden) $("starlinkLinks").click();
  });
  for (const id of ["findSubject", "findTarget"]) {
    add("Sky", id, id === "findSubject" ? "Find viewing object" : "Find camera target", "", () => {
      if ($("skyPanel").hidden) $("skyBtn").click();
      $(id).focus();
      $(id).select();
    });
  }
  controls("Object details", { pickView: "Go to object", pickGoto: "Zoom to object",
    pickLock: "Focus object", teleport: "Teleport", dismissPick: "Close details" }, true);
  add("Lessons", "lessonBack", "Previous slide", "[");
  add("Lessons", "lessonNext", "Next slide or finish lesson", "]");
  controls("Missions", { exploreMissions: "Explore missions", openLearn: "Learn" });
  for (const button of document.querySelectorAll("#apolloTrack button[value]")) {
    add("Missions", "follow" + button.value, "Follow " + button.value, "", () => {
      if (button.getClientRects().length) button.click();
    }, button);
  }
  controls("Missions", { launchSelected: "Mission control", restartReplay: "Restart replay",
    previousEvent: "Previous event", nextEvent: "Next event", playReplay: "Play / pause replay",
    autoBroadcast: "Auto-Switch Cameras", followBooster: "Follow booster recovery",
    guideStart: "Guided mission", guideSound: "Mute / unmute guide", guideHighlights: "Highlights",
    guideCC: "Comms subtitles",
    guideInclude: "Include spectator interview", guideWatch: "Watch spectator interview",
    guidePrev: "Previous chapter", guideNext: "Next chapter", eventBack: "Previous guided event",
    eventForward: "Next guided event", guideClose: "End guided mission", exitReplay: "Hide timeline" }, true);

  for (const input of document.querySelectorAll('#viewMenu input[type="checkbox"]')) {
    if (input.id === "smoothCamera") continue;
    const name = input.closest("label").textContent.trim().replace(/\s+/g, " ");
    add(input.dataset.panel ? "Panels and overlays" : "Visual settings",
      input.id || "panel:" + input.dataset.panel, name, "", undefined, input);
  }

  const refreshRibbon = setupRibbon(actions);
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storage)); } catch {}
  const status = $("keyStatus");
  const hint = "Select a shortcut, then press a key or combination.";
  let recording;
  function refresh() {
    refreshRibbon();
    for (const { id, group, label, button, clear, target } of actions) {
      const key = bindings.get(id);
      button.textContent = display(key) || "Unbound";
      button.setAttribute("aria-label", label + ", " + button.textContent);
      clear.disabled = !key;
      if (target) {
        if (key) target.setAttribute("aria-keyshortcuts", key);
        else target.removeAttribute("aria-keyshortcuts");
      }
      if (group === "Lessons") {
        target.title = shortcutTitle(label, id);
        const hint = target.querySelector("kbd");
        hint.textContent = display(key);
        hint.hidden = !key || key.length > 3;
      }
    }
    for (const [selector, id] of [["#viewMenu h2 kbd", "viewBtn"], [".uiShortcut kbd", "interface"], ["#globalBox kbd", "globalSearch"], ["#smoothKey", "smoothCamera"], ["#openPhoto kbd", "openPhoto"]]) {
      const kbd = document.querySelector(selector);
      kbd.textContent = display(bindings.get(id));
      kbd.hidden = !kbd.textContent || (["globalSearch", "openPhoto"].includes(id) && kbd.textContent.length > 3);
    }
    for (const id of ["viewBtn", "plus", "minus"]) {
      $(id).title = shortcutTitle(actions.find(a => a.id === id).label, id);
    }
    $("fpsToggle").closest("label").title = shortcutTitle("Toggle FPS counter", "fpsToggle");
    const keys = ["Space", bindings.get("pause")].filter(Boolean).join(" ");
    for (const id of ["pause", "quickPlayback"]) $(id).setAttribute("aria-keyshortcuts", keys);
    playback();
    filter.oninput();
  }
  function stop(message = hint) {
    if (recording) {
      recording.button.classList.remove("recording");
      recording.button.textContent = display(bindings.get(recording.id)) || "Unbound";
      recording = null;
    }
    status.textContent = message;
  }
  function save(message) {
    stop(message);
    try { localStorage.setItem(storage, JSON.stringify(Object.fromEntries(bindings))); }
    catch { status.textContent = "Changes apply until this page closes."; }
    refresh();
  }
  const groups = new Map();
  const rows = document.createDocumentFragment();
  const entries = [];
  function makeRow(group, label, button) {
    if (!groups.has(group)) {
      const heading = document.createElement("h3");
      heading.textContent = group;
      rows.append(heading);
      groups.set(group, heading);
    }
    const row = document.createElement("div");
    row.className = "keysBar";
    row.append(label, button);
    rows.append(row);
    entries.push({ group, label, button, row });
    return row;
  }
  for (const action of actions) {
    const { id, group, label, initial } = action;
    const key = saved?.[id] === "Space" ? undefined : saved?.[id];
    // A newly introduced default must not displace a saved shortcut.
    const taken = initial && actions.some(a => saved?.[a.id] === initial);
    bindings.set(id, typeof key === "string" ? key : taken ? "" : initial);
    const button = document.createElement("button"), clear = document.createElement("button");
    button.dataset.action = id;
    button.onclick = () => {
      const cancel = recording === action;
      stop();
      if (cancel) return;
      recording = action;
      button.classList.add("recording");
      button.textContent = "Press keys…";
      status.textContent = "Esc cancels. Delete clears the shortcut.";
    };
    button.onblur = () => { if (recording === action) stop(); };
    clear.textContent = "×";
    clear.title = "Clear shortcut for " + label;
    clear.setAttribute("aria-label", clear.title);
    clear.onclick = () => {
      button.focus();
      bindings.set(id, "");
      save("Shortcut cleared.");
    };
    makeRow(group, label, button).append(clear);
    Object.assign(action, { button, clear });
  }
  for (const [label, gesture] of [
    ["Play / pause simulation", "Space"],
    ["Inspect object", "Click"], ["Zoom in 2×", "Double-click"],
    ["Orbit or look around", "Drag"], ["Pan or orbit globe", "Shift + drag"],
    ["Rotate camera", "Middle drag"], ["Zoom toward cursor", "Scroll"],
    ["Navigate search results", "Arrow keys"], ["Choose search result", "Enter"],
    ["Close panel or cancel", "Esc"], ["Move between controls", "Tab"],
  ]) {
    const key = document.createElement("kbd");
    key.textContent = gesture;
    makeRow("Fixed controls", label, key);
  }
  filter.oninput = () => {
    const query = filter.value.trim().toLowerCase();
    for (const heading of groups.values()) heading.hidden = true;
    let count = 0;
    for (const { group, label, button, row } of entries) {
      row.hidden = ![group, label, button.textContent].join(" ").toLowerCase().includes(query);
      if (!row.hidden) {
        groups.get(group).hidden = false;
        count++;
      }
    }
    list.classList.toggle("empty", !count);
  };
  $("keybindingsBtn").onclick = () => {
    stop();
    list.append(rows);
    filter.value = "";
    filter.oninput();
    list.scrollTop = 0;
    dialog.showModal();
  };
  $("closeKeys").onclick = () => dialog.close();
  dialog.onclose = () => {
    stop();
    rows.append(...list.childNodes);
  };
  $("resetKeys").onclick = () => {
    for (const { id, initial } of actions) bindings.set(id, initial);
    save("Default shortcuts restored.");
  };
  dialog.addEventListener("keydown", e => {
    if (!recording) return;
    if (e.key === "Tab") return stop();
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat || e.isComposing) return;
    if (e.key === "Escape") return stop();
    const key = chord(e);
    if (!key) return;
    const value = ["Delete", "Backspace"].includes(key) ? "" : key;
    const conflict = value && actions.find(a => a !== recording && bindings.get(a.id) === value);
    if (conflict) {
      status.textContent = "Already used by " + conflict.label + ". Try another key or press Esc.";
      return;
    }
    bindings.set(recording.id, value);
    save(value ? "Shortcut saved." : "Shortcut cleared.");
  });
  refresh();

  // Let the browser insert spaces while typing. Intercept both halves
  // elsewhere since buttons activate on keyup and a held key can repeat.
  function spacePlayback(e) {
    if (e.key !== " " || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.isComposing) return;
    const field = e.target;
    const textInput = field instanceof HTMLInputElement &&
      ["text", "search", "url", "tel", "email", "password"].includes(field.type);
    if (field.isContentEditable || (!field.readOnly && (textInput || field instanceof HTMLTextAreaElement))) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.type !== "keydown" || e.repeat) return;
    if (recording) status.textContent = "Space is reserved for playback. Choose another shortcut.";
    togglePlayback();
  }
  window.addEventListener("keydown", spacePlayback, true);
  window.addEventListener("keyup", spacePlayback, true);

  document.addEventListener("keydown", e => {
    if (e.key === "Escape") document.body.classList.remove("ui-hidden");
    if (e.defaultPrevented || e.isComposing || e.target.closest(
      'dialog,#replaySeek,textarea,[contenteditable],input:not([type=range]):not([type=checkbox])'
    )) return;
    const key = chord(e);
    if (!key) return;
    const action = actions.find(a => bindings.get(a.id) === key);
    if (!action) return;
    // The slide picker keeps focus after a jump. Allow only lesson shortcuts there.
    if (action.group === "Lessons") {
      if ($("learnGuide").hidden || e.target.closest("input,select:not(#learnSteps select)")) return;
    } else if (e.target.closest("select:not(#rate,#quickRate,#missionRate)")) return;
    if (e.target.closest("input,select,#globalBox,#matches,#subjectMatches") &&
        e.key.startsWith("Arrow")) return;
    e.preventDefault();
    if (e.repeat && !["plus", "minus", "zoomInAlt", "zoomOutAlt", "faster", "slower"].includes(action.id)) return;
    if (action.group === "Interface" && action.id !== "interface") document.body.classList.remove("ui-hidden");
    action.run(e);
  });
}
