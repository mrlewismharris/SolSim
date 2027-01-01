import { Quaternion } from "three";
import {
  Aperture, Camera, ChevronLeft, ChevronRight, Clock3, Crosshair, Link, Orbit, Settings2, X, createElement,
} from "lucide";
import { cameraPose } from "../camera/cinematic.mjs";
import { mountPoint } from "../camera/cinematic-motion.mjs";
import { atTime, baseAim, current, makeMount, newKey, pickObject, previous, putKey, unit } from "./cinematic-keys.js";
import { renderInspector } from "./cinematic-inspector.js";
import { setupOverview } from "./cinematic-overview.js";
import { setupOutput } from "./cinematic-output.js";
import { badge, button, element, renderTracks, targetName } from "./cinematic-tracks.js";
import { reflectMotion, seconds } from "./cinematic-cards.js";
import "../styles/cinematic-studio.css";

const $ = id => document.getElementById(id);

// The mount is a draft through both placement and the aim prompt. Changing
// the destination or cancelling never mutates either live track.
function aimPrompt(state, apply) {
  const { shot, targets, draft } = state;
  const existing = current(shot.tracks?.aim, draft.time) ?? baseAim(shot);
  const name = targetName(existing.target, targets, "the current direction");
  const dest = targetName(draft.target, targets);
  const modal = element("dialog", "aimPrompt");
  modal.setAttribute("aria-labelledby", "aimQuestion");
  modal.innerHTML = '<h2 id="aimQuestion">What should the camera look at?</h2>';
  const exit = button("Cancel mount", X);
  modal.firstChild.append(exit);
  exit.onclick = () => modal.close();
  const info = (icon, label, id) => element("div", "aimInfo", createElement(icon), label,
    badge(id,targets,label === "Current aim" ? "Camera direction" : "Free camera"));
  const mount = info(Link, "New mount", draft.target);
  mount.append(seconds(draft.time));
  modal.append(mount, info(Crosshair, "Current aim", existing.target));
  let value = "keep";
  const choices = [];
  const other = element("select", "");
  other.title = other.ariaLabel = "Choose another target";
  for (const [id, label] of targets) {
    const option = new Option(label, id);
    option.title = label;
    other.add(option);
  }
  function option(id, label, hint) {
    const item = button(label, null, "", "aimChoice");
    item.dataset.choice = id;
    item.append(element("i",""),element("span","",element("strong","",label),element("small","",hint)));
    item.onclick = () => {
      for (const choice of choices) choice.ariaPressed = String(item === choice);
      value = id;
      other.hidden = id !== "other";
    };
    choices.push(item);
    modal.append(item);
  }
  option("keep", existing.target ? "Keep looking at " + name : "Keep the current direction",
    "Leave the Aim at track unchanged.");
  if (draft.target && draft.target !== existing.target)
    option("turn", "Turn to " + dest, "Animate the turn during the move.");
  option("other", "Choose another target", "Set a different destination for the turn.");
  choices[0].click();
  const cancel = button("Cancel mount", null, "Cancel");
  cancel.onclick = exit.onclick;
  const ok = button("Add mount", null, "Add mount", "solid");
  ok.id = "confirmMount";
  ok.onclick = () => {
    modal.close();
    apply(value === "keep" ? null : value === "turn" ? draft.target : other.value);
  };
  modal.append(other, element("div", "keyLine", cancel, ok));
  modal.onclose = () => modal.remove();
  $("cinematicMode").append(modal);
  modal.showModal();
  choices[0].focus();
}

// Keep one copy of each existing form control. Their original handlers,
// validation, shortcuts and export paths work in both editor layouts.
function workspace() {
  const form = $("cinematicForm"), settings = $("cinematicSettings");
  const chrome = element("div", "studioChrome");
  chrome.innerHTML = `
    <div class="studioBar">
      <strong>SolSim</strong><span>Cinematic</span><div id="studioMode"></div>
      <div id="studioLibrary"></div><div id="studioOutput"></div>
    </div>
    <div id="studioMonitor">
      <span id="monitorTitle"></span><div id="routeView" hidden></div>
      <button type="button" id="viewerPick" title="Pick the object under the pointer" hidden>Click an object · Esc to cancel</button>
    </div>
    <div id="studioTransport"></div>
    <div class="studioDeck">
      <div id="sequenceTools"></div>
      <div id="trackScroll"><div id="cameraTracks"></div></div>
    </div>`;
  form.prepend(chrome);
  const bar = chrome.firstElementChild;
  bar.querySelector("strong").prepend(createElement(Orbit));
  const header = element("div","studioHeading");
  const headline = button("Edit shot settings", Camera, "", "inspectShot");
  headline.id = "inspectShot";
  const lens = button("Adjust the lens and optical focus", Aperture, "Lens");
  const settingsButton = button("Render settings, instruments and sampling", Settings2);
  header.append(headline, lens, settingsButton);
  settings.before(header);
  const inspector = element("div", "motionInspector"), route = element("div", "overviewInspector");
  inspector.id = "motionInspector";
  inspector.oninput = e => e.stopPropagation();
  inspector.onkeydown = e => {
    if (e.key === "Enter" && e.target.matches("input")) {
      e.preventDefault();
      e.target.blur();
    }
  };
  settings.prepend(route, inspector);
  const tools = $("sequenceTools"), monitor = $("studioMonitor"), transport = $("studioTransport");
  const previousShot = button("Previous shot", ChevronLeft);
  const nextShot = button("Next shot", ChevronRight);
  const clock = button("Set the scene start time or step between mission events", Clock3, "Start time");
  clock.id = "studioClock";
  const clips = element("div", "sequenceClips");
  tools.append(clips);
  const slots = [];
  const move = (el, parent) => {
    const marker = document.createComment(el.id);
    el.before(marker);
    slots.push({el, parent, marker});
  };
  for (const [id, parent] of [
    ["cinematicBehavior",$("studioMode")], ["cinematicPresets",$("studioLibrary")], ["startCinematic",bar],
    ["cameraOverview",monitor], ["addShot",tools], ["addTime",tools], ["previewShot",transport],
    ["shotScrub", transport], ["shotReadout", transport], ["previewCinematic", transport],
  ]) move($(id), parent);
  const render = $("startCinematic").lastChild;
  const modeLabel = $("cinematicBehavior").parentElement;
  $("cinematicBehavior").setAttribute("aria-label", "Camera mode");
  const updateOutput = setupOutput($("studioOutput"));
  const dialog = $("cinematicMode");
  function enable(on) {
    dialog.classList.toggle("studio", on);
    dialog.classList.remove("clockOpen");
    clock.ariaPressed = "false";
    chrome.hidden = header.hidden = !on;
    modeLabel.hidden = on;
    for (const { el, parent, marker } of slots) {
      if (on) parent.append(el);
      else marker.after(el);
    }
    render.textContent = on ? "Render" : "Start rendering";
    if (on) {
      $("previewShot").before(clock, previousShot);
      $("previewShot").after(nextShot);
      clips.before($("addShot"), $("addTime"));
      settings.scrollTop = 0;
    } else {
      inspector.hidden = route.hidden = true;
      previousShot.remove();
      nextShot.remove();
      clock.remove();
    }
  }
  enable(false);
  clock.onclick = () => { clock.ariaPressed = String(dialog.classList.toggle("clockOpen")); };
  return { enable, updateOutput, inspector, route, headline, lens, settingsButton, previousShot, nextShot, clips, settings };
}

export function setupStudio({ read, seek, select, pause, notify, place, report }) {
  const ui = workspace(), rail = $("cameraTracks"), pick = $("viewerPick");
  const state = { expanded: true, more: false };
  let active, choosingObject, latestPose, overview = false;
  const route = setupOverview($("routeView"), ui.route, {
    change: () => { drawRail(); notify(); },
    preview: () => $("previewShot").click(),
    seek: t => moveTo(t),
  });
  const actions = {
    inspect, insert, commit, refresh, remove, propose, place: position, rail: drawRail,
    seek: t => moveTo(t),
    drag: t => { moveTo(t, false); notify(); },
    curve: () => {
      if ($("motionEasing")) $("motionEasing").value = "custom";
      notify();
    },
    cancel: () => inspect("mount"),
    expand: () => { state.expanded = !state.expanded; drawRail(); },
    more: () => {
      state.more = !state.more;
      drawRail();
      $("trackScroll").scrollTop = state.more ? rail.scrollHeight : 0;
    },
    pick: callback => {
      pause();
      choosingObject = callback;
      pick.hidden = false;
      pick.focus({ preventScroll: true });
    },
    prompt: () => aimPrompt(state, addMount),
    setAim: k => {
      if (!state.shot.tracks?.aim && k.time > 0 && state.shot.aim === "focused")
        putKey(state.shot, "aim", { ...baseAim(state.shot), time: 0 });
      putKey(state.shot, "aim", k);
      inspect("aim",k);
    },
    bearing: k => cameraPose({ ...state.shot, aim: "static", tracks: {
      ...state.shot.tracks, aim: [k], zoom: undefined, pan: undefined,
    } }, k.time, state.frame).rotation.toArray(),
  };

  function stopPick() {
    choosingObject = null;
    pick.hidden = true;
  }
  pick.onclick = event => {
    const id = pickObject(state.frame, latestPose, event.clientX, event.clientY);
    if (!id) return report("No object here. Click a visible object or press Esc to cancel.", true);
    const done = choosingObject;
    stopPick();
    done(id);
  };
  $("cinematicMode").addEventListener("cancel", event => {
    if (!active || event.defaultPrevented || place.active) return;
    if (choosingObject) stopPick();
    else if (state.draft || state.choosing) actions.cancel();
    else if ($("cinematicMode").classList.contains("clockOpen")) $("studioClock").click();
    else return;
    event.preventDefault();
  });
  function readState() {
    Object.assign(state, read());
    const { frame, targets } = state;
    if (frame) state.targets = new Map([...frame.targets].map(([id, object]) =>
      [id, id === "subject" && object.label ? "Active vehicle" : targets.get(id) ?? id]));
  }
  function moveTo(t, redraw = true) {
    pause();
    state.time = Math.max(0, Math.min(state.shot.duration, t));
    seek(state.time);
    if (redraw) sync();
    else {
      const left = state.time / state.shot.duration * 100 + "%";
      rail.style.setProperty("--head", left);
      rail.querySelector(".railPlayhead").style.left = left;
    }
  }
  function position(k, anchor) {
    pause();
    const pose = { ...mountPoint(k, state.frame), fov: state.shot.fov };
    place.begin(pose, k.target || null, anchor, (result, point) => {
      if (result) {
        const obj = state.frame.targets.get(k.target);
        const inverse = obj?.rotation.clone().invert() ?? new Quaternion();
        if (anchor) {
          k.anchor = point.clone().sub(obj.mountOrigin ?? obj.position).applyQuaternion(inverse).toArray();
          k.label = "Picked point";
          if (!obj.vehicle) {
            const axis = unit(k.anchor).normalize().multiplyScalar(unit(k.offset).length());
            k.offset = (k.rotate ? axis : axis.applyQuaternion(obj.rotation)).toArray();
          }
        } else {
          const offset = result.position.clone().sub(pose.anchor);
          k.offset = (k.rotate ? offset.applyQuaternion(inverse) : offset).toArray();
          k.rotation = (k.rotate ? result.rotation.premultiply(inverse) : result.rotation).toArray();
        }
        commit(true);
      }
      place.clear();
    });
  }
  function drawRail() {
    if (!active) return;
    renderTracks(rail, state, actions);
    if (state.graph) rail.querySelector(".motionGraph")?.scrollIntoView({block:"nearest"});
  }
  function refresh() {
    if (!active) return;
    const { shot, number, draft } = state;
    if (shot && !state.prop) reflectMotion($("shotTimeline").querySelector(".cameraSegment.selected"), shot, number);
    const title = shot ? "Shot " + String(number).padStart(2,"0") : "Sequence";
    ui.headline.replaceChildren(createElement(Camera), title);
    $("monitorTitle").textContent = draft ? "Place mount" : shot ? "Camera " + String(number).padStart(2,"0") : "Scene preview";
    const showing = overview && !!shot?.tracks;
    ui.route.hidden = $("routeView").hidden = !showing;
    $("monitorTitle").hidden = showing;
    if (!showing) route.clear();
    ui.inspector.hidden = showing;
    if (!showing) renderInspector(ui.inspector,state,actions);
    ui.settings.classList.toggle("editingMotion", showing || !ui.inspector.hidden);
    drawRail();
  }
  function commit(redraw = false) {
    if (redraw) refresh();
    else drawRail();
    notify();
  }
  function resetPanel() {
    stopPick();
    Object.assign(state, { draft: null, choosing: false, prop: null, key: null, transition: false, graph: false });
  }
  function inspect(prop, key, transition = false) {
    pause();
    if (overview) $("cameraOverview").click();
    resetPanel();
    readState();
    const keys = state.shot?.tracks?.[prop];
    if (key && !(prop === "mount" && state.shot.mountLocked)) moveTo(key.time,false);
    state.prop = prop;
    state.key = key ?? (prop === "mount" && state.shot?.mountLocked ? keys[0] : atTime(keys,state.time));
    state.graph = transition && state.key?.ease === "custom";
    state.transition = transition;
    refresh();
    ui.settings.scrollTop = 0;
    notify();
  }
  function insert(prop) {
    inspect(prop);
    const { shot, time, frame } = state;
    const keys = shot.tracks?.[prop];
    if (prop === "mount" && keys && !shot.mountLocked) {
      state.choosing = true;
      notify();
      return refresh();
    }
    const key = prop === "mount" && shot.mountLocked ? { ...keys[0], time } : newKey(shot,prop,time,frame);
    if (prop === "mount") {
      delete shot.mountLocked;
      if (keys) delete shot.tracks.mount;
    }
    putKey(shot,prop,key);
    inspect(prop,key);
  }
  function propose(id) {
    readState();
    const { frame, time, shot } = state;
    if (id && !frame.targets.has(id)) return report("Choose an object available at this time.",true);
    const pose = cameraPose(shot,time,frame);
    state.initialDirection = cameraPose({ ...shot, aim: "static", tracks: { mount: shot.tracks?.mount } },time,frame).rotation;
    const k = makeMount(id,time,pose,frame,state.map);
    if (state.key) {
      k.arc = state.key.arc;
      k.ease = state.key.ease;
      if (state.key.curve) k.curve = [...state.key.curve];
    }
    state.draft = k;
    state.choosing = false;
    notify();
    refresh();
    ui.settings.scrollTop = 0;
  }
  function addMount(target) {
    const { shot, draft } = state;
    const mounts = shot.tracks?.mount;
    const locked = !mounts || shot.mountLocked;
    const time = draft.time;
    if (locked) {
      draft.time = 0;
      shot.mountLocked = true;
    }
    if (target != null) {
      const aims = shot.tracks?.aim;
      const prior = previous(aims,time);
      const start = Math.max(previous(mounts,time)?.time ?? 0, prior?.time ?? 0, time - 2);
      if (time > start && !atTime(aims,start))
        putKey(shot,"aim",{ ...(prior ?? aims?.[0] ?? baseAim(shot)), time: start, ease: "cut" });
      putKey(shot,"aim",{ target, time, ease: "ease-in-out" });
    } else if (!(current(shot.tracks?.aim,time) ?? baseAim(shot)).target) {
      const rotation = state.initialDirection.clone();
      if (draft.rotate) rotation.premultiply(state.frame.targets.get(draft.target).rotation.clone().invert());
      draft.rotation = rotation.toArray();
    }
    putKey(shot,"mount",draft);
    inspect("mount",draft);
  }
  function remove(all) {
    const { shot, prop, key } = state;
    const keys = shot.tracks[prop];
    if (all && keys.length > 1 && !confirm("Remove all " + keys.length + " keyframes from this track?")) return;
    if (all || keys.length === 1) {
      delete shot.tracks[prop];
      if (prop === "mount") delete shot.mountLocked;
      if (!Object.keys(shot.tracks).length) delete shot.tracks;
    } else keys.splice(keys.indexOf(key),1);
    inspect(prop);
  }

  function sync() {
    if (!active) return;
    const pending = state.choosing || state.draft;
    const old = state.shot;
    readState();
    if (old !== state.shot || state.choosing || state.draft) resetPanel();
    const { shot, number, shots, time, prop } = state;
    if (prop) {
      const keys = shot?.tracks?.[prop];
      state.key = prop === "mount" && shot?.mountLocked ? keys[0] : atTime(keys,time);
      if (!state.key || state.key === keys?.[0]) state.transition = state.graph = false;
    }
    ui.previousShot.disabled = number <= 1;
    ui.nextShot.disabled = !shots.length || number >= shots.length;
    ui.clips.replaceChildren(...shots.map((item, i) => {
      const clip = button("Go to shot " + (i+1), null, String(i+1).padStart(2,"0") + "   " + seconds(item.duration));
      clip.ariaPressed = String(item === shot);
      clip.onclick = () => select(i);
      return clip;
    }));
    refresh();
    if (pending) notify();
  }
  ui.previousShot.onclick = () => select(state.number-2);
  ui.nextShot.onclick = () => select(state.number);
  ui.headline.onclick = () => {
    inspect(null);
    $("shotTimeline").querySelector(".selected")?.scrollIntoView({ block: "nearest" });
  };
  ui.lens.onclick = () => {
    inspect(null);
    $("cinematicLens").open = true;
    $("cinematicLens").scrollIntoView({ block: "start" });
  };
  ui.settingsButton.onclick = () => {
    inspect(null);
    $("cinematicInstruments").scrollIntoView({ block: "start" });
  };
  return {
    enable(on) {
      active = on;
      resetPanel();
      state.expanded = true;
      state.more = false;
      state.shot = null;
      overview = false;
      route.clear();
      ui.settings.classList.remove("editingMotion");
      ui.enable(on);
    },
    sync, updateOutput: ui.updateOutput,
    get pending() { return !!(state.draft || state.choosing); },
    toggle(on) {
      overview = on;
      const pending = state.draft || state.choosing;
      resetPanel();
      if (active) readState();
      refresh();
      if (pending) notify();
      ui.settings.scrollTop = 0;
    },
    pose(shot, time, frame) {
      if (!state.draft || shot !== state.shot) return cameraPose(shot,time,frame);
      const k = state.draft;
      return cameraPose({ ...shot, aim: "static", tracks: { mount: [k], aim: [{ target: k.target, time: 0 }] } },time,frame);
    },
    draw(frame,pose,cut) {
      state.frame = frame;
      latestPose = pose;
      if (overview && cut.shot.tracks) route.draw(frame, cut.shot, cut.time, state.targets,cut.index+1);
    },
  };
}
