import { Vector3 } from "three";
import { distance as formatDistance } from "../ui/units.mjs";

const canvas = document.getElementById("starlinkWeb");
const ctx = canvas.getContext("2d");

// Screen-space bearings keep distant neighbours readable at spacecraft
// scale. Dots mark in-frame peers, arrowheads point to off-screen peers.
export function drawStarlinkWeb(camera, point, links, onboard, scale, rocket) {
  canvas.hidden = !links?.length && !rocket;
  if (canvas.hidden) return;
  const w = innerWidth,
    h = innerHeight,
    ratio = Math.min(2, devicePixelRatio);
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const inverse = camera.quaternion.clone().invert();
  const labels = [];
  const ui = !document.body.classList.contains("ui-hidden");
  const bottom = ui ? document.querySelector("footer").getBoundingClientRect().top || h : h;
  const topEdge = ui && rocket ? document.querySelector("header").getBoundingClientRect().bottom : 0;
  const dock = ui && rocket && document.body.dataset.missionDock;
  const panel = dock && document.getElementById("mission").getBoundingClientRect();
  const leftEdge = dock === "left" ? panel.right : 0;
  const rightEdge = dock === "right" ? panel.left : w;
  const panels =
    ui && rocket
      ? ["telemetry", "zoom", "guide", "map", "engineStatus"]
          .map((id) => document.getElementById(id).getBoundingClientRect())
          .filter((rect) => rect.width && rect.height)
      : [];
  if (rocket) draw(rocket.links, rocket.anchor, true);
  if (links?.length) draw(links, new Vector3(), false);

  function draw(peers, anchor, radio) {
    const origin = onboard || !anchor ? new Vector3() : anchor.project(camera);
    if (
      radio &&
      (!anchor || onboard || Math.abs(origin.z) > 1 || Math.abs(origin.x) > 1 || Math.abs(origin.y) > 1)
    ) {
      // The optical axis moves when a dock or guide shifts the frustum.
      origin.set(0, 0, -1).applyMatrix4(camera.projectionMatrix);
    }
    const x = (w * (1 + origin.x)) / 2,
      y = (h * (1 - origin.y)) / 2;
    if (radio) {
      ctx.fillStyle = "#bffaff";
      ctx.strokeStyle = "#064966";
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    for (const { target, distance, name } of peers) {
      const p = target
        .clone()
        .sub(point)
        .multiplyScalar(1000 * scale)
        .sub(camera.position)
        .applyQuaternion(inverse);
      const behind = p.z >= 0;
      // Preserve bearing for objects behind the observer.
      if (behind) p.z = -0.001;
      p.applyMatrix4(camera.projectionMatrix);
      const dx = ((p.x - origin.x) * w) / 2,
        dy = ((origin.y - p.y) * h) / 2;
      const length = Math.hypot(dx, dy);
      if (length < 2) continue;
      const ux = dx / length,
        uy = dy / length;
      const vertical = uy > 0 ? bottom - y - 52 : y - topEdge - 50;
      let extent = Math.min(length, w * 0.36, h * 0.36, Math.max(42, vertical) / Math.abs(uy));
      // Shorten the bearing before it runs behind a side panel. Keep its
      // direction intact and reserve half a label on either side of the tip.
      let minX = leftEdge,
        maxX = rightEdge;
      for (const rect of panels) {
        const tip = y + uy * extent;
        if (tip < rect.top - 38 || tip > rect.bottom + 38) continue;
        if (rect.right < x - 70) minX = Math.max(minX, rect.right);
        if (rect.left > x + 70) maxX = Math.min(maxX, rect.left);
      }
      const horizontal = ux > 0 ? maxX - x - 68 : x - minX - 68;
      extent = Math.min(extent, Math.max(42, horizontal) / Math.abs(ux));
      const a = x + ux * extent,
        b = y + uy * extent;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.atan2(dy, dx));
      ctx.shadowColor = "#00192c";
      ctx.shadowBlur = 3;
      ctx.strokeStyle = rocket && !radio ? "#ffc965" : "#66edf9";
      ctx.fillStyle = "#94faff";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(radio ? 4 : Math.min(25, extent * 0.3), 0);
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
      const range = distance < 1 ? Math.round(distance * 1000) + " m" : formatDistance(distance);
      const label = name.replace("STARLINK-", "SL-") + " · " + range;
      ctx.font = "600 11px system-ui";
      const width = ctx.measureText(label).width + 16;
      const left = Math.max(minX + 4, Math.min(maxX - width - 4, a - width / 2));
      let top = Math.max(topEdge + 4, Math.min(h - 26, bottom - 34, b + (uy > 0 ? 9 : -31)));
      while (labels.some((l) => Math.abs(l.left - left) < width && Math.abs(l.top - top) < 22))
        top += b > (topEdge + bottom) / 2 ? -24 : 24;
      labels.push({ left, top });
      ctx.fillStyle = "#031322e8";
      ctx.beginPath();
      ctx.roundRect(left, top, width, 21, 6);
      ctx.fill();
      ctx.fillStyle = "#9ff6ff";
      ctx.fillText(label, left + 8, top + 14);
    }
  }
}
