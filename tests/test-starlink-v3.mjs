import assert from "node:assert/strict";
import { propagate, eciToGeodetic, gstime } from "satellite.js";
import { satelliteModel } from "../src/spacecraft/satellite-models.js";
import { starlinkV3, ommElements } from "../src/spacecraft/starlink-v3.mjs";
import { nearbyStarlinks } from "../src/spacecraft/starlink-links.js";

const members = starlinkV3();
const catalogue = new Map(members.map(item => [item.id, item]));
assert.equal(catalogue.size, 76);
assert.equal(new Set(members.map(item => item.name)).size, 76);
assert.deepEqual(["31-1", "31-2", "31-3"].map(group =>
  members.filter(item => item.group === group).length), [26, 26, 24]);
assert.equal(members.filter(item => item.type.startsWith("SupGP ")).length, 24);
assert.equal(catalogue.get("100855").name, "STARLINK-40083");
assert.equal(satelliteModel({ name: "STARLINK-4008" }).asset, "starlink-v1");
assert.equal(satelliteModel({ name: "STARLINK-30107" }).asset, "starlink-v2mini");

const date = new Date("2026-12-24T07:00:00Z");
function orbit(item, date) {
  const { sat, ballistic } = ommElements(item.tle);
  const pos = propagate(sat, date);
  const geo = eciToGeodetic(pos.position, gstime(date));
  assert.ok(geo.height > 100 && geo.height < 700, item.name);
  assert.equal(ballistic.bstar, 0);
  return { pos, geo };
}
for (const item of members) {
  assert.equal(satelliteModel(item).asset, "starlink-v3");
  assert.ok(item.key.includes("starlink v3"));
  orbit(item, date);
}
const [first] = members;
const links = nearbyStarlinks(first, date, orbit(first, date).geo, catalogue, orbit);
assert.ok(links.length && links.every(link => Number.isFinite(link.distance)));

// At this epoch the equatorial candidates lie 0.5° to 24.5° east of
// the observer across the date line. Triples tie even at the cutoff.
const fleet = members.map((item, i) => ({
  ...item,
  tle: { ...item.tle, EPOCH: date.toISOString().slice(0, -1),
    MEAN_MOTION: 15, INCLINATION: 0, RA_OF_ASC_NODE: gstime(date) * 180 / Math.PI,
    ARG_OF_PERICENTER: 0, MEAN_ANOMALY: 180 + (17 * i) % 25 },
}));
const items = new Map(fleet.map(item => [item.id, item]));
const observer = { height: 350, latitude: 0, longitude: 179.5 * Math.PI / 180 };
for (const rocket of [false, true]) {
  const expected = fleet.filter(item => item.id !== first.id && (!rocket || item.group !== first.group))
    .sort((a, b) => a.tle.MEAN_ANOMALY - b.tle.MEAN_ANOMALY).slice(0, 32);
  const propagated = [];
  nearbyStarlinks(first, date, observer, items, (item, time) => {
    assert.equal(time, date);
    propagated.push(item.id);
    return { pos: {}, geo: observer };
  }, null, rocket);
  assert.deepEqual(propagated, expected.map(item => item.id));
}

const newer = { ...first.tle, EPOCH: "2026-12-25T00:00:00" };
assert.equal(starlinkV3([newer])[0].tle, newer);
assert.deepEqual(starlinkV3([{ ...newer, BSTAR: null }]), members);
assert.deepEqual(starlinkV3([{ ...newer, OBJECT_ID: "2026-999B" }]), members);
console.log("76 V3 orbits, optical link estimates and supplemental refresh passed");
