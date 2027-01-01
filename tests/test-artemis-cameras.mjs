import assert from "node:assert/strict";
import { MathUtils, Matrix4, Quaternion, Vector3 } from "three";
import { GeoVector, RotateVector, Rotation_EQJ_EQD, SiderealTime } from "astronomy-engine";
import { artemis1, events as e } from "../src/spacecraft/artemis-events.mjs";
import { artemisChapters, artemisIssues } from "../src/spacecraft/artemis-guide.mjs";
import { artemisCoverage, artemisVideo } from "../src/spacecraft/artemis-archive.mjs";
import { artemisOrbit } from "../src/spacecraft/artemis-orbit.js";
import { artemisPose, artemisStage } from "../src/spacecraft/artemis-pose.mjs";
import { artemisPower, artemisBurns } from "../src/spacecraft/artemis-power.mjs";
import { navigation } from "../src/spacecraft/navigation.mjs";
import { engineLevels, fuelBudget } from "../src/spacecraft/engine-levels.js";
import { artemisAvailable, artemisCamera, artemisFrame, artemisWindows, artemisCuts, padRotation } from "../src/camera/artemis-broadcast.mjs";
import { missionNear } from "../src/camera/mission-depth.js";
import { artemisProjection } from "../src/ui/artemis-track.js";

const events = artemis1.events;
// NASA KSC medium.mp4 frame indices, measured independently of the
// flight clock. A different program lead-in would move every cut.
for (const [t, frame, id] of [
  [-52.8, 355475, "icps"], [-36.333, 355969, "profile"], [-19.933, 356461, "skirts"],
  [0, 357059, "skirts"], [1.6, 357107, "overhead"], [4.867, 357205, "lagoon"],
  [15.067, 357511, "closeTrack"], [31.633, 358008, "south"], [45.933, 358437, "wideTrack"],
  [94.4, 359891, "aft"], [131, 360989, "aft"], [164.833, 362004, "airborne"],
  [6896.767, 563962, "release"],
]) {
  assert.equal(artemisCamera("auto", { t }), id);
  assert.equal(Math.round(artemisVideo(t).seconds * 30), frame);
}
for (const [i, [start, end, id]] of artemisCoverage.entries()) {
  assert(start < end && (!i || artemisCoverage[i - 1][1] <= start));
  assert.equal(artemisVideo(start).id, id);
  assert.equal(artemisVideo(end - .001).id, id);
  assert.equal(artemisVideo(end), null);
}
for (const [t, seconds] of [[e.opf, 9253.1], [e.dri, 1345], [e.drd, 1404.5],
  [e.sm, 3615], [e.entry, 4820.3], [e.drogue, 5772.5], [e.mains, 5844.8],
  [e.splash - 90, 5932.3], [e.splash, 6022.3]]) {
  const prev = artemisVideo(t - .01);
  assert(Math.abs(artemisVideo(t).seconds - seconds) < 1e-6);
  assert(Math.abs(prev.seconds + prev.rate * .01 - seconds) < 1e-6);
}
assert.equal(artemisVideo(e.far), null);
assert.equal(artemisCamera("auto", { t: e.splash - 90 }), "recovery");
assert.equal(artemis1.start + e.sm * 1000, Date.parse("2022-12-11T17:00:11Z"));
assert.equal(Object.keys(e).length, events.length);
for (let i = 1; i < events.length; i++) assert(events[i][1] > events[i-1][1], events[i][0]);
assert.equal(artemisChapters.length, 36);
for (const [i, { key, start, end }] of artemisChapters.entries()) {
  assert(start <= e[key] && e[key] <= end, key);
  if (i) assert(start >= artemisChapters[i-1].end, key);
}
const fuel = fuelBudget({ engines: artemisPower(0), e });
for (const key of Object.keys(artemisPower(0))) {
  assert.equal(fuel(key, e.pad), 1, key);
  assert.equal(fuel(key, e.end), 0, key);
}
assert.equal(artemisBurns.length, 19);
for (const { start, end, bank } of artemisBurns) {
  const lit = t => engineLevels(artemisPower(t)[bank]).lit;
  assert.equal(lit(start - .01), 0);
  assert.equal(lit(start + .5), { oms: 1, aux: 8, orionRcs: 4 }[bank]);
  assert.equal(lit(end), 0);
  assert(fuel(bank, end) < fuel(bank, start));
}
assert.match(artemisStage(e.power), /4 trips/);
assert.equal(artemisStage(e.restored), "Orion");

function flight(t) {
  const d = new Date(artemis1.start + Math.round(t * 1000));
  const state = artemisOrbit(d);
  const f = state.pos.flight;
  const basis = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(f.forward, f.up, f.right));
  const sun = RotateVector(Rotation_EQJ_EQD(d), GeoVector("Sun", d, true));
  const light = new Vector3(sun.x, sun.z, -sun.y).multiplyScalar(149597871)
    .applyAxisAngle(new Vector3(0, 1, 0), -MathUtils.degToRad(15 * SiderealTime(d)))
    .sub(f.point).normalize();
  artemisPose(f, basis, light);
  const nav = navigation(d, state, null, artemisOrbit);
  assert(Number.isFinite(nav.top.pitch));
  if (t === e.outbound || t === e.inbound) assert.equal(nav.body, "Moon");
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
  const { position, target, up, tangent } = artemisFrame(artemisCamera("auto", f), f, 16 / 9);
  const direction = target.clone().sub(position).normalize();
  const right = direction.clone().cross(up).normalize();
  const vertical = right.clone().cross(direction);
  const delta = new Vector3(x, y, z).applyQuaternion(padRotation).add(f.padOffset).sub(position);
  const span = delta.dot(direction) * tangent * 2;
  return { u: .5 + delta.dot(right) * 9 / (16 * span), v: .5 - delta.dot(vertical) / span };
}
assert(Math.abs(padPoint(-60, 0, 0, 0).v - padPoint(-60, 0, 98.15, 0).v - .39) < .02);
assert(Math.abs(padPoint(-45, 0, 70, 0).u - .69) < .02);
assert(Math.abs(padPoint(-25, 0, 70, 0).u - padPoint(-25, -20.8, 70, 0).u - .118) < .01);
assert(Math.abs(padPoint(-13, 0, 4, 6.4).u - padPoint(-13, 0, 4, -6.4).u - .586) < .02);

let count = 0;
function inspect(id, t) {
  const f = flight(t);
  for (const aspect of [1.6, 390/844, 844/390]) {
    const shot = artemisFrame(id, f, aspect);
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
for (const [id, [, start, end]] of Object.entries(artemisWindows)) {
  assert.equal(start, Math.round(start * 1000) / 1000, id);
  assert.equal(end, Math.round(end * 1000) / 1000, id);
  assert(!artemisAvailable({ t: start - .001 }, id));
  assert(!artemisAvailable({ t: end }, id));
  for (const t of [start, (start + end) / 2, Math.min(e.end, end - .001)]) {
    assert.equal(artemisCamera(id, { t }), id);
    inspect(id, t);
  }
}
for (const [i, [t, id]] of artemisCuts.entries()) {
  assert.equal(t, Math.round(t * 1000) / 1000, id);
  assert.equal(artemisCamera("auto", { t }), id);
  if (i) assert.equal(artemisCamera("auto", { t: t - .001 }), artemisCuts[i-1][1]);
  if (id) inspect(id, t);
}
// All camera/phase intersections, including intermediate days for the
// long manual views. A valid clock alone cannot rule out a singular lens.
for (const [id, [, start, end]] of Object.entries(artemisWindows)) {
  for (const [, t] of events) if (t >= start && t < end) inspect(id, t);
  for (let t = start + 43200; t < end; t += 86400) inspect(id, t);
}

// During ordinary coasts the tail points at the Sun. A near-polar
// projection used to swing the body by over 70° in forty seconds.
for (const t of [e.link, e.far, e.power, e.exit]) {
  assert.ok(flight(t).sunLocal.y < -.999999);
}
for (const { start, end, bank, key } of artemisBurns) {
  if (bank === "orionRcs" || key === "uss") continue;
  let last = flight(start - 420);
  for (let t = start - 419; t <= end + 420; t++) {
    const f = flight(t);
    const angle = last.mount.rotation.angleTo(f.mount.rotation);
    // Smoothstep needs at most 1.5 * 180° / 420 s plus Earth rotation.
    assert.ok(angle < MathUtils.degToRad(.65), key + " slew at " + t);
    last = f;
  }
}

// Check both discs against the lens at all contacts, with allowance
// for the rounded UTC second. The shot must cover both partial phases.
for (const [t, total] of [[e.eclipse, false], [e.hidden, true], [e.emerge, true], [e.clear, false]]) {
  const f = flight(t);
  const earth = f.point.clone().negate(), moon = f.moon.clone().add(earth);
  const ra = Math.asin(6371 / earth.length()), rb = Math.asin(1737.4 / moon.length());
  assert.ok(Math.abs(moon.angleTo(earth) - (total ? rb - ra : rb + ra)) < .000007);
  assert.equal(artemisCamera("auto", f), "pair");
  for (const aspect of [1.6, 390/844, 844/390]) {
    const { position, target, tangent } = artemisFrame("pair", f, aspect);
    const centre = target.sub(position);
    for (const [dir, radius] of [[earth, ra], [moon, rb]]) {
      assert.ok(centre.angleTo(dir) + radius < Math.atan(tangent * aspect));
    }
  }
}

// 1280 by 800 desktop with the left mission panel and floating guide.
// Replay shift puts the principal point at (678,400). Fit the actual
// angular discs and the hull centre in the space around the instruments.
function screen(t) {
  const f = flight(t);
  const view = artemisCamera("auto", f);
  const { position, target, up, tangent } = artemisFrame(view, f, 1.6, 1, "left", true);
  const direction = target.clone().sub(position).normalize();
  const right = direction.clone().cross(up).normalize();
  const vertical = right.clone().cross(direction);
  const project = (offset, radius) => {
    const length = offset.dot(direction);
    const scale = 400 / (tangent * length);
    return [678 + offset.dot(right) * scale, 400 - offset.dot(vertical) * scale, radius * scale];
  };
  const earth = f.point.clone().negate().addScaledVector(position, -.001);
  return [
    project(earth, 6371), project(earth.clone().add(f.moon), 1737.4),
    project(position.clone().negate(), 2.515),
  ];
}
for (const t of [e.eclipse, e.hidden, e.emerge, e.clear, e.far]) {
  const projected = screen(t);
  if (t !== e.far) projected.pop(); // Occultation looks past Orion.
  for (const [x, y, r] of projected) {
    assert.ok(r > 0 && x - r > 600 && x + r < 1200 && y + r < 655, t);
    assert.ok(y - r > (x + r > 880 ? 288 : 194), t);
  }
}

// Delta from the crew module centre to the furthest visible canopy.
// CPAS trailing distances plus capsule, cover displacement and canopy.
for (const [t, metres] of [[e.cover + 1.6, 53], [e.drogue + 1, 36], [e.mains + 2.9, 85], [e.splash - 1, 82]]) {
  const f = flight(t);
  const { target, tangent, range } = artemisFrame("chutes", f, 1.6);
  assert(target.dot(f.up) + tangent * range > metres, t);
  assert(target.dot(f.up) - tangent * range < -2, t);
  assert(artemisFrame("chutes", f, 1.6, 5).target.length() < .001);
}
for (const key of Object.keys(artemisIssues)) {
  const step = artemisChapters.find(s => s.key === key);
  assert(step.start < e[key] && step.end > e[key]);
  inspect(key, e[key]);
}
for (const t of [e.boosters, e.fairing, e.escape, e.split, e.detach, e.sm, e.cover, e.drogue, e.mains, e.splash]) {
  const before = flight(t - .01), at = flight(t);
  const after = flight(t + .01);
  for (const other of [before, after]) {
    assert(at.mount.rotation.angleTo(other.mount.rotation) < .01, t);
    // By splashdown the model origin is 84 m below the capsule.
    // Check the hardware pivot as the capsule starts to bob.
    const pivot = f => f.mount.origin.clone().addScaledVector(f.top, 84.65);
    assert(pivot(at).distanceTo(pivot(other)) < .1, t);
  }
  assert.deepEqual(flight(t).mount, at.mount);
}
for (let t = e.tli; t < e.entry; t += 7200) flight(t);
for (const t of [0, e.outbound, e.inbound, e.end]) flight(t);
console.log(count, "Artemis camera frames, navigation, cut boundaries, power and guided stops passed");
