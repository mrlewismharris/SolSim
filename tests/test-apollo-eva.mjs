import assert from "node:assert/strict";
import { Group, Vector3 } from "three";
import { apollo11, events as e } from "../src/spacecraft/apollo-events.mjs";
import { evaPose, footprints, sites } from "../src/spacecraft/apollo-eva.js";
import { apolloOrbit } from "../src/spacecraft/apollo-orbit.js";
import { broadcastCamera, broadcastFrame } from "../src/camera/apollo-broadcast.mjs";
import { regolith } from "../src/spacecraft/lunar-regolith.js";
import { tranquilityFloor } from "../src/spacecraft/tranquility.js";
import { bootDust } from "../src/spacecraft/apollo-trail.js";

let height;
regolith(new Group(), {
  seed: 19690720, clearRadius: 6.4, floor: tranquilityFloor,
  onTerrain: lookup => height = lookup,
});
const at = (t, i = 0) => evaPose(t, i, height);
assert.equal(at(e.porch - .01), null);
assert.equal(at(e.inside2), null);
assert.equal(at(e.ladder2 - .01, 1), null);
assert.equal(at(e.inside, 1), null);
assert.ok(at(e.porch).y > 3);
assert.ok(at(e.ladder).y < .05);
assert.ok(at(e.ladder - 25).y > .79, "test jump back onto the bottom rung");
const first = at(e.step);
assert.equal(first.left.y, 0);
assert.ok(first.right.y > .03);
assert.equal(footprints()[0].t, e.step);
assert.ok(at(e.step + 27).right.y < .002);
assert.equal(at(e.flag + 52, 1).salute, 1);
assert.ok(at(e.littleWest + 93).x < -58);
assert.ok(at(e.littleWest + 200).x > 0);

for (const [event, actor, key] of [
  ["tripod", 0, "tv"], ["wind", 1, "foil"], ["flag", 0, "flag"],
  ["seismic", 1, "seismic"], ["laser", 0, "laser"], ["windEnd", 1, "foil"],
]) {
  const t = e[event], p = at(t, actor), station = sites[key];
  assert.ok(Math.hypot(p.x - station.x, p.z - station.z) < .75, key);
  assert.ok(p.reach > .6, key);
  assert.ok(Math.abs(p.y - height(p.x, p.z)) < .05, key);
}

// Spot the sustained airborne phases and check the vertical acceleration
// of the two-footed mobility test against lunar gravity.
let hops = 0;
for (let t = e.mobility; t < e.call; t += .1) {
  const p = evaPose(t, 1);
  if (p.y < .08) continue;
  const low = evaPose(t - .02, 1).y, high = evaPose(t + .02, 1).y;
  assert.ok(Math.abs((low + high - 2 * p.y) / .0004 + 1.62) < 1e-5);
  hops++;
}
assert.ok(hops > 40);
for (let t = e.ladder2; t < e.inside; t += .125) {
  const a = at(t), b = at(t, 1);
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > .9, "crew clearance at " + t);
}
assert.deepEqual(at(e.step), first);

// A toe scuff aimed uphill should disappear into the slope progressively.
const surface = new Group();
const slope = (x, z) => .15 * z;
const scuff = bootDust(surface, [{ t: 0, kick: .76, x: 0, z: 0, yaw: 0 }], slope);
scuff(.2, 1);
const grains = surface.children[0].geometry;
assert.ok(grains.drawRange.count > 0 && grains.drawRange.count < 64);
for (let i = 0; i < grains.drawRange.count; ++i) {
  const p = grains.attributes.position;
  assert.ok(p.getY(i) > slope(p.getX(i), p.getZ(i)));
}

assert.equal(broadcastCamera("eva", e.ignite), "");
assert.equal(broadcastCamera("press", e.step), "");
assert.equal(broadcastCamera("auto", e.inside2), "");
for (const t of [e.porch, e.ladder2, e.flag, e.littleWest + 84, e.step]) {
  const flight = apolloOrbit(apollo11.start + t * 1000, new Vector3(384400, 0, 0)).pos.flight;
  assert.equal(broadcastCamera("auto", t), "eva");
  const frame = broadcastFrame("eva", flight, 1.6);
  assert.ok(frame.tangent > 0 && frame.range > 3 && frame.range < 8);
  assert.ok(frame.position.dot(flight.up) > flight.landingSite.offset.y);
  assert.ok(frame.eye.distanceTo(flight.point.clone().addScaledVector(frame.position, .001)) < 1e-9);
}
console.log("Apollo EVA footfalls, mobility, crew routes, stations, camera and rewind passed");
