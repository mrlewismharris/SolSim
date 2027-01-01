import { MathUtils as M, Vector3 as V, Quaternion } from "three";
import { SiderealTime } from "astronomy-engine";
import { lunarAxes } from "../rendering/lunar-axes.js";
import { griffin1, events as e, padHeight } from "./griffin-events.mjs";
import { surfaceState } from "./griffin-surface.js";
import { pad39A } from "./apollo-launch.mjs";
import { sample } from "./missions.js";

export const griffinMount = 15.9; // foot plane above the separation joint, metres

const Y = new V(0, 1, 0),
  rad = Math.PI / 180,
  tau = Math.PI * 2;
const earth = 6371,
  moonRadius = 1737.4,
  mu = 4902.8;
const smooth = M.smoothstep;

// The camera and Griffin model share the roll towards the Sun after release.
export function griffinRotation({ t, e, pitch, thrust }, orientation, sun) {
  if (thrust) return new Quaternion().setFromUnitVectors(Y, thrust);
  const turn = smooth(t, e.acquire, e.acquire + 90);
  const localSun = sun.clone().applyQuaternion(orientation.clone().invert());
  const brake = smooth(t, e.loi - 150, e.loi - 10);
  const roll = Math.atan2(localSun.x, localSun.z) * turn * (1 - brake);
  const angle = -pitch * rad * (1 - turn) + Math.PI / 2 * brake;
  return new Quaternion().setFromAxisAngle(new V(0, 0, 1), angle).multiply(new Quaternion().setFromAxisAngle(Y, roll));
}

const epochAngle = SiderealTime(new Date(griffin1.start)) * 15 * rad;
const pad = new V().setFromSphericalCoords(
  1,
  (90 - pad39A[0]) * rad,
  (90 + pad39A[1]) * rad,
);
const course = Y.clone()
  .cross(pad)
  .normalize()
  .applyAxisAngle(pad, -1.6 * rad);
const normal = pad.clone().cross(course);
const parkingRate = Math.sqrt(398600 / 6571 ** 3);
const injection = (e.tli + e.cutoff) / 2;
// t, altitude (km), inertial angle from launch (rad), pitch from vertical.
const ascent = [
  [0, 0, 0, 0],
  [12, 0.24, 0.00078, 0],
  [30, 1.8, 0.002, 7],
  [72, 12, 0.006, 27],
  [151, 62, 0.024, 60],
  [221, 111, 0.058, 72],
  [250, 131, 0.077, 76],
  [350, 174, 0.135, 83],
  [440, 195, 0.212, 88],
  [515, 200, 0.294, 90],
  [516, 200, 0.294 + parkingRate, 90],
];

function outbound(t, rotation) {
  const dt = t - injection;
  let altitude, angle;
  if (t < e.park) {
    altitude = sample(ascent, t, 1);
    angle = sample(ascent, t, 2);
  } else {
    angle = 0.294 + (t - e.park) * parkingRate;
    altitude = 200;
    if (t >= e.tli) {
      // Earth-centred osculating transfer ellipse. Blend the parking
      // solution through a finite restart centred on nominal perigee.
      const a = 220000,
        ecc = 1 - 6571 / a;
      // Integrate a linear velocity ramp. Simply blending position with
      // smoothstep here would decelerate the stage before the burn midpoint.
      const elapsed =
        t < e.cutoff ? (t - e.tli) ** 2 / (2 * (e.cutoff - e.tli)) : dt;
      const mean = elapsed * Math.sqrt(398600 / a ** 3);
      let E = mean + Math.sign(mean) * 0.8;
      for (let i = 0; i < 9; i++)
        E -= (E - ecc * Math.sin(E) - mean) / (1 - ecc * Math.cos(E));
      const anomaly = Math.atan2(
        Math.sqrt(1 - ecc ** 2) * Math.sin(E),
        Math.cos(E) - ecc,
      );
      angle += anomaly - elapsed * parkingRate;
      altitude += a * (1 - ecc * Math.cos(E)) - 6571;
    }
  }
  const orient = (v) =>
    v.applyAxisAngle(normal, angle).applyAxisAngle(Y, rotation);
  // The stack is Earth-fixed until pitch-over. Blend into the inertial
  // ascent track without sweeping the vehicle west across the pad first.
  const up = orient(pad.clone());
  const forward = orient(course.clone());
  if (t < 52) {
    const fixed = 1 - smooth(t, e.pitch, 52);
    up.lerp(pad, fixed).normalize();
    forward.lerp(course, fixed).projectOnPlane(up).normalize();
  }
  const point = up
    .clone()
    .multiplyScalar(earth + altitude + (padHeight + 36) * .001 * (1 - smooth(t, 0, e.park)));
  return { point, up, forward, altitude };
}

const orbitRadius = moonRadius + 100,
  lowRadius = moonRadius + 15;
const omega = Math.sqrt(mu / orbitRadius ** 3);
const descentA = (orbitRadius + lowRadius) / 2;
const descentRate = Math.PI / (e.pdi - e.doi);
const ignitionSpeed = ellipse(0, descentRate, descentA, lowRadius).speed;
// Integrate a constant angular braking rate backwards from the vertical
// gate, easing the braking to zero over the final 192 s of horizontal
// flight. This preserves the nominal 590 km approach and matches the
// incoming orbit at ignition. The lander then holds its ground position.
const taper = 192;
const braking = ignitionSpeed / lowRadius / (e.vertical - e.pdi - taper / 3);
function brakingArc(t) {
  const s = Math.max(0, e.vertical - t);
  const u = Math.max(0, 1 - s / taper);
  return {
    angle: braking * (s * s / 2 - s * taper / 3 + taper ** 2 * (1 - u ** 4) / 12),
    rate: braking * (s - taper * (1 - u ** 3) / 3),
    deceleration: braking * (1 - u ** 2),
  };
}
const approachAngle = brakingArc(e.pdi).angle;
const capturePeriod = (e.circ - e.capture) / 3;
const captureA = Math.cbrt(mu * (capturePeriod / tau) ** 2);
const captureAngle = approachAngle + Math.PI + (e.doi - e.circ) * omega;

// Elapsed time since perilune. Used for three elliptical capture orbits
// and the final half orbit down from the 100 km parking altitude.
function ellipse(time, rate, a, perilune) {
  const ecc = 1 - perilune / a,
    M = rate * time;
  let E = M;
  for (let i = 0; i < 5; i++)
    E -= (E - ecc * Math.sin(E) - M) / (1 - ecc * Math.cos(E));
  const angle = Math.atan2(
    Math.sqrt(1 - ecc ** 2) * Math.sin(E),
    Math.cos(E) - ecc,
  );
  const r = a * (1 - ecc * Math.cos(E));
  // Differentiate the timed ellipse. The scheduled half orbit down to
  // ignition runs slightly slower than an unmodified Kepler orbit.
  return { angle, r, speed: rate * a * Math.sqrt(2 * a / r - 1) };
}

// A clamped cubic spline through the nominal heights (seconds to contact,
// km) keeps acceleration continuous. A kink would cause an instant pitch
// change. Both the perilune and landed vertical speeds are zero.
const heights = [
  [-780, 15], [-600, 13.4], [-420, 9.6], [-300, 5.1], [-180, 1.9],
  [-90, .42], [-55, .14], [-20, .03], [-5, .004], [0, 0],
];
const acceleration = [];
{
  // Solve the tridiagonal equations for the second derivatives once.
  const upper = [];
  for (const [i, [t, h]] of heights.entries()) {
    const left = i ? t - heights[i - 1][0] : 0;
    const right = i + 1 < heights.length ? heights[i + 1][0] - t : 0;
    const before = left ? (h - heights[i - 1][1]) / left : 0;
    const after = right ? (heights[i + 1][1] - h) / right : 0;
    const diagonal = 2 * (left + right) - left * (upper[i - 1] ?? 0);
    upper.push(right / diagonal);
    acceleration.push((6 * (after - before) - left * (acceleration[i - 1] ?? 0)) / diagonal);
  }
  for (let i = heights.length - 2; i >= 0; i--)
    acceleration[i] -= upper[i] * acceleration[i + 1];
}

function poweredDescent(t) {
  if (t >= e.touch)
    return { angle: 0, r: moonRadius, across: 0, speed: 0, thrust: Y.clone() };
  const time = t - e.touch;
  const i = heights.findLastIndex(([s]) => s <= time);
  const [a, h] = heights[i], [b, k] = heights[i + 1];
  const dt = b - a, u = (time - a) / dt, v = 1 - u;
  const A = acceleration[i], B = acceleration[i + 1];
  const r = moonRadius + v * h + u * k + dt ** 2 / 6 * ((v ** 3 - v) * A + (u ** 3 - u) * B);
  const climb = (k - h) / dt + dt / 6 * ((1 - 3 * v ** 2) * A + (3 * u ** 2 - 1) * B);
  if (t >= e.vertical)
    return { angle: 0, r, across: 0, speed: Math.abs(climb), thrust: Y.clone() };
  const { angle, rate, deceleration } = brakingArc(t);

  // Move the last 18 m across track between hazard detection and the
  // divert gate, starting and ending with no lateral speed or thrust.
  const span = e.divert - e.hazard;
  const f = M.clamp((t - e.hazard) / span, 0, 1);
  const across = .018 * (M.smootherstep(f, 0, 1) - 1);
  const lateral = .018 * 30 * f ** 2 * (1 - f) ** 2 / span;
  const side = .018 * 60 * f * (1 - f) * (1 - 2 * f) / span ** 2;

  // Resolve required thrust in the local downrange, up and right axes.
  // At ignition orbital curvature still supplies all vertical support.
  const brake = r * deceleration - 2 * climb * rate;
  const support = Math.max(0, mu / r ** 2 - r * rate ** 2 + v * A + u * B);
  const thrust = new V(-brake, support, side).normalize();
  return { angle, r, across, speed: Math.hypot(climb, r * rate, lateral), thrust };
}

function lunar(t, date, moon, sidereal) {
  const axes = lunarAxes(date, sidereal);
  const { pole, face, east } = axes;
  // Illustrative point near Mons Mouton, not a surveyed landing ellipse.
  const meridian = face.clone().applyAxisAngle(pole, -32 * rad);
  const axis = meridian.clone().cross(pole);
  const landing = meridian.applyAxisAngle(axis, -85.5 * rad);
  // Blend from the inertial orbit plane to the rotating landing meridian
  // before powered descent. Otherwise the site drifts during vertical flight.
  const spin = (e.touch - t) * tau / (27.32166 * 86400) * (1 - smooth(t, e.doi, e.pdi));
  axis.applyAxisAngle(pole, spin);
  landing.applyAxisAngle(pole, spin);
  let angle = captureAngle,
    r = orbitRadius,
    speed = Math.sqrt(mu / r),
    across = 0, thrust;
  if (t < e.capture) {
    const dt = e.capture - t;
    // Patched approach with hyperbolic excess velocity of 0.9 km/s.
    const a = mu / 0.9 ** 2,
      ecc = 1 + orbitRadius / a,
      mean = dt * Math.sqrt(mu / a ** 3);
    let h = Math.asinh(mean / ecc);
    for (let i = 0; i < 7; i++)
      h -= (ecc * Math.sinh(h) - h - mean) / (ecc * Math.cosh(h) - 1);
    r = a * (ecc * Math.cosh(h) - 1);
    angle += Math.atan2(
      Math.sqrt(ecc ** 2 - 1) * Math.sinh(h),
      ecc - Math.cosh(h),
    );
    speed = M.lerp(
      Math.sqrt(0.81 + (2 * mu) / r),
      ellipse(0, tau / capturePeriod, captureA, orbitRadius).speed,
      smooth(t, e.loi, e.capture),
    );
  } else if (t < e.circ) {
    const orbit = ellipse(
      t - e.capture,
      tau / capturePeriod,
      captureA,
      orbitRadius,
    );
    angle -= orbit.angle;
    ({ r, speed } = orbit);
  } else if (t < e.doi) {
    angle = approachAngle + Math.PI + (e.doi - t) * omega;
  } else if (t < e.pdi) {
    const orbit = ellipse(
      e.pdi - t,
      descentRate,
      descentA,
      lowRadius,
    );
    angle = approachAngle + orbit.angle;
    across = -0.018 * smooth(t, e.doi, e.pdi);
    ({ r, speed } = orbit);
  } else {
    ({ angle, r, across, speed, thrust } = poweredDescent(t));
  }
  let up = landing
    .applyAxisAngle(axis, angle)
    .addScaledVector(axis, across / r)
    .normalize();
  let forward = up.clone().cross(axis).normalize();
  if (t < e.capture - 6000) {
    const earthState = outbound(t, epochAngle - sidereal);
    const relative = earthState.point.sub(moon);
    const w = smooth(t, e.approach, e.capture - 6000);
    r = M.lerp(relative.length() - 0.0016, r, w);
    const q = new Quaternion().setFromUnitVectors(relative.normalize(), up);
    up = relative.applyQuaternion(new Quaternion().slerp(q, w));
    forward = earthState.forward
      .lerp(forward, w)
      .projectOnPlane(up)
      .normalize();
  }
  const point = moon.clone().addScaledVector(up, r + 0.0016);
  const lunarGeo = {
    latitude: Math.asin(M.clamp(up.dot(pole), -1, 1)),
    longitude: Math.atan2(up.dot(east), up.dot(face)),
  };
  return {
    point,
    up,
    forward,
    speed,
    thrust,
    // Metres along the landing tangent after the cross-track divert.
    siteOffset: t >= e.divert ? moonRadius * 1000 * Math.sin(angle) : 0,
    altitude: r - moonRadius,
    lunarGeo,
    axes,
  };
}

export function griffinOrbit(date, moon) {
  const t = (+date - griffin1.start) / 1000,
    local = t >= e.approach;
  const sidereal = SiderealTime(date) * 15 * rad;
  const state = local
    ? lunar(t, date, moon, sidereal)
    : outbound(t, epochAngle - sidereal);
  const { point, up, forward } = state;
  // Rotate the camera basis gradually as the reference changes from
  // Earth to Moon. The trajectory itself stays in the Earth-fixed frame.
  if (local && t < e.approach + 3600) {
    const earthFrame = outbound(t, epochAngle - sidereal);
    const u = smooth(t, e.approach, e.approach + 3600);
    const q = new Quaternion().setFromUnitVectors(earthFrame.up, up);
    up.copy(earthFrame.up).applyQuaternion(new Quaternion().slerp(q, u));
    forward
      .lerp(earthFrame.forward, 1 - u)
      .projectOnPlane(up)
      .normalize();
  }
  if (!local) {
    const rotationRate =
      t < e.park ? (tau / 86164) * (1 - smooth(t, 0, e.park)) : 0;
    state.speed =
      t <= 0
        ? 0
        : outbound(t + 0.05, epochAngle - sidereal - 0.05 * rotationRate).point.distanceTo(
            outbound(t - 0.05, epochAngle - sidereal + 0.05 * rotationRate).point,
          ) * 10;
  }
  const surface = surfaceState(t);
  // Share the model's moving origin with the fixed and vehicle cameras.
  // Distances along the launcher are metres from the core separation joint.
  const separation = M.clamp(t - e.detach, 0, 70);
  const age = M.clamp(t - e.split, 0, 18);
  const center = M.lerp(-7 + 16 * smooth(t, e.split, e.split + 18),
    griffinMount + surface.focus.y, smooth(t, e.detach, e.detach + 22));
  const stack = {
    joint: -center - separation * .85,
    feet: griffinMount - center,
    core: -age * 1.7 - 1.4 * Math.max(0, age - (e.ses - e.split)) ** 2,
    tilt: age * .016,
    pad: t < 50 ? pad.clone().multiplyScalar(earth).sub(point).multiplyScalar(1000) : null,
  };
  const range =
    156 -
    92 * smooth(t, e.split, e.split + 18) -
    48 * smooth(t, e.detach, e.detach + 45) +
    (surface.range - 16) * smooth(t, e.touch - 45, e.touch);
  const stage =
    t < e.split
      ? "Falcon Heavy"
      : t < e.detach
        ? "Upper stage"
        : t < e.touch
          ? "Griffin-1"
          : (surface.subject ?? (t < e.relay ? "Landed" : "Data relay"));
  // Ground speed belongs to the subject the camera is following.
  if (stage === "FLIP" || stage === "CubeRover") {
    const key = stage === "FLIP" ? "flip" : "cube";
    const { yaw, speed } = surface[key + "Drive"];
    const deploying = t < (key === "flip" ? e.wheels : e.free);
    const motion = deploying
      ? surfaceState(t + .05)[key].sub(surfaceState(t - .05)[key]).multiplyScalar(10)
      : new V(Math.sin(yaw) * speed, 0, Math.cos(yaw) * speed);
    const right = forward.clone().cross(up);
    surface.velocity = forward.clone().multiplyScalar(motion.x)
      .addScaledVector(up, motion.y).addScaledVector(right, motion.z).multiplyScalar(.001);
    state.speed = surface.velocity.length();
    // The render origin stays at the landing site. Only the readout and
    // ground track follow the subject's displacement across its tangent plane.
    const rover = surface[key];
    const radial = up.clone().multiplyScalar(moonRadius * 1000)
      .addScaledVector(forward, rover.x).addScaledVector(right, rover.z).normalize();
    const { pole, east, face } = state.axes;
    state.lunarGeo = { latitude: Math.asin(M.clamp(radial.dot(pole), -1, 1)),
      longitude: Math.atan2(radial.dot(east), radial.dot(face)) };
  }
  const flight = {
    ...state,
    moon,
    surface,
    stack,
    t,
    e,
    range,
    stage,
    local,
    landingMotion: t >= e.pdi,
    right: forward.clone().cross(up).normalize(),
    pitch: state.thrust ? Math.acos(M.clamp(state.thrust.y, -1, 1)) / rad : sample(ascent, t, 3),
    chute: 0,
  };
  const geo = {
    latitude: Math.asin(point.y / point.length()),
    longitude: Math.atan2(-point.z, point.x),
    height: point.length() - earth,
  };
  return {
    geo,
    pos: {
      lunarMission: true,
      mission: griffin1,
      absent: t < e.pad || t > e.end,
      velocity: { x: 0, y: 0, z: 0 },
      flight,
    },
  };
}
