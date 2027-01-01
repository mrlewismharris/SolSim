import {
  ArrowLeft, ChevronLeft, ChevronRight, Crosshair, Diamond, Lock, Plus, Spline, Trash2,
} from "lucide";
import {
  baseAim, changeRotation, coordinates, current, curves, newKey, next, previous, properties,
  round, surface,
} from "./cinematic-keys.js";
import { badge, button, element, targetName } from "./cinematic-tracks.js";
import { seconds } from "./cinematic-cards.js";

function number(label, value, update, min, max) {
  const input = element("input", "");
  input.type = "number";
  input.step = "any";
  if (min != null) input.min = min;
  if (max != null) input.max = max;
  input.required = true;
  input.title = label;
  input.value = +value.toPrecision(10);
  input.oninput = () => {
    if (!input.validity.valid) return;
    value = input.valueAsNumber;
    update(value);
  };
  input.onblur = () => { if (!input.validity.valid) input.value = value; };
  return element("label", "keyField", label, input);
}

function choice(label, options, value, change) {
  const select = element("select", "");
  select.title = label;
  for (const [key, name] of options) {
    const option = new Option(name, key);
    option.title = name;
    select.add(option);
  }
  select.value = value;
  select.oninput = () => change(select.value);
  return element("label", "keyField", label, select);
}

function check(label, checked, update) {
  const input = element("input", "");
  input.type = "checkbox";
  input.title = label;
  input.checked = checked;
  input.oninput = () => update(input.checked);
  return element("label", "keyCheck", input, label);
}

function objectField(label, targets, target, fallback, assign, pick) {
  const items = [...targets];
  if (fallback) items.unshift(["", fallback]);
  const select = choice(label, items, target, assign);
  const crosshair = button("Pick " + label.toLowerCase() + " in viewer", Crosshair);
  crosshair.onclick = () => pick(assign);
  return element("div", "keyLine", select, crosshair);
}

function mountFields(root, state, key, actions) {
  const { frame, map, targets } = state;
  const id = key.target, target = frame.targets.get(id);
  if (id && !target) return root.append(element("p", "", "This object is unavailable at this scene time."));
  const { commit, place } = actions;
  const name = targetName(id, targets);
  const distance = map ? "units" : "m";
  if (target?.landed) root.append(element("p", "", "Apollo 11 · Landed"));
  if (target && !target.vehicle) {
    const [lat, lon, height] = coordinates(key, target);
    const scale = map ? 1 : 1000;
    const values = [lat, lon, height / scale];
    function update(i, value) {
      values[i] = value;
      surface(key, target, values[0], values[1], values[2] * scale);
      commit();
    }
    root.append(element("div", "keyLine",
      number("Latitude (°)", round(lat), v => update(0,v), -90,90),
      number("Longitude (°)", round(lon), v => update(1,v), -180,180)),
      number(map ? "Altitude (units)" : "Altitude (km)", round(values[2]), v => update(2,v), 0));
  } else {
    if (target) {
      const anchors = new Map([["Model origin", [0,0,0]]]);
      if (target.eagle) {
        anchors.set("Descent stage", [0,-1.5,0]);
        anchors.set("Ascent stage", [0,1.5,0]);
      }
      const label = key.label ?? "Picked point";
      if (!anchors.has(label)) anchors.set(label, key.anchor);
      root.append(choice("Anchor", [...anchors.keys()].map(name => [name,name]), label, name => {
        key.label = name;
        key.anchor = [...anchors.get(name)];
        commit(true);
      }));
    }
    root.append(element("span", "keyCaption", (id ? key.rotate ? "Local offset" : "World offset" : "World position") + " (" + distance + ")"),
      element("div", "keyLine", ...key.offset.map((n,i) => number("XYZ"[i], n, value => {
        key.offset[i] = value;
        commit();
      }))));
  }
  if (id) root.append(check("Rotate with " + name, key.rotate, rotate => {
    changeRotation(key, target, rotate);
    commit(true);
  }));
  const adjust = button("Place this camera in 3D", null, "Place camera");
  adjust.onclick = () => place(key, false);
  const row = element("div", "keyLine", adjust);
  if (id) {
    const pick = button("Choose a point on " + name, Crosshair, target.vehicle ? "Pick anchor" : "Pick on globe");
    pick.onclick = () => place(key, true);
    row.append(pick);
  }
  root.append(row);
}

function editTransition(root, state, start, key, actions) {
  const { shot, prop } = state;
  const isMount = prop === "mount", { commit } = actions;
  const name = isMount ? "Move" : prop === "aim" ? "Turn" : "Animate";
  const cut = key.ease === "cut";
  const style = element("div", "keyLine keyToggle");
  for (const option of ["Cut", name]) {
    const control = button(option, null, option);
    control.ariaPressed = String(cut === (option === "Cut"));
    control.onclick = () => {
      key.ease = option === "Cut" ? "cut" : "ease-in-out";
      delete key.curve;
      commit(true);
    };
    style.append(control);
  }
  root.append(style);
  if (cut) return;
  const earlier = previous(shot.tracks[prop], start.time);
  const duration = number("Duration (s)", round(key.time - start.time), value => {
    start.time = key.time - value;
    commit();
  }, .00001, key.time - (earlier ? earlier.time + .00001 : 0));
  const easing = choice("Easing", [["linear","Linear"],["ease-in","Ease in"],["ease-out","Ease out"],
    ["ease-in-out","Ease in-out"],["custom","Custom"]], key.ease || "linear", ease => {
    if (ease === "custom") key.curve = [...(curves[key.ease] ?? curves["ease-in-out"])];
    else delete key.curve;
    state.graph = ease === "custom";
    key.ease = ease;
    commit(true);
  });
  easing.lastChild.id = "motionEasing";
  root.append(element("div", "keyLine", duration, easing));
  if (isMount) {
    const row = element("div", "keyLine", choice("Path", [["line","Straight"],["arc","Custom arc"]],
      key.arc ? "arc" : "line", value => {
        key.arc = value === "line" ? 0 : .12;
        commit(true);
      }));
    if (key.arc) row.append(number("Bend (%)", key.arc*100, value => {
      key.arc = value / 100;
      commit();
    }, -100, 100));
    root.append(row);
    if (state.frame.targets.get(key.target)?.vehicle)
      root.append(check("Slow down near the vehicle", !!key.approach, on => {
        key.approach = on;
        commit();
      }));
  }
  const graph = button("Edit easing on the timeline", Spline, state.graph ? "Hide curve" : "Edit curve");
  graph.ariaPressed = String(!!state.graph);
  graph.onclick = () => {
    state.graph = !state.graph;
    actions.refresh();
  };
  root.append(graph);
}

function numericFields(root, state, key, actions) {
  const { prop, map, targets } = state, { commit, pick } = actions;
  const units = map ? "units" : "m";
  const edit = (label, field) => number(label, key[field] ?? 0, value => { key[field] = value; commit(); });
  const target = id => { key.target = id; commit(true); };
  if (prop === "zoom") {
    const field = number("Amount (×)", key.amount, value => {
      key.amount = value;
      slider.value = value;
      commit();
    }, .01);
    const slider = element("input", "");
    slider.type = "range";
    slider.title = slider.ariaLabel = "Zoom amount";
    slider.min = .01;
    slider.max = Math.max(5, key.amount);
    slider.step = .01;
    slider.value = key.amount;
    slider.oninput = () => {
      field.lastChild.value = slider.value;
      field.lastChild.oninput();
    };
    root.append(element("div", "keyLine", field, slider),
      objectField("Framing", targets, key.target, "Use current aim", target, pick),
      element("p", "", "Lens focus controls sharpness. Set it separately under Lens."));
  } else if (prop === "orbit") {
    root.append(objectField("Rotate around", targets, key.target, null, target, pick),
      element("div", "keyLine", ...["x","y","z"].map(axis => edit(axis.toUpperCase() + " (°)", axis))),
      edit("Radius change (" + units + ")", "radius"));
  } else if (prop === "track") {
    root.append(element("div", "keyLine", edit("Right (" + units + ")", "x"), edit("Up (" + units + ")", "y")));
  } else root.append(element("div", "keyLine", edit("Pan (°)", "x"), edit("Tilt (°)", "y")));
}

function chooseMount(root, state, actions) {
  const search = element("input", "");
  search.type = "search";
  search.title = search.placeholder = "Search objects";
  const list = element("div", "mountResults");
  function filter() {
    list.replaceChildren();
    for (const [id, name] of [...state.targets, ["","Free camera"]]) {
      const obj = state.frame.targets.get(id);
      const caption = obj?.eagle ? "Apollo 11 · " + (obj.landed ? "Landed" : "Lunar module")
        : !id ? "World position" : obj?.vehicle ? "Vehicle" : "Surface anchor";
      if (!(name + " " + caption).toLowerCase().includes(search.value.toLowerCase().trim())) continue;
      const row = button("Mount on " + name, null);
      row.dataset.mount = id;
      row.append(badge(id, state.targets), element("small", "", caption));
      row.onclick = () => actions.propose(id);
      list.append(row);
    }
    if (!list.childElementCount) list.append(element("p", "", "No objects match this search."));
  }
  search.oninput = filter;
  filter();
  const pick = button("Pick a mount in the viewer", Crosshair, "Pick in viewer");
  pick.onclick = () => actions.pick(actions.propose);
  const cancel = button("Cancel choosing mount", ArrowLeft, "Cancel");
  cancel.onclick = actions.cancel;
  root.append(search, list, element("div", "keyLine", cancel, pick));
  search.focus({ preventScroll: true });
}

export function renderInspector(root, state, actions) {
  const { shot, prop, targets, time, draft, frame, choosing, transition } = state;
  const { commit, insert, inspect, pick } = actions;
  root.replaceChildren();
  root.hidden = !shot || !prop;
  if (root.hidden) return;
  root.className = "motionInspector " + (prop === "aim" ? "aimTrack" : prop);
  const mount = prop === "mount", aim = prop === "aim";
  const keys = shot.tracks?.[prop], locked = mount && (!keys || shot.mountLocked);
  const key = draft ?? state.key;
  const nav = element("div", "keyNav", element("strong", "", choosing ? "Add mount" : draft ? "Place mount" :
    transition ? mount ? "Mount move" : aim ? "Aim transition" : properties[prop] : properties[prop]));
  root.append(nav);
  if (choosing) return chooseMount(root, state, actions);
  if (draft) {
    nav.append(seconds(draft.time));
    root.append(objectField("Mounted on", targets, draft.target, "Free camera", actions.propose, pick));
    mountFields(root, state, draft, actions);
    const aim = current(shot.tracks?.aim, time) ?? baseAim(shot);
    root.append(element("div", "keyLine", "Current aim", badge(aim.target, targets, "Camera direction")));
    const cancel = button("Cancel mount", null, "Cancel");
    cancel.onclick = actions.cancel;
    const ok = button("Continue to aim choices", null, "Continue", "solid");
    ok.id = "continueMount";
    ok.onclick = actions.prompt;
    root.append(element("div", "keyLine", cancel, ok));
    return;
  }
  if (!locked) {
    for (const [label, icon, dest] of [["Previous", ChevronLeft, previous(keys,time)], ["Next", ChevronRight,next(keys,time)]]) {
      const control = button(label + " keyframe", icon);
      control.disabled = !dest;
      control.onclick = () => inspect(prop,dest);
      nav.append(control);
    }
    const add = button(key ? "Remove this keyframe" : "Add keyframe", key ? Trash2 : Diamond);
    add.id = "editMotionKey";
    add.onclick = () => key ? actions.remove() : insert(prop);
    nav.insertBefore(add, nav.lastChild);
  }
  if (locked) {
    const animate = button("Animate mount", Diamond, "Animate mount", "animateMount");
    animate.id = "animateMount";
    animate.onclick = () => insert("mount");
    root.append(animate);
  }
  if (!key && !locked) {
    const add = button("Add keyframe at playhead", Plus, (mount ? "Add mount" : "Add keyframe") + " at " + seconds(time), "solid");
    add.onclick = () => insert(prop);
    root.append(add);
    if (!aim) {
      root.append(element("p", "", "Move the playhead and add a keyframe, or select an existing diamond to edit its value."));
      return;
    }
  }
  const k = key ?? newKey(shot, prop, time, frame);
  const prior = previous(keys, k.time), later = next(keys, k.time);
  if (key && !locked) {
    const clock = number("Keyframe (s)", round(k.time), value => {
      k.time = value;
      actions.drag(value);
      actions.rail();
    }, prior ? prior.time + .00001 : 0, later ? later.time - .00001 : shot.duration);
    clock.lastChild.onchange = () => inspect(prop, k, transition);
    const row = element("div", "keyLine", clock);
    if (prior) {
      const toggle = button("Switch property and transition settings", Spline, transition ? "Value" : "Transition");
      toggle.onclick = () => inspect(prop, k, !transition);
      row.append(toggle);
    }
    root.append(row);
  }
  if (transition && prior) {
    if (mount || aim) root.append(element("div", "keyLine", badge(prior.target,targets,aim ? "Camera direction" : "Free camera"),
      "→",badge(k.target,targets,aim ? "Camera direction" : "Free camera")));
    editTransition(root,state,prior,k,actions);
  } else if (mount) {
    root.append(objectField("Mount to", targets, k.target, "Free camera", actions.propose, pick));
    if (key) mountFields(root, state, k, actions);
    if (!key && k.target) {
      const save = button("Edit fixed mount", Lock, "Set fixed mount");
      save.onclick = () => actions.propose(k.target);
      root.append(save);
    }
  } else if (aim) {
    root.append(objectField("Target", targets, k.target, "Camera direction", target => {
      delete k.bearing;
      k.target = target;
      actions.setAim(k);
    }, pick));
    if (k.target && key) root.append(check("Follow " + targetName(k.target, targets), !k.bearing, on => {
      if (on) delete k.bearing;
      else k.bearing = actions.bearing(k);
      commit();
    }));
  } else numericFields(root,state,k,actions);
  if (key && !locked && !transition && prior)
    root.append(element("p", "", "Select the interval between diamonds to edit timing and easing."));
  if (keys && !draft) {
    const clear = button("Remove " + properties[prop] + " track and restore shot settings", Trash2,
      locked ? "Remove mount" : "Reset track", "resetTrack");
    clear.onclick = () => actions.remove(true);
    root.append(clear);
  }
}
