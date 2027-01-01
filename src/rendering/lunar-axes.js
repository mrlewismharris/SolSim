import { Vector3 as V } from "three";
import { RotationAxis, Rotation_EQJ_EQD, RotateVector } from "astronomy-engine";

const Y = new V(0, 1, 0), rad = Math.PI / 180;

// IAU pole and prime meridian in the same Earth-fixed axes as the sky.
// Use the actual spin instead of pinning the lunar equator to Earth's.
export function lunarAxes(date, sidereal, rotation) {
  return bodyAxes("Moon", date, sidereal, rotation);
}

export function bodyAxes(body, date, sidereal, rotation = Rotation_EQJ_EQD(date)) {
  const axis = RotationAxis(body, date);
  function world(v) {
    const q = RotateVector(rotation, v);
    return new V(q.x, q.z, -q.y).applyAxisAngle(Y, -sidereal);
  }
  const pole = world(axis.north);
  const ra = axis.ra * 15 * rad;
  const node = world({
    x: -Math.sin(ra),
    y: Math.cos(ra),
    z: 0,
    t: axis.north.t,
  });
  const face = node.applyAxisAngle(pole, axis.spin * rad);
  return { pole, face, east: pole.clone().cross(face) };
}
