import { northbound, southbound, crossing } from "../src/spacecraft/sputnik-tracking.mjs";
import assert from "node:assert/strict";
import { Vector3 as V } from "three";
import { gstime } from "satellite.js";
import { GeoVector, RotateVector, Rotation_EQJ_EQD, SiderealTime } from "astronomy-engine";
import { solarClearance } from "../src/rendering/sunlight.js";
import { sputnik1, events as e } from "../src/spacecraft/sputnik-events.mjs";
import { optical } from "../src/spacecraft/sputnik-optical.mjs";
import { geocentricLatitude, sputnikGeo, sputnikLaunch, sputnikOrbit } from "../src/spacecraft/sputnik-orbit.js";

const date = t => new Date(sputnik1.start + Math.round(t * 1000));
const at = t => sputnikOrbit(date(t)).pos.flight;
const deg = 180 / Math.PI;
const Y = new V(0, 1, 0);
const near = (x, y, epsilon, label) =>
  assert(Math.abs(x - y) < epsilon, `${label}: ${x} ≠ ${y} ± ${epsilon}`);
assert.equal(date(0).toISOString(), "1957-10-04T19:28:34.000Z");
assert.equal(Object.keys(e).length, sputnik1.events.length);
assert.deepEqual([e.split, e.links, e.sideCut, e.joints, e.cutoff, e.deploy, e.reflector],
  [116.38, 116.71, 117.005, 117.505, 295.59, 314.5, 325.44]);
for (const key of sputnik1.phases) assert(Number.isFinite(e[key]), key);
for (const [j, [key, time]] of sputnik1.events.entries()) {
  if (j) assert(time > sputnik1.events[j - 1][1], key);
  const { geo, period, pos } = sputnikOrbit(date(time));
  const f = pos.flight;
  assert(pos.sputnik && pos.mission === sputnik1 && !pos.absent);
  assert.equal(f.t, time);
  assert.deepEqual(sputnikGeo(time), geo);
  near(f.geocentric.length(), 6371 + geo.height, 1e-8, key + " physical radius");
  near(Math.asin(f.up.y), geo.latitude, 1e-10, key + " rendered latitude");
  near(Math.atan2(f.geocentric.y, Math.hypot(f.geocentric.x, f.geocentric.z) * (1 - 1/298.257223563)**2),
    geo.latitude, 1e-10, key + " radial ground point");
  near(f.point.length(), 6371 + geo.height, 1e-8, key + " radius");
  near(f.forward.length(), 1, 1e-8, key + " tangent");
  near(f.right.length(), 1, 1e-8, key + " normal");
  near(f.forward.dot(f.up), 0, 1e-8, key + " orthogonality");
  assert(f.point.distanceTo(at(time - 0.01).point) < 0.09, key + " continuous position");
  assert(f.forward.angleTo(at(time + 0.01).forward) < 0.001, key + " continuous heading");
  assert(f.altitude >= 0 && f.speed >= 0 && pos.velocity.length() > 0, key);
  if (f.orbit) near(period, f.orbit.period * 1000, 0.001, key + " map period");
}
for (const t of [e.pad - 0.001, e.end + 0.001, 1e9]) {
  const { pos, geo } = sputnikOrbit(date(t));
  assert(pos.absent && Number.isFinite(geo.height) && Number.isFinite(geo.longitude));
}
assert.equal(at(e.pad).speed, 0);
assert.deepEqual(at(e.pad).point, at(e.lift).point);
const pad = at(e.pad);
near(sputnikGeo(0).latitude * deg, 45.9203, 1e-6, "latitude");
near(sputnikGeo(0).longitude * deg, 63.3423, 1e-6, "longitude");
const east = Y.clone().cross(pad.up).normalize();
const north = pad.up.clone().cross(east);
near(Math.atan2(pad.forward.dot(east), pad.forward.dot(north)) * deg,
  34 + 37 / 60 + 59.2 / 3600, 1e-7, "launch azimuth");
// Approximate dry standard atmosphere up to 11 km, followed by an
// isothermal layer. This checks the estimated event against this climb.
let peak = { time: 0, pressure: 0 };
for (let t = 0; t < e.cutoff; t += 0.25) {
  const current = at(t), next = at(t + 0.25);
  assert(current.altitude < next.altitude && current.speed < next.speed, "ascent at " + t);
  assert(current.forward.angleTo(next.forward) < 0.001);
  if (t < e.split) {
    const h = current.altitude;
    const density = 1.225 * (1 - 6.5 * Math.min(h, 11) / 288.15) ** 4.2559
      * Math.exp(Math.min(11 - h, 0) / 6.34);
    const pressure = 0.5 * density * (current.speed * 1000) ** 2;
    if (pressure > peak.pressure) peak = { time: t, pressure };
  }
}
near(peak.time, e.maxq, 1, "estimated peak dynamic pressure");
assert.equal(at(e.pitch).pitch, .5);
assert.equal(at(8).pitch, 0);
assert.equal(at(e.split).stage, "R-7");
assert.equal(at(e.joints).stage, "Block A");
// Verify the range observations in the original launch frame. Table 3
// extrapolates the last position to the emergency shutdown command.
assert.equal(optical.length, 17);
for (const [t, x, y, z, v] of optical) {
  const [X, Y, Z, speed] = sputnikLaunch(t);
  near(Math.hypot(X - x, Y - y, Z - z), 0, t < 120 ? 55 : 325, "optical metres at " + t);
  if (v != null) near(speed, v, t < 120 ? 50 : 90, "optical m/s at " + t);
}
assert.deepEqual(sputnikLaunch(e.cutoff).slice(0, 3).map(Math.round), [733685, 187552, 5868]);
const insertion = at(e.cutoff);
near(insertion.altitude, 228.465, 0.001, "cutoff height");
near(at(e.cutoff - 0.01).geocentric.distanceTo(at(e.cutoff + 0.01).geocentric) / 0.02,
  7.78, 0.01, "cutoff speed in launch frame");
near(insertion.speed, 7.78, 0.01, "Earth-relative cutoff speed");
near(insertion.inertialSpeed, 7.98, 0.01, "inertial cutoff speed");
const ascentRate = (at(e.cutoff + .01).altitude - at(e.cutoff - .01).altitude) / .02;
near(Math.asin(ascentRate / insertion.speed) * deg, 24 / 60, 0.01, "cutoff climb angle");
near(at(e.cutoff - 0.01).speed, at(e.cutoff + 0.01).speed, 0.002, "continuous velocity");
assert.equal(insertion.orbit.period, 5770.2);
assert.equal(at(e.deploy).stage, "PS-1");

// The standard satellite camera consumes ECI vectors, while the mission
// model, ground track and navigation ball use rotating Earth coordinates.
function eci(t) {
  const fixed = at(t).geocentric.applyAxisAngle(Y, gstime(date(t)));
  return new V(fixed.x, -fixed.z, fixed.y);
}
for (const t of [e.pad, 3, 60, 130, 270, e.deploy, e.apogee, e.late, e.entry + 30]) {
  const velocity = eci(t + 0.05).sub(eci(t - 0.05)).multiplyScalar(10);
  const relative = at(t + 0.05).geocentric.sub(at(t - 0.05).geocentric).length() * 10;
  near(at(t).speed, relative, 0.0004, "Earth-relative at " + t);
  near(at(t).inertialSpeed, velocity.length(), 0.0004, "Inertial at " + t);
  near(sputnikOrbit(date(t)).pos.velocity.distanceTo(velocity), 0, 0.0004, "ECI at " + t);
}

// Check illumination against the ephemeris used by the scene.
function clearance(t) {
  const d = date(t), f = at(t);
  const v = RotateVector(Rotation_EQJ_EQD(d), GeoVector("Sun", d, true));
  const sun = new V(v.x, v.z, -v.y).multiplyScalar(149597870.7)
    .applyAxisAngle(Y, -SiderealTime(d) * Math.PI / 12).sub(f.point).normalize();
  return solarClearance(f.altitude, sun.dot(f.up));
}
assert(clearance(e.deploy) < 0);
assert(clearance(e.sunrise - 1) < 0 && clearance(e.sunrise + 1) > 0);
assert(clearance(e.sunset - 1) > 0 && clearance(e.sunset + 1) < 0);
near(at(e.apogee).altitude, 947, 0.2, "first apogee");
near(at(e.perigee).altitude, 225.3, 0.3, "first perigee");
assert(at(e.perigee).speed > at(e.apogee).speed);
assert.equal(at(e.return).orbit.number, 2);
const longitudeChange = (sputnikGeo(e.cutoff).longitude - sputnikGeo(e.return).longitude) * deg;
assert(longitudeChange > 24 && longitudeChange < 25, "Earth rotates beneath the orbit");

// Observed northbound crossings of 40° N in October 1957. Eckels et al.,
// IGY Satellite Report 8, part I, table 3. These constrain latitude and
// phase only. A timing residual is not a 3D positional uncertainty.
assert.equal(northbound.length, 27);
assert.equal(new Set(southbound.map(row => row.join(","))).size, 25);
near(geocentricLatitude(40 / deg) * deg, 39.81061055, 1e-7, "geographic parallel on ellipsoid");
function checkCrossings(passes, north, limit, rmsLimit) {
  let sum = 0;
  for (const pass of passes) {
    const { recorded, model, difference } = crossing(pass, north);
    const direction = north ? 1 : -1;
    const t = (recorded - sputnik1.start) / 1000;
    const atLatitude = dt => (sputnikGeo(t + dt).latitude * deg - 40) * direction;
    assert(atLatitude(-limit) < 0 && atLatitude(limit) > 0, "radio crossing at " + date(t).toISOString());
    assert(Math.abs(difference) < limit);
    sum += difference ** 2;
    // A timestamp correction in just the log would leave the globe and
    // telemetry at a different latitude. Check the actual rendered frame.
    const { up } = sputnikOrbit(new Date(model)).pos.flight;
    near(Math.asin(up.y) * deg, 40, .0001, "geographic latitude at crossing");
  }
  assert(Math.sqrt(sum / passes.length) < rmsLimit, "RMS of radio pass times");
}
checkCrossings(northbound, true, .86, .30);
checkCrossings(southbound, false, 2.45, .78);

// Eckels et al., table 1. The four sections use different inclinations.
// Check the shared apsidal trend at all four epochs.
for (const [d, h, m, s, w] of [
  [5, 13, 30, 1, 50.50], [12, 13, 34, 48, 48.62],
  [17, 1, 49, 19, 47.40], [21, 1, 29, 38, 46.33],
]) {
  const t = (Date.UTC(1957, 9, d, h, m, s) - sputnik1.start) / 1000;
  near(at(t).orbit.argumentOfPerigee, w, .01, "October " + d + " argument of perigee");
}

// King-Hele's retrospective estimates at 1957 October 15.0, table 1.
const oct15 = (Date.UTC(1957, 9, 15) - sputnik1.start) / 1000;
near(at(oct15).orbit.period, 5749.6, 0.5, "October 15 nodal period");
near(at(oct15 - 43200).orbit.period - at(oct15 + 43200).orbit.period, 2.3, 0.1, "period loss per day");
near(at(oct15).orbit.perigee, 224, 5, "October 15 perigee");
let minimum = sputnikGeo(oct15);
for (let dt = 1; dt < 5750; dt++) {
  const geo = sputnikGeo(oct15 + dt);
  if (geo.height < minimum.height) minimum = geo;
}
// The early IGY orientation puts perigee farther south than the British
// reconstruction (47° N). Keep that discrepancy visible in the audit.
near(minimum.latitude * deg, 42.54, 0.3, "October 15 perigee latitude");

// Ascending nodes regress westward in the inertial frame.
function node(t) {
  while (sputnikGeo(t).latitude >= 0) t += 60;
  while (sputnikGeo(t).latitude < 0) t += 60;
  let lo = t - 60, hi = t;
  while (hi - lo > 0.001) {
    const mid = (lo + hi) / 2;
    if (sputnikGeo(mid).latitude < 0) lo = mid;
    else hi = mid;
  }
  return { t: hi, angle: sputnikGeo(hi).longitude + gstime(date(hi)) };
}
const first = node(e.cutoff), last = node(20 * 86400);
const shift = last.angle - first.angle;
near(Math.atan2(Math.sin(shift), Math.cos(shift)) * deg / ((last.t - first.t) / 86400),
  -3.13, 0.1, "secular nodal rate (degrees/day)");
// Uyeda et al. (1958), fig. 3. Longitudes read approximately from the
// plotted equator crossings, where the grid is spaced every ten degrees.
for (const [hour, minute, lon] of [[12, 57, 129], [14, 33, 105], [16, 9, 80]]) {
  const t = (Date.UTC(1957, 9, 5, hour, minute) - sputnik1.start) / 1000;
  const crossing = node(t - 120);
  near(crossing.t, t, 60, "October 5 ascending node time");
  near(sputnikGeo(crossing.t).longitude * deg, lon, 3, "October 5 ascending node longitude");
}
near(at(e.decay).orbit.apogee, 600, 0.5, "December 9 apogee");
near(at(e.late).orbit.apogee, 462, 0.5, "December 25 apogee");
near(at(e.late).orbit.perigee, 196, 0.5, "December 25 perigee");
near(at(e.late).orbit.period, 91 * 60, 1, "December 25 period");
let previous = insertion.orbit;
for (let t = e.cutoff + 1800; t < e.entry; t += 1800) {
  const { altitude, orbit } = at(t);
  assert(orbit.period < previous.period && orbit.number >= previous.number);
  assert(altitude >= orbit.perigee && altitude <= orbit.apogee);
  previous = orbit;
}
assert.equal(date(e.end).toISOString().slice(0, 10), "1958-01-04");
assert(at(e.entry).altitude < 130 && at(e.end).altitude < 75);
assert(at(e.end).speed < at(e.entry).speed);
near(at(e.entry + 0.01).speed, at(e.entry - 0.01).speed, 0.0001, "continuous entry speed");
assert.deepEqual(at(e.cutoff), insertion, "scrubbing does not accumulate phase or mutate the frame");
console.log("Sputnik 1 trajectory, illumination, radio passes and orbital decay passed");
