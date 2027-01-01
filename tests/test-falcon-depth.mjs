import assert from "node:assert/strict";
import { Box3, LinearMipmapLinearFilter, PerspectiveCamera, Quaternion, Raycaster, Vector3 } from "three";
import { createFalcon, falconSeparation, platform, rocket } from "../src/spacecraft/falcon.js";
import { falconPad } from "../src/spacecraft/lc39a.js";
import { flight, starlink62, times } from "../src/spacecraft/missions.js";
import { falconAvailable, falconCameras, falconFrame } from "../src/camera/falcon-broadcast.mjs";
import { missionNear } from "../src/camera/mission-depth.js";
import { checkFaces, probeMissionShot } from "./mission-depth-probes.mjs";

// Probe the actual triangles near a finish, excluding the base of each slab.
function surface(root, x, z, y, tolerance = .04) {
  root.updateMatrixWorld();
  const ray = new Raycaster(new Vector3(x, y + tolerance, z), new Vector3(0, -1, 0),
    0, 2 * tolerance);
  const hits = ray.intersectObject(root);
  assert.equal(hits.length, 1, `one surface at ${x}, ${y}, ${z}`);
  return hits[0].object.material;
}

const pad = falconPad().pad;
// Mated joints can have opposing internal end caps. Outward-facing
// triangles must never share an area, even on the baked Heavy structures.
checkFaces(pad, { opposing: false });
for (const [x,z] of [[159.12,-94.08],[-161.07,109.08],[.36,300.52],[-75.07,104.14],[-75.07,102.45]])
  surface(pad, x, z, .063);

const apron = platform(false);
for (const material of [
  surface(apron, 20, 20, .11), // crossing concrete joints
  surface(apron, 7, 23, .255), // track stripe
  surface(platform(true).userData.deck, 15.8, .123, 0), // landing ring
]) {
  assert.ok(material.map?.generateMipmaps);
  assert.equal(material.map.minFilter, LinearMipmapLinearFilter);
}

const stack = rocket({ count: 0 });
falconSeparation(stack);
checkFaces(stack.root);
surface(stack.booster, 1.788, .095, 0);

// The steel welds replace the case wall, including at the open interstage.
for (const [stage, levels] of [
  [stack.booster, [-40, -38, -33, -26, -16, -8, -6.5, -.3]],
  [stack.upper, [.22, 4, 9, 13.35]],
]) {
  for (const y of levels) {
    const slice = new Raycaster(new Vector3(.087, y, 1.9), new Vector3(0, 0, -1), 0, .105);
    assert.equal(slice.intersectObject(stage).length, 1, "single wall at " + y);
  }
}

const draw = createFalcon(starlink62);
const renderer = { shadowMap: { enabled: false }, render() {} };
const camera = new PerspectiveCamera(), sun = new Vector3(0, 1, 0);
const before = flight(starlink62, -10);
const ground = draw(renderer, camera, before, new Quaternion(), sun);
ground.updateMatrixWorld();
const obstacles = [];
ground.traverseVisible(part => {
  if (part.isMesh && part.material.depthWrite) obstacles.push(part);
});
const shot = falconFrame("pad", before, 1.6, new Vector3(), new Quaternion());
for (const height of [-38, 0, 25]) {
  const aim = shot.target.clone().setY(height).sub(shot.position);
  const ray = new Raycaster(shot.position, aim.clone().normalize(),
    missionNear(shot.position.length(), shot, "pad"), aim.length() * .8);
  assert.equal(ray.intersectObjects(obstacles, false).length, 0, "clear pad view past the hangar");
}
const { fairing, arrays, end } = times(starlink62);
for (const dt of [-1, 0, 1, -1]) {
  const state = flight(starlink62, fairing + dt);
  const scene = draw(renderer, camera, state, new Quaternion(), sun);
  let edges = 0;
  scene.traverseVisible(part => {
    if (part.geometry?.type === "ShapeGeometry") edges++;
  });
  assert.equal(edges, dt > 0 ? 4 : 0, "cut faces only appear when the fairing opens");
}

const orientation = new Quaternion(), point = new Vector3();
function payloadWidth(t) {
  const state = flight(starlink62, t), subject = {};
  state.payload = starlink62.payloads[0];
  draw(renderer, camera, state, orientation, sun, null, subject);
  const payload = subject.model.children[0].clone();
  checkFaces(payload, { opposing: false });
  return new Box3().setFromObject(payload, true).getSize(new Vector3()).x;
}
const folded = payloadWidth(arrays);
assert(Math.abs(payloadWidth(arrays + .01) - folded) < .00001, "continuous opening of the package");
assert(payloadWidth(end) > 10 * folded);
assert.equal(payloadWidth(arrays), folded, "folded geometry restored on rewind");

const coverage = new Set();
let shots = 0, samples = 0;
for (const t of [-10, 1, 10, 137, 147, 149, 151, 156, 185, 186, 190, 250, 390, 500, 505, 3907, 3912, 3922, 3980]) {
  // Separate views of both stages, including automatic booster switches
  // and the last payload in the train after the first has been inspected.
  for (const recovery of [false, "broadcast"]) {
    const state = flight(starlink62, t, recovery);
    if (recovery && !state.booster) continue;
    state.payload = starlink62.payloads.at(t === 3980 ? -1 : 0);
    const scene = draw(renderer, camera, state, orientation, sun);
    if ([-10, 190, 505, 3922].includes(t)) checkFaces(scene, { opposing: false });
    for (const id of Object.keys(falconCameras)) {
      if (!falconAvailable(state, id)) continue;
      const frame = falconFrame(id, state, 1.6, point, orientation);
      const n = probeMissionShot(scene, frame, id, `Falcon ${id} at ${t}`);
      if (n) coverage.add(id);
      samples += n;
      shots++;
    }
  }
}
assert.deepEqual(coverage, new Set(Object.keys(falconCameras)));
console.log(`Falcon, LC-39A, SLC-40 and Starlink 6-2 surfaces, ${shots} shots and ${samples} foreground samples passed`);
