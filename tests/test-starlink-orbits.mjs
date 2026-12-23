import assert from "node:assert/strict";
import { propagate, gstime, eciToGeodetic, twoline2satrec } from "satellite.js";
import { payloads } from "../src/spacecraft/starlink.js";
import { payloadOrbit, deployTime, replayLimit } from "../src/spacecraft/missions.js";
import { earthPoint, nearbyStarlinks } from "../src/spacecraft/starlink-links.js";

function sample(date, {sat}) {
  const pos = propagate(sat, date);
  return {pos, geo: eciToGeodetic(pos.position, gstime(date))};
}
assert.equal(new Set(payloads.map(p => p.id)).size, 21);
assert.equal(payloads.filter(p => p.tle).length, 18);
const positions = new Set();
for (const payload of payloads) {
  const lines = payload.tle?.split("\n");
  const elements = lines ? {sat: twoline2satrec(lines[1].slice(0,53) + " 00000-0" + lines[1].slice(61), lines[2])} : null;
  if (lines) assert.equal(elements.sat.satnum, payload.id);
  const at = ms => payloadOrbit(payload, new Date(ms), elements, sample);
  const point = ms => earthPoint(at(ms).geo);
  const first = at(deployTime + 70000);
  assert.equal(first.pos.flight.payload.id, payload.id);
  assert.ok(point(deployTime + 70000).distanceTo(point(deployTime + 70001)) < .009);
  for (let time = deployTime; time < replayLimit; time += 600000) {
    const { height } = at(time).geo;
    assert.ok(height > 300 && height < 700);
    const speed = point(time).distanceTo(point(time + 1000));
    assert.ok(speed > 6 && speed < 9, payload.name + " speed " + speed);
  }
  positions.add(point(deployTime + 1800000).toArray().join());
  if (payload.replayOnly) {
    assert.ok(at(replayLimit).pos.absent);
  } else {
    assert.ok(point(replayLimit - 1).distanceTo(point(replayLimit)) < .009);
    assert.deepEqual(at(replayLimit).geo, sample(new Date(replayLimit), elements).geo);
  }
  assert.deepEqual(at(deployTime + 70000).geo, first.geo);
}
assert.equal(positions.size, 21);
const geo = { height: 350, longitude: 0, latitude: 0 };
const peers = [.6, .4, .3, .2, .1, Math.PI].map((longitude, i) =>
  ({item: payloads[i], geo: {...geo, longitude}}));
const links = train => nearbyStarlinks(payloads[10], new Date(), geo, new Map(), null, train);
assert.deepEqual(links(peers).map(l => l.name), [4,3,2].map(i => payloads[i].name));
assert.equal(links(peers.slice(-1)).length, 0);
console.log("Verified 21 deployment paths, 18 catalogue handoffs and neighbour selection.");
