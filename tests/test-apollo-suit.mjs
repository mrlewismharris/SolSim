import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Raycaster, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { createSuit } from "../src/spacecraft/apollo-suit.js";
import { crewTools } from "../src/spacecraft/apollo-experiments.js";
import { events } from "../src/spacecraft/apollo-events.mjs";
import { evaPose } from "../src/spacecraft/apollo-eva.js";

// Exercise skinning on the real suit and visor. Skip texture decoding.
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({});
const bytes = await readFile(new URL("../public/apollo/Astronaut.glb", import.meta.url));
const { scene } = await new GLTFLoader().parseAsync(
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  "",
);
const armstrong = createSuit(scene), aldrin = createSuit(scene);
const [suit, visor] = armstrong.root.children;
const original = scene.getObjectByProperty("isMesh", true);
assert.equal(original.geometry.attributes.skinIndex, undefined);
assert.equal(suit.material, original.material);
assert.equal(suit.geometry, aldrin.root.children[0].geometry);
assert.notEqual(suit.skeleton, aldrin.root.children[0].skeleton);
assert.equal(suit.skeleton, visor.skeleton);
for (const mesh of [suit, visor])
  assert.ok(mesh.isSkinnedMesh && mesh.castShadow && mesh.receiveShadow);

const standing = {
  time: 0, left: { x: 0.165, y: 0, z: 0 }, right: { x: -0.165, y: 0, z: 0 },
  walk: 0, swing: 0, weight: 0, climb: 0, salute: 0, look: 0, reach: 0, bend: 0,
};
const step = {
  ...standing, walk: 1, swing: 1, weight: -1,
  left: { x: 0.165, y: 0.12, z: 0.26 }, right: { x: -0.165, y: 0, z: -0.23 },
};
const ladder = {
  ...standing, climb: 1, swing: -1, weight: 0.9,
  left: { x: 0.165, y: -0.105, z: -0.05 }, right: { x: -0.165, y: 0.105, z: 0.05 },
};
const joint = (name) => suit.skeleton.getBoneByName(name).position;
const snapshot = () => suit.skeleton.bones.flatMap((bone) => bone.matrixWorld.toArray());
function sole(side) {
  // Track the surface the GPU will draw, including at the edges of the boot.
  const p = suit.geometry.attributes.position;
  const points = [];
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) < 0.025 && p.getX(i) * side > 0)
      points.push(suit.getVertexPosition(i, new Vector3()));
  }
  assert.ok(points.length);
  return points;
}
function height(side) {
  return Math.min(...sole(side).map((v) => v.y));
}
armstrong.pose(standing);
const atRest = snapshot();
const boot = sole(-1);
assert.ok(Math.abs(height(1)) < 0.001);
assert.ok(Math.abs(height(-1)) < 0.001);
const ray = new Raycaster(new Vector3(0, 1.61, 2), new Vector3(0, 0, -1));
assert.ok(ray.intersectObject(armstrong.root).some(({ object }) => object === visor));

armstrong.pose(step);
const walking = snapshot();
assert.ok(joint("Left knee").z > 0.15 && joint("Torso").x < 0);
assert.ok(joint("Right wrist").z > joint("Left wrist").z);
assert.ok(height(1) > 0.09);
sole(-1).forEach((p, i) => {
  const planted = boot[i].clone();
  planted.z -= 0.23;
  assert.ok(p.distanceTo(planted) < 1e-6);
});
aldrin.pose(ladder);
assert.deepEqual(snapshot(), walking);

// Keep the entire sole fixed as the astronaut turns on the planted foot.
const up = new Vector3(0, 1, 0);
const pivot = new Vector3().copy(standing.right);
armstrong.pose({ ...standing, right: { ...standing.right, yaw: -0.55 } });
sole(-1).forEach((p, i) => {
  p.sub(pivot).applyAxisAngle(up, 0.55).add(pivot);
  assert.ok(p.distanceTo(boot[i]) < 1e-6);
});

armstrong.pose(ladder);
assert.ok(Math.abs(height(1) - ladder.left.y) < 0.001);
assert.ok(Math.abs(height(-1) - ladder.right.y) < 0.001);
assert.ok(joint("Left wrist").y > joint("Right wrist").y);
assert.ok(joint("Right wrist").z > 0.4);
armstrong.pose({ ...standing, bend: 1, reach: 1, look: 0.45 });
assert.ok(joint("Helmet").z > 0.2 && joint("Left wrist").z > 0.4);
armstrong.pose({ ...standing, salute: 1 });
assert.ok(joint("Right wrist").y > 1.5 && joint("Left wrist").y < 1);
armstrong.pose(step);
assert.deepEqual(snapshot(), walking);
armstrong.pose(standing);
assert.deepEqual(snapshot(), atRest);
// Sample bag and camera follow the hand and torso through a crouch.
const tools = crewTools(armstrong.root, false);
const sampler = armstrong.root.getObjectByName("Contingency sampler");
const camera = armstrong.root.getObjectByName("Hasselblad");
function attachments(t) {
  const pose = evaPose(t, 0);
  armstrong.pose(pose);
  tools(pose);
  assert.ok(sampler.position.distanceTo(joint("Right wrist")) < .08 || !sampler.visible);
  return [camera.visible, sampler.visible, ...sampler.position.toArray(), ...camera.position.toArray()];
}
const sampling = attachments(events.sample + 8);
assert.ok(sampler.visible && camera.visible);
assert.notDeepEqual(attachments(events.sample + 2), sampling);
attachments(events.step);
assert.ok(!sampler.visible && !camera.visible);
assert.deepEqual(attachments(events.sample + 8), sampling);
console.log("Apollo suit skinning, planted soles, ladder, reach, salute, tools and rewind verified");
