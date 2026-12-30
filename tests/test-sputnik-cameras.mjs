import assert from "node:assert/strict";
import { Box3, Frustum, Group, Line3, MathUtils, Matrix4, MeshStandardMaterial, PerspectiveCamera, Vector3 } from "three";
import { missionNear } from "../src/camera/mission-depth.js";
import { sputnikAvailable, sputnikFrame, sputnikPose } from "../src/camera/sputnik-broadcast.mjs";
import { halfFovTangent } from "../src/camera/view-flight.js";
import { events as e, grade, sputnik1 } from "../src/spacecraft/sputnik-events.mjs";
import { sputnikOrbit } from "../src/spacecraft/sputnik-orbit.js";
import { createSputnikVehicle } from "../src/spacecraft/sputnik-vehicle.js";
import { createPayload } from "../src/spacecraft/sputnik-payload.js";

const root = new Group();
const metal = new MeshStandardMaterial();
const payload = createPayload(root, { steel: metal, graphite: metal, alloy: metal, copper: metal, ivory: metal });
const arms = payload.satellite.getObjectsByProperty("name", "Sputnik 1 · Antenna");
assert.equal(arms.length, 4);
// Measure each baked whip in hinge coordinates before applying the flight pose.
const tips = arms.map(arm => new Vector3(0, Math.min(...arm.children.map(mesh =>
  new Box3().setFromBufferAttribute(mesh.geometry.attributes.position).min.y)), 0));
const at = t => sputnikOrbit(new Date(sputnik1.start + Math.round(t * 1000))).pos.flight;
const release = at(e.deploy);
const pad = at(0);
const nominal = sputnikPose(pad, release);
assert(new Vector3(0, 0, 1).applyQuaternion(nominal.rotation).angleTo(pad.forward) < 1e-7,
  "Block B sets the pitch plane on the launch azimuth");
// Reconstruct vehicle coordinates in the stationary pad frame. An
// oscillation moves the guides while the supporting shoes stay fixed.
function launchPoint(t, h) {
  const pose = sputnikPose(at(t), release);
  return pose.axis.clone().multiplyScalar(h - pose.focus).sub(pose.pad);
}
for (const t of [-3.75, -3.25, -2.75, -.5]) {
  assert(launchPoint(t, 18).distanceTo(launchPoint(0, 18)) < .00001);
}
assert(launchPoint(-3.75, 6.3).distanceTo(launchPoint(0, 6.3)) > .023);
assert(launchPoint(-.5, 6.3).distanceTo(launchPoint(0, 6.3)) < .00001);
function flight(t) {
  const f = at(t);
  f.pose = sputnikPose(f, release);
  return f;
}

// Match the default third-person view in scene.js at 1× zoom, before UI offsets.
const camera = new PerspectiveCamera();
const frustum = new Frustum();
const yaw = MathUtils.degToRad(68), pitch = MathUtils.degToRad(7);
function aim(id, f, aspect) {
  const shot = id === "third" ? null : sputnikFrame(id, f, aspect);
  if (shot) camera.position.copy(shot.position);
  else camera.position.copy(f.forward).multiplyScalar(Math.cos(yaw)).addScaledVector(f.right, Math.sin(yaw))
    .multiplyScalar(Math.cos(pitch)).addScaledVector(f.up, Math.sin(pitch))
    .multiplyScalar(f.pose.range * Math.max(1, 1.15 / aspect));
  camera.up.copy(shot?.up ?? f.up);
  camera.lookAt(shot?.target ?? new Vector3());
  camera.updateMatrixWorld();
  camera.aspect = aspect;
  camera.near = missionNear(camera.position.length(), shot, id);
  camera.far = camera.position.length() + 16000;
  camera.fov = MathUtils.radToDeg(2 * Math.atan(shot?.tangent ?? halfFovTangent));
  camera.updateProjectionMatrix();
  frustum.setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
}

function check(t) {
  const f = flight(t), next = flight(t + .016);
  root.quaternion.copy(f.pose.rotation);
  root.position.copy(f.pose.offset).addScaledVector(f.pose.axis, -f.pose.focus);
  payload.update(t, f);
  root.updateMatrixWorld();
  const centre = payload.satellite.getWorldPosition(new Vector3());
  const whips = arms.flatMap((arm, i) => arm.visible
    ? [new Line3(arm.getWorldPosition(new Vector3()), arm.localToWorld(tips[i].clone()))] : []);
  for (const id of ["third", "release", "horizon", "shell", "wake"]) {
    if (id !== "third" && !sputnikAvailable(f, id)) continue;
    for (const aspect of [390 / 844, 1.4, 16 / 9]) {
      const label = `${id} at T+${f.t} s, aspect ${aspect}`;
      aim(id, f, aspect);
      assert(frustum.planes.every(p => p.distanceToPoint(centre) > .29), "sphere clipped " + label);
      for (const whip of whips) {
        const closest = whip.closestPointToPoint(camera.position, true, new Vector3());
        assert(closest.distanceTo(camera.position) > .05, "lens touches antenna " + label);
        // The close-up intentionally crops the rods. All other views show the tips.
        if (id !== "shell") assert(frustum.planes.every(p => p.distanceToPoint(whip.end) > .007),
          "tip clipped " + label);
      }
      const rotation = camera.quaternion.clone();
      aim(id, next, aspect);
      assert(rotation.angleTo(camera.quaternion) < .005, "camera jump " + label);
    }
  }
}

// Vary spin phase and orbital plane independently. Include past failure cases
// where a tip crossed the frame or a close-up lens entered a spinning rod.
for (const t of [e.sunrise, e.tracking, 2671269.16, 3093978.58, 3171119.14]) check(t);
for (let t = e.deploy; t < e.deploy + 12; t += .025) check(t);
for (let t = e.deploy + 10; t < e.entry; t += 2701.37) check(t);
for (let t = e.entry; t < e.end; t += .25) check(t);

// Sample the moving stage assemblies, not a fixed envelope around the
// vehicle. A range that frames the core can still lose a receding booster.
const stack = new Group();
globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) };
const vehicle = createSputnikVehicle(stack);
delete globalThis.document;
function frameStack(t, id, aspect) {
  const f = flight(t);
  stack.quaternion.copy(f.pose.rotation);
  stack.position.copy(f.pose.offset).addScaledVector(f.pose.axis, -f.pose.focus);
  vehicle.update(t, f);
  stack.updateMatrixWorld();
  aim(id, f, aspect);
  const check = (node, y, z, r) => {
    const p = node.localToWorld(new Vector3(0, y, z));
    assert(frustum.planes.every(plane => plane.distanceToPoint(p) > r),
      id + " clipped " + node.name + " at " + t);
  };
  if (id !== "chambers") check(vehicle.core, 28.8, 0, .43);
  for (const block of vehicle.boosters) {
    check(block, 0, 2.8, 1.32);
    if (id !== "chambers") check(block, 19.4, 1.59, .11);
  }
}

for (const aspect of [390 / 844, 16 / 9]) {
  for (const id of ["aerial", "trench", "rail", "tracker", "chambers"]) {
    for (const t of [e.pad, 0, 1, 2, 3, 5, 8, 10, 33, 48, 68]) {
      if (sputnikAvailable({ t }, id)) frameStack(t, id, aspect);
    }
  }
  // Protect the thin road surfaces as well as the distant launch vehicle.
  // The 99 mm raised slab and the terrain used to hit the same depth code.
  for (let t = 5; t <= 32; t += .25) {
    frameStack(t, "climb", aspect);
    const f = flight(t);
    const soil = f.pose.pad.clone().addScaledVector(pad.up, grade - .15);
    const depth = p => Math.round((p.project(camera).z + 1) * .5 * 0xffffff);
    const road = soil.clone().addScaledVector(pad.up, .099);
    assert(depth(soil) - depth(road) >= 3, "pad depth precision at " + t);
  }
  for (const id of ["climb", "cross", "core"]) {
    for (let i = 0; i <= 75; i++) {
      const t = e.split + i / 20;
      if (sputnikAvailable({ t }, id)) frameStack(t, id, aspect);
    }
  }
}
console.log("Sputnik launch, separation, orbital framing and antenna clearance passed");
