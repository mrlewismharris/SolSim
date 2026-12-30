import assert from "node:assert/strict";
import { Vector3 } from "three";
import { apollo11, events as e } from "../src/spacecraft/apollo-events.mjs";
import { apolloOrbit } from "../src/spacecraft/apollo-orbit.js";
import { apolloLinks } from "../src/spacecraft/apollo-network.js";
import {
  trackView,
  spentStages,
  localCourse,
  transferCourse,
} from "../src/spacecraft/apollo-track.js";
import { createApolloGlobe } from "../src/ui/apollo-globe.js";
import { lunarReadout } from "../src/ui/lunar-telemetry.mjs";

const moon = new Vector3(372000, 71000, -54000);
const at = (t, csm = false) => apolloOrbit(apollo11.start + t * 1000, moon, csm).pos.flight;
for (const [name, split, apex, impact, lat, lon] of [
  ["S-IC", e.split, e.apex, e.impact, 30.212, -74.038],
  ["S-II", e.split2, e.apex2, e.impact2, 31.535, -34.844],
]) {
  const stage = (t) => spentStages(t).find((s) => s.name === name);
  assert.equal(stage(split - 0.01), undefined);
  assert.ok(stage(split).altitude < stage(apex).altitude);
  assert.ok(stage(impact - 1).altitude > 0);
  for (const t of [impact, impact + 9.999]) {
    assert.equal(stage(t).altitude, 0);
    assert.ok(stage(t).alpha > 0);
    assert.ok(Math.abs((stage(t).latitude * 180) / Math.PI - lat) < 1e-6);
    assert.ok(Math.abs((stage(t).longitude * 180) / Math.PI - lon) < 1e-6);
  }
  assert.equal(stage(impact + 10), undefined);
  assert.ok(stage(impact - 5)); // rewind
}
assert.equal(spentStages(e.split2 + 1).length, 2);
for (const [a, b, from, to] of [
  [e.tli, e.tliEnd, "earth", "transfer"],
  [e.balance, e.balance + 1800, "transfer", "lunar"],
  [e.tei, e.teiEnd, "lunar", "transfer"],
  [e.sm - 10000, e.sm - 3600, "transfer", "earth"],
]) {
  assert.equal(trackView(a)[from], 1);
  assert.equal(trackView(b)[to], 1);
  assert.ok(Math.abs(trackView((a + b) / 2)[to] - 0.5) < 1e-10);
}
for (const [start, end, home] of [
  [e.mcc, e.mccEnd, false],
  [e.homeTrim, e.homeEnd, true],
]) {
  const before = transferCourse(at(start), home);
  const after = transferCourse(at(end), home);
  assert.ok(Math.abs(before.future.at(-1).miss) > 0);
  assert.equal(Math.abs(after.future.at(-1).miss), 0);
  assert.equal(after.past.at(-1).fraction, after.future[0].fraction);
  assert.deepEqual(transferCourse(at(start), home), before);
}
assert.ok(localCourse(at(e.loi - 1)).future.at(-1).altitude > 2000);
assert.ok(localCourse(at(e.loiEnd)).future.at(-1).altitude < 400);
for (const t of [e.undock, e.sepEnd, e.pdi, e.step, e.ascent, e.insert, e.tpi, e.redock - 1]) {
  const lm = at(t),
    csm = at(t, true);
  assert.equal(csm.stage, "Columbia");
  assert.equal(lm.stage, "Eagle");
  assert.ok(csm.point.distanceTo(lm.columbia.point) < 1e-8);
  assert.deepEqual(lm.lunarGeo, csm.eagle.lunarGeo);
  assert.deepEqual(csm.lunarGeo, lm.columbia.lunarGeo);
  assert.ok(csm.speed > 1.6 && csm.speed < 1.68);
  assert.ok(!csm.landingSite);
  const { x, y, z } = csm.eagle.offset;
  const projected = csm.point
    .clone()
    .addScaledVector(csm.forward, x / 1000)
    .addScaledVector(csm.up, y / 1000)
    .addScaledVector(csm.right, z / 1000);
  assert.ok(projected.distanceTo(lm.point) < 1e-7);
  assert.equal(apolloLinks(csm).other.name, "Eagle");
  assert.equal(apolloLinks(lm).other.name, "Columbia");
}
assert.equal(lunarReadout(at(e.step)).altitude, "0.0 m");
assert.equal(lunarReadout(at(e.step, true)).altitude, "64.92 mi (104.48 km)");
assert.ok(!at(e.redock, true).eagle);
const link = (t, csm) => apolloLinks(at(t, csm));
for (const [t, site] of [
  [0, "MILA"],
  [220, "Grand Bahama"],
  [470, "Bermuda"],
  [823, "Vanguard"],
  [1050, "Canary"],
  [2300, "Tananarive"],
  [3200, "Carnarvon"],
  [3740, "Honeysuckle"],
  [e.tli, "Redstone"],
  [e.tliEnd - 45, "Mercury"],
  [e.tliEnd, "Hawaii"],
  [e.splash, "USS Hornet"],
])
  assert.equal(link(t).receiver.name, site);
assert.equal(link(e.tliEnd).source, "Downlink only");
assert.equal(link(3 * 3600 + 20 * 60).primary.loss, "Antenna blocked");
assert.equal(link(e.dock).primary.loss, "");
assert.equal(link(154 * 3600 + 31 * 60).primary.loss, "Antenna lock lost");
assert.equal(link(1500).primary.loss, "Between passes");
assert.equal(link(e.loi).primary.loss, "Lunar blackout");
assert.equal(link(e.tei).primary.loss, "Lunar blackout");
assert.ok(link(e.pdi + 55).relay);
assert.ok(!link(e.pdi + 80).relay);
assert.equal(link(e.step).tv.name, "Honeysuckle");
assert.equal(link(e.tvMoon + 300).tv.name, "Goldstone");
assert.equal(link(e.tvMoon + 355).tv.name, "Honeysuckle");
assert.equal(link(e.flag).tv.name, "Parkes");
assert.match(link(e.flag).tvRoute, /Sydney → Intelsat/);
assert.ok(link(e.tpi).vhf);
assert.ok(link(e.tpi, true).vhf);
assert.ok(!link(e.step).vhf);
assert.equal(link(e.step, true).primary.loss, "Lunar blackout");
assert.equal(link(e.step).primary.loss, "");
assert.equal(link(e.entry + 60).primary.loss, "Entry blackout");
assert.equal(link(e.visual + 60).primary.loss, "Awaiting reply");

// Execute the inset drawing code at every event and both sides of each
// frame change. This catches NaN projections and stale state on seeks.
const element = () => ({
  classList: { toggle() {} },
  setAttribute() {},
  getAttribute() {},
  textContent: "",
});
const context = new Proxy(
  { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) },
  {
    get: (obj, key) =>
      obj[key] ??
      ((...args) => {
        for (const x of args) if (typeof x === "number") assert.ok(Number.isFinite(x), key);
      }),
  },
);
const canvas = { ...element(), width: 900, height: 474, getContext: () => context };
globalThis.document = { createElement: () => canvas };
globalThis.Image = class {};
const buttons = ["Eagle", "Columbia"].map((value) => ({ ...element(), value, dataset: {} }));
const panel = {
  canvas,
  output: element(),
  ".radioRoute": element(),
  ".radioDetail": element(),
  ".tvRoute": element(),
  querySelector(k) {
    return this[k];
  },
  querySelectorAll() {
    return buttons;
  },
};
const draw = createApolloGlobe(panel, () => {});
let now = 0;
const times = [
  ...Object.values(e),
  e.balance + 10,
  e.tei + 30,
  e.sm - 8000,
  e.teiEnd + 40000,
  e.tli + 140,
  e.split2 + 1,
];
for (const t of times.concat(times.toReversed())) {
  const f = at(t, now % 2000 === 0);
  draw(f, (now += 1000));
  assert.match(panel[".radioRoute"].textContent, /Houston/);
  assert.equal(buttons[0].hidden, t < e.undock || t >= e.redock);
}
console.log("Apollo mission track, orbit focus, stage impacts and radio routes passed.");
