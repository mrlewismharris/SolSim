// Reconstructed recovery in the field frame. Distances in metres east,
// up and south from the capsule. The reported sequence is known. The
// aircraft path, drop pattern and intervals between shots are estimates.
import { MathUtils, Vector3 as V } from "three";
const { smoothstep: smooth } = MathUtils;

export function airlinerPosition(t, e) {
  return new V(162 * (t - e.reportPosition), 1650, -190);
}

// The pilot takes a few steps clear of the wall, staying beside the SA.
export const waiting = new V(1.88, 1.56, 0);
export const pilotSteps = [
  { x: 1.68, z: .12, yaw: -.21, age: -2.5 },
  { x: 1.86, z: -.095, yaw: .13, age: 0 },
  { x: 2.12, z: .116, yaw: -.27, age: 1.08 },
  { x: 1.92, z: -.14, yaw: -1.97, age: 2.35 },
  { x: 1.84, z: .107, yaw: -2.79, age: 3.42 },
];

// Landing positions are separated by more than one inflated canopy.
// Finish in a loose semicircle with the first rescuer at arm's length.
const stride = .62;
export const team = [
  // delay, steps, bearing, final x and z
  [0, 26, -.035, 3.02, -.095],
  [1.45, 30, .535, 2.68, 1.11],
  [3.3, 25, -.79, 2.85, -1.29],
  [4.4, 36, -.39, 5.5, -.26],
].map(([delay, steps, bearing, x, z]) => {
  const heading = new V(-Math.cos(bearing), 0, -Math.sin(bearing));
  const goal = new V(x, 0, z);
  const start = goal.clone().addScaledVector(heading, -stride * steps);
  const yaw = Math.atan2(heading.x, heading.z);
  const face = Math.atan2(waiting.x - x, waiting.z - z);
  return { delay, steps, goal, start, heading, yaw, face };
});

export function rescuePose(t, e, index) {
  const { delay, steps, heading, start, yaw, face } = team[index];
  const age = t - e.rescueLand - delay, travel = age - 5;
  const arrive = travel - steps / 2;
  const step = MathUtils.clamp(travel * 2, 0, steps);
  const pace = smooth(travel, -.18, .27) * (1 - smooth(arrive, -.36, .08));
  const position = start.clone().addScaledVector(heading, stride * step);
  // Pendulum motion dies away as the boots meet the ground. At ground
  // contact the rig takes over the roll, crouch and canopy release.
  const air = Math.min(0, age);
  const sway = smooth(-air, 0, 1.35);
  position.x += 1.25 * air + sway * .27 * Math.sin(.92 * air + index);
  position.y = -5.15 * air;
  position.z += sway * .28 * Math.sin(1.13 * air - index);
  const turn = smooth(arrive, -.26, .65);
  const angle = yaw + .123 * sway * Math.cos(air * .63 + index)
    + turn * Math.atan2(Math.sin(face - yaw), Math.cos(face - yaw));
  return { age, arrive, step, pace, position, angle };
}

export function rescuePrints(index) {
  const { start, steps, yaw, heading } = team[index];
  const side = new V(heading.z, 0, -heading.x);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const sign = i % 2 ? 1 : -1;
    // At full stride the planted foot leads the body's centre by
    // half a step plus the 6 cm offset from ankle to sole centre.
    const foot = i > 0 && i < steps ? .37 : 0;
    const { x, z } = start.clone().addScaledVector(heading, stride * i + foot)
      .addScaledVector(side, sign * (.113 + .009 * Math.sin(5 * i)));
    return { x, z, yaw: yaw - Math.PI / 2 + sign * .13, age: i ? 5 + i / 2 : 0 };
  });
}
