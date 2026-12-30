import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Group, Vector3 } from "three";
import { egressView } from "../src/camera/soyuz-egress.mjs";
import { events as e, plannedEvents, soyuz5 } from "../src/spacecraft/soyuz-events.mjs";
import { snowSurface } from "../src/spacecraft/soyuz-field.js";
import { surfaceHeight } from "../src/spacecraft/soyuz-footprints.js";
import { createSearch } from "../src/spacecraft/soyuz-search.js";
import { airlinerPosition, pilotSteps, rescuePose, rescuePrints, team, waiting } from "../src/spacecraft/soyuz-search.mjs";

const phases = ["airliner", "reportPosition", "rescue", "rescueLand", "approachCrew", "found", "end"];
assert.deepEqual(soyuz5.events.slice(-7).map(([key]) => key), phases);
for (const key of phases) {
  assert.equal(soyuz5.events.find(row => row[0] === key)[3], "Reconstructed");
  if (key !== "end") assert(!(key in plannedEvents));
}
assert.equal(e.end - e.land, 114);
assert.equal(team.length, 4);
assert(pilotSteps.every(p => Math.hypot(p.x, p.z) < 2.2));
assert(airlinerPosition(e.airliner, e).x < 0 && airlinerPosition(e.rescue, e).x > 0);
assert.equal(airlinerPosition(e.reportPosition, e).x, 0);

const bytes = readFileSync("public/soyuz/historical.bin");
const surface = snowSurface(new Int16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 2));
const height = surfaceHeight(surface);
const ground = new Group();
const update = createSearch(ground, surface);
function frame(t) {
  update(t, e);
  const crew = [], trails = [];
  let plane;
  ground.traverseVisible(o => {
    if (o.name.startsWith("Recovery team ")) crew.push(o.position.toArray());
    if (o.name === "Footprints in snow") trails.push(o.geometry.drawRange.count);
    if (o.name.startsWith("Il-18D")) plane = o.position.toArray();
  });
  return { crew, trails, plane };
}
const before = frame(e.open);
assert.deepEqual(before, { crew: [], trails: [0], plane: undefined });
const overflight = frame(e.reportPosition);
assert.deepEqual(overflight.plane, airlinerPosition(e.reportPosition, e).toArray());
assert.equal(overflight.crew.length, 0);
assert(overflight.trails[0] > 0);
const above = frame(e.rescue);
assert.equal(above.plane, undefined);
assert.equal(above.crew.length, 4);
assert(above.crew.every(([, y]) => y > 90));
assert.deepEqual(above.trails.slice(1), [0, 0, 0, 0]);
const contact = frame(e.rescueLand);
assert(contact.trails[1] > 0 && contact.trails[2] === 0);
assert(contact.crew[0][1] < .01 && contact.crew[1][1] > 7);
const finish = frame(e.end);
for (const [i, { goal, steps }] of team.entries()) {
  const [x, y, z] = finish.crew[i];
  assert(Math.hypot(x - goal.x, z - goal.z, y - height(x, z)) < 1e-6);
  assert.equal(rescuePrints(i).length, steps + 1);
  assert.equal(finish.trails[i + 1], contact.trails[1] * (steps + 1));
}
assert.equal(rescuePose(e.found, e, 0).arrive, 0);
assert(egressView(e.found, e).position.equals(waiting));
assert.deepEqual(frame(e.open), before);
assert.deepEqual(frame(e.end), finish);
assert.deepEqual(frame(e.rescueLand), contact);
assert.deepEqual(frame(e.rescue), above);
assert.deepEqual(frame(e.reportPosition), overflight);

// Exercise all camera cuts and track the simultaneous positions in the
// local field. Canopies need room while inflated, people while walking.
let previous;
for (let i = 0; i <= 2000; i++) {
  const t = e.open + i / 20;
  const { position, target, span, vertical = new Vector3(0, 1, 0) } = egressView(t, e);
  assert(position.y > .5 && span > 0 && position.distanceTo(target) > .9);
  assert(target.sub(position).normalize().cross(vertical).length() > .1);
  if (t < e.rescue) continue;
  const poses = team.map((_, j) => rescuePose(t, e, j));
  for (const [j, a] of poses.entries()) {
    if (previous) assert(a.position.distanceTo(previous[j].position) < .28);
    for (const b of poses.slice(0, j)) {
      const d = a.position.distanceTo(b.position);
      assert(d > (a.age < 0 && b.age < 0 ? 9 : 1), "recovery clearance at " + t);
    }
  }
  previous = poses;
}
console.log("Soyuz 5 recovery · overflight, four landings, trails, rewind and 2,001 camera samples passed");
