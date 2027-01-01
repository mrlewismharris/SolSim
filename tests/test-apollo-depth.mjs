import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Box3, DoubleSide, Group, Matrix4, PerspectiveCamera, Quaternion, Raycaster, Vector3 } from "three";
import { createServer } from "vite";
import { checkFaces, probeMissionShot } from "./mission-depth-probes.mjs";
import { apolloOrbit } from "../src/spacecraft/apollo-orbit.js";
import { apollo11, events as e } from "../src/spacecraft/apollo-events.mjs";
import { broadcastStations, broadcastFrame, broadcastCamera } from "../src/camera/apollo-broadcast.mjs";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { apolloFinishes } from "../src/spacecraft/apollo-finishes.js";
import { thirdStageHardware } from "../src/spacecraft/apollo-sivb.js";
import { createSuit } from "../src/spacecraft/apollo-suit.js";
import { createExperiments } from "../src/spacecraft/apollo-experiments.js";
import { sites } from "../src/spacecraft/apollo-eva.js";
import { mobileLauncher } from "../src/spacecraft/apollo-launcher.js";

// Load the real meshes and material assignments. Stub image decoding and
// canvas painting only, so this check needs neither a GPU nor a browser.
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({});
globalThis.document = {
  createElement: () => ({
    getContext: () => ({
      fillRect() {}, fillText() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, arc() {}, fill() {},
      createRadialGradient: () => ({ addColorStop() {} }),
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
checkFaces(scene, { opposing: false });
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
const positionLauncher = mobileLauncher(world);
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

// Load the assembled scene through Vite so the same shaders and all four
// local GLBs participate. Only texture decoding and the GPU are stubbed.
const loader = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null, ws: false },
  optimizeDeps: { noDiscovery: true },
});
const { drawApollo } = await loader.ssrLoadModule("/src/spacecraft/apollo-models.js")
  .finally(() => loader.close());
const models = new Map();
for (const name of ["SaturnV", "ApolloLunarModule", "ApolloSoyuz", "Astronaut"]) {
  const data = await readFile(new URL(`../public/apollo/${name}.glb`, import.meta.url));
  models.set(`/apollo/${name}.glb`, await new GLTFLoader().parseAsync(
    data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), ""));
}
const renderer = {
  shadowMap: { enabled: true }, capabilities: { maxTextureSize: 2048 },
  compile() {}, render() {}, clearDepth() {}, getDrawingBufferSize: v => v.set(1120, 700),
};
globalThis.matchMedia = () => ({ matches: false });
const camera = new PerspectiveCamera();
const sun = new Vector3(0, 1, 0);
const moon = new Vector3(384400, 0, 0);
const at = t => apolloOrbit(apollo11.start + t * 1000, moon).pos.flight;
function draw(state) {
  const { forward, up, right } = state;
  const orientation = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(forward, up, right));
  return drawApollo(renderer, camera, state, orientation, sun);
}
// Check imports before the renderer splits them into clipped copies.
const saturn = models.get("/apollo/SaturnV.glb").scene;
const suit = createSuit(models.get("/apollo/Astronaut.glb").scene);
// The flight renderer takes only Columbia from the combined asset.
const columbia = new Group();
models.get("/apollo/ApolloSoyuz.glb").scene.traverse(mesh => {
  if (!mesh.isMesh) return;
  mesh.geometry.computeBoundingBox();
  if (mesh.geometry.boundingBox.max.x <= 0) columbia.add(mesh.clone());
});
assert(columbia.children.length);
checkFaces(columbia, { opposing: false });
checkFaces(saturn, { opposing: false });
checkFaces(suit.root, { opposing: false });
const third = new Group(), experiments = new Group();
thirdStageHardware(third, finishes.alloy);
createExperiments(experiments, finishes, sites)(e.laser + 60);
checkFaces(third, { opposing: false });
checkFaces(experiments, { opposing: false });
for (const t of [e.pad, -300, -5, 8]) {
  positionLauncher(at(t));
  checkFaces(world, { opposing: false });
}
const original = GLTFLoader.prototype.load;
try {
  GLTFLoader.prototype.load = (url, ready) => {
    assert(models.has(url), url);
    ready(models.get(url));
    models.delete(url);
  };
  draw(at(-5));
  assert.equal(models.size, 0);
} finally {
  GLTFLoader.prototype.load = original;
}

let shots = 0, samples = 0;
function probe(id, t, aspect, auto = false) {
  const state = at(t);
  const shot = broadcastFrame(id, state, aspect, auto);
  camera.position.copy(shot.position);
  camera.updateMatrixWorld();
  const { scene } = draw(state);
  const label = `Apollo ${id} at ${t}, aspect ${aspect}`;
  samples += probeMissionShot(scene, shot, id, label, undefined, aspect);
  shots++;
}
for (const id of [...Object.keys(broadcastStations), "eva"]) {
  const close = ["overhead", "tower", "deck"].includes(id);
  const times = id === "eva" ? [e.porch + 2, e.flag, e.laser, e.inside2 - 1] :
    close ? [-5, 6, 12, 15, 19, 44] : [-5, 6, 44];
  for (const aspect of close ? [.55, 1.6, 2.45] : [1.6])
    for (const t of times) probe(id, t, aspect);
}
// The broadcast has a different lens and foreground from the manual
// astronaut close-ups. Check the MESA wide lens, long lens and tripod.
for (const t of [18, 76, e.tv + 91, e.inspect + 510, e.tv5 + 321,
  e.step, e.secondStep, e.read, e.pan, e.pan + 123, e.tripod, e.tripod + 6, e.flag, e.laser,
  e.splash - 310, e.splash - 1, e.splash + .5, e.splash + 5, e.splash + 12]) {
  for (const aspect of [.65, 1.6]) probe(broadcastCamera("auto", t), t, aspect, true);
}
assert(samples > shots);
console.log(`Apollo 11, ${shots} shots and ${samples} foreground samples passed`);
