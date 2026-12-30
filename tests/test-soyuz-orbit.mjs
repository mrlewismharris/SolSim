import assert from "node:assert/strict";
import { GeoVector, RotateVector, Rotation_EQJ_EQD, SiderealTime } from "astronomy-engine";
import { ecfToLookAngles, eciToGeodetic, geodeticToEcf, gstime, sgp4, twoline2satrec } from "satellite.js";
import { Vector3 as V } from "three";
import { soyuzPose } from "../src/camera/soyuz-broadcast.mjs";
import { solarClearance } from "../src/rendering/sunlight.js";
import { air, gravityJ2, spin } from "../src/spacecraft/earth-flight.js";
import { events as e, plannedEvents as p,
  soyuz5, soyuz5Planned } from "../src/spacecraft/soyuz-events.mjs";
import { compareTime, isSoyuz, soyuzScenarios } from "../src/spacecraft/soyuz-scenarios.mjs";
import { replayBounds } from "../src/ui/replay-timeline.mjs";
import { soyuzGeo, soyuzOrbit } from "../src/spacecraft/soyuz-orbit.js";
import { apollo11, events as apollo } from "../src/spacecraft/apollo-events.mjs";
import { apolloOrbit } from "../src/spacecraft/apollo-orbit.js";
import { soyuzPower } from "../src/spacecraft/soyuz-power.mjs";

const date = t => new Date(soyuz5.start + Math.round(t * 1000));
const at = (t, m = soyuz5) => soyuzOrbit(date(t), m).pos.flight;
const theta0 = gstime(date(0));
const pole = new V(0, 1, 0);
// Rotate SolSim's Earth-fixed coordinates (Y north) into the inertial
// frame (Z north) used by the propagator and the archived tracking data.
function inertial(v, t) {
  const r = v.clone().applyAxisAngle(pole, theta0 + spin * t);
  return new V(r.x, -r.z, r.y);
}
const deg = 180 / Math.PI;
const near = (x, expected, tolerance, name) =>
  assert(Math.abs(x - expected) <= tolerance, `${name}: ${x} vs ${expected} ± ${tolerance}`);

// UTC from the launch, rendezvous, first landing opportunity and recovery
// records cited in docs/soyuz-history.md. Timed radio silence constrains
// the separation attempt. Physical release of the PAO is reconstructed.
for (const [key, clock] of [["lift", "15T07:04:56.800"], ["deploy", "15T07:13:51.800"],
  ["rendezvous", "16T07:37:00.000"], ["kilometre", "16T07:47:55.000"],
  ["dock", "16T08:20:00.000"], ["undock", "16T12:55:00.000"], ["solo", "17T06:50:47.000"],
  ["missed", "18T05:48:49.000"], ["separate", "18T07:32:41.000"], ["land", "18T07:59:12.000"]])
  assert.equal(date(e[key]).toISOString(), "1969-01-" + clock + "Z");
assert.equal(p.retro, e.missed);
assert.equal(date(p.land).toISOString(), "1969-01-18T06:30:00.000Z");
assert.equal(p.release, p.separate);
assert(e.separate < e.nose && e.nose < e.recorder && e.recorder < e.seal && e.seal < e.release);
for (const key of ["fault", "snag", "fan", "camera", "missed", "nose", "recorder", "seal", "twist"])
  assert(key in e && !(key in p));
assert.deepEqual(soyuzScenarios, [soyuz5, soyuz5Planned]);
for (const [m, times] of [[soyuz5, e], [soyuz5Planned, p]]) {
  assert(isSoyuz(m));
  assert.deepEqual(replayBounds(m), { start: +date(times.pad), end: +date(times.end) });
  assert.equal(new Set(m.events.map(([key]) => key)).size, m.events.length);
  for (const key of m.phases) assert(Number.isFinite(times[key]), key);
  for (const [i, [key, t, title, grade]] of m.events.entries()) {
    assert(title && m.notes[key] && (!i || t > m.events[i - 1][1]), key);
    assert.equal(t, times[key]);
    if (m.planned) assert.equal(grade, "Predicted");
    else if (["maxq", "free", "core", "retro", "separate", "entry", "release", "peak", "drogue"].includes(key))
      assert.equal(grade, "Reconstructed");
    const { pos, geo, period } = soyuzOrbit(date(t), m);
    const f = pos.flight;
    assert(pos.soyuz && !pos.absent && pos.mission === m && f.mission === m && f.e === times);
    assert.equal(f.t, t);
    assert.equal(f.planned, m.planned);
    const minutes = t < e.correction ? 88.66 : t < e.dock ? 88.92 : t < e.adjust ? 88.85 : 88.6;
    assert.equal(period, minutes * 60000);
    assert.deepEqual(geo, soyuzGeo(t, m));
    if (t <= e.missed) assert.deepEqual(geo, soyuzGeo(t, soyuz5Planned));
    const right = at(t + .01, m), left = at(t - .01, m);
    assert.deepEqual(at(t, m), f, "rewind " + key);
    if (t !== times.land) assert(left.motion.distanceTo(right.motion) < .003, "speed jump at " + key);
    assert(left.forward.angleTo(right.forward) < .003, "frame jump at " + key);
  }
  for (const t of [times.pad - .01, times.end + .01]) assert(soyuzOrbit(date(t), m).pos.absent);
}

// The rescue and airliner only move the camera. The capsule stays put.
for (const [key, seconds] of [["open", 14], ["egress", 21], ["outside", 34], ["airliner", 45],
  ["reportPosition", 55], ["rescue", 65], ["rescueLand", 84], ["approachCrew", 90], ["found", 102], ["end", 114]]) {
  assert.equal(e[key], e.land + seconds);
  const f = at(e[key], soyuz5);
  assert.equal(f.speed, 0);
  assert.deepEqual(f.geo, soyuzGeo(e.land));
  if (key !== "end") assert(!(key in p));
  near(compareTime(compareTime(e[key], soyuz5), soyuz5Planned), e[key], 1e-6, "compare during recovery");
}
assert.equal(at(e.end).stage, "Crew located");

near(at(0).geo.latitude * deg, 45.9203, 1e-9, "pad latitude");
near(at(0).geo.longitude * deg, 63.3423, 1e-9, "pad longitude");
assert.equal(at(0).altitude + at(0).speed, 0);
near(at(0).inertialSpeed, .324, .001, "pad rotation km/s");
for (let t = 1; t < e.missed; t += t < e.deploy ? 1 : 20) {
  const f = at(t);
  near(f.point.length(), 6371 + f.altitude, 1e-8, "scene radius");
  near(Math.asin(f.up.y) * deg, f.geo.latitude * deg, 1e-8, "scene latitude");
  near(f.forward.clone().cross(f.up).dot(f.right), 1, 1e-10, "local axes");
  near(f.velocity.length(), f.inertialSpeed, 1e-10, "inertial speed");
  assert(f.altitude > 0 && f.speed < 7.7 && f.dockingRange >= 0);
  near(at(t + .04).geocentric.distanceTo(at(t - .04).geocentric) / .08,
    f.speed, .00025, "Earth-fixed speed at " + t);
}

// Check the rocket-to-orbit handoff on the projected path as well as
// the physical vectors above. Adjacent 10 ms intervals, in m/s.
function handover(sample, t) {
  const p = sample(t).point;
  const incoming = p.clone().sub(sample(t - .01).point);
  const outgoing = sample(t + .01).point.sub(p);
  return incoming.distanceTo(outgoing) * 1e5;
}
assert(handover(at, e.thirdCut) < .25);
const pressure = t => .5 * air(at(t).altitude) * (at(t).speed * 1000) ** 2;
const maximum = pressure(e.maxq);
near(maximum, 48400, 500, "estimated peak pressure Pa");
for (let t = 0; t < e.deploy; t += .1) assert(pressure(t) <= maximum);
const insertion = at(e.deploy);
const axis = insertion.geocentric.clone().cross(insertion.motion.clone().add(insertion.rotation)).normalize();
near(Math.acos(axis.y) * deg, 51.69, .05, "equator of date inclination");
near(insertion.inertialSpeed, 7.79, .03, "insertion km/s");
near(Math.asin(insertion.up.dot(insertion.motion) / insertion.speed) * deg, 0, .1, "insertion climb");

// The engine and the path should point the same way throughout Block I
// flight. The earlier single cubic missed by 76° just after core release.
// Compare against an ideal full-thrust burn, excluding the shutdown ramp.
const thrust = 30.38 * 9.80665, flow = 30.38 / 326; // kN and tonnes/s
const angles = [], errors = [];
for (let t = e.core + .1; t < e.thirdCut - .23; t += .5) {
  const f = at(t);
  const a = specificForce(t, soyuz5, .04);
  const mass = 25.45 + 6.585 - flow * (t - e.core + (e.core - e.third) / 2);
  const angle = a.angleTo(inertial(soyuzPose(f).axis, t)) * deg;
  angles.push(angle);
  errors.push(a.length() * 1000 - thrust / mass);
  if (t < e.core + 5) near(a.length() * 1000, thrust / mass, .1, "core opening acceleration");
}
const alignment = statistics(angles), acceleration = statistics(errors);
console.log("Block I axis (degrees)", alignment, "acceleration error (m/s²)", acceleration);
assert(alignment.rms < 1.5 && alignment.worst < 2.5);
assert(acceleration.rms < 1.7 && acceleration.worst < 2.6);

// The two Soyuz 4 revolution 14 element sets in Grahn's archive give
// independent bounds on when Shatalov could first see the climbing rocket.
const observer = [
  ["1 03654U 69004  A 69015.16597083  .00674126 +00000-0 +00000-0 0 00051",
   "2 03654 051.7253 231.7676 0012354 019.9762 340.1643 16.22156289000142", 133, 1394],
  ["1 03654U 69004  A 69015.16603928  .00078885 +00000-0 +00000-0 0 00046",
   "2 03654 051.7048 231.7568 0013689 038.6361 321.5540 16.21627351000140", 139, 1467],
];
for (const [l1, l2, sighting, range] of observer) {
  const sat = twoline2satrec(l1, l2);
  const epoch = (Date.UTC(1969, 0, 1) - soyuz5.start) / 1000 + (sat.epochdays - 1) * 86400;
  const soyuz4 = t => new V().copy(sgp4(sat, (t - epoch) / 60).position);
  const soyuz5Position = t => inertial(at(t).geocentric, t);
  const radii = new V(6378.137, 6378.137, 6356.7523142);
  // Scaling by the WGS 84 radii turns the obstruction into a unit sphere.
  function visible(t) {
    const p = soyuz5Position(t).divide(radii);
    const d = soyuz4(t).divide(radii).sub(p);
    return p.addScaledVector(d, Math.max(0, Math.min(1, -p.dot(d) / d.lengthSq()))).length() > 1;
  }
  assert(!visible(sighting - .5) && visible(sighting + .5));
  near(soyuz4(e.deploy).distanceTo(soyuz5Position(e.deploy)), range, .5, "insertion range km");
}

// Mishin tables and TASS. The reference heights have no stated datum. Compare
// radius above 6378.137 km consistently, including the wider residuals
// following the burns. Check the decay through to the last full orbit.
function apsides(start) {
  let low = Infinity, high = 0, minHeight = Infinity, maxHeight = 0;
  for (let t = start; t < start + 5330; t += 5) {
    const { geocentric, altitude } = at(t), h = geocentric.length() - 6378.137;
    minHeight = Math.min(minHeight, altitude);
    maxHeight = Math.max(maxHeight, altitude);
    low = Math.min(low, h);
    high = Math.max(high, h);
  }
  return [low, high, minHeight, maxHeight];
}
const first = apsides(e.deploy), raised = apsides(e.correctionCut), docked = apsides(e.dock);
const adjusted = apsides(e.adjustCut), last = apsides(e.retro - 5340);
near(first[0], 200.4, 1, "first perigee");
near(first[1], 230, 1, "first apogee");
near(raised[0], 211.2, 11, "raised perigee");
near(raised[1], 253.1, 12, "raised apogee");
near(docked[0], 209, 9, "docked perigee");
near(docked[1], 250, 11, "docked apogee");
// Also test the height datum used by the instruments.
near(raised[2], 211.2, 1, "post-burn minimum ellipsoid height");
near(raised[3], 253.1, 1, "post-burn maximum ellipsoid height");
near(docked[2], 209, 3, "docked minimum ellipsoid height");
near(docked[3], 250, 3, "docked maximum ellipsoid height");
near(adjusted[0], 201, 2, "solo correction perigee");
near(adjusted[1], 229, 5, "solo correction apogee");
assert(raised[1] > first[1] && last[0] < adjusted[0] && last[1] < adjusted[1]);
const nodes = [];
for (let t = e.deploy; t < e.retro - 10; t += 10) {
  if (soyuzGeo(t).latitude >= 0 || soyuzGeo(t + 10).latitude < 0) continue;
  let lo = t, hi = t + 10;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (soyuzGeo(mid).latitude < 0) lo = mid;
    else hi = mid;
  }
  nodes.push(lo);
}
assert.equal(nodes.length, 48);
near(nodes[1] - nodes[0], 88.66 * 60, 7, "initial nodal period");
near(nodes[6] - nodes[5], 88.92 * 60, 4, "corrected nodal period");
near(nodes[18] - nodes[17], 88.85 * 60, 2, "docked nodal period");
assert(nodes[34] < e.adjust && e.adjustCut < nodes[35]);
near(nodes[36] - nodes[35], 88.6 * 60, 11, "solo nodal period");
assert(nodes.at(-1) - nodes.at(-2) < nodes[6] - nodes[5]);
// Original diagram transcription used in the one-epoch baseline.
const tle = twoline2satrec(
  "1 03656U 69005A   69015.71883878  .00700000  00000-0  00000-0 0  0001",
  "2 03656  51.6856 228.6785 0017410  66.1302 294.1547 16.19091000    78",
);
assert.equal(tle.satnum, "03656");
const epoch = (Date.UTC(1969, 0, 15) - soyuz5.start) / 1000 + .71883878 * 86400;
near(nodes[6], epoch, .1, "rev 7 element epoch");
const baseline = t => eciToGeodetic(sgp4(tle, (t - epoch) / 60).position, theta0 + spin * t);

// Digitised centres of unobscured timing markers on Grahn's 16 January
// docking map, original 591 × 382 raster. [hour, minute, column, row].
const south = [
  [5, 46, 22, 162.5], [5, 51, 41, 195.5], [5, 56, 60.5, 229.5],
  [6, 1, 83.5, 260.5], [7, 11, 557.5, 137.5], [7, 16, 578.5, 170.5],
  [7, 21, 8.5, 203.5], [7, 26, 28, 236.5], [7, 31, 52.5, 266.5],
  [8, 41, 526, 144.5], [8, 46, 546, 177.5], [8, 51, 564.5, 211.5],
  [8, 56, 585, 244.5], [9, 1, 23, 272.5],
];
const north = [
  [6, 21, 250.5, 276.5], [6, 26, 278.5, 248.5], [6, 31, 299.5, 216.5],
  [6, 36, 318.5, 183], [6, 41, 338.5, 149.5], [6, 46, 362, 118.5],
  [7, 51, 220.5, 270.5], [7, 56, 246.5, 241.5], [8, 1, 267.5, 208.5],
  [8, 6, 285.5, 175.5], [8, 11, 306.5, 142.5], [8, 16, 332, 112.5],
];
function crossingStats(rows, direction, at) {
  let sum = 0, square = 0, worst = 0, lon = 0;
  for (const [hour, minute, x, y] of rows) {
    const t = (Date.UTC(1969, 0, 16, hour, minute) - soyuz5.start) / 1000;
    const latitude = (190.5 - y) * 180 / 379, longitude = (x - 295.5) * 360 / 589;
    const residual = dt => direction * (at(t + dt).latitude * deg - latitude);
    let lo = -50, hi = 50;
    assert(residual(lo) < 0 && residual(hi) > 0);
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      if (residual(mid) < 0) lo = mid;
      else hi = mid;
    }
    sum += lo;
    square += lo * lo;
    worst = Math.max(worst, Math.abs(lo));
    lon = Math.max(lon, Math.abs((at(t).longitude * deg - longitude + 540) % 360 - 180));
  }
  return { n: rows.length, bias: sum / rows.length, rms: Math.sqrt(square / rows.length), worst, lon };
}
for (const [rows, direction] of [[north, 1], [south, -1]]) {
  const before = crossingStats(rows, direction, baseline);
  const after = crossingStats(rows, direction, soyuzGeo);
  assert(after.rms < before.rms && after.worst < before.worst && after.lon < before.lon);
  assert(Math.abs(after.bias) < Math.abs(before.bias));
  // Regression against the original replay on the very same raster.
  const [bias, rms, worst] = direction > 0 ? [-3.143, 3.716, 6.669] : [4.656, 5.728, 10.763];
  console.log(direction > 0 ? "Northbound" : "Southbound", {
    sgp4: before, earlierReplay: { bias, rms, worst }, after,
  });
  assert(Math.abs(after.bias) < Math.abs(bias) && after.rms < rms && after.worst < worst && after.lon < .62);
}

// Hold back three further AFSPC sets for the spacecraft, revolutions
// 4, 35 and 37. For each set compare its ascending equator crossing
// and its following descending crossing. The last two columns freeze
// the original J2-only replay's crossings in seconds since launch.
const checks = [
  ["1 03656U 69005  A 69015.53364038  .04999999 +00000-0 +00000-0 0 00026",
   "2 03656 051.6654 229.7722 0025398 337.2217 022.7684 16.24255461000041",
   20616.79103, 23274.15109],
  ["1 03656U 69005  A 69017.44617459  .00734212 +00000-0 +00000-0 0 00061",
   "2 03656 051.6880 219.2090 0016915 054.1094 306.1396 16.21146037000355",
   185822.53658, 188477.24537],
  ["1 03656U 69005  A 69017.56940026  .00878913 +00000-0 +00000-0 0 00071",
   "2 03656 051.6851 218.5602 0026513 044.6127 315.6923 16.21646576000376",
   196471.84830, 199127.19766],
];
function statistics(errors) {
  const n = errors.length;
  const bias = errors.reduce((sum, x) => sum + x, 0) / n;
  const rms = Math.sqrt(errors.reduce((sum, x) => sum + x * x, 0) / n);
  return { n, bias, rms, worst: Math.max(...errors.map(Math.abs)) };
}
for (const direction of [1, -1]) {
  const old = [], current = [];
  for (const [l1, l2, ascending, descending] of checks) {
    const sat = twoline2satrec(l1, l2);
    const t = (Date.UTC(1969, 0, 1) - soyuz5.start) / 1000 + (sat.epochdays - 1) * 86400;
    const centre = t + (direction > 0 ? 0 : 2660);
    function equator(fn) {
      let lo = centre - 50, hi = centre + 50;
      assert(direction * fn(lo) < 0 && direction * fn(hi) > 0);
      for (let i = 0; i < 30; i++) {
        const mid = (lo + hi) / 2;
        if (direction * fn(mid) < 0) lo = mid;
        else hi = mid;
      }
      return lo;
    }
    const ref = equator(s => sgp4(sat, (s - t) / 60).position.z);
    old.push((direction > 0 ? ascending : descending) - ref);
    current.push(equator(s => soyuzGeo(s).latitude) - ref);
  }
  const before = statistics(old), after = statistics(current);
  console.log("Held-out equator", direction > 0 ? "north" : "south", { before, after });
  assert(Math.abs(after.bias) < Math.abs(before.bias) && after.rms < before.rms && after.worst < before.worst);
  assert(after.rms < 6 && after.worst < 8);
}

// Range constraints from Shatalov, Volynov and the radio reconstruction.
for (const [key, metres] of [["kilometre", 1000], ["handoff", 100], ["hold", 40],
  ["approach", 40], ["dock", .22], ["latch", 0], ["eva", 0], ["undock", 0]]) assert.equal(at(e[key]).dockingRange, metres);
for (let t = e.rendezvous; t < e.latch; t++) assert(at(t).dockingRange >= at(t + 1).dockingRange);
assert.equal(e.undock - e.latch, 4 * 3600 + 33 * 60 + 49);
near(at((e.dock + e.latch) / 2).dockingRange, .11, .001, "half the retraction stroke");
near((at(e.dock - .01).dockingRange - .22) * 100, .18, .005, "closing m/s");
assert(at(e.undock + 1).dockingRange > 0);
near(at(e.hold).geo.longitude * deg, -8, 2, "West African coast");
near(at(e.khrunov).geo.longitude * deg, -69, 5, "South America");
near(at(e.yeliseyev).geo.latitude * deg, 50, 5, "Soviet television coverage");

// Two measured HF reception intervals overlap geometric visibility from
// Kettering. HF propagation also permits reception beyond this horizon.
const station = { latitude: 52.4 / deg, longitude: -.73 / deg, height: .1 };
function elevation(h, m) {
  const t = (Date.UTC(1969, 0, 17, h, m) - soyuz5.start) / 1000;
  return ecfToLookAngles(station, geodeticToEcf(soyuzGeo(t))).elevation * deg;
}
assert(elevation(12, 31) > 0 && elevation(15, 36) > 0);
function clearance(t) {
  const d = date(t), f = at(t);
  const sun = RotateVector(Rotation_EQJ_EQD(d), GeoVector("Sun", d, true));
  const direction = new V(sun.x, sun.z, -sun.y)
    .applyAxisAngle(new V(0, 1, 0), -SiderealTime(d) * 15 / deg)
    .multiplyScalar(149597870.7).sub(f.point).normalize();
  return solarClearance(f.altitude, direction.dot(f.up));
}
assert(clearance(e.manual - 120) < 0 && clearance(e.manual) > 0);
for (const key of ["early", "correction", "trim", "adjust", "retro"]) {
  const stop = e[key + "Cut"];
  assert.equal(soyuzPower(e[key], e).skd[0], 0);
  assert.equal(soyuzPower((e[key] + stop) / 2, e).skd[0], 1);
  assert.equal(soyuzPower(stop, e).skd[0], 0);
}
assert.equal(soyuzPower(e.missed + 5, e).skd[0], 0);
assert.equal(soyuzPower(e.missed + 5, p).skd[0], 1);

function specificForce(t, mission, dt) {
  const a = at(t + dt, mission).velocity.sub(at(t - dt, mission).velocity).divideScalar(2 * dt);
  return a.sub(gravityJ2(inertial(at(t, mission).geocentric, t)));
}
function load(t, mission) {
  return specificForce(t, mission, .1).length() / .00980665;
}
near(at(e.release).altitude, 85, 5, "estimated PAO release height");
assert.equal(at(e.recorder).stage, "Hatch first");
for (const [m, times, lat, lon] of [[soyuz5, e, 51.55, 62.30], [soyuz5Planned, p, 49.97, 72.65]]) {
  const sample = t => at(t, m);
  near(sample(times.entry).altitude, 100, .5, "entry altitude");
  near(sample(times.drogue).altitude, 10, .05, "drogue altitude");
  const g = load(times.peak, m);
  near(g, m.planned ? 3.5 : 9, m.planned ? .5 : 1, "peak load in g");
  for (let t = times.entry; t < times.drogue - .1; t++) assert(load(t, m) <= g + .001);
  for (let t = times.separate; t < times.land; t += .25) {
    const f = sample(t);
    assert(f.altitude > sample(t + .25).altitude);
    if (f.landingMotion) near(f.landingOffset.y, -f.altitude * 1000, 1e-7, "terrain offset m");
  }
  assert(soyuzPower(times.land - .1, times).soft.every(x => x === Number(m.planned)));
  near(sample(times.land - .01).speed * 1000, m.planned ? 1.5 : 7.4, .1, "impact speed m/s");
  for (const t of [times.land, times.end]) {
    const f = sample(t);
    assert.equal(f.altitude + f.speed + f.landingOffset.length(), 0);
    near(f.geo.latitude * deg, lat, 1e-8, "landing latitude");
    near(f.geo.longitude * deg, lon, 1e-8, "landing longitude");
  }
}

// Re-measure the current Apollo replay when comparing the two missions.
// Only the Earth-centred arcs are used, independent of lunar orientation.
// Keep the Soyuz requirements absolute so an improved Apollo model can
// change the comparison without breaking either replay.
const moon = new V(385000, 0, 0);
const columbia = t => apolloOrbit(apollo11.start + Math.round(t * 1000), moon).pos.flight;
function entryPeak(sample, times) {
  let peak = 0;
  // Sample both visual paths on the same sphere. Transform the three
  // points to a common nonrotating frame, with Z north for gravityJ2.
  for (let dt = 1; dt < times.drogue - times.entry - 1; dt += .25) {
    const position = h => {
      const p = sample(times.entry + dt + h).point.applyAxisAngle(pole, spin * h);
      return new V(p.x, -p.z, p.y);
    };
    const p = position(0);
    const a = position(.1).sub(p).add(position(-.1).sub(p)).multiplyScalar(100);
    peak = Math.max(peak, a.sub(gravityJ2(p)).length() / .00980665);
  }
  return peak;
}

let min = Infinity, max = 0, inclination = 0;
for (let t = apollo.park; t < apollo.tli; t += .5) {
  const { point, up } = columbia(t);
  min = Math.min(min, point.length());
  max = Math.max(max, point.length());
  inclination = Math.max(inclination, Math.asin(Math.abs(up.y)) * deg);
}
const visualLoad = entryPeak(at, e);
near(visualLoad, load(e.peak, soyuz5), .05, "scene vs WGS 84 peak g");
console.table([
  { flight: "Apollo 11", handover: handover(columbia, apollo.park), inclination,
    lowRadius: min, highRadius: max, entryG: entryPeak(columbia, apollo) },
  { flight: "Soyuz 5", handover: handover(at, e.thirdCut), inclination: Math.acos(axis.y) * deg,
    lowRadius: 6378.137 + first[0], highRadius: 6378.137 + first[1], entryG: visualLoad },
]);
