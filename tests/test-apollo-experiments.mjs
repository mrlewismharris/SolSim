import assert from "node:assert/strict";
import { Box3, DoubleSide, Group, MeshStandardMaterial, Vector3 } from "three";
import { events as e } from "../src/spacecraft/apollo-events.mjs";
import { createExperiments } from "../src/spacecraft/apollo-experiments.js";

// Exercise the production meshes without a browser. The only painted
// details here are mipmapped solar cells and retroreflector sockets.
let sockets = 0,
  cells = 0;
const context = {
  fillRect(x, y, w, h) {
    if (w < 20 && h < 20) cells++;
  },
  arc(x, y, radius) {
    if (radius === 34) sockets++;
  },
  beginPath() {},
  moveTo() {},
  fill() {},
};
globalThis.document = { createElement: () => ({ getContext: () => context }) };
const surface = new Group();
const sites = Object.fromEntries(
  ["flag", "foil", "seismic", "laser", "tv"].map((key, i) => [
    key,
    { x: 4 * i, y: i * 0.1, z: 0, yaw: key === "tv" ? -2.1 : 0 },
  ]),
);
const cloth = new MeshStandardMaterial({ side: DoubleSide });
const update = createExperiments(surface, { flag: cloth }, sites);
delete globalThis.document;
assert.equal(sockets, 100);
assert.equal(cells, 420);
function pose(t) {
  update(t);
  surface.updateMatrixWorld();
  const state = [];
  surface.traverse((part) => state.push([part.visible, ...part.matrixWorld.elements]));
  return state;
}
function size(name) {
  const box = new Box3();
  surface.getObjectByName(name).traverseVisible((part) => {
    if (part.isMesh) box.union(new Box3().setFromObject(part, true));
  });
  return box.getSize(new Vector3());
}
for (const item of surface.children) assert.ok(item.userData.inspection.name);
pose(e.step);
assert.ok(surface.children.every((item) => !item.visible));
pose(e.pan);
assert.ok(size("lunarTV").y > 1);
const tv = surface.getObjectByName("lunarTV");
const aim = () => tv.getObjectByName("TV pan head").getWorldDirection(new Vector3());
assert.ok(aim().z > 0.9);
pose(e.pan + 135);
assert.ok(aim().z < -0.99);
pose(e.tripod);
assert.ok(aim().distanceTo(tv.getWorldDirection(new Vector3())) < 1e-6);
pose(e.flag + 3);
assert.ok(size("flag").z > 0.1, "creased fabric");
assert.ok(size("flag").x < 1.3, "crossbar remains partly extended");
assert.ok(size("solarWind").x > 0.3);
const flag = surface.getObjectByName("flag");
assert.ok(flag.getObjectByProperty("material", cloth));
const still = flag.children[0].matrixWorld.clone();
pose(e.laser - 9);
assert.ok(flag.children[0].matrixWorld.equals(still));
assert.ok(size("reflector").y < 0.2);
pose(e.laser);
assert.ok(size("reflector").y > 0.3);
assert.ok(size("seismometer").x < 0.7, "stowed wings");
const release = 111 * 3600 + 6 * 60;
pose(release + 8);
function deployedBanks() {
  let count = 0;
  surface.getObjectByName("seismometer").traverseVisible((part) => {
    if (!part.isMesh || !part.material.map) return;
    const box = new Box3().setFromObject(part, true);
    if (box.min.x > sites.seismic.x + 0.3) count++;
  });
  return count;
}
assert.equal(deployedBanks(), 1);
pose(e.data);
assert.equal(deployedBanks(), 2);
assert.ok(Math.abs(size("seismometer").x - 1.861) < 0.002);
pose(e.windEnd);
assert.ok(size("solarWind").x < 0.15 && size("solarWind").y > 1.4, "bare pole remains");
pose(e.ascent + 4);
assert.ok(size("flag").y < 0.3);

const samples = [
  e.pan + 90,
  e.wind - 4,
  e.flag - 11,
  e.seismic - 7,
  e.laser - 6,
  release + 2,
  release + 23,
  e.windEnd - 9,
  e.ascent + 1,
];
const frames = samples.map(pose);
for (let i = samples.length - 1; i >= 0; i--) assert.deepEqual(pose(samples[i]), frames[i]);
console.log(
  "Apollo 11 science hardware, panorama, foil retrieval and reversible deployment passed",
);
