import { CombineRotation, Constellation, EquatorFromVector, Rotation_ECT_EQJ, Rotation_EQJ_EQD } from "astronomy-engine";
import { Vector3 } from "three";

const rad = Math.PI / 180;
const tau = 2 * Math.PI;
// The B1875 meridians and parallels (degrees) that can intersect the
// ecliptic over our date range. Roman 1987, CDS VI/42. These are candidate
// cuts only. Check the intervening arcs against the full IAU catalogue.
// https://cdsarc.cds.unistra.fr/viz-bin/ReadMe/VI/42
const meridians = [5, 25, 49.25, 50.5, 85.5, 88.25, 118.25, 138.75, 172.75,
  213.75, 235, 238.75, 244, 264, 300, 328];
const parallels = [-20, -4, 2, 9 + 55 / 60, 19, 22 + 50 / 60];
const b1875 = Rotation_EQJ_EQD(new Date("1874-12-31T18:12:21.950Z"));

// A point at ecliptic longitude t is X cos(t) + Y sin(t). Solve for each
// grid crossing to retain even short passages through corners of regions.
export function eclipticOfDate(date) {
  const rotation = Rotation_ECT_EQJ(date);
  const [x, y] = CombineRotation(rotation, b1875).rot;
  const cuts = meridians.map(ra => {
    const c = Math.cos(ra * rad), s = Math.sin(ra * rad);
    return Math.atan2(s * x[0] - c * x[1], c * y[1] - s * y[0]);
  });
  const north = Math.atan2(y[2], x[2]), amplitude = Math.hypot(x[2], y[2]);
  for (const dec of parallels) {
    const distance = Math.acos(Math.sin(dec * rad) / amplitude);
    if (Number.isFinite(distance)) cuts.push(north - distance, north + distance);
  }
  const points = cuts.map(t => (t + tau) % tau).sort((a, b) => a - b);
  const X = new Vector3(...rotation.rot[0]), Y = new Vector3(...rotation.rot[1]);
  const arcs = points.map((angle, i) => {
    const end = points[i + 1] ?? points[0] + tau;
    const t = (angle + end) / 2;
    const pos = X.clone().multiplyScalar(Math.cos(t)).addScaledVector(Y, Math.sin(t));
    const { ra, dec } = EquatorFromVector(pos);
    return { angle, name: Constellation(ra, dec).name };
  });
  const regions = arcs.filter((arc, i) => arc.name !== arcs.at(i - 1).name);
  return { X, Y, regions };
}

let track, epoch;
const a = new Vector3(), b = new Vector3();
export function drawEcliptic(ctx, date, toView, cx, cy, focal, addLabel) {
  // The star matrix follows the observer every frame. The orbital plane
  // changes much more slowly, so reuse the celestial geometry for a day.
  if (!track || Math.abs(date - epoch) > 86400000) {
    track = eclipticOfDate(date);
    epoch = +date;
  }
  a.copy(track.X).applyMatrix3(toView);
  b.copy(track.Y).applyMatrix3(toView);
  // A great circle projects as a line. Start where the ecliptic comes
  // closest to the camera axis and clip the line before drawing dashes.
  const depth = Math.hypot(a.z, b.z);
  if (depth < 1e-8) return;
  const c = -a.z / depth, s = -b.z / depth, scale = focal / depth;
  const x = cx + scale * (c * a.x + s * b.x), y = cy - scale * (c * a.y + s * b.y);
  const dx = c * b.x - s * a.x, dy = s * a.y - c * b.y;
  let lo = -Infinity, hi = Infinity;
  for (const [p, d, max] of [[x, dx, ctx.canvas.width], [y, dy, ctx.canvas.height]]) {
    if (Math.abs(d) < 1e-8) {
      if (p < 0 || p > max) return;
      continue;
    }
    const u = -p / d, v = (max - p) / d;
    lo = Math.max(lo, Math.min(u, v));
    hi = Math.min(hi, Math.max(u, v));
  }
  if (hi <= lo) return;
  ctx.save();
  ctx.strokeStyle = "#ffbd61";
  ctx.globalAlpha = .8;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(x + lo * dx, y + lo * dy);
  ctx.lineTo(x + hi * dx, y + hi * dy);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  const centre = Math.atan2(s, c);
  const min = centre + Math.atan(lo / scale), max = centre + Math.atan(hi / scale);
  const spans = [];
  let from = lo, name = track.regions.at(-1).name;
  // Include the adjacent revolutions when the frame straddles longitude zero.
  for (const turn of [-tau, 0, tau]) {
    for (const region of track.regions) {
      const angle = turn + region.angle;
      if (angle >= max) break;
      if (angle > min) {
        const to = scale * Math.tan(angle - centre);
        const px = x + dx * to, py = y + dy * to;
        ctx.moveTo(px - 7 * dy, py + 7 * dx);
        ctx.lineTo(px + 7 * dy, py - 7 * dx);
        spans.push({ name, from, to });
        from = to;
      }
      name = region.name;
    }
  }
  spans.push({ name, from, to: hi });
  ctx.stroke();
  ctx.restore();
  for (const { name, from, to } of spans) {
    const half = ctx.measureText(name).width / 2 + 4;
    if (to - from < 2 * (half * Math.abs(dx) + 9 * Math.abs(dy))) continue;
    const pad = 17 + Math.abs(dy) * half;
    for (const fraction of [.5, .35, .65]) {
      const t = from + (to - from) * fraction;
      const px = x + dx * t, py = y + dy * t;
      if (addLabel(name, px - dy * pad, py + dx * pad, "#ffcd85") ||
          addLabel(name, px + dy * pad, py - dx * pad, "#ffcd85")) break;
    }
  }
}
