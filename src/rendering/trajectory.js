import { Vector3 } from "three";
import { gstime } from "satellite.js";

const canvas = document.getElementById("orbitTrajectory");
const marker = document.getElementById("aimPoint");
const ctx = canvas.getContext("2d");
const axis = new Vector3(0, 1, 0);

// Draw one revolution in the current Earth frame. Undo the spin at each
// sample time first, otherwise the line would be a moving ground track.
export function earthTrajectory(orbit, remote, date, theta) {
  const step = remote.period / 240;
  const anchor = Math.floor(+date / step);
  if (orbit.anchor !== anchor || orbit.period !== remote.period) {
    const samples = new Map();
    for (let i = anchor - 120; i <= anchor + 120; i++) {
      let point = orbit.period === remote.period && orbit.samples?.get(i);
      if (!point) {
        const time = new Date(i * step);
        const g = remote.sample(time);
        point = new Vector3().setFromSphericalCoords(
          6371 + g.height, Math.PI / 2 - g.latitude,
          Math.PI / 2 + g.longitude + gstime(time),
        );
      }
      samples.set(i, point);
    }
    Object.assign(orbit, { samples, anchor, period: remote.period });
  }
  const points = Array.from(orbit.samples.values(), (p) =>
    p.clone().applyAxisAngle(axis, -theta));
  points.splice(121, 0, orbit.position);
  return points;
}

// Test the finite ray to each orbital point against the parent globe.
const delta = new Vector3();
function visible(point, eye, radius) {
  delta.subVectors(point, eye);
  const t = -eye.dot(delta) / delta.lengthSq();
  return t <= 0 || t >= 1 || eye.lengthSq() - t * t * delta.lengthSq() >= radius * radius;
}

export function drawTrajectory(camera, pair) {
  const orbit = pair?.orbit;
  if (orbit?.eye && pair.progress === 1) {
    const pin = orbit.position.clone().sub(orbit.eye).project(camera);
    marker.style.left = (1 + pin.x) * 50 + "%";
    marker.style.top = (1 - pin.y) * 50 + "%";
  }
  const show = orbit?.path && pair.progress === 1 && !canvas.classList.contains("suppressed");
  if (!show) {
    if (!canvas.hidden) canvas.hidden = true;
    return;
  }
  if (canvas.hidden) canvas.hidden = false;
  const dpr = Math.min(2, devicePixelRatio);
  const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  const points = orbit.path();
  const { eye, radius } = orbit;
  const projected = new Vector3();
  ctx.beginPath();
  let drawing = false;
  for (let i = 0; i <= points.length; i++) {
    const point = points[i % points.length];
    if (!visible(point, eye, radius)) {
      drawing = false;
      continue;
    }
    // The solar renderer compresses distances for its depth buffer. Our
    // physical kilometre coordinates can lie well beyond its far plane.
    projected.subVectors(point, eye).applyMatrix4(camera.matrixWorldInverse);
    if (projected.z >= 0) {
      drawing = false;
      continue;
    }
    projected.applyMatrix4(camera.projectionMatrix);
    const x = (1 + projected.x) * innerWidth / 2;
    const y = (1 - projected.y) * innerHeight / 2;
    if (drawing) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
    drawing = true;
  }
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(0, 19, 38, .55)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = "rgba(97, 227, 255, .94)";
  ctx.lineWidth = 1.45;
  ctx.stroke();
}
