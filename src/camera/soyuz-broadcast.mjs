import { MathUtils, Matrix4, Quaternion, Vector3 as V } from "three";
import { cabin } from "../spacecraft/soyuz-power.mjs";
import { grade } from "../spacecraft/sputnik-events.mjs";
import { evaPose, fanSwitch } from "../spacecraft/soyuz-eva.mjs";
import { egressView } from "./soyuz-egress.mjs";
import { fieldFrame } from "../spacecraft/soyuz-field.js";
import { events, plannedEvents } from "../spacecraft/soyuz-events.mjs";
import { transferTV } from "../spacecraft/baikonur-archive.mjs";
import { soyuzOrbit } from "../spacecraft/soyuz-orbit.js";
import { integratedRamp as ramp, windingDegrees } from "../spacecraft/soyuz-recovery.js";
import { padRotation } from "./sputnik-broadcast.mjs";

const { clamp, smoothstep: smooth, lerp, degToRad: rad } = MathUtils;
const X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1);
const steppe = fieldFrame("historical").rotation;
const padUp = Y.clone().applyQuaternion(padRotation);
const padOrigin = padUp.clone().multiplyScalar(6371 - grade / 1000);
const about = (axis, angle) => new Quaternion().setFromAxisAngle(axis, angle);
const basis = f => new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(f.forward, f.up, f.right));

function attitude(f) {
  const { t, e, planned } = f;
  const local = basis(f);
  const pitch = t < e.deploy ? rad(f.pitch) : Math.PI / 2;
  // The first manual attempt ran out of daylight. Estimate the fraction
  // completed from the nine available minutes and two still needed.
  const turn = planned ? smooth(t, e.manual, e.retro - 22)
    : 9 / 11 * (smooth(t, e.manual, e.missed) - smooth(t, e.missed, e.report))
      + smooth(t, e.orient, e.retro - 22);
  const rotation = local.clone().multiply(about(Z, Math.PI * turn - pitch))
    .multiply(about(Y, Math.PI * (.5 - smooth(t, e.deploy + 22, e.deploy + 108))));
  if (t <= e.retroCut) return rotation;

  // The normal entry axis points opposite travel. Use the air-relative
  // velocity, including flight-path angle, once the stack reaches entry.
  const anti = f.motion.clone().normalize().negate();
  const align = new Quaternion().setFromUnitVectors(f.forward.clone().negate(), anti);
  rotation.premultiply(new Quaternion().slerp(align, smooth(t, e.retroCut, e.entry)));
  const upright = smooth(t, e.peak + 10, e.drogue - 2);
  if (upright === 1) rotation.copy(local);
  else if (upright > 0) rotation.slerp(local, upright);

  if (!planned) {
    // Aerodynamic stability with the service module attached brings the
    // hatch into the flow. The attitude jets initially fight the turn.
    const lead = smooth(t, e.separate + 12, e.nose);
    const oscillation = Math.sin(lead * 8 * Math.PI) * Math.sin(lead * Math.PI);
    const flip = smooth(t, e.release + 1.5, e.release + 9.5);
    const settle = Math.max(0, t - e.release - 9.5);
    const angle = Math.PI * (lead + flip) + .63 * oscillation
      + .44 * Math.sin(settle * 1.3) * Math.exp(-settle / 9);
    const spin = 20 * ramp(t, e.separate + 12, 24)
      + 160 * ramp(t, e.release + 12, 38)
      - 180 * Math.max(0, t - e.main) + windingDegrees(t, e);
    rotation.multiply(about(X, angle)).multiply(about(Y, rad(spin)));
  }
  return rotation;
}

// Freeze discarded parts in the local scene at separation. Recreate the
// initial orientation from the orbit, even on a direct seek past release.
const releases = new Map();
export function separationAttitudes(f) {
  if (f.t < f.e.separate) return;
  if (!releases.has(f.mission)) {
    const sample = t => attitude(soyuzOrbit(f.mission.start + Math.round(t * 1000), f.mission).pos.flight);
    releases.set(f.mission, {
      releaseRotation: sample(f.e.release),
      separateRotation: sample(f.e.separate),
      shieldRotation: sample(f.e.shield),
    });
  }
  return releases.get(f.mission);
}

export function soyuzPose(f) {
  const { t, e, up, point } = f;
  const rotation = attitude(f), axis = Y.clone().applyQuaternion(rotation);
  const upper = smooth(t, e.core + 1, e.core + 9);
  const free = smooth(t, e.deploy, e.deploy + 9);
  const approach = 1 - smooth(f.dockingRange, 0, 18);
  const solo = smooth(t, e.release + 1, e.release + 12);
  const focus = lerp(lerp(23, 35.5, upper), cabin, free);
  const climb = 1 - smooth(t, 50, e.split);
  const chutes = .35 * smooth(t, e.drogue, e.drogue + 4)
    + .65 * smooth(t, e.main - 1, e.main + 6);
  // Bring the default orbit view down to the contact point in time to
  // see the last metre. The dedicated canopy shot has its own framing.
  const recovery = smooth(t, e.land - 23, e.land - 4);
  const aim = 19 * chutes * (1 - recovery);
  const centre = point.clone().addScaledVector(up, (-grade * climb + aim + chutes) * .001)
    .addScaledVector(axis, (focus * climb + 3.72 * approach) * .001);
  const offset = up.clone().multiplyScalar(-aim).addScaledVector(axis, -3.72 * approach);
  const pad = padOrigin.clone().sub(centre).multiplyScalar(1000);
  const range = 86 - 56 * upper - 9 * free + 12 * approach - 14 * solo + 78 * chutes - 76 * recovery;
  return { rotation, axis, top: axis, centre, focus, offset, range, pad, chutes };
}

export const soyuzCameras = {
  site: "Site 1 · aerial",
  engines: "Engine pit · 20 chambers",
  pad: "Railway · liftoff",
  climb: "Looking down · Site 1",
  tracker: "Range tracker",
  cross: "Korolev cross",
  fairing: "Tower and fairing",
  lattice: "Block I · hot staging",
  deploy: "Spacecraft release",
  limb: "Soyuz 5 · Earth limb",
  approach: "Rendezvous · both ships",
  port: "Docking collar",
  transfer: "Spacewalk · follow crew",
  brake: "Service module · engine",
  separate: "Module separation",
  entry: "Re-entry · side view",
  hatch: "Hatch · nose first",
  canopy: "Parachute system",
  landing: "Landing · capsule",
  egress: "Recovery · exit and rescue",
};

// Keep the same camera names and lead-ins at corresponding events. The
// hatch view is specific to the failed separation.
function coverage(e, planned) {
  const windows = {
    site: [e.pad, 4], engines: [e.pad, 1.5], pad: [e.pad, 9],
    climb: [e.ignite, 95], tracker: [0, 100], cross: [e.split - 10, e.free + 12],
    fairing: [e.escape - 10, e.fairing + 11], lattice: [e.third - 10, e.skirt + 10],
    deploy: [e.thirdCut - 12, e.deploy + 26], limb: [e.deploy, e.separate],
    approach: [e.handoff, e.undock + 120], port: [e.dock - 40, e.undock + 32],
    transfer: [e.eva - 18, e.evaEnd + 10], brake: [e.deploy + 16, e.separate],
    separate: [e.retroCut, e.separate + 45], entry: [e.separate, e.drogue + 5],
    canopy: [e.drogue - 12, e.end], landing: [e.drogue, e.end],
  };
  if (!planned) {
    windows.hatch = [e.nose - 4, e.release + 1];
    windows.egress = [e.open, e.end];
  }
  const cuts = [
    [e.pad, "site"], [e.towers - 4, "pad"], [e.towers + 68, "site"],
    [e.mast - 5, "pad"], [e.ignite - 4, "engines"], [-2, "pad"], [4.5, "tracker"], [8, "climb"],
    [31, "tracker"], [e.maxq + 8, ""], [e.split - 7, "cross"], [e.free + 10, ""],
    [e.escape - 5, "fairing"], [e.fairing + 10, ""],
    [e.third - 6, "lattice"], [e.skirt + 8, ""], [e.thirdCut - 4, "deploy"],
    [e.deploy + 15, "limb"], [e.early - 5, "brake"], [e.earlyCut + 4, "limb"],
    [e.correction - 5, "brake"], [e.correctionCut + 4, "limb"],
    [e.trim - 5, "brake"], [e.trimCut + 4, "limb"],
    [e.handoff, "approach"], [e.dock - 10, "port"], [e.latch + 4, "approach"],
    [e.eva - 5, "transfer"], [e.evaEnd + 5, "approach"], [e.undock - 4, "port"],
    [e.undock + 8, "approach"], [e.undock + 85, "limb"],
    [e.adjust - 5, "brake"], [e.adjustCut + 4, "limb"],
    [e.retro - 6, "brake"], [e.retroCut, "limb"], [e.separate - 7, "separate"],
    [e.separate + 15, "entry"],
    ...(planned ? [] : [[e.nose, "hatch"], [e.release - 4, "entry"]]),
    [e.drogue - 5, "canopy"], [e.main + 8, "landing"], [e.main + 26, "canopy"],
    [e.shield - 5, "landing"], [e.shield + 8, "canopy"], [e.land - 13, "landing"],
    ...(planned ? [] : [[e.open, "egress"]]),
  ];
  return { windows, cuts };
}
export const historicalViews = coverage(events, false);
export const plannedViews = coverage(plannedEvents, true);
const views = f => f.planned ? plannedViews : historicalViews;
export function soyuzAvailable(f, id) {
  const range = f && views(f).windows[id];
  return !!range && f.t >= range[0] && f.t <= range[1];
}
export function soyuzCamera(mode, f) {
  if (!mode || !f) return "";
  const id = mode === "auto" ? views(f).cuts.findLast(([time]) => time <= f.t)?.[1] : mode;
  return soyuzAvailable(f, id) ? id : "";
}

const stations = {
  site: [80, 60, 38], engines: [2.6, -18, 3], pad: [-75, 21, 35],
  // Keep the long lens off the ground track. A pass near the zenith
  // would spin the mount in azimuth just as the boosters foreshorten.
  tracker: [7600, 92, 4500],
};

// Approximate the views down the docking axis in the television panel.
// Lens and aim in metres from the Soyuz 5 cabin, then vertical span.
const evaCameras = {
  exit: [[-.24, 5.84, 2.29], [0, 2.2, 1.55], 1.95],
  wide: [[.46, 6.54, 2.21], [0, 2.2, 1.82], 3.42],
  suit: [[.37, 6.23, 2.12], [.1, 3.73, 1.34], 1.72],
};

// Endpoints of the guided pauses. Target the affected hardware itself so
// the camera aim and the explanation marker share one point. Both the aim
// and the camera displacement below are in the vehicle's local metres.
export function soyuzIssueFrame(key, f, aspect) {
  if (f.planned) return;
  const { centre, rotation, offset, focus } = f.pose;
  let anchor, delta, span, up = f.up.clone();
  if (key === "fault") {
    // The repair bay is on Block I, below the shroud. Look through the
    // open door from the platform, clear of the next deck overhead.
    anchor = new V(0, 32.945, 1.285);
    delta = new V(.105, .055, .965);
    span = .82;
  } else if (key === "snag") {
    // The bend in the umbilical at the handrail.
    anchor = new V(-.409, cabin + 2.2, 1.217);
    delta = new V(-.54, -1.56, 2.12);
    up = Z.clone().applyQuaternion(rotation);
    span = 1.56;
  } else if (key === "fan") {
    const rig = evaPose(f.t, f.e, true);
    anchor = fanSwitch.clone().applyQuaternion(rig.quaternion).add(rig.position);
    anchor.y += cabin;
    delta = new V(-.18, -.14, 1.28).applyQuaternion(rig.quaternion);
    up = Y.clone().applyQuaternion(rig.quaternion).applyQuaternion(rotation);
    span = .34;
  } else if (key === "separate") {
    // One of the twin locks at 108 degrees on the instrument truss.
    const bay = about(Y, 3 * Math.PI / 5);
    anchor = new V(.027, cabin - .875, 1.143).applyQuaternion(bay);
    delta = new V(.31, -.33, 3.04).applyQuaternion(bay);
    span = 1.58;
  } else if (key === "seal") {
    // Offset the marker from the hatch centre onto its hot inner gasket.
    anchor = new V(.443, cabin + 1.063, 0).applyAxisAngle(Y, -Math.PI / 32);
    delta = new V(.46, .84, .21);
    span = .97;
  } else if (key === "twist") {
    // Between the four bridle eyes at .801 m and their swivel at 3 m.
    anchor = new V(0, cabin + 1.9, 0);
    delta = new V(-2.95, .41, 1.87);
    span = 1.67;
  } else if (key === "rockets") {
    // The centre of the exposed deck, with all four motor bells in view.
    // Keep the camera above the steppe in the last fraction of a second.
    anchor = new V(0, cabin - .989, 0);
    delta = new V(1.52, -clamp(1000 * f.altitude - .6, 0, 3.36), -.37);
    span = 2.88;
  } else return;
  const target = anchor.sub(new V(0, focus, 0)).applyQuaternion(rotation).add(offset);
  const position = target.clone().add(delta.applyQuaternion(rotation));
  const range = delta.length();
  const eye = centre.clone().addScaledVector(position, .001);
  if (eye.length() < 6371.002) eye.setLength(6371.002);
  const fit = clamp(aspect / 1.15, .2, 1);
  // The motor deck sits 11 mm above the bottom rim. Keep even a move
  // from the distant canopy view at least half a metre above the snow.
  const floor = key === "rockets" ? offset.dot(up) - 1000 * f.altitude - .5 : undefined;
  return { target, position, range, up, eye, floor, ground: key === "fault", tangent: span / (2 * range * fit) };
}

export function soyuzFrame(id, f, aspect, zoom = 1) {
  // At high magnification leave the midpoint of a wide formation and
  // follow the crew cabin, including beneath a fully inflated parachute.
  const detail = smooth(zoom, 1.08, 3.1);
  const { t, e, up, forward, right, altitude, pose, dockingRange } = f;
  const { centre, axis, rotation, offset, focus, pad } = pose;
  const tv = id === "transfer" && evaCameras[transferTV(f.mission, t)];
  let ground = !!stations[id];
  const local = (x, y, z) => new V(x, y - focus, z).applyQuaternion(rotation).add(offset);
  const sa = local(0, cabin, 0);
  const limb = Math.acos(6371 / (6371 + Math.max(0, altitude)));
  let position, target = sa.clone(), vertical = up, span;
  let compactLift = ["separate", "entry", "hatch", "transfer", "port"].includes(id) ? .06 : 0;
  const exterior = (x, y, z, distance) => target.clone().addScaledVector(
    new V(x, y, z).normalize().applyQuaternion(rotation), distance);
  const parallel = (x, y, z) => target.clone().addScaledVector(forward, x)
    .addScaledVector(up, y).addScaledVector(right, z);
  if (ground) {
    position = new V(...stations[id]).applyQuaternion(padRotation).add(pad);
    vertical = padUp;
    target = local(0, id === "engines" ? 0 : 23, 0);
    span = { site: 69, engines: 15, pad: 61, tracker: 72 }[id] + 14 * smooth(t, 0, 6);
  } else if (id === "climb") {
    target = local(0, 22, 0);
    position = local(-18, 62, 17);
    vertical = X.clone().applyQuaternion(rotation);
    span = 48;
  } else if (id === "cross") {
    const age = t - e.free;
    const exit = smooth(age, 2, 8), start = 1 - smooth(age, -7, -.6);
    const wide = smooth(age, -.7, 4);
    const turn = .68 * start + 1.35 * exit;
    target = local(0, 15 + 9 * start - 14 * wide + 23 * smooth(age, 1.5, 6.5), 0);
    position = exterior(-Math.sin(turn), Math.cos(turn), .35 * exit, 68 + 31 * wide);
    vertical = new V(0, 0, -1).applyQuaternion(rotation);
    span = 19 + 28 * start + 37 * wide;
  } else if (id === "fairing" || id === "lattice" || id === "deploy") {
    const lattice = id === "lattice", deploy = id === "deploy";
    const age = t - (lattice ? e.core : deploy ? e.deploy : e.fairing);
    const clear = smooth(age, -.6, lattice ? 3 : 2);
    const away = smooth(age, 3, 9);
    // Make room for the SAS motor through its short burn, then return
    // to the shroud before the two halves begin to open.
    const tower = id === "fairing" ? smooth(t, e.escape - 1.3, e.escape + .55)
      - smooth(t, e.escape + .65, e.escape + 2.8) : 0;
    target = local(0, lattice ? 28 - 3 * clear + 6 * away
      : deploy ? 36 - 2 * clear + 6 * away : 41 + 6 * tower - 3 * (clear - away), 0);
    position = exterior(lattice ? .67 : -.76, .15 - .55 * away, .81, 22 + 24 * (clear - away));
    span = deploy ? 20 + 15 * clear - 20 * away
      : (lattice ? 12 : 19 + 21 * tower) + 29 * (clear - away);
    vertical = axis;
  } else if (id === "limb" || id === "approach") {
    const wide = id === "approach";
    const distance = wide ? 7.44 + dockingRange : 0;
    target.addScaledVector(axis, distance / 2 * (1 - detail * smooth(dockingRange, 0, 5)));
    span = 14 + distance * 1.32;
    const radius = span * 1.52;
    const az = (wide ? .42 : -.62) - .11 * Math.cos(t / 130);
    position = parallel(radius * Math.sin(az), radius * Math.tan(limb + (wide ? .055 : .12)), radius * Math.cos(az));
  } else if (id === "port") {
    const close = 1 - smooth(dockingRange, .28, 1.65);
    target = local(0, cabin + 3.72 + dockingRange / 2 * (1 - detail * (1 - close)), 0);
    position = exterior(.65 - .31 * close, .12, 1, 6.8 + dockingRange);
    vertical = X.clone().applyQuaternion(rotation);
    span = 3.4 - 1.65 * close + dockingRange;
  } else if (tv) {
    const [[x, y, z], [a, b, c], height] = tv;
    target = local(a, cabin + b, c);
    if (detail) {
      const { chest } = evaPose(t, e, false);
      target.lerp(local(chest.x, cabin + chest.y, chest.z), detail);
    }
    position = local(x, cabin + y, z);
    vertical = Z.clone().applyQuaternion(rotation);
    span = height;
  } else if (id === "transfer") {
    const first = t < e.yeliseyev - 10;
    const rig = evaPose(t, e, first);
    // Pick up the moving suit between the sills. Stay above the open
    // hatch until the helmet clears it, then look across both hands.
    const { age, position: waist, chest } = rig;
    const track = smooth(age, 0, first ? 16 : 9) - smooth(age, 224, 240);
    const between = smooth(t, e.khrunov + 244, e.yeliseyev - 10);
    const port = new V(0, first ? 2.2 + 3.04 * (rig.fraction - between) : waist.y, 1.08);
    const aim = port.lerp(waist.clone().lerp(chest, .5 + .5 * detail), track);
    const pair = first ? smooth(age, 207, 215) - smooth(age, 221, 231) : 0;
    const joint = Math.sin(Math.PI * rig.fraction);
    // Keep the hatch normal vertical while the boots swing. Rolling
    // with the suit here makes a quarter turn look like a straight lift.
    const along = smooth(age, first ? 58 : 29, first ? 78 : 50)
      - (first ? smooth(age, 142, 166) : smooth(age, 163, 190));
    const side = (first ? smooth(age, 34, 46) - smooth(age, 58, 78)
      + smooth(age, 148, 169) - smooth(age, 196, 208)
      : smooth(age, 10, 16) - smooth(age, 29, 50)
      + smooth(age, 172, 192) - smooth(age, 211, 223));
    // Include the boot soles and leave both helmets clear of the
    // telemetry, zoom rail and guide in the two-hatch view.
    aim.z -= .17 * side * (1 - detail);
    aim.lerp(new V(0, 3.72, 1.53), pair * (1 - detail));
    target = local(aim.x, cabin + aim.y, aim.z);
    position = exterior(.68 - .31 * along - .41 * side + .75 * pair,
      -.72 - along * .16 - .47 * side + .61 * pair,
      1 - along * (.56 + .4 * joint) - .48 * side - .32 * pair, 4.5 + pair);
    vertical = Z.clone().lerp(X, along).normalize().applyQuaternion(rotation);
    span = 3.32 - .86 * track - .2 * along + .36 * rig.coast
      + .43 * side + 3.22 * pair * (1 - detail);
  } else if (id === "egress") {
    const view = egressView(t, e);
    const origin = sa.addScaledVector(up, -1);
    position = view.position.applyQuaternion(steppe).add(origin);
    target = view.target.applyQuaternion(steppe).add(origin);
    if (view.vertical) vertical = view.vertical.applyQuaternion(steppe);
    ground = !!view.longLens;
    span = view.span;
    compactLift = view.compactLift ?? 0;
  } else if (id === "brake") {
    target = local(0, cabin - 2, 0);
    position = exterior(.32, -.77, .6, 10);
    vertical = axis;
    span = 7.1;
  } else if (id === "separate") {
    const part = smooth(t, e.separate, e.separate + 7);
    if (!f.planned) target.addScaledVector(axis, 2.4 * part * (1 - detail));
    position = parallel(8, 5, 16 + 14 * part);
    span = 13 + 15 * part;
  } else if (id === "hatch") {
    position = parallel(6, 2, 5);
    span = 6.5;
  } else if (id === "entry") {
    const attached = 1 - smooth(t, e.release + 2, e.release + 16);
    // Keep the solar tips clear of the track panel as the service
    // module falls away. Return to the cabin for the attitude recovery.
    const split = f.planned ? 0 : smooth(t, e.release - 2, e.release + 2)
      - smooth(t, e.release + 3, e.release + 8);
    target.addScaledVector(forward, -(1.2 + 2.1 * split) * (1 - detail));
    position = parallel(2.8, 2.8, 13 + 6 * attached);
    span = 7.7 + 7.6 * attached + 3.6 * split;
  } else if (id === "canopy") {
    const flare = pose.chutes;
    const down = smooth(t, e.land, e.land + 9);
    target.addScaledVector(up, 19 * flare * (1 - down) * (1 - detail));
    position = parallel(31, 10 * smooth(altitude, .02, .25) + 2, 48 + 30 * flare);
    span = 13 + 49 * flare;
  } else {
    const contact = smooth(t, e.land - 10, e.land);
    const rest = smooth(t, e.land + 1, e.land + 11);
    // Slip beneath the base before shield release. Back out briefly
    // to show both pieces, then inspect the exposed motor deck.
    const low = smooth(t, e.shield - 5, e.shield - .8) - smooth(t, e.shield + 5, e.shield + 8);
    const drop = (smooth(t, e.shield - .5, e.shield + 1.1)
      - smooth(t, e.shield + 1.45, e.shield + 4.5)) * (1 - detail);
    target.addScaledVector(up, -2.5 * drop);
    position = parallel(4 + 3 * rest, 1 + 2 * (1 - contact) - 10 * low, 8 + 4 * rest);
    span = 6.5 + 3 * rest + 3.3 * drop - 1.6 * low;
  }
  const range = position.distanceTo(target);
  const eye = centre.clone().addScaledVector(position, .001);
  if (eye.length() < 6371.002) eye.setLength(6371.002);
  let fit = clamp(aspect / (ground ? .98 : 1.2), .2, 1);
  if (id === "egress") {
    // Pull back on narrow screens for the wingspan and the spread of
    // four canopies. Retain the close perspective through the hatch.
    const wide = t >= e.airliner && t < e.found - 4;
    fit = wide ? clamp(aspect / 1.32, .26, 1) : clamp(aspect / .9, .73, 1);
  }
  return { target, position, range, up: vertical, eye, ground, compactLift,
    subjectRadius: id === "climb" ? 28 : undefined, tangent: span / (2 * range * fit) };
}
