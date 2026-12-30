import assert from "node:assert/strict";
import { Box3, Group, Raycaster, Vector3 } from "three";
import { events as e } from "../src/spacecraft/sputnik-events.mjs";
import { coreDrift, sputnikAttitude, sputnikCentre, sputnikPower } from "../src/spacecraft/sputnik-power.mjs";
import { createSputnikVehicle } from "../src/spacecraft/sputnik-vehicle.js";

// Exercise the actual Three meshes and animation, stubbing only paint calls.
const root = new Group();
globalThis.document = {
  createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }),
};
const model = createSputnikVehicle(root);
delete globalThis.document;

function seek(t) {
  model.update(t);
  root.updateMatrixWorld();
}
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, a + " vs " + b);
const { satellite, fairing, core, boosters } = model;
const envelope = new Box3();
seek(e.pad);
root.traverseVisible((node) => {
  if (!node.isMesh || !node.material.isMeshStandardMaterial) return;
  envelope.union(new Box3().setFromObject(node));
});
close(envelope.max.y, 29.167);
close(envelope.min.y, 0);
close(envelope.max.x - envelope.min.x, 10.3);
close(envelope.max.z - envelope.min.z, 10.3);
assert.equal(root.getObjectsByProperty("name", "RD-107").length, 4);
assert.equal(root.getObjectsByProperty("name", "RD-108").length, 1);
// Sample the actual skirt between two aerial slots, below the rounded tip.
function capRadius(h) {
  const axis = new Vector3(1, 0, 1).normalize();
  const start = fairing.localToWorld(axis.clone().setY(h));
  const ray = new Raycaster(start, axis.negate());
  return 1 - ray.intersectObject(fairing, true)[0].distance;
}
close((capRadius(0.1) - capRadius(0.4)) / 0.3, Math.tan((24 * Math.PI) / 180));

function plumes() {
  // Count the individual chambers by their physical exit radius. Common
  // wakes, heat shimmer and the point light must not inflate the count.
  const counts = [0, 0, 0];
  root.traverseVisible((node) => {
    const nozzle = node.material?.uniforms?.nozzle?.value;
    if (nozzle === 0.36) counts[0]++;
    if (nozzle === 0.155) counts[1]++;
    if (nozzle === 0.079) counts[2]++;
  });
  return counts;
}
assert.deepEqual(plumes(), [0, 0, 0]);
seek(0);
assert.deepEqual(plumes(), [20, 12, 0]);
const startup = sputnikPower(-3.9);
assert.equal(startup.rd107.length, 16);
assert.equal(startup.rd108.length, 4);
assert.ok(startup.rd107[8] < startup.rd107[0], "Block G was late");
assert.ok(sputnikPower(6.8).rd107[8] < sputnikPower(6.8).rd107[0]);
assert.ok(sputnikPower(8).rd107.every((p) => p === 1));
seek(e.pitch);
const steering = core.getObjectsByProperty("name", "Steering chamber");
assert.equal(steering.length, 4);
for (const nozzle of steering) close(nozzle.rotation.x, nozzle.position.x ? (-5.5 * Math.PI) / 180 : 0);
for (const i of [1, 3]) {
  const nozzle = boosters[i].getObjectByName("Steering chamber");
  close(Math.abs(nozzle.rotation.z), (8 * Math.PI) / 180);
  const rudder = boosters[i].getObjectByName("Air rudder");
  close(Math.abs(rudder.rotation.z), (10 * Math.PI) / 180);
}
seek(8);
assert.ok(steering.every((nozzle) => !nozzle.rotation.x));
seek(14.05);
close(steering[0].rotation.x, (-2 * Math.PI) / 180);
seek(14.15);
close(steering[0].rotation.x, (2 * Math.PI) / 180);
seek(277.5);
assert.ok(Math.abs(steering[0].rotation.x) > 0.02);
assert.ok(sputnikPower(e.split).rd107.every((p) => p > 0 && p < 1));
// The ball joints stay seated while the tails swing free. Check that
// releasing them preserves velocity and cannot cause an abrupt tumble.
const pin = new Vector3(0, 19.516, 1.585);
const point = (t, local) => {
  seek(t);
  return boosters[0].localToWorld(local.clone());
};
const collars = core.getObjectsByProperty("name", "Lower link collars");
assert.equal(collars.length, 4);
seek(e.links);
assert.deepEqual(plumes(), [20, 4, 0]);
assert.ok(collars.every((collar) => !collar.position.z));
seek(e.unlocked);
assert.ok(collars.every((collar) => collar.position.z < 0));
assert.ok(boosters.every((b) => !b.rotation.x));
for (const t of [e.split, e.unlocked, e.sideCut, e.joints]) close(point(t, pin).distanceTo(pin), 0);
const centre = new Vector3(0, 10, 2.34);
const h = 0.001;
const left = point(e.joints, centre)
  .sub(point(e.joints - h, centre))
  .divideScalar(h);
const right = point(e.joints + h, centre)
  .sub(point(e.joints, centre))
  .divideScalar(h);
assert.ok(left.z > 0 && left.distanceTo(right) < 0.02);
let tilt = 0;
for (let i = 1; i <= 100; i++) {
  seek(e.split + 0.05 * i);
  const current = boosters[0].rotation.x;
  assert.ok(Math.abs(current - tilt) < 0.25 * 0.05, "booster rate below 0.25 rad/s");
  tilt = current;
}
assert.ok(tilt > 0, "venting turns the noses outward");
seek(e.sideCut);
assert.deepEqual(plumes(), [20, 4, 0]);
seek(e.joints);
assert.deepEqual(plumes(), [4, 4, 0]);
seek(e.joints + 0.15);
assert.deepEqual(plumes(), [4, 4, 2]);
seek(e.joints + 1.65);
assert.deepEqual(plumes(), [4, 4, 3]);
assert.ok(
  !boosters[1]
    .getObjectsByProperty("isMesh", true)
    .some((mesh) => mesh.material.uniforms?.nozzle?.value === 0.079),
  "V carries no active separation plume",
);
const cross = boosters.map((b) => b.localToWorld(centre.clone()));
assert.ok(cross.every((c) => c.y < 0));
const [B, V, G, D] = cross.map((p) => Math.hypot(p.x, p.z));
close(B, D);
assert.ok(B > G && G > V && V > 6, "V lags G, which lags B and D");
assert.ok(boosters[1].rotation.x < 0 && boosters[0].rotation.x > 0);

seek(e.cutoff);
assert.deepEqual(plumes(), [0, 0, 0]);
assert.ok(boosters.every((b) => !b.visible));
const arms = satellite.getObjectsByProperty("name", "Sputnik 1 · Antenna");
assert.equal(arms.length, 4);
for (const a of arms) close(-a.rotation.x, (23 * Math.PI) / 180);
const lengths = arms.map((arm) => {
  const original = arm.rotation.x;
  arm.rotation.x = 0;
  const length = satellite.position.y + arm.position.y - new Box3().setFromObject(arm).min.y;
  arm.rotation.x = original;
  return length;
});
[2.9, 2.4, 2.9, 2.4].forEach((x, i) => close(lengths[i], x));
const shell = satellite.children.find((node) => node.isMesh);
close(new Box3().setFromObject(shell).getSize(new Vector3()).y, 0.58);
// The 36 studs are parallel to the polar axis. Check the exposed tip of
// each stud against the actual geometry after the materials are batched.
for (let i = 0; i < 36; i++) {
  const a = ((i + 0.5) * Math.PI) / 18;
  const base = satellite.localToWorld(new Vector3(0.297 * Math.sin(a), 0.03, 0.297 * Math.cos(a)));
  const ray = new Raycaster(base, new Vector3(0, -1, 0));
  close(ray.intersectObject(satellite, true)[0].distance, 0.03 - 0.0125);
}
// Trace the ferrules and whip axes through the four physically cut slots
// while the arms swing out and spin begins.
for (const dt of [0, 0.006, 0.05, 0.1, 0.25, 0.45, 0.55, 0.65, 0.75]) {
  seek(e.deploy + dt);
  for (const arm of arms) {
    const axis = new Vector3(0, -1, 0).transformDirection(arm.matrixWorld);
    for (const x of [-0.014, 0, 0.014]) {
      const base = arm.localToWorld(new Vector3(x, 0, 0));
      const ray = new Raycaster(base, axis, 0, x ? 0.1 : 0.6);
      assert.equal(ray.intersectObject(fairing, true).length, 0, "antenna clears nose cap at +" + dt);
    }
  }
}
seek(e.deploy + 3);
close(satellite.position.y, 28.7 + 2.73 * 3);
close(fairing.position.y, 28.366 + (2.73 + 0.643) * 3);
for (const a of arms) close(-a.rotation.x, (35 * Math.PI) / 180);
const pose = satellite.matrixWorld.clone();
const reflectors = core.getObjectsByProperty("name", "Block A · Corner reflector");
assert.equal(reflectors.length, 2);
// All three faces fold flat. Deployment makes their normals orthogonal.
function checkFaces(reflector, dot) {
  const normals = [];
  reflector.traverse((part) => {
    if (part.isGroup && part !== reflector)
      normals.push(new Vector3(0, 0, 1).transformDirection(part.matrixWorld));
  });
  assert.equal(normals.length, 3);
  for (let i = 0; i < 3; i++) close(normals[i].dot(normals[(i + 1) % 3]), dot);
}
for (const reflector of reflectors) checkFaces(reflector, 1);
seek(e.reflector + 1);
const { lateral, turn } = coreDrift(e.reflector + 1);
close(core.rotation.z, turn);
close(core.localToWorld(new Vector3(0, 14, 0)).x, lateral);
checkFaces(reflectors[0], 0);
checkFaces(reflectors[1], 1);
seek(e.end);
assert.ok(!core.visible && !fairing.visible);
assert.equal(satellite.position.y, sputnikCentre(e.end));
assert.ok(arms.every((a) => !a.visible));
seek(e.deploy + 3);
assert.ok(arms.every((a) => a.visible && a.scale.y === 1));
assert.ok(satellite.matrixWorld.equals(pose), "seeking reproduces position and spin");
seek(e.pad);
assert.ok(core.visible && fairing.visible && boosters.every((b) => b.visible));
assert.ok(satellite.quaternion.equals(sputnikAttitude(e.pad)));

const rpm = (t) => (sputnikAttitude(t).angleTo(sputnikAttitude(t + 1)) * 30) / Math.PI;
assert.ok(Math.abs(rpm(e.deploy + 1) - 10.7) < 0.001);
close(rpm(e.deploy + 22 * 86400), 6.4);
