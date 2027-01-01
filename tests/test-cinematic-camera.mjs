import assert from "node:assert/strict";
import { Quaternion, Vector3 } from "three";
import { cameraPose, duration, ease, framing, newShot, placement, validShot } from "../src/camera/cinematic.mjs";
import { compileTimeline, cutAt, timingError, validTimeAction } from "../src/camera/cinematic-time.mjs";
import { defaultOverlay, overlayAlpha } from "../src/camera/cinematic-overlay.mjs";
import { exposureShots, exposureTimes } from "../src/rendering/video-sampling.mjs";

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + " vs " + b);
const object = { position: new Vector3(), rotation: new Quaternion(), radius: 3 };
const frame = {
  position: new Vector3(0, 0, 10), rotation: new Quaternion(), fov: 46,
  targets: new Map([["subject", object]]),
};
const still = newShot(frame, "subject");
const fixed = { ...still, type: "fixed", ...placement("fixed", frame, object, new Vector3(0, 0, 3)) };
const orbit = { ...still, type: "orbit", aim: "focused", speed: 90, ...placement("orbit", frame, object) };
for (const shot of [still, fixed, orbit]) {
  assert.ok(validShot(JSON.parse(JSON.stringify(shot))));
  assert.ok(!validShot({ ...shot, position: [NaN, 2, 3] }));
  assert.ok(!validShot({ ...shot, duration: 0 }));
  assert.deepEqual(cameraPose(shot, 0, frame).position, frame.position);
}
assert.ok(!validShot({ ...fixed, anchor: null }));
const overlay = { ...defaultOverlay(), text: "Approach", start: .5, duration: 2, fadeIn: 3, fadeOut: 1 };
const titled = { ...still, overlay };
assert.ok(validShot(titled));
for (const invalid of [{ text: null }, { corner: "centre" }, { color: "invalid" }, { duration: 0 },
  { size: Infinity }, { x: -1 }, { start: NaN }, { fadeIn: -1 }])
  assert.ok(!validShot({ ...titled, overlay: { ...overlay, ...invalid } }));
// Four seconds of fades compress into two seconds while keeping the 3:1 split.
for (const [t, opacity] of [[0, 0], [.5, 0], [1.25, .5], [2, 1], [2.25, .5], [2.5, 0]])
  close(overlayAlpha(titled, t), opacity);
const titleTiming = o => timingError(compileTimeline([{ ...titled, overlay: { ...overlay, ...o } }], 0, -1).cuts, null, 10);
assert.match(titleTiming({ start: still.duration }), /within the shot/);
assert.match(titleTiming({ duration: .05 }), /misses every frame/);
assert.equal(titleTiming({ duration: .05, fadeIn: 0 }), undefined);
assert.equal(titleTiming({ text: " ", start: 500 }), undefined);
assert.equal(titleTiming({ duration: null }), undefined);
assert.ok(framing(still, frame, "subject", 1).centredInFrame);
assert.equal(framing(still, frame, "missing", 1), null);

const forward = pose => new Vector3(0, 0, -1).applyQuaternion(pose.rotation);
const track = { ...still, aim: "track", direction: "vertical", trackSpeed: -2, moveDuration: 2, curve: "ease-in" };
close(cameraPose(track, 1, frame).position.y, -1);
close(cameraPose(track, 9, frame).position.y, -4);
const pan = { ...still, aim: "pan", angle: 90, moveDuration: 2 };
close(forward(cameraPose(pan, 2, frame)).x, 1);
close(forward(cameraPose({ ...pan, direction: "vertical" }, 9, frame)).y, 1);
const zoom = { ...still, aim: "zoom", endFov: 14, moveDuration: 2, curve: "ease-in" };
assert.ok(validShot(JSON.parse(JSON.stringify(zoom))));
for (const endFov of [undefined, "14", NaN, 0, -1, 1e-9, still.fov, still.fov + 1])
  assert.ok(!validShot({ ...zoom, endFov }));
for (const [t, fov] of [[0, 46], [1, 38], [2, 14], [9, 14]]) {
  const pose = cameraPose(zoom, t, frame);
  close(pose.fov, fov);
  assert.deepEqual(pose.position, frame.position);
  assert.deepEqual(pose.rotation, frame.rotation);
}
close(cameraPose({ ...zoom, moveDuration: null }, zoom.duration / 2, frame).fov, 38);
for (const curve of ["linear", "ease-in", "ease-out", "ease-in-out"]) {
  close(ease(curve, 0), 0);
  close(ease(curve, 1), 1);
}
close(ease("ease-out", .5), .75);
close(ease("ease-in-out", .5), .5);

// A rigid mount follows both rotation and translation. A focused static
// shot stays in place and turns towards the moving target.
object.position.set(6371000, 30, 10);
assert.ok(!framing(still, frame, "subject", 1).centredInFrame);
assert.ok(framing({ ...still, aim: "focused" }, frame, "subject", 1).centredInFrame);
object.rotation.setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2);
const mounted = cameraPose(fixed, 2, frame);
close(mounted.position.distanceTo(mounted.anchor), 7);
close(mounted.anchor.x, object.position.x + 3);
close(mounted.position.x, object.position.x + 10);
close(forward(mounted).x, -1);
const focused = cameraPose({ ...still, aim: "focused" }, 1, frame);
assert.deepEqual(focused.position, frame.position);
close(forward(focused).dot(object.position.clone().sub(focused.position).normalize()), 1);

for (const axis of ["vertical", "horizontal"]) {
  let previous;
  for (let i = 0; i <= 80; i++) {
    const pose = cameraPose({ ...orbit, axis }, i / 20, frame);
    close(pose.position.distanceTo(object.position), 10);
    close(forward(pose).dot(object.position.clone().sub(pose.position).normalize()), 1);
    if (previous) assert.ok(pose.rotation.angleTo(previous) < .1, "continuous through poles");
    previous = pose.rotation;
  }
}
assert.throws(() => cameraPose(fixed, 0, { targets: new Map() }), /unavailable/);

// Decimal shot times must not postpone a cut by one frame. Temporal samples
// immediately before the edit must not leak into the new shot.
const shots = [still, fixed, orbit].map((shot, i) => ({ ...shot, duration: (i + 1) / 10 }));
close(duration(shots), .6);
const sequence = compileTimeline(shots, 0, 1).cuts;
assert.equal(cutAt(sequence, .2999).index, 1);
assert.equal(cutAt(sequence, .3).index, 2);
close(cutAt(sequence, .32).time, .02);
close(cutAt(sequence, 1).time, .3);
const samples = [];
const prepare = ms => ({ shot: cutAt(sequence, ms / 1000).index });
for (const { sample, reset } of exposureShots(18, { fps: 60, temporalSamples: 8 }, Infinity, prepare, true)) {
  if (reset) samples.length = 0;
  samples.push(sample.shot);
}
assert.deepEqual(samples, [2, 2, 2, 2]);

const time = (operation, value) => ({ type: "time", operation, value });
const actions = [
  shots[0], time("mission", -2.5), time("speed", -2), shots[1],
  time("pause"), time("utc", 3000), shots[2], time("resume"), shots[0],
  time("pause"), time("speed", .25), shots[1], time("utc", 6000),
];
for (const action of actions) assert.equal(validTimeAction(action), action.type === "time");
for (const invalid of [null, time("speed", 0), time("speed", Infinity), time("utc", NaN),
  time("utc", "2026-01-01"), time("mission", "5"), time("skip", 1)])
  assert.ok(!validTimeAction(invalid));

const { cuts, states } = compileTimeline(actions, 1000, 3, 10000);
assert.equal(states.length, actions.length + 1);
assert.deepEqual(cuts.map(c => [c.startTime, c.rate]), [
  [1000, 3], [7500, -2], [3000, 0], [3000, -2], [2800, .25],
]);
assert.deepEqual(states.map(s => s.startTime),
  [1000, 7500, 7500, 7500, 7100, 3000, 3000, 3000, 3000, 2800, 2800, 2800, 6000, 6000]);
close(states.at(-1).start, .9);
assert.equal(cutAt(cuts, .1).shot, shots[1]);
close(cutAt(cuts, .2).utc, 7300);
assert.equal(cutAt(cuts, .3).index, 2);
assert.equal(cutAt(cuts, .55).utc, 3000);
close(cutAt(cuts, .55).time, .25);
close(cutAt(cuts, .65).utc, 2900);
close(cutAt(cuts, .9).utc, 2850);
assert.equal(cutAt([], 0), undefined);

// Validate every cut, even when a later jump brings the clip back in range.
const bounds = { start: 0, end: 8000 };
assert.equal(timingError(cuts, bounds, 60), undefined);
assert.match(timingError(cuts, { start: 0, end: 7000 }, 60), /Shot 2/);
assert.match(timingError(compileTimeline([time("mission", 1), still], 0, 1).cuts, bounds, 60), /Shot 1/);
const reverse = compileTimeline([shots[0], time("speed", -2), shots[1]], 250, 1).cuts;
assert.match(timingError(reverse, bounds, 60), /Shot 2/);
assert.equal(timingError(reverse, bounds, 10), undefined);
assert.match(timingError(reverse, bounds, 5), /frame/);
const paused = compileTimeline([time("pause"), still], 8000, 1).cuts;
assert.equal(timingError(paused, bounds, 60), undefined);

// Each shutter uses the current cut's clock and never samples the jump.
const blur = { cuts, bounds, fps: 60, shutterAngle: 360, temporalSamples: 8 };
for (const index of [6, 18, 36, 42]) {
  const selected = cutAt(cuts, index / blur.fps);
  const times = exposureTimes(index, blur);
  assert.equal(times.length, blur.temporalSamples);
  for (const t of times) assert.equal(cutAt(cuts, t / 1000).index, selected.index);
}
for (const rate of [-1, 1]) {
  const startTime = rate < 0 ? 51 : 7949;
  const cuts = compileTimeline([shots[0]], startTime, rate).cuts;
  for (const t of exposureTimes(3, { ...blur, cuts })) {
    const { utc } = cutAt(cuts, t / 1000);
    assert.ok(utc >= bounds.start && utc <= bounds.end);
  }
}
console.log("Cinematic clocks, cuts, easing, focus, mounts and pole crossings passed");
