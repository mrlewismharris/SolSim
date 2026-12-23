import { Vector3 } from "three";

const canvas = document.getElementById("starlinkWeb");
const ctx = canvas.getContext("2d");

// Screen-space bearings keep distant neighbours readable at spacecraft
// scale. Dots mark in-frame peers, arrowheads point to off-screen peers.
export function drawStarlinkWeb(camera, point, links, onboard, scale) {
  canvas.hidden = !links?.length;
  if (canvas.hidden) return;
  const w = innerWidth, h = innerHeight, ratio = Math.min(2, devicePixelRatio);
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const origin = onboard ? new Vector3() : new Vector3().project(camera);
  const x = w * (1 + origin.x) / 2, y = h * (1 - origin.y) / 2;
  const inverse = camera.quaternion.clone().invert();
  const labels = [];
  const bottom = document.querySelector("footer").getBoundingClientRect().top || h;
  for (const { target, distance, name } of links) {
    const p = target.clone().sub(point).multiplyScalar(1000 * scale)
      .sub(camera.position).applyQuaternion(inverse);
    const behind = p.z >= 0;
    // Preserve bearing for objects behind the observer.
    if (behind) p.z = -.001;
    p.applyMatrix4(camera.projectionMatrix);
    const dx = (p.x - origin.x) * w / 2, dy = (origin.y - p.y) * h / 2;
    const length = Math.hypot(dx, dy);
    if (length < 2) continue;
    const ux = dx / length, uy = dy / length;
    const limit = Math.min(w * .36, h * .36, uy > 0 ? Math.max(42, bottom - y - 52) / uy : Infinity);
    const extent = Math.min(length, limit);
    const a = x + ux * extent, b = y + uy * extent;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.shadowColor = "#00192c";
    ctx.shadowBlur = 3;
    ctx.strokeStyle = "#66edf9";
    ctx.fillStyle = "#94faff";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(Math.min(25, extent * .3), 0);
    ctx.lineTo(extent, 0);
    ctx.stroke();
    ctx.beginPath();
    if (behind || length > extent) {
      ctx.moveTo(extent + 4, 0);
      ctx.lineTo(extent - 6, -4);
      ctx.lineTo(extent - 6, 4);
    } else ctx.arc(extent, 0, 4, 0, 2 * Math.PI);
    ctx.fill();
    ctx.restore();
    const range = distance < 1 ? Math.round(distance * 1000) + " m" : Math.round(distance) + " km";
    const label = name.replace("STARLINK-", "SL-") + " · " + range;
    ctx.font = "600 11px system-ui";
    const width = ctx.measureText(label).width + 16;
    const left = Math.max(4, Math.min(w - width - 4, a - width / 2));
    let top = Math.max(4, Math.min(h - 26, bottom - 34, b + (uy > 0 ? 9 : -31)));
    while (labels.some(l => Math.abs(l.left - left) < width && Math.abs(l.top - top) < 22))
      top += b > h / 2 ? -24 : 24;
    labels.push({ left, top });
    ctx.fillStyle = "#031322e8";
    ctx.beginPath();
    ctx.roundRect(left, top, width, 21, 6);
    ctx.fill();
    ctx.fillStyle = "#9ff6ff";
    ctx.fillText(label, left + 8, top + 14);
  }
}
