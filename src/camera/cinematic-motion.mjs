import { Euler, MathUtils, Matrix4, Quaternion, Vector3 } from "three";

const { lerp, DEG2RAD, RAD2DEG } = MathUtils;
const up = new Vector3(0, 1, 0);
export const minFov = 1e-6;
export const vector = values => new Vector3().fromArray(values);
export const quaternion = values => new Quaternion().fromArray(values).normalize();

export function target(frame, key) {
  const object = frame.targets.get(key);
  if (!object) throw new Error("The selected object is unavailable at this time. Check the shot’s targets.");
  return object;
}

export function ease(curve, t) {
  if (curve === "ease-in") return t * t;
  if (curve === "ease-out") return t * (2 - t);
  if (curve === "ease-in-out") return t * t * (3 - 2 * t);
  return t;
}

function cubic(a, b, t) {
  const s = 1 - t;
  return t * (3 * s * (s * a + t * b) + t * t);
}

// Easing belongs to the arrival key. Invert the time coordinate of a
// cubic Bézier so dragging either handle horizontally affects the motion.
export function keyProgress(key, t) {
  if (t >= 1) return 1;
  if (t <= 0 || key.ease === "cut") return 0;
  if (key.ease !== "custom") return ease(key.ease, t);
  const [x1, y1, x2, y2] = key.curve;
  let low = 0, high = 1;
  for (let i = 0; i < 32; i++) {
    const u = (low + high) / 2;
    if (cubic(x1, x2, u) < t) low = u;
    else high = u;
  }
  return cubic(y1, y2, (low + high) / 2);
}

// Evaluate only the live targets. A future cut can legitimately refer to
// an object that hasn't appeared yet. Match cutAt's decimal-time tolerance.
function interval(keys, time) {
  const i = keys.findLastIndex(key => key.time <= time + 1e-10);
  const a = keys[Math.max(0, i)], b = keys[i + 1];
  if (!b || time <= a.time || b.ease === "cut") return [a, a, 0];
  return [a, b, keyProgress(b, (time - a.time) / (b.time - a.time))];
}

function interpolate(a, b, t) {
  const value = {};
  if (a.target !== undefined) value.target = a.target;
  for (const field of ["x", "y", "z", "radius", "amount"]) {
    if (field in a || field in b) value[field] = lerp(a[field] ?? 0, b[field] ?? 0, t);
  }
  return value;
}

export function sampleKeys(keys, time) {
  return interpolate(...interval(keys, time));
}

// Anchors always follow the rigid model. With rotation inheritance off,
// only the camera's displacement from the anchor and bearing are inertial.
export function mountPoint(key, frame) {
  const anchor = vector(key.anchor), position = vector(key.offset), rotation = quaternion(key.rotation);
  if (key.target) {
    const object = target(frame, key.target);
    anchor.applyQuaternion(object.rotation).add(object.mountOrigin ?? object.position);
    if (key.rotate) {
      position.applyQuaternion(object.rotation);
      rotation.premultiply(object.rotation);
    }
  }
  return { position: position.add(anchor), rotation, anchor };
}

// An interplanetary arc can depart from the far side of a globe. Smoothly
// lift its low section above the surface, tapering to zero at both mounts.
// Explicit straight moves and close-ups inside a vehicle stay untouched.
function clearGlobes(position, frame, normal, margin) {
  for (const [id, body] of frame.targets) {
    if (id === "subject" || !(body.radius >= 1000)) continue;
    const gap = position.distanceTo(body.position) - body.radius;
    const height = Math.min(margin, body.radius * .02);
    if (gap >= height) continue;
    position.sub(body.position);
    if (!position.lengthSq()) position.copy(normal);
    position.setLength(body.radius + height ** 2 / (2 * height - gap)).add(body.position);
  }
}

// Shared by the renderer and overview. A signed arc is the displacement
// at the midpoint as a fraction of the chord length, before surface lift.
export function mountPath(from, to, progress, frame) {
  if (from === to || progress <= 0) return mountPoint(from, frame);
  if (progress >= 1) return mountPoint(to, frame);
  const a = mountPoint(from, frame), b = mountPoint(to, frame);
  const length = a.position.distanceTo(b.position);
  let t = progress;
  if (to.approach && to.target && t > .5) {
    // At lunar distances even a smoothstep can skip the final 20 km in
    // one frame. Slow the last half according to the ratio of travel to
    // framing distance, preserving the midpoint, tangent and roll timing.
    const range = Math.max(1, b.position.distanceTo(target(frame, to.target).position));
    const decades = Math.max(0, Math.log10(length / range) - 2);
    t = 1 - (1 - t) * (1 - (2 * t - 1) ** 2) ** decades;
  }
  const position = a.position.clone().lerp(b.position, t);
  if (to.arc && length) {
    const axis = b.position.clone().sub(a.position).normalize();
    const source = frame.targets.get(from.target);
    const destination = frame.targets.get(to.target);
    const normal = up.clone().applyQuaternion(a.rotation);
    if (destination?.vehicle || to.target === "subject") {
      // Bend on the same side as the camera's final local offset. The
      // line from Earth to the Moon can coincide with the launch normal.
      normal.subVectors(b.position, destination.position).normalize();
    } else if (source && !source.vehicle && from.target !== "subject") {
      normal.subVectors(a.position, source.position).normalize();
    }
    normal.projectOnPlane(axis);
    if (normal.lengthSq() < 1e-12)
      normal.set(Math.abs(axis.y) < .9 ? 0 : 1, Math.abs(axis.y) < .9 ? 1 : 0, 0).projectOnPlane(axis);
    const span = length * 4 * t * (1 - t);
    position.addScaledVector(normal.normalize(), span * to.arc);
    clearGlobes(position, frame, normal, span * .05);
  }
  return {
    position,
    rotation: a.rotation.slerp(b.rotation, progress),
    anchor: a.anchor.lerp(b.anchor, progress),
  };
}

export function sampleMount(keys, time, frame) {
  return mountPath(...interval(keys, time), frame);
}

export function applyOrbit(pose, keys, time, frame) {
  const [a, b, t] = interval(keys, time);
  const { x, y, z, radius } = interpolate(a, b, t);
  const centre = target(frame, a.target).position.clone();
  if (a.target !== b.target) centre.lerp(target(frame, b.target).position, t);
  // Interpolate angles, not the quaternion, so 360° and multiple turns
  // survive. Carry the reference up vector through either vertical pole.
  const turn = new Quaternion().setFromEuler(new Euler(x * DEG2RAD, y * DEG2RAD, z * DEG2RAD, "ZYX"));
  pose.position.sub(centre);
  if (radius) pose.position.setLength(Math.max(.000001, pose.position.length() + radius));
  pose.position.applyQuaternion(turn).add(centre);
  pose.rotation.premultiply(turn);
}

function bearing(key, frame, position, base) {
  if (key.bearing) return quaternion(key.bearing);
  if (!key.target) return base.clone();
  const object = target(frame, key.target);
  const direction = object.position.clone().sub(position);
  if (direction.lengthSq() < 1e-12) return base.clone();
  direction.normalize();
  // Carry the mount's up axis with the gaze even when the target passes
  // straight overhead. Directly behind the lens, use its up axis as a hint.
  const forward = new Vector3(0, 0, -1).applyQuaternion(base);
  if (direction.dot(forward) > -.999999)
    return new Quaternion().setFromUnitVectors(forward, direction).multiply(base);
  const top = up.clone().applyQuaternion(base);
  return new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(position, object.position, top));
}

// At a handoff between mounts the two targets can be almost exactly 180°
// apart. Picking the shortest turn afresh each frame can reverse direction
// halfway through. Choose the turn side from the arrival and its bend.
function handoffAxis(a, b, mounts, frame) {
  if (!mounts || !a.target || !b.target || a.bearing || b.bearing) return;
  const i = mounts.findIndex(key => key.approach && key.target === b.target && key.time === b.time);
  if (i < 1 || mounts[i - 1].target !== a.target) return;
  const dest = target(frame, b.target).position;
  const offset = mountPoint(mounts[i], frame).position.sub(dest);
  if (mounts[i].arc < 0) offset.negate();
  return dest.clone().sub(target(frame, a.target).position).cross(offset);
}

function turn(from, to, t, normal) {
  if (normal) {
    const delta = to.clone().multiply(from.clone().invert());
    const axis = new Vector3(delta.x, delta.y, delta.z);
    const side = Math.sign(axis.dot(normal));
    if (side * delta.w < 0) {
      const angle = 2 * Math.atan2(axis.length(), side * delta.w);
      return from.premultiply(new Quaternion().setFromAxisAngle(axis.normalize(), side * angle * t));
    }
  }
  return from.slerp(to, t);
}

export function aimAt(pose, keys, time, frame, mounts) {
  const [a, b, t] = interval(keys, time);
  const rotation = bearing(a, frame, pose.position, pose.rotation);
  if (a !== b) {
    const end = bearing(b, frame, pose.position, pose.rotation);
    turn(rotation, end, t, handoffAxis(a, b, mounts, frame));
  }
  pose.rotation.copy(rotation);
}

export function applyZoom(pose, keys, time, frame) {
  const [a, b, t] = interval(keys, time);
  if (a.target || b.target) aimAt(pose, keys, time, frame);
  // A 2× zoom doubles the subject's projected size, even at wide angles.
  const amount = lerp(a.amount, b.amount, t);
  if (amount === 1) return;
  const tangent = Math.tan(pose.fov * DEG2RAD / 2);
  pose.fov = Math.max(minFov, 2 * Math.atan(tangent / amount) * RAD2DEG);
}

export function motionTargets(shot) {
  const ids = new Set();
  for (const keys of Object.values(shot.tracks ?? {})) {
    for (const key of keys) if (key.target) ids.add(key.target);
  }
  return ids;
}

const tuple = (v, n) => Array.isArray(v) && v.length === n && v.every(Number.isFinite);
const validRotation = v => tuple(v, 4) && Math.hypot(...v) > 0;
const validPair = key => Number.isFinite(key.x) && Number.isFinite(key.y);
const validValue = {
  mount: key => typeof key.target === "string" && tuple(key.anchor, 3) && tuple(key.offset, 3)
    && validRotation(key.rotation) && typeof key.rotate === "boolean" && Number.isFinite(key.arc)
    && (key.approach === undefined || typeof key.approach === "boolean")
    && (key.label === undefined || typeof key.label === "string"),
  aim: key => typeof key.target === "string" && (key.bearing === undefined || validRotation(key.bearing)),
  orbit: key => typeof key.target === "string" && !!key.target && validPair(key) && Number.isFinite(key.z)
    && (key.radius === undefined || Number.isFinite(key.radius)),
  zoom: key => typeof key.target === "string" && Number.isFinite(key.amount) && key.amount >= .01,
  pan: validPair,
  track: validPair,
};

export function validMotion({ tracks, duration, mountLocked }) {
  if (mountLocked !== undefined && typeof mountLocked !== "boolean") return false;
  if (mountLocked && (tracks?.mount?.length !== 1 || tracks.mount[0]?.time !== 0)) return false;
  if (tracks === undefined) return true;
  if (!tracks || Array.isArray(tracks) || typeof tracks !== "object") return false;
  for (const [name, keys] of Object.entries(tracks)) {
    if (!Object.hasOwn(validValue, name) || !Array.isArray(keys) || !keys.length) return false;
    let previous = -1;
    for (const key of keys) {
      if (!Number.isFinite(key?.time) || key.time < 0 || key.time > duration + 1e-10 || key.time <= previous
          || ![undefined, "linear", "ease-in", "ease-out", "ease-in-out", "custom", "cut"].includes(key.ease)
          || ((key.ease === "custom" || key.curve !== undefined) &&
            (!tuple(key.curve, 4) || key.curve.some(n => n < 0 || n > 1)))
          || !validValue[name](key)) return false;
      previous = key.time;
    }
  }
  return true;
}
