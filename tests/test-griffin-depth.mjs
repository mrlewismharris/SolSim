import assert from "node:assert/strict";
import { Group, Matrix4, PerspectiveCamera, Quaternion, Vector3 } from "three";
import { GeoVector, RotateVector, Rotation_EQJ_EQD, SiderealTime } from "astronomy-engine";
import { griffinCameras, griffinFrame } from "../src/camera/griffin-broadcast.mjs";
import { griffin1, events as e } from "../src/spacecraft/griffin-events.mjs";
import { finishes } from "../src/spacecraft/griffin-hardware.js";
import { griffinAdapter, landerBody } from "../src/spacecraft/griffin-lander.js";
import { drawGriffin } from "../src/spacecraft/griffin-models.js";
import { griffinOrbit } from "../src/spacecraft/griffin-orbit.js";
import { rover } from "../src/spacecraft/griffin-rovers.js";
import { checkFaces, probeMissionShot } from "./mission-depth-probes.mjs";

const paint = {
  fillRect() {}, fillText() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {},
  createRadialGradient: () => ({ addColorStop() {} }),
};
globalThis.document = { createElement: () => ({ getContext: () => paint }) };
globalThis.matchMedia = () => ({ matches: false });
const renderer = {
  shadowMap: { enabled: true }, capabilities: { maxTextureSize: 2048 }, compile() {}, render() {},
};
const camera = new PerspectiveCamera();
const sun = new Vector3(0, 1, 0);
const materials = finishes();
for (const build of [landerBody, griffinAdapter, rover, (g, m) => rover(g, m, true)]) {
  const group = new Group();
  build(group, materials);
  // Adjacent housings share internal end caps.
  checkFaces(group, { opposing: false });
}

function at(t) {
  const d = new Date(griffin1.start + t * 1000);
  const v = RotateVector(Rotation_EQJ_EQD(d), GeoVector("Moon", d, true));
  const moon = new Vector3(v.x, v.z, -v.y).multiplyScalar(149597871)
    .applyAxisAngle(new Vector3(0, 1, 0), (-SiderealTime(d) * Math.PI) / 12);
  return griffinOrbit(d, moon).pos.flight;
}
function draw(state) {
  const { forward, up, right } = state;
  const orientation = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(forward, up, right));
  return drawGriffin(renderer, camera, state, orientation, sun);
}

// Scan the assembled lander again after touchdown. This includes
// the moving restraints, the tracks and both rovers in their actual pose.
for (const t of [e.touch, e.flip + 3, e.cube + 2, e.end]) {
  const lander = draw(at(t)).getObjectByName("Griffin-1");
  assert(lander.visible);
  checkFaces(lander, { opposing: false });
}

let shots = 0, samples = 0;
for (const [id, { start, end }] of Object.entries(griffinCameras)) {
  const times = [start, (start + end) / 2, end - .1];
  if (id === "payload") times.push(e.fairing, e.fairing + 1, e.detach + 1);
  if (id === "boosters") times.push(e.sideSep, e.sideSep + 3);
  for (const t of times) {
    const state = at(t);
    state.cameraId = id;
    const shot = griffinFrame(id, state, 1.6);
    camera.position.copy(shot.position);
    camera.updateMatrixWorld();
    const scene = draw(state);
    // Include all three Heavy cores with the pad, then both rovers
    // stowed inside the fairing and after separation.
    if ((id === "boosters" && t === start) || (id === "payload" && [start, e.detach + 1].includes(t)))
      checkFaces(scene, { opposing: false });
    const label = `Griffin ${id} at ${t}`;
    samples += probeMissionShot(scene, shot, id, label, (shot.eye.length() - 6371) * 1000);
    shots++;
  }
}
assert(samples > shots);
console.log(`Griffin, adapter, FLIP and CubeRover surfaces, ${shots} shots and ${samples} foreground samples passed`);
