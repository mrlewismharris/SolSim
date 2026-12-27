import assert from "node:assert/strict";
import { Constellation, EquatorFromVector, SunPosition } from "astronomy-engine";
import { MathUtils, Matrix3, Quaternion, Vector3 } from "three";
import { drawEcliptic, eclipticOfDate } from "../src/rendering/ecliptic.mjs";
import { systemOrientation, systemPosition } from "../src/rendering/system-frame.mjs";
import {
  ageAt, ageJump, ages, firstYear, lastYear, marchEquinox, sunConstellation,
} from "../src/ui/ages.mjs";

// https://aa.usno.navy.mil/api/seasons?year=2026
const now = marchEquinox(2026);
assert.ok(Math.abs(now - Date.parse("2026-03-20T14:46Z")) < 60000);
assert.equal(sunConstellation(marchEquinox(-199)), "Aries"); // 200 BC
assert.equal(sunConstellation(now), "Pisces");
assert.equal(sunConstellation(marchEquinox(2326)), "Pisces");
assert.equal(sunConstellation(marchEquinox(2598)), "Aquarius");
assert.throws(() => marchEquinox(firstYear - 1), RangeError);
assert.throws(() => marchEquinox(lastYear + 1), RangeError);

// Verify Earth's rendered axis and its position at successive equinoxes
// against fixed J2000 ecliptic coordinates, independently of the age labels.
function earthAtSpring(year) {
  const date = new Date(marchEquinox(year));
  const frame = systemOrientation("Earth", date, new Quaternion());
  const pole = new Vector3(0, 1, 0).applyQuaternion(frame);
  const sun = systemPosition({ name: "Earth", scale: 1 }, date).normalize().negate();
  assert.ok(Math.abs(pole.dot(sun)) < 0.001);
  return { pole, sun };
}
const ancient = earthAtSpring(-199), present = earthAtSpring(2026), later = earthAtSpring(2326);
const angle = (a, b) => MathUtils.radToDeg(a.angleTo(b));
assert.ok(Math.abs(angle(ancient.pole, present.pole) - 12.3) < 0.1);
assert.ok(Math.abs(angle(ancient.sun, present.sun) - 30.9) < 0.1);
assert.ok(Math.abs(angle(present.sun, later.sun) - 4.2) < 0.1);

// Check every annual sample for missed transitions, year 0–99 handling,
// and whole-second time control round trips.
for (let year = firstYear; year <= lastYear; year++) {
  const ms = marchEquinox(year);
  const d = new Date(ms);
  assert.equal(d.getUTCFullYear(), year);
  assert.equal(d.getUTCMonth(), 2);
  assert.equal(d.getUTCMilliseconds(), 0);
  const { elon } = SunPosition(d);
  assert.ok(Math.min(elon, 360 - elon) < 0.00002);
  assert.equal(ageAt(ms).name, sunConstellation(ms), String(year));
}

// The equinox point crosses into Aquarius around AD 2597. The first
// annual March Sun in Aquarius under this model is the following spring.
// https://aa.quae.nl/en/antwoorden/sterrenbeelden.html
const list = ages();
assert.deepEqual(list.map(age => age.name),
  ["Gemini", "Taurus", "Aries", "Pisces", "Aquarius", "Capricornus", "Sagittarius"]);
assert.equal(list[0].clipped, true);
assert.equal(ageJump(Date.UTC(firstYear, 0, 1), -1), null);
assert.equal(ageJump(Date.UTC(lastYear, 11, 31), 1), null);
for (const [i, { start, year }] of list.entries()) {
  assert.equal(start, marchEquinox(year));
  assert.equal(ageJump(start, -1), list[i - 1]?.start ?? null);
  assert.equal(ageJump(start + 1000, -1), start);
  assert.equal(ageJump(start, 1), list[i + 1]?.start ?? null);
  if (i > 0) assert.equal(ageAt(start - 1), list[i - 1]);
}
const pisces = ageJump(now, -1);
assert.equal(pisces, marchEquinox(-67)); // 68 BC
assert.equal(ageAt(ageJump(pisces, -1)).name, "Aries");
assert.equal(ageJump(now, 1), marchEquinox(2598));
assert.equal(ageJump(ageJump(now, 1), -1), pisces);

// Compare both sides of each tick to the full catalogue. The ecliptic
// grazes several small corners over millennia, including Cetus and Orion.
for (let year = firstYear; year <= lastYear; year += 100) {
  const { X, Y, regions } = eclipticOfDate(new Date(marchEquinox(year)));
  const at = t => {
    const pos = X.clone().multiplyScalar(Math.cos(t)).addScaledVector(Y, Math.sin(t));
    const { ra, dec } = EquatorFromVector(pos);
    return Constellation(ra, dec).name;
  };
  for (const [i, region] of regions.entries()) {
    assert.equal(at(region.angle - 1e-8), regions.at(i - 1).name);
    assert.equal(at(region.angle + 1e-8), region.name);
  }
  for (let degrees = 0; degrees < 360; degrees += .25) {
    const t = MathUtils.degToRad(degrees);
    const arc = regions.findLast(r => r.angle <= t) ?? regions.at(-1);
    assert.equal(at(t), arc.name);
  }
}

// Face the vernal point with increasing ecliptic longitude to the right.
// The Pisces border should approach the centre and then cross it.
function piscesTick(year) {
  const date = new Date(marchEquinox(year));
  const { X, Y } = eclipticOfDate(date);
  const Z = X.clone().cross(Y);
  const toView = new Matrix3().set(...Y.toArray(), ...Z.negate().toArray(), ...X.negate().toArray());
  const ticks = [], labels = [];
  const ctx = {
    canvas: { width: 800, height: 600 },
    save() {}, restore() {}, setLineDash() {}, beginPath() {}, stroke() {}, lineTo() {},
    moveTo(x, y) { if (Math.abs(y - 300) > 1) ticks.push(x); },
    measureText(text) { return { width: text.length * 7 }; },
  };
  drawEcliptic(ctx, date, toView, 400, 300, 700, name => labels.push(name));
  assert.ok(labels.includes("Aquarius"));
  assert.equal(labels[labels.indexOf("Aquarius") + 1], "Pisces");
  return ticks.find(x => Math.abs(x - 400) < 150);
}
assert.ok(piscesTick(2026) < 310);
assert.ok(piscesTick(2326) > 345 && piscesTick(2326) < 360);
assert.ok(piscesTick(2598) > 400 && piscesTick(2598) < 401);
