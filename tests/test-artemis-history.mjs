// Public tracking updates, independent of the samples used for the fit.
// See docs/artemis-history.md for clocks, data selection and uncertainty.
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { GeoVector } from "astronomy-engine";
import { apollo11 } from "../src/spacecraft/apollo-events.mjs";
import { pad39A } from "../src/spacecraft/apollo-launch.mjs";
import { metresPerRadian } from "../src/spacecraft/earth-flight.js";
import { apolloOrbit } from "../src/spacecraft/apollo-orbit.js";
import { artemis1, events as e } from "../src/spacecraft/artemis-events.mjs";
import { artemisOrbit, artemisSpeedLabel } from "../src/spacecraft/artemis-orbit.js";
import { referenceBody } from "../src/spacecraft/navigation.mjs";

// Houston PAO transcript. GET hours, minutes, nautical miles above
// the current primary, inertial ft/s. One scalar speed per reading.
const apollo = [
  [17, 33, 79700, 6320], [28, 40, 114922, 4819], [49, 52, 164558, 3441],
  [50, 16, 165346, 3423], [51, 7, 167007, 3386], [51, 58, 168658, 3349],
  [53, 20, 171293, 3291], [54, 6, 172748, 3260], [54, 45, 173997, 3234],
  [71, 0, 12486, 4087], [71, 31, 11232, 4141], [72, 7, 9761, 4217],
  [72, 45, 8188, 4324], [73, 25, 6522, 4483], [74, 8, 4625, 4765],
  [75, 0, 2241, 5512], [75, 15, 1516, 5981], [79, 38, 130.4, 5131],
  [140, 0, 12835, 4552], [141, 0, 15488, 4480], [142, 3, 18243, 4426],
  [145, 0, 25857, 4338],
  [151, 11, 167448, 4101], [153, 49, 161015, 4216], [154, 53, 158378, 4267],
  [156, 6, 155906, 4316], [163, 28, 135920, 4758], [164, 28, 133131, 4827],
  [165, 28, 130306, 4900], [167, 28, 124520, 5055], [168, 28, 121505, 5138],
  [172, 38, 108669, 5534], [174, 14, 103440, 5713], [175, 42, 98512, 5892],
  [178, 34, 88442, 6299], [189, 28, 40961, 9671], [190, 10, 36956, 10195],
  [190, 34, 34622, 10534], [190, 56, 32447, 10876], [191, 15, 30469, 11221],
  [191, 38, 27979, 11689], [192, 30, 22130, 13053], [193, 10, 17158, 14633],
  [193, 30, 14374, 15788], [193, 40, 13044, 16439], [193, 50, 11463, 17322],
  [194, 0, 10066, 18227], [194, 16, 7512, 20304], [194, 22, 6509, 21366],
];

// NASA Artemis I flight days 4–25. UTC, statute miles above Earth
// and Moon, inertial mph relative to Earth, even during lunar passes.
const orion = [
  ["11-19T23:30", 222823, 79011, 812], ["11-20T19:25", 232683, 39501, 371],
  ["11-21T20:45", 216842, 13444, 3489], ["11-23T19:00", 212437, 48064, 2837],
  ["11-24T19:42", 222993, 55819, 2610], ["11-26T19:16", 252133, 52707, 2013],
  ["11-27T22:30", null, 45600, 1750], ["11-29T01:00", 268457, 43138, 1679],
  ["11-29T22:00", null, 46000, 1790], ["11-30T22:00", 253079, 50901, 2052],
  ["12-01T22:30", 237600, 52900, 2300], ["12-02T19:00", 229812, 50516, 2512],
  ["12-03T22:30", 221630, 40086, 2777], ["12-04T22:30", 222213, 23873, 3076],
  ["12-05T23:29", 244629, 16581, 668], ["12-06T23:30", 244000, 79000, 500],
  ["12-07T21:00", 234100, 127700, 820], ["12-09T00:00", 207200, 180400, 1415],
  ["12-09T20:30", 171500, 214200, 2100], ["12-10T20:00", 113453, 239432, 3375],
];

const a11 = apollo.map(([h, m, height, speed]) => {
  const date = new Date(apollo11.start + (h * 60 + m) * 60000);
  const moon = GeoVector("Moon", date, true);
  // Only the Moon's distance is used for the scalar height correction.
  const { altitude, speed: v, local } = apolloOrbit(date,
    new Vector3(moon.x, moon.y, moon.z).multiplyScalar(149597871)).pos.flight;
  assert.equal(local, h >= 71 && h <= 145);
  return { h, range: altitude - height * 1.852, speed: v * 1000 - speed * .3048 };
});

const a1 = orion.map(([stamp, earth, moon, speed]) => {
  const { pos, geo } = artemisOrbit(new Date("2022-" + stamp + "Z"));
  const { point, moon: centre } = pos.flight;
  const { x, y, z } = pos.velocity;
  return {
    stamp,
    earth: earth === null ? null : geo.height - earth * 1.609344,
    moon: point.distanceTo(centre) - 1737.4 - moon * 1.609344,
    speed: Math.hypot(x, y, z) * 1000 - speed * .44704,
  };
});
function stats(rows, key) {
  const values = rows.map(r => r[key]).filter(x => x !== null);
  const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
  return [values.length, mean(values), Math.sqrt(mean(values.map(x => x * x))), Math.max(...values.map(Math.abs))];
}

// Range in km and speed in m/s. Compare the same primary in each
// direction. NASA's daily Orion speed is always Earth-centred.
function compare(label, baseline, sample, legacyKey, key, rmsLimit, worstLimit) {
  const [, , legacyRms] = stats(baseline, legacyKey);
  const [n, bias, rms, worst] = stats(sample, key);
  assert.ok(rms < legacyRms && rms <= rmsLimit && worst <= worstLimit, label);
  console.log(label, { n, bias, rms, worst, legacyRms });
}
const outbound = a11.filter(r => r.h < 71);
const lunar = a11.filter(r => r.h >= 71 && r.h <= 145);
const inbound = a11.filter(r => r.h > 145);
const approach = a1.filter(r => r.stamp < "11-21");
const vicinity = a1.filter(r => r.stamp >= "11-21" && r.stamp < "12-06");
const returning = a1.filter(r => r.stamp >= "12-06");
compare("Outbound height", outbound, approach, "range", "earth", 710, 1003);
compare("Outbound speed", outbound, approach, "speed", "speed", 6.2, 8.7);
compare("Lunar height", lunar, vicinity, "range", "moon", 1224, 4395);
compare("Inbound height", inbound, returning, "range", "earth", 1238, 2621);
compare("Inbound speed", inbound, returning, "speed", "speed", 7.1, 15.3);
compare("Earth height", [...outbound, ...inbound], a1, "range", "earth", 732, 2621);
compare("Earth speed", [...outbound, ...inbound], a1, "speed", "speed", 6.9, 19.2);

// Fit to the pad reference for each era. The coordinates are not
// independent launch-night surveys of either vehicle centreline.
const rad = Math.PI / 180;
function offset([lat, lon], north, east) {
  const scale = metresPerRadian(north * rad);
  return Math.hypot((lat - north) * rad * scale.north, (lon - east) * rad * scale.east);
}
const lc39a = offset(pad39A, 28.608422, -80.604133);
const lc39b = offset([artemis1.lat, artemis1.lon], 28.627161, 279.379150 - 360);
assert.ok(lc39b < lc39a && lc39b < .01);
console.log("Launch site reference offsets (m)", { lc39a, lc39b });

const flight = t => artemisOrbit(artemis1.start + t * 1000).pos.flight;
const utc = stamp => (Date.parse("2022-" + stamp + "Z") - artemis1.start) / 1000;
for (const [key, stamp, entering] of [
  ["soi", "11-20T19:09", true], ["leave", "11-23T03:49", false],
  ["reenter", "12-03T22:45", true], ["exit", "12-06T07:29", false],
]) {
  const t = e[key];
  assert.ok(Math.abs(t - utc(stamp)) <= (key === "reenter" ? 332 : 60), key);
  for (const delta of [-1, -.001, 0, 1]) {
    const f = flight(t + delta);
    const inside = delta < 0 ? !entering : entering;
    const height = f.point.distanceTo(f.moon) - 1737.4;
    if (Math.abs(delta) === 1) assert.equal(height < 39993 * 1.609344, inside, key);
    assert.equal(f.local, inside);
    assert.equal(referenceBody({ flight: f }), inside ? "Moon" : "Earth");
    assert.equal(artemisSpeedLabel(f), inside ? "Lunar velocity" : "Inertial speed");
  }
  assert.ok(flight(t - 1).forward.angleTo(flight(t + 1).forward) < .001);
}
const far = artemisOrbit(artemis1.start + e.far * 1000);
assert.ok(Math.abs(far.geo.height / 1.609344 - 268563) < .5);
