import assert from "node:assert/strict";
import { Box3, Group, PerspectiveCamera, Vector3 } from "three";
import { apollo11, events } from "../src/spacecraft/apollo-events.mjs";
import { apolloOrbit } from "../src/spacecraft/apollo-orbit.js";
import { padDeparture } from "../src/spacecraft/apollo-launch.mjs";
import { mobileLauncher } from "../src/spacecraft/apollo-launcher.js";
import { launchRumble } from "../src/camera/launch-rumble.mjs";

const rumble = (t, distance = 20) => launchRumble(t, events.ignite, distance);
assert.equal(rumble(events.ignite), null);
assert.equal(rumble(0, 3400), null, "rumble reaches the press site later");
assert.equal(rumble(0, 42000), null, "remote tracker stays stable");
assert.equal(rumble(22), null);
const atLift = rumble(0);
assert.ok(Math.hypot(atLift.x, atLift.y) < .003);
assert.notDeepEqual(rumble(.03), atLift);
assert.deepEqual(rumble(0), atLift, "rumble is a function of replay time");

// Exercise the actual baked geometry without a GPU. Only the canvas paint
// operations are stubs. Camera positions are in the launcher's local axes.
const camera = new PerspectiveCamera();
camera.position.set(225, 78, 140);
const world = new Group();
globalThis.document = {
  createElement: () => ({ getContext: () => ({ fillRect() {} }) }),
};
const update = mobileLauncher(world, camera);
delete globalThis.document;

function seek(t) {
  const state = apolloOrbit(
    apollo11.start + t * 1000,
    new Vector3(384400, 0, 0),
  ).pos.flight;
  update(state);
  world.updateMatrixWorld();
  return state;
}

const parts = new Map();
world.traverse((node) => {
  if (node.userData.inspection) parts.set(node.userData.inspection.name, node);
  if (!node.isMesh) return;
  const bounds = new Box3().setFromObject(node);
  assert.ok([...bounds.min, ...bounds.max].every(Number.isFinite));
});
const launcher = parts.get("Mobile launcher");
const hall = parts.get("Vehicle Assembly Building");
const arms = launcher.children.filter((node) =>
  node.name.startsWith("Swing arm"),
);
const carriers = launcher.getObjectsByProperty("name", "Umbilical carrier");
const clamps = launcher.getObjectsByProperty("name", "Hold-down arm");
assert.equal(arms.length, 9);
assert.equal(carriers.length, 3);
assert.equal(clamps.length, 4);

function buildingPosition(t) {
  const { point, forward, up, right } = seek(t);
  const origin = hall.getWorldPosition(new Vector3());
  return point
    .clone()
    .multiplyScalar(1000)
    .addScaledVector(forward, origin.x)
    .addScaledVector(up, origin.y)
    .addScaledVector(right, origin.z);
}
const anchor = buildingPosition(events.pad);
assert.ok(hall.parent.visible && parts.get("Crawler-transporter").visible);
assert.ok(!parts.get("Launch Complex 39A").visible);
assert.ok(arms[8].rotation.y > 1.5);
assert.ok(hall.getWorldPosition(new Vector3()).x < -100);
camera.position.set(-250, 0, 0);
seek(events.pad);
assert.ok(!hall.parent.visible);
camera.position.set(225, 78, 140);
for (const t of [events.pad + 1000, events.arrive, 0, 30, events.arrive]) {
  assert.ok(buildingPosition(t).distanceTo(anchor) < 0.001);
  assert.ok(hall.parent.visible);
}
assert.ok(!parts.get("Crawler-transporter").visible);
assert.ok(parts.get("Launch Complex 39A").visible);
assert.ok(arms.every((arm) => !arm.rotation.y));
seek(-600);
assert.ok(Math.abs(arms[8].rotation.y - Math.PI / 15) < 1e-6);
for (const t of [events.ignite, 5, events.release, 12, 0]) {
  seek(t);
  const clear = t > events.lift;
  assert.equal(
    arms.filter((arm) => arm.rotation.y > 1.5).length,
    clear ? 9 : 4,
  );
  assert.ok(
    [...carriers, ...clamps].every((head) =>
      clear ? head.rotation.z < -0.9 : !head.rotation.z,
    ),
  );
}
seek(events.lift);
assert.ok(clamps.every((head) => head.rotation.z < 0));
assert.ok(carriers.every((head) => !head.rotation.z));
// Track the innermost edge of each carrier relative to the fixed mast.
// It starts at the S-IC skin and parks inside the arched hood above the pin.
const tips = carriers.map((head) => {
  const bounds = new Box3();
  for (const mesh of head.children) {
    mesh.geometry.computeBoundingBox();
    bounds.union(mesh.geometry.boundingBox);
  }
  return new Vector3(bounds.min.x, 0, 0);
});
for (const delay of [0, 0.75, 2, 0]) {
  seek(events.lift + delay);
  carriers.forEach((head, i) => {
    const tip = tips[i].clone().applyMatrix4(head.matrix);
    if (!delay) {
      assert.ok(tip.x > 5.15 && tip.x < 5.3 && Math.abs(tip.y - 4.02) < 0.01);
    } else if (delay < 1) {
      assert.ok(tip.x > 5.8 && tip.x < 8 && tip.y > 5 && tip.y < 7);
    } else {
      assert.ok(Math.abs(tip.x - 8.46) < 0.1 && tip.y > 7 && tip.y < 7.7);
    }
  });
}
seek(padDeparture);
assert.ok(!hall.parent.visible && !launcher.visible);
console.log(
  "Apollo rollout, building anchor, pad and reversible launch hardware verified",
);
