import { Vector3 } from "three";

// Bearing of the centre pixel in the observer's local tangent plane.
// Looking straight down, screen up defines the map heading.
function direction(camera, up) {
  const east = new Vector3(up.z, 0, -up.x).normalize();
  const north = up.clone().cross(east);
  const ray = new Vector3(0, 0, 1)
    .applyMatrix4(camera.projectionMatrixInverse)
    .transformDirection(camera.matrixWorld);
  if (Math.abs(ray.dot(up)) > 0.999999)
    ray.set(0, 1, 0).applyQuaternion(camera.quaternion);
  return Math.atan2(ray.dot(east), ray.dot(north));
}

export function groundCoverage(ctx, geo, center, zoom, camera, eye, site) {
  const unit = ctx.canvas.width / (2 * Math.PI);
  const radius = Math.acos(6371 / (6371 + geo.height));
  const up = eye.clone().normalize();
  const heading = direction(camera, up);
  const origin = site || geo;
  const foot = [
    unit * (Math.PI + origin.longitude),
    unit * (Math.PI / 2 - origin.latitude),
  ];
  // Project great-circle destinations, retaining unwrapped longitude.
  function arc(path, point, lat, range, from, to, count) {
    const a = Math.sin(lat),
      b = Math.cos(lat),
      s = Math.sin(range),
      c = Math.cos(range);
    for (let i = 0; i <= count; i++) {
      const angle = from + ((to - from) * i) / count;
      const y = Math.asin(a * c + b * s * Math.cos(angle));
      const dx = Math.atan2(Math.sin(angle) * s * b, c - a * Math.sin(y));
      path.lineTo(point[0] + unit * dx, unit * (Math.PI / 2 - y));
    }
  }
  const ring = new Path2D();
  arc(ring, center, geo.latitude, radius, 0, Math.PI * 2, 96);
  ring.closePath();
  const cone = new Path2D();
  const half = Math.max(
    0.095,
    Math.atan(1 / camera.projectionMatrix.elements[0]),
  );
  cone.moveTo(...foot);
  if (site) {
    // Local compass wedge also works for observers close to either pole.
    cone.arc(
      ...foot,
      50 / zoom,
      heading - Math.PI / 2 - half,
      heading - Math.PI / 2 + half,
    );
  } else
    arc(cone, foot, geo.latitude, radius, heading - half, heading + half, 32);
  cone.closePath();
  for (const shift of [-660, 0, 660]) {
    ctx.save();
    ctx.translate(shift, 0);
    ctx.lineWidth = 3 / zoom;
    ctx.fillStyle = "#58dbff30";
    ctx.strokeStyle = "#90edff";
    ctx.fill(ring);
    ctx.stroke(ring);
    ctx.fillStyle = "#61ffbfa8";
    ctx.strokeStyle = "#9fffd9";
    ctx.fill(cone);
    ctx.stroke(cone);
    if (site) {
      ctx.beginPath();
      ctx.arc(...foot, 6 / zoom, 0, Math.PI * 2);
      ctx.fillStyle = "#a4ffda";
      ctx.fill();
    }
    ctx.restore();
  }
}
