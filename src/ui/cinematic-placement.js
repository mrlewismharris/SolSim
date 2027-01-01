import { Box3, Euler, Matrix4, Quaternion, Raycaster, Sphere, Triangle, Vector3 } from "three";
import { intersectModel } from "../camera/view-flight.js";
import "../styles/cinematic-placement.css";

const $ = id => document.getElementById(id);
const radians = Math.PI / 180;
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));

// Models have a nearby origin to preserve precision. Aircraft also use a
// local horizon, whereas the timeline stores all poses in world metres.
function inModel(frame, target, point) {
  const local = point.clone();
  if (target.modelScale) local.sub(target.position).multiplyScalar(target.modelScale);
  else local.sub(frame.modelOrigin);
  if (frame.modelRotation) local.applyQuaternion(frame.modelRotation.clone().invert());
  return target.modelScale ? local.add(target.model.position) : local;
}
function inWorld(frame, target, point) {
  if (target.modelScale) point.sub(target.model.position).divideScalar(target.modelScale);
  if (frame.modelRotation) point.applyQuaternion(frame.modelRotation);
  return point.add(target.modelScale ? target.position : frame.modelOrigin);
}

// Run once when accepting placement. A ray to the centre can miss a truss
// entirely or hit the fuselage when the closest surface is a wing.
function nearestSurface(model, eye) {
  const bounds = new Box3(), triangle = new Triangle(), point = new Vector3();
  const matrix = new Matrix4(), inverse = new Matrix4(), local = new Vector3();
  const result = new Vector3();
  let best = Infinity;
  model.updateWorldMatrix(true, true);
  model.traverseVisible(mesh => {
    if (!mesh.isMesh || (mesh.material.transparent && !mesh.userData.pickSurface)) return;
    const geometry = mesh.geometry, { index, drawRange } = geometry;
    if (!geometry.attributes.position) return;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const end = Math.min(index?.count ?? geometry.attributes.position.count, drawRange.start + drawRange.count);
    const cut = mesh.userData.stageBounds;
    for (let instance = 0; instance < (mesh.isInstancedMesh ? mesh.count : 1); instance++) {
      if (mesh.isInstancedMesh) {
        mesh.getMatrixAt(instance, matrix);
        matrix.premultiply(mesh.matrixWorld);
      } else matrix.copy(mesh.matrixWorld);
      bounds.copy(geometry.boundingBox).applyMatrix4(matrix);
      if (bounds.distanceToPoint(eye) >= best) continue;
      if (cut) inverse.copy(matrix).invert();
      for (let i = drawRange.start; i + 2 < end; i += 3) {
        mesh.getVertexPosition(index ? index.getX(i) : i, triangle.a).applyMatrix4(matrix);
        mesh.getVertexPosition(index ? index.getX(i + 1) : i + 1, triangle.b).applyMatrix4(matrix);
        mesh.getVertexPosition(index ? index.getX(i + 2) : i + 2, triangle.c).applyMatrix4(matrix);
        triangle.closestPointToPoint(eye, point);
        const distance = point.distanceTo(eye);
        if (!(distance < best)) continue;
        if (cut) {
          const y = local.copy(point).applyMatrix4(inverse).y;
          if (y < cut[0] || y >= cut[1]) continue;
        }
        best = distance;
        result.copy(point);
      }
    }
  });
  return Number.isFinite(best) ? result : null;
}

export function closestAnchor(frame, position, targetKey) {
  const target = frame.targets.get(targetKey);
  if (!target) return null;
  if (target.model) {
    const point = nearestSurface(target.model, inModel(frame, target, position));
    if (point) return inWorld(frame, target, point);
  }
  const direction = position.clone().sub(target.position);
  if (!direction.lengthSq()) direction.z = 1;
  return direction.setLength(target.radius).add(target.position);
}

function viewport() {
  const canvas = $("space"), rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / canvas.width, rect.height / canvas.height);
  const width = canvas.width * scale, height = canvas.height * scale;
  return { width, height, x: rect.x + (rect.width - width) / 2, y: rect.y + (rect.height - height) / 2 };
}

export function pickSurface(frame, target, x, y) {
  const box = viewport();
  x -= box.x + box.width / 2;
  y -= box.y + box.height / 2;
  if (Math.abs(x) > box.width / 2 || Math.abs(y) > box.height / 2) return null;
  const focal = box.height / (2 * Math.tan(frame.fov * radians / 2));
  const direction = new Vector3(x, -y, -focal).normalize().applyQuaternion(frame.rotation);
  if (!target.model) {
    const caster = new Raycaster(frame.position, direction);
    return caster.ray.intersectSphere(new Sphere(target.position, target.radius), new Vector3());
  }
  if (frame.modelRotation) direction.applyQuaternion(frame.modelRotation.clone().invert());
  const hit = intersectModel(new Raycaster(inModel(frame, target, frame.position), direction), target.model);
  return hit ? inWorld(frame, target, hit.point) : null;
}

// A small solid camera with a tapered lens and a viewfinder. Project its
// faces into the overlay at constant screen size across metres and AU.
const cameraFaces = [];
function box(z1, z2, y, w, h, front = 1) {
  const end = (z, s) => [[-w, -h], [w, -h], [w, h], [-w, h]].map(
    ([x, dy]) => new Vector3(x * s, y + dy * s, z),
  );
  const back = end(z1, 1), lens = end(z2, front);
  cameraFaces.push(back, [...lens].reverse());
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    cameraFaces.push([back[i], lens[i], lens[j], back[j]]);
  }
}
box(9, -4, 0, 10, 7);
box(-4, -14, 0, 4, 3, 2);
box(5, -1, 9, 5, 2);

function drawCamera(ctx, x, y, rotation, colour, number) {
  const faces = [];
  for (const face of cameraFaces) {
    const p = face.map(vertex => vertex.clone().applyQuaternion(rotation));
    const normal = Triangle.getNormal(p[0], p[1], p[2], new Vector3());
    if (normal.z <= 0) continue;
    faces.push({ p, z: (p[0].z + p[2].z) / 2, light: .32 + .18 * normal.y + .14 * normal.z });
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = "round";
  for (const { p, light } of faces.sort((a, b) => a.z - b.z)) {
    ctx.beginPath();
    for (const vertex of p) ctx.lineTo(vertex.x, -vertex.y);
    ctx.closePath();
    ctx.fillStyle = "#031527";
    ctx.fill();
    ctx.globalAlpha = light;
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.35;
    ctx.strokeStyle = colour;
    ctx.stroke();
  }
  ctx.font = 'bold 12px "IBM Plex Mono", monospace';
  const radius = Math.max(9, ctx.measureText(number).width / 2 + 3);
  ctx.beginPath();
  ctx.arc(11, 10, radius, 0, 2 * Math.PI);
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.strokeStyle = "#031527";
  ctx.stroke();
  ctx.fillStyle = "#031527";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(number, 11, 10);
  ctx.restore();
}

function drawHelpers(canvas, frame, poses, selected) {
  const { x, y, width, height } = viewport();
  const scale = Math.min(devicePixelRatio, 2);
  if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
  }
  Object.assign(canvas.style, { left: x + "px", top: y + "px", width: width + "px", height: height + "px" });
  const ctx = canvas.getContext("2d");
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const inverse = frame.rotation.clone().invert();
  const focal = height / (2 * Math.tan(frame.fov * radians / 2));
  function project(position) {
    const p = position.clone().sub(frame.position).applyQuaternion(inverse);
    if (p.z >= -1e-5) return null;
    return { x: width / 2 - p.x * focal / p.z, y: height / 2 + p.y * focal / p.z };
  }
  const models = [];
  for (const [i, pose] of poses.entries()) {
    if (!pose) continue;
    const colour = i === selected ? "#55e0ff" : "#e1f0ff";
    const eye = project(pose.position), anchor = pose.anchor && project(pose.anchor);
    if (anchor) {
      ctx.beginPath();
      if (eye) {
        ctx.moveTo(eye.x, eye.y);
        ctx.lineTo(anchor.x, anchor.y);
      }
      ctx.moveTo(anchor.x + 5, anchor.y);
      ctx.arc(anchor.x, anchor.y, 5, 0, 2 * Math.PI);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#021324bb";
      ctx.stroke();
      ctx.lineWidth = 1.75;
      ctx.strokeStyle = colour;
      ctx.stroke();
      ctx.fillStyle = "#052138";
      ctx.fill();
    }
    if (!eye || eye.x < -20 || eye.x > width + 20 || eye.y < -20 || eye.y > height + 20) continue;
    models.push({ ...eye, i, colour, anchor, rotation: inverse.clone().multiply(pose.rotation) });
  }
  // Keep overlapping shots and attachment points readable, using a short
  // leader from a displaced model back to its projected location.
  const placed = [];
  for (const model of models.sort((a, b) => (b.i === selected) - (a.i === selected))) {
    const { x, y, anchor } = model;
    const overlaps = (u, v) => (anchor && Math.hypot(u - anchor.x, v - anchor.y) < 26)
      || placed.some(p => Math.hypot(u - p.x, v - p.y) < 42);
    if (overlaps(x, y)) {
      for (let i = 1; i <= 64; i++) {
        const angle = i * 2.4, distance = 42 * Math.sqrt(1 + (i - 1) / 4);
        const u = x + distance * Math.cos(angle), v = y + distance * Math.sin(angle);
        if (u < 18 || v < 18 || u > width - 22 || v > height - 22) continue;
        if (overlaps(u, v)) continue;
        model.x = u;
        model.y = v;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(u, v);
        ctx.strokeStyle = "#e1f0ffb0";
        ctx.lineWidth = 1;
        ctx.stroke();
        break;
      }
    }
    placed.push(model);
  }
  for (const model of placed) {
    drawCamera(ctx, model.x, model.y, model.rotation, model.colour, model.i + 1);
  }
}

export function setupPlacement() {
  const dialog = $("cinematicMode");
  const canvas = document.createElement("canvas"), controls = document.createElement("div");
  canvas.id = "cinematicHelpers";
  canvas.setAttribute("aria-hidden", "true");
  canvas.hidden = controls.hidden = true;
  controls.id = "cinematicPlacement";
  controls.innerHTML = `
    <div id="placementSurface" tabindex="0" aria-labelledby="placementTitle" aria-describedby="placementHint"></div>
    <div class="placementInfo glass">
      <strong id="placementTitle"></strong>
      <span id="placementHint"></span>
      <span id="placementMessage" role="status"></span>
    </div>
    <div class="placementTools glass">
      <label for="placementScale" id="placementScaleLabel"></label>
      <input id="placementScale" type="range">
      <output for="placementScale" id="placementValue"></output>
      <div class="placementActions">
        <button type="button" id="placementReset">Reset</button>
        <button type="button" id="placementCancel">Cancel</button>
        <button type="button" id="placementApply"></button>
      </div>
    </div>
    <div class="placementPad glass" role="group" aria-label="Move camera"></div>`;
  dialog.prepend(canvas);
  dialog.append(controls);
  const surface = $("placementSurface"), slider = $("placementScale"), apply = $("placementApply");
  const message = $("placementMessage"), pad = controls.querySelector(".placementPad");
  const keys = new Set(), pointers = new Map();
  let state, lastFrame;

  function scaleChanged() {
    const value = 10 ** slider.valueAsNumber;
    const label = state.pick ? +value.toPrecision(3) + "×"
      : state.map ? +value.toPrecision(3) + " units/s"
      : value >= 1000 ? +(value / 1000).toPrecision(3) + " km/s"
      : +value.toPrecision(3) + " m/s";
    slider.setAttribute("aria-valuetext", label);
    $("placementValue").value = label;
  }
  slider.oninput = scaleChanged;
  function reset() {
    const { initial } = state;
    lastFrame = null;
    state.pose = { position: initial.position.clone(), rotation: initial.rotation.clone(), fov: initial.fov };
    state.anchor = null;
    state.turn = new Euler(0, 0, 0, "YXZ");
    state.ready = false;
    apply.disabled = true;
    message.textContent = "";
    keys.clear();
    pointers.clear();
    surface.focus({ preventScroll: true });
  }
  function begin(initial, targetKey, pick, done) {
    state = { initial, targetKey, pick, done, map: dialog.classList.contains("scaledMap") };
    dialog.classList.add("placingCamera");
    controls.hidden = false;
    controls.classList.toggle("pickingAnchor", pick);
    $("placementTitle").textContent = pick ? "Choose a mount point" : "Place camera";
    const touch = matchMedia("(pointer: coarse)").matches;
    $("placementHint").textContent = pick
      ? touch ? "Drag to orbit, pinch to zoom and tap the surface to attach the camera."
        : "Drag to orbit, scroll to zoom and click the surface to attach the camera."
      : touch ? "Hold an arrow to move, + to rise or − to descend. Drag to look around."
        : "Move with WASD, rise with E and descend with Q. Drag or use arrow keys to look around.";
    $("placementScaleLabel").textContent = pick ? "Zoom" : "Speed";
    apply.textContent = pick ? "Use point" : "Set camera";
    slider.min = pick ? "-0.3" : "-2";
    slider.max = pick ? "2" : state.map ? "5" : "12";
    slider.step = "0.025";
    reset();
  }
  function finish(accept) {
    if (!state || (accept && apply.disabled)) return;
    const { pose, pick, targetKey, anchor, initial, done } = state;
    const point = accept && targetKey && !pick ? closestAnchor(lastFrame, pose.position, targetKey) : anchor;
    state = lastFrame = null;
    keys.clear();
    pointers.clear();
    controls.hidden = true;
    dialog.classList.remove("placingCamera");
    if (accept) done(pick ? initial : pose, point, pick);
    else done(null);
  }
  $("placementCancel").onclick = () => finish(false);
  $("placementReset").onclick = reset;
  apply.onclick = () => finish(true);

  function turn(dx, dy) {
    state.turn.y -= dx;
    state.turn.x -= dy;
  }
  function zoom(amount) {
    slider.value = slider.valueAsNumber + amount;
    scaleChanged();
  }
  surface.onwheel = event => {
    event.preventDefault();
    zoom(-Math.sign(event.deltaY) * .1);
  };
  surface.onpointerdown = e => {
    if (e.button !== 0) return;
    surface.focus({ preventScroll: true });
    surface.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  surface.onpointermove = e => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (!p.moved && Math.hypot(dx, dy) < 3) return;
    p.moved = true;
    if (pointers.size === 2) {
      const other = [...pointers.values()].find(item => item !== p);
      other.moved = true;
      const old = Math.max(1, Math.hypot(p.x - other.x, p.y - other.y));
      zoom(Math.log10(Math.max(1, Math.hypot(e.clientX - other.x, e.clientY - other.y)) / old));
    } else {
      const sensitivity = (state.pick ? -Math.PI / 10 ** slider.valueAsNumber : state.pose.fov * radians) / viewport().height;
      turn(dx * sensitivity, dy * sensitivity);
    }
    p.x = e.clientX;
    p.y = e.clientY;
  };
  surface.onpointerup = e => {
    const p = pointers.get(e.pointerId);
    if (!p || p.moved || !state?.pick || !lastFrame) return;
    const target = lastFrame.targets.get(state.targetKey);
    state.anchor = target && pickSurface(lastFrame, target, e.clientX, e.clientY);
    apply.disabled = !state.anchor;
    message.textContent = state.anchor ? "Point selected" : "No surface here. Click the selected object.";
  };
  surface.onlostpointercapture = e => pointers.delete(e.pointerId);

  for (const [key, name, symbol] of [
    ["Q", "Descend", "−"], ["W", "Forward", "↑"], ["E", "Rise", "+"],
    ["A", "Left", "←"], ["S", "Back", "↓"], ["D", "Right", "→"],
  ]) {
    const button = document.createElement("button");
    button.type = "button";
    button.ariaLabel = name;
    button.textContent = symbol;
    button.onpointerdown = e => {
      button.setPointerCapture(e.pointerId);
      keys.add("Key" + key);
    };
    button.onlostpointercapture = () => keys.delete("Key" + key);
    pad.append(button);
  }
  window.addEventListener("keydown", e => {
    if (!state || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "Enter" && e.target === surface) return finish(true);
    if (e.target === slider && e.code.startsWith("Arrow")) return;
    if (!/^(Key[WASDQE]|Arrow(Left|Right|Up|Down)|Shift(Left|Right))$/.test(e.code)) return;
    e.preventDefault();
    keys.add(e.code);
  }, true);
  window.addEventListener("keyup", e => keys.delete(e.code), true);
  window.addEventListener("blur", () => keys.clear());

  function update(frame, now) {
    const { pose, initial, pick, targetKey } = state;
    const target = frame.targets.get(targetKey);
    if (!state.ready) {
      state.ready = true;
      state.time = now;
      let distance = Infinity;
      for (const item of target ? [target] : frame.targets.values()) {
        distance = Math.min(distance, Math.max(1, pose.position.distanceTo(item.position) - item.radius));
      }
      slider.value = pick ? 0 : Math.log10(Number.isFinite(distance) ? distance / 4 : 10);
      scaleChanged();
      if (pick && target) {
        const up = new Vector3(0, 1, 0).applyQuaternion(initial.rotation);
        state.orbit = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(initial.position, target.position, up));
      }
    }
    const dt = clamp((now - state.time) / 1000, 0, .1);
    state.time = now;
    const step = dt * (pick ? 1.2 / 10 ** slider.valueAsNumber : initial.fov * radians);
    turn((keys.has("ArrowRight") - keys.has("ArrowLeft")) * step, (keys.has("ArrowDown") - keys.has("ArrowUp")) * step);
    pose.rotation.setFromEuler(state.turn).premultiply(state.orbit ?? initial.rotation);
    if (pick && target) {
      const { width, height } = viewport();
      const distance = target.radius * 3.5 * Math.max(1, height / width);
      pose.position.set(0, 0, distance).applyQuaternion(pose.rotation).add(target.position);
      pose.fov = 2 * Math.atan(.42 / 10 ** slider.valueAsNumber) / radians;
    } else if (!pick) {
      const move = new Vector3(keys.has("KeyD") - keys.has("KeyA"), keys.has("KeyE") - keys.has("KeyQ"),
        keys.has("KeyS") - keys.has("KeyW")).normalize().applyQuaternion(pose.rotation);
      const boost = keys.has("ShiftLeft") || keys.has("ShiftRight") ? 5 : 1;
      pose.position.addScaledVector(move, dt * 10 ** slider.valueAsNumber * boost);
    }
    apply.disabled = (pick && !state.anchor) || (!!targetKey && !target);
    return pose;
  }

  return {
    begin,
    get active() { return !!state; },
    cancel: () => finish(false),
    update,
    draw(frame, poses, selected) {
      lastFrame = frame;
      if (state) {
        poses = [...poses];
        poses[selected] = state.pick ? { ...state.initial, anchor: state.anchor ?? state.initial.anchor } : null;
      }
      canvas.hidden = false;
      drawHelpers(canvas, frame, poses, selected);
    },
    clear() {
      if (!state) lastFrame = null;
      if (canvas.hidden) return;
      canvas.hidden = true;
      canvas.width = canvas.height = 0;
    },
  };
}
