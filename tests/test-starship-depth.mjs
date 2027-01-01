import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Box3, Group, PerspectiveCamera, Quaternion, Raycaster, Texture, TextureLoader, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { createServer } from "vite";
import { buildPad, buildStack } from "../src/spacecraft/starship-hardware.js";
import { starlink313 as mission, release313 } from "../src/spacecraft/starship-flight.js";
import { payloadOrbit } from "../src/spacecraft/missions.js";
import { flight16Cameras, flight16Available, starshipFrame } from "../src/camera/starship-broadcast.mjs";
import { checkFaces, probeMissionShot } from "./mission-depth-probes.mjs";

// Only the UVs and physical surfaces are needed here, not the canvas paint.
const context = { fillRect() {}, beginPath() {}, lineTo() {}, fill() {} };
globalThis.document = { createElement: () => ({ getContext: () => context }) };
const stack = new Group();
const { booster, ship, flaps, dispenser } = buildStack(stack);
delete globalThis.document;
ship.position.y = 71;
dispenser(-8);
const pad = new Group();
buildPad(pad)({ t: -8, e: {} });
pad.updateMatrixWorld();
// Internal faces of abutting roads, truss members and clamps have
// opposite normals. Check all co-facing triangles including the decks.
checkFaces(pad, { opposing: false });
checkFaces(stack, { opposing: false });

// A ray through a flap should encounter the steel panel above the shield.
const inward = new Vector3(0, 0, -1);
stack.updateMatrixWorld();
for (const { joint, side } of flaps) {
  const origin = joint.localToWorld(new Vector3(side * 1.25, 2.53, 1));
  const hits = new Raycaster(origin, inward).intersectObject(joint);
  assert.equal(hits.length, 2);
  assert.ok(hits[1].distance - hits[0].distance > 0.03, "distinct flap faces");
}

// The booster collar must stop before the first band on the ship.
const seam = new Raycaster(new Vector3(0.12, 71.09, 5), inward, 0, 0.48);
assert.equal(seam.intersectObject(stack).length, 1);
for (const [stage, levels] of [
  [booster, [2, 3.4, 5, 58, 62, 66.9]],
  [ship, [.09, 1.76, 2.7, 3.3, 14, 28, 35.5]],
]) {
  for (const y of levels) {
    const axis = new Vector3(Math.sin(.537), 0, Math.cos(.537));
    const eye = axis.clone().multiplyScalar(4.6).setY(stage.position.y + y);
    const hits = new Raycaster(eye, axis.negate(), 0, .14).intersectObject(stage);
    assert.equal(hits.length, 1, stage.name + " single band at " + y);
  }
}
const slot = new Raycaster(new Vector3(0.12, 71 + 36.5, 5), inward, 0, 1);
for (const age of [-8, 0, -8]) {
  dispenser(age);
  stack.updateMatrixWorld();
  assert.equal(slot.intersectObject(ship).length, age === 0 ? 0 : 1, "reversible shutter");
}

// Inspect the physical joints, intersection paint, tank farm and trench.
function surface(x, y, z) {
  const ray = new Raycaster(new Vector3(x, y + 0.04, z), new Vector3(0, -1, 0), 0, 0.08);
  const hits = ray.intersectObject(pad);
  assert.equal(hits.length, 1, `one surface at ${x}, ${y}, ${z}`);
  return hits[0].object.material;
}
assert.ok(surface(-52, -0.04, -29).map.generateMipmaps);
assert.ok(surface(-159.1, 0.06, -44).map.generateMipmaps);
surface(-187.1, 0.06, -44.1);
surface(-152.3, -0.04, -26);
surface(0.05, 7.935, 0.03);

// Load the actual shader imports and V3 mesh without a GPU or network.
const server = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null, ws: false },
  optimizeDeps: { noDiscovery: true },
});
const [{ createStarship }, { loadV3, deployedV3 }] = await Promise.all([
  server.ssrLoadModule("/src/spacecraft/starship.js"),
  server.ssrLoadModule("/src/spacecraft/v3-model.js"),
]).finally(() => server.close());
const readModel = GLTFLoader.prototype.loadAsync, readImage = TextureLoader.prototype.load;
let draw;
try {
  GLTFLoader.prototype.loadAsync = function (url) {
    const bytes = readFileSync(new URL("../public" + url, import.meta.url));
    return this.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), "");
  };
  await loadV3();
  TextureLoader.prototype.load = () => new Texture();
  globalThis.document = { createElement: () => ({ getContext: () => context }) };
  draw = createStarship();
} finally {
  GLTFLoader.prototype.loadAsync = readModel;
  TextureLoader.prototype.load = readImage;
  delete globalThis.document;
}
const payloads = new Group();
for (const age of [0, 50, 70]) {
  const sat = deployedV3(payloads, 0, age);
  assert(sat?.getObjectByName("Array drives and antenna deck"));
  const size = new Box3().setFromObject(sat, true).getSize(new Vector3());
  // At release the long edge lies across the rollers and thickness
  // is vertical in the ship's frame. Clearance to the rails is small.
  if (!age) assert(size.y / 2 < 3.85 - .14 && size.x / 2 < .61 - .012);
  if (age === 70) assert(size.x > 44);
  // The plane sweep reads vertex buffers. Bake the current morph
  // into a copy to check the rolled and partly deployed blankets too.
  const snapshot = sat.clone();
  snapshot.traverse(mesh => {
    if (!mesh.morphTargetInfluences) return;
    const copy = mesh.geometry.clone(), p = copy.attributes.position;
    const vertex = new Vector3();
    for (let i = 0; i < p.count; i++) {
      mesh.getVertexPosition(i, vertex);
      p.setXYZ(i, vertex.x, vertex.y, vertex.z);
    }
    mesh.geometry = copy;
  });
  checkFaces(snapshot, { opposing: false });
}
const renderer = { shadowMap: { enabled: false }, render() {} };
const camera = new PerspectiveCamera(), orientation = new Quaternion(), sun = new Vector3(0, 1, 0);
const coverage = new Set();
let shots = 0, samples = 0;
function inspect(t, followBooster = false, followShip = false, index = 0) {
  const state = payloadOrbit(mission.payloads[index], new Date(mission.start + t * 1000),
    null, null, followBooster, followShip).pos.flight;
  const scene = draw(renderer, camera, state, orientation, sun);
  if ([142, 390, 2085, 81082].includes(t)) checkFaces(scene, { opposing: false });
  for (const id of Object.keys(flight16Cameras)) {
    if (!flight16Available(state, id)) continue;
    const shot = starshipFrame(id, state, 1.6, new Vector3(), orientation);
    const n = probeMissionShot(scene, shot, id, `Starship ${id} at ${t}`);
    if (n) coverage.add(id);
    samples += n;
    shots++;
  }
}
for (const t of [-10, 1, 32, 139, 142, 143, 475, 1548, 2085, 2087, 2091, 2127, 2175]) inspect(t);
for (const t of [143, 207, 371, 390, 412]) inspect(t, true);
for (const t of [2091, 77691, 80100, 81073, 81082]) inspect(t, false, true);
inspect(release313(23) + 4, false, false, 23);
assert.deepEqual(coverage, new Set(Object.keys(flight16Cameras)));
console.log(`Starship, Starbase and Starlink 31-3 surfaces, ${shots} shots and ${samples} foreground samples passed`);
