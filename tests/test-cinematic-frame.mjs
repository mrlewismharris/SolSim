import assert from "node:assert/strict";
import { Group, Matrix4, PerspectiveCamera, Quaternion, Vector3 } from "three";
import { Rotation_EQJ_EQD, SiderealTime } from "astronomy-engine";
import { directAircraft, focusPlane, terrestrialFrame } from "../src/rendering/cinematic-frame.js";
import { cameraPose, newShot, placement } from "../src/camera/cinematic.mjs";
import { apollo11, events as e } from "../src/spacecraft/apollo-events.mjs";
import { apolloOrbit } from "../src/spacecraft/apollo-orbit.js";
import { apolloCentre, setApolloAttitude } from "../src/spacecraft/apollo-descent.mjs";
import { soyuz5, events as soyuz } from "../src/spacecraft/soyuz-events.mjs";
import { soyuzOrbit } from "../src/spacecraft/soyuz-orbit.js";
import { soyuzPose } from "../src/camera/soyuz-broadcast.mjs";
import { sr71Flight } from "../src/spacecraft/sr71-flight.js";
import { airframeRotation } from "../src/camera/sr71-broadcast.mjs";

const camera = new PerspectiveCamera(42, 1.6, .1, 30000);
const view = { mode: "third" };
const sky = {
  sun: { value: new Vector3(1, 0, 0) },
  Sun: { value: new Vector3(149597871, 0, 0) },
  Moon: { value: new Vector3(384400, 0, 0) },
  eye: { value: new Vector3(6371.002, 0, 0) },
};
camera.position.set(11, 15, 30);

// The launch renderer keeps the scene origin at the moving vehicle. Recover
// a stationary ground camera in Earth coordinates and a rigid point on the
// rocket as it pitches away from the vertical.
function launch(t) {
  const date = new Date(apollo11.start + t * 1000);
  const angle = SiderealTime(date) * Math.PI / 12;
  const { pos } = apolloOrbit(date, sky.Moon.value.clone().applyAxisAngle(new Vector3(0, 1, 0), -angle));
  const { forward, up, right, point } = pos.flight;
  const basis = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(forward, up, right));
  const frame = terrestrialFrame(camera, view, date, angle, Rotation_EQJ_EQD(date), sky, point, pos, basis, camera.fov);
  const subject = frame.targets.get("subject");
  const rocket = new Group();
  setApolloAttitude(rocket, pos.flight);
  rocket.position.set(0, -apolloCentre(t), 0).applyQuaternion(rocket.quaternion);
  const mount = new Vector3(2, 80, 5);
  const local = rocket.localToWorld(mount.clone()).applyQuaternion(basis);
  const world = mount.applyQuaternion(subject.rotation).add(subject.mountOrigin);
  assert.ok(world.sub(frame.modelOrigin).distanceTo(local) < 1e-7, "mount matches rendered stack");
  assert.ok(frame.targets.get("Moon").rotation.length() > .99999);
  assert.ok(frame.targets.get("Earth").position.length() === 0);
  return frame;
}
const first = launch(0), second = launch(140);
assert.ok(first.position.clone().sub(first.modelOrigin).distanceTo(camera.position) < 1e-7);
assert.ok(first.position.distanceTo(second.position) > 40000);
assert.ok(first.targets.get("subject").rotation.angleTo(second.targets.get("subject").rotation) > .08);
// Recentring after a separation must never slide a mount down the stack.
const part = new Vector3(2, 80, 5);
const rocket = first.targets.get("subject");
const anchor = part.clone().applyQuaternion(rocket.rotation).add(rocket.mountOrigin);
const fixed = { ...newShot(first, "subject"), ...placement("fixed", first, rocket, anchor), type: "fixed" };
for (const t of [e.split + 8, e.split + 20, e.split2 + 22, 0]) {
  const frame = launch(t);
  const result = cameraPose(fixed, t, frame);
  const body = frame.targets.get("subject");
  const local = result.anchor.sub(body.position).applyQuaternion(body.rotation.clone().invert());
  assert.ok(local.add(new Vector3(0, apolloCentre(t), 0)).distanceTo(part) < 1e-7);
}
assert.ok(apolloCentre(e.split2 + 22) - apolloCentre(0) > 30);
// Baikonur missions specify their model pose directly in Earth axes.
for (const t of [0, soyuz.core + 4, soyuz.deploy + 12]) {
  const date = new Date(soyuz5.start + t * 1000);
  const { pos } = soyuzOrbit(date);
  const pose = pos.flight.pose = soyuzPose(pos.flight);
  const frame = terrestrialFrame(camera, view, date, SiderealTime(date) * Math.PI / 12,
    Rotation_EQJ_EQD(date), sky, pose.centre, pos, new Quaternion(), camera.fov);
  const subject = frame.targets.get("subject");
  const origin = pose.offset.clone().addScaledVector(pose.axis, -pose.focus);
  assert.ok(subject.mountOrigin.clone().sub(frame.modelOrigin).distanceTo(origin) < 1e-7);
  assert.ok(subject.rotation.equals(pose.rotation));
}
view.mode = "ground";
assert.ok(launch(0).position.equals(launch(140).position), "ground camera stays fixed");

// A stationary lens is expressed in a different local horizon every frame.
// Verify both its position and optical axis in the renderer after rebasing.
let start, sample;
const plane = new Group();
view.cinematic = { focusTarget: "subject", director(frame) {
  sample = frame;
  start ??= frame;
  return start;
} };
for (const t of [60, 140, 60]) {
  const flight = sr71Flight(t);
  plane.rotation.copy(airframeRotation(flight));
  directAircraft(camera, view, plane, flight, 17);
  const body = sample.targets.get("subject");
  assert.equal(body.model, plane);
  assert.ok(new Vector3(1, 0, 0).applyQuaternion(body.rotation).distanceTo(flight.forward) < 1e-8);
  const position = camera.position.clone().applyQuaternion(sample.modelRotation).add(sample.modelOrigin);
  assert.ok(position.distanceTo(start.position) < 1e-7);
  assert.ok(camera.quaternion.clone().premultiply(sample.modelRotation).angleTo(start.rotation) < 1e-7);
  assert.ok(Number.isFinite(view.cinematic.focusPower));
}

// Optical focus keeps the same depth when the target moves parallel to the
// film plane, even if it leaves the frame. A globe uses its near face.
camera.quaternion.identity();
assert.equal(focusPlane(camera, new Vector3(500, 0, -50)), 1 / 50);
assert.equal(focusPlane(camera, new Vector3(0, 0, -200), 100), 1 / 100);
assert.equal(focusPlane(camera, new Vector3(0, 0, 5)), 0);
console.log("Cinematic mounts, moving origins, aircraft poses and optical depth passed");
