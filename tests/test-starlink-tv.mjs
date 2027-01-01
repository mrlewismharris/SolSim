import assert from "node:assert/strict";
import { Quaternion, Vector3 } from "three";
import {
  falconCamera, falconFrame, falconRecovery, falconVideo, nextFalconVideo,
} from "../src/camera/falcon-broadcast.mjs";
import {
  flight16Camera, flight16Subjects, flight16Video, nextFlight16Video, starshipFrame,
} from "../src/camera/starship-broadcast.mjs";
import { flight, payloadOrbit, starlink62, times } from "../src/spacecraft/missions.js";
import { starlink313 } from "../src/spacecraft/starship-flight.js";

const origin = new Vector3(), orientation = new Quaternion();
const aspect = 16 / 9;
const falcon = t => {
  const f = flight(starlink62, t, falconRecovery(t) && "broadcast");
  const id = falconCamera("auto", f);
  return { id, f, shot: falconFrame(id, f, aspect, origin, orientation, true) };
};
const e = times(starlink313);
const starship = t => {
  const { booster, ship } = flight16Subjects(t, e, false);
  const at = new Date(starlink313.start + t * 1000);
  const f = payloadOrbit(starlink313.payloads[0], at, null, null, booster, ship).pos.flight;
  const id = flight16Camera("auto", f);
  return { id, f, shot: starshipFrame(id, f, aspect, origin, orientation) };
};

// In-picture MET and source offsets from the linked frames in docs/starlink-tv.md.
// Replay each sequence in both directions, including sub-second seeks across cuts.
function check(video, view, source, id, cues) {
  for (const [t, seconds, camera] of [...cues, ...cues.toReversed()]) {
    const clip = video(t);
    assert.ok(clip.available && clip.title);
    assert.equal(clip.id, id);
    assert.equal(clip.source, source);
    assert.equal(clip.seconds, seconds);
    if (!camera) continue;
    const frame = view(t);
    assert.equal(frame.id, camera, source + " at " + t);
    assert.ok(frame.shot.tangent > 0 && Number.isFinite(frame.shot.range));
  }
}

assert.equal(starlink62.start, Date.parse("2023-04-19T14:31:10Z"));
assert.equal(nextFalconVideo(-3600), -541);
assert.equal(falconVideo(-541.01).available, false);
check(falconVideo, falcon, "SpaceX", "kpoMcjTvylk", [
  [-541, 0], [-141, 400, "tower"], [-27, 514, "tower"], [0, 541, "tower"],
  [9, 550, "pad"], [11, 552, "wide"], [15.75, 556.75, "wide"], [16, 557, "track"],
  [118, 659, "aft"], [147, 688, "ring"], [153, 694, "vacuum"],
  [168, 709, "fins"], [186, 727, "forward"], [372, 913, "fins"],
  [477, 1018, "vacuum"], [501, 1042, "fins"], [506, 1047, "deck"],
  [517, 1058, "deck"], [535, 1076, "orbit"], [549, 1090, "deck"],
  [565, 1106, "orbit"], [593.75, 1134.75, "orbit"],
]);
assert.equal(falconVideo(594).available, false);
assert.equal(nextFalconVideo(594), undefined);
assert.equal(falconVideo(3913).available, false);
assert.equal(falcon(516).f.booster, true);
assert.equal(flight(starlink62, 516, true).booster, false);
assert.equal(falconCamera("auto", flight(starlink62, 479, true)), "fins");

// The tower close-up changes focal length but not station. Ground, wide
// and deck shots keep the launch site or landing platform fixed in view.
const nose = falcon(-27).shot, full = falcon(0).shot;
assert.ok(nose.position.equals(full.position) && nose.tangent < full.tangent / 3);
for (const [a, b] of [[11, 15], [504, 506]]) {
  const axis = t => {
    const { position, target } = falcon(t).shot;
    return target.sub(position);
  };
  assert.ok(axis(a).distanceTo(axis(b)) < 1e-6);
}
assert.ok(falcon(16).shot.tangent < falcon(15).shot.tangent / 50);

assert.equal(nextFlight16Video(-601), -600);
assert.equal(flight16Video(-600.25).available, false);
assert.equal(flight16Video(-355).available, false);
assert.equal(nextFlight16Video(-355), -343);
check(flight16Video, starship, "Space Affairs", "sZ1Q-9AcoAs", [
  [-600, 2292], [-492, 2400], [-424, 2468], [-414, 2488], [-374, 2528],
  [-343, 2563], [-306, 2600, "aerial"], [-116, 2790, "coast"], [-68, 2838, "flyby"],
  [-60.25, 2845.75, "flyby"], [-60, 3049, "coast"], [0, 3109, "pad"],
  [1.75, 3110.75, "pad"], [2, 3111, "flyby"], [8, 3117, "chase"],
  [17, 3126, "track"], [27, 3136, "aft"], [142, 3251, "aft"],
  [166, 3275, "track"], [208, 3317, "fin"], [368, 3477, "engines"],
  [390, 3499, "catch"], [429.75, 3538.75, "crown"], [430, 3541, "crown"],
  [473, 3584, "aft"], [500, 3611, "port"], [1545, 4656, "port"], [1557, 4668, "deck"],
  [2087, 5198, "slot"], [39686.75, 42797.75],
]);
for (const t of [39687, 39800, 39995.75]) {
  assert.equal(flight16Video(t).available, false);
  assert.equal(nextFlight16Video(t), 39996);
}
check(flight16Video, starship, "Space Affairs", "gF_CCoCEYy8", [
  [39996, 0], [77692, 37696, "deck"], [79476, 39480, "flap"],
  [80221, 40225, "flap"], [80908, 40912, "track"], [81036, 41040, "track"],
  [81051, 41055, "track"], [81057, 41061, "approach"], [81074, 41078, "approach"],
  [81076, 41080, "padCatch"], [81082, 41086, "padCatch"], [81086, 41090, "catch"],
  [81800.75, 41804.75],
]);
assert.equal(flight16Video(81801).available, false);
assert.equal(nextFlight16Video(81801), undefined);
const span = t => {
  const { shot } = starship(t);
  return shot.range * shot.tangent * 2;
};
assert.ok(span(81036) < span(81012) / 2);
assert.ok(span(81057) > span(81051) * 30);
assert.ok(span(81100) < span(81090));
console.log("Starlink webcast clocks, camera cuts, framing, gaps and recovery handoffs passed");
