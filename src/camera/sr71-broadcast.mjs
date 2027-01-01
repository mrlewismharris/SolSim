import { Euler, MathUtils, Quaternion, Vector3 } from "three";
import { events as e } from "../spacecraft/sr71-events.mjs";
import { missionNear } from "./mission-depth.js";
import { beale } from "../spacecraft/sr71-site.mjs";
import { spectatorScale } from "./spectator.mjs";

export const sr71Cameras = {
  runway: "Runway tracker",
  spectator: "Ground spectator",
  chase: "Chase",
  profile: "Port wing",
  nose: "Forward quarter",
  cockpit: "Tandem canopies",
  engines: "J58 exhausts",
  inlet: "Starboard inlet",
  dorsal: "Dorsal camera",
  survey: "Overhead",
  tanker: "Tanker formation",
  boom: "Refuelling boom",
  brake: "Braking parachute",
};

// Some of the longest chapters are quiet runs at constant speed. Cut by
// elapsed time, including on a reverse seek into a chapter.
export const sr71Cuts = [
  [e.pad, "nose"], [e.countdown, "cockpit"], [e.roll - 2, "engines"],
  [e.roll + 4, "runway"], [e.roll + 7, "spectator"], [e.rotate - 2, "chase"], [e.lift + 3, "profile"],
  [e.gearUp + 13, "dorsal"], [e.gearUp + 24, "nose"],
  [e.refuel - 35, "tanker"], [e.refuel - 7, "boom"], [e.refuel + 9, "tanker"],
  [e.release - 4, "boom"], [e.release + 6, "tanker"], [e.release + 20, "chase"],
  [e.sound - 5, "engines"], [e.sound + 4, "profile"], [e.sound + 22, "chase"],
  [e.sound + 508, "inlet"], [e.sound + 527, "chase"], [e.first - 35, "survey"], [e.first - 8, "nose"],
  [e.first + 7, "dorsal"], [e.first + 17, "chase"], [e.turn, "profile"],
  [e.turn + 16, "survey"], [e.right - 4, "chase"], [e.right + 14, "nose"],
  [e.second - 46, "cockpit"], [e.second - 12, "nose"], [e.unstart + 3, "inlet"],
  [e.unstart + 9, "chase"], [e.record, "profile"], [e.descend, "survey"],
  [e.descend + 18, "nose"], [e.tower - 20, "dorsal"], [e.tower - 4, "profile"],
  [e.tower + 6, "chase"], [e.approach, "nose"], [e.gearDown, "profile"],
  [e.touch - 14, "dorsal"], [e.touch - 5, "runway"], [e.chute - .45, "brake"],
  [e.jettison + 1.8, "nose"],
];

export function sr71Available(f, id) {
  if (!f || f.t < e.pad || f.t > e.end || !Object.hasOwn(sr71Cameras, id)) return false;
  if (id === "tanker" || id === "boom") return f.t >= e.refuel - 40 && f.t <= e.release + 22;
  if (id === "runway") return f.t <= e.lift + 4 || f.t >= e.touch - 6;
  if (id === "spectator") return f.t >= e.roll && f.t <= e.lift;
  if (id === "brake") return f.t >= e.touch && f.t <= e.jettison + 1.9;
  return true;
}
export function sr71Camera(mode, f) {
  if (!mode || !f) return "";
  const id = mode === "auto" ? sr71Cuts.findLast(([t]) => t <= f.t)?.[1] : mode;
  return sr71Available(f, id) ? id : "";
}

const { DEG2RAD: rad, smoothstep, lerp } = MathUtils;
const v = (...xyz) => new Vector3(...xyz);
export function airframeRotation(f) {
  return new Euler(f.roll, Math.PI / 2 - f.heading - f.yaw, f.pitch, "YZX");
}

// The starboard cone travels along the nacelle centreline. Move around
// the aircraft before closing in, even from a manual view behind the jet.
function inspect(position, target, axis, k) {
  const end = v(4.6, 1.96, 7.35);
  const a = position.clone().normalize(), b = end.clone().normalize();
  const swing = new Quaternion().setFromUnitVectors(a, b);
  const direction = a.applyQuaternion(new Quaternion().slerp(swing, smoothstep(k, 0, .75)));
  const range = lerp(position.length(), end.length(), smoothstep(k, .38, 1));
  position.copy(direction).multiplyScalar(range);
  target.lerp(v(-1.82, .2, 4.22), k);
  axis.lerp(v(0, 1, 0), k).normalize();
}

// Body coordinates are metres, +X forward, +Y up and +Z starboard.
// Width and height are half-apertures in the plane through the subject.
export function sr71Frame(f, view, room, focus = 0) {
  const id = view.mode === "third" ? f.cameraId : view.mode;
  const yaw = view.yaw * rad, pitch = view.pitch * rad;
  const basis = airframeRotation(f);
  const position = v(), target = v(0, .4, 0), up = v(0, 1, 0);
  const drift = Math.sin(f.t * .031);
  let width = 18.5, height = 7, mounted = false;
  switch (id) {
    case "spectator": {
      position.set(610 - f.runwayX, 1.7 - f.agl, 174 - f.runwayZ);
      position.applyAxisAngle(up, Math.PI/2 - beale.heading - basis.y);
      const scale = spectatorScale(f.t - (e.roll + 7));
      width *= scale;
      height *= scale;
      break;
    }
    case "runway":
      position.set(20, 1.15 - f.agl, 65);
      height += Math.min(9, f.agl * .18);
      break;
    case "chase":
      position.set(-48, 8 + 2 * drift, 13);
      width = 15.4;
      height = 8.1 + 6*Math.abs(Math.sin(f.roll));
      target.set(-5.6, .52, .8);
      break;
    case "profile":
      position.set(8 * drift, 6, -54);
      break;
    case "nose":
      position.set(41, 8 + 3 * drift, (2*smoothstep(f.t, 40, 90) - 1) * (31 + 3 * drift));
      width = 14.8;
      height = 7.5;
      break;
    case "cockpit":
      position.set(15, 4.15, -7);
      target.set(9.33, .92, 0);
      width = 3.15; height = 1.85; mounted = true;
      break;
    case "engines":
      position.set(-27, 2.8, 4.6);
      target.set(-13.4, .52, 1.5 + 2.72 * smoothstep(view.zoom, 1, 4));
      width = 7.2; height = 3.85; mounted = true;
      break;
    case "inlet":
      position.set(5.6, 2.25, 8);
      target.set(-1.82, .2, 4.22);
      width = 2.32; height = 1.61; mounted = true;
      break;
    case "dorsal":
      position.set(-9.6, 2.8, 0);
      target.set(10, .65, 0);
      width = 13; height = 7.6; mounted = true;
      break;
    case "survey":
    case "bird":
      position.set(0, 62, 0);
      up.set(Math.cos(id === "bird" ? yaw : .72), 0, Math.sin(id === "bird" ? yaw : .72));
      height = 18.3; width = 18.3; mounted = true;
      break;
    case "tanker":
      position.set(-16, 34, -91);
      // At long focal lengths centre the receiver instead of magnifying
      // the empty space between the two aircraft.
      target.set(18, 5, 0).lerp(v(4.9, 1.07, 0), smoothstep(view.zoom, 1, 4));
      width = 47; height = 21;
      break;
    case "boom":
      position.set(1, 7, -15);
      target.set(5.3, 1.7, 0).lerp(v(4.9, 1.07, 0), smoothstep(view.zoom, 1, 4));
      width = 7.4; height = 4.1; mounted = true;
      break;
    case "brake": {
      // Ease back to keep both objects in frame through release.
      // The aircraft continues down the runway as the chute collapses.
      const travel = 27*smoothstep(f.t, e.jettison-.5, e.jettison+1.9);
      position.set(-39-travel, 8, -66);
      target.set(-13-travel, 1, 0);
      width = 37+travel; height = 10;
      break;
    }
    case "horizon":
    case "free":
      position.set(11.75, 1.94, 0);
      target.set(Math.cos(yaw)*Math.cos(pitch), Math.sin(pitch), Math.sin(yaw)*Math.cos(pitch)).add(position);
      width = .5; height = .34; mounted = true;
      break;
    default:
      position.set(46*Math.cos(yaw)*Math.cos(pitch), 46*Math.sin(pitch), 46*Math.sin(yaw)*Math.cos(pitch));
      height += 11 * Math.abs(Math.sin(pitch));
  }
  // Ordinary tracking cameras keep the horizon level through the turn.
  // Mounted lenses bank with the aircraft.
  if (!mounted) {
    const level = new Quaternion().setFromEuler(basis).invert()
      .multiply(new Quaternion().setFromAxisAngle(v(0, 1, 0), basis.y));
    position.applyQuaternion(level);
    up.applyQuaternion(level);
    if (id === "nose" || id === "profile") height += 4 * Math.abs(Math.sin(f.roll));
  }
  if (focus) {
    inspect(position, target, up, focus);
    width = lerp(width, 1.93, focus);
    height = lerp(height, 1.32, focus);
  }
  for (const vector of [position, target, up]) vector.applyEuler(basis);
  position.y = Math.max(.52 - f.agl, position.y);
  const distance = position.distanceTo(target);
  const tangent = Math.min(2.6, Math.max(width / room.width, height / room.height) /
    distance / lerp(view.zoom, 1, focus));
  const clearance = Math.max(.1, f.agl + position.y) / Math.hypot(1, tangent);
  // Banking with the aircraft does not put the lens inside it. In
  // particular the overhead view is 62 m away. Only the free cockpit
  // lens needs the onboard plane. Keep the dorsal fins in the foreground.
  const mount = {
    position, range: distance, onboard: id === "horizon" || id === "free",
    nearLimit: id === "dorsal" ? .5 : undefined,
  };
  const near = missionNear(distance, mounted && !focus ? mount : null, id, clearance);
  return { position, target, up, near, far: 850000, fov: 2 * Math.atan(tangent) / rad };
}
