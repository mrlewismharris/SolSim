import { MathUtils } from "three";
import { events as e, driveDurations } from "./griffin-events.mjs";

// Nominal paths in metres in the lander's XZ plane. Each leg specifies
// distance and the heading to reach, measured from +Z towards +X. Ramp the
// turn rate back to zero at each waypoint so the wheels straighten at stops.
const { lerp, smoothstep, DEG2RAD } = MathUtils;

// Short acceleration and braking phases with a steady crawl in between.
function progress(elapsed, duration) {
  const ramp = Math.min(4, duration / 5);
  const t = Math.min(elapsed, duration - elapsed);
  const distance = t < ramp ? t * t / (2 * ramp) : t - ramp / 2;
  const u = distance / (duration - ramp);
  return { fraction: elapsed < duration / 2 ? u : 1 - u,
    rate: Math.min(1, t / ramp) / (duration - ramp) };
}

function traverse(x, z, heading, step, legs) {
  let yaw = heading * DEG2RAD;
  const samples = [{ x, z, yaw, curvature: 0 }];
  const drives = legs.map(([event, ...segments]) => {
    const start = samples.length - 1;
    for (const [length, degrees] of segments) {
      const count = Math.round(length / step);
      const turn = degrees * DEG2RAD - yaw;
      for (let i = 1; i <= count; i++) {
        const u = i / count;
        const tangent = yaw + turn * smoothstep(u - .5 / count, 0, 1);
        x += step * Math.sin(tangent);
        z += step * Math.cos(tangent);
        samples.push({ x, z, yaw: yaw + turn * smoothstep(u, 0, 1),
          curvature: 6 * turn * u * (1 - u) / length });
      }
      yaw = degrees * DEG2RAD;
    }
    return { time: e[event], duration: event === "wheels" ? 15 : driveDurations[event],
      start, end: samples.length - 1 };
  });

  // Geometry, odometry and the camera all sample this one path. No frame
  // integration, so paused playback, reverse seeks and exports agree.
  function at(t) {
    let index = 0, speed = 0;
    for (const { time, duration, start, end } of drives) {
      if (t <= time) break;
      if (t < time + duration) {
        const { fraction, rate } = progress(t - time, duration);
        index = lerp(start, end, fraction);
        speed = (end - start) * step * rate;
        break;
      }
      index = end;
    }
    const i = Math.floor(index), a = samples[i], b = samples[i + 1] ?? a;
    const blend = key => lerp(a[key], b[key], index - i);
    return { x: blend("x"), z: blend("z"), yaw: blend("yaw"),
      curvature: blend("curvature"), distance: index * step, index, speed };
  }
  return { samples, step, at };
}

export const flipRoute = traverse(0, 3.27, 0, .025, [
  ["wheels", [1.5, 0]],
  ["drive", [3, 0], [5, 42]],
  ["lidar", [7, -24], [7, -44]],
  ["metal", [7.5, 28], [1, 28]],
  ["dust", [5, 53], [6, -5]],
]);

export const cubeRoute = traverse(1.59, 0, 90, .005, [
  ["beacon", [1, 90], [1.5, 135], [.5, 135]],
  ["pull", [.23, 135]],
  ["survey", [2.5, 32], [1, 32], [2.5, 116]],
]);

// Clear the swept paths when scattering boulders and shaping the terrain.
// Sample at 10 cm intervals, with room for the axles at the tightest turns.
const lanes = [
  [flipRoute.samples.filter((_, i) => i % 4 === 0), 1.25],
  [cubeRoute.samples.filter((_, i) => i % 20 === 0), .35],
];
export function roverClearance(x, z) {
  let gap = Infinity;
  for (const [points, width] of lanes) {
    let d2 = Infinity;
    for (const p of points) d2 = Math.min(d2, (p.x - x) ** 2 + (p.z - z) ** 2);
    gap = Math.min(gap, Math.sqrt(d2) - width);
  }
  return gap;
}
