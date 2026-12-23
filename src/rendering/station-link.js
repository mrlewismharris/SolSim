import { Vector4 } from "three";

const link = document.getElementById("stationLink");
const bearing = document.getElementById("stationBearing");
const radius = 6371;
const panels = document.querySelectorAll("#telemetry, #inspect, #map, #zoom, .time, footer");

// Clip before dividing by w. A receiver behind the camera can still
// have a visible segment leading out of the frame from the spacecraft.
function clip(start, end) {
  let from = 0, to = 1;
  function plane(a, b) {
    if (a < 0 && b < 0) return false;
    if (a < 0) from = Math.max(from, a / (a - b));
    if (b < 0) to = Math.min(to, a / (a - b));
    return from <= to;
  }
  if (!plane(start.w - 1e-7, end.w - 1e-7)) return;
  for (const [axis, size] of [["x", innerWidth], ["y", innerHeight]]) {
    const limit = 1 - 32 / size;
    for (const sign of [-1, 1])
      if (!plane(start.w * limit + sign * start[axis], end.w * limit + sign * end[axis])) return;
  }
  function pixel(t) {
    const p = start.clone().lerp(end, t);
    return [(1 + p.x / p.w) * innerWidth / 2, (1 - p.y / p.w) * innerHeight / 2];
  }
  return { a: pixel(from), b: pixel(to), from, to };
}

// Leave room for the arrow before the first panel along an off-screen ray.
function arrowLength(x, y, dx, dy, length) {
  for (const el of panels) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const x0 = (r.left - 14 - x) / dx, x1 = (r.right + 14 - x) / dx;
    const y0 = (r.top - 14 - y) / dy, y1 = (r.bottom + 14 - y) / dy;
    const enter = Math.max(Math.min(x0, x1), Math.min(y0, y1));
    const leave = Math.min(Math.max(x0, x1), Math.max(y0, y1));
    if (enter > 42 && enter < leave) length = Math.min(length, enter);
  }
  return length;
}

export function drawStationLink(camera, mode, satellite, observer, station) {
  function hide(status = "") {
    if (!link.hidden) link.hidden = true;
    if (bearing.textContent !== status) bearing.textContent = status;
  }
  if (!station) {
    if (!link.hidden) hide();
    return;
  }

  // Earth-fixed kilometres. In third person the camera is offset from
  // the model origin in metres, while onboard cameras sit at the origin.
  const ground = mode === "ground";
  const eye = ground ? observer : satellite.clone().addScaledVector(camera.position, .001);
  const up = eye.clone().normalize();
  if (ground && satellite.dot(up) < radius) return hide("Satellite below horizon");

  // This represents the end-to-end data flow. When Earth blocks the
  // terminal, end at the limb in its bearing instead of piercing Earth.
  const hidden = station.dot(eye) < radius;
  const destination = station.clone().multiplyScalar(radius);
  if (hidden) {
    const cos = radius / eye.length();
    destination.projectOnPlane(up).normalize()
      .multiplyScalar(radius * Math.sqrt(Math.max(0, 1 - cos * cos)))
      .addScaledVector(up, radius * cos);
  }
  const inverse = camera.quaternion.clone().invert();
  function project(point) {
    const v = point.clone().sub(eye).applyQuaternion(inverse);
    return new Vector4(v.x, v.y, v.z, 1).applyMatrix4(camera.projectionMatrix);
  }
  const start = ground || mode === "third" ? project(satellite) : new Vector4(0, 0, 0, 1);
  const segment = clip(start, project(destination));
  if (!segment) return hide("Out of view");
  const { a: [x, y], b: [u, v], from, to } = segment;
  let length = Math.hypot(u - x, v - y);
  if (length < 1) return hide("In alignment");
  const angle = Math.atan2(v - y, u - x);
  if (hidden || to < 1)
    length = arrowLength(x, y, Math.cos(angle), Math.sin(angle), length);
  const status = hidden ? "Beyond horizon" : to < 1 ? "Off-screen" : "In view";
  if (bearing.textContent !== status) bearing.textContent = status;
  link.classList.toggle("continues", hidden || to < 1);
  link.classList.toggle("fromEdge", from > 0);
  link.style.width = length + "px";
  link.style.transform = "translate(" + x + "px," + y + "px) rotate(" + angle + "rad)";
  link.style.setProperty("--upright", -angle + "rad");
  if (link.hidden) link.hidden = false;
}
