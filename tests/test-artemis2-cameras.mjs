import assert from "node:assert/strict";
import { MathUtils, Matrix4, Quaternion, Vector3 } from "three";
import { GeoVector, RotateVector, Rotation_EQJ_EQD, SiderealTime } from "astronomy-engine";
import { artemis2, events as e } from "../src/spacecraft/artemis2-events.mjs";
import { artemis2Chapters, artemis2Issues } from "../src/spacecraft/artemis2-guide.mjs";
import { createBoosterTrail } from "../src/spacecraft/artemis2-trail.mjs";
import { artemis2Orbit } from "../src/spacecraft/artemis2-orbit.js";
import { artemisPose, artemisStage } from "../src/spacecraft/artemis-pose.mjs";
import { artemis2Power, artemis2Burns } from "../src/spacecraft/artemis2-power.mjs";
import { navigation } from "../src/spacecraft/navigation.mjs";
import { engineLevels, fuelBudget } from "../src/spacecraft/engine-levels.js";
import { artemisFrame, padRotation } from "../src/camera/artemis-broadcast.mjs";
import { artemis2Available, artemis2Camera, artemis2Windows, artemis2Cuts } from "../src/camera/artemis2-broadcast.mjs";
import { missionNear } from "../src/camera/mission-depth.js";
import { artemisProjection } from "../src/ui/artemis-track.js";

const { events, phases } = artemis2;
assert.equal(artemis2.start + e.splash * 1000, Date.parse("2026-04-11T00:07:27Z"));
assert.equal(Object.keys(e).length, events.length);
for (const [key, t] of events) assert.equal(t, Math.round(t * 1000) / 1000, key);
for (const list of [events.map(row => row[0]), phases]) {
  for (const [i, key] of list.entries()) if (i) assert(e[key] > e[list[i - 1]], key);
}
assert.equal(artemis2Chapters.length, 59);
for (const [i, { key, start, end }] of artemis2Chapters.entries()) {
  assert(start <= e[key] && e[key] <= end, key);
  if (i) assert(start >= artemis2Chapters[i-1].end, key);
}
for (const key of Object.keys(artemis2Issues)) {
  const chapter = artemis2Chapters.find(c => c.key === key);
  assert(chapter.start < e[key] && e[key] < chapter.end, key);
}
const fuel = fuelBudget({ engines: artemis2Power(0), e });
for (const key of Object.keys(artemis2Power(0))) {
  assert.equal(fuel(key, e.pad), 1, key);
  assert.equal(fuel(key, e.end), 0, key);
}
assert.equal(artemis2Burns.length, 12);
for (const { start, end, bank } of artemis2Burns) {
  const lit = t => engineLevels(artemis2Power(t)[bank]).lit;
  assert.equal(lit(start - .01), 0);
  assert.equal(lit(start + .5), { oms: 1, aux: 8, orionRcs: 4, cmRcs: 4 }[bank]);
  assert.equal(lit(end), 0);
  assert(fuel(bank, end) < fuel(bank, start));
}
assert.equal(artemisStage(e.approach, e), "Proximity operations");
assert.equal(artemisStage(e.tli, e), "Integrity");
assert.equal(artemisStage(e.entry, e), "Crew module");
assert.equal(artemis2Power(e.tli + 8).icps[0], 0);
assert.equal(artemis2Power(e.apogee + 8).icps[0], 1);
assert.equal(artemis2Power(e.disposal + 1).icps[0], 1);

function flight(t) {
  const d = new Date(artemis2.start + Math.round(t * 1000));
  const state = artemis2Orbit(d);
  const f = state.pos.flight;
  const basis = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(f.forward, f.up, f.right));
  const sun = RotateVector(Rotation_EQJ_EQD(d), GeoVector("Sun", d, true));
  const light = new Vector3(sun.x, sun.z, -sun.y).multiplyScalar(149597871)
    .applyAxisAngle(new Vector3(0, 1, 0), -MathUtils.degToRad(15 * SiderealTime(d)))
    .sub(f.point).normalize();
  artemisPose(f, basis, light);
  const nav = navigation(d, state, null, artemis2Orbit);
  assert(Number.isFinite(nav.top.pitch));
  if (t === e.flyby) assert.equal(nav.body, "Moon");
  if (t === 0 || t >= e.splash) assert.equal(nav.travel, null);
  if (t >= e.tli && t <= e.entry) {
    const { x, y } = artemisProjection(f);
    assert(x > 0 && x < 310 && y > 0 && y < 150, [t, x, y]);
  }
  return f;
}
// Apparent positions measured on the 16:9 KSC broadcast. Compare the
// unshifted shot to the TV frame, before accommodating the guide panel.
function padPoint(t, x, y, z) {
  const f = flight(t);
  const { position, target, up, tangent } = artemisFrame(artemis2Camera("auto", f), f, 16 / 9);
  const direction = target.clone().sub(position).normalize();
  const right = direction.clone().cross(up).normalize();
  const vertical = right.clone().cross(direction);
  const delta = new Vector3(x, y, z).applyQuaternion(padRotation).add(f.padOffset).sub(position);
  const span = delta.dot(direction) * tangent * 2;
  return { u: .5 + delta.dot(right) * 9 / (16 * span), v: .5 - delta.dot(vertical) / span };
}
assert(Math.abs(padPoint(-60, 0, 0, 0).v - padPoint(-60, 0, 98.15, 0).v - .54) < .02);
assert(Math.abs(padPoint(-60, 0, 70, 0).u - .52) < .015);
assert(Math.abs(padPoint(-60, 0, 70, 0).u - padPoint(-60, -20.8, 70, 0).u - .05) < .01);

let count = 0;
function inspect(id, t) {
  const f = flight(t);
  for (const [aspect, zoom, dock] of [[1.6, 1], [390/844, 1], [844/390, 1], [1.6, 4, "left"]]) {
    const shot = artemisFrame(id, f, aspect, zoom, dock, !!dock);
    const { position, target, up, range, tangent, eye } = shot;
    const key = id + " at " + t;
    assert(range > 0 && tangent > 0 && Number.isFinite(tangent), key);
    assert(eye.distanceTo(f.point.clone().addScaledVector(position, .001)) < 1e-8, key);
    assert(up.clone().cross(position.clone().sub(target).normalize()).length() > .05, key);
    const near = missionNear(position.length(), shot, id);
    assert(near > 0 && near < range && range < position.length() + 16000, key);
    count++;
  }
}
for (const [id, [, start, end]] of Object.entries(artemis2Windows)) {
  assert.equal(start, Math.round(start * 1000) / 1000, id);
  assert.equal(end, Math.round(end * 1000) / 1000, id);
  assert(!artemis2Available({ t: start - .001 }, id));
  assert(!artemis2Available({ t: end }, id));
  for (const t of [start, (start + end) / 2, Math.min(e.end, end - .001)]) {
    assert.equal(artemis2Camera(id, { t }), id);
    inspect(id, t);
  }
}
for (const [i, [t, id]] of artemis2Cuts.entries()) {
  assert.equal(t, Math.round(t * 1000) / 1000, id);
  assert.equal(artemis2Camera("auto", { t }), id);
  if (i) assert.equal(artemis2Camera("auto", { t: t - .001 }), artemis2Cuts[i-1][1]);
  inspect(id, t);
  if (i) inspect(artemis2Cuts[i-1][1], t - .001);
}
// All camera/phase intersections, including intermediate days for the
// long manual views. A valid clock alone cannot rule out a singular lens.
for (const [id, [, start, end]] of Object.entries(artemis2Windows)) {
  for (const [, t] of events) if (t >= start && t < end) inspect(id, t);
  for (let t = start + 43200; t < end; t += 43200) inspect(id, t);
}

// Disc contacts are independent of the ground station's radio horizon.
for (const [key, sign] of [["set", 1], ["hidden", -1], ["rise", -1], ["clear", 1]]) {
  const f = flight(e[key]);
  const moon = f.moon.clone().sub(f.point);
  const centre = moon.angleTo(f.point.clone().negate());
  const edge = Math.asin(1737.4 / moon.length()) + sign * Math.asin(6371 / f.point.length());
  assert(Math.abs(centre - edge) < 3e-5, key);
}
const smoke = createBoosterTrail();
function trail(t) {
  const parcels = [];
  smoke(flight(t), (...parcel) => parcels.push(parcel));
  assert(parcels.length <= 124);
  for (const parcel of parcels) {
    assert(parcel.every(Number.isFinite));
    assert(parcel[3] > 0 && parcel[5] > 0 && parcel[5] <= 1);
  }
  return parcels;
}
assert.equal(trail(0).length, 0);
const ignitionTrail = trail(13.167);
assert(ignitionTrail.length > 20);
assert(trail(e.maxq).length > 90);
assert.equal(trail(e.boosters + 2).length, 0);
assert.deepEqual(trail(13.167), ignitionTrail);
assert.equal(artemis2Camera("auto", { t: e.entry }), "entryWindow");
assert.equal(artemis2Camera("auto", { t: e.splash - 24 }), "recovery");
assert.equal(artemis2Camera("auto", { t: e.splash }), "helicopter");
console.log(events.length, "events,", artemis2Cuts.length, "automatic cues,",
  Object.keys(artemis2Windows).length, "manual cameras,", count, "framing checks");
