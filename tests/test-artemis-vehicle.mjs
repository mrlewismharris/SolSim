import assert from "node:assert/strict";
import { Box3, FrontSide, Group, Quaternion, Raycaster, Vector3 } from "three";
import { artemisFrame } from "../src/camera/artemis-broadcast.mjs";
import { missionNear } from "../src/camera/mission-depth.js";
import { createArtemisVehicle, artemisWing } from "../src/spacecraft/artemis-vehicle.js";
import { events as e, artemis1 } from "../src/spacecraft/artemis-events.mjs";
import { artemisOrbit } from "../src/spacecraft/artemis-orbit.js";
import { artemisPose } from "../src/spacecraft/artemis-pose.mjs";
import { artemisWingView } from "../src/spacecraft/artemis-orion.js";
import { artemisHeating } from "../src/spacecraft/artemis-shield.js";
import { artemisBurns, artemisPower } from "../src/spacecraft/artemis-power.mjs";

const root = new Group();
const animate = createArtemisVehicle(root);
const close = (actual, expected, tolerance = .00001) =>
  assert(Math.abs(actual - expected) < tolerance, actual + " vs " + expected);

const orbit = t => artemisOrbit(new Date(artemis1.start + Math.round(t * 1000))).pos.flight;

function seek(t) {
  const flight = { e, t, altitude: t < 0 ? 0 : 10, engines: artemisPower(t),
    sunLocal: new Vector3(.6, .7, .8).normalize() };
  if (t > e.entry && t < e.cover) {
    const { speed, altitude } = orbit(t);
    Object.assign(flight, { speed, altitude });
  }
  animate(flight);
  root.updateMatrixWorld();
  return flight;
}

function objects(filter) {
  const list = [];
  root.traverseVisible(node => {
    if (filter(node)) list.push(node);
  });
  return list;
}
const named = name => objects(node => node.name === name);
const flames = radius => objects(node => node.material?.uniforms?.nozzle?.value === radius);
const chutes = () => objects(node => node.isLineSegments);

// Test the visible solids in their final transforms, excluding the plume
// bounding volumes. Box3 alone cannot measure the folded array clearance.
function measure(object, include = () => true, recursive = true) {
  const point = new Vector3();
  const box = new Box3();
  let near = Infinity, far = 0;
  object.traverseVisible(mesh => {
    if (!mesh.material?.isMeshStandardMaterial || (!recursive && mesh.parent !== object)) return;
    const data = mesh.geometry.attributes.position;
    for (let i = 0; i < data.count; i++) {
      point.fromBufferAttribute(data, i).applyMatrix4(mesh.matrixWorld);
      if (!include(point)) continue;
      box.expandByPoint(point);
      const r = Math.hypot(point.x, point.z);
      near = Math.min(near, r);
      far = Math.max(far, r);
    }
  });
  return { ...box, near, far };
}

seek(e.pad);
const boosters = named("Five-segment booster");
const [core] = named("SLS core stage"), [upper] = named("ICPS");
const [tower] = named("Launch abort system"), [service] = named("European Service Module");
const [shield] = named("Avcoat heat shield");
const fairings = named("Service module fairing"), wings = named("Solar array wing");
assert.equal(boosters.length, 2);
assert.equal(fairings.length, 3);
assert.equal(wings.length, 4);
assert.equal(named("RCS pod").length, 6);
const [lid] = named("Forward bay cover");
const bolts = named("Separation bolt");
const sleeves = named("RL10 extension");
assert.equal(sleeves.length, 3);
for (const panel of fairings)
  close(measure(panel).max.y, measure(tower).min.y);
const foot = .3048;
close(measure(root).max.y, 322 * foot, .005);
for (const [i, side] of boosters.entries()) {
  const box = measure(side);
  close(box.max.y, 177 * foot, .005);
  close(box.min.y, 0);
  close(side.position.z, i ? 6.4 : -6.4);
  close(measure(side, p => p.y > 1.4 && Math.abs(p.x) > 1.4).min.y, 1.524);
}
close(measure(core).min.y, 0);
close(measure(tower).max.y - measure(tower).min.y, 50 * foot);
close(measure(core).max.y, 64.6 + 27.5 * foot, .003);
close(measure(shield).far * 2, 16.5 * foot, .002);
assert.equal(named("Separation bolt").length, 4);
const clearance = measure(fairings[0]).near - measure(wings[0]).far;
assert(clearance > .03, "folded wings fit inside fairing ribs");
for (const wing of wings) {
  assert(measure(wing).max.y < 82.51, "wing below crew adapter");
  assert(measure(wing).min.y > measure(upper).max.y, "wing above ICPS");
}

// A mating interface must touch at release. In particular, measuring
// the extremities of the whole stage misses the nested engine bells.
close(measure(core).max.z, 4.3);
for (const [i, booster] of boosters.entries()) {
  for (const h of [5.4, 6.45, 45.1]) {
    const box = measure(booster, p => Math.abs(p.y - h) <= .7);
    close(i ? box.min.z : -box.max.z, 4.3);
    const stub = measure(core, p => Math.abs(p.y - h) <= .7);
    close(i ? stub.max.z : -stub.min.z, 4.3);
  }
}
const radial = p => Math.hypot(p.x, p.z);
close(measure(core).max.y, measure(upper, p => radial(p) > 2.32).min.y);
close(measure(upper).max.y, measure(service, p => radial(p) > 1.816).min.y);
for (const panel of fairings) close(measure(panel).min.y, 79);
for (const bolt of bolts) {
  const seat = new Vector3(0, -.017, .047).applyMatrix4(bolt.matrixWorld);
  const contact = measure(service, p => p.distanceTo(seat) < .00001);
  assert(Number.isFinite(contact.min.x), "bolt head seated on ESM pin");
}
close(measure(lid).min.y, 86.45);

// Each wing panel lives inside a chain of moving groups. Compare
// homologous surfaces between the three folded leaves, excluding
// the knuckles and the housing on the outside of the last leaf.
const leaves = [1, 2, 3].map(i => named("Wing panel " + i)[0]);
const folded = leaves.map(part => measure(part, p => p.y > 80.3 && p.y < 82.08, false));
for (const [a, b] of [[0, 1], [1, 2]]) {
  const gap = folded[b].min.x - folded[a].max.x;
  assert(gap > .006, "folded wing ribs and photovoltaic faces must clear");
}

// The two skins must never compete with a hidden metal plate. Probe
// each rear bay and its corresponding cell face after baking the mesh.
for (const t of [e.fairing + 1, (e.arrays + e.deployed) / 2, e.deployed]) {
  seek(t);
  for (const leaf of objects(o => o.name.startsWith("Wing panel "))) {
    for (const side of [-1, 1]) {
      const normal = new Vector3(0, -side, 0).transformDirection(leaf.matrixWorld);
      for (const x of [-1, -.731, -.244, .244, .731, 1]) {
        for (const z of [-.85, .212, .85]) {
          const start = new Vector3(1.08 + x, .07 * side, z).applyMatrix4(leaf.matrixWorld);
          const hits = new Raycaster(start, normal, 0, .12).intersectObjects(leaf.children, false);
          assert.equal(hits.length, 1, "one opaque surface per solar panel bay at " + t);
          assert.equal(hits[0].object.material.side, FrontSide);
          close(hits[0].distance, .07 - .039 / 2);
        }
      }
    }
  }
}

// Reproduce the Guided pullback. Use the production lens and pose to
// measure both 24-bit depth resolution and clearance to moving hardware.
for (let step = 0; step <= 100; step++) {
  const t = e.fairing + step / 10;
  const f = orbit(t);
  artemisPose(f, new Quaternion(), new Vector3(0, 0, 1));
  seek(t);
  const subject = artemisFrame("panels", f, 1.6);
  const near = missionNear(subject.position.length(), subject, "panels");
  const inverse = f.mount.rotation.clone().invert();
  const eye = subject.position.clone().sub(f.mount.origin).applyQuaternion(inverse);
  const look = subject.target.clone().sub(subject.position).applyQuaternion(inverse).normalize();
  const up = look.clone().cross(new Vector3(0, 1, 0)).cross(look).normalize();
  const wing = new Vector3(2.27, 81.24, 0).sub(eye).dot(look);
  assert(wing ** 2 / (near * (2 ** 24 - 1)) < .00005, "resolve folded wing skins");
  for (const assembly of [...fairings, tower]) {
    measure(assembly, p => {
      const delta = p.sub(eye);
      const depth = delta.dot(look);
      if (Math.abs(delta.dot(up)) <= depth * subject.tangent)
        assert(depth > near + 1, "panels lens clear during release at " + t);
      return false;
    });
  }
}

seek(e.ignite + 2);
assert.equal(flames(1.206).length, 4);
assert.equal(flames(1.52).length, 0);
seek(e.lift + .4);
assert.equal(flames(1.52).length, 2);
for (const [t, parts] of [[e.boosters, boosters], [e.fairing, fairings],
  [e.escape, [tower]], [e.split, [core]], [e.detach, [upper]], [e.sm, [service]], [e.cover, [lid]]]) {
  function transforms(time) {
    seek(time);
    return parts.flatMap(part => part.matrixWorld.toArray());
  }
  const before = transforms(t - .01);
  assert.deepEqual(transforms(t), before);
  const first = transforms(t + .001);
  assert(first.every((x, i) => Math.abs(x - before[i]) < .0001), "no velocity jump at " + t);
  // Finite differences of both the rotation and the translation must
  // converge to zero relative rate. This preserves passive motion of
  // the whole stack, including angular velocity, at the joint.
  const half = transforms(t + .0005);
  const delta = matrix => Math.max(...matrix.map((x, i) => Math.abs(x - before[i])));
  assert(delta(half) <= .251 * delta(first));
  const after = transforms(t + 1);
  assert.notDeepEqual(after, before);
  seek(e.end);
  assert.deepEqual(transforms(t + 1), after);
}

// Check all exposed vertices against conservative separating planes.
for (let i = 1; i <= 16; i++) {
  seek(e.boosters + i / 80);
  for (const [j, booster] of boosters.entries()) {
    const skirt = measure(booster, p => p.y > 3.59);
    assert((j ? skirt.min.z : -skirt.max.z) > 4.3);
    const exit = measure(booster, p => p.y <= 3.59);
    assert((j ? exit.min.z : -exit.max.z) > 3.9);
  }
  seek(e.fairing + i / 80);
  for (const panel of fairings) {
    const box = measure(panel);
    assert(box.near > 2.49);
    // Before the skirt tips it can slide along the joint but must
    // have left the adapter's radial extent by the time it tips.
    if (box.min.y < 78.99999) assert(box.near > 2.75);
  }
  seek(e.escape + i / 32);
  const skirt = measure(tower);
  assert(skirt.min.y > 82.91);
  assert(measure(tower, p => p.y < 84.34).near > 2.53);
}
for (const age of [.01, .1, .25, .5, 1, 1.5, 2.5, 3]) {
  seek(e.split + age);
  const lip = measure(core).max.y;
  assert(lip < measure(upper, p => radial(p) > 2.32).min.y);
  assert(measure(upper, p => p.y < lip).far < 2.32);
  seek(e.detach + age);
  const collar = measure(upper).max.y;
  assert(collar < measure(service, p => radial(p) > 1.816).min.y);
  assert(measure(service, p => p.y < collar).far < 1.816);
  seek(e.sm + age);
  // For the pins, compare the separation along each moving normal.
  for (const bolt of bolts) {
    const inverse = bolt.matrixWorld.clone().invert();
    const seat = measure(service, p => radial(p.applyMatrix4(inverse)) < .046);
    assert(seat.max.y < -.017);
  }
  seek(e.cover + age);
  assert(measure(lid).min.y > 86.45);
}
// Verify the one-second stations and velocities in the hardware
// audit against the visible Three.js assemblies. Measure their pivots
// in the stack frame (panel translation is radial in its own parent).
for (const [time, unit, axis, distance, rate] of [
  [e.boosters, boosters[0], "z", -4.2545, -6.7],
  [e.boosters, boosters[1], "z", 4.29895, 6.77],
  [e.fairing, fairings[0], "z", 5.307, 5.8],
  [e.escape, tower, "y", 16.25, 32.5],
  [e.split, core, "y", -1.793, -2.2],
  [e.detach, upper, "y", -.7956, -1.04],
  [e.sm, service, "y", -1.1316, -1.38],
  [e.cover, lid, "y", 12, 15],
]) {
  const position = dt => {
    seek(time + dt);
    return unit.position[axis];
  };
  close(position(1) - position(0), distance);
  close((position(1.001) - position(.999)) / .002, rate);
}
seek(e.boosters + .4);
assert.equal(flames(.12).length, 16);
for (const side of boosters) assert(measure(side).near > 4.27);
for (let dt = .23; dt < 1; dt += .05) {
  seek(e.fairing + dt);
  for (const panel of fairings)
    assert(measure(panel).near > 2.75, "panels clear the ICPS before falling behind");
}
seek(e.fairing + .55);
for (const panel of fairings) assert(measure(panel).near > measure(tower).far);
seek(e.escape + .2);
assert.equal(flames(.148).length, 4);
seek(e.escape + .5);
assert(measure(tower).min.y > 86.83);
seek(e.split + 3.3);
assert(measure(core).max.y < measure(upper).min.y);
for (let i = 0; i <= 32; i++) {
  seek(e.split + 5 + i / 2);
  const sections = sleeves.map(s => measure(s));
  for (let j = 0; j < 2; j++) {
    assert(sections[j].min.y <= sections[j + 1].min.y + .00001);
    assert(sections[j].near >= sections[j + 1].far - .006);
  }
}
seek(e.split + 24);
close(77.48 - measure(upper).min.y, 45 * foot, .02);
for (const event of [e.raise, e.tli]) {
  seek(event + 1);
  assert.equal(flames(1.07).length, 1);
}
seek(e.detach + 2);
assert(measure(upper).max.y < measure(service).min.y);
let last = 0;
for (let t = e.arrays; t <= e.deployed; t += 15) {
  const flight = seek(t);
  const camera = artemisWing(flight);
  // Offset hinges withdraw slightly at full extension. Compare the
  // calculated eye with the transform of the moving tip housing.
  const panel = named("Wing panel 3")[0];
  const pupil = new Vector3(2.16 - .164, -.114, 0).applyMatrix4(panel.matrixWorld);
  close(pupil.distanceTo(camera), 0);
  assert(camera.x >= last - .003);
  last = camera.x;
}
close(last, 9.317);
close(measure(service).max.x * 2, 19, .1);
// With a tail-on Sun just to either side of ±π, the vehicle must not
// sweep the eye through a full revolution at the end of deployment.
for (let i = 0; i <= 20; i++) {
  const t = e.arrays + (.82 + i * .009) * (e.deployed - e.arrays);
  const view = side => artemisWing({ e, t, sunLocal: new Vector3(0, -1, side * .0001) });
  close(view(1).distanceTo(view(-1)), 0);
}
for (const t of [e.deployed, 3210, 5500, 454210, e.opf + 1, e.drd + 1]) {
  const flight = seek(t);
  const { eye } = artemisWingView(flight);
  assert(eye.y > 81.2);
  for (const y of [83.55, 85, 86.75]) {
    const ray = new Vector3(0, y, 0).sub(eye);
    const camera = new Raycaster(eye, ray.clone().normalize(), 0, ray.length());
    assert.equal(camera.intersectObjects(wings).length, 0, "unobstructed capsule at " + t);
  }
}

for (const { bank, start, end } of artemisBurns) {
  seek((start + end) / 2);
  assert.equal(flames(.58).length, bank === "oms" ? 1 : 0);
  assert.equal(flames(.132).length, bank === "aux" ? 8 : 0);
  assert.equal(flames(.062).length, bank === "orionRcs" ? 4 : 0);
}
seek(e.sm + 1);
assert(measure(service).max.y < measure(shield).min.y);
for (const [t, heating] of [[e.entry + 94, true], [e.damage, false], [e.bolts, true], [e.cover, false]]) {
  seek(t);
  assert.equal(objects(o => o.material?.uniforms?.strength?.value > 0).length, Number(heating));
}
for (const [start, end, expected, value] of [[0, 360, 90, 1], [360, 900, 667, .38]]) {
  let max = -1, when;
  for (let dt = start; dt < end; dt++) {
    const t = e.entry + dt;
    const heat = artemisHeating({ ...orbit(t), t, e });
    if (heat > max) { max = heat; when = dt; }
  }
  close(max, value, .02);
  close(when, expected, 2);
}
function eroded() {
  return named("Separation bolt").filter(b => b.children.some(c => c.scale.x < .6)).length;
}
seek(e.bolts);
assert.equal(eroded(), 3);
seek(e.entry);
assert.equal(eroded(), 0);

// CPAS table 1. Count suspended gores and measure each reefed diameter.
for (const [t, count, gores] of [[e.cover + 1, 3, 12], [e.drogue + 17, 2, 24],
  [e.mains - .5, 5, 12], [e.mains + 25, 3, 80]]) {
  seek(t);
  assert.equal(chutes().length, count);
  assert(chutes().some(lines => lines.geometry.attributes.position.count === gores * 2));
}
for (const [dt, diameter] of [[4, 9.87], [11, 19.52], [28, 81.2]]) {
  seek(e.mains + dt);
  close(measure(named("Main 1")[0]).max.x * 2, diameter * foot, .035);
}
for (const t of [e.splash - .1, e.splash, e.splash + 1, e.splash + 2.4]) {
  seek(t);
  for (const cord of chutes()) {
    const apex = new Vector3().applyMatrix4(cord.matrixWorld);
    close(apex.distanceTo(new Vector3(0, 86.67, 0)), 0);
  }
}
for (let i = 0; i <= 80; i++) {
  seek(e.splash + i / 10);
  const cloth = [1, 2, 3].map(j => named("Main " + j)[0].children[0]);
  for (const [j, a] of cloth.entries()) {
    const b = cloth[(j + 1) % 3];
    const centre = mesh => new Vector3().setFromMatrixPosition(mesh.matrixWorld);
    assert(centre(a).distanceTo(centre(b)) > a.scale.x + b.scale.x);
  }
}
seek(e.splash - 1);
assert.equal(named("Uprighting system").length, 0);
seek(e.end);
assert.equal(chutes().length, 0);
assert.equal(named("Uprighting system")[0].children.length, 5);
console.log("Artemis I vehicle, moving joints, burns and recovery OK");
