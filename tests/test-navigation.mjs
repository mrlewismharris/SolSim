import assert from "node:assert/strict";
import { Vector3 as V } from "three";
import { directions, navigation, referenceBody } from "../src/spacecraft/navigation.mjs";
import { apolloOrbit } from "../src/spacecraft/apollo-orbit.js";
import { apollo11, events as apollo } from "../src/spacecraft/apollo-events.mjs";
import { griffinOrbit } from "../src/spacecraft/griffin-orbit.js";
import { griffin1, events as griffin } from "../src/spacecraft/griffin-events.mjs";

const rad = Math.PI / 180;
const east = new V(0, 0, -1), north = new V(0, 1, 0), up = new V(1, 0, 0);
const vertical = directions(up, up, up.clone().negate());
assert.deepEqual(vertical.top, { heading: null, pitch: 90 * rad });
assert.deepEqual(vertical.travel, { heading: null, pitch: -90 * rad });
assert.deepEqual(directions(up, east, north), {
  top: { heading: 90 * rad, pitch: 0 }, travel: { heading: 0, pitch: 0 },
});
assert.equal(directions(up, north, new V()).travel, null);
assert.ok(Number.isFinite(directions(north, east, north).top.heading));

// The transition follows the dominant acceleration, not which body is
// closest, or the presence of a lunar camera flag.
const moon = new V(380000, 0, 0);
const reference = x => referenceBody({ flight: { point: new V(x, 0, 0), moon } });
assert.equal(reference(320000), "Earth");
assert.equal(reference(350000), "Moon");

// Eastbound orbit across the antimeridian of a rotating parent.
const orbit = date => ({
  pos: { bodyRadius: 3400 },
  geo: { latitude: 0, longitude: (+date < 0 ? Math.PI : -Math.PI) + date.getTime() * 1e-6, height: 400 },
});
const mars = navigation(new Date(0), orbit(new Date(0)), "Mars", orbit);
assert.equal(mars.body, "Mars");
assert.equal(mars.top.heading, null);
assert.ok(Math.abs(mars.travel.heading - Math.PI / 2) < 1e-8);
assert.ok(Math.abs(mars.travel.pitch) < 1e-8);

// A moving Moon must not overwhelm the final few metres of descent.
for (const [mission, events, propagate] of [
  [apollo11, apollo, apolloOrbit], [griffin1, griffin, griffinOrbit],
]) {
  function at(t, columbia = false) {
    const date = new Date(mission.start + Math.round(t * 1000));
    const sample = d => propagate(d,
      new V(380000, 20000, -25000).applyAxisAngle(north, -(+d - mission.start) * 7e-8), columbia);
    const state = sample(date);
    state.pos.flight.top = state.pos.flight.up;
    return navigation(date, state, null, sample);
  }
  const descent = at(events.touch - 2);
  assert.equal(descent.body, "Moon");
  assert.ok(descent.travel.pitch < -30 * rad);
  assert.ok(descent.top.pitch > 89.9 * rad);
  assert.equal(at(events.touch).travel, null);
  assert.equal(at(events.touch + 60).travel, null);
  assert.equal(at(-30).body, "Earth");
  assert.equal(at(-30).travel, null);
  assert.ok(at(90).travel.pitch > 0);
  assert.deepEqual(at(events.touch - 2), descent);
  if (mission === apollo11) {
    assert.ok(at(events.touch + 60, true).travel);
    assert.equal(at(events.entry).body, "Earth");
    assert.equal(at(events.splash).travel, null);
  } else {
    const flip = at(events.drive + 30);
    const cube = at(events.beacon + 30);
    assert.ok(Math.abs(flip.travel.pitch) < 1e-8 && Math.abs(cube.travel.pitch) < 1e-8);
    assert.ok(Math.abs(Math.cos(flip.travel.heading - cube.travel.heading)) < 1e-8);
  }
}
console.log("Flight gimbal reference frames, heading, pitch and replay checks passed");
