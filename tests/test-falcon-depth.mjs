import assert from "node:assert/strict";
import { LinearMipmapLinearFilter, PerspectiveCamera, Quaternion, Raycaster, Vector3 } from "three";
import { createFalcon, falconSeparation, platform, rocket } from "../src/spacecraft/falcon.js";
import { falconPad } from "../src/spacecraft/lc39a.js";
import { flight, starlink62, times } from "../src/spacecraft/missions.js";
import { falconFrame } from "../src/camera/falcon-broadcast.mjs";
import { missionNear } from "../src/camera/mission-depth.js";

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
surface(stack.booster, 1.788, .095, 0);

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
const { fairing } = times(starlink62);
for (const dt of [-1, 0, 1, -1]) {
  const state = flight(starlink62, fairing + dt);
  const scene = draw(renderer, camera, state, new Quaternion(), sun);
  let edges = 0;
  scene.traverseVisible(part => {
    if (part.geometry?.type === "ShapeGeometry") edges++;
  });
  assert.equal(edges, dt > 0 ? 4 : 0, "cut faces only appear when the fairing opens");
}
console.log("Falcon roads, paint, interstage lip and fairing rewind passed");
