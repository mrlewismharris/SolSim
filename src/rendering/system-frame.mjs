import { Matrix4, MathUtils, Vector3 } from "three";
import { plutoPosition } from "./pluto.mjs";
import {
  HelioVector, Observer, ObserverVector, RotateVector, RotationAxis, Rotation_EQJ_ECL,
} from "astronomy-engine";

export const ecliptic = Rotation_EQJ_ECL();

// Positions and axes share the same J2000 ecliptic frame, with Three's Y up.
function world(vector, out) {
  const v = RotateVector(ecliptic, vector);
  return out.set(v.x, v.z, -v.y);
}

export function systemPosition({ name, scale }, time, out = new Vector3()) {
  if (name === "Sun") return out.set(0, 0, 0);
  const position = name === "Pluto" ? plutoPosition(time) : HelioVector(name, time);
  return world(position, out).multiplyScalar(scale);
}

const equatorialNorth = world({ x: 0, y: 0, z: 1 }, new Vector3());
const zeroLatLon = new Observer(0, 0, 0);
const pole = new Vector3(), meridian = new Vector3(), west = new Vector3();
const basis = new Matrix4();

export function systemOrientation(name, time, out) {
  const { north, spin } = RotationAxis(name, time);
  world(north, pole);
  if (name === "Earth") {
    // Match the globe view's Greenwich sidereal time, including precession and nutation.
    world(ObserverVector(time, zeroLatLon, false), meridian).normalize();
  } else {
    // IAU spin is measured from the ascending node on the J2000 equator.
    meridian.crossVectors(equatorialNorth, pole).normalize()
      .applyAxisAngle(pole, MathUtils.degToRad(spin % 360));
  }
  west.crossVectors(meridian, pole);
  return out.setFromRotationMatrix(basis.makeBasis(meridian, pole, west));
}
