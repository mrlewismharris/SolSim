// Entry and recovery checks and sources are in docs/artemis-orbit.md.
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { geodeticToEcf } from "satellite.js";
import { apollo11, events as apollo } from "../src/spacecraft/apollo-events.mjs";
import { apolloOrbit } from "../src/spacecraft/apollo-orbit.js";
import { artemis1, events } from "../src/spacecraft/artemis-events.mjs";
import { artemisOrbit } from "../src/spacecraft/artemis-orbit.js";
import { gravityJ2, spin } from "../src/spacecraft/earth-flight.js";

const northPole = new Vector3(0, 0, 1);
const moon = new Vector3(370000, 0, 0);
const xyz = v => new Vector3(v.x, -v.z, v.y);
const degrees = 180 / Math.PI;
const ft = .0003048;
function near(actual, expected, tolerance, label) {
  assert.ok(Math.abs(actual - expected) <= tolerance, label + " received " + actual);
}

// Use each replay's native distances. Orion propagates on WGS84. Apollo
// uses a sphere, reports an Earth-fixed speed and resolves flight direction
// in a local frame. Add the surface velocity before comparing with MSC-00171.
function state(t, columbia = false) {
  const { geo, pos: { flight: f } } = columbia
    ? apolloOrbit(apollo11.start + 1000 * (apollo.entry + t), moon)
    : artemisOrbit(artemis1.start + 1000 * (events.entry + t));
  const { forward, up, right, speed, entryDirection: d } = f;
  const p = columbia ? xyz(f.point) : new Vector3().copy(geodeticToEcf(geo));
  const relative = columbia
    ? forward.clone().multiplyScalar(d.x).addScaledVector(up, d.y).addScaledVector(right, d.z).multiplyScalar(speed)
    : f.velocity;
  const v = xyz(relative).addScaledVector(northPole.clone().cross(p), spin);
  return { p, v, relative: xyz(relative), up: xyz(up), altitude: f.altitude };
}

// One-second centred difference, rotating both samples into the middle
// epoch's inertial axes, then remove gravity to approximate an accelerometer.
function loads(t, columbia = false) {
  const { p, relative, altitude } = state(t, columbia);
  const before = state(t - .5, columbia).v.applyAxisAngle(northPole, -.5 * spin);
  const after = state(t + .5, columbia).v.applyAxisAngle(northPole, .5 * spin);
  const a = after.sub(before).sub(gravityJ2(p));
  return { g: a.length() / .00980665, drag: -a.dot(relative.normalize()) * 1000, altitude };
}

const capsule = state(0);
const commandModule = state(0, true);
const gamma = ({ v, up }) => 90 - up.angleTo(v) * degrees;
function heading({ v, up }) {
  const east = northPole.clone().cross(up).normalize();
  return Math.atan2(v.dot(east), v.dot(up.clone().cross(east))) * degrees;
}
near(capsule.v.length(), 36062.6568 * ft, .0001, "Interface speed");
near(gamma(capsule), -5.66367, .001, "Flight path");
near(heading(capsule), 4.65389, .001, "Inertial heading");

const energy = state(83.475);
near(energy.relative.dot(energy.up), -700 * ft, .004, "Initial roll exit");
near(loads(256.45).drag, 6 * ft * 1000, .03, "Up control exit");
near(state(882.4).relative.length(), 1000 * ft, .003, "Terminal speed");
const final = state(551.425);
assert.ok(final.altitude > 251000 * ft && final.altitude < 261000 * ft);
const rate = final.relative.dot(final.up);
assert.ok(rate > -700 * ft && rate < -250 * ft);

let first = 0, second = 0, comparison = 0, minDrag = Infinity;
for (let t = 1; t <= 949; ++t) {
  const { g, drag } = loads(t);
  minDrag = Math.min(minDrag, drag);
  if (t < 421) first = Math.max(first, g);
  else second = Math.max(second, g);
  if (t <= 540) comparison = Math.max(comparison, loads(t, true).g);
}
near(first, 4.05, .02, "First load peak");
near(second, 3.89, .02, "Second load peak");
assert.ok(minDrag > -.05, "Substantial apparent thrust in unpowered entry");
const blackout = loads(720);
assert.ok(blackout.g >= 3 && blackout.g <= 4);
near(blackout.altitude, 160000 * ft, 1.5, "Holt et al. blackout exit");

for (const [key, utc] of [["drogue", "17:36:06"], ["mains", "17:37:26"]]) {
  const [, t, , grade] = artemis1.events.find(([name]) => key === name);
  assert.equal(grade, "Recorded");
  assert.equal(artemis1.start + t * 1000, Date.parse("2022-12-11T" + utc + "Z"));
}
let last = Infinity;
for (let time = events.cover; time < events.splash; time += .1) {
  const { altitude } = state(time - events.entry);
  assert.ok(altitude < last && altitude > 0, "Continuous descent");
  last = altitude;
}
const contact = state(events.splash - events.entry - .02);
near(-contact.relative.dot(contact.up), 17 * .00044704, .00005, "Vertical speed before water contact");

// Print both sets of residuals so later improvements to Apollo can be
// assessed without freezing today's Apollo discrepancies as expectations.
for (const [mission, point, v, angle, azimuth, peak, reference] of [
  ["Apollo 11", commandModule, 36194.4, -6.48, 50.18, comparison, 6.51],
  ["Artemis I", capsule, 36062.6568, -5.66367, 4.65389, first, 4.05],
]) {
  console.log(mission, {
    speedErrorMps: (point.v.length() - v * ft) * 1000,
    angleErrorDeg: gamma(point) - angle,
    headingErrorDeg: heading(point) - azimuth,
    peakErrorG: peak - reference,
  });
}
console.log("Artemis I second pass and parachute descent verified", { second, minDrag, blackout });
