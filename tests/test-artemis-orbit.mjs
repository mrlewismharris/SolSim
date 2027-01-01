import assert from "node:assert/strict";
import { Vector3 as V } from "three";
import { SiderealTime } from "astronomy-engine";
import { geodeticToEcf } from "satellite.js";
import { artemis1, events as e } from "../src/spacecraft/artemis-events.mjs";
import { artemisOrbit, artemisPadBasis, artemisSpeedLabel } from "../src/spacecraft/artemis-orbit.js";
import { artemisPower } from "../src/spacecraft/artemis-power.mjs";
import { orionStates } from "../src/spacecraft/artemis-ephemeris.mjs";
import { air, gravityJ2, interpolate, row } from "../src/spacecraft/earth-flight.js";

const rad = Math.PI / 180;
const orbit = t => artemisOrbit(new Date(artemis1.start + Math.round(1000 * t)));
const flight = t => orbit(t).pos.flight;
function near(actual, expected, tolerance, name) {
  assert.ok(Math.abs(actual - expected) <= tolerance,
    `${name} expected ${expected} ± ${tolerance}, received ${actual}`);
}

assert.equal(orbit(e.pad - .001).pos.absent, true);
assert.equal(orbit(e.end + .001).pos.absent, true);
const deck = new V(0, 6371030.16, 0).applyMatrix4(artemisPadBasis);
for (const t of [e.pad, e.ignite, 0, 1, 10, 20, 40, 72]) {
  const f = flight(t);
  assert.ok(f.point.clone().multiplyScalar(1000).add(f.padOffset).distanceTo(deck) < .00001);
  if (t <= 0) {
    near(f.padOffset.length(), 49, .00001, "stack centre above launcher");
    assert.equal(f.speed, 0);
    assert.equal(f.altitude, 0);
    assert.equal(f.pitch, 0);
  }
}

// NASA JANNAF 2024, pp. 4–5 and Lee et al., p. 7. Engine power
// normalises 109% rated power to 1. The first and last ramps are estimates.
for (const [key, t] of [["maxq", 71], ["boosters", 130.818], ["meco", 481], ["split", 493]]) {
  assert.equal(e[key], t);
  assert.equal(artemis1.events.find(([k]) => k === key)[3], "Recorded");
}
for (let i = 0; i < 4; i++) {
  const start = e.ignite + i * .12;
  assert.equal(artemisPower(start).rs25[i], 0);
  assert.ok(artemisPower(start + .01).rs25[i] > 0);
}
for (const [t, rating] of [[0, 109], [71, 100], [130.818, 85], [e.meco + 1, 0]]) {
  for (const power of artemisPower(t).rs25) near(power * 109, rating, .001, "RS-25 rating");
}
let peak = 0, peakTime;
for (let t = 0; t < e.boosters; t += .1) {
  const f = flight(t);
  const q = .5 * air(f.altitude) * f.speed ** 2;
  if (q > peak) { peak = q; peakTime = t; }
}
near(peakTime, e.maxq, .2, "pressure peak");
near(peak * 1e6 / 47.880259, 661, 1, "max Q (psf)");
near(flight(e.maxq).speed / .29507, 1.7, .01, "Mach at max Q");
near(flight(e.boosters).altitude, 48, .5, "booster release");
near(flight(e.boosters).speed, 3170 * .00044704, .005, "booster release speed");
near(flight(e.escape).speed, 2.03, .03, "abort tower release");
near(flight(e.meco).altitude, 87.3 * 1.852, .1, "MECO altitude");
near(flight(e.meco).speed, 25579.86 * .0003048, .0005, "MECO Earth-fixed speed");
const inertial = t => new V().copy(orbit(t).pos.velocity);
let peakG = 0;
for (let t = 1; t < e.meco; t += .25) {
  const g = inertial(t + .01).distanceTo(inertial(t - .01)) / (.02 * .00980665);
  peakG = Math.max(peakG, g);
}
near(peakG, 3.25, .05, "peak inertial acceleration before cutoff");

// Internal steering consistency, not an independent attitude measurement.
// Estimate acceleration over 100 ms and remove the local J2 gravity vector.
for (const [from, to, limit] of [[131, e.meco, .8], [e.tli + 1, e.cutoff, .1]]) {
  for (let t = from; t < to; t++) {
    const date = new Date(artemis1.start + t * 1000);
    const { geo, pos } = orbit(t);
    const p = new V().copy(geodeticToEcf(geo))
      .applyAxisAngle(new V(0, 0, 1), SiderealTime(date) * Math.PI / 12);
    const thrust = inertial(t + .05).sub(inertial(t - .05)).multiplyScalar(10).sub(gravityJ2(p));
    near(pos.flight.pitch, p.angleTo(thrust) / rad, limit, "estimated thrust pitch at " + t);
  }
}

// Recover osculating elements from the reported WGS84 coordinates and
// EQD inertial velocity. The perigee raise must clear the atmosphere.
function elements(t) {
  const { geo, pos } = orbit(t);
  const p = new V().copy(geodeticToEcf(geo));
  const mu = 398600.4418, v = new V().copy(pos.velocity);
  const a = 1 / (2 / p.length() - v.lengthSq() / mu);
  // Use the ECEF components of inertial velocity for the cross product.
  const f = pos.flight;
  const fixed = f.velocity.clone().add(new V(0, 1, 0)
    .cross(new V(p.x, p.z, -p.y)).multiplyScalar(2 * Math.PI / 86164.0905));
  const h = p.cross(new V(fixed.x, -fixed.z, fixed.y));
  const ecc = Math.sqrt(1 - h.lengthSq() / (mu * a));
  return {
    i: Math.acos(h.z / h.length()) / rad,
    perigee: a * (1 - ecc) - 6378.137, apogee: a * (1 + ecc) - 6378.137,
    period: 2 * Math.PI * Math.sqrt(a ** 3 / mu),
  };
}
for (const [time, label] of [
  [e.tli - .1, "Earth-fixed speed"], [e.tli, "Inertial speed"],
  [e.soi, "Lunar velocity"], [e.exit, "Inertial speed"],
  [e.entry, "Inertial speed"], [e.entry + 1, "Earth-fixed speed"],
]) {
  const { pos } = orbit(time);
  const f = pos.flight;
  assert.equal(artemisSpeedLabel(f), label);
  if (!f.local) {
    const speed = label === "Inertial speed" ? new V().copy(pos.velocity).length() : f.velocity.length();
    near(f.speed, speed, 1e-9, "displayed speed in selected frame");
  }
}

// Sample beyond the central difference stencil at thrust cutoff.
const initial = elements(e.meco + .02);
near(initial.i, 30.5, .05, "initial inclination");
near(initial.perigee, 15.9 * 1.852, .1, "initial perigee");
near(initial.apogee, 972.6 * 1.852, .1, "initial apogee");
near(initial.period / 60, 103, 1, "initial osculating period (min)");
// Independent two-body estimates from scripts/artemis-ascent.mjs.
near(flight(e.arrays).altitude, 608.8, 9.3, "array deployment height");
near(flight(e.tli).altitude, 649.6, 55.5, "injection start height");
near(elements(e.tli - 1).perigee, 100 * 1.852, 1, "raised perigee");
// Independent checks against a rounded cutoff minute and a reconstruction
// based on NASA TV. A cubic across TLI gave a false slowdown before cutoff.
near(e.cutoff, (Date.parse("2022-11-16T08:32:30Z") - artemis1.start) / 1000, 30, "cutoff minute");
near(e.cutoff - e.tli, 18 * 60, 15, "TLI duration");
near(flight(e.cutoff).speed, 10.14546, .025, "inertial TLI cutoff speed");
for (let t = e.tli + 10; t < e.cutoff; t += 10) {
  assert.ok(flight(t).speed > flight(t - 10).speed, "speed gain under RL10 thrust");
}
assert.equal(e.detach, 6893);
assert.equal(e.uss, 7140);
near(orionStates[0][0] - e.detach, 134.15, 1e-9, "post-release interval before first vector");
near(flight(orionStates[0][0]).speed, 8.46909, .0001, "first published speed");

// Independent of the fitted knots. Four held-out JSC epochs on the
// outbound coast and all three EME2000 equator crossings.
for (const [t, radius, speed] of [
  [62750, 155944.401506, 1.751740633],
  [102350, 213487.586001, 1.300243663],
  [180067, 291480.705028, .830812763],
  [181267, 292432.333349, .825418342],
]) {
  near(flight(t).point.length(), radius, .005, "outbound radius");
  near(flight(t).speed, speed, .000005, "outbound speed");
}
const states = orionStates.map(r => row(...r));
for (const [t, sign] of [[54488.861731, -1], [1490983.577917, 1], [2106016.545832, -1]]) {
  assert.ok(interpolate(states, t - .002).z * sign < 0);
  assert.ok(interpolate(states, t + .002).z * sign > 0);
}

// Keep low passes, high retrograde arc and paired discs registered
// against DE440s. Repeated backwards seeks must preserve the same states.
for (const [t, h] of [[e.outbound, 130.397], [e.inbound, 129.55]]) {
  const f = flight(t);
  near(f.altitude, h, .05, "lunar flyby height");
  near(f.point.distanceTo(f.moon) - 1737.4, f.altitude, 1e-8, "Moon clearance");
  assert.ok(f.local && f.lunarGeo && f.axes);
  assert.ok(flight(t - 5).altitude > h && flight(t + 5).altitude > h);
}
const eclipse = flight(e.eclipse);
const earth = eclipse.point.clone().negate(), moon = eclipse.moon.clone().add(earth);
assert.ok(earth.angleTo(moon) < Math.asin(6371 / earth.length()) + Math.asin(1737.4 / moon.length()));
near(flight(e.far).point.length(), 438585.557, .03, "greatest range");
assert.ok(flight(e.far).point.length() > flight(e.far - 600).point.length());
assert.ok(flight(e.far).point.length() > flight(e.far + 600).point.length());

near(flight(e.entry).speed, 36062.65680 * .0003048, .0001, "EI inertial speed");
near(90 - flight(e.entry).pitch, -5.66367, .002, "EI flight path");
near(flight(e.entry + 421).altitude, 287400 * .0003048, .01, "skip apogee");
assert.ok(flight(e.entry + 119).altitude < flight(e.skip).altitude);
assert.ok(flight(e.entry + 421).altitude > flight(e.second).altitude);
for (const [t, lat, lon, h] of [
  [e.entry, -25.82847, -120.08071, 400000],
  [e.drogue, 27.34817, -118.12188, 22273.99],
  [e.mains, 27.35166, -118.11144, 6352.48],
  [e.splash, 27.34852, -118.10181, 0],
]) {
  const { geo, pos } = orbit(t);
  near(geo.latitude / rad, lat, 1e-6, "geographic latitude");
  near(geo.longitude / rad, lon, 1e-6, "longitude");
  near(pos.flight.altitude, h * .0003048, 1e-6, "WGS84 height");
}
near(flight(e.splash).point.length(), 6371.001, 1e-7, "sea contact");
assert.ok(flight(e.splash - .01).speed > .008);
assert.equal(flight(e.splash).speed, 0);

for (const [, t] of artemis1.events) {
  const before = flight(t - .001), after = flight(t + .001);
  assert.ok(before.point.distanceTo(after.point) < .08, "continuous position at " + t);
  assert.ok(before.forward.angleTo(after.forward) < .001, "continuous heading at " + t);
  near(before.forward.clone().cross(before.up).dot(before.right), 1, 1e-9, "basis");
  assert.deepEqual(before.point, flight(t - .001).point);
}
for (const [start, end, step, deg] of [
  [0, e.split, .2, .3], [e.split, e.detach, 1, .1],
  [e.detach, e.entry, 40, .12], [e.entry, e.end, .2, 3],
]) {
  let last = flight(start);
  for (let t = start + step; t <= end; t += step) {
    const f = flight(t);
    assert.ok(f.forward.angleTo(last.forward) < deg * rad * step, "camera rotation at " + t);
    assert.ok(f.altitude >= 0 && f.speed >= 0);
    last = f;
  }
}
console.log("Artemis I flight, postflight vectors, camera frames and skip entry passed");
