import { Matrix4, Quaternion, Vector3 } from "three";
import { cameraPose } from "../camera/cinematic.mjs";
import { mountPoint, sampleKeys } from "../camera/cinematic-motion.mjs";
import { pickSurface } from "./cinematic-placement.js";

export const properties = {
  mount: "Mounted on", aim: "Aim at", orbit: "Orbit", zoom: "Zoom", pan: "Pan / Tilt", track: "Track",
};
export const curves = {
  linear: [0, 0, 1, 1], "ease-in": [1/3, 0, 2/3, 1/3], "ease-out": [1/3, 2/3, 2/3, 1],
  "ease-in-out": [1/3, 0, 2/3, 1],
};
export const atTime = (keys, t) => keys?.find(key => Math.abs(key.time - t) < 1e-7);
export const previous = (keys, t) => keys?.findLast(k => k.time < t - 1e-7);
export const next = (keys, t) => keys?.find(k => k.time > t + 1e-7);
export const current = (keys, t) => atTime(keys, t) ?? previous(keys, t) ?? keys?.[0];
export const round = t => +t.toFixed(5);
export const unit = v => new Vector3().fromArray(v);
const rad = Math.PI / 180;

export function putKey(shot, prop, key) {
  const tracks = shot.tracks ??= {};
  const keys = tracks[prop] ??= [];
  const index = keys.indexOf(atTime(keys, key.time));
  if (index >= 0) keys[index] = key;
  else keys.push(key);
  keys.sort((a, b) => a.time - b.time);
}

export function baseAim(shot) {
  return { target: shot.aim === "focused" ? shot.focus : "", ease: "ease-in-out" };
}

export function newKey(shot, prop, time, frame) {
  const keys = shot.tracks?.[prop];
  const ease = "ease-in-out";
  const target = current(shot.tracks?.mount, time)?.target || shot.target;
  if (prop === "aim") {
    const aim = current(keys, time) ?? baseAim(shot);
    return { target: aim.target, bearing: aim.bearing, time, ease };
  }
  if (prop === "mount") {
    const fixed = shot.type === "fixed";
    const pose = cameraPose({ ...shot, aim: "static", tracks: undefined }, time, frame);
    return { time, ease, target: fixed ? shot.target : "", arc: 0,
      anchor: fixed ? [...shot.anchor] : [0, 0, 0], rotate: fixed,
      offset: fixed ? [...shot.position] : pose.position.toArray(),
      rotation: fixed ? [...shot.rotation] : pose.rotation.toArray() };
  }
  const value = keys ? sampleKeys(keys, time)
    : prop === "orbit" ? { target, x: 0, y: 0, z: 0, radius: 0 }
    : prop === "zoom" ? { target: "", amount: 1 } : { x: 0, y: 0 };
  return { ...value, time, ease };
}

// Longitude increases towards -Z in SolSim's Earth-fixed frame.
export function coordinates(key, target) {
  const axis = unit(key.anchor);
  return [Math.atan2(axis.y, Math.hypot(axis.x, axis.z)) / rad, Math.atan2(-axis.z, axis.x) / rad,
    unit(key.offset).applyQuaternion(key.rotate ? new Quaternion() : target.rotation.clone().invert())
      .dot(axis.normalize())];
}
export function surface(key, target, latitude, longitude, altitude) {
  const axis = new Vector3().setFromSphericalCoords(1, Math.PI / 2 - latitude * rad, Math.PI / 2 + longitude * rad);
  key.anchor = axis.clone().multiplyScalar(target.radius).toArray();
  if (!key.rotate) axis.applyQuaternion(target.rotation);
  key.offset = axis.multiplyScalar(altitude).toArray();
}

export function changeRotation(key, target, rotate) {
  const change = target.rotation.clone();
  if (rotate) change.invert();
  key.offset = unit(key.offset).applyQuaternion(change).toArray();
  key.rotation = new Quaternion().fromArray(key.rotation).premultiply(change).toArray();
  key.rotate = rotate;
}

// A new globe mount starts above the near face. Vehicle offsets are in
// metres from its rigid datum, even in a scene centred on a moving craft.
export function makeMount(id, time, pose, frame, map) {
  const key = { target: id, time, ease: "ease-in-out", arc: .12, rotate: !!id,
    anchor: [0, 0, 0], offset: pose.position.toArray(), rotation: pose.rotation.toArray() };
  if (!id) return key;
  const obj = frame.targets.get(id);
  const inverse = obj.rotation.clone().invert();
  if (obj.vehicle) {
    key.approach = true;
    const distance = obj.eagle ? 15 : Math.max(2, 3.5 * obj.radius);
    key.offset = [distance, 0, 0];
    if (obj.eagle) {
      key.label = "Descent stage";
      key.anchor = [0, -1.5, 0];
    } else key.label = "Model origin";
  } else {
    let axis = pose.position.clone().sub(obj.position);
    if (id === "Earth" && frame.targets.has("Eagle"))
      axis = frame.targets.get("Eagle").position.clone().sub(obj.position);
    if (!axis.lengthSq()) axis.z = 1;
    axis.normalize().applyQuaternion(inverse);
    key.anchor = axis.clone().multiplyScalar(obj.radius).toArray();
    key.offset = axis.multiplyScalar(!map && id === "Earth" ? 400000 : obj.radius * .5).toArray();
  }
  const { position } = mountPoint(key, frame);
  const up = new Vector3(0, 1, 0).applyQuaternion(obj.rotation);
  key.rotation = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(position, obj.position, up))
    .premultiply(inverse).toArray();
  return key;
}

export function pickObject(frame, pose, x, y) {
  let selected, distance = Infinity;
  const shot = { ...frame, ...pose };
  for (const [id, object] of frame.targets) {
    if (id === "subject" && object.label) continue;
    const hit = pickSurface(shot, object, x, y);
    if (!hit) continue;
    const d = hit.distanceTo(pose.position);
    if (d < distance) {
      selected = id;
      distance = d;
    }
  }
  return selected;
}
