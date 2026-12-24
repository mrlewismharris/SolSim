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
const newer = { ...first.tle, EPOCH: "2026-12-25T00:00:00" };
assert.equal(starlinkV3([newer])[0].tle, newer);
assert.deepEqual(starlinkV3([{ ...newer, BSTAR: null }]), members);
assert.deepEqual(starlinkV3([{ ...newer, OBJECT_ID: "2026-999B" }]), members);
console.log("76 V3 orbits, optical link estimates and supplemental refresh passed");
