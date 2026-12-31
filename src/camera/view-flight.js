import { cameraTime } from "./photo.js";
import { MathUtils, Quaternion, Raycaster, Vector3 } from "three";

export const halfFovTangent = Math.tan(MathUtils.degToRad(23));

// Orbit pivots and object inspection must agree on the visible geometry.
export function intersectModel(ray, model) {
  const meshes = [];
  model?.traverseVisible((o) => {
    if (o.isMesh && (!o.material.transparent || o.userData.pickSurface)) meshes.push(o);
  });
  return ray.intersectObjects(meshes, false).find(({ object, point }) => {
    // Apollo clips shared stage meshes in the fragment shader.
    const bounds = object.userData.stageBounds;
    if (!bounds) return true;
    const y = object.worldToLocal(point.clone()).y;
    return y >= bounds[0] && y < bounds[1];
  });
}

// Resolve the wheel anchor (or the centre after a pan) only once, when
// the user actually starts orbiting. Keep it in spacecraft coordinates.
export function beginOrbit(view, { camera, group, orbitModel, solarOrbiter, replayLift }) {
  if (solarOrbiter) group = orbitModel = solarOrbiter;
  const pivot = view.orbitPivot;
  if (!pivot || !group.visible) return;
  if (!pivot.point) {
    // Store the anchor in the same coordinates as view.offset. The replay
    // adds its own vertical shift at projection time, in full screen heights.
    pivot.y -= 2 * replayLift;
    // Use the latest pan even if the next pointer event came before a render.
    const tangent = halfFovTangent / view.zoom;
    const direction = new Vector3(
      (pivot.x - view.offset.x) * tangent,
      (pivot.y - view.offset.y) * tangent,
      -1,
    ).normalize().applyQuaternion(camera.quaternion);
    const ray = new Raycaster(camera.position, direction);
    const hit = intersectModel(ray, orbitModel);
    // Gaps between components still have a useful pivot at model depth.
    const point = hit?.point ?? ray.ray.at(
      camera.position.distanceTo(group.position) /
        ray.ray.direction.dot(camera.getWorldDirection(new Vector3())),
      new Vector3(),
    );
    pivot.point = group.worldToLocal(point);
    if (!hit && pivot.point.length() > (solarOrbiter ? 1.25 : 80)) {
      view.orbitPivot = null;
      return;
    }
  }
  pivot.pending = true;
}

export function alignOrbit(view, camera, group) {
  const pivot = view.orbitPivot;
  if (!pivot?.pending) return;
  pivot.pending = false;
  // The camera and model matrices still describe the previous frame here.
  const p = pivot.point.clone().multiply(group.scale).applyQuaternion(group.quaternion)
    .add(group.position).sub(camera.position)
    .applyQuaternion(camera.quaternion.clone().invert());
  if (p.z >= 0) return;
  const scale = -view.zoom / (p.z * halfFovTangent);
  view.offset.set(pivot.x - p.x * scale, pivot.y - p.y * scale);
}

// Return the surface normal under the pointer in camera space. Work in
// planet radii so that the same projection works for every orbital range.
const vertical = new Vector3(0, 1, 0);
const east = new Vector3(1, 0, 0);
const outward = new Vector3(0, 0, 1);

export function earthAltitude(zoom) {
  return Math.max(0.002, 0.002 * (48 / zoom) ** 4);
}

export function earthZoom(altitude) {
  return 48 * (0.002 / Math.max(0.002, altitude)) ** 0.25;
}

export function earthTilt(height, pitch) {
  const approach = MathUtils.smoothstep(Math.log(height), Math.log(0.005), Math.log(5));
  return MathUtils.degToRad(80 + pitch) * (1 - approach);
}

function globePoint(view, range, x, y, zoom) {
  const scale = view.navigatingEarth ? halfFovTangent : halfFovTangent / zoom;
  const ray = new Vector3(x * scale, y * scale, -1).normalize();
  // Undo the extra look direction before solving in the orbit frame.
  if (view.turn) ray.applyAxisAngle(vertical, MathUtils.degToRad(view.turn));
  if (view.thirdRotation) ray.applyQuaternion(view.thirdRotation);
  if (view.navigatingEarth) {
    ray.applyAxisAngle(east, earthTilt(earthAltitude(zoom), view.pitch));
    ray.applyAxisAngle(outward, -MathUtils.degToRad(view.yaw));
  }
  const b = -ray.z * range;
  const h = b * b - range * range + 1;
  if (h <= 0 || b <= 0) return;
  ray.multiplyScalar(b - Math.sqrt(h));
  ray.z += range;
  return ray;
}

export function zoomGlobe(view, { sky }, x, y, next) {
  if (!x && !y) return;
  if (view.navigatingEarth) {
    if (view.earthLon == null) return;
    // Earth descends at fixed FOV. Solve for the camera location instead
    // of adjusting the look angles, which control heading near the ground.
    const hit = (zoom) => globePoint(view, 1 + earthAltitude(zoom) / 6371, x, y, zoom);
    const orbit = solveOrbit(view.earthLat, hit(view.zoom), hit(next));
    if (orbit) {
      view.earthLat = orbit.pitch;
      view.earthLon -= orbit.yawDelta;
    }
    return;
  }
  const body = sky.bodies?.[view.body];
  if (!body) return;
  const range = 1 / body.radius;
  // Match the cursor's surface point across the old and new fields of
  // view. Beyond the limb there is no surface to grab, so zoom centrally.
  const from = globePoint(view, range, x, y, view.zoom);
  const to = globePoint(view, range, x, y, next);
  if (from && to) moveOrbit(view, body, from, to);
}

export function dragGlobe(view, { sky }, x, y, dx, dy) {
  const body = sky.bodies?.[view.body];
  if (!body) return;
  const range = 1 / body.radius;
  const pixel = 2 / innerHeight;
  const u = (x - innerWidth / 2) * pixel - view.offset.x;
  const v = 1 - y * pixel - view.offset.y;
  const from = globePoint(view, range, u - dx * pixel, v + dy * pixel, view.zoom);
  const to = globePoint(view, range, u, v, view.zoom);
  moveOrbit(view, body, from, to, dx, dy);
}

function moveOrbit(view, body, from, to, dx, dy) {
  const startYaw = view.yaw;
  const orbit = solveOrbit(view.pitch, from, to);
  if (orbit) {
    view.yaw += orbit.yawDelta;
    view.pitch = orbit.pitch;
  } else {
    if (dx == null) return;
    // Over empty sky or near a pole use the projected scale at disc centre.
    const scale = MathUtils.radToDeg(2 * (1 / body.radius - 1) * halfFovTangent / view.zoom) / innerHeight;
    view.yaw += dx * scale / Math.max(.1, Math.cos(MathUtils.degToRad(view.pitch)));
    view.pitch = MathUtils.clamp(view.pitch + dy * scale, -89.9, 89.9);
  }

  // Keep the released view attached to the rotating surface. Several
  // pointer events can arrive before the next rendered frame.
  let lon = view.orbitSite?.[2];
  if (lon == null || view.orbitSite[0]) {
    const local = body.dir.clone().negate();
    if (body.orientation) local.applyQuaternion(body.orientation.clone().invert());
    lon = MathUtils.radToDeg(Math.atan2(-local.z, local.x));
  }
  view.orbitSite = [null, view.pitch, lon - (view.yaw - startYaw)];
}

function solveOrbit(latitudeDegrees, from, to) {
  const pitch = MathUtils.degToRad(latitudeDegrees);
  // Solve for the north-up orbit that puts the grabbed latitude and
  // longitude under the new pointer, including off-centre zoom and pan.
  if (from && to) {
    const latitude = from.y * Math.cos(pitch) + from.z * Math.sin(pitch);
    const sine = latitude / Math.hypot(to.y, to.z);
    if (Math.abs(sine) > 1) return;
    // On the far side of a pole the other inverse-sine solution is
    // continuous with the current view. Switching sides flips longitude.
    const far = from.z * Math.cos(pitch) < from.y * Math.sin(pitch);
    const angle = Math.asin(sine);
    const next = (far ? Math.sign(sine) * Math.PI - angle : angle)
      - Math.atan2(to.y, to.z);
    const longitude = (p, angle) =>
      Math.atan2(p.x, p.z * Math.cos(angle) - p.y * Math.sin(angle));
    if (Math.abs(next) < Math.PI / 2 && Math.abs(latitude) < .99999) {
      return {
        yawDelta: MathUtils.radToDeg(longitude(to, next) - longitude(from, pitch)),
        pitch: MathUtils.radToDeg(next),
      };
    }
  }
}

// Keep manual orbit controls aligned with a programmatically placed camera.
export function orbitAngles(view, direction, up, north, side) {
  view.yaw = MathUtils.radToDeg(Math.atan2(direction.dot(side), direction.dot(north)));
  view.pitch = MathUtils.radToDeg(Math.asin(MathUtils.clamp(direction.dot(up), -1, 1)));
}

// Orbit the foreground subject until the target clears its silhouette.
// Transport the separation direction across the poles without flipping.
export function pairOrbit(pair, offset, target, up, north, nearby = false) {
  const length = offset.length();
  pair.from ??= offset.clone().normalize();
  pair.tangent ??= up.clone();
  const tangent = pair.tangent.projectOnPlane(target);
  if (tangent.lengthSq() < 1e-8) {
    tangent.copy(Math.abs(north.dot(target)) < 0.9 ? north : up).projectOnPlane(target);
  }
  tangent.normalize();
  // For a surface point or nearby orbiter, stay on its side of the globe.
  const angle = MathUtils.degToRad(nearby ? 125 : 32);
  offset.copy(target).multiplyScalar(-Math.cos(angle))
    .addScaledVector(tangent, Math.sin(angle));
  if (pair.progress < 1) {
    const arc = new Quaternion().setFromUnitVectors(pair.from, offset);
    offset.copy(pair.from).applyQuaternion(new Quaternion().slerp(arc, pair.progress));
  }
  offset.multiplyScalar(length);
}

export function flightDuration() {
  return document.getElementById("animateView").checked
    ? document.getElementById("viewDuration").valueAsNumber
    : 0;
}

// Wall-clock time keeps View independent of paused or reversed simulation time.
export function departure({ camera, sky }) {
  const duration = flightDuration();
  return duration
    ? {
        duration,
        start: performance.now(),
        eye: sky.eye.value.clone(),
        rotation: camera.quaternion.clone(),
      }
    : null;
}
export function updateApproach(view, tracking) {
  const flight = view.departure;
  if (!flight) return;
  const t = (cameraTime(view) - flight.start) / flight.duration;
  if (t >= 1 || tracking || !flightDuration()) {
    view.departure = null;
    return;
  }
  flight.remaining = 1 - MathUtils.smoothstep(t, 0, 1);
  flight.turn = 1 - MathUtils.smoothstep(t, 0, 0.48);
  return flight;
}
// Move along a curved approach outside the destination sphere and ease
// through large distance ratios without crossing the body's centre.
export function approachBody(offset, center, flight) {
  const delta = flight.eye.clone().sub(center);
  const end = offset.length();
  if (!delta.lengthSq()) return;
  const start = delta.normalize();
  const direction = offset.clone().normalize();
  const arc = new Quaternion().setFromUnitVectors(direction, start);
  const distance = Math.max(end, flight.eye.distanceTo(center));
  offset.applyQuaternion(new Quaternion().slerp(arc, flight.remaining));
  offset.multiplyScalar(Math.pow(distance / end, flight.remaining));
}
