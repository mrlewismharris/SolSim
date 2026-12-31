import assert from "node:assert/strict";
import { Box3, Vector3 } from "three";
import { createSR71Model } from "../src/spacecraft/sr71-model.js";
import { sr71Flight } from "../src/spacecraft/sr71-flight.js";
import { events as e } from "../src/spacecraft/sr71-events.mjs";

const { group, update } = createSR71Model();
const node = (name) => group.getObjectByName(name);
const box = (mesh) => new Box3().setFromObject(mesh, true);
const at = (t) => {
  const f = sr71Flight(t);
  update(f);
  group.position.y = f.agl;
  group.rotation.set(f.roll, 0, f.pitch, "YZX");
  group.updateMatrixWorld(true);
  return f;
};
const near = (measured, expected, limit) =>
  assert.ok(Math.abs(measured - expected) <= limit, `${measured} vs ${expected} ±${limit}`);

at(e.pad);
const body = node("Titanium airframe");
const mains = [node("Starboard main gear"), node("Port main gear")];
const nose = node("Nose gear");
const envelope = box(body).union(box(mains[0])).union(box(mains[1])).union(box(nose));
const size = envelope.getSize(new Vector3());
// NASA FS-2008-6-030-DFRC, p. 3–4. Imperial dimensions rounded to 0.1 ft.
near(size.x, 107.4 * 0.3048, 0.01524);
near(size.y, 18.5 * 0.3048, 0.01524);
near(size.z, 55.6 * 0.3048, 0.01524);
near(nose.position.x - mains[0].position.x, 37.9 * 0.3048, 1e-6);
near(mains[0].position.z - mains[1].position.z, 13.5 * 0.3048, 1e-6);
for (const strut of [nose, ...mains]) near(box(strut).min.y, 0, 1e-6);

// Mesh-space clearance over the local runway, including both extremes
// of pitch, rather than rechecking the altitude formula used in flight.
let worstGap = 0,
  minSkin = Infinity;
for (const from of [e.rotate, e.touch]) {
  for (let i = 0; i <= 40; i++) {
    const t = from + i * (from === e.rotate ? 0.1 : 0.15);
    at(t);
    for (const gear of mains) {
      const gap = box(gear).min.y;
      near(gap, 0, 0.0015);
      worstGap = Math.max(worstGap, Math.abs(gap));
    }
    assert.ok(box(nose).min.y > -0.001);
    minSkin = Math.min(minSkin, box(body).min.y);
  }
}
assert.ok(minSkin > 0.38);
for (let i = 0; i <= 64; i++) {
  update({ gear: 1 - i / 64 });
  group.rotation.set(0, 0, 0);
  group.updateMatrixWorld(true);
  assert.ok(box(mains[0]).min.z > 0.01);
  assert.ok(box(mains[1]).max.z < -0.01);
  assert.ok(box(mains[0]).max.z < 2.5);
}
assert.ok(!mains[0].visible && !nose.visible);
assert.ok(box(nose).max.x > 8.8);
assert.ok(box(mains[0]).max.z < 2.1);

const right = node("Starboard spike"),
  left = node("Port spike");
const jet = node("Starboard afterburner");
at(e.pad);
const forward = right.position.clone();
at(e.first);
const aft = right.position.clone();
near(forward.distanceTo(aft), 0.6604, 1e-6);
assert.ok(jet.visible);
// Both plumes vary independently, but neither moves away from its nozzle.
const portJet = node("Port afterburner");
const nozzle = () => new Vector3(5,0,0).applyMatrix4(jet.matrix);
const lip = nozzle(), lengths = [], differences = [];
for (let i = 0; i < 60; i++) {
  at(e.first+i/60);
  lengths.push(jet.scale.x);
  differences.push(Math.abs(jet.scale.x-portJet.scale.x));
  near(nozzle().distanceTo(lip), 0, 1e-6);
}
assert.ok(Math.max(...lengths)-Math.min(...lengths) > .2);
assert.ok(Math.max(...differences) > .1);
at(e.first);
assert.equal(jet.scale.x, lengths[0]);
for (let seek = 0; seek < 2; seek++) {
  at(e.unstart - 0.01);
  near(right.position.distanceTo(aft), 0, 1e-6);
  at(e.unstart);
  near(right.position.distanceTo(aft), 0, 1e-6);
  assert.ok(!jet.visible && node("Port afterburner").visible);
  at(e.unstart + 0.5);
  near(right.position.distanceTo(forward), 0, 1e-6);
  near(left.position.x, aft.x, 1e-6);
  at(e.record);
  near(right.position.distanceTo(aft), 0, 1e-6);
  assert.ok(jet.visible);
}

const chute = node("Ribbon chute");
at(e.chute);
assert.ok(!chute.visible);
for (let i = 1; i <= 48; i++) {
  at(e.chute + i * 0.05);
  assert.ok(chute.visible);
  assert.ok(box(chute).min.y > 0);
}
const inflated = box(chute);
assert.ok(inflated.min.x < -36 && inflated.min.y > 0);
at(e.jettison);
const before = chute.position.x;
at(e.jettison + 0.001);
near(chute.position.x, before, 0.0001);
for (let i = 0; i <= 60; i++) {
  at(e.jettison + i * 0.025);
  assert.ok(box(chute).min.y >= 0);
}
at(e.end);
assert.ok(box(chute).max.x < -550);
assert.ok(box(chute).max.y < 0.22);
at(e.pad);
assert.ok(!chute.visible && !jet.visible);
console.log("SR-71A envelope, wheels, inlet stroke, burner and chute passed.", {
  metres: size.toArray(),
  worstGap,
  minSkin,
});
