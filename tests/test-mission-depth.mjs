import assert from "node:assert/strict";
import {
  Group, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, PerspectiveCamera,
  PlaneGeometry, Vector3,
} from "three";
import { checkFaces } from "./mission-depth-probes.mjs";
import { missionNear } from "../src/camera/mission-depth.js";
import { broadcastFrame } from "../src/camera/apollo-broadcast.mjs";
import { apollo11 } from "../src/spacecraft/apollo-events.mjs";
import { apolloOrbit } from "../src/spacecraft/apollo-orbit.js";
import { bake } from "../src/spacecraft/griffin-hardware.js";
import { regolith } from "../src/spacecraft/lunar-regolith.js";
import { roverClearance } from "../src/spacecraft/griffin-traverses.mjs";
import { tranquilityFloor } from "../src/spacecraft/tranquility.js";

// Project thin details into the same 24-bit depth buffer as the ground.
// The vehicle and its trim must remain distinguishable across releases.
for (const range of [1.55, 6.4, 12, 31, 53, 95, 156, 207, 295, 436]) {
  const near = missionNear(range);
  const camera = new PerspectiveCamera(46, 1, near, range + 16000);
  const code = z => Math.round((new Vector3(0, 0, -z).project(camera).z + 1) * 0.5 * 0xffffff);
  assert.ok(code(range) - code(range - 0.001) >= 3, `millimetre detail at ${range} m`);
  assert.ok(near < range / 4);
}
assert.ok(missionNear(31, null, "", 0.2) < 0.2, "terrain remains visible from a low orbit");
for (const id of ["ring", "bay", "skirt", "payload", "vacuum", "deck"]) {
  assert.ok(missionNear(150, { range: 3 }, id) < 0.05, id);
}
// New camera names inherit exterior depth. A remote stage may be far
// from the tracked origin and a mounted camera may aim far downrange.
const exterior = { position: new Vector3(30000, 0, 0), range: 195 };
assert.equal(missionNear(30000, exterior, "newCamera"), 195 / 8);
assert.equal(missionNear(30000, { ...exterior, onboard: true }, "newCamera"), .04);
assert.equal(missionNear(30000, { ...exterior, nearLimit: .2 }, "newCamera"), .2);
assert.equal(missionNear(30000, exterior, "newCamera", 1.5), .75);
const state = apolloOrbit(apollo11.start - 4000, new Vector3(384400, 0, 0)).pos.flight;
for (const id of ["deck", "tower", "press", "patrick"]) {
  const shot = broadcastFrame(id, state, 1.6);
  const near = missionNear(shot.position.length(), shot, id);
  assert.ok(near < shot.range, id);
  if (id === "deck") assert.ok(near < 2, "focus on engines, not stack centre");
  if (id === "patrick") assert.ok(near > 40000, "long-lens depth precision");
}

// Baking reused non-indexed geometry must leave one copy in each position
// and preserve the source mesh for subsequent builds.
const assembly = new Group();
const first = new Mesh(new PlaneGeometry().toNonIndexed(), new MeshStandardMaterial());
const second = first.clone();
first.position.z = 1;
second.position.z = 3;
assembly.add(first, second);
bake(assembly);
const positions = assembly.children[0].geometry.attributes.position;
assert.equal(first.geometry.attributes.position.getZ(0), 0);
assert.equal(positions.getZ(0), 1);
assert.equal(positions.getZ(6), 3);

// A positive control keeps the overlap scan from silently passing
// when a bake changes winding, material grouping or triangle indexing.
checkFaces(assembly);
const duplicate = assembly.children[0].clone();
duplicate.position.x = .25;
assembly.add(duplicate);
assert.throws(() => checkFaces(assembly), /Coincident faces/);
duplicate.position.x = 1;
checkFaces(assembly); // Adjoining edges are allowed.

for (const site of [
  { seed: 19690720, clearRadius: 6.4, floor: tranquilityFloor },
  { seed: 417, clearRadius: 2.3, relief: 1, roverRoutes: roverClearance },
]) {
  const terrain = new Group();
  const rocks = regolith(terrain, site);
  const { aoMap } = terrain.children[0].material;
  assert.ok(aoMap.generateMipmaps);
  assert.equal(aoMap.minFilter, LinearMipmapLinearFilter);
  const { data, width } = aoMap.image;
  const p = new Vector3();
  let count = 0;
  for (const batch of rocks.children) {
    assert.ok(!batch.material.transparent, "no floating stone contact planes");
    for (let i = 0; i < batch.count; i++) {
      p.fromArray(batch.instanceMatrix.array, i * 16 + 12);
      const x = Math.floor((0.5 + p.x / 120) * width);
      const y = Math.floor((0.5 - p.z / 120) * width);
      assert.ok(data[x + width * y] < 255, "contact follows the rock");
      count++;
    }
  }
  assert.equal(count, 8290);
}
console.log("Mission depth precision, camera clearance, shared geometry and lunar contacts passed");
