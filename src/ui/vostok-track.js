import { events as e } from "../spacecraft/vostok-events.mjs";
import { vostokGeo } from "../spacecraft/vostok-orbit.js";

const panel = document.getElementById("vostokTrack");
const [title, metric, left, right] = panel.querySelectorAll("strong, span");
const canvas = panel.querySelector("canvas"), ctx = canvas.getContext("2d");
const w = canvas.width, h = canvas.height;
const cyan = "#65e6ff", amber = "#ffbe76";
const label = (node, text) => { if (node.textContent !== text) node.textContent = text; };

// Keep a fixed time scale through each phase. Zoom into the last 7 km
// at ejection so the two descents and their separate stops remain legible.
function profile(from, to, ceiling, capsule = false) {
  const path = new Path2D();
  const x = t => 7 + (w - 14) * (Math.max(from, Math.min(t, to)) - from) / (to - from);
  const y = km => h - 8 - (h - 16) * km / ceiling;
  for (let i = 0; i <= 320; i++) {
    const t = from + i / 320 * (to - from);
    path.lineTo(x(t), y(vostokGeo(t, capsule).height));
  }
  return { path, x, y };
}

let flight, harness, sphere, lastTime, lastSubject;
export function updateVostokTrack(f) {
  const { t, capsule, followCapsule } = f;
  if (t === lastTime && followCapsule === lastSubject) return;
  lastTime = t;
  lastSubject = followCapsule;
  const descent = t >= e.eject;
  if (descent) {
    harness ??= profile(e.eject, e.land, 7);
    sphere ??= profile(e.eject, e.land, 7, true);
  } else {
    flight ??= profile(0, e.land, 360);
  }
  const alt = descent ? vostokGeo(t).height : f.altitude;
  label(title, descent ? "Two descents" : "Flight profile");
  label(metric, descent ? "Following " + (followCapsule ? "capsule" : "harness")
    : "Inertial speed " + f.inertialSpeed.toFixed(2) + " km/s");
  label(left, descent ? "Harness · " + Math.round(alt * 1000) + " m" : "Liftoff");
  label(right, descent ? "Capsule · " + Math.round(capsule.altitude * 1000) + " m" : "Touchdown");
  right.style.color = descent ? amber : "";
  left.style.color = descent ? cyan : "";
  const description = descent ? "Height after ejection. Cyan harness, orange capsule."
    : "Reconstructed height from liftoff to landing. Solid past, dashed future.";
  if (canvas.getAttribute("aria-label") !== description) canvas.setAttribute("aria-label", description);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#8bc1e540";
  for (let i = 0; i <= 4; i++) ctx.fillRect(0, 8 + (h - 16) * i / 4, w, 1);
  function plot({ path, x, y }, height, color, active) {
    ctx.strokeStyle = ctx.fillStyle = color;
    ctx.lineWidth = active ? 3.5 : 2.5;
    ctx.setLineDash([8, 7]);
    ctx.stroke(path);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, x(t), h);
    ctx.clip();
    ctx.setLineDash([]);
    ctx.stroke(path);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(x(t), y(height), active ? 6 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (active) {
      ctx.setLineDash([]);
      ctx.strokeStyle = "white";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  if (descent) plot(sphere, capsule.altitude, amber, followCapsule);
  plot(descent ? harness : flight, alt, cyan, !followCapsule);
}
