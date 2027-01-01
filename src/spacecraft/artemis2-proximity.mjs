import { MathUtils, Vector3 } from "three";
import { coast } from "./artemis-hardware.js";

const axis = new Vector3(1, 0, 0);
const { smoothstep, lerp } = MathUtils;
const foot = .3048;
export const dockingEye = 86.96;
export const pivot = 73;
export const sideMark = new Vector3(0, 76.16, 2.59);
export const axialMark = new Vector3(0, 78.2, 0);

// Reconstructed relative motion, in metres in Orion's rotating frame.
// Start with the two interface rings together. Undo Orion's backflip
// on the stage so it maintains its own attitude until its thermal turn.
// The 300 and 30 ft stops are design distances, not measured ranges.
export function proximity(t, e) {
  const age = t - e.detach;
  const ramp = (a, b) => smoothstep(t, a, b);
  const flip = Math.PI * (ramp(e.detach + 56, e.detach + 232) - ramp(e.depart + 150, e.uss - 90));
  const turn = ramp(e.approach + 390, e.side - 450);
  const disposal = ramp(e.uss + 50, e.disposal - 60);
  const rotation = -flip - (turn - disposal) * Math.PI / 2;
  // A spring impulse, a drift and a braking impulse of equal area.
  const spring = 1.04, far = 300 * foot, near = 30 * foot;
  const outward = (far + dockingEye - 82 + 79.79 - 82) / spring;
  const separation = spring * (coast(age, .47) - coast(age - outward, .47));
  const centre = new Vector3(0, pivot - 82 - separation, 0)
    .applyAxisAngle(axis, -flip);
  centre.y += 82;
  if (age >= 232) {
    const first = ramp(e.manual, e.approach) - ramp(e.approach + 110, e.approach + 390);
    const second = ramp(e.side - 450, e.side) - ramp(e.side + 110, e.depart);
    const retreat = ramp(e.approach + 110, e.approach + 390);
    const hold = lerp(far, 130 * foot, retreat);
    const gap = lerp(hold, near, first + second);
    const yaw = ramp(e.detach + 232, e.detach + 340) * (1 - ramp(e.depart - 105, e.depart));
    // Stay on the bore line during station keeping. Small lateral
    // motions stand in for the pilot's manual alignment corrections.
    const drift = yaw * (.018 + .0022 * gap);
    centre.set(drift * Math.sin(age / 17),
      dockingEye + gap + lerp(79.79 - pivot, sideMark.z, turn)
        + 1.8 * coast(t - e.depart, 36) + 15.36 * coast(t - e.uss, 14.5)
        - 4 * coast(t - e.disposal, 2),
      drift * Math.sin(age / 23) - (turn - disposal) * (sideMark.y - pivot));
    centre.y -= 82;
    centre.applyAxisAngle(axis, Math.PI - flip);
    centre.y += 82;
  }
  const target = axialMark.clone().lerp(sideMark, turn);
  target.y -= pivot;
  target.applyAxisAngle(axis, rotation).add(centre);
  return { flip, centre, target, rotation };
}
