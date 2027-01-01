import assert from "node:assert/strict";
import { Box3, Group, Raycaster, Vector3 } from "three";
import { createArtemisVehicle } from "../src/spacecraft/artemis-vehicle.js";
import { createArtemisPad } from "../src/spacecraft/artemis-pad.js";
import { artemisWingView } from "../src/spacecraft/artemis-orion.js";
import { artemis2, events as e } from "../src/spacecraft/artemis2-events.mjs";
import { artemis2Orbit } from "../src/spacecraft/artemis2-orbit.js";
import { artemisHeating } from "../src/spacecraft/artemis-shield.js";
import { artemis2Burns, artemis2Power } from "../src/spacecraft/artemis2-power.mjs";
import { proximity, dockingEye, pivot } from "../src/spacecraft/artemis2-proximity.mjs";

const v = (...xyz) => new Vector3(...xyz);
const close = (x, expected, tol = 1e-5) => assert(Math.abs(x - expected) < tol, x + " vs " + expected);
const root = new Group(), pad = new Group();
const update = createArtemisVehicle(root, undefined, true);
createArtemisPad(pad, undefined, true);
const egress = pad.getObjectByName("Emergency egress");
assert(egress);
close(egress.position.y, .32 + 274 * .3048);
assert(new Box3().setFromObject(egress).max.z > 400);
assert(new Box3().setFromObject(egress).max.x < -3, "crew egress stays clear of SLS");

function seek(t, key) {
  const f = { t, e, artemis2: true, engines: artemis2Power(t), sunLocal: v(-.5, -.8, .2).normalize(),
    speed: t >= e.entry && t < e.contact ? 10 : 0, altitude: t < 0 ? 0 : 53,
    guideFocus: key && { key } };
  update(f);
  root.updateMatrixWorld();
  return f;
}
function visible(filter, group = root) {
  const list = [];
  group.traverseVisible(part => { if (filter(part)) list.push(part); });
  return list;
}
function box(group) {
  const bounds = new Box3();
  for (const part of visible(p => p.material?.isMeshStandardMaterial, group)) {
    const points = part.geometry.attributes.position;
    for (let i = 0; i < points.count; i++) bounds.expandByPoint(v().fromBufferAttribute(points, i).applyMatrix4(part.matrixWorld));
  }
  return bounds;
}
function sightline(eye, target, expected) {
  const ray = new Raycaster(eye, target.clone().sub(eye).normalize(), .04);
  const surfaces = visible(p => p.material?.isMeshStandardMaterial || p.material?.isMeshBasicMaterial);
  const hit = ray.intersectObjects(surfaces, false)[0];
  let part = hit?.object;
  while (part && part.name !== expected) part = part.parent;
  assert(part, "Missing or obscured " + expected);
  return hit.distance;
}
const named = name => visible(part => part.name === name);
const flames = size => visible(part => part.material?.uniforms?.nozzle?.value === size);
seek(e.pad);
const [upper] = named("ICPS"), [service] = named("European Service Module");
const [capsule] = named("Orion crew module");
assert.equal(named("S-band antenna").length, 6);
assert.equal(named("Solar array wing").length, 4);
assert.equal(named("Five-segment booster").length, 2);
assert.equal(named("Service module fairing").length, 3);
assert.equal(named("RCS pod").length, 6);
assert.equal(named("Separation bolt").length, 4);
for (const mesh of visible(p => p.isMesh, named("Waste vent")[0]))
  assert(mesh.geometry.attributes.uv.array.every(u => u >= 0 && u <= 1), "no clamped patch in waste port tiles");
close(box(root).max.y, 322 * .3048, .005);
close(box(upper).max.y, 79.79);
close(box(capsule).max.x * 2, 16.5 * .3048, .002);
for (const { userData: { inspection } } of visible(p => p.userData.inspection)) {
  assert.equal(inspection.article, "Artemis II");
  assert.doesNotMatch(inspection.description, /uncrewed|mannequins|ten CubeSats/);
}

// The crewed mission has its own extension clock, thrust banks, solar
// array timing and two different camera rolls for the upper-stage burns.
seek(e.nozzle);
close(box(upper).min.y, 66.61);
seek(e.nozzle + 16);
close(box(upper).min.y, 63.78);
for (const t of [e.raise + 1, e.apogee + 1, e.disposal + 1]) {
  seek(t);
  assert.equal(flames(1.07).length, 1);
  close(flames(1.07)[0].getWorldPosition(v()).y, upper.position.y + 63.78);
}
for (const { key, bank, start, end } of artemis2Burns) {
  seek((start + end) / 2);
  assert.equal(flames(.58).length, bank === "oms" ? 1 : 0);
  assert.equal(flames(.132).length, bank === "aux" ? 8 : 0);
  assert.equal(flames(.062).length, bank === "orionRcs" ? 4 : 0);
  for (const plume of flames(.062)) {
    const direction = v(0, -1, 0).transformDirection(plume.matrixWorld);
    assert.equal(direction.y > 0, ["approach", "side", "depart"].includes(key), key);
  }
  assert.equal(flames(.056).length, bank === "cmRcs" ? 4 : 0);
}
for (const t of [e.deployed, e.raise, e.apogee, e.detach, e.detach + 25]) {
  const f = seek(t);
  const { eye } = artemisWingView(f, 2);
  const pupil = v(2.16 - .164, -.114, 0).applyMatrix4(named("Wing panel 3")[2].matrixWorld);
  close(pupil.distanceTo(eye), 0);
  sightline(eye, v(0, t <= e.detach ? 71 : 50, 0), "ICPS");
  sightline(artemisWingView(f).eye, v(0, 85.2, 0), "Orion crew module");
}

// Check the actual guide sightlines and the return to the sealed skin.
for (const key of ["link", "returnLink", "waste", "vent"]) {
  seek(e[key], key);
  if (key === "link" || key === "returnLink") {
    sightline(v(4.4, 84, 4.4), v(1.718, 83.02, 1.718), "S-band antenna");
  } else {
    const target = v(1.45, 84.62, 1.69), eye = v(3.55, 86.2, 4.1);
    sightline(eye, target, key === "waste" ? "Universal Waste Management System" : "Waste vent");
    seek(e[key]);
    sightline(eye, target, "Waste vent");
  }
}

seek(e.pad);
for (const [key, parts] of [
  ["boosters", named("Five-segment booster")], ["fairing", named("Service module fairing")],
  ["escape", named("Launch abort system")], ["split", named("SLS core stage")],
  ["detach", [upper]], ["sm", [service]], ["cover", [root.getObjectByName("Forward bay cover")]],
]) {
  const transforms = dt => {
    seek(e[key] + dt);
    return parts.flatMap(part => part.matrixWorld.toArray());
  };
  const start = transforms(-.001);
  assert.deepEqual(transforms(0), start);
  const first = transforms(.001);
  assert(first.every((x, i) => Math.abs(x - start[i]) < .0001), key);
  const after = transforms(1);
  assert.notDeepEqual(after, start, key);
  seek(e.end);
  assert.deepEqual(transforms(1), after);
}
seek(e.detach + 2);
assert(box(upper).max.y < box(service).min.y);
seek(e.sm + 1);
assert(box(service).max.y < box(capsule).min.y);

// Recover the stage pivot from the baked mesh transform. A backflip of
// the camera alone must never make the detached ICPS turn with Orion.
const x = v(1, 0, 0);
for (let dt = 0; dt <= 232; dt += 1) {
  const t = e.detach + dt;
  seek(t);
  const { centre, flip } = proximity(t, e);
  close(centre.distanceTo(upper.localToWorld(v(0, pivot, 0))), 0);
  close(upper.rotation.x + flip, 0);
  const translated = centre.sub(v(0, 82, 0)).applyAxisAngle(x, flip);
  close(translated.z, 0);
  if (dt >= 100) close(-translated.y, 91.44 + dockingEye - 82 + 79.79 - pivot);
}
const eye = v(0, dockingEye, 0);
for (const [key, name] of [["manual", "Axial target"], ["approach", "Axial target"], ["side", "Side target"]]) {
  seek(e[key]);
  const { target } = proximity(e[key], e);
  close(target.distanceTo(named(name)[0].getWorldPosition(v())), 0);
  const range = sightline(eye, target, name);
  close(range, (key === "manual" ? 300 : 30) * .3048 + (key === "side" ? 0 : 1.59), .13);
  assert(box(upper).min.y > 86.96 + 8.8);
}

// All four spacecraft start within the adapter. No satellite crosses
// the 1.84 m collar until its door has opened and its rails are clear.
for (const [i, name] of ["ATENEA", "Space Weather CubeSat-1", "TACHELES", "K-RadCube"].entries()) {
  seek(e.cubes);
  const [satellite] = named(name);
  const start = satellite.position.clone();
  for (let j = 0; j <= 60; j++) {
    seek(e.cubes + i * 2.3 + j * .05);
    if (j === 0) close(satellite.position.distanceTo(start), 0);
    const hull = box(satellite);
    const radius = Math.hypot(Math.max(Math.abs(hull.min.x), Math.abs(hull.max.x)),
      Math.max(Math.abs(hull.min.z), Math.abs(hull.max.z)));
    if (hull.min.y <= upper.position.y + 79.79) assert(radius < 1.84);
    if (j === 60) assert(hull.min.y > upper.position.y + 79.79);
  }
}
// Preserve a single continuous luminous interval through the shorter
// crewed descent. This tests the reconstructed curve, not a heat flux.
let peak = 0, epoch, intervals = 0, hot = false;
for (let dt = 0; dt < e.cover - e.entry; dt++) {
  const date = new Date(artemis2.start + Math.round((e.entry + dt) * 1000));
  const strength = artemisHeating(artemis2Orbit(date).pos.flight);
  if (strength > peak) { peak = strength; epoch = dt; }
  if (strength > .001 && !hot) intervals++;
  hot = strength > .001;
}
assert.equal(intervals, 1);
close(epoch, 85, 3);
close(peak, 1, .01);
seek(e.contact);
assert(named("Separation bolt").every(p => p.children.every(q => q.scale.x === 1)));
assert.equal(named("European Service Module").length, 0);
assert.equal(named("S-band antenna").length, 4);
for (const [key, dt, expected] of [["cover", 1, 3], ["drogue", 18, 2], ["mains", 27, 3], ["end", 0, 0]]) {
  seek(e[key] + dt);
  assert.equal(visible(p => p.isLineSegments).length, expected);
}
assert.equal(named("Uprighting system")[0].children.length, 5);
console.log("Artemis II hardware, docking targets, releases, sightlines, propulsion and recovery OK");
