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
finishes.eagle(scene);
assert.ok(struts.parent);
assert.equal(scene.getObjectByName("group31_16"), undefined);
assert.ok(new Box3().setFromObject(struts).equals(bounds));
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
console.log("Apollo landing gear, flag, tower, pad and crawler surfaces verified");
