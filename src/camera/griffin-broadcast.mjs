import { MathUtils, Vector3 } from "three";
import { events as e, padHeight } from "../spacecraft/griffin-events.mjs";
import { station, broadcastStations } from "./apollo-broadcast.mjs";

const { smoothstep, lerp, degToRad } = MathUtils;
const endOfCoverage = e.detach + 25;
const ground = (site, start = e.pad, end = e.split + 10) => ({ ...site, start, end });
const onboard = (label, start, end) => ({ label, start, end });
// Estimated east/south offsets from LC-39A, in metres. The two close
// positions represent unmanned cameras. See README for location sources.
export const griffinCameras = {
  press: ground(broadcastStations.press),
  banana: ground(station("Banana Creek", -6250, 500, 12)),
  perimeter: ground(station("Pad 39A perimeter", 191, -51, 17)),
  engines: ground(station("Engine close-up", 33, -1, padHeight + 2.5), e.pad, e.pitch),
  beach: ground(station("Cape beach tracker", 1470, 3930, 14)),
  // Wait for the stack to clear the horizon at the distant tracker.
  patrick: ground(station("Patrick SFB tracker", -350, 41400, 18), e.pitch),
  boosters: onboard("Side boosters · aft", e.pad, e.sideSep + 20),
  upper: onboard("Upper stage · aft", e.pad, endOfCoverage),
  core: onboard("Core · forward", e.split, e.ses + .6),
  payload: onboard("Payload bay · forward", e.fairing - 5, endOfCoverage),
  griffin: onboard("Griffin · aft", e.detach, endOfCoverage),
};

// An original edit for the predicted flight. Empty intervals return to the
// external view without turning off the next scheduled onboard cut.
const cuts = [
  [e.pad, "press"], [e.auto, "banana"], [-18, "perimeter"],
  [-6, "engines"], [-.5, "perimeter"], [7, "beach"],
  [25, "banana"], [48, "patrick"], [e.maxq - 4, "boosters"],
  [84, "beach"], [116, "patrick"], [e.sideCut - 3, "boosters"],
  [e.sideSep + 11, "patrick"], [e.meco - 4, "upper"],
  [e.split + 3.5, "core"], [griffinCameras.core.end, "upper"],
  [e.fairing - 1.5, "payload"], [e.fairing + 8, ""],
  [e.park - 6, "upper"], [e.park + 5, ""],
  [e.tli - 4, "upper"], [e.tli + 9, ""],
  [e.detach - 5, "payload"], [e.detach + 5, "griffin"],
];
export function griffinAvailable(t, id) {
  if (!id) return t >= e.pad && t < endOfCoverage;
  const camera = griffinCameras[id];
  return !!camera && t >= camera.start && t < camera.end;
}

export function griffinCamera(mode, t) {
  if (!mode || !griffinAvailable(t)) return "";
  const id = mode === "auto" ? cuts.findLast(([start]) => t >= start)[1] : mode;
  return griffinAvailable(t, id) ? id : "";
}

function groundFrame(id, { point, up, t, pitch, forward }, aspect) {
  const site = griffinCameras[id];
  const position = site.eye.clone().sub(point).multiplyScalar(1000);
  const axis = up.clone().multiplyScalar(Math.cos(degToRad(pitch)))
    .addScaledVector(forward, Math.sin(degToRad(pitch)));
  const follow = smoothstep(t, 0, 15);
  const target = axis.clone().multiplyScalar(-16 * follow);
  let span = lerp(128, 220, follow);
  if (id === "press") span = lerp(238, 148, smoothstep(t, -180, -60)) + 68 * follow;
  if (id === "banana") span = lerp(180, 235, follow);
  if (id === "patrick") span = 245;
  if (id === "perimeter") span = lerp(132, 215, smoothstep(t, -1, 8));
  if (id === "engines") {
    const pan = smoothstep(t, 0, 6);
    target.addScaledVector(up, -29 * (1 - pan));
    span = lerp(29, 163, pan);
  }
  const range = position.distanceTo(target);
  // Tighten the long lenses as the vehicle turns end-on. A fixed field
  // would shrink all three cores to a few pixels near Max Q.
  const transverse = axis.cross(target.clone().sub(position).normalize()).length();
  const tracking = 26 + transverse * lerp(180, 137, smoothstep(t, e.sideCut, e.sideSep + 8));
  span = lerp(span, tracking, smoothstep(t, 34, 76));
  const tangent = Math.min(1.1, span / (2 * range * Math.min(1, aspect / .8)));
  const shore = id === "press" || id === "banana";
  const shoreRight = shore && point.clone().cross(site.up).normalize();
  return { position, target, range, tangent, up: site.up, eye: site.eye, shoreRight, ground: true };
}

// Mounts in the same metre-based launcher frame as griffin-models.js.
// Local +Y points through the nose and the side cores straddle the Z axis.
export function griffinFrame(id, flight, aspect) {
  if (griffinCameras[id].eye) return groundFrame(id, flight, aspect);
  const { stack, forward, up, right, point, pitch } = flight;
  const position = new Vector3(), target = new Vector3(), vertical = new Vector3(-1, 0, 0);
  let offset = stack.joint, rotation = 0, fov;
  switch (id) {
    case "boosters":
      position.set(-2.32, 12.35, .24);
      target.set(-4, -8, 0);
      fov = 77;
      break;
    case "upper":
      position.set(-2.18, .1, .62);
      target.set(-2.65, -5, .35);
      fov = 78;
      break;
    case "core":
      position.set(-1.98, -.25, .35);
      target.set(.72, 7, 0);
      offset += stack.core;
      rotation = stack.tilt;
      fov = 72;
      break;
    case "payload":
      position.set(0, 15.35, 2.22);
      target.set(0, 18.25, .95);
      vertical.set(0, 0, 1);
      fov = 94;
      break;
    case "griffin":
      position.set(0, 1.04, 1.54);
      target.set(0, -4, .1);
      vertical.set(0, 0, 1);
      offset = stack.feet;
      fov = 77;
      break;
  }
  function world(v, origin) {
    v.applyAxisAngle(localZ, rotation);
    v.y += origin;
    v.applyAxisAngle(localZ, -degToRad(pitch));
    return forward.clone().multiplyScalar(v.x).addScaledVector(up, v.y).addScaledVector(right, v.z);
  }
  const localZ = new Vector3(0, 0, 1);
  const lens = world(position, offset);
  const aim = world(target, offset);
  return {
    position: lens, target: aim, up: world(vertical, 0),
    eye: point.clone().addScaledVector(lens, .001),
    tangent: Math.tan(degToRad(fov / 2)) / Math.min(1, aspect / 1.1),
    range: lens.distanceTo(aim), onboard: true,
  };
}
