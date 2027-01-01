import { Euler, MathUtils, Quaternion, Spherical, Vector3 } from "three";
import { events as e } from "../spacecraft/spirit-events.mjs";
import { tower } from "../spacecraft/spirit-site.mjs";
import { missionNear } from "./mission-depth.js";
import { logZoom } from "./guide-focus.mjs";
import { spectatorScale } from "./spectator.mjs";

export const spiritCameras = {
  field: "Airfield tracker",
  spectator: "Ground spectator",
  crossing: "Tractor and telephone line",
  quarter: "Forward quarter",
  chase: "Chase",
  profile: "Port side",
  radial: "Whirlwind engine",
  skid: "Wheels and tail skid",
  wing: "Wing leading edge",
  strut: "Wing strut",
  dorsal: "Above the tail",
  survey: "Overhead",
  boats: "Fishing boat",
  tower: "Eiffel Tower",
};

// Use the same cuts for an event jump, Highlights and the unabridged clock.
export const spiritCuts = [
  [e.pad,"quarter"], [e.start-4,"radial"], [e.start+9,"profile"],
  [e.countdown,"quarter"], [e.roll+4,"radial"], [e.tail-6,"skid"],
  [e.tail+5,"chase"], [e.tail+9,"spectator"], [e.lift-4,"field"], [e.lift+3,"crossing"],
  [e.tractor+2,"chase"], [e.wires-3,"crossing"], [e.wires+2,"dorsal"], [e.wires+12,"quarter"],
  [e.sound-10,"survey"], [e.sound+4,"profile"], [e.cape-8,"strut"],
  [e.cape+8,"quarter"], [e.waves-8,"chase"], [e.waves+5,"profile"],
  [e.nova-10,"dorsal"], [e.nova+7,"quarter"], [e.breton-10,"survey"],
  [e.breton+5,"chase"], [e.johns-10,"profile"], [e.johns+5,"quarter"],
  [e.fog-12,"dorsal"], [e.fog+7,"chase"], [e.ice-12,"quarter"],
  [e.ice+4,"wing"], [e.ice+14,"chase"], [e.dawn-12,"dorsal"],
  [e.dawn+4,"profile"], [e.blind-10,"strut"], [e.blind+8,"quarter"],
  [e.boats-7,"boats"], [e.boats+6,"profile"], [e.ireland-10,"chase"],
  [e.ireland+7,"quarter"], [e.england-10,"survey"], [e.england+6,"profile"],
  [e.plymouth-9,"quarter"], [e.plymouth+6,"profile"],
  [e.cherbourg-10,"quarter"], [e.cherbourg+7,"chase"], [e.paris-14,"tower"],
  [e.paris+23,"profile"], [e.field-12,"dorsal"], [e.field+4,"quarter"],
  [e.approach-8,"chase"], [e.touch-19,"profile"], [e.touch-5,"field"],
  [e.touch+5,"skid"], [e.turn-9,"quarter"], [e.cutoff-5,"radial"], [e.cutoff+2,"profile"],
];

export function spiritAvailable(f, id) {
  if (!f || f.t < e.pad || f.t > e.end || !Object.hasOwn(spiritCameras, id)) return false;
  if (id === "crossing") return f.t >= 2 && f.t <= e.wires+4;
  if (id === "spectator") return f.t >= e.tail && f.t <= e.lift;
  if (id === "field") return Math.abs(f.t) <= 6 || Math.abs(f.t-e.touch) <= 7;
  if (id === "boats") return Math.abs(f.t-e.boats) <= 9;
  if (id === "tower") return Math.abs(f.t-e.paris) <= 65;
  return true;
}

export function spiritCamera(mode, f) {
  if (!mode || !f) return "";
  const id = mode === "auto" ? spiritCuts.findLast(([t]) => f.t >= t)?.[1] : mode;
  return spiritAvailable(f, id) ? id : "";
}

const { DEG2RAD: rad, smoothstep, lerp } = MathUtils;
const v = (...xyz) => new Vector3(...xyz);
export const spiritRotation = f => new Euler(f.roll, Math.PI/2 - f.heading - f.yaw, f.pitch, "YZX");

// Principal extremities relative to the main axle, in metres. Fit the
// projected *near* wing as well as the far wing, even in a steep bank.
const silhouette = [
  [.33,2.26,7.01], [-1.8,2.26,7.01], [.33,2.26,-7.01], [-1.8,2.26,-7.01],
  [0,-.381,1.35], [0,-.381,-1.35], [1.59,.05,0], [1.59,2.73,0],
  [1.92,1.39,0], [-6.51,2.63,0], [-6.51,1.1,0], [-5.9,1.6,2], [-5.9,1.6,-2],
].map(p => v(...p));

function fit(eye, target, up, body, room) {
  const los = target.clone().sub(eye).normalize();
  const right = v().crossVectors(los,up).normalize();
  const top = v().crossVectors(right,los);
  const p = v();
  let tangent = 0;
  for (const point of silhouette) {
    p.copy(point).applyEuler(body).sub(eye);
    tangent = Math.max(tangent,
      Math.max(Math.abs(p.dot(right))/room.width, Math.abs(p.dot(top))/room.height) / p.dot(los));
  }
  return 1.13*tangent;
}

// Approach from outside the leading edge. Swing before reducing the
// stand-off so an aft camera cannot take a shortcut through the wing.
function inspectIce(eye, target, up, k) {
  const end = v(2.15,2.91,4.55);
  const a = eye.clone().normalize(), b = end.clone().normalize();
  const turn = new Quaternion().setFromUnitVectors(a,b);
  const r = lerp(eye.length(),end.length(),smoothstep(k,.5,1));
  eye.copy(a).applyQuaternion(new Quaternion().slerp(turn,smoothstep(k,0,.75))).multiplyScalar(r);
  target.lerp(v(.33,2.24,3.1),k);
  up.lerp(v(0,1,0),k).normalize();
}

// Establish the view over the wing, pan with a level horizon, then
// tighten the lens. Neither the eye nor the pan depends on broadcast cuts.
export function spiritFocusFrame(landmark, room, progress) {
  const { position, up, target, width, height } = landmark;
  const start = new Spherical().setFromVector3(v(0, 3.4, 0).sub(position));
  const end = new Spherical().setFromVector3(target.clone().sub(position));
  const delta = end.theta - start.theta;
  const turn = smoothstep(progress, .15, .8);
  const aim = v().setFromSphericalCoords(end.radius, lerp(start.phi, end.phi, turn),
    start.theta + Math.atan2(Math.sin(delta), Math.cos(delta)) * turn).add(position);
  const wide = Math.max(.55, .35 / room.height);
  const fit = Math.max(width / room.width, height / room.height) / end.radius;
  const tangent = logZoom(wide, Math.min(wide, fit), smoothstep(progress, .44, 1));
  return { position, target: aim, up, near: 1, far: 180000, fov: 2*Math.atan(tangent)/rad };
}

export function spiritFrame(f, view, room, focus = 0) {
  const id = view.mode === "third" ? f.cameraId : view.mode;
  const body = spiritRotation(f);
  const yaw = view.yaw*rad, pitch = view.pitch*rad;
  const position = v(), target = v(-1.65,1.52,0), up = v(0,1,0);
  const drift = Math.sin(f.t*.054);
  let level = false, world = false, detail = false, w = 5.6, h = 2.9;
  switch (id) {
    case "spectator":
      position.set(515-f.runwayX, 1.68-f.agl, 94-f.runwayZ);
      world = true;
      break;
    case "field":
      // A fixed lens on the side of each grass strip, looking across it.
      position.set((f.t < e.touch/2 ? 844 : -247)-f.runwayX, 2.1-f.agl, 48-f.runwayZ);
      position.applyAxisAngle(up, Math.PI/2-f.runway.heading);
      world = true;
      break;
    case "crossing":
      // Let the obstacles pass under the axle in the same frame. Keep
      // the road and line well clear of the lower edge of the image.
      position.set(-18,10,-29);
      target.set(-.1,-2.35,0);
      w = 13; h = 8.3;
      level = true;
      break;
    case "quarter":
      position.set(14+drift, 5.5+1.8*drift, 13);
      level = true;
      break;
    case "chase":
      position.set(-21,6+drift,4+3*drift);
      target.set(-2,1.4,0);
      level = true;
      break;
    case "profile":
      position.set(4*drift,4+2*drift,-20);
      target.set(-2.1,1.5,0);
      level = true;
      break;
    case "radial":
      position.set(3.9,2.16,3.55);
      target.set(1.12,1.41,.08);
      w = 1.75; h = 1.56; detail = true;
      break;
    case "skid":
      position.set(-4,.57,7.5);
      target.set(-2.2,.48,0).lerp(v(0,0,1.35),smoothstep(view.zoom,1,4));
      w = 4.65; h = 1.85; detail = true;
      break;
    case "wing":
      position.set(2.16,2.98,6.75);
      target.set(.29,2.3,2.8);
      w = 2.42; h = 1.29; detail = true;
      break;
    case "strut":
      position.set(1.14,1.88,-4.85);
      target.set(.38,1.27,0);
      w = 2.8; h = 1.72; detail = true;
      break;
    case "dorsal":
      position.set(-6.55,3.07,.21);
      target.set(.1,2.15,.2);
      w = 5.3; h = 2.84; detail = true;
      break;
    case "survey":
    case "bird":
      position.set(-1,25,0);
      up.set(Math.cos(id === "bird" ? yaw : .53),0,Math.sin(id === "bird" ? yaw : .53));
      break;
    case "boats":
    case "tower": {
      // Put the real landmark just beyond the fuselage in projection.
      // Side-step the sightline to keep it clear of the high wing.
      const paris = id === "tower";
      const away = paris ? v(f.towerX,f.altitude*1000-tower.elevation-155,f.towerZ)
        : v(f.boatX,f.altitude*1000-2.5,f.boatZ);
      const side = v().crossVectors(away,up).normalize();
      position.copy(away).normalize().multiplyScalar(paris ? 24 : 29)
        .addScaledVector(side,paris ? 5.6 : 5).add(v(0,paris ? 4 : 9,0));
      if (!paris) {
        target.set(0,-1,0);
        w = 11.2; h = 6.8;
      }
      world = true;
      break;
    }
    case "horizon":
    case "free":
      position.set(.48,2.82,0);
      target.set(Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch),Math.sin(yaw)*Math.cos(pitch)).add(position);
      w = .54; h = .36; detail = true;
      break;
    default:
      position.set(18*Math.cos(yaw)*Math.cos(pitch),18*Math.sin(pitch),18*Math.sin(yaw)*Math.cos(pitch));
      level = true;
  }
  if (level || world) {
    if (!world) position.applyAxisAngle(up,body.y);
    const inverse = new Quaternion().setFromEuler(body).invert();
    position.applyQuaternion(inverse);
    up.applyQuaternion(inverse);
  }
  if (!detail) target.lerp(v(-.7,1.5,0),smoothstep(view.zoom,1,4));
  if (focus) inspectIce(position,target,up,focus);
  for (const p of [position,target,up]) p.applyEuler(body);
  position.y = Math.max(.41-f.agl,position.y);
  const range = position.distanceTo(target);
  const half = (x,y) => Math.max(x/room.width,y/room.height)/range;
  const framing = Math.max(half(w,h),detail ? 0 : fit(position,target,up,body,room));
  const scale = id === "spectator" ? spectatorScale(f.t - (e.tail+9)) : 1;
  const tangent = Math.min(2.6,lerp(scale*framing/view.zoom,half(1.02,.57),focus));
  const clearance = (position.y+f.agl)/Math.hypot(1,tangent);
  // The detail cameras sit outside the airframe. Keep the near plane
  // inside their smallest gap to the wing or rudder during the ice pan.
  const mount = {position,range,nearLimit:.2,onboard:id==="horizon" || id==="free"};
  const near = missionNear(range,detail ? mount : null,id,clearance);
  return {position,target,up,near,far: 180000,fov: 2*Math.atan(tangent)/rad};
}
