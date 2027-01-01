import { MathUtils, Vector3 } from "three";
import { evaPose, sites } from "../spacecraft/apollo-eva.js";
import { events } from "../spacecraft/apollo-events.mjs";
import { apolloTransmission, hornetTV } from "../spacecraft/apollo-archive.mjs";
import { bells, pad39A, padDeparture, trenchDepth } from "../spacecraft/apollo-launch.mjs";
import { columbiaTV, lunarTV, recoveryTV } from "./apollo-tv.mjs";

const { smoothstep, lerp, degToRad } = MathUtils;
const [lat, lon] = pad39A;
const vertical = new Vector3().setFromSphericalCoords(
  1,
  degToRad(90 - lat),
  degToRad(90 + lon),
);
const east = new Vector3(0, 1, 0).cross(vertical).normalize();
const south = east.clone().cross(vertical);
const deck = vertical.clone().multiplyScalar(6371 + trenchDepth / 1000);

// Approximate station offsets in metres east and south of LC-39A, then
// height above grade. Project onto the globe, even for the distant tracker.
export function station(label, x, z, height) {
  const up = vertical
    .clone()
    .multiplyScalar(6371000)
    .addScaledVector(east, x)
    .addScaledVector(south, z)
    .normalize();
  return { label, up, eye: up.clone().multiplyScalar(6371 + height / 1000) };
}

export const broadcastStations = {
  press: station("Press site", -3350, 3450, 12),
  overhead: station("Tower overhead", -9, 7, trenchDepth + 47),
  deck: station("Engine deck", 18, 6.35, trenchDepth + 1.8),
  pad: station("Pad perimeter", -465, -580, 9),
  tower: station("Tower 027", -9, 6, trenchDepth + 56),
  cape: station("Cape tracker", 1800, 6200, 12),
  patrick: station("Patrick AFB", 1300, 45000, 14),
};
// Keep the basin anchored to the press site as the camera follows the stack.
export const pressRight = deck.clone().cross(broadcastStations.press.up).normalize();

// Cuts measured against range zero in KSC film B-1372. Sample the clock
// directly so a seek or a change in replay speed needs no transition state.
const cuts = [
  [events.arrive, "press"],
  [-11.8, "overhead"],
  [-7.7, "deck"],
  [-1.7, "pad"],
  [5.5, "tower"],
  [10, "cape"],
  [63, "patrick"],
];
export function broadcastAvailable(t, id) {
  if (t >= hornetTV.start && t < hornetTV.stop) return !id || id === "hornet";
  if (t >= events.porch && t < events.inside2) return !id || id === "eva";
  if (t >= events.arrive && t < events.split + 5) return !id || Object.hasOwn(broadcastStations, id);
  return (!id || id === "apolloTV") && !!apolloTransmission(t);
}
export function broadcastCamera(mode, t) {
  if (!mode || !broadcastAvailable(t, mode === "auto" ? "" : mode)) return "";
  if (t >= hornetTV.start) return "hornet";
  if (t >= events.porch && t < events.inside2) return "eva";
  if (t >= events.split + 5) return "apolloTV";
  return mode === "auto" ? cuts.findLast(([start]) => t >= start)[1] : mode;
}

// Reconstructed close-ups, independent of the archived TV feed in the guide.
// Follow the activity in the landing frame. Sample either side of the clock
// to smooth individual strides without carrying camera state through seeks.
function evaFrame({ t, point, forward, up, right, landingSite }, aspect) {
  const e = events;
  const during = (start, end) => t >= start && t < end;
  const pilot = during(e.ladder2, e.secondStep + 70) ||
    during(e.wind - 20, e.wind + 23) || during(e.mobility - 12, e.call) ||
    during(e.gear - 180, e.bay - 75) || during(e.seismic - 64, e.laser - 95) ||
    during(e.laser + 78, e.littleWest) || during(e.windEnd - 80, e.inside);
  const actor = +pilot;
  const subject = evaPose(t, actor);
  let x = 0, z = 0;
  for (const dt of [-.56, -.28, 0, .28, .56]) {
    const p = evaPose(t + dt, actor) ?? subject;
    x += p.x / 5;
    z += p.z / 5;
  }
  const base = landingSite.offset.y;
  const target = new Vector3(x, base + .92, z);
  const offset = new Vector3(x, 0, z).normalize().applyAxisAngle(new Vector3(0, 1, 0), .77);
  offset.multiplyScalar(4.85);
  offset.y = 1.18;
  let span = 3.45;
  if (subject.climb > 0 || during(e.step, e.examine + 37) ||
      during(e.secondStep, e.secondStep + 46)) {
    // A fixed sight line keeps the footpad in view through the rung test.
    const high = smoothstep(subject.y, .85, 2.8);
    target.set(4.19 - high, base + 1.23 + high * 2.3, -.95);
    offset.set(1.28, .69, -4.12);
    span = 3.47;
  } else if (during(e.flag - 86, e.flag + 100) || during(e.call, e.callEnd)) {
    target.set(sites.flag.x, base + 1.13, sites.flag.z);
    offset.set(-2.1, .74, -5.1);
    span = 3.82;
  } else if (during(e.pan - 18, e.tripod + 6)) {
    offset.set(-3.7, 1.04, -2.65);
  } else if (during(e.sample - 11, e.sample + 120)) {
    offset.set(-2.6, 1.33, 3.9);
  } else if (during(e.wind - 20, e.wind + 23) || during(e.windEnd - 42, e.windEnd + 11)) {
    offset.set(-3.25, .83, 3.23);
  } else if (during(e.littleWest, e.littleWest + 192)) {
    offset.set(-2.6, 1.55, -5.2);
    span = 4.45;
  }
  const world = v => forward.clone().multiplyScalar(v.x)
    .addScaledVector(up, v.y).addScaledVector(right, v.z);
  const position = world(offset.clone().add(target));
  const range = offset.length();
  const tangent = span / (2 * range * Math.min(1, aspect / 1.12));
  return {
    position, target: world(target), range, tangent, up, ground: true,
    eye: point.clone().addScaledVector(position, .001),
  };
}

export function broadcastFrame(id, flight, aspect, auto = false, besideFilm = false) {
  if (id === "hornet") return recoveryTV(flight, aspect, besideFilm);
  if (id === "apolloTV") return columbiaTV(flight, aspect, besideFilm);
  if (id === "eva") {
    const tv = auto && lunarTV(flight, aspect, besideFilm);
    return tv || evaFrame(flight, aspect);
  }
  const { t, point, up } = flight;
  const station = broadcastStations[id];
  // Earth and sky use geocentric km. Launch hardware uses metres with
  // the origin moving with the rocket. Subtract before going to the GPU.
  const position = station.eye.clone().sub(point).multiplyScalar(1000);
  const target = up.clone().multiplyScalar(-18 * smoothstep(t, 0, 18));
  let span; // vertical field of view at the focal plane in metres
  if (id === "press") {
    target.addScaledVector(up, -20 * (1 - smoothstep(t, 0, 8)));
    span = lerp(550, 300, smoothstep(t, -21, -12));
  } else if (id === "pad") {
    target.addScaledVector(up, -26 * (1 - smoothstep(t, 0, 7)));
    span = lerp(152, 260, smoothstep(t, -1, 7));
  } else if (id === "cape") {
    // Pick up the stack above the smoke, then widen for the growing plume.
    const pickup = smoothstep(t, 5, 10) * (1 - smoothstep(t, 17, 24));
    target.addScaledVector(up, lerp(-23, 15, smoothstep(t, 11, 17)) * pickup);
    // In B-1372 the launch escape tower reappears at +17, then the
    // operator zooms in on the clearing stack through about +27.
    span = auto ? 410 + 95 * smoothstep(t, 10, 17) - 255 * smoothstep(t, 17, 27)
      + 84 * smoothstep(t, 34, 57) : lerp(265, 345, smoothstep(t, 20, 60)) + 98 * pickup;
  } else if (id === "patrick") {
    // The black-and-white tracker tightens, then pulls back from the
    // plume. Keep the vehicle visible through the feed's tracking slip.
    span = auto ? 252 - 93 * smoothstep(t, 64, 76) + 42 * smoothstep(t, 76, 118)
      + 149 * smoothstep(t, 118, 154) : 249 + 65 * smoothstep(t, 104, 145);
  } else {
    // The two tower shots and the deck shot have fixed sight lines.
    // When held manually, pan up after the flyby to keep the stack in view.
    const flyby = id === "tower";
    const follow = flyby ? smoothstep(t, 10, 15) : smoothstep(t, 0, 6);
    const aim = deck.clone().sub(point).multiplyScalar(1000);
    if (id === "overhead") {
      aim
        .addScaledVector(east, -2.4)
        .addScaledVector(south, 2.2)
        .addScaledVector(vertical, 4);
      span = 39;
    } else if (id === "deck") {
      // Look past the near fin to the service mast and outboard F-1 in camera 005.
      const [x, z] = bells[2];
      aim
        .addScaledVector(east, x)
        .addScaledVector(south, z + 1.9)
        .addScaledVector(vertical, 5.72);
      span = 9.55;
    } else {
      aim.addScaledVector(vertical, 52);
      span = 19;
    }
    target.lerp(aim, 1 - follow);
    span = lerp(span, 235, follow);
  }
  const range = position.distanceTo(target);
  // Limit wide-angle distortion when the stack passes directly overhead.
  const tangent = Math.min(1.1, span / (2 * range * Math.min(1, aspect / 0.8)));
  // When held through the pan, the tower mounts look past the edges
  // of the service decks. Keep the near plane inside the lens's lateral
  // clearance, then let it advance as the field narrows up the stack.
  const clearance = id === "deck" ? 8 : 0.8;
  const close = id === "deck" || id === "tower" || id === "overhead";
  const nearLimit = close && t < padDeparture ? clearance / (tangent * Math.max(1, aspect)) : undefined;
  return { position, target, range, tangent, eye: station.eye, up: station.up, ground: true, nearLimit };
}
