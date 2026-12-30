import { MathUtils, Matrix4, Quaternion, Vector3 as V } from "three";
import { events as e, grade, sputnik1 } from "../spacecraft/sputnik-events.mjs";
import { coreDrift, sputnikAttitude, sputnikCentre } from "../spacecraft/sputnik-power.mjs";

const { smoothstep, degToRad, lerp } = MathUtils;
const Y = new V(0, 1, 0), Z = new V(0, 0, 1);
const padUp = new V().setFromSphericalCoords(1, degToRad(90 - sputnik1.lat), degToRad(90 + sputnik1.lon));
const east = Y.clone().cross(padUp).normalize();
const frame = (x, y, z) => new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
export const padRotation = frame(east, padUp, east.clone().cross(padUp));
// In 1957 the R-7 hung from the shoulder joints over the open pit.
const padOrigin = padUp.clone().multiplyScalar(6371 - grade / 1000);
// +Z points out through Block B in the pitch plane, −Z through G.
// The forward basis vector already includes the measured launch azimuth.
const blockB = new Quaternion().setFromAxisAngle(Y, Math.PI / 2);
const pulse = (t, start, peak, end) => smoothstep(t, start, peak) * (1 - smoothstep(t, peak, end));

function stackRotation({ t, forward, up, right, pitch }) {
  // Peak excursions from the 17 October range report. The intervening
  // attitude and signs of the two smaller roll excursions are estimates.
  const late = pulse(t, 282, 287, 294);
  const roll = pulse(t, 95, 100, 106) + 2 * pulse(t, 112, e.split, 119) + 5 * late;
  const rotation = frame(forward, up, right)
    .multiply(new Quaternion().setFromAxisAngle(Z, -degToRad(pitch - .5 * late)));
  if (late) rotation.multiply(new Quaternion().setFromAxisAngle(new V(1, 0, 0), degToRad(.5 * late)));
  return rotation.multiply(blockB).multiply(new Quaternion().setFromAxisAngle(Y, -degToRad(roll)));
}

// All aim points and lenses use the model's moving origin. Match the pad
// exactly, then shift focus from the stack to its 58 cm passenger. After
// release, let the spin axis coast in inertial space as Earth turns beneath.
export function sputnikPose(flight, release) {
  const { t, up, point } = flight;
  const age = Math.max(0, t - e.deploy);
  const rotation = age
    ? stackRotation(release).premultiply(new Quaternion().setFromAxisAngle(Y, -age * 2 * Math.PI / 86164.09))
    : stackRotation(flight);
  // The stationary lower guides moved about ±25 mm relative to the
  // stack at 1 Hz. Rock about the shoes, keeping their height fixed.
  const rock = Math.max(0, t - e.countdown);
  const swing = .025 / (18 - grade) * Math.sin(2 * Math.PI * rock) * (1 - smoothstep(rock, 0, 3.5));
  if (swing) rotation.premultiply(new Quaternion().setFromAxisAngle(flight.right, swing));
  const axis = Y.clone().applyQuaternion(rotation);
  const focus = sputnikCentre(t) - 14.2 * (1 - smoothstep(t, e.cutoff, e.deploy));
  const ascent = 1 - smoothstep(t, 40, e.cutoff);
  const centre = point.clone().addScaledVector(up, -grade * .001 * ascent)
    .addScaledVector(axis, focus * .001 * ascent);
  if (swing) centre.addScaledVector(up, .018).addScaledVector(axis, -.018);
  const pad = padOrigin.clone().sub(centre).multiplyScalar(1000);
  const top = Y.clone().applyQuaternion(sputnikAttitude(t)).applyQuaternion(rotation);
  const free = smoothstep(age, 0, 3.7);
  // Keep the satellite in sight through core drift. A linear dolly spends
  // most of this move too far away to resolve the antenna deployment.
  const distance = 61 - 9 * smoothstep(t, e.split + 6, e.split + 20);
  const range = distance * (7.25 / distance) ** free;
  // Bias toward the trailing rods just enough to keep the sphere prominent.
  const offset = axis.clone().multiplyScalar(1.04 * free);
  return { rotation, axis, top, focus, range, offset, centre: centre.addScaledVector(offset, -.001), pad: pad.add(offset) };
}

export const sputnikCameras = {
  aerial: "Site 1 · aerial",
  rail: "Rail approach",
  trench: "Flame trench",
  chambers: "Engine pit",
  tracker: "Range tracker",
  climb: "Climb · looking down",
  cross: "Korolev cross",
  core: "Block A · broadside",
  release: "Nose cap · separation",
  reflector: "Block A · reflector",
  horizon: "PS-1 · Earth limb",
  shell: "PS-1 · close-up",
  wake: "Entry · wake",
};
const windows = {
  aerial: [e.pad, 10], rail: [e.pad, 8], trench: [e.pad, 9],
  chambers: [e.pad, 2], tracker: [e.pad, 68], climb: [5, e.split + 2],
  cross: [e.split - 24, e.split + 14], core: [e.split, e.deploy],
  release: [e.cutoff - 4, e.deploy + 12], horizon: [e.deploy, e.end],
  reflector: [e.deploy + 1, e.deploy + 40], shell: [e.deploy + 1, e.end], wake: [e.entry, e.end],
};

const cuts = [
  [e.pad, "aerial"], [e.retract + 34, "rail"], [e.ignite - 4, "chambers"],
  [e.ignite + 3, "trench"], [-3, "rail"], [3, "tracker"],
  [8, "climb"], [23, "tracker"], [41, ""], [55, "climb"], [70, ""],
  [e.split - 4, "cross"], [e.joints + 2.8, "core"],
  [e.deploy - 6, "release"], [e.deploy + 6, "horizon"], [e.deploy + 10, "reflector"],
  [e.deploy + 22, "horizon"], [e.sunrise + 4, "shell"], [e.sunrise + 13, "horizon"],
  [e.tracking - 4, "shell"], [e.tracking + 8, "horizon"], [e.entry, "wake"],
];

export function sputnikAvailable(flight, id) {
  const bounds = windows[id];
  return !!flight && !!bounds && flight.t >= bounds[0] && flight.t <= bounds[1];
}
export function sputnikCamera(mode, flight) {
  if (!mode || !flight) return "";
  const id = mode === "auto" ? cuts.findLast(([t]) => flight.t >= t)?.[1] : mode;
  return sputnikAvailable(flight, id) ? id : "";
}

// Virtual viewpoints in metres. Ground cameras stay anchored to the launch
// site, including the range tracker as it pans through the gravity turn.
const stations = {
  aerial: [44, 43, -28], rail: [-51, 14, 0], trench: [50, 2, 12],
  chambers: [5, -18, 4], tracker: [7500, 92, -4700],
};
export function sputnikFrame(id, flight, aspect) {
  const { t, up, forward, right, pose, altitude } = flight;
  const { centre, axis, pad, rotation, offset } = pose;
  const age = t - e.deploy;
  let position, target = offset.clone(), vertical = up, span;
  const ground = !!stations[id];
  if (ground) {
    position = new V(...stations[id]).applyQuaternion(padRotation).add(pad);
    vertical = padUp;
    const rise = smoothstep(t, 0, 4);
    if (id === "chambers") {
      target.addScaledVector(axis, -12.7);
      span = 14 + 5 * smoothstep(t, 0, 2);
    } else if (id === "tracker") {
      target.addScaledVector(axis, 3 - rise * 9);
      span = 46 + 14 * rise - 18 * smoothstep(t, 20, 54);
    } else {
      const high = smoothstep(t, 4, 9);
      const bias = { aerial: -2, rail: 2, trench: -4 }[id];
      target.addScaledVector(axis, lerp(bias, -9, rise) + 7 * high);
      span = { aerial: 54, rail: 41, trench: 50 }[id] + rise * 15 - 24 * high;
    }
  } else if (id === "climb") {
    const turn = smoothstep(t, 8, 93);
    const spread = smoothstep(t, e.unlocked, e.unlocked + 2.6);
    position = new V(-16 + 7 * turn, 33, 13 + 6 * turn).applyQuaternion(rotation);
    // Put the exhaust on the right, clear of the engine gauges.
    vertical = new V(1, 0, 0).applyQuaternion(rotation);
    target.addScaledVector(axis, 1 - 14 * spread);
    span = 32 + 31 * spread;
  } else if (id === "cross") {
    // Swing over the nose in time to see the four upper joints release.
    // As the boosters fall behind, arc out to show the core still firing.
    const dt = t - e.joints;
    const approach = 1 - smoothstep(t, e.split - 5, e.split);
    const peel = smoothstep(dt, -.55, 2.65);
    const depart = smoothstep(dt, 3, 10);
    const angle = .62 * approach + 1.29 * depart;
    position = new V(-Math.sin(angle), Math.cos(angle), 0)
      .multiplyScalar(46).applyQuaternion(rotation);
    vertical = new V(0, 0, -1).applyQuaternion(rotation);
    span = 15 + 16 * approach + 10 * peel + 10 * depart;
  } else if (id === "core") {
    const dt = t - e.joints;
    const fall = smoothstep(dt, .2, 3.05);
    const clear = smoothstep(dt, 3.2, 7.75);
    const coast = smoothstep(t, e.split + 9, e.cutoff);
    target.addScaledVector(axis, 12 + 3.75 * clear - pose.focus - 15 * (fall - clear));
    // Offset from the planes of both booster pairs so their projected
    // tracks separate even in a broadside view. Ease back to the horizon.
    const broadside = right.clone().multiplyScalar(49)
      .addScaledVector(forward, -6 + 23 * coast).addScaledVector(up, 9 + 5 * coast);
    position = new V(-.91, .36, .38).normalize().applyQuaternion(rotation)
      .multiplyScalar(52 + 26 * fall).lerp(broadside, clear).add(target);
    span = 37 + 49 * (fall - clear) - 5 * coast;
  } else if (id === "release") {
    const approach = 1 - smoothstep(age, -9, 0);
    const clear = smoothstep(age, .35, 2.5);
    const drift = smoothstep(age, 3, 11);
    target.addScaledVector(axis, sputnikCentre(t) - pose.focus - .76 - .2 * (approach + drift));
    position = target.clone().addScaledVector(right, 7 + 3 * approach)
      .addScaledVector(up, 1.5).addScaledVector(axis, 3 * approach - 1 + 4 * drift);
    span = 4.65 + 1.3 * approach + .95 * clear;
  } else if (id === "reflector") {
    const { lateral, turn } = coreDrift(t);
    const body = rotation.clone().multiply(new Quaternion().setFromAxisAngle(Z, turn));
    const pivot = new V(lateral, 14 - pose.focus, 0).applyQuaternion(rotation).add(offset);
    const pullback = smoothstep(age, 13, 21);
    // Follow the hinged reflector as it opens, then widen
    // the view to reveal the much larger object that accompanied PS-1.
    target = new V(-1.2, 6.65, 1.2).multiplyScalar(1 - pullback).applyQuaternion(body).add(pivot);
    position = new V(-.19 - .35 * pullback, .27, 1).normalize().multiplyScalar(5 + 39 * pullback)
      .applyQuaternion(body).add(target);
    vertical = new V(-.17 - .66 * pullback, 1, 0).applyQuaternion(body);
    span = 2.75 + 34 * pullback;
  } else if (id === "wake") {
    const gone = smoothstep(t, e.end - 38, e.end - 20);
    const trail = lerp(.2 + .9 * smoothstep(aspect, 1.12, 1.6), .95, gone);
    const pitch = Math.acos(6371 / (6371 + altitude)) - .066;
    target.addScaledVector(forward, -trail).addScaledVector(up, -.25 * (1 - gone));
    position = target.clone().addScaledVector(right, 11).addScaledVector(up, 11 * Math.tan(pitch));
    span = lerp(6.5, 3.9, gone);
  } else {
    const close = id === "shell";
    const limb = Math.acos(6371 / (6371 + altitude));
    // Anchor the lens to the orbit normal so an upright spin axis never
    // reverses the shot. Keep a constant elevation relative to the limb.
    const side = right.clone().addScaledVector(axis.clone().projectOnPlane(up), .48).normalize();
    // Stay outside the swept volume of both 2.9 m antenna rods even
    // when precession brings their tips directly in front of the lens.
    const pitch = limb + (close ? .047 : -.055);
    const radius = close ? 3.8 : 6.9;
    target.addScaledVector(axis, close ? 0 : -1);
    position = target.clone().addScaledVector(side, radius * Math.cos(pitch))
      .addScaledVector(up, radius * Math.sin(pitch));
    span = close ? 1.17 : 5.6;
  }
  const range = position.distanceTo(target);
  const eye = centre.clone().addScaledVector(position, .001);
  // The pit lens sits below local grade. Sample the sky from the opening.
  if (eye.length() < 6371.002) eye.setLength(6371.002);
  // The climb camera is outside the 29.17 m stack. Reserve a 20 m
  // radius for the vehicle, its fins and the start of booster departure.
  const subjectRadius = id === "climb" ? 20 : undefined;
  return { target, position, range, up: vertical, eye, ground, subjectRadius,
    tangent: span / (2 * range * Math.min(1, aspect / (ground ? .8 : 1.12))) };
}
