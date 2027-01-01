import assert from "node:assert/strict";
import { Group, Matrix4, PerspectiveCamera, Quaternion, Vector3 } from "three";
import { GeoVector, RotateVector, Rotation_EQJ_EQD, SiderealTime } from "astronomy-engine";
import { griffinCameras, griffinFrame } from "../src/camera/griffin-broadcast.mjs";
import { driveDurations, griffin1, events as e } from "../src/spacecraft/griffin-events.mjs";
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

// A seek into a turn must reproduce the chassis, individual hub rotations
// and the part of each tyre print already on the ground.
function runningGear(t, name) {
  const state = at(t), surface = state.surface;
  const scene = draw(state);
  const rover = scene.getObjectByName(name), path = scene.getObjectByName(name + " tracks");
  const wheels = rover.children[0].children.filter(o => o.position.x && o.position.z);
  assert.equal(wheels.length, 4);
  const { attributes, drawRange } = path.geometry;
  const rows = drawRange.count / (6 * wheels.length);
  assert.equal(path.visible, rows > 0);
  if (rows) for (const [i, hub] of wheels.entries()) {
    const vertex = (rows * wheels.length + i) * 2;
    const edge = j => new Vector3().fromBufferAttribute(attributes.position, j);
    const mark = edge(vertex).lerp(edge(vertex + 1), .5);
    const wheel = hub.position.clone().applyQuaternion(rover.quaternion).add(rover.position);
    assert(mark.distanceTo(wheel) < (name === "FLIP" ? .034 : .007), name + " print ends at hub");
  }
  return { rows, yaw: rover.rotation.y, spin: wheels.map(o => o.rotation.x),
    steer: wheels.map(o => o.rotation.y), position: rover.position.clone(), velocity: surface.velocity };
}
for (const [key, duration] of Object.entries(driveDurations)) {
  const start = e[key], end = start + duration, t = start + duration * .6;
  const f = at(t), name = f.stage, field = name === "FLIP" ? "flip" : "cube";
  assert.equal(at(start).speed, 0);
  assert.equal(at(end).speed, 0);
  assert(f.speed > 0 && f.speed < .0002, "rover speed in km/s");
  const actual = at(t + .1).surface[field].sub(at(t - .1).surface[field]).multiplyScalar(5);
  const a = runningGear(start, name), b = runningGear(t, name), c = runningGear(end, name);
  assert(a.rows < b.rows && b.rows < c.rows);
  assert(b.position.equals(f.surface[field]));
  assert(Math.abs(actual.length() - f.speed * 1000) < 1e-5);
  assert(Math.abs(Math.atan2(actual.x, actual.z) - b.yaw) < .005);
  assert(b.velocity.angleTo(f.forward.clone().multiplyScalar(actual.x).addScaledVector(f.right, actual.z)) < .005);
  assert.notDeepEqual(at(end).lunarGeo, at(start).lunarGeo);
  if (key === "pull") assert(c.spin[1] - a.spin[1] > c.spin[0] - a.spin[0]);
  else {
    assert(Math.abs(c.yaw - a.yaw) > .2);
    assert(Math.abs((c.spin[0] - a.spin[0]) - (c.spin[2] - a.spin[2])) > .1);
  }
  if (key === "drive") assert(b.steer[0] * b.steer[1] < 0);
  if (name === "CubeRover") assert(b.steer.every(angle => angle === 0));
  assert.deepEqual(runningGear(t, name), b, key + " rewinds cleanly");
}
for (const name of ["FLIP", "CubeRover"]) assert.equal(runningGear(e.touch, name).rows, 0);

// The ground must stay level while the vehicle pitches. Revisit approach
// after touchdown to catch any transforms left behind by later frames.
for (const t of [e.touch, e.divert + 12, e.vertical, e.vertical - 1, e.touch]) {
  const f = at(t);
  const lander = draw(f).getObjectByName("Griffin-1");
  const site = lander.getObjectByName("FLIP tracks").parent;
  assert(site.visible);
  assert(lander.quaternion.clone().multiply(site.quaternion).angleTo(new Quaternion()) < 1e-6);
  const centre = site.position.clone().applyQuaternion(lander.quaternion).add(lander.position);
  assert(Math.abs(centre.y + 1000 * f.altitude + 1.6) < 1e-6);
  assert(t < e.vertical ? centre.x > 0 : centre.x === 0);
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
