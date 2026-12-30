import assert from "node:assert/strict";
import { GeoVector, RotateVector, Rotation_EQJ_EQD, SiderealTime } from "astronomy-engine";
import { eciToGeodetic, gstime, propagate, twoline2satrec } from "satellite.js";
import { Vector3 as V } from "three";
import { solarClearance } from "../src/rendering/sunlight.js";
import { events as e, vostok1 as m } from "../src/spacecraft/vostok-events.mjs";
import { retroAxis, vostokGeo, vostokOrbit } from "../src/spacecraft/vostok-orbit.js";
import { brakeThrottle } from "../src/spacecraft/vostok-power.mjs";

const date = t => new Date(m.start + Math.round(t * 1000));
const at = t => vostokOrbit(date(t)).pos.flight;
const deg = 180 / Math.PI;
const near = (x, expected, tolerance, name) =>
  assert(Math.abs(x - expected) <= tolerance, `${name}: ${x} vs ${expected} ± ${tolerance}`);

// NIIP-5 operational report, pp. 59–61, and OKB-1 preliminary report,
// pp. 42–45. Commands and measured physical contacts are distinct.
assert.equal(date(0).toISOString(), "1961-04-12T06:06:59.700Z");
assert.deepEqual([e.split, e.steering, e.links, e.sideCut, e.joints, e.free],
  [119.50, 119.53, 119.84, 120.08, 120.68, 120.70]);
assert.deepEqual([e.fairingCommand, e.fairing, e.fairing1], [154.64, 155.55, 155.63]);
assert.deepEqual([e.backup, e.preliminary, e.thirdCut, e.release, e.deploy],
  [305.20, 306.25, 677.08, 687.08, 687.10]);
assert.deepEqual([e.pressurise, e.retro, e.nominal, e.loss, e.retroCut],
  [4684.5, 4686.7, 4688.2, 4726.7, 4728.5]);
for (const [key, clock] of [["deploy", "06:18:26.800"], ["pressurise", "07:25:04.200"],
  ["separate", "07:36:00.000"], ["capsuleLand", "07:48:00.000"], ["land", "07:53:00.000"]])
  assert.equal(date(e[key]).toISOString(), "1961-04-12T" + clock + "Z");
assert.equal(Object.keys(e).length, m.events.length);
for (const key of m.phases) assert(Number.isFinite(e[key]), key);
for (const [index, [key, t, , label]] of m.events.entries()) {
  assert(m.notes[key] && (!index || t > m.events[index - 1][1]), key);
  if (["entry", "eject", "third", "core", "cutoff", "peak", "maxq"].includes(key))
    assert.notEqual(label, "Recorded");
  const { pos, geo, period } = vostokOrbit(date(t));
  assert(pos.vostok && pos.mission === m && !pos.absent);
  assert.equal(period, 89.44 * 60000);
  assert.equal(pos.flight.t, t);
  assert.deepEqual(geo, vostokGeo(t));
  const f = at(t);
  at(t + 8);
  at(t - 8);
  assert.deepEqual(at(t), f, "seek and rewind " + key);
  if (t < e.land && t > 0 && t !== e.eject) {
    const left = at(t - .01), right = at(t + .01);
    assert(left.motion.distanceTo(right.motion) < .004, "velocity jump at " + key);
    assert(left.forward.angleTo(right.forward) < .003, "frame jump at " + key);
  }
}
for (const t of [e.pad - .01, e.end + .01]) assert(vostokOrbit(date(t)).pos.absent);

near(at(0).geo.latitude * deg, m.lat, 1e-9, "pad latitude");
near(at(0).geo.longitude * deg, m.lon, 1e-9, "pad longitude");
assert.equal(at(0).altitude, 0);
assert.equal(at(0).speed, 0);
for (let t = 0; t <= e.end; t += 1.25) {
  const f = at(t);
  near(f.point.length(), 6371 + f.altitude, 1e-8, "scene radius");
  near(Math.asin(f.up.y) * deg, f.geo.latitude * deg, 1e-8, "scene latitude");
  near(f.forward.clone().cross(f.up).dot(f.right), 1, 1e-10, "local axes");
  near(f.velocity.length(), f.inertialSpeed, 1e-10, "inertial speed");
  assert(f.altitude >= 0 && f.speed < 7.7);
  if (t > 0 && t < e.land && Math.abs(t - e.eject) > .1)
    near(at(t + .04).geocentric.distanceTo(at(t - .04).geocentric) / .08,
      f.speed, .00025, "Earth-fixed speed at " + t);
}
const pressure = t => .5 * .41351 * (.19476 / .41351) ** ((at(t).altitude - 10) / 5)
  * (at(t).speed * 1000) ** 2;
for (const t of [e.maxq - .5, e.maxq + .5]) assert(pressure(e.maxq) > pressure(t));

// Radius relative to the equatorial reference in the historical orbit
// solution differs from mapped height, especially near the latitude extrema.
const insertion = at(e.deploy), high = at(e.apogee);
near(insertion.geocentric.length() - 6378.245, 181, 1, "insertion radius");
near(high.geocentric.length() - 6378.245, 327, 1, "apogee radius");
for (const t of [e.apogee - 2, e.apogee + 2])
  assert(high.geocentric.length() > at(t).geocentric.length());
const normal = insertion.geocentric.clone().cross(insertion.motion.clone().add(insertion.rotation)).normalize();
near(Math.acos(normal.y) * deg, 64.95, .15, "inclination relative to 1961 equator");
near(insertion.inertialSpeed, 7.843, .012, "insertion km/s");
near(high.inertialSpeed, 7.671, .012, "apogee km/s");

function clearance(t) {
  const d = date(t), f = at(t);
  const sun = RotateVector(Rotation_EQJ_EQD(d), GeoVector("Sun", d, true));
  const direction = new V(sun.x, sun.z, -sun.y)
    .applyAxisAngle(new V(0, 1, 0), -SiderealTime(d) * 15 / deg)
    .multiplyScalar(149597870.7).sub(f.point).normalize();
  return solarClearance(f.altitude, direction.dot(f.up));
}
assert(clearance(e.night) < 0 && clearance(e.sunrise - 15) < 0 && clearance(e.sunrise) > 0);

// Compare two solutions against the same 16 timed parallels from the
// independent Energia reconstruction, Keldysh table 7. No measured 1961
// latitude series is implied. The reference times are minutes after
// 06:00 UTC, seconds, geographic degrees north and east.
const south = [
  [23, 14, 63.60, 143.80], [28, 14, 51.94, 174.86], [30, 1, 45.93, -177.90],
  [33, 14, 35.47, -169.48], [38, 14, 17.55, -159.94], [43, 14, -.73, -152.47],
  [48, 14, -18.83, -145.02], [53, 14, -36.25, -135.55], [58, 14, -52.04, -120.32],
  [63, 14, -62.32, -91.11],
];
const north = [
  [68, 14, -63.64, -47.81], [73, 14, -52.66, -17.64], [75, 21, -46.03, -9.84],
  [78, 14, -36.88, -1.93], [83, 14, -19.34, 7.74], [85, 5, -12.63, 10.66],
];
// Joel Runes reconstruction, Keldysh listing 1, in fixed-width TLE columns.
const tle = twoline2satrec(
  "1 00103U 61012A   61102.25000000  .00800000  00000-0  00000-0 0    13",
  "2 00103  64.9500 327.8034 0110269  60.0000 301.0898 16.12052146    09",
);
const baseline = t => eciToGeodetic(propagate(tle, date(t)).position, gstime(date(t)));
function compare(rows, direction, sample) {
  let sum = 0, squared = 0, worst = 0, worstLongitude = 0;
  for (const [minutes, seconds, latitude, longitude] of rows) {
    const reference = minutes * 60 + seconds - 419.7;
    const residual = t => direction * (sample(t).latitude * deg - latitude);
    let [lo, hi] = direction > 0 ? [3545, 4790] : [895, 3500];
    assert(residual(lo) < 0 && residual(hi) > 0);
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      if (residual(mid) < 0) lo = mid;
      else hi = mid;
    }
    const error = lo - reference;
    sum += error;
    squared += error ** 2;
    worst = Math.max(worst, Math.abs(error));
    const lon = sample(reference).longitude * deg;
    worstLongitude = Math.max(worstLongitude, Math.abs((lon - longitude + 540) % 360 - 180));
  }
  const n = rows.length;
  return { n, bias: sum / n, rms: Math.sqrt(squared / n), worst, worstLongitude };
}
for (const [rows, direction] of [[north, 1], [south, -1]]) {
  const before = compare(rows, direction, baseline);
  const after = compare(rows, direction, vostokGeo);
  console.log(direction > 0 ? "Northbound" : "Southbound", { before, after });
  assert(after.rms < before.rms && after.worst < before.worst);
  assert(Math.abs(after.bias) < Math.abs(before.bias) && after.worstLongitude < 3);
  assert(after.rms < 38 && after.worst < (direction > 0 ? 47 : 64));
}

// Physical boundaries are sampled independently of the timeline labels.
near((e.retroCut - e.pressurise), 44, 1e-6, "retro timer");
assert.equal(brakeThrottle(e.retro), 0);
assert.equal(brakeThrottle(e.nominal), 1);
assert.equal(brakeThrottle(e.retroCut), 0);
const burn = at((e.nominal + e.loss) / 2);
assert(retroAxis(burn).dot(burn.forward) < -.98);
const entry = at(e.entry);
near(entry.altitude, 100, .1, "entry altitude");
const direction = entry.motion.clone().add(entry.rotation).normalize();
near(deg * Math.asin(direction.dot(entry.geocentric.clone().normalize())), -2.013, .05, "entry angle");
const g = (at(e.peak - .5).speed - at(e.peak + .5).speed) / .00980665;
assert(g > 8 && g < 10);
near(at(e.eject).altitude, 7, .05, "ejection height");
assert.equal(at(e.eject).capsuleOffset.length(), 0);
near(at(e.eject + .01).capsuleOffset.length() / .01, 20, .05, "ejection m/s");
near(at(e.capsuleDrogue).capsule.altitude, 4, .001, "capsule drogue");
near(at(e.capsuleMain).capsule.altitude, 2.5, .001, "capsule main");
near(at(e.main).altitude, 3.5, .001, "pilot main");
near(at(e.reserve).altitude, 2, .001, "pilot reserve");
for (let t = e.eject; t < e.land; t += .25) {
  const f = at(t), next = at(t + .25);
  assert(f.altitude > next.altitude && f.capsule.altitude >= next.capsule.altitude);
  assert.deepEqual(f.capsule.geo, vostokGeo(t, true));
  near(f.capsuleOffset.y, (f.capsule.altitude - f.altitude) * 1000, 1e-6, "vertical separation");
}
assert.equal(at(e.capsuleLand).capsule.speed, 0);
assert(at(e.capsuleLand).speed > 0);
near(at(e.land - .01).speed * 1000, 5, .01, "pilot touchdown m/s");
for (const t of [e.land, e.end]) {
  const f = at(t);
  assert.equal(f.altitude + f.capsule.altitude + f.speed + f.capsule.speed, 0);
  near(f.geo.latitude * deg, 51 + 16 / 60, 1e-8, "landing latitude");
  near(f.geo.longitude * deg, 45 + 59 / 60, 1e-8, "landing longitude");
  near(f.capsule.point.distanceTo(f.point), 1.5, .001, "landing separation km");
}
