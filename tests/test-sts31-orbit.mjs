import assert from "node:assert/strict";
import { eciToGeodetic, gstime, sgp4, twoline2satrec } from "satellite.js";
import { sts31, events as e, landingSite } from "../src/spacecraft/sts31-events.mjs";
import { rolloutMetres, sts31Geo, sts31Orbit } from "../src/spacecraft/sts31-orbit.js";
import { sts31Power } from "../src/spacecraft/sts31-power.mjs";
import { air, spin } from "../src/spacecraft/earth-flight.js";
import { fuelBudget } from "../src/spacecraft/engine-levels.js";

const flight = t => sts31Orbit(sts31.start + Math.round(t * 1000)).pos.flight;
const rad = Math.PI / 180;
const near = (a, b, eps) => assert(Math.abs(a - b) <= eps, a + " vs " + b);
const times = Object.values(e);
assert.equal(times.length, sts31.events.length);
assert(times.every((t, i) => !i || t > times[i - 1]));
for (const [key, stamp] of [
  ["lift", "24T12:33:50.990"], ["ignite", "24T12:33:44.420"],
  ["maxq", "24T12:34:43.000"], ["rightCut", "24T12:35:53.585"],
  ["leftCut", "24T12:35:53.705"], ["meco", "24T12:42:23.000"],
  ["tank", "24T12:42:39.000"], ["jet", "24T12:44:00.000"],
  ["oms", "24T13:16:26.900"], ["leak", "24T19:38:00.000"],
  ["trim", "24T19:43:05.000"], ["deploy", "25T19:37:51.000"],
  ["separate", "25T19:38:20.000"], ["separate2", "25T19:58:28.000"],
  ["retro", "29T12:37:36.050"], ["entry", "29T13:19:29.280"],
  ["touch", "29T13:49:56.250"], ["nose", "29T13:50:08.250"], ["stop", "29T13:50:58.250"],
]) {
  assert.equal(sts31.start + 1000 * e[key], Date.parse("1990-04-" + stamp + "Z"), key);
  assert.equal(sts31.events.find(([id]) => id === key)[3], "Recorded", key);
}
assert.equal(e.clear - e.hold, 172);
assert.equal(e.locked - e.gear, 6);
const pad = flight(0);
near(pad.geo.latitude / rad, sts31.lat, 1e-10);
near(pad.geo.longitude / rad, sts31.lon, 1e-10);
assert.equal(flight(e.hold).point.distanceTo(pad.point), 0);
near(flight(0).roll, Math.PI / 2, 1e-10);
near(flight(15).roll, Math.PI, 1e-10);

// 1976 Standard Atmosphere density estimate. NASA TM-2011-216142, 2-39.
let peak = 0, at;
for (let i = 0; i < 14000; i++) {
  const t = i / 100, f = flight(t);
  const q = .5e6 * air(f.altitude) * f.speed ** 2 / 47.880258;
  if (q > peak) { at = t; peak = q; }
}
near(at, e.maxq, .1);
near(peak, 656.3, 1);
near(flight(e.split).altitude, 159670 * .0003048, .1);
near(flight(e.split).speed, 4145 * .0003048, .005);
near(flight(e.meco).speed, 24768 * .0003048, .025);
for (const t of [...times, 52000, 64000, 188000, 200000, 272000, 284000]) {
  const prev = flight(t - .001), here = flight(t), next = flight(t + .001);
  const delta = prev.geocentric.distanceTo(next.geocentric);
  assert(delta <= .016 && Math.abs(delta * 500 - here.speed) < .002, "continuous at " + t);
  for (const v of [here.forward, here.right, here.up]) near(v.length(), 1, 1e-9);
  near(here.up.dot(here.forward), 0, 1e-9);
  assert(here.forward.angleTo(prev.forward) < .001);
  assert.deepEqual(flight(t), here, "seek " + t);
}
for (let t = e.split; t < e.meco; t += .5)
  assert(Math.abs(flight(t).speed - flight(t - .5).speed) / .5 < .030, "3 g limit " + t);

const fuel = fuelBudget({ e, engines: sts31Power(0) });
assert.deepEqual(sts31Power(-6.5).ssme.map(Boolean), [false, false, true]);
near(sts31Power(e.maxq).ssme[1], 67 / 104, .001);
assert(sts31Power(e.rightCut).srb[0] > 0 && !sts31Power(e.rightCut).srb[1]);
assert.deepEqual(sts31Power(e.oms + .05).oms.map(Boolean), [true, false]);
assert(sts31Power(e.retroCut - .1).oms[0] > 0 && !sts31Power(e.retroCut - .1).oms[1]);
assert.equal(sts31Power(e.jet + 1).rcs[2], 0);
assert.equal(sts31Power(e.separate2 + 1).rcs.at(-1), 1);
for (const [key, burning, end] of [
  ["ssme", 240, e.meco], ["srb", 63, e.leftCut],
  ["oms", e.deploy, e.retroCut], ["rcs", e.trim + 70, e.separate2 + 5],
]) {
  assert.equal(fuel(key, e.pad), 1);
  assert(fuel(key, burning) > .3 && fuel(key, burning) < .7, key);
  near(fuel(key, end), 0, .0001);
}

// Confirm the altitude envelope, nodal period and inertial inclination.
function revolution(start) {
  let low = Infinity, high = -Infinity, node = null;
  for (let t = start; t < start + 12000; t++) {
    const p = sts31Geo(t);
    if (p.latitude > 0 && sts31Geo(t - 1).latitude <= 0) {
      if (node) return { low, high, period: t - node };
      node = t;
    }
    if (t < start + 5800) {
      low = Math.min(low, p.height);
      high = Math.max(high, p.height);
    }
  }
}
const transfer = revolution(e.omsCut), orbit = revolution(e.deploy - 5800);
near(transfer.low, 310.80 * 1.852, 5);
near(transfer.high, 330.63 * 1.852, 5);
near(orbit.period, 5820, 20);
const released = flight(e.deploy);
near(released.altitude, 333.06 * 1.852, .2);
const inertial = released.motion.clone().add(released.rotation);
const pole = released.geocentric.clone().cross(inertial).normalize();
near(Math.acos(pole.y) / rad, 28.453, .05);
near(flight(e.entry).altitude, 121.92, .1);
near(flight(e.entry).inertialSpeed, 26120 * .0003048, .001);
near(flight(e.touch).speed, .0926, .0002);
near(flight(e.touch - .01).motion.dot(flight(e.touch - .01).up), -.0009144, .0001);
near(flight(e.nose).speed * 3600 / 1.852, 144, .3);
near(flight(e.brake).speed * 3600 / 1.852, 119, .3);
near(flight(e.stop).landingOffset.x, -8874 * .3048, .01);
near(rolloutMetres(e.touch), 0, 1e-8);
near(rolloutMetres(e.nose) + 20.29, (4564 - 1176) * .3048, .01);
near((flight(e.nose).pitch - flight(e.nose - .001).pitch) * 1000, 2.9, .01);
near(rolloutMetres(e.end), 8874 * .3048, .01);
for (let t = e.touch; t <= e.end; t += .05) {
  const r = flight(t);
  near(r.altitude, landingSite.altitude, 1e-10);
  near(r.landingOffset.z, 0, 1e-10);
  assert(r.speed <= flight(t - .01).speed + .00001);
}
assert.equal(flight(e.stop).speed, 0);
assert.equal(flight(e.stop).point.distanceTo(flight(e.end).point), 0);

// NASA JSC Gateway spacecraft nadirs, not photo centres. Held out from
// orbit construction. Roll-frame, UTC, latitude, longitude, height (km).
const checks = [
  ["71-33", "24T20:53:06", 18, -153.8, 615],
  ["71-34", "24T22:45:46", -8.7, -129.4, 613],
  ["71-35", "24T22:46:04", -9.3, -128.5, 613],
  ["71-43", "25T08:09:31", 20, 28.2, 617],
  ["71-46", "25T08:10:26", 18.7, 31.3, 615],
  ["71-47", "25T09:43:44", 23.2, -5.6, 617],
  ["71-85", "25T11:44:56", -16, 47, 615],
  ["71-86", "25T11:45:43", -17.1, 49.6, 615],
  ["71-87", "25T11:46:05", -17.7, 50.8, 615],
  ["72-80", "25T13:30:09", -26, 51.9, 617],
  ["72-91", "25T14:19:48", 26.9, -135.6, 617],
  ["72-93", "25T14:20:05", 27, -134.5, 617],
  ["76-14", "25T14:30:22", 26.6, -93.9, 619],
  ["73-8", "25T14:38:41", 17.6, -64.6, 617],
  ["73-9", "25T14:39:11", 16.8, -62.9, 617],
  ["76-24", "25T16:11:02", 23.2, -104.4, 617],
  ["76-026", "25T16:31:03", -8.9, -40.8, 615],
  ["76-27", "25T16:34:35", -14.7, -29.7, 617],
  ["76-40", "25T19:52:12", -20.4, -65.9, 619],
  ["73-60", "25T22:57:11", -6.5, -143.9, 617],
  ["73-73", "26T00:39:47", -16, -150.5, 619],
  ["76-97", "26T10:03:10", 14, 6.5, 619],
  ["73-100", "26T10:10:07", 2.4, 27.6, 617],
  ["75-1", "26T10:11:01", 0.8, 30.3, 617],
  ["75-11", "26T10:15:36", -7.2, 44.1, 617],
  ["75-13", "26T10:18:28", -12, 53, 619],
  ["77-15", "26T11:28:07", 27.5, -61, 619],
  ["77-17", "26T11:46:17", 3.7, 0.7, 617],
  ["75-31", "26T11:58:34", -17.1, 38.9, 619],
  ["77-26", "26T12:02:45", -22.6, 53.2, 619],
  ["75-65", "26T16:28:22", 17.5, -99.8, 617],
  ["78-21", "26T16:29:22", 16, -96.4, 617],
  ["75-66", "26T16:30:35", 14.2, -92.6, 617],
  ["89-4", "26T16:32:21", 11.3, -86.8, 617],
  ["89-13", "26T16:36:21", 4.4, -74.5, 617],
  ["89-33", "26T16:46:20", -12.9, -44, 619],
  ["87-12", "26T17:11:02", -24.6, 47.4, 617],
  ["74-7", "26T18:28:10", -20.3, -52, 619],
  ["89-88", "26T18:29:47", -22.2, -46.6, 619],
  ["74-14", "26T19:37:28", 23.3, -164.8, 617],
  ["75-93", "26T20:07:56", -23.6, -66.7, 619],
  ["87-13", "26T20:21:35", -27.1, -13.8, 619],
  ["87-14", "26T20:22:09", -26.7, -11.6, 619],
  ["80-30", "26T22:52:43", 21.5, 151.3, 617],
  ["80-32", "26T22:54:09", 19.6, 156.2, 617],
  ["74-69", "26T22:55:33", 17.7, 161, 617],
  ["74-70", "26T22:57:13", 15.2, 166.5, 617],
  ["80-43", "26T22:59:46", 11.1, 174.6, 617],
  ["80-65", "26T23:11:08", -8.7, -150.7, 617],
  ["79-30", "27T06:58:57", 18.8, 34.7, 617],
  ["79-31", "27T06:59:06", 18.6, 35.2, 617],
  ["79-37", "27T07:00:33", 16.5, 40, 617],
  ["79-52", "27T07:03:31", 11.9, 49.6, 617],
  ["79-54", "27T07:04:15", 10.6, 51.9, 617],
  ["79-63", "27T07:10:25", 0, 70.7, 617],
  ["79-86", "27T07:30:55", -27.7, 139.8, 619],
  ["82-64", "27T10:19:30", 7.8, 7.6, 617],
  ["82-66", "27T10:20:02", 6.9, 9.3, 617],
  ["87-36", "27T15:05:02", 16.1, -82.5, 617],
  ["87-45", "27T15:11:49", 4.9, -61.3, 617],
  ["87-51", "27T15:16:09", -2.7, -48.2, 617],
  ["81-28", "28T07:02:13", 27.4, -7.3, 613],
  ["91-87", "28T15:19:19", 11.8, -84.1, 613],
  ["84-59", "28T15:22:50", 5.8, -73.2, 615],
  ["84-60", "28T15:23:08", 5.3, -72.3, 615],
  ["86-16", "29T07:28:48", 8.8, 34.5, 615],
];

// A single central NORAD solution extrapolated across all five days
// provides a reproducible baseline for the staged orbit reconstruction.
const norad = twoline2satrec(
  "1 20579U 90 37  A 90117.10416666  .00002331  00000-0  25599-3 0   432",
  "2 20579  28.4724 214.4778 0006679 321.4080 256.4255 14.84204124   381",
);
const theta = gstime(new Date(sts31.start));
function baseline(t) {
  const elapsed = (sts31.start - Date.UTC(1990, 0, 0)) / 1000 + t - 86400 * norad.epochdays;
  return eciToGeodetic(sgp4(norad, elapsed / 60).position, theta + t * spin);
}
function stats(rows) {
  const n = rows.length;
  const bias = rows.reduce((a, b) => a + b, 0) / n;
  const rms = Math.hypot(...rows) / Math.sqrt(n);
  const worst = Math.max(...rows.map(Math.abs));
  return { n, bias, rms, worst };
}
// Freeze pass direction across both solutions. A phase slip must fail
// the crossing test rather than change the group an exposure belongs to.
const ascending = new Set(["72-91", "72-93", "87-12", "87-13", "87-14"]);
function audit(sample) {
  const north = [], south = [], altitude = [], longitude = [];
  for (const [id, stamp, lat, lon, height] of checks) {
    const t = (Date.parse("1990-04-" + stamp + "Z") - sts31.start) / 1000;
    const direction = ascending.has(id) ? 1 : -1;
    const residual = t => (sample(t).latitude / rad - lat) * direction;
    let a = t - 150, b = t + 150;
    assert(residual(a) < 0 && residual(b) > 0, id);
    for (let i = 0; i < 28; i++) {
      const m = (a + b) / 2;
      if (residual(m) < 0) a = m;
      else b = m;
    }
    (direction === 1 ? north : south).push((a + b) / 2 - t);
    altitude.push(sample(t).height - height);
    longitude.push(sample(t).longitude / rad - lon);
  }
  return { north: stats(north), south: stats(south), altitude: stats(altitude), longitude: stats(longitude) };
}
const before = audit(baseline), after = audit(sts31Geo);
console.log({ before, after, transfer, orbit, peak, at });
for (const key of ["north", "south"]) assert(after[key].rms < before[key].rms);
assert.equal(after.north.n, 5);
assert.equal(after.south.n, 61);
assert(after.north.rms < 6 && after.north.worst < 12.1);
assert(after.south.rms < 5.3 && after.south.worst < 11);
assert(after.altitude.rms < 1.4 && after.longitude.rms < .31);
