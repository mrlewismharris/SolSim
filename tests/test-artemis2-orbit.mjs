// See docs/artemis2-orbit.md for the fit/holdout split, units and frames.
import assert from "node:assert/strict";
import { MathUtils, Vector3 as V } from "three";
import { RotateVector, Rotation_EQD_EQJ, SiderealTime } from "astronomy-engine";
import { geodeticToEcf } from "satellite.js";
import { artemis2, events as e } from "../src/spacecraft/artemis2-events.mjs";
import { artemis2Orbit } from "../src/spacecraft/artemis2-orbit.js";
import { artemisSpeedLabel } from "../src/spacecraft/artemis-orbit.js";
import { orionStates } from "../src/spacecraft/artemis2-ephemeris.mjs";
import { air, gravityJ2, interpolate, row } from "../src/spacecraft/earth-flight.js";

const date = t => new Date(artemis2.start + Math.round(1000 * t));
const orbit = t => artemis2Orbit(date(t));
const flight = t => orbit(t).pos.flight;
const north = new V(0, 0, 1);
const theta = t => SiderealTime(date(t)) * Math.PI / 12;
const position = t => new V().copy(geodeticToEcf(orbit(t).geo)).applyAxisAngle(north, theta(t));
const velocity = t => new V().copy(orbit(t).pos.velocity);
const force = (t, dt) => velocity(t + dt).sub(velocity(t - dt)).divideScalar(2 * dt).sub(gravityJ2(position(t)));
const magnitudeG = (t, dt) => force(t, dt).length() / .00980665;
const j2000 = (t, p) => new V().copy(RotateVector(Rotation_EQD_EQJ(date(t)), p));

function near(actual, target, tolerance, name) {
  assert(Math.abs(actual - target) <= tolerance, name + " expected " + target + " ± " + tolerance + ", got " + actual);
}

assert(orbit(e.pad - .001).pos.absent);
assert(orbit(e.end + .001).pos.absent);
assert.equal(orbit(e.lift).pos.mission, artemis2);
for (const t of [e.pad, -1, 0]) {
  const f = flight(t);
  assert(f.artemis2 && f.artemis);
  assert.equal(f.speed, 0);
  assert.equal(f.pitch, 0);
  near(f.padOffset.length(), 49, 1e-6, "pad height");
  near(MathUtils.radToDeg(orbit(t).geo.latitude), artemis2.lat, 1e-7, "LC-39B latitude");
}
for (const [key, t] of [["boosters", 127], ["meco", 481]]) {
  assert.equal(e[key], t);
  assert.equal(artemis2.events.find(([name]) => name === key)[3], "Recorded");
}
let qPeak = 0, qTime, ascentG = 0;
for (let i = 1; i < e.meco * 4; ++i) {
  const t = i / 4, f = flight(t);
  const q = .5 * air(f.altitude) * f.speed ** 2;
  if (q > qPeak) { qPeak = q; qTime = t; }
  ascentG = Math.max(ascentG, magnitudeG(t, .1));
}
near(qTime, e.maxq, .75, "estimated dynamic pressure maximum");
near(flight(e.sonic).speed, .307, .002, "Mach 1 near 8 km");
near(flight(e.boosters).altitude, 148384 * .0003048, 1, "nominal separation height");
near(flight(e.boosters).speed, 3006 * .00044704, .025, "nominal separation speed");
near(ascentG, 3.3, .25, "no artificial load spike at core cutoff");

// JANNAF 2026 insertion figures, measured at the reconstructed split.
function orbitElements(t) {
  const p = position(t), v = velocity(t), mu = 398600.4418;
  const h = p.clone().cross(v);
  const a = 1 / (2 / p.length() - v.lengthSq() / mu);
  const ecc = Math.sqrt(1 - h.lengthSq() / (mu * a));
  return { low: a * (1 - ecc) - 6378.137, high: a * (1 + ecc) - 6378.137,
    inclination: MathUtils.radToDeg(h.angleTo(north)), period: 2 * Math.PI * Math.sqrt(a**3 / mu) };
}
const initial = orbitElements(e.split);
near(initial.low, 15.07 * 1.852, .02, "insertion perigee");
near(initial.high, 1200.21 * 1.852, .02, "insertion apogee");
near(initial.inclination, 28.475, .02, "inclination");
near(initial.period, 6468, 2, "insertion period");
near(velocity(e.split).length(), 27227.75 * .0003048, .00001, "insertion velocity");
near(orbitElements(e.apogee - 1).low, 185, 3, "safe perigee");
near(position(e.perigee).length() - 6378.137, 70145, 2, "second orbit high point");
near(position(e.tli).length() - 6378.137, 185.4, .3, "TLI near perigee");

// AROW J2000 positions before the ICPS burn, during it and on the
// independent coast. The last four samples were not used in the fit.
for (const [t, x, y, z] of [
  [561.007, -2035.37925, 5494.40638, 2984.95419],
  [621.003, -2511.374, 5378.50723, 2923.20939],
  [6541.539, 2546.55681, 5319.07469, 2887.14361],
  [6845.511, -85.344755, 5848.73742, 3171.87438],
  [7206.484, -3446.94750, 5625.71668, 3047.32317],
  [7570.457, -6718.95637, 4755.18675, 2571.54844],
  [8473.386, -12881.9744, 1387.4056, 736.215803],
  [9202.328, -16357.2761, -1608.57199, -893.872361],
  [12132.097, -24444.1687, -12634.1861, -6875.84782],
]) {
  const error = j2000(t, position(t)).distanceTo(new V(x, y, z));
  near(error, 0, t < e.apogeeEnd ? .8 : 4, "AROW position at " + t);
}

// Held-out JSC BET revF states, axes and all J2000 equator crossings.
for (const [t, r, speed] of [
  [25009.397, 59085.480498, 1.972115709],
  [63209.397, 70376.843153, 1.316524282],
  [103186.802, 56941.895928, 3.502149284],
  [130036.802, 124973.201924, 2.155294105],
  [179536.802, 208481.445717, 1.446485306],
  [254986.802, 295619.740166, .983962297],
  [433486.802, 413142.40687, .415166044],
  [666488, 243628.280147, 1.233716300],
  [720038, 168161.413993, 1.728634487],
]) {
  near(flight(t).point.length(), r, .013, "BET radius at " + t);
  near(velocity(t).length(), speed, .00012, "BET inertial speed at " + t);
}
const states = orionStates.map(r => row(...r));
for (const [t, sign] of [[89713.750911, 1], [92977.251096, -1], [781939.95703, 1]]) {
  assert(interpolate(states, t - .001).z * sign < 0);
  assert(interpolate(states, t + .001).z * sign > 0);
}
for (const [t, x, y, z] of [
  [48765, .8565, -.1384, .4972], [90885, -.922, .3528, -.1596],
  [361690, .4666, -.4895, .7367], [433536, .4429, .8331, -.3313],
  [706700, -.6215, -.203, .7567],
]) {
  const axis = new V(0, 1, 0).applyQuaternion(flight(t).attitude2);
  const inertial = new V(axis.x, -axis.z, axis.y).applyAxisAngle(north, theta(t));
  near(MathUtils.radToDeg(j2000(t, inertial).angleTo(new V(x, y, z))), 0, .5, "BET nose direction");
}

for (const [t, label] of [
  [e.apogee - .1, "Earth-fixed speed"], [e.apogee, "Inertial speed"], [e.tli, "Inertial speed"],
  [e.soi, "Lunar velocity"], [e.far, "Lunar velocity"], [e.exit, "Inertial speed"],
  [e.entry, "Inertial speed"], [e.entry + 1, "Earth-fixed speed"],
]) assert.equal(artemisSpeedLabel(flight(t)), label);
for (const t of [e.soi, e.exit]) {
  const f = flight(t);
  near(f.point.distanceTo(f.moon) - 1737.4, 39993 * 1.609344, .03, "SOI altitude");
}
const pass = flight(e.flyby);
assert(pass.local && pass.lunarGeo && pass.axes);
near(pass.altitude, 6544.974, .015, "lunar closest approach");
near(flight(e.far).point.length(), 413145.451, .015, "geocentric maximum");
for (const direction of [-1, 1]) {
  assert(flight(e.flyby + direction * 90).altitude > pass.altitude);
  assert(flight(e.far + direction * 90).point.length() < flight(e.far).point.length());
}
for (const [key, sign] of [["set", 1], ["hidden", -1], ["rise", -1], ["clear", 1]]) {
  const f = flight(e[key]);
  const earth = f.point.clone().negate(), moon = f.moon.clone().add(earth);
  const tangent = Math.asin(1737.4 / moon.length()) + sign * Math.asin(6371 / earth.length());
  near(earth.angleTo(moon), tangent, 2e-6, key);
}

// The lower-energy level-off stays well below Artemis I's skip apex.
near(flight(e.entry).altitude, 121.92, .002, "400,000 ft");
near(flight(e.entry).speed, 11.001, .003, "entry velocity");
near(flight(e.entry + 240).altitude, 64.20, .2, "shallow level-off");
let first = 0, last = 0;
for (let i = 1; i < e.cover - e.entry; i++) {
  const g = magnitudeG(e.entry + i, .5);
  if (i < 240) first = Math.max(first, g);
  else last = Math.max(last, g);
}
near(first, 3.936, .08, "forecast peak load");
near(last, 3.6, .12, "late deceleration");
for (const [t, height] of [[e.cover, 7.27], [e.drogue, 6.87], [e.mains, 1.69]])
  near(flight(t).altitude, height, .06, "estimated parachute sequence");
let previous = Infinity;
for (let i = 0; i < (e.splash - e.cover) * 10; i++) {
  const f = flight(e.cover + i / 10);
  assert(f.altitude > 0 && f.altitude < previous, "downward under chutes");
  previous = f.altitude;
}
near(flight(e.splash - .02).speed, 20 * .00044704, .00045, "water contact");
assert.equal(flight(e.splash).speed, 0);
near(flight(e.splash).point.distanceTo(flight(e.end).point), 0, 1e-7, "geographic location held afloat");
for (const [, t] of artemis2.events) {
  const a = flight(t - .001), b = flight(t + .001);
  assert(a.point.distanceTo(b.point) < .03 + a.point.length() * 1.5e-7, "continuous position at " + t);
  assert(a.forward.angleTo(b.forward) < .001, "continuous heading at " + t);
  assert(a.attitude2.angleTo(b.attitude2) < .001, "continuous orientation at " + t);
  near(a.forward.clone().cross(a.up).dot(a.right), 1, 1e-9, "camera basis");
  near(a.point.distanceTo(flight(t - .001).point), 0, 1e-8, "rewind position");
}
console.log("Artemis II launch, Earth orbits, BET trajectory and attitude, free return and entry passed");
