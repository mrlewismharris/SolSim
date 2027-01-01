import {
  Camera, ChevronDown, ChevronRight, Crosshair, Diamond, Globe2, Link, Lock, Orbit, Plus, Rocket,
  Spline, Timer, createElement,
} from "lucide";
import { atTime, curves, properties, round } from "./cinematic-keys.js";
import { sampleKeys } from "../camera/cinematic-motion.mjs";
import { seconds } from "./cinematic-cards.js";

export function element(tag, cls, ...children) {
  const el = document.createElement(tag);
  el.className = cls;
  el.append(...children);
  return el;
}
export function button(title, icon, text = "", cls = "") {
  const el = element("button", cls);
  el.type = "button";
  el.title = el.ariaLabel = title;
  if (icon) el.append(createElement(icon, { "aria-hidden": "true" }));
  if (text) el.append(text);
  return el;
}
export function targetName(id, targets, fallback = "Free camera") {
  return id ? targets.get(id) ?? id : fallback;
}
export function badge(id, targets, fallback) {
  const name = targetName(id, targets, fallback);
  const icon = id === "Earth" || id === "Moon" ? element("i", "studio" + id)
    : createElement(!id ? Camera : id === "subject" || id === "Columbia" || id === "Eagle" ? Rocket : Globe2);
  return element("span", "objectBadge", icon, element("span", "", name));
}

function drawGraph(root, prop, start, end, duration, change) {
  const graph = element("div", "motionGraph");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("preserveAspectRatio", "none");
  const handles = [0, 1].map(i => button(i ? "Incoming curve handle" : "Outgoing curve handle", null, "", "curveHandle"));
  function draw() {
    const [x1,y1,x2,y2] = end.curve ?? curves[end.ease] ?? curves.linear;
    svg.innerHTML = '<path class="curveGuides" d="M0 100 L' + x1*100 + ' ' + (1-y1)*100 +
      ' M100 0 L' + x2*100 + ' ' + (1-y2)*100 + '"/><path d="M0 100 C' + x1*100 + ' ' +
      (1-y1)*100 + ' ' + x2*100 + ' ' + (1-y2)*100 + ' 100 0"/>';
    for (const [i, handle] of handles.entries()) {
      handle.style.left = (i ? x2 : x1) * 100 + "%";
      handle.style.top = (1 - (i ? y2 : y1)) * 100 + "%";
    }
  }
  for (const [i, handle] of handles.entries()) {
    const move = (x, y) => {
      const values = end.curve ?? [...(curves[end.ease] ?? curves.linear)];
      const clamp = v => round(Math.max(0, Math.min(1, v)));
      values[2*i] = clamp(x);
      values[2*i+1] = clamp(y);
      end.curve = values;
      end.ease = "custom";
      draw();
      change();
    };
    handle.onpointerdown = event => handle.setPointerCapture(event.pointerId);
    handle.onpointermove = e => {
      if (!handle.hasPointerCapture(e.pointerId)) return;
      const rect = graph.getBoundingClientRect();
      move((e.clientX - rect.x) / rect.width, 1 - (e.clientY - rect.y) / rect.height);
    };
    handle.onkeydown = e => {
      if (!e.key.startsWith("Arrow")) return;
      e.preventDefault();
      const c = end.curve ?? curves[end.ease] ?? curves.linear;
      move(c[2*i] + .02*((e.key === "ArrowRight") - (e.key === "ArrowLeft")),
        c[2*i+1] + .02*((e.key === "ArrowUp") - (e.key === "ArrowDown")));
    };
  }
  draw();
  graph.style.left = start.time / duration * 100 + "%";
  graph.style.width = (end.time - start.time) / duration * 100 + "%";
  graph.append(svg, ...handles);
  root.append(element("div", "trackRow graphRow " + (prop === "aim" ? "aimTrack" : prop), element("span", "graphTitle", createElement(Spline), "Easing"),
    element("div", "graphGrid", graph)));
}

function valueLabel(prop, keys, time, map) {
  if (!keys) return "";
  const v = sampleKeys(keys, time), coords = [round(v.x ?? 0), round(v.y ?? 0)];
  if (prop === "zoom") return round(v.amount) + "×";
  if (prop === "orbit") coords.push(round(v.z));
  return coords.join(", ") + (prop === "track" ? map ? " u" : " m" : "°");
}

// The shot ruler uses local seconds. The transport above it spans all cuts.
export function renderTracks(root, state, actions) {
  const { shot, targets, time, number, prop, key, expanded, more, graph, map } = state;
  const { seek, inspect, insert } = actions;
  root.replaceChildren();
  if (!shot) {
    const empty = element("div", "emptyRail", createElement(Camera),
      element("strong", "", "Add a camera to edit its keyframes"));
    const add = button("Add camera", Plus, "Add camera", "solid");
    add.onclick = () => document.getElementById("addShot").click();
    empty.append(add);
    root.append(empty);
    return;
  }
  const { duration, tracks = {} } = shot;
  const pct = t => t / duration * 100 + "%";
  root.style.setProperty("--head", pct(time));
  const position = (e, box) => round(Math.max(0, Math.min(1, (e.clientX - box.x) / box.width)) * duration);
  const ruler = element("div", "shotRuler");
  function scrub(e) {
    if (e.button || !e.isPrimary) return;
    const box = ruler.getBoundingClientRect();
    root.setPointerCapture(e.pointerId);
    const drag = ev => seek(position(ev, box));
    drag(e);
    root.onpointermove = drag;
    root.onlostpointercapture = () => { root.onpointermove = null; };
  }
  ruler.onpointerdown = scrub;
  const count = innerWidth < 650 ? 4 : 8;
  const unit = 10 ** Math.floor(Math.log10(duration / count));
  const step = [1, 2, 2.5, 5, 10].find(v => v * unit >= duration / count) * unit;
  for (let t = 0; t < duration - step * .55; t += step) {
    const mark = element("span", "", round(t) + "s");
    mark.style.left = pct(t);
    ruler.append(mark);
  }
  ruler.append(element("span", "lastTick", round(duration) + "s"));
  root.append(element("div", "trackRow rulerRow", element("strong", "", "Shot timeline"), ruler));
  const camera = button(expanded ? "Collapse camera properties" : "Expand camera properties",
    expanded ? ChevronDown : ChevronRight, "Camera", "trackLabel");
  camera.ariaExpanded = String(expanded);
  camera.onclick = actions.expand;
  const mount = tracks.mount;
  const from = mount?.[0].target ?? (shot.type === "static" ? "" : shot.target);
  const last = mount?.at(-1).target;
  const title = targetName(from, targets, "Static") + (last != null && from !== last ? " to " + targetName(last, targets) : "");
  const clip = button("Edit shot settings and duration", Camera, String(number).padStart(2, "0") + "    " + title, "cameraClip");
  clip.onclick = () => inspect(null);
  clip.append(element("small", "", seconds(duration)));
  root.append(element("div", "trackRow", camera, clip));
  if (expanded) for (const [name, label] of Object.entries(properties)) {
    const mounted = name === "mount", aim = name === "aim", object = mounted || aim;
    if (!object && !more) continue;
    const keys = tracks[name], chosen = name === prop;
    const locked = mounted && (!keys || shot.mountLocked);
    const active = locked ? keys?.[0] : atTime(keys, time);
    const left = element("div", "trackControls");
    const edit = button("Edit " + label, mounted ? Link : aim ? Crosshair : Timer, label, "trackLabel");
    edit.onclick = () => inspect(name, active);
    left.append(edit);
    if (!object) edit.append(element("small", "", valueLabel(name, keys, time, map)));
    const add = button(locked ? "Animate mount" : (active ? "Edit " : "Add ") + label + " keyframe",
      locked ? Lock : Diamond, "", "addMotionKey");
    add.dataset.key = name;
    add.classList.toggle("filled", !!active);
    add.onclick = () => locked || !active ? insert(name) : inspect(name, active);
    left.append(add);
    const lane = element("div", "trackLane");
    lane.onpointerdown = e => { if (!e.target.closest("button")) scrub(e); };
    if (object) {
      const target = keys?.[0].target ?? (aim ? shot.aim === "focused" ? shot.focus : "" : from);
      lane.append(badge(target, targets, aim ? "Camera direction" : "Free camera"));
    }
    for (const [i, k] of (keys ?? []).entries()) {
      if (locked) break;
      const prior = keys[i-1];
      if (prior && k.ease !== "cut") {
        const span = k.time - prior.time;
        const action = mounted ? "Move" : aim ? "Turn" : label;
        const interval = button("Edit " + action + " transition · " + seconds(span), object ? Spline : null, "", "keyInterval");
        if (object) interval.append(element("span", "intervalTime",
          element("span", "intervalAction", action + " · "), seconds(span)));
        interval.style.left = pct(prior.time);
        interval.style.width = pct(span);
        interval.classList.toggle("selected", chosen && key === k);
        interval.onclick = () => inspect(name, k, true);
        lane.append(interval);
      }
      if (object && i === keys.length - 1 && i > 0 && k.time < duration * .92) {
        const dest = badge(k.target, targets, aim ? "Camera direction" : "Free camera");
        dest.style.left = pct(k.time);
        dest.style.maxWidth = pct(duration - k.time);
        lane.append(dest);
      }
      const keyButton = button(label + " at " + seconds(k.time) +
        (k.target ? " · " + targetName(k.target, targets) : ""), null, "", "motionKey");
      keyButton.style.left = pct(k.time);
      keyButton.ariaPressed = String(chosen && key === k);
      keyButton.dataset.index = i;
      keyButton.onpointerdown = e => {
        if (e.button || !e.isPrimary) return;
        const box = lane.getBoundingClientRect(), start = e.clientX;
        keyButton.setPointerCapture(e.pointerId);
        keyButton.onpointermove = ev => {
          if (!keyButton.hasPointerCapture(ev.pointerId) || Math.abs(start - ev.clientX) < 2) return;
          const t = position(ev, box);
          if (t <= prior?.time || t >= keys[i+1]?.time) return;
          k.time = t;
          keyButton.style.left = pct(t);
          for (const [j, segment] of [...lane.querySelectorAll(".keyInterval")].entries()) {
            const end = keys.slice(1).filter(a => a.ease !== "cut")[j];
            const begin = keys[keys.indexOf(end) - 1];
            segment.style.left = pct(begin.time);
            segment.style.width = pct(end.time - begin.time);
          }
          actions.drag(t);
        };
        keyButton.onlostpointercapture = () => inspect(name, k);
      };
      keyButton.onclick = e => { if (!e.detail) inspect(name, k); };
      lane.append(keyButton);
    }
    const row = element("div", "trackRow " + (aim ? "aimTrack" : name) + (chosen ? " chosen" : ""), left, lane);
    row.dataset.track = name;
    root.append(row);
    if (chosen && graph && keys?.indexOf(key) > 0 && key.ease !== "cut")
      drawGraph(root, name, keys[keys.indexOf(key)-1], key, duration, actions.curve);
  }
  if (expanded) {
    const toggle = button(more ? "Hide additional camera properties" : "Show additional camera properties",
      more ? ChevronDown : ChevronRight, "More properties", "trackLabel");
    toggle.ariaExpanded = String(more);
    toggle.id = "moreCameraProperties";
    toggle.onclick = actions.more;
    const holder = element("div", "trackRow", toggle);
    root.insertBefore(holder, root.querySelector('[data-track="orbit"]'));
  }
  const playhead = element("div", "railPlayhead");
  playhead.style.left = pct(time);
  root.append(element("div", "railGuide", playhead));
}
