import { Matrix4, MathUtils as M, Quaternion, Vector3 as V } from "three";
import { RotateVector, Rotation_EQJ_EQD, SiderealTime } from "astronomy-engine";
import { eciToGeodetic, geodeticToEcf } from "satellite.js";
import { lunarAxes } from "../rendering/lunar-axes.js";
import { heading, interpolate, spin } from "./earth-flight.js";

const Y = new V(0, 1, 0), Z = new V(0, 0, 1), rad = Math.PI / 180, earth = 6371;
const smooth = M.smoothstep;
const world = v => new V(v.x, v.z, -v.y);
const normal = (latitude, longitude) =>
  new V().setFromSphericalCoords(1, Math.PI / 2 - latitude, Math.PI / 2 + longitude);

export const ofDate = (rotation, v) => new V().copy(RotateVector(rotation, v));

export function surfacePoint(geo, sidereal) {
  return new V().copy(geodeticToEcf(geo)).applyAxisAngle(Z, sidereal);
}

export function artemisClock(epoch) {
  const at = t => new Date(epoch + Math.round(t * 1000));
  const theta = date => SiderealTime(date) * Math.PI / 12;
  // Date truncates fractional milliseconds. Preserve them for the two
  // nearby samples used to estimate the velocity near the surface.
  const angle = t => theta(at(t)) + spin * (t - Math.round(t * 1000) / 1000);
  return { at, angle };
}

export function artemisSite(mission) {
  const up = normal(mission.lat * rad, mission.lon * rad);
  const forward = heading(up, mission.heading);
  const exit = up.clone().multiplyScalar(earth + .03016);
  return {
    forward,
    padOffset: point => exit.clone().sub(point).multiplyScalar(1000),
    padBasis: new Matrix4().makeBasis(forward, up, forward.clone().cross(up)),
  };
}

// Build the same WGS84, lunar and camera reference frames for both
// Block 1 flights. The caller supplies the trajectory and steering laws.
export function createArtemisOrbit(mission, e, luna, inertialPoint, steering, attitude) {
  const { at, angle } = artemisClock(mission.start);
  const { forward: padForward, padOffset } = artemisSite(mission);
  const artemis2 = mission.id === "artemis2";
  return date => {
    const t = (+date - mission.start) / 1000;
    const time = M.clamp(t, e.pad, e.end);
    const d = at(time), sidereal = angle(time), rotation = Rotation_EQJ_EQD(d);
    const fixed = v => world(v).applyAxisAngle(Y, -sidereal);
    const p = inertialPoint(time, rotation);
    const geo = eciToGeodetic(p, sidereal);
    const absent = t < e.pad || t > e.end;
    const moon = fixed(ofDate(rotation, interpolate(luna, time)));
    const foot = .07916 * (1 - smooth(time, 45, 120)) + .001 * smooth(time, e.cover, e.mains);
    // Earth textures use a sphere. Preserve WGS84 height and geographic
    // coordinates nearby, geocentric distances and directions in deep space.
    const point = normal(geo.latitude, geo.longitude).multiplyScalar(earth + geo.height + foot)
      .lerp(fixed(p), smooth(geo.height, 3000, 30000));
    const relative = point.clone().sub(moon);
    // Do not differentiate across the velocity discontinuity at contact.
    const left = Math.max(0, time - .01), rightTime = Math.min(e.splash, time + .01);
    const rotationVelocity = Y.clone().cross(fixed(p)).multiplyScalar(spin);
    const inertial = time <= 0 || time >= e.splash ? rotationVelocity.clone()
      : fixed(inertialPoint(rightTime, rotation).sub(inertialPoint(left, rotation)))
        .divideScalar(rightTime - left);
    const velocity = inertial.clone().sub(rotationVelocity);
    const lunarVelocity = inertial.clone().sub(fixed(ofDate(rotation,
      interpolate(luna, time + 1).sub(interpolate(luna, time - 1)).multiplyScalar(.5))));
    // JSC uses 39,993 statute miles above the lunar surface. The distant
    // arc on Artemis I crosses back outside it before the second pass.
    const [enter, leave] = e.reenter == null ? [e.soi, e.exit]
      : time < e.far ? [e.soi, e.leave] : [e.reenter, e.exit];
    const local = time >= enter && time < leave;
    const lunarWeight = smooth(time, enter - 7200, enter + 7200) *
      (1 - smooth(time, leave - 7200, leave + 7200));
    const up = point.clone().normalize();
    // Slew the camera smoothly across reference changes. Instruments
    // switch frames at named events without mixing the two velocities.
    const travel = velocity.clone().lerp(inertial,
      smooth(time, e.meco, e.meco + 120) * (1 - smooth(time, e.entry, e.entry + 70)));
    const forward = travel.clone().projectOnPlane(up).normalize();
    if (time < 40) forward.lerp(padForward, 1 - smooth(time, 15, 40));
    if (time > e.cover - 45)
      forward.lerp(heading(up, 93), smooth(time, e.cover - 45, e.drogue + 7));
    forward.projectOnPlane(up).normalize();
    // Crossing through an almost radial leg can reverse a projected
    // velocity vector in seconds. Use a westward lunar tangent on the
    // distant arc. Blend whole camera frames across the body changes.
    if (lunarWeight) {
      const radial = relative.clone().normalize();
      const along = lunarVelocity.clone().projectOnPlane(radial).normalize();
      if (!artemis2) along.lerp(heading(radial, 270), smooth(relative.length(), 11000, 28000)).normalize();
      const basis = (x, y) => new Quaternion().setFromRotationMatrix(
        new Matrix4().makeBasis(x, y, x.clone().cross(y)));
      const q = basis(forward, up).slerp(basis(along, radial), lunarWeight);
      up.set(0, 1, 0).applyQuaternion(q);
      forward.set(1, 0, 0).applyQuaternion(q);
    }
    const direction = travel.clone().lerp(lunarVelocity, lunarWeight);
    const pitch = time <= e.pitch ? 0 : M.lerp(
      up.angleTo(direction) / rad * smooth(time, e.pitch, 24) - steering(time, p),
      180, smooth(time, e.cover - 45, e.drogue + 7));
    const axes = lunarAxes(d, sidereal, rotation);
    const lunarGeo = local ? {
      latitude: Math.asin(relative.dot(axes.pole) / relative.length()),
      longitude: Math.atan2(relative.dot(axes.east), relative.dot(axes.face)),
    } : null;
    const height = time <= 0 || time >= e.splash ? 0 : Math.max(0, geo.height);
    const earthFixed = time < (e.apogee ?? e.tli) || time >= e.entry + 1;
    const flight = {
      artemis: true, artemis2, earthFixed, t, e, point, up, forward, right: forward.clone().cross(up), moon, local, axes,
      pitch, velocity, speed: (local ? lunarVelocity : earthFixed ? velocity : inertial).length(),
      altitude: local ? relative.length() - 1737.4 : height, lunarGeo,
      padOffset: time < 75 ? padOffset(point) : null,
    };
    if (attitude) flight.attitude2 = attitude(time, rotation, fixed);
    inertial.applyAxisAngle(Y, sidereal);
    return { geo, pos: { artemis: true, artemis2, lunarMission: true, mission,
      absent, velocity: { x: inertial.x, y: -inertial.z, z: inertial.y }, flight } };
  };
}
