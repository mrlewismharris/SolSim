import { Vector3, Matrix4, Quaternion, MathUtils } from "three";
import { gstime } from "satellite.js";
// Seconds from liftoff. The launch clock is published to the minute.
// https://spaceflightnow.com/2023/04/19/falcon-9-starlink-6-2-coverage/
// https://spacex.com.pl/files/2023-04/starlink-group-6-2-press-kit.pdf
export const starlink62 = {
  id: "56287",
  motion: "Reconstructed",
  name: "STARLINK-30107",
  title: "Starlink 6-2",
  vehicle: "Falcon 9",
  site: "Cape Canaveral · SLC-40",
  start: Date.parse("2023-04-19T14:31:00Z"),
  lat: 28.5619,
  lon: -80.5774,
  heading: 124,
  count: 21,
  events: [
    ["pad", -3600, "On launch pad"],
    ["countdown", -5, "Countdown"],
    ["ignite", -3, "Ignition"],
    ["lift", 0, "Liftoff"],
    ["maxq", 72, "Max Q"],
    ["meco", 145, "Main engine cutoff"],
    ["split", 148, "Stage separation"],
    ["ses", 154, "Stage 2 ignition"],
    ["fairing", 186, "Fairing release"],
    ["entry", 368, "Booster entry burn"],
    ["entryEnd", 391, "Entry cutoff"],
    ["landing", 483, "Landing burn"],
    ["touch", 506, "Drone ship landing"],
    ["seco", 516, "Stage 2 cutoff"],
    ["restart", 3263, "Orbit trim burn"],
    ["cutoff", 3266, "Final cutoff"],
    ["deploy", 3913, "Payload release"],
    ["arrays", 3943, "Solar arrays · est."],
    ["end", 3983, "Satellite in orbit"],
  ],
  // Cinematic interpolation keys: elapsed seconds, altitude (km), downrange
  // speed (km/s), pitch from vertical (degrees). Not recovered telemetry.
  ascent: [
    [-5, 0, 0, 0],
    [0, 0, 0, 0],
    [10, 0.16, 0.005, 0],
    [30, 1.65, 0.055, 7],
    [72, 12, 0.34, 25],
    [112, 36, 1.03, 49],
    [145, 68, 1.91, 65],
    [154, 76, 1.92, 66],
    [186, 100, 2.18, 69],
    [300, 172, 3.46, 79],
    [410, 222, 5.2, 85],
    [516, 265, 7.42, 90],
    [3263, 351, 7.32, 90],
    [3266, 351, 7.37, 90],
    [3983, 350, 7.37, 90],
  ],
  recovery: [
    [148, 71, 1.91, 65],
    [175, 92, 1.88, 55],
    [217, 108, 1.85, 7],
    [258, 101, 1.8, -25],
    [325, 71, 1.68, -52],
    [368, 45, 1.55, -45],
    [391, 30, 0.88, -37],
    [450, 7, 0.18, -14],
    [483, 1.7, 0.025, -3],
    [495, 0.4, 0.009, 0],
    [503, 0.028, 0.001, 0],
    [506, 0, 0, 0],
    [515, 0, 0, 0],
  ],
};
import { apollo11 } from "./apollo-events.mjs";
import { griffin1 } from "./griffin-events.mjs";
export const missions = [starlink62, apollo11, griffin1];
export const times = (m) =>
  Object.fromEntries(m.events.map(([key, t]) => [key, t]));
export function clock(t) {
  const n = Math.abs(Math.floor(t));
  return (
    "T" +
    (t < 0 ? "−" : "+") +
    [Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60]
      .map((x) => String(x).padStart(2, "0"))
      .join(":")
  );
}
// Shape-preserving cubic interpolation avoids overshoot on the pad and at touchdown.
export function sample(keys, t, k) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i],
    b = keys[i + 1],
    dt = b[0] - a[0],
    u = Math.max(0, Math.min(1, (t - a[0]) / dt));
  const slope = (j) =>
    (keys[j + 1][k] - keys[j][k]) / (keys[j + 1][0] - keys[j][0]);
  function tangent(j) {
    if (!j || j === keys.length - 1) return 0;
    const l = slope(j - 1),
      r = slope(j);
    return l * r > 0 ? (2 * l * r) / (l + r) : 0;
  }
  return (
    a[k] +
    (b[k] - a[k]) * u * u * (3 - 2 * u) +
    dt * u * (1 - u) * ((1 - u) * tangent(i) - u * tangent(i + 1))
  );
}
function distance(keys, t) {
  let km = 0;
  for (let i = 1; i < keys.length && keys[i - 1][0] < t; i++) {
    const a = keys[i - 1],
      b = keys[i],
      dt = Math.min(b[0], t) - a[0];
    km += dt * (a[2] + (dt * (b[2] - a[2])) / (2 * (b[0] - a[0])));
  }
  return km;
}
export function flight(m, t, followBooster = false) {
  const e = times(m),
    booster = followBooster && t >= e.entry - 5 && t < e.touch + 5;
  const keys = booster ? m.recovery : m.ascent;
  const altitude = sample(keys, t, 1),
    pitch = sample(keys, t, 3);
  const vertical = (sample(keys, t + 0.05, 1) - sample(keys, t - 0.05, 1)) * 10;
  const speed = Math.hypot(vertical, sample(keys, t, 2));
  const km = booster
    ? distance(m.ascent, e.split) + distance(keys, t)
    : distance(keys, t);
  return { e, t, booster, altitude, pitch, speed, km, arc: km / 6550 };
}

// Follow the estimated ground track on a sphere. Supply a nonzero tangent
// even on the pad so the native orbit camera has a stable forward axis.
export function missionOrbit(m, date, theta, followBooster = false) {
  const t = (+date - m.start) / 1000;
  if (t > times(m).end) return;
  const state = flight(m, t, followBooster);
  const rad = Math.PI / 180,
    lat = m.lat * rad,
    lon = m.lon * rad,
    heading = m.heading * rad;
  const arc = state.arc;
  const latitude = Math.asin(
    Math.sin(lat) * Math.cos(arc) +
      Math.cos(lat) * Math.sin(arc) * Math.cos(heading),
  );
  const longitude =
    Math.atan2(
      Math.sin(heading) * Math.sin(arc) * Math.cos(lat),
      Math.cos(arc) - Math.sin(lat) * Math.sin(latitude),
    ) + lon;
  const a = lon + theta;
  function tangent(l, h) {
    return {
      x: Math.cos(l) * Math.cos(a) * Math.cos(h) - Math.sin(a) * Math.sin(h),
      y: Math.cos(l) * Math.sin(a) * Math.cos(h) + Math.cos(a) * Math.sin(h),
      z: Math.sin(l) * Math.cos(h),
    };
  }
  const origin = tangent(lat, 0),
    course = tangent(lat + Math.PI / 2, heading);
  const velocity = {};
  for (const k of ["x", "y", "z"])
    velocity[k] = course[k] * Math.cos(arc) - origin[k] * Math.sin(arc);
  return {
    geo: {
      latitude,
      longitude: Math.atan2(Math.sin(longitude), Math.cos(longitude)),
      height: state.altitude + 0.05,
    },
    pos: { velocity, mission: m, flight: state, absent: t < state.e.pad },
  };
}

// Align the propagated orbital frame with deployment, then ease out the
// correction over a day. Today's elements cannot reconstruct launch-day phase.
export function handoff(m, date, elementSet, propagated, theta, atDate) {
  const end = m.start + times(m).end * 1000;
  const weight = 1 - MathUtils.smoothstep(+date - end, 0, 86400000);
  if (!weight) return propagated;
  function frame({ geo, pos }, angle) {
    const lon = geo.longitude + angle,
      lat = geo.latitude;
    const up = new Vector3(
      Math.cos(lat) * Math.cos(lon),
      Math.cos(lat) * Math.sin(lon),
      Math.sin(lat),
    );
    const along = new Vector3()
      .copy(pos.velocity)
      .projectOnPlane(up)
      .normalize();
    return new Quaternion().setFromRotationMatrix(
      new Matrix4().makeBasis(up, along, up.clone().cross(along)),
    );
  }
  if (!elementSet.alignment) {
    const d = new Date(end),
      a = gstime(d);
    const finish = missionOrbit(m, d, a);
    const projected = atDate(d, elementSet);
    elementSet.alignment = {
      rotation: frame(finish, a).multiply(frame(projected, a).invert()),
      height: finish.geo.height - projected.geo.height,
    };
  }
  const { rotation, height } = elementSet.alignment;
  const q = new Quaternion()
    .slerp(rotation, weight)
    .multiply(frame(propagated, theta));
  const up = new Vector3(1, 0, 0).applyQuaternion(q);
  const lon = Math.atan2(up.y, up.x) - theta;
  const velocity = new Vector3()
    .copy(propagated.pos.velocity)
    .applyQuaternion(new Quaternion().slerp(rotation, weight));
  return {
    geo: {
      latitude: Math.asin(up.z),
      longitude: Math.atan2(Math.sin(lon), Math.cos(lon)),
      height: propagated.geo.height + weight * height,
    },
    pos: { velocity },
  };
}
