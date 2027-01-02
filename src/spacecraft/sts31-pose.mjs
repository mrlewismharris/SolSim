import { MathUtils, Matrix4, Quaternion, Vector3 } from "three";
import { heading } from "./earth-flight.js";
import { sts31 } from "./sts31-events.mjs";
import { gearHeight } from "./sts31-orbiter.js";

const { smoothstep, DEG2RAD: rad } = MathUtils;
const v = (...args) => new Vector3(...args);
const x = v(1, 0, 0), y = v(0, 1, 0), z = v(0, 0, 1);
const basis = (forward, up, right) =>
  new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(forward, up, right));

// Rockwell SSV80-1 pp. 40-41. Convert Shuttle stations (inches, aft
// positive) to the orbiter model's origin half way along the bay sill.
export const tankHeight = 56.14;
export const boosterSpacing = 250.5 * .0254;
export const sill = (336.5 + 14) * .0254;
export const orbiterStation = tankHeight - (741 + 236 - 327.2) * .0254 - 18.52;
export const onStack = v(sill, orbiterStation, 0);
// Stack axes run towards Discovery, up the tank and towards the port wing.
// The same axes are south, up, west on the fixed launch platform.
const stackBasis = basis(y, x, z.clone().negate());
const vertical = v().setFromSphericalCoords(1, (90 - sts31.lat) * rad, (90 + sts31.lon) * rad);
const south = heading(vertical, 180);
export const padRotation = basis(south, vertical, south.clone().cross(vertical));
const pad = vertical.clone().multiplyScalar(6371.03016);

export function sts31Pose(f) {
  const { t, e, forward, up, right, roll, pitch } = f;
  const angle = (90 - pitch) * rad;
  const rotation = basis(forward, up, right)
    .multiply(new Quaternion().setFromAxisAngle(z, angle))
    .multiply(new Quaternion().setFromAxisAngle(x, roll));
  const stack = rotation.clone().multiply(stackBasis);
  // Keep the hold-downs stationary while transferring the origin from
  // the exit plane to the orbiter. Ease only the camera target at staging.
  const fixed = 1 - smoothstep(t, 16, 110);
  const height = smoothstep(t, e.touch - 70, e.touch - 30) * gearHeight(angle);
  const origin = f.point.clone().addScaledVector(up, .001 * (height + 30.16 * fixed))
    .addScaledVector(onStack.clone().applyQuaternion(stack), .001 * fixed);
  const wide = 1 - smoothstep(t, e.tank + 4, e.tank + 19);
  const offset = v(sill - 3.8, orbiterStation - 28, 0).applyQuaternion(stack).multiplyScalar(wide);
  const centre = origin.clone().addScaledVector(offset, -.001);
  const base = offset.clone().sub(onStack.clone().applyQuaternion(stack));
  const pose = {
    centre, rotation, offset, axis: x.clone().applyQuaternion(rotation), focus: 0,
    stack, base, range: 55 + wide * 32,
    pad: pad.clone().sub(centre).multiplyScalar(1000),
  };
  if (f.landingOffset) {
    pose.runway = basis(f.runway, up, f.runway.clone().cross(up));
    pose.field = f.landingOffset.clone().applyQuaternion(pose.runway).addScaledVector(up, -height);
    pose.floor = pose.field.dot(up);
  }
  return pose;
}
