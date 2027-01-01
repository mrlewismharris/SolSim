import { MathUtils, Matrix4, Quaternion, Vector3 } from "three";
import { flightDuration, halfFovTangent } from "./view-flight.js";

export function logZoom(a, b, t) {
  return a * Math.pow(b / a, t);
}

// Shared by Sky and targets → Focus and the moving mission cameras.
// Pull back from a telescope view before turning, then resolve the target.
export function focusTarget(camera, target, up, start, z, fit, progress) {
  camera.up.copy(up);
  camera.lookAt(target);
  const wide = Math.min(z, 1);
  camera.quaternion.slerp(start, 1 - MathUtils.smoothstep(progress, 0, .59));
  return progress < .38
    ? logZoom(z, wide, MathUtils.smoothstep(progress, 0, .38))
    : logZoom(wide, fit, MathUtils.smoothstep(progress, .38, 1));
}

const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");

export function landmarkProgress({ elapsed, duration }) {
  const seconds = Math.min(duration * .32, flightDuration() / 1000);
  return reduced?.matches || !seconds ? 1 : Math.min(1, elapsed / seconds);
}

// Start with this instant's normal broadcast shot. Recomputing the move
// from mission time keeps the same framing on rewind and during export.
export function focusLandmark(camera, landmark, tangent, room) {
  const { target, position, up, width, height } = landmark;
  const progress = landmarkProgress(landmark);
  const start = camera.quaternion.clone();
  camera.position.lerp(position, MathUtils.smootherstep(progress, 0, .8));
  const fit = halfFovTangent * position.distanceTo(target) / Math.max(width / room.width, height / room.height);
  const zoom = focusTarget(camera, target, up, start, halfFovTangent / tangent, fit, progress);
  return halfFovTangent / zoom;
}

// Move around the subject instead of cutting through it. Bring the aim
// onto the part early, then close the range at a constant optical rate.
// At either end the view matches the corresponding shot exactly.
export function approachPart(camera, shot, part, progress, centre, defaultTangent, zoom) {
  const range = shot?.range ?? camera.position.length();
  const aim = new Vector3(0, 0, -range).applyQuaternion(camera.quaternion).add(camera.position);
  const rotation = new Quaternion().setFromRotationMatrix(
    new Matrix4().lookAt(part.position, part.target, part.up),
  );
  const turn = 1 - (1 - progress) ** 3;
  aim.lerp(part.target, turn);
  camera.quaternion.slerp(rotation, turn);
  const distance = range * (part.range / range) ** progress;
  camera.position.set(0, 0, distance).applyQuaternion(camera.quaternion).add(aim);
  if (part.floor != null && camera.position.dot(part.up) < part.floor) {
    // Keep the zoom continuous when the orbit around the part would
    // descend through the ground. Trade elevation for horizontal range.
    const offset = camera.position.clone().sub(aim);
    const height = part.floor - aim.dot(part.up);
    const horizontal = Math.sqrt(Math.max(0, distance ** 2 - height ** 2));
    const level = offset.clone().projectOnPlane(part.up).setLength(horizontal).addScaledVector(part.up, height);
    camera.position.copy(aim).add(level);
    camera.quaternion.premultiply(new Quaternion().setFromUnitVectors(offset.normalize(), level.normalize()));
  }
  const eye = centre.clone().addScaledVector(camera.position, .001);
  if (eye.length() < 6371.002) eye.setLength(6371.002);
  // Cancel any existing manual magnification at the end of the move.
  const lens = shot?.tangent ?? defaultTangent;
  const tangent = lens * (part.tangent * zoom / lens) ** progress;
  // Keep the camera's foreground limit while leaving a mounted view.
  // Otherwise use the interpolated range, including during the zoom.
  return {
    position: camera.position, range: distance, eye, tangent, ground: part.ground,
    onboard: shot?.onboard || part.onboard, nearLimit: shot?.nearLimit ?? part.nearLimit,
  };
}

// Aircraft scenes share a local metre frame and fit the lens to the free
// space between the instruments and the guide, including portrait crops.
export function aimAircraft(camera, shot, view, room, landmark, inspection = 0) {
  camera.position.copy(shot.position);
  camera.up.copy(shot.up);
  camera.lookAt(shot.target);
  camera.rotateY((1-inspection) * view.turn * MathUtils.DEG2RAD);
  camera.fov = shot.fov;
  camera.near = shot.near;
  camera.far = shot.far;
  if (!landmark) return 1 - inspection;
  const tangent = focusLandmark(camera, landmark, Math.tan(shot.fov * MathUtils.DEG2RAD / 2), room);
  camera.fov = 2 * Math.atan(tangent) * MathUtils.RAD2DEG;
  // Retain close aircraft geometry while leaving a wing or cockpit shot.
  const distance = Math.min(camera.position.distanceTo(shot.target), camera.position.distanceTo(landmark.target));
  camera.near = Math.max(shot.near, distance * .025);
  return 0;
}
