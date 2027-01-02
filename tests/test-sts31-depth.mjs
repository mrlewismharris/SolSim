import assert from "node:assert/strict";
import { Raycaster, Vector3 } from "three";
import { readFileSync } from "node:fs";
import { checkFaces, probeMissionShot } from "./mission-depth-probes.mjs";
import { missionNear } from "../src/camera/mission-depth.js";
import { sts31Available, sts31Camera, sts31Frame, sts31Windows } from "../src/camera/sts31-broadcast.mjs";
import { events as e, sts31 } from "../src/spacecraft/sts31-events.mjs";
import { sts31Issues, sts31Chapters } from "../src/spacecraft/sts31-guide.mjs";
import { sts31Orbit } from "../src/spacecraft/sts31-orbit.js";
import { sts31Power } from "../src/spacecraft/sts31-power.mjs";
import { sts31Pose, boosterSpacing, padRotation, onStack } from "../src/spacecraft/sts31-pose.mjs";
import { createDiscovery } from "../src/spacecraft/sts31-models.js";
import { desertGeometry } from "../src/spacecraft/sts31-edwards.js";
import { ssme } from "../src/spacecraft/sts31-orbiter.js";

const rig = createDiscovery();
const { stack, pad, world, launcher, field, vehicle } = rig;
const v = (...p) => new Vector3(...p);
const flight = t => {
  const f = sts31Orbit(sts31.start + Math.round(t * 1000)).pos.flight;
  f.engines = sts31Power(f.t);
  f.pose = sts31Pose(f);
  return f;
};
const set = t => {
  const f = flight(t);
  rig.update(f);
  world.updateMatrixWorld();
  return f;
};
for (const [i, step] of sts31Chapters.entries()) {
  assert(step.start < step.end && step.start >= (sts31Chapters[i-1]?.end ?? e.pad), step.key);
  if (step.media) assert(readFileSync("public/sts31/" + step.media).length > 1000);
}
for (const key of Object.keys(sts31Issues))
  assert(sts31Chapters.some(c => c.key === key && c.start <= e[key] && c.end > e[key]));

// Cover both extremes of every window and event, including interstitial
// shots where the edited NASA tape skips the original action.
let lenses = 0;
function lens(id, f, aspect) {
  const shot = sts31Frame(id, f, aspect);
  const { range, eye, position, target, up, tangent } = shot;
  const near = missionNear(position.length(), shot, id, (eye.length() - 6371) * 1000);
  assert(near > 0 && near < range && range < position.length() + 16000, id + " " + f.t);
  assert(position.clone().sub(target).normalize().cross(up).length() > .02);
  assert(tangent > 0 && Number.isFinite(tangent));
  assert(eye.distanceTo(f.pose.centre) < range * .001 + 2);
  lenses++;
  return shot;
}
for (const [id, [,start,end]] of Object.entries(sts31Windows)) {
  assert(!sts31Available({ t: start - .001 }, id) && !sts31Available({ t: end }, id));
  const stop = Math.min(e.end,end-.001);
  const steps = new Set([start, stop, ...Object.values(e).filter(t => t >= start && t <= stop)]);
  for (let i = 1; i < 40; i++) steps.add(start + (stop - start) * i / 40);
  for (const time of steps) {
    const f = flight(time);
    assert.equal(sts31Camera(id, f), id);
    for (const aspect of [.46, 1.6, 2.17]) lens(id, f, aspect);
  }
}
for (const t of [...Object.values(e), ...sts31Chapters.flatMap(c => [c.start, c.end])])
  for (const dt of [-.001, 0, .001]) {
    const f = flight(t + dt);
    assert.equal(!!sts31Camera("auto", f), f.t >= e.pad && f.t <= e.end, String(t));
  }

// The deck and brackets must clear each entire nozzle circle.
set(0);
assert(launcher.position.distanceTo(pad.position) < 1e-5);
assert(launcher.quaternion.angleTo(padRotation) < 1e-6);
assert(pad.worldToLocal(vehicle.position.clone()).distanceTo(onStack) < 1e-5);
const ray = (xyz, direction) => new Raycaster(pad.localToWorld(xyz), direction.applyQuaternion(padRotation));
const exits = ssme.map(p => [pad.worldToLocal(vehicle.localToWorld(p.clone())), 1.19]);
for (const { unit } of stack.boosters) {
  assert.equal(Math.abs(unit.position.z), boosterSpacing);
  exits.push([unit.position, 1.51]);
}
for (const [origin, radius] of exits) {
  for (let i = -1; i < 16; i++) {
    const angle = Math.PI * i / 8;
    const at = origin.clone();
    if (i >= 0) at.addScaledVector(v(Math.cos(angle), 0, Math.sin(angle)), radius);
    const [hit] = ray(at, v(0,-1,0)).intersectObject(pad).filter(hit => hit.object.material.depthWrite);
    assert(hit && hit.distance > 13 && hit.distance < 32, "exhaust path " + [origin.toArray(), i, hit?.distance]);
  }
}
for (const side of [-1, 1]) for (const a of [-1,1]) for (const b of [-1,1]) {
  const x = a * 2.18 / Math.SQRT2, z = side * boosterSpacing + b * 2.18 / Math.SQRT2;
  const [contact] = ray(v(x, 1.63, z), v(0,-1,0)).intersectObject(pad).filter(hit => hit.object.material.depthWrite);
  assert(Math.abs(contact.distance - .106) < .00001);
}
// The Shuttle launcher is 9 m further south than the SLS base. At
// all six pedestals, cast up to the deck soffit and down to the top cap.
for (const s of [-1, 1]) for (const x of [-21,-1,19]) {
  const top = .32 - 25 * .3048, z = s * 16.6;
  for (const sign of [-1,1]) {
    const [hit] = ray(v(x,top - sign * .1,z), v(0,sign,0)).intersectObject(pad);
    assert(hit && Math.abs(hit.distance - .1) < .00001);
  }
}
// Allow the opposing contact caps inside structural members.
for (const t of [e.pad, e.vent + 6, .28]) {
  set(t);
  checkFaces(pad, { opposing: false });
}
for (const t of [0, e.split + .4, e.tank + .4]) {
  set(t);
  checkFaces(launcher, { opposing: false });
}
set(e.touch);
checkFaces(field);
const bytes = readFileSync("public/sr71/relief.bin");
const desert = desertGeometry(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
const points = desert.attributes.position;
for (let i = 0; i < points.count; i++) {
  const {x,y,z} = v().fromBufferAttribute(points, i);
  if (x > -800 && x < 4660 && Math.abs(z) < 500) assert(y < -.4 && y > -.5);
}

for (const [t, units] of [[e.split, stack.boosters.map(b => b.unit)], [e.tank, [stack.et]]]) {
  const state = time => {
    set(time);
    return units.map(x => x.matrix.clone());
  };
  assert.deepEqual(state(t - .001), state(t));
  const initial = state(t);
  const drift = dt => Math.min(...state(t + dt).map((m,i) =>
    v(0,30,0).applyMatrix4(m).distanceTo(v(0,30,0).applyMatrix4(initial[i]))));
  assert(drift(.001) < .00002 && drift(1) > .1 && drift(5) > 4);
  const separated = state(t + 1);
  assert.deepEqual(state(t), initial);
  assert.deepEqual(state(t + 1), separated);
}
// Rays through a case stripe and a foam flange must each find just
// one skin. Work in the rotating part frame on both sides of release.
function trimRadius(part, y, radius) {
  const angle = Math.PI * 5 / 32;
  const direction = v(-Math.cos(angle), 0, Math.sin(angle));
  const eye = part.localToWorld(direction.clone().multiplyScalar(radius + .25).setY(y));
  const probe = new Raycaster(eye, direction.negate().transformDirection(part.matrixWorld), 0, .32);
  const hits = probe.intersectObject(part).filter(hit => hit.object.material.depthWrite);
  assert(hits.length && hits.every(hit => Math.abs(hit.distance - .25) < .00001));
  assert.equal(new Set(hits.map(hit => hit.object.material)).size, 1);
}
for (const dt of [-.001, 0, .2, 3, 12]) {
  set(e.split + dt);
  for (const { unit } of stack.boosters) {
    trimRadius(unit, 20.12, 1.855);
    trimRadius(unit, 20.205, 1.83);
  }
  set(e.tank + dt);
  trimRadius(stack.et, 24.3, 4.215);
  trimRadius(stack.et, 24.38, 4.2);
}

// Count the visible shader draws separately from solid geometry.
for (const [t, count] of [[-1,3],[1,5],[e.split + .25,19],[e.meco,0],[e.trim+2,4],[e.retro+1,2]]) {
  set(t);
  let lit = 0;
  world.traverseVisible(x => { if (x.material?.uniforms?.nozzle) lit++; });
  assert.equal(lit, count, "lit exhausts at " + t);
}

let hits = 0;
for (const [id, steps] of Object.entries({
  pad: [e.pad, 0, 5.99], press: [e.hold, 8.65], hood: [e.vent, e.vent + 7],
  hold: [e.hold], deck: [e.ignite, -.001, .44], down: [-1, 4, 23, e.split, e.tank - .001],
  track: [8.66, 55, 121], split: [e.split - .001, e.split + .5, e.split + 9],
  chase: [14, e.split + 2, 40000, e.entry, e.stop], tank: [e.tank, e.tank + 2, e.tank + 30],
  aft: [e.oms, e.retro], entry: [e.peak], approach: [e.approach, e.gear],
  final: [e.gear, e.nose, e.stop], runway: [e.touch, e.nose],
})) {
  for (const t of steps) {
    const f = set(t);
    for (const zoom of [.38, 8]) {
      const aspect = zoom < 1 ? 1.6 : .46;
      const shot = lens(id, f, aspect);
      shot.tangent /= zoom;
      shot.far = shot.position.length() + (f.pose.field ? 47000 : 16000);
      hits += probeMissionShot(world, shot, id, id + " " + t, (shot.eye.length() - 6371) * 1000, aspect);
    }
  }
}
assert(hits > 250);
console.log("STS-31 pad, stack, Edwards, release and replay passed", lenses, "camera samples,", hits, "visible rays");
