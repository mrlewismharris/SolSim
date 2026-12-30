import { Matrix4, Quaternion, Vector3 } from "three";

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
  return { range: distance, eye, tangent, ground: part.ground };
}
