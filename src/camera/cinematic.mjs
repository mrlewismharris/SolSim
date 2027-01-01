import { MathUtils, Matrix4, Quaternion, Vector3 } from "three";
import { validOverlay } from "./cinematic-overlay.mjs";
import {
  aimAt, applyOrbit, applyZoom, ease, minFov, quaternion, sampleKeys, sampleMount, target, validMotion, vector,
} from "./cinematic-motion.mjs";

export { ease, minFov };
const right = new Vector3(1, 0, 0), up = new Vector3(0, 1, 0);

export function duration(shots, end = shots.length) {
  let seconds = 0;
  for (let i = 0; i < end; i++) seconds += shots[i].duration;
  return seconds;
}

export function newShot(frame, subject) {
  return {
    type: "static", duration: 10, target: subject, aim: "static", focus: subject,
    axis: "horizontal", speed: 12, distance: 100, angle: 45, trackSpeed: 2,
    direction: "horizontal", curve: "linear", moveDuration: null,
    ...placement("static", frame),
  };
}

// Only JSON values enter a preset. Mount offsets, anchors and the initial
// bearing are all in the rotating object's frame, independent of shot time.
export function placement(type, pose, object, anchor) {
  const position = pose.position.clone(), rotation = pose.rotation.clone();
  const result = { fov: +pose.fov.toPrecision(7), anchor: null };
  if (type === "fixed") {
    const inverse = object.rotation.clone().invert();
    result.anchor = anchor.clone().sub(object.mountOrigin ?? object.position).applyQuaternion(inverse).toArray();
    position.sub(anchor).applyQuaternion(inverse);
    rotation.premultiply(inverse);
  } else if (type === "orbit") {
    position.sub(object.position);
    if (!position.lengthSq()) position.set(0, 0, Math.max(1, 3 * object.radius)).applyQuaternion(rotation);
    result.distance = Number(position.length().toPrecision(8));
    position.normalize();
  }
  return { ...result, position: position.toArray(), rotation: rotation.toArray() };
}

export function cameraPose(shot, time, frame) {
  const tracks = shot.tracks ?? {};
  const pose = tracks.mount ? sampleMount(tracks.mount, time, frame)
    : { position: vector(shot.position), rotation: quaternion(shot.rotation) };
  const { position, rotation } = pose;
  pose.fov = shot.fov;
  let orbit;
  if (!tracks.mount && shot.type === "fixed") {
    const object = target(frame, shot.target);
    pose.anchor = vector(shot.anchor).applyQuaternion(object.rotation).add(object.mountOrigin ?? object.position);
    position.applyQuaternion(object.rotation).add(pose.anchor);
    rotation.premultiply(object.rotation);
  } else if (!tracks.mount && shot.type === "orbit") {
    const object = target(frame, shot.target);
    // The orbit plane is fixed at placement. Project onto the tangent
    // plane so even an off-axis starting view describes a full circle.
    const axis = (shot.axis === "vertical" ? right : up).clone().applyQuaternion(rotation)
      .projectOnPlane(position);
    if (axis.lengthSq() < 1e-12)
      axis.crossVectors(position, Math.abs(position.y) < .9 ? up : right);
    orbit = new Quaternion().setFromAxisAngle(axis.normalize(), tracks.orbit ? 0 : MathUtils.degToRad(shot.speed * time));
    position.multiplyScalar(shot.distance).applyQuaternion(orbit).add(object.position);
  }
  const vertical = shot.direction === "vertical";
  const span = shot.moveDuration ?? shot.duration;
  const progress = ease(shot.curve, Math.min(1, time / span));
  // Each animated property supersedes only its own simple equivalent.
  // Finish positioning before aiming. Pan and tilt are framing offsets.
  if (tracks.orbit) applyOrbit(pose, tracks.orbit, time, frame);
  if (tracks.track) {
    const { x, y } = sampleKeys(tracks.track, time);
    position.add(new Vector3(x, y, 0).applyQuaternion(rotation));
  } else if (shot.aim === "track") {
    position.addScaledVector((vertical ? up : right).clone().applyQuaternion(rotation),
      shot.trackSpeed * span * progress);
  }
  if (tracks.aim) {
    if (orbit) rotation.premultiply(orbit);
    aimAt(pose, tracks.aim, time, frame, tracks.mount);
  } else if (shot.aim === "focused") {
    const look = target(frame, shot.focus).position;
    const top = up.clone().applyQuaternion(rotation);
    // Transport up through the poles of a vertical orbit without a roll flip.
    if (orbit && shot.focus === shot.target) top.applyQuaternion(orbit);
    if (position.distanceToSquared(look) > 1e-12)
      rotation.setFromRotationMatrix(new Matrix4().lookAt(position, look, top));
  }
  if (tracks.zoom) applyZoom(pose, tracks.zoom, time, frame);
  else if (shot.aim === "zoom" && validZoom(shot))
    pose.fov = MathUtils.lerp(shot.fov, shot.endFov, progress);
  if (tracks.pan) {
    const { x, y } = sampleKeys(tracks.pan, time);
    rotation.multiply(new Quaternion().setFromAxisAngle(up, -MathUtils.degToRad(x)));
    rotation.multiply(new Quaternion().setFromAxisAngle(right, MathUtils.degToRad(y)));
  } else if (shot.aim === "pan") {
    const angle = MathUtils.degToRad(shot.angle * progress * (vertical ? 1 : -1));
    rotation.multiply(new Quaternion().setFromAxisAngle(vertical ? right : up, angle));
  }
  return pose;
}

// Test the composition at the cut. The centre can leave the frame even
// when part of the object is still visible. Occlusion needs a preview.
export function framing(shot, frame, key, aspect) {
  const object = frame.targets.get(key);
  if (!object) return null;
  const pose = cameraPose(shot, 0, frame);
  const offset = object.position.clone().sub(pose.position).applyQuaternion(pose.rotation.invert());
  const halfHeight = -offset.z * Math.tan(MathUtils.degToRad(pose.fov / 2));
  return {
    centredInFrame: Math.abs(offset.y) <= halfHeight && Math.abs(offset.x) <= halfHeight * aspect,
    distance: offset.length(),
  };
}

export function validZoom({ fov, endFov }) {
  return Number.isFinite(endFov) && endFov >= minFov && endFov < fov;
}

const tuple = (v, n) => Array.isArray(v) && v.length === n && v.every(Number.isFinite);
export function validShot(s) {
  return !!s && ["static", "fixed", "orbit"].includes(s.type) && validOverlay(s.overlay)
    && ["static", "focused", "pan", "track", "zoom"].includes(s.aim)
    && (s.aim !== "zoom" || !!s.tracks?.zoom || validZoom(s))
    && ["linear", "ease-in", "ease-out", "ease-in-out"].includes(s.curve)
    && [s.axis, s.direction].every(axis => ["horizontal", "vertical"].includes(axis))
    && [s.target, s.focus].every(id => typeof id === "string" && id)
    && [s.duration, s.speed, s.distance, s.angle, s.trackSpeed, s.fov].every(Number.isFinite)
    && s.duration > 0 && s.distance > 0 && s.fov > 0 && s.fov < 180
    && (s.moveDuration == null || (Number.isFinite(s.moveDuration) && s.moveDuration > 0))
    && tuple(s.position, 3) && tuple(s.rotation, 4) && Math.hypot(...s.rotation) > 0
    && (s.type !== "fixed" || tuple(s.anchor, 3)) && validMotion(s);
}
