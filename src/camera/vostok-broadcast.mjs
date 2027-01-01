import { MathUtils, Matrix4, Quaternion, Vector3 as V } from "three";
import { events as e, vostok1 } from "../spacecraft/vostok-events.mjs";
import { cabinTV } from "../spacecraft/baikonur-archive.mjs";
import { retroAxis, vostokOrbit } from "../spacecraft/vostok-orbit.js";
import { grade } from "../spacecraft/sputnik-events.mjs";
import { padRotation } from "./sputnik-broadcast.mjs";

const { smoothstep: smooth, degToRad: radians, lerp, clamp } = MathUtils;
const X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1);
const padUp = Y.clone().applyQuaternion(padRotation);
const padOrigin = padUp.clone().multiplyScalar(6371 - grade / 1000);
const capsuleY = 33.86;
const around = (axis, angle) => new Quaternion().setFromAxisAngle(axis, angle);
const local = ({ forward, up, right }) =>
  new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(forward, up, right));
const inertial = seconds => around(Y, -seconds * 2 * Math.PI / 86164.09);
const stack = f => local(f).multiply(around(Z, -radians(f.pitch))).multiply(around(Y, Math.PI / 2));
const at = t => vostokOrbit(vostok1.start + Math.round(1000 * t)).pos.flight;
let release, ignition, cutoff, descending;

function brakingRotation(f) {
  const rotation = local(f).multiply(around(Z, Math.PI / 2));
  return rotation.premultiply(new Quaternion().setFromUnitVectors(f.forward.clone().negate(), retroAxis(f)));
}

// Freeze the release and braking axes in inertial space. This prevents a
// camera seek from changing the handover or reversing a quaternion blend.
// Intermediate roll, solar acquisition and damping rates are estimates.
function attitude(f) {
  const { t } = f;
  if (t <= e.deploy) {
    const rotation = stack(f);
    // Range report p. 59. Rock about the upper supports, B towards G.
    const age = Math.max(0, t - e.intermediate);
    const angle = .013 / (18 - grade) * Math.sin(2 * Math.PI * .9 * age)
      * (1 - smooth(t, e.thrust, 0));
    return rotation.multiply(around(X, angle));
  }
  if (t >= e.hatch - 3) return local(f);
  release ??= stack(at(e.deploy));
  if (t < e.retro) {
    ignition ??= brakingRotation(at(e.retro));
    const target = inertial(t - e.retro).multiply(ignition);
    if (t >= e.stable) return target;
    const dt = Math.min(t, e.orient) - e.deploy;
    const coast = inertial(t - e.deploy).multiply(release)
      .multiply(around(new V(.22, 1, -.18).normalize(), radians(.54) * Math.max(0, dt - 8)));
    return coast.slerp(target, smooth(t, e.orient, e.stable));
  }
  // Match the changing axis in the orbit integrator during the entire burn.
  if (t <= e.retroCut) return brakingRotation(f);
  cutoff ??= brakingRotation(at(e.retroCut));
  // A timer cutoff inhibited normal separation. Integrate the pitch-up
  // and spin-down, retaining the same angular rate through physical release.
  const age = Math.max(0, Math.min(t, e.entry) - e.delay);
  const ramp = Math.min(age, 8);
  const damp = Math.max(0, t > e.entry ? e.entry - e.separate : t - e.separate);
  const spin = age - ramp + ramp * ramp / 16 - .5 * damp ** 2 / (e.entry - e.separate);
  const rotation = inertial(t - e.retroCut).multiply(cutoff).multiply(around(Z, radians(6 * spin)));
  if (t < e.entry) return rotation;
  // Settle the spherical capsule with its heavy side into the airflow,
  // then tip upright as the trajectory becomes nearly vertical.
  if (!descending) {
    const peak = at(e.peak);
    descending = local(peak).multiply(around(Z, peak.up.angleTo(peak.motion.negate())));
  }
  if (t < e.peak) return rotation.slerp(inertial(t - e.peak).multiply(descending), smooth(t, e.entry, e.peak));
  return inertial(t - e.peak).multiply(descending).slerp(local(f), smooth(t, e.peak, e.hatch - 3));
}

export function vostokPose(f) {
  const { t, up, point, followCapsule } = f;
  const rotation = attitude(f), axis = Y.clone().applyQuaternion(rotation);
  const upper = smooth(t, e.core + 1, e.core + 9);
  const free = smooth(t, e.deploy, e.deploy + 8);
  const sphere = smooth(t, e.separate, e.separate + 7);
  const focus = 19 + (31.85 - 19) * upper + free + (capsuleY - 32.85) * sphere;
  const ascent = 1 - smooth(t, 45, e.split);
  const centre = point.clone().addScaledVector(up, -grade * .001 * ascent)
    .addScaledVector(axis, .001 * focus * ascent);
  if (t >= e.intermediate && t < 0) centre.addScaledVector(up, .018).addScaledVector(axis, -.018);
  const clearance = smooth(t, e.eject, e.capsuleDrogue) * (followCapsule ? 1.15 : .8);
  // Frame each deployment independently. The pilot and brake chutes
  // are out for 24 and 25 seconds before the large white canopy fills.
  const chutes = followCapsule
    ? (.16 * smooth(t, e.eject, e.eject + .8) + .12 * smooth(t, e.capsuleDrogue - 1, e.capsuleDrogue + .6)
      + .72 * smooth(t, e.capsuleMain - 1.5, e.capsuleMain + 1))
    : smooth(t, e.eject, e.drogue + 2);
  const down = smooth(t, (followCapsule ? e.capsuleLand : e.land) + 1, (followCapsule ? e.capsuleLand : e.land) + 8);
  const aim = (followCapsule ? 15 : 6) * chutes * (1 - down);
  centre.addScaledVector(up, (aim + clearance) * .001);
  const offset = up.clone().multiplyScalar(-aim);
  if (followCapsule) offset.sub(f.capsuleOffset.clone().applyQuaternion(rotation));
  const pad = padOrigin.clone().sub(centre).multiplyScalar(1000);
  const range = 71 - 54 * upper - 6 * free - 3 * sphere + (followCapsule ? 55 : 25) * chutes;
  return { rotation, axis, top: axis, centre, focus, offset, range, pad, chutes };
}

export const vostokCameras = {
  site: "Site 1 · aerial",
  port: "Hatch · access deck",
  pad: "Railway · launch",
  engines: "Engine pit · 20 chambers",
  tracker: "Range tracker",
  climb: "Climb · looking down",
  cross: "Korolev cross",
  shroud: "Fairing · broadside",
  lattice: "Block E · hot staging",
  release: "Spacecraft separation",
  horizon: "Vostok · Earth limb",
  detail: "Cabin and instruments",
  brake: "TDU · retrofire",
  tumble: "Module separation",
  wake: "Ballistic entry",
  seat: "Ejection port",
  capsule: "Empty capsule",
  canopy: "Recovery parachutes",
};
export const windows = {
  site: [e.pad, 5], port: [e.pad, 0], pad: [e.pad, 9], engines: [e.pad, 1.5],
  tracker: [0, 90], climb: [4, e.split], cross: [e.throttle - 8, e.free + 12],
  shroud: [e.fairingCommand - 9, e.fairing + 12], lattice: [e.backup - 12, e.core + 14],
  release: [e.thirdCut - 10, e.deploy + 18], horizon: [e.deploy, e.entry],
  detail: [e.deploy + 9, e.delay], brake: [e.prepare, e.delay],
  tumble: [e.retroCut, e.separate + 12], wake: [e.separate + 10, e.hatch],
  seat: [e.hatch - 15, e.drogue + 3], capsule: [e.eject, e.end], canopy: [e.eject, e.end],
};

export const cuts = [
  [e.pad, "site"], [e.reseal - 5, "port"], [e.retract - 2, "site"],
  [e.towers - 4, "pad"], [e.key, "site"], [e.mast - 5, "pad"],
  [e.ignite - 5, "engines"], [-3.4, "pad"], [5, "tracker"], [9, "climb"],
  [31, "tracker"], [49, ""], [e.maxq - 5, "climb"], [e.maxq + 8, ""],
  [e.throttle - 3, "cross"], [e.free + 11, ""], [e.fairingCommand - 5, "shroud"],
  [e.fairing + 10, ""], [e.backup - 4, "lattice"], [e.core + 11, ""],
  [e.thirdCut - 4, "release"], [e.deploy + 9, "horizon"], [cabinTV.start, "detail"],
  [cabinTV.stop, "horizon"], [e.orient - 4, "detail"], [e.stable, "horizon"],
  [e.prepare - 4, "detail"], [e.pressurise - 5, "brake"], [e.retroCut, "tumble"],
  [e.delay + 18, "horizon"], [e.separate - 10, "tumble"], [e.separate + 11, "wake"],
  [e.hatch - 6, "seat"], [e.eject + 2.6, "canopy"], [e.capsuleDrogue - 2, "capsule"],
  [e.capsuleDrogue + 6, "canopy"], [e.capsuleMain - 1.5, "capsule"],
  [e.capsuleMain + 10, "canopy"], [e.capsuleLand - 9, "capsule"], [e.capsuleLand + 8, "canopy"],
];

export function vostokAvailable(f, id) {
  const window = windows[id];
  return !!f && !!window && f.t >= window[0] && f.t <= window[1];
}
export function vostokCamera(mode, f) {
  if (!mode || !f) return "";
  const id = mode === "auto" ? cuts.findLast(([time]) => time <= f.t)?.[1] : mode;
  return vostokAvailable(f, id) ? id : "";
}

// The empty sphere has a separate ground track, horizon and landing time.
// Keep both local offsets relative to the harness for the hardware renderer.
export function followVostok(state, mode) {
  const f = state.pos.flight;
  if (f.capsule && vostokCamera(mode, f) === "capsule") {
    const { geo, velocity } = f.capsule;
    Object.assign(f, { ...f.capsule, followCapsule: true,
      stage: f.t >= e.capsuleLand ? "Capsule landed" : "Empty capsule" });
    // Transport the recovery axes onto this subject’s own tangent plane.
    f.forward.projectOnPlane(f.up).normalize();
    f.right.crossVectors(f.forward, f.up).normalize();
    state.pos.velocity = velocity;
    state.geo = geo;
  }
  return state;
}

const stations = {
  site: [73, 53, 13], port: [12, 35, -2], pad: [-61, 18, 23],
  engines: [3, -20, 3], tracker: [7500, 92, -4700],
};

// Model coordinates are metres. Station coordinates are east, up and south
// at Site 1. All moving lenses use an explicit aim point and vertical span.
export function vostokFrame(id, f, aspect) {
  const { t, up, forward, right, altitude, pose } = f;
  const { centre, axis, rotation, offset, focus, pad } = pose;
  const ground = !!stations[id];
  const localPoint = (x, y, z) => new V(x, y - focus, z).applyQuaternion(rotation).add(offset);
  let target = new V(), position, vertical = up, span;
  const limb = Math.acos(6371 / (6371 + Math.max(0, altitude)));
  if (ground) {
    position = new V(...stations[id]).applyQuaternion(padRotation).add(pad);
    vertical = padUp;
    target = localPoint(0, 19, 0);
    if (id === "port") {
      target = localPoint(-.83, 34.15, .83);
      span = 5.4;
    } else if (id === "engines") {
      target = localPoint(0, .6, 0);
      span = 15.5;
    } else if (id === "tracker") {
      span = 55 + 10 * smooth(t, 0, 7);
    } else {
      target.addScaledVector(axis, -4 * smooth(t, 0, 4));
      span = (id === "site" ? 60 : 52) + 15 * smooth(t, 0, 6);
    }
  } else if (id === "climb") {
    position = localPoint(-16, 53, 15);
    target = localPoint(0, 20, 0);
    vertical = X.clone().applyQuaternion(rotation);
    span = 40;
  } else if (id === "cross") {
    const age = t - e.free;
    const approach = 1 - smooth(age, -6, -.6), orbit = smooth(age, 2, 7);
    const peel = smooth(age, -.6, 4.2);
    const turn = .6 * approach + 1.4 * orbit;
    target = localPoint(0, 15 - 13 * (peel - orbit), 0);
    position = new V(-Math.sin(turn), Math.cos(turn), .36 * orbit)
      .normalize().multiplyScalar(56 + 33 * peel).applyQuaternion(rotation).add(target);
    vertical = new V(0, 0, -1).applyQuaternion(rotation);
    span = 18 + 18 * approach + 31 * peel;
  } else if (id === "shroud" || id === "lattice" || id === "release") {
    const shroud = id === "shroud", lattice = id === "lattice";
    const age = t - (shroud ? e.fairing : lattice ? e.core : e.deploy);
    const part = smooth(age, -.45, shroud ? 1.25 : 3.4);
    const wide = smooth(age, shroud ? 1.35 : 3.4, shroud ? 4.2 : 8);
    const y = shroud ? 34 : lattice ? 28 : 31.9;
    target = localPoint(0, y - (lattice ? 3 : shroud ? 4 : 1) * part + (lattice ? 6.4 : shroud ? 3 : 1.9) * wide, 0);
    const range = (lattice ? 14 : 12) + (lattice ? 31 : 14) * (part - .84 * wide);
    const az = (shroud ? -3 * Math.PI / 4 : -.66) + .32 * wide;
    position = new V(Math.cos(az), .2 - .54 * wide, Math.sin(az))
      .normalize().multiplyScalar(range).applyQuaternion(rotation).add(target);
    vertical = axis;
    span = (lattice ? 9 : shroud ? 12 : 9) + (lattice ? 33 : 14) * (part - wide);
  } else if (id === "detail" || id === "brake") {
    const engine = id === "brake";
    // The TV camera looked into the cabin. Use the exterior of the
    // crew hatch as a substitute and hold the same angle for the shot.
    const cabin = smooth(t, cabinTV.start - 6, cabinTV.start)
      - smooth(t, cabinTV.stop, cabinTV.stop + 6);
    target = localPoint(0, engine ? 30.75 : lerp(32.54, capsuleY, cabin), 0);
    const az = lerp(-.6 + .48 * Math.sin((t - e.deploy) / 18), -Math.PI / 4, cabin);
    position = new V(Math.sin(az), engine ? -.58 : lerp(-.15, .33, cabin), Math.cos(az))
      .normalize().multiplyScalar(engine ? 8 : 6.3).applyQuaternion(rotation).add(target);
    vertical = axis;
    span = engine ? 7.8 : lerp(4.7, 3.15, cabin);
  } else if (id === "horizon" || id === "wake" || id === "tumble") {
    const entry = id === "wake", tumble = id === "tumble";
    const part = tumble ? smooth(t, e.separate - 1, e.separate + 6) : 0;
    const angle = limb + (entry ? .065 : -.08);
    if (entry) target.addScaledVector(forward, -.9).addScaledVector(up, .42);
    // Swing around the night side to place the rising Sun beside the capsule.
    const dawn = id === "horizon" ? smooth(t, e.sunrise - 180, e.sunrise - 35)
      * (1 - smooth(t, e.sunrise + 55, e.sunrise + 220)) : 0;
    const az = tumble ? .07 : lerp(-.363, -2.61, dawn);
    const side = right.clone().multiplyScalar(Math.cos(az)).addScaledVector(forward, Math.sin(az));
    position = target.clone().addScaledVector(side, 12 + 14 * part)
      .addScaledVector(up, (12 + 14 * part) * Math.tan(angle));
    span = entry ? 6.3 : tumble ? 8 + 14 * part : 8.5;
  } else if (id === "seat") {
    const dt = Math.max(0, t - e.eject);
    const clear = smooth(dt, .24, 2.5);
    target = offset.clone().addScaledVector(right, .55 - Math.min(6, 9 * dt) * (1 - clear));
    position = target.clone().addScaledVector(forward, 7 + 25 * clear + Math.min(14, 18 * dt))
      .addScaledVector(up, 1 + 6 * clear).addScaledVector(right, 2);
    span = 6.4 + Math.min(15, 21 * dt) + 6 * clear;
  } else {
    const empty = id === "capsule";
    const flare = pose.chutes;
    const age = t - (empty ? e.capsuleLand : e.land);
    const landed = smooth(age, 1, 9);
    const radius = 13 + (empty ? 47 : 22) * flare - (empty ? 34 : 10) * landed;
    if (empty) target.addScaledVector(right, 9 * landed);
    position = target.clone().addScaledVector(forward, radius).addScaledVector(right, .29 * radius)
      .addScaledVector(up, radius * lerp(.33, .02, smooth(age, -14, 0)) + 5 * landed);
    span = 9 + (empty ? 40 : 16) * flare - (empty ? 12 : 4) * landed;
  }
  const range = position.distanceTo(target);
  const eye = centre.clone().addScaledVector(position, .001);
  if (eye.length() < 6371.002) eye.setLength(6371.002);
  const fit = clamp(aspect / (ground ? .95 : 1.12), .2, 1);
  return { target, position, range, up: vertical, eye, ground,
    subjectRadius: id === "climb" ? 21 : undefined, tangent: span / (2 * range * fit) };
}
