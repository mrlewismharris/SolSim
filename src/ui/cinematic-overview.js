import { Box3, Euler, Matrix4, Vector3 } from "three";
import { Crosshair, Maximize, Minus, Play, Plus, createElement } from "lucide";
import { cameraPose } from "../camera/cinematic.mjs";
import { keyProgress, motionTargets, mountPath } from "../camera/cinematic-motion.mjs";
import "../styles/cinematic-overview.css";

const amber = "#ffcf36", cyan = "#1ce9f5", ink = "#04101c";
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const seconds = value => +value.toFixed(3) + " s";
const icon = shape => createElement(shape, { "aria-hidden": "true" });

// Sample in the current simulation frame. The edit is a schematic of the
// relative camera movement, independent of the simulation clock and scale.
function trajectory(shot, frame) {
  const mounts = shot.tracks?.mount ?? [];
  const times = new Set([0, shot.duration]), cuts = new Set(), handles = [];
  for (const keys of Object.values(shot.tracks ?? {})) {
    for (const key of keys) {
      times.add(key.time);
      if (key.ease === "cut") cuts.add(key.time);
    }
  }
  for (let i = 1; i < mounts.length; i++) {
    const from = mounts[i - 1], to = mounts[i];
    if (to.ease === "cut") continue;
    // An asymmetric ease puts the spatial midpoint off the temporal midpoint.
    let low = 0, high = 1;
    for (let j = 0; j < 16; j++) {
      const t = (low + high) / 2;
      if (keyProgress(to, t) < .5) low = t;
      else high = t;
    }
    const time = from.time + (to.time - from.time) * (low + high) / 2;
    const point = arc => mountPath(from, { ...to, arc }, .5, frame).position;
    const delta = point(1).sub(point(0));
    times.add(time);
    if (delta.lengthSq()) handles.push({ from, to, time, delta });
  }

  const path = [], markers = new Map();
  let previous = 0;
  for (const time of [...times].sort((a, b) => a - b)) {
    const count = Math.max(3, Math.ceil((time - previous) / shot.duration * 96));
    if (time > previous) {
      for (let i = 1; i < count; i++) {
        const t = previous + (time - previous) * i / count;
        path.push({ time: t, position: cameraPose(shot, t, frame).position });
      }
    }
    const position = cameraPose(shot, time, frame).position;
    markers.set(time, position);
    path.push({ time, position, cut: cuts.has(time) });
    previous = time;
  }
  return { mounts, handles, path, markers };
}

// Align the initial view with the move and its bend plane. Keep the same
// world-to-screen transform throughout a drag, including the zoom factor.
function projection(route, objects, width, height, view) {
  const points = route.path.map(p => p.position);
  const origin = points[0], end = points.at(-1);
  const extent = new Box3().setFromPoints(points).getSize(new Vector3()).length();
  for (const object of objects.values()) {
    if (!extent || object.position.distanceTo(origin) < extent * 3) points.push(object.position);
  }
  let x = end.clone().sub(origin);
  if (x.length() < extent * .1 || !x.lengthSq()) {
    for (const p of points) {
      if (p.distanceToSquared(origin) > x.lengthSq()) x.subVectors(p, origin);
    }
  }
  if (!x.lengthSq()) x.set(1, 0, 0);
  x.normalize();
  const y = route.handles[0]?.delta.clone().normalize() ?? new Vector3(0, 1, 0);
  if (Math.abs(x.dot(y)) > .999) y.set(0, 0, 1);
  if (Math.abs(x.dot(y)) > .999) y.set(0, 1, 0);
  y.projectOnPlane(x).normalize();
  const rotation = new Matrix4().makeBasis(x, y, x.clone().cross(y)).transpose();
  const local = v => v.clone().sub(origin).applyMatrix4(rotation);
  const box = new Box3().setFromPoints(points.map(local));
  const size = box.getSize(new Vector3()), centre = box.getCenter(new Vector3());
  const span = Math.max(1e-8, size.length());
  const scale = Math.min(width * .66 / span, height * .56 / Math.max(size.y, size.z, span * .24)) * view.zoom;
  const angles = new Euler(view.pitch, view.yaw, 0, "YXZ");
  const project = p => {
    const v = local(p).sub(centre).applyEuler(angles).multiplyScalar(scale);
    return { x: width / 2 + v.x, y: height * .5 - v.y, z: v.z };
  };
  return { project, scale, direction: v => v.applyMatrix4(rotation).applyEuler(angles) };
}

function line(ctx, a, b, colour, width = 1) {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke();
}

function circle(ctx, p, radius, fill, stroke, width = 1.5) {
  ctx.beginPath();
  ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke();
}

function arrow(ctx, path, handle, project) {
  const index = path.findIndex(p => p.time > handle.time + (handle.to.time - handle.time) * .3);
  if (index < 1 || path[index].time >= handle.to.time) return;
  const p = project(path[index].position), prev = project(path[index - 1].position);
  if (Math.hypot(p.x - prev.x, p.y - prev.y) < 3) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.atan2(p.y - prev.y, p.x - prev.x));
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-5, -5);
  ctx.lineTo(-5, 5);
  ctx.fillStyle = amber;
  ctx.fill();
  ctx.restore();
}

function label(ctx, text, x, y, colour, width, height) {
  const half = Math.min(80, ctx.measureText(text).width / 2 + 8);
  x = clamp(x, half + 4, width - half - 4);
  y = clamp(y, 15, height - 15);
  ctx.beginPath();
  ctx.roundRect(x - half, y - 10, half * 2, 20, 5);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1;
  ctx.fillStyle = "#000916ed";
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y, half * 2 - 10);
}

function backdrop(ctx, width, height, direction) {
  ctx.fillStyle = "#d6e7f2";
  for (let i = 1; i <= width / 3; i++) {
    ctx.globalAlpha = .16 + (i * .618 % .75);
    ctx.fillRect(width * (i * .31983 % 1), height * (i * i * .53923 % .77), 1.1, 1.1);
  }
  ctx.globalAlpha = 1;
  const start = height * .62;
  ctx.beginPath();
  for (let i = -28; i <= 28; i++) {
    ctx.moveTo(width / 2 + i * width / 54, start);
    ctx.lineTo(width / 2 + i * width / 12, height);
  }
  for (let i = 0; i < 14; i++) {
    const y = start + (height - start) * (i / 14) ** 1.85;
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  const fade = ctx.createLinearGradient(0, start, 0, height);
  fade.addColorStop(0, "#6da3d200");
  fade.addColorStop(1, "#6da3d244");
  ctx.strokeStyle = fade;
  ctx.lineWidth = 1;
  ctx.stroke();

  if (width < 460 || height < 190) return;
  const axes = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)];
  const o = { x: 50, y: height - 44 };
  axes.forEach((v, i) => {
    const axis = direction(v), colour = ["#ff776b", "#91ee83", "#6fbfff"][i];
    line(ctx, o, { x: o.x + axis.x * 25, y: o.y - axis.y * 25 }, colour, 1.8);
    ctx.fillStyle = colour;
    ctx.fillText("XYZ"[i], o.x + axis.x * 34, o.y - axis.y * 34);
  });
}

const photos = new Map();
function body(ctx, id, p, r) {
  const source = { Earth: "/learn/earth/marble.webp", Moon: "/learn/moon/full.webp" }[id];
  if (source && !photos.has(id)) {
    const image = new Image();
    image.src = source;
    photos.set(id, image);
  }
  ctx.save();
  ctx.shadowBlur = 18;
  ctx.shadowColor = id === "Earth" ? "#238bff" : "#93c7ff66";
  circle(ctx, p, r, id === "Sun" ? "#ffb22c" : "#6188ac", "#cbecff");
  ctx.shadowBlur = 0;
  ctx.clip();
  const photo = photos.get(id);
  if (photo?.naturalWidth) {
    const d = r * (id === "Earth" ? 1.07 : 1.01);
    ctx.drawImage(photo, p.x - d, p.y - d, d * 2, d * 2);
  }
  const shade = ctx.createRadialGradient(p.x - r * .6, p.y - r * .5, 0, p.x - r * .6, p.y - r * .5, r * 1.74);
  shade.addColorStop(0, "#ccedff44");
  shade.addColorStop(.4, "#02091700");
  shade.addColorStop(1, "#01050df5");
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.restore();
}

// The dashed ray comes from the evaluated optical axis, including any pan
// or tilt during a turn. Stop it at a tracked object's centre when aligned.
function camera(ctx, pose, objects, project, scale, width, height, showAim, hits) {
  const eye = project(pose.position);
  const v = new Vector3(0, 0, -1).applyQuaternion(pose.rotation);
  let distance = Infinity;
  for (const object of objects.values()) {
    const offset = object.position.clone().sub(pose.position);
    const depth = offset.dot(v);
    if (depth > 0 && depth > offset.length() * .999999) distance = Math.min(depth, distance);
  }
  const reach = Number.isFinite(distance) ? distance : Math.min(width, height) * .27 / scale;
  const aim = project(pose.position.clone().addScaledVector(v, reach));
  // At planetary scales the camera, keyframe and aim can occupy a single
  // pixel. Offset the icon only, with a leader back to its actual position.
  const crowded = hits.some(p => Math.hypot(p.x - eye.x, p.y - eye.y) < 22)
    || Math.hypot(aim.x - eye.x, aim.y - eye.y) < 22;
  const point = crowded ? { x: eye.x + (eye.x > width / 2 ? 32 : -32), y: eye.y - 22 } : eye;
  if (crowded) line(ctx, eye, point, amber);
  if (showAim) {
    ctx.setLineDash([7, 5]);
    line(ctx, eye, aim, "#001625", 4);
    line(ctx, eye, aim, cyan, 2);
    ctx.setLineDash([]);
    circle(ctx, aim, 8, "#002b3cbb", cyan, 2);
    circle(ctx, aim, 1.5, cyan, cyan);
    for (let i = -1; i <= 1; i += 2) {
      line(ctx, { x: aim.x + i * 6, y: aim.y }, { x: aim.x + i * 13, y: aim.y }, cyan, 2);
      line(ctx, { y: aim.y + i * 6, x: aim.x }, { y: aim.y + i * 13, x: aim.x }, cyan, 2);
    }
  }
  ctx.save();
  ctx.translate(point.x, point.y);
  ctx.rotate(Math.atan2(aim.y - eye.y, aim.x - eye.x));
  if (aim.x < eye.x) ctx.scale(1, -1);
  ctx.beginPath();
  ctx.roundRect(-12, -8, 22, 16, 3);
  ctx.moveTo(10, -3);
  ctx.lineTo(16, -7);
  ctx.lineTo(16, 7);
  ctx.lineTo(10, 3);
  ctx.closePath();
  ctx.fillStyle = ink;
  ctx.fill();
  ctx.strokeStyle = amber;
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const x of [-6, 4]) circle(ctx, { x, y: -12 }, 4, ink, amber, 2);
  ctx.restore();
}

export function setupOverview(container, inspector, { change, preview, seek }) {
  const map = document.createElement("div"), controls = document.createElement("div");
  map.className = "routeMap";
  controls.className = "routeControls";
  controls.hidden = map.hidden = true;
  map.innerHTML = `
    <canvas tabindex="0" aria-label="Camera overview. Drag to orbit, scroll to zoom, or drag a circle to bend a move. Arrow keys rotate the view. Home resets it."></canvas>
    <div class="routeTitle">Camera overview<small>Schematic · Drag to orbit</small></div>
    <div class="routeLegend"><span>Camera path</span><span>Aim</span></div>
    <div class="routeZoom"></div>`;
  controls.innerHTML = `
    <strong></strong><canvas aria-label="Live preview from the shot camera"></canvas>
    <strong>Camera path</strong>
    <label>Path<select title="Change the path of the mount move at the playhead">
      <option value="line" title="Move directly between the two mounts">Straight</option>
      <option value="arc" title="Bend the midpoint away from the straight line">Custom arc</option>
      <option value="fixed" title="Create two mount keys with a continuous move" disabled>No move</option>
    </select></label>
    <label>Bend<input type="range" min="-100" max="100" step="1" title="Midpoint offset as a percentage of move distance"><output></output></label>
    <label><input checked type="checkbox" title="Show the direction the shot camera faces">Show aim</label>
    <label><input checked type="checkbox" title="Show mount keyframe times and positions">Show keyframes</label>
    <button type="button" title="Play the selected shot at preview quality">Preview move</button>`;
  container.append(map);
  inspector.append(controls);
  const canvas = map.querySelector("canvas"), ctx = canvas.getContext("2d");
  const monitor = controls.querySelector("canvas"), live = monitor.getContext("2d");
  const scene = document.getElementById("space");
  const [title, pathTitle] = controls.querySelectorAll("strong");
  const [bend, showAim, showKeys] = controls.querySelectorAll("input");
  const path = controls.querySelector("select"), value = controls.querySelector("output");
  const play = controls.querySelector("button");
  pathTitle.prepend(icon(Crosshair));
  play.prepend(icon(Play));
  play.onclick = () => preview();
  controls.oninput = e => e.stopPropagation();

  let shot, active, drag, hits = [], lastDraw = 0;
  const view = { yaw: 0, pitch: 0, zoom: 1 };
  function reset() {
    Object.assign(view, { yaw: 0, pitch: 0, zoom: 1 });
  }
  const zoom = factor => { view.zoom = clamp(view.zoom * factor, .2, 8); };
  for (const [shape, text, action] of [[Minus, "Zoom out", () => zoom(.8)], [Maximize, "Fit path", reset], [Plus, "Zoom in", () => zoom(1.25)]]) {
    const button = document.createElement("button");
    button.type = "button";
    button.title = button.ariaLabel = text;
    button.append(icon(shape));
    button.onclick = action;
    map.querySelector(".routeZoom").append(button);
  }

  function updateArc(key, arc) {
    if (!key || !Number.isFinite(arc) || arc === key.arc) return;
    key.arc = clamp(arc, -1, 1);
    change();
  }
  path.onchange = () => updateArc(active?.to, path.value === "line" ? 0 : .12);
  bend.oninput = () => updateArc(active?.to, bend.valueAsNumber / 100);
  showAim.oninput = () => { map.querySelector(".routeLegend span:last-child").hidden = !showAim.checked; };

  function hit(e) {
    return hits.find(p => Math.hypot(e.offsetX - p.x, e.offsetY - p.y) < 14);
  }
  canvas.onpointerdown = e => {
    if (drag || e.button !== 0) return;
    const p = hit(e);
    if (p?.key) return seek(p.key.time);
    if (p?.handle && p.handle !== active) seek(p.handle.time);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, p, arc: p?.handle.to.arc, ...view };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = e => {
    if (!drag) {
      const p = hit(e);
      canvas.style.cursor = p?.handle ? "move" : p ? "pointer" : "grab";
      return;
    }
    if (e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (drag.p) {
      const { x, y, handle, delta } = drag.p;
      const u = delta.x - x, v = delta.y - y;
      const arc = drag.arc + (dx * u + dy * v) / (u * u + v * v);
      updateArc(handle.to, Math.round(arc * 100) / 100);
    } else {
      view.yaw = drag.yaw + dx * .01;
      view.pitch = drag.pitch - dy * .01;
    }
  };
  canvas.onlostpointercapture = () => { drag = null; };
  canvas.onwheel = e => {
    e.preventDefault();
    zoom(Math.exp(-e.deltaY * .002));
  };
  canvas.onkeydown = e => {
    switch (e.key) {
      case "ArrowLeft": view.yaw -= .15; break;
      case "ArrowRight": view.yaw += .15; break;
      case "ArrowUp": view.pitch += .15; break;
      case "ArrowDown": view.pitch -= .15; break;
      case "Home": reset(); break;
      case "+": case "=": zoom(1.25); break;
      case "-": zoom(.8); break;
      default: return;
    }
    e.preventDefault();
  };

  function draw(frame, current, time, targets, number) {
    if (!current) return clear();
    const now = performance.now();
    if (shot === current && !drag && now - lastDraw < 32) return;
    lastDraw = now;
    if (current !== shot) {
      reset();
      shot = current;
      drag = null;
    }
    if (map.hidden) controls.hidden = map.hidden = false;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const dpi = Math.min(devicePixelRatio, 2);
    const w = Math.round(width * dpi), h = Math.round(height * dpi);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const heading = number ? "Camera " + String(number).padStart(2, "0") : "Shot preview";
    if (title.textContent !== heading) title.textContent = heading;
    // Copy inside the renderer's frame callback, before WebGL discards the
    // drawing buffer. The schematic and its editing aids never enter export.
    const ratio = Math.min(800 / scene.width, 450 / scene.height, 1);
    const mw = Math.max(1, Math.round(scene.width * ratio)), mh = Math.max(1, Math.round(scene.height * ratio));
    if (monitor.width !== mw || monitor.height !== mh) {
      monitor.width = mw;
      monitor.height = mh;
    }
    live.drawImage(scene, 0, 0, mw, mh);

    // A later cut can reference a vehicle that hasn't separated yet. Its
    // absence must not prevent editing or rendering the current shot.
    const targetsInUse = motionTargets(shot);
    const missing = [...targetsInUse].some(id => !frame.targets.has(id));
    const pose = cameraPose(shot, time, frame);
    const route = missing ? { mounts: [], handles: [], path: [pose] } : trajectory(shot, frame);
    const hint = map.querySelector("small");
    const info = missing ? "Waiting for a target at this time" : "Schematic · Drag to orbit";
    if (hint.textContent !== info) hint.textContent = info;
    const objects = new Map();
    function include(id) {
      if (frame.targets.has(id)) objects.set(id, frame.targets.get(id));
    }
    if (!route.mounts.length) include(shot.target);
    if (!shot.tracks?.aim && shot.aim === "focused") include(shot.focus);
    for (const id of targetsInUse) include(id);
    // Include the host globe for e.g. a landed lunar module during a
    // planet-scale transfer, without obscuring small local moves.
    for (const id of ["Earth", "Moon"]) {
      const globe = frame.targets.get(id);
      if (!globe) continue;
      const nearby = route.mounts.some(key => {
        const p = route.markers.get(key.time);
        return p.distanceTo(globe.position) < globe.radius * 1.1;
      });
      if (nearby && route.path.some(p => p.position.distanceTo(globe.position) > globe.radius * 5)) include(id);
    }
    const transform = drag?.p?.transform ?? projection(route, objects, width, height, view);
    const { project, scale, direction } = transform;
    ctx.setTransform(dpi, 0, 0, dpi, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.font = '600 12px "Inter Variable", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    backdrop(ctx, width, height, direction);
    for (const [id, object] of [...objects].sort((a, b) => b[1].radius - a[1].radius)) {
      const p = project(object.position);
      if (p.x < 0 || p.y < 0 || p.x > width || p.y > height) continue;
      const radius = clamp(object.radius * scale, id === "Earth" ? height * .16 : id === "Moon" ? height * .09 : 9, height * .21);
      body(ctx, id, p, radius);
      const side = id === "Earth" || id === "Moon" ? -1 : 1;
      const left = p.x + side * (radius + 42);
      const y = p.y + (p.y > height * .7 ? -35 : 35);
      line(ctx, p, { x: left, y }, "#cae2f3b8");
      label(ctx, targets.get(id) ?? id, left, y, "#d6edfc", width, height);
    }

    ctx.beginPath();
    for (const point of route.path) {
      const p = project(point.position);
      if (point.cut) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = amber;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    hits = [];
    const arrival = route.mounts.find((key, i) => i > 0 && key.time >= time) ?? route.mounts.at(-1);
    active = route.handles.find(h => h.to === arrival);
    if (path.disabled !== !active) path.disabled = bend.disabled = !active;
    const arc = active?.to.arc ?? 0, style = active ? arc === 0 ? "line" : "arc" : "fixed";
    if (path.value !== style) path.value = style;
    const percent = Math.round(arc * 100);
    if (bend.valueAsNumber !== percent) bend.value = percent;
    if (value.value !== percent + "%") value.value = percent + "%";
    if (bend.parentElement.hidden !== !active) bend.parentElement.hidden = !active;
    for (const handle of route.handles) {
      arrow(ctx, route.path, handle, project);
      const position = route.markers.get(handle.time);
      const p = project(position), delta = project(position.clone().add(handle.delta));
      if (Math.hypot(delta.x - p.x, delta.y - p.y) < 10) continue;
      hits.push({ ...p, handle, delta, transform });
      circle(ctx, p, handle === active ? 7 : 5, ink, amber, 2);
    }
    if (showKeys.checked) {
      for (const key of route.mounts) {
        const p = project(route.markers.get(key.time));
        hits.push({ ...p, key });
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = amber;
        ctx.strokeStyle = ink;
        ctx.strokeRect(-6, -6, 12, 12);
        ctx.fillRect(-6, -6, 12, 12);
        ctx.restore();
        label(ctx, seconds(key.time), p.x, p.y - 31, amber, width, height);
      }
    }
    camera(ctx, pose, objects, project, scale, width, height, showAim.checked, hits);
  }

  function clear() {
    if (!map.hidden) controls.hidden = map.hidden = true;
    drag = active = shot = null;
    hits = [];
  }
  return { draw, clear };
}
