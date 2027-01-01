import { Box3, Matrix4, Quaternion, Vector3 } from "three";
import { cameraPose, framing, minFov, newShot, placement, validShot, validZoom } from "../camera/cinematic.mjs";
import { pickFrame } from "../rendering/scene.js";
import { systemBodies } from "../rendering/system-view.js";
import { displayOverlay } from "../rendering/cinematic-overlay.js";
import { closestAnchor, setupPlacement } from "./cinematic-placement.js";
import { compileTimeline, cutAt, timingError, validTimeAction } from "../camera/cinematic-time.mjs";
import { createCard, editTime, enableDrag, expand, seconds, setupInsertion, updateCameraFields, updateHeader } from "./cinematic-cards.js";
import { formatUtc, setupCinematicClock } from "./cinematic-clock.js";
import { editOverlay } from "./cinematic-overlay.js";
import { setupPresets } from "./cinematic-presets.js";
import { motionTargets } from "../camera/cinematic-motion.mjs";
import { setupStudio } from "./cinematic-studio.js";

const $ = id => document.getElementById(id);
function overview(poses, frame) {
  const bounds = new Box3();
  for (const pose of poses) {
    bounds.expandByPoint(pose.position);
    if (pose.anchor) bounds.expandByPoint(pose.anchor);
  }
  const object = frame.targets.values().next().value;
  // Include the subject when inspecting nearby cameras, without zooming
  // out to fit a distant planet into a close-up of a launch site.
  if (bounds.distanceToPoint(object.position) < object.radius * 10) bounds.expandByPoint(object.position);
  const centre = bounds.getCenter(new Vector3());
  const size = Math.max(1, bounds.getSize(new Vector3()).length(), object.radius * .25);
  const aspect = $("space").width / $("space").height;
  const offset = new Vector3(1, .6, .7).applyQuaternion(frame.rotation).setLength(size * 2 / Math.min(1, aspect));
  const position = centre.clone().add(offset);
  const top = new Vector3(0, 1, 0).applyQuaternion(frame.rotation);
  const rotation = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(position, centre, top));
  return { position, rotation, fov: 48 };
}

// A time action may change several shots without changing their output
// timestamps. Compare the old and new clocks as well as the edit order.
function retimingWarning(before, after, focus, risk) {
  const changes = [], effects = new Set();
  for (const cut of after.cuts) {
    const { shot, start, startTime, rate } = cut;
    const i = before.cuts.findIndex(item => item.shot === shot);
    const old = before.cuts[i];
    if (old.start === start && old.startTime === startTime && old.rate === rate) continue;
    let change = "Shot " + (i + 1) + "   " + seconds(old.start) + " → " + seconds(start);
    if (old.startTime !== startTime) change += " · scene shifts " + seconds((startTime - old.startTime) / 1000);
    if (old.rate !== rate) change += " · " + old.rate + "× → " + rate + "×";
    changes.push(change);
    effects.add({ fixed: "mounted positions", orbit: "orbits", static: "framing" }[shot.type]);
    if (shot.tracks) effects.add("keyframed motion");
    if (shot.aim !== "static") effects.add({ focused: "focus", pan: "pans", track: "tracking", zoom: "zooms" }[shot.aim]);
  }
  if (!changes.length) return;
  if (focus) effects.add("lens focus");
  return (risk || "Objects may move between these start times.") + " Check " + [...effects].join(", ")
    + " in Preview.\n\n" + changes.slice(0, 6).join("\n") + (changes.length > 6 ? "\n…" : "")
    + "\n\nReorder segments?";
}

export function setupTimeline(view, editTimeline, options, changed, report, instruments) {
  const mode = $("cinematicBehavior"), panel = $("advancedCamera"), overviewButton = $("cameraOverview");
  const list = $("shotTimeline"), scrub = $("shotScrub"), focus = $("cinematicFocus");
  const cards = new WeakMap();
  const toggleInsert = setupInsertion(list);
  const place = setupPlacement(), advanced = () => mode.value === "advanced";
  let actions, shots, plan, selected, time, editor, lastFrame, request, clock, startTime, label, targets;
  let showAll, drawingError, seeking;
  const compile = items => compileTimeline(items, startTime, $("cinematicRate").valueAsNumber || 1, clock.mission?.start);
  const cameraIndex = () => shots.indexOf(actions[selected]);
  const transport = setupCinematicClock($("cinematicMode"), () => startTime, (utc, playing) => {
    startTime = utc;
    seeking = !playing;
    const first = actions.indexOf(shots[0]);
    if (time || first !== selected) select(first, true, false);
    updatePlan();
    if (playing) $("cinematicStart").textContent = "Start · " + formatUtc(utc) + " UTC";
    if (!playing || drawingError) notify();
  });

  const studio = setupStudio({
    read() {
      const index = cameraIndex();
      return { shot: shots[index], number: index + 1, shots, targets, frame: lastFrame, map: !!view.system,
        time: index < 0 ? 0 : Math.max(0, Math.min(shots[index].duration, time - plan.cuts[index].start)) };
    },
    seek(local) {
      time = plan.cuts[cameraIndex()].start + local;
      updateTime();
      if (drawingError) notify();
    },
    select: index => { transport.pause(); select(actions.indexOf(shots[index])); },
    pause: () => transport.pause(), place, notify, report,
  });

  function setTargets(keys) {
    targets = new Map([...keys].map(id => [id, id === "subject" ? view.subject?.name || "ISS" : id]));
    const previous = focus.value;
    focus.replaceChildren(new Option("Centre of frame", ""));
    for (const [id, name] of targets) focus.add(new Option(name, id));
    if (targets.has(previous)) focus.value = previous;
  }

  // For an unpaired, trailing time action show the natural scene at that
  // instant. Never apply a pending jump to the outgoing camera.
  function draw(now, natural = false, state) {
    const settings = options();
    let cut = advanced() && cutAt(plan.cuts, time);
    // A key at the far right belongs to this shot even though the next
    // shot owns the exact cut in a full timeline preview or render.
    const selectedCut = advanced() && plan.cuts[cameraIndex()];
    if (cut && selectedCut && cut.shot !== selectedCut.shot && !natural &&
        Math.abs(time - selectedCut.start - selectedCut.shot.duration) < 1e-8) {
      cut = { ...selectedCut, index: cameraIndex(), time: selectedCut.shot.duration };
      settings.editTime = cut.startTime + cut.time * 1000 * cut.rate;
      settings.editRate = cut.rate;
    }
    if (advanced() && !state && actions[selected]?.type === "time" && time === plan.states.at(-1).start) {
      state = plan.states.at(-1);
      natural = true;
    }
    if (state) {
      settings.editTime = state.startTime;
      settings.editRate = state.rate;
    }
    if (!advanced()) {
      // A partially typed signed speed must not send an invalid date to
      // the renderer. Export and playback still require a complete value.
      settings.editTime = startTime;
      settings.editRate = settings.rate || 1;
      editor.draw(settings, 0, undefined, seeking);
      seeking = false;
      return;
    }
    const allCameras = showAll && !cut?.shot.tracks;
    settings.hideInstruments = natural || showAll || place.active || studio.pending;
    let frame, pose, poses;
    editor.draw(settings, state?.start ?? time, sample => {
      frame = sample;
      if (natural || !cut) return;
      if (allCameras || place.active)
        poses = shots.map((shot, i) => cameraPose(shot,
          i === cut.index ? cut.time : i < cut.index ? shot.duration : 0, frame));
      pose = place.active ? place.update(frame, now)
        : allCameras ? overview(poses, frame) : studio.pose(cut.shot, cut.time, frame);
      return pose;
    });
    displayOverlay(natural || showAll || place.active || studio.pending ? null : cut, settings, true);
    if (!frame) throw new Error("This view has no 3D camera.");
    lastFrame = frame;
    if (pose && !place.active) studio.draw(frame, pose, cut);
    if (poses) place.draw({ ...frame, ...pose }, poses, cut.index);
    else place.clear();
    return frame;
  }
  function tick(now) {
    try {
      draw(now);
      request = requestAnimationFrame(tick);
    } catch (error) {
      drawingError = error.message;
      changed();
    }
  }
  function notify(initial = false) {
    if (drawingError && editor) {
      drawingError = null;
      request = requestAnimationFrame(tick);
    }
    changed(initial);
  }
  function suspend() {
    // The last clock tick already set the time. Don't reconfigure a
    // half-switched editor before the new mode's fields are attached.
    transport.pause(false);
    cancelAnimationFrame(request);
    editor?.close();
    editor = null;
    place.clear();
  }
  function resume() {
    if (editor) return;
    drawingError = null;
    editor = editTimeline(mode.value);
    try {
      if (advanced()) setTargets(draw(performance.now(), true).targets.keys());
      request = requestAnimationFrame(tick);
    } catch (error) {
      suspend();
      mode.value = "simple";
      switchMode();
      report(error.message, true);
    }
  }

  function toggleOverview(value) {
    showAll = value;
    overviewButton.setAttribute("aria-pressed", value);
    overviewButton.textContent = value ? "Shot view" : "Overview";
    studio.toggle(value);
    if (!value) place.clear();
  }
  overviewButton.onclick = () => {
    toggleOverview(!showAll);
    if (drawingError) notify();
  };

  function updateTime() {
    scrub.max = plan.states.at(-1).start;
    scrub.value = time;
    $("shotReadout").value = seconds(time) + " / " + seconds(+scrub.max);
  }
  function updatePlan() {
    plan = compile(actions);
    let number = 0;
    for (let i = 0; i < list.children.length; i++) {
      const action = actions[i];
      if (action.type !== "time") number++;
      updateHeader(list.children[i], action, plan.states[i], number, clock.mission);
    }
    updateTime();
  }
  $("cinematicRate").addEventListener("input", updatePlan);

  function select(index, seek = true, announce = true) {
    selected = index;
    if (seek) time = plan.states[index]?.start ?? 0;
    const active = list.children[index];
    for (const card of list.children) {
      const on = card === active;
      card.classList.toggle("selected", on);
      card.querySelector(".segmentTitle").setAttribute("aria-pressed", on);
      for (const field of card.querySelectorAll("[data-role]")) {
        if (on) field.id = field.dataset.role;
        else field.removeAttribute("id");
      }
    }
    if (!shots.length) toggleOverview(false);
    scrub.hidden = overviewButton.disabled = $("saveScene").disabled = !shots.length;
    $("saveCamera").disabled = cameraIndex() < 0;
    updateTime();
    studio.sync();
    if (announce) notify();
  }
  function refresh(index, initial = false) {
    shots = actions.filter(action => action.type !== "time");
    // Preserve collapsed sections and unfinished fields when editing a
    // different segment. A new scene loads fresh action objects.
    list.replaceChildren(...actions.map((action, i) => {
      if (!cards.has(action)) cards.set(action, createCard(action, clock.mission, targets, !!view.system));
      const card = cards.get(action);
      card.dataset.index = i;
      card.querySelector('[data-command="earlier"]').disabled = i === 0;
      card.querySelector('[data-command="later"]').disabled = i === actions.length - 1;
      return card;
    }));
    updatePlan();
    select(index, true, false);
    notify(initial);
  }
  scrub.oninput = e => {
    e.stopPropagation();
    transport.pause();
    time = scrub.valueAsNumber;
    const index = actions.indexOf(cutAt(plan.cuts, time).shot);
    if (selected !== index) select(index, false);
    else {
      updateTime();
      studio.sync();
      if (drawingError) notify();
    }
  };

  function checkCut(before, after) {
    const { width, height } = options();
    const shot = before.shot;
    const keys = new Set([shot.aim === "focused" ? shot.focus : shot.target]);
    if (focus.value) keys.add(focus.value);
    try {
      const original = draw(performance.now(), true, before);
      const moved = draw(performance.now(), true, after);
      for (const key of keys) {
        const name = key === "subject" ? label : key;
        const a = framing(shot, original, key, width / height);
        const b = framing(shot, moved, key, width / height);
        if (!b) return name + " is unavailable at the new cut.";
        if (a?.centredInFrame && !b.centredInFrame)
          return "The centre of " + name + " falls outside the frame at the new cut.";
        if (a && (b.distance > a.distance * 2 || a.distance > b.distance * 2))
          return "The distance to " + name + " changes by more than a factor of two at the new cut.";
      }
    } catch {
      return "Couldn’t verify the camera targets at the new cut.";
    }
  }

  function reorder(from, to) {
    if (from === to || to < 0 || to >= actions.length) return;
    transport.pause();
    const next = actions.slice();
    next.splice(to, 0, ...next.splice(from, 1));
    const after = compile(next);
    const old = plan.cuts.find(cut => cut.shot === actions[from]);
    const risk = old && checkCut(old, after.cuts.find(cut => cut.shot === old.shot));
    const warning = retimingWarning(plan, after, focus.value, risk);
    if (warning && !confirm(warning)) return;
    actions = next;
    refresh(to);
  }
  enableDrag(list, reorder);

  function insert(index, action) {
    toggleInsert();
    actions.splice(index, 0, action);
    refresh(index);
    const card = list.children[index];
    card.querySelector(".segmentTitle").focus({ preventScroll: true });
    card.scrollIntoView({ block: "nearest" });
  }
  function add(index, type) {
    transport.pause();
    // states[index] already applies a time action at that index. A new
    // segment before it needs the clock at the end of the preceding ones.
    const state = compile(actions.slice(0, index)).states.at(-1);
    if (type === "time") {
      const value = Math.round(state.startTime);
      return insert(index, { type, operation: "utc", value: Number.isFinite(+new Date(value)) ? value : startTime });
    }
    const frame = draw(performance.now(), true, state);
    const key = frame.targets.has(view.body) ? view.body : frame.targets.keys().next().value;
    insert(index, newShot(frame, key));
  }
  $("addShot").onclick = () => add(actions.length, "camera");
  $("addTime").onclick = () => add(actions.length, "time");

  function startPlacement(pick) {
    toggleOverview(false);
    const shot = actions[selected], mounted = shot.type === "fixed";
    const frame = draw(performance.now(), true);
    if (shot.type !== "static" && !frame.targets.has(shot.target))
      return report("Choose an object available at the start of this shot.", true);
    const pose = cameraPose({ ...shot, tracks: undefined, aim: "static" }, 0, frame);
    place.begin(pose, mounted ? shot.target : null, pick, (result, anchor, manual) => {
      if (result) {
        const object = lastFrame.targets.get(shot.target);
        if (manual) {
          const length = result.position.distanceTo(pose.anchor);
          result.position.copy(anchor).addScaledVector(anchor.clone().sub(object.position).normalize(), length);
        }
        Object.assign(shot, placement(shot.type, result, object, anchor));
        updateCameraFields(list.children[selected], shot);
        studio.sync();
        notify();
      }
      place.clear();
      $("placeCamera").focus({ preventScroll: true });
    });
  }

  list.onclick = event => {
    const button = event.target.closest("button"), card = event.target.closest(".segment");
    if (!card || !button) return;
    transport.pause();
    const i = +card.dataset.index;
    switch (button.dataset.command) {
      case "insert": return toggleInsert(button);
      case "insertCamera": return add(i, "camera");
      case "insertTime": return add(i, "time");
      case "duplicate": return insert(i + 1, structuredClone(actions[i]));
      case "earlier": return reorder(i, i - 1);
      case "later": return reorder(i, i + 1);
      case "remove":
        actions.splice(i, 1);
        return refresh(Math.min(i, actions.length - 1));
      case "expand": return expand(card, card.querySelector(".segmentFields").hidden);
    }
    select(i);
    expand(card, true);
    if (button.dataset.role) startPlacement(button.dataset.role === "pickAnchor");
  };
  list.onfocusin = event => {
    const card = event.target.closest(".segment");
    if (!card || event.target.closest("button")) return;
    transport.pause();
    if (selected !== +card.dataset.index) select(+card.dataset.index);
  };
  list.oninput = e => {
    const input = e.target, card = input.closest(".segment");
    if (!card) return;
    e.stopPropagation();
    transport.pause();
    const i = +card.dataset.index, shot = actions[i], key = input.dataset.field;
    if (i !== selected) select(i, true, false);
    if (shot.type === "time") {
      editTime(card, shot, input, plan.states[i], clock.mission, clock.bounds);
    } else if (input.dataset.overlay != null) {
      editOverlay(card, shot, input);
    } else if (key === "type" || key === "target") {
      time = plan.states[i].start;
      const frame = draw(performance.now(), true);
      const type = key === "type" ? input.value : shot.type;
      const target = key === "target" ? input.value : shot.target;
      if (type !== "static" && !frame.targets.has(target)) {
        updateCameraFields(card, shot);
        return report("This object isn’t available at the start of this shot.", true);
      }
      const pose = shot.type === "static" || frame.targets.has(shot.target)
        ? cameraPose({ ...shot, tracks: undefined, aim: "static" }, 0, frame) : frame;
      shot[key] = input.value;
      const anchor = shot.type === "fixed" ? closestAnchor(frame, pose.position, shot.target) : null;
      Object.assign(shot, placement(shot.type, pose, frame.targets.get(shot.target), anchor));
      if (shot.type === "orbit" && (key === "type" || shot.aim === "focused")) {
        shot.aim = "focused";
        shot.focus = shot.target;
      }
      updateCameraFields(card, shot);
    } else if (key && input.validity.valid) {
      if (key === "duration" && shot.tracks) {
        const scale = input.valueAsNumber / shot.duration;
        for (const keys of Object.values(shot.tracks))
          for (const k of keys) k.time = Math.min(input.valueAsNumber, k.time * scale);
      }
      shot[key] = input.type === "number" ? input.value ? input.valueAsNumber : null : input.value;
      if (key === "aim") {
        if (shot.aim === "zoom") shot.endFov ??= Math.max(minFov, shot.fov / 2);
        updateCameraFields(card, shot);
      }
      if (key === "duration") time = plan.states[i].start;
    }
    updatePlan();
    if (key) studio.sync();
    notify();
  };

  function validate(onlyIndex) {
    if (drawingError) return drawingError;
    if (!advanced()) return;
    if (studio.pending) return "Finish or cancel the new mount before previewing or saving.";
    if (!shots.length) return "Add a camera movement to start the timeline.";
    if (onlyIndex == null && actions.at(-1)?.type === "time")
      return "Add a camera after the last time action to use it.";
    let number = 0;
    for (const [i, action] of actions.entries()) {
      const invalid = list.children[i].querySelector(":invalid");
      if (action.type === "time") {
        if (onlyIndex != null && number > onlyIndex) continue;
        if (!validTimeAction(action) || invalid)
          return invalid?.validationMessage || "Check time action " + (i + 1) + ".";
        continue;
      }
      number++;
      if (onlyIndex != null && number !== onlyIndex + 1) continue;
      if (action.aim === "zoom" && !action.tracks?.zoom && !validZoom(action))
        return action.fov <= minFov ? "Increase the starting field of view to zoom in on shot " + number + "."
          : "Set the end field of view below the starting angle for shot " + number + ".";
      if (!validShot(action) || invalid) return "Check the settings for shot " + number + ".";
      if (!action.tracks?.[action.aim] && ["pan", "track", "zoom"].includes(action.aim) && action.moveDuration > action.duration)
        return "Move time exceeds the duration of shot " + number + ".";
    }
  }

  const presets = setupPresets(kind => {
    const error = validate(kind === "camera" ? cameraIndex() : undefined);
    if (error) return report(error, true);
    if (kind === "camera") return { label, shot: actions[selected] };
    const { rate, exposure, bloom, dof, focusTarget, fps } = options();
    if (!rate) return report("Set a simulation speed to save this scene.", true);
    const problem = timingError(plan.cuts, clock.bounds, fps);
    if (problem) return report(problem, true);
    return { label, shots: actions, startTime, rate, exposure, bloom, dof, focusTarget, instruments: instruments.layout };
  }, entry => {
    transport.pause();
    const loaded = entry.kind === "scene" ? entry.shots : [entry.shot];
    // A scene can reopen at touchdown while the live clock is at launch.
    // Its vehicles are resolved at each cut in the restored timeline.
    const missing = key => !lastFrame.targets.has(key) &&
      !(entry.kind === "scene" && clock.mission?.id === "apollo11" && ["Eagle", "Columbia"].includes(key));
    if (loaded.some(s => s.type === "time" ? s.operation === "mission" && !clock.mission
        : s.type !== "static" && missing(s.target) || s.aim === "focused" && missing(s.focus)
          || [...motionTargets(s)].some(missing))
        || entry.focusTarget && missing(entry.focusTarget))
      return report("This preset needs a mission or object that isn’t available in this view.", true);
    if (entry.kind === "camera") {
      actions.push(entry.shot);
      refresh(actions.length - 1);
    } else {
      if (entry.startTime < clock.bounds.start || entry.startTime > clock.bounds.end)
        return report("This preset starts outside the active timeline.", true);
      const candidate = compileTimeline(loaded, entry.startTime, entry.rate, clock.mission?.start);
      const problem = timingError(candidate.cuts, clock.bounds, options().fps);
      if (problem) return report("Couldn’t load this scene. " + problem, true);
      if (shots.length && !confirm("Replace this timeline with “" + entry.name + "”?")) return;
      actions = entry.shots;
      startTime = entry.startTime;
      for (const key of ["Rate", "Exposure", "Bloom", "Dof"])
        $("cinematic" + key).value = entry[key.toLowerCase()];
      focus.value = entry.focusTarget || "";
      instruments.load(entry.instruments);
      transport.update();
      refresh(actions.findIndex(action => action.type !== "time"));
    }
    return true;
  }, report);

  function switchMode() {
    suspend();
    const active = advanced();
    toggleOverview(false);
    studio.enable(active);
    panel.hidden = overviewButton.hidden = !active;
    $("simpleDuration").hidden = $("cinematicDuration").disabled = active;
    plan = compile(actions);
    resume();
    if (!active) list.replaceChildren();
    else refresh(selected);
  }
  mode.oninput = switchMode;
  return {
    open(capture) {
      clock = capture;
      startTime = +clock.date;
      const map = !!view.system;
      label = map ? "Solar system" : view.subject?.name ?? "ISS";
      actions = [];
      selected = -1;
      time = 0;
      drawingError = lastFrame = null;
      studio.enable(false);
      toggleOverview(false);
      mode.value = "simple";
      panel.hidden = overviewButton.hidden = true;
      $("simpleDuration").hidden = $("cinematicDuration").disabled = false;
      const auto = mode.querySelector('[value="auto"]');
      const hint = $("cinematicAutoHint");
      auto.disabled = !clock.mission;
      hint.hidden = !auto.disabled;
      if (auto.disabled) mode.setAttribute("aria-describedby", hint.id);
      else mode.removeAttribute("aria-describedby");
      $("cinematicMode").classList.toggle("scaledMap", map);
      $("cinematicMapHint").hidden = !map;
      focus.value = "";
      const aircraft = ["spirit", "wrightFlyer", "sr71"].includes(view.subject?.mission?.id);
      const sky = ["Earth", "Moon", "Sun"];
      setTargets(map ? systemBodies : view.navigatingEarth ? sky
        : view.body ? [view.body, ...Object.keys(pickFrame().sky.bodies ?? {})]
        : aircraft ? ["subject"] : ["subject", ...sky]);
      presets(map ? "map" : JSON.stringify([view.body, view.subject?.id ?? label, view.mode]));
      transport.open(clock);
      refresh(-1, true);
      resume();
    },
    get shots() { return advanced() ? shots : undefined; },
    get cuts() { return advanced() ? plan.cuts : undefined; },
    get selectedIndex() { return cameraIndex(); },
    get startTime() { return startTime; },
    get placing() { return place.active; },
    updateOutput: studio.updateOutput,
    cancelPlacement: place.cancel,
    toggleClock: transport.toggle,
    pauseClock: transport.pause,
    close() { toggleInsert(); transport.close(); suspend(); },
    suspend, resume, validate,
  };
}
