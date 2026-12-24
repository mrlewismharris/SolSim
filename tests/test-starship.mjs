import assert from "node:assert/strict";
import { Quaternion, Vector3 } from "three";
import {
  flight16Available,
  flight16Camera,
  flight16Cameras,
  flight16Subjects,
  flight16Video,
  rocketAnchor,
  starshipFrame,
} from "../src/camera/starship-broadcast.mjs";
import { propagate, gstime, eciToGeodetic } from "satellite.js";
import { group313, payloadFor } from "../src/spacecraft/starlink.js";
import { starlinkV3, ommElements } from "../src/spacecraft/starlink-v3.mjs";
import { missions, payloadMission, payloadOrbit, times } from "../src/spacecraft/missions.js";
import {
  dispenserOffset,
  release313,
  starlink313 as m,
  starshipPose,
  v3Rotation,
} from "../src/spacecraft/starship-flight.js";
import { earthPoint, nearbyStarlinks } from "../src/spacecraft/starlink-links.js";

const e = times(m);
assert.ok(missions.includes(m));
assert.equal(group313.length, 24);
assert.equal(release313(0), e.deploy);
assert.equal(release313(23), e.lastDeploy);
assert.ok(m.events.every((event, i) => !i || event[1] > m.events[i - 1][1]));
const at = (t) => new Date(m.start + 1000 * t);
function sample(date, { sat }) {
  const pos = propagate(sat, date);
  return { pos, geo: eciToGeodetic(pos.position, gstime(date)) };
}
const train = new Set();
for (const payload of group313) {
  const elements = ommElements(payload.tle);
  const flight = (t, booster = false, ship = false) =>
    payloadOrbit(payload, at(t), elements, sample, booster, ship);
  const point = (t) => earthPoint(flight(t).geo);
  const release = release313(payload.index);
  assert.equal(payloadMission(payloadFor(payload)), m);
  assert.ok(point(release).distanceTo(point(release - 0.001)) < 0.009);
  assert.equal(flight16Camera("auto", flight(release - 2).pos.flight), "bay");
  assert.equal(flight16Camera("auto", flight(release).pos.flight), "slot");
  assert.equal(flight16Camera("auto", flight(release + 3).pos.flight), "sat");
  assert.equal(flight16Available(flight(release + 3, false, true).pos.flight, "sat"), false);
  assert.equal(flight(release - 1).pos.flight.stage, "Ship 43");
  assert.equal(flight(release).pos.flight.stage, payload.name);
  assert.equal(flight(release + 60, false, true).pos.flight.stage, "Ship 43");
  assert.ok(point(release + 90).distanceTo(point(release + 90.001)) < 0.009);
  train.add(point(e.train).toArray().join());
  for (let t = release; t < e.catalogue; t += 300) {
    assert.ok(flight(t).geo.height > 200 && flight(t).geo.height < 550);
    const speed = point(t).distanceTo(point(t + 1));
    assert.ok(speed > 6 && speed < 9, payload.name + " at " + t + " speed " + speed);
  }
  assert.ok(point(e.catalogue - 0.001).distanceTo(point(e.catalogue)) < 0.009);
  assert.deepEqual(flight(e.catalogue).geo, sample(at(e.catalogue), elements).geo);
  assert.deepEqual(flight(release).pos.flight.age, 0);
}
assert.equal(train.size, 24);
const first = group313[0];
const updated = starlinkV3([{ ...first.tle, NORAD_CAT_ID: 123456, EPOCH: "2026-12-25T01:00:00" }]);
assert.equal(payloadFor(updated.find((item) => item.id === "123456")), first);
assert.equal(payloadFor(updated[0]), undefined);
const flight = (t, b = false, s = false) => payloadOrbit(first, at(t), ommElements(first.tle), sample, b, s);
for (const state of [flight(0), flight(e.touch, true), flight(e.shipCatch, false, true)]) {
  assert.ok(Math.abs((state.geo.latitude * 180) / Math.PI - m.lat) < 0.00001);
  assert.ok(Math.abs((state.geo.longitude * 180) / Math.PI - m.lon) < 0.00001);
  assert.ok(state.pos.velocity.length() > 0);
  assert.equal(state.pos.flight.speed, 0);
}
for (const t of [e.split, e.cutoff, e.deorbit, e.entry, e.flip]) {
  const a = flight(t - 0.001, false, true),
    b = flight(t, false, true);
  assert.ok(earthPoint(a.geo).distanceTo(earthPoint(b.geo)) < 0.009);
}
const frames = [
  [-60, "coast"],
  [-12, "pad"],
  [0, "pad"],
  [5, "chase"],
  [21, "track"],
  [31, "aft"],
  [58, "track"],
  [140, "aft"],
  [143, "aft"],
  [166, "track"],
  [209, "fin"],
  [314, "fin"],
  [364, "engines"],
  [381, "approach"],
  [389, "catch"],
  [399, "aft"],
  [488, "orbit"],
  [2084, "bay"],
  [2087, "slot"],
  [2089, "sat"],
  [2103, "sat"],
  [e.heating, "flap"],
  [e.transonic, "track"],
  [e.flip + 4, "approach"],
  [e.shipCatch, "catch"],
];
const origin = new Vector3(0, 6371, 0);
const orientation = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.86);
for (const [t, expected] of [...frames, ...frames.toReversed()]) {
  const { booster, ship } = flight16Subjects(t, e, false);
  const f = flight(t, booster, ship).pos.flight;
  assert.equal(flight16Camera("auto", f), expected, "cut at " + t);
  assert.equal(flight16Camera("", f), "");
  for (const id of Object.keys(flight16Cameras)) {
    if (!flight16Available(f, id)) continue;
    assert.equal(flight16Camera(id, f), id);
    for (const aspect of [9 / 16, 16 / 9]) {
      const frame = starshipFrame(id, f, aspect, origin, orientation);
      assert.ok(frame.range > 0 && frame.tangent > 0 && Number.isFinite(frame.tangent));
      assert.ok(frame.target.clone().sub(frame.position).cross(frame.up).length() > 0.01);
      assert.ok(frame.eye.distanceTo(origin.clone().addScaledVector(frame.position, 0.001)) < 1e-8);
    }
  }
}
for (const [time, id] of [
  [136, "ring"],
  [142, "ring"],
  [143, "skirt"],
  [149, "aft"],
]) {
  assert.equal(flight16Camera("staging", flight(time).pos.flight), id);
}
for (const age of [0, 4, 15, 30, 90]) {
  const f = flight(e.deploy + age).pos.flight;
  const frame = starshipFrame("sat", f, 1.6, origin, orientation);
  const local = frame.position
    .applyQuaternion(orientation.clone().invert())
    .sub(starshipPose(f).offset)
    .sub(dispenserOffset(age))
    .applyAxisAngle(new Vector3(0, 1, 0), -v3Rotation(age));
  assert.ok(local.distanceTo(new Vector3(1.9, 4.35, 2.05)) < 1e-8);
}
const liftoff = flight(0).pos.flight;
assert.ok(rocketAnchor(liftoff, orientation).length() > 0);
assert.equal(rocketAnchor({ ...liftoff, cameraId: "ring" }, orientation), null);

// One visible peer, one below the local horizon, one behind Earth and
// one still in the dispenser. The latter must never be propagated.
const peers = [
  group313[1],
  ...starlinkV3()
    .filter((p) => p.group === "31-1")
    .slice(0, 3),
];
const catalogue = new Map(peers.map((p) => [p.id, p]));
const radio = nearbyStarlinks(
  first,
  at(0),
  { height: 270, longitude: 0, latitude: 0 },
  catalogue,
  (p) => {
    assert.notEqual(p.group, "31-3");
    return {
      pos: {},
      geo: { longitude: [0, 0.01, 0.3, Math.PI][peers.indexOf(p)], latitude: 0, height: 500 },
    };
  },
  null,
  true,
);
assert.deepEqual(
  radio.map((p) => p.name),
  [peers[1].name],
);
assert.equal(flight16Camera("auto", undefined), "");
assert.equal(flight16Camera("pad", flight(62).pos.flight), "");
assert.equal(flight16Camera("auto", flight(e.deploy + 25).pos.flight), "");
assert.equal(flight16Camera("auto", flight(e.lastDeploy, false, true).pos.flight), "slot");
assert.deepEqual(flight16Video(0), { id: "sZ1Q-9AcoAs", seconds: 3110, available: true });
assert.deepEqual(flight16Video(81035), { id: "gF_CCoCEYy8", seconds: 41040, available: true });
assert.equal(flight16Video(e.catalogue).available, false);
assert.equal(flight16Video(39800).available, false);
console.log("Flight 16 camera cuts, webcast clocks, catches, 24 releases and catalogue handoffs passed");
