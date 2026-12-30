import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Box3, DoubleSide, Group, Raycaster, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { apolloFinishes } from "../src/spacecraft/apollo-finishes.js";
import { mobileLauncher } from "../src/spacecraft/apollo-launcher.js";

// Load the real meshes and material assignments. Stub image decoding and
// canvas painting only, so this check needs neither a GPU nor a browser.
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({});
globalThis.document = {
  createElement: () => ({
    getContext: () => ({
      fillRect() {},
      strokeRect() {},
      drawImage() {},
      scale() {},
      getImageData: () => ({ data: [] }),
      putImageData() {},
    }),
  }),
};
const bytes = await readFile(
  new URL("../public/apollo/ApolloLunarModule.glb", import.meta.url),
);
const { scene } = await new GLTFLoader().parseAsync(
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  "",
);
const finishes = apolloFinishes();
const struts = scene.getObjectByName("group31_15");
const bounds = new Box3().setFromObject(struts);
const blanket = scene.getObjectByName("group13_p2");
const blanketBounds = new Box3().setFromObject(blanket);
finishes.eagle(scene);
assert.ok(struts.parent);
assert.equal(scene.getObjectByName("group31_16"), undefined);
assert.ok(new Box3().setFromObject(struts).equals(bounds));
// Probe both the open foil and its join to the gold stage. A material
// comparison alone misses overlapping triangles in the same mesh.
assert.ok(new Box3().setFromObject(blanket).equals(blanketBounds));
const stage = scene.getObjectByName("pCylinder1");
scene.updateMatrixWorld();
for (let i = 0; i < 32; i++) {
  const angle = (i + 0.5) * Math.PI / 16;
  const origin = new Vector3(Math.sin(angle), 0, Math.cos(angle));
  origin.multiplyScalar(i % 2 ? 0.63 : 0.92);
  const ray = new Raycaster(origin, new Vector3(0, 1, 0));
  const hits = ray.intersectObjects([blanket, stage]);
  assert.equal(hits[0]?.object.name, blanket.name);
  assert.ok(hits[0].face.normal.y < -0.99);
  assert.equal(hits[1]?.object.name, stage.name);
  assert.ok(hits[1].distance - hits[0].distance > 0.15);
}
for (const name of ["pPlane1", "pPlane2"]) {
  const { material } = scene.getObjectByName(name);
  assert.ok(material.depthTest && material.polygonOffset);
  assert.ok(material.polygonOffsetUnits < 0);
}
assert.equal(finishes.flag.side, DoubleSide);
assert.ok(finishes.flag.map.generateMipmaps);

const world = new Group();
mobileLauncher(world);
world.updateMatrixWorld();
const [frame, crawler, pad] = world.children[0].children;
function checkFace(group, origin, direction) {
  const ray = new Raycaster(new Vector3(...origin), new Vector3(...direction));
  const hits = ray.intersectObject(group);
  assert.ok(hits.length);
  const nearest = hits.filter((hit) => hit.distance - hits[0].distance < 0.001);
  assert.equal(
    new Set(nearest.map((hit) => hit.object.material)).size,
    1,
    `competing finishes at ${origin}`,
  );
}
// Looking up at a deck through the tower, down on a launcher pedestal,
// and out at the back of a crawler wheel.
checkFace(frame, [-14.77, 8.5, 5.12], [0, 1, 0]);
checkFace(pad, [13.7, -7, 0.1], [0, -1, 0]);
checkFace(crawler, [14.53, -11.2, 14.2], [1, 0, 0]);
checkFace(world.children[1], [-138.1, -1, 117.2], [0, 1, 0]);
console.log("Apollo engine blanket, landing gear, flag, tower, pad and crawler surfaces verified");
