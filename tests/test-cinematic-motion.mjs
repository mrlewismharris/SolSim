import assert from "node:assert/strict";
import { Quaternion, Vector3 } from "three";
import { cameraPose, newShot, validShot } from "../src/camera/cinematic.mjs";
import {
  keyProgress, motionTargets, mountPath, mountPoint, sampleKeys,
} from "../src/camera/cinematic-motion.mjs";
import { compileTimeline } from "../src/camera/cinematic-time.mjs";
import { exposureTimes } from "../src/rendering/video-sampling.mjs";

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + " vs " + b);
const forward = pose => new Vector3(0, 0, -1).applyQuaternion(pose.rotation);
const y = new Vector3(0, 1, 0);
const earth = { position: new Vector3(), radius: 6371000, rotation: new Quaternion() };
const eagle = {
  position: new Vector3(382000000, 0, 0), radius: 5, rotation: new Quaternion(),
  mountOrigin: new Vector3(382000000, 1.5, 0), vehicle: true,
};
const frame = {
  position: new Vector3(0, 0, 10), rotation: new Quaternion(), fov: 60,
  targets: new Map([["Earth", earth], ["subject", eagle]]),
};
const shot = newShot(frame, "Earth");
const mount = [
  { target: "Earth", time: 4, anchor: [6371000, 0, 0], offset: [400000, 0, 0],
    rotate: true, rotation: [0, 0, 0, 1], arc: 0 },
  { target: "subject", time: 8, label: "Descent stage", anchor: [0, -1.5, 0], offset: [0, 0, 15],
    rotate: true, rotation: [0, 0, 0, 1], arc: .12, ease: "ease-in-out" },
];
const aim = [{ target: "Earth", time: 6 }, { target: "subject", time: 8, ease: "ease-in-out" }];
const animated = { ...shot, duration: 12, tracks: { mount, aim } };
const saved = JSON.stringify(animated);
assert.ok(validShot(JSON.parse(saved)));
assert.ok(!validShot({ ...animated, mountLocked: true }));
assert.ok(!validShot({ ...shot, mountLocked: true }));
assert.ok(validShot({ ...shot, mountLocked: true, tracks: { mount: [{ ...mount[0], time: 0 }] } }));
assert.deepEqual([...motionTargets(animated)], ["Earth", "subject"]);
assert.equal(motionTargets(shot).size, 0);
assert.deepEqual(cameraPose({ ...shot, tracks: {} }, 3, frame), cameraPose(shot, 3, frame));

const left = cameraPose(animated, 0, frame);
assert.deepEqual(left.position.toArray(), [6771000, 0, 0]);
assert.deepEqual(cameraPose(animated, 4, frame), left);
const middle = cameraPose(animated, 6, frame);
const end = cameraPose(animated, 8, frame);
assert.deepEqual(end, cameraPose(animated, 12, frame));
assert.deepEqual(end.position.toArray(), [382000000, 0, 15]);
close(end.anchor.distanceTo(eagle.position), 0);
const chord = left.position.distanceTo(end.position);
close(middle.position.distanceTo(left.position.clone().lerp(end.position, .5)) / chord, .12);
const faces = (pose, object) => close(forward(pose).dot(object.position.clone().sub(pose.position).normalize()), 1);
faces(left, earth);
faces(middle, earth);
faces(end, eagle);
const keep = { ...animated, tracks: { mount, aim: [aim[0]] } };
const other = cameraPose(keep, 8, frame);
assert.deepEqual(other.position, end.position);
faces(other, earth);
const straight = mountPath(mount[0], { ...mount[1], arc: 0 }, .5, frame);
assert.deepEqual(straight.position, left.position.clone().lerp(end.position, .5));

// A close approach controls the last kilometres of an interplanetary move.
// The handle at half progress still lands on the unmodified arc midpoint.
const approach = { ...animated, tracks: { mount: [mount[0], { ...mount[1], approach: true }], aim } };
assert.ok(validShot(approach));
assert.deepEqual(cameraPose(approach, 6, frame), middle);
assert.deepEqual(cameraPose(approach, 8, frame), end);
assert.ok(cameraPose(animated, 8 - 1/60, frame).position.distanceTo(end.position) > 19000);
assert.ok(cameraPose(approach, 8 - 1/60, frame).position.distanceTo(end.position) < .01);

// When the camera passes the line between two targets during a turn,
// the shorter direction can change. The chosen turn side stays stable.
const handoff = { ...animated, tracks: { mount: [
  { ...mount[0], offset: [400000, 0, -15] },
  { ...mount[1], approach: true, arc: 0 },
], aim: [{ ...aim[0], time: 4 }, aim[1]] } };
const before = cameraPose(handoff, 5.999, frame);
const after = cameraPose(handoff, 6.001, frame);
assert.ok(before.rotation.angleTo(after.rotation) < .01);

// Both mounts are evaluated in the current frame, even while interpolating.
// The attachment point follows the body with or without inherited rotation.
eagle.rotation.setFromAxisAngle(y, Math.PI / 2);
eagle.mountOrigin.y += 40;
const rotated = mountPoint(mount[1], frame);
close(rotated.position.x, eagle.position.x + 15);
close(forward(rotated).x, -1);
const inertial = mountPoint({ ...mount[1], rotate: false }, frame);
assert.deepEqual(inertial.anchor, rotated.anchor);
close(inertial.position.z, 15);
close(forward(inertial).z, -1);
assert.ok(cameraPose(animated, 6, frame).position.distanceTo(middle.position) > 10);
eagle.rotation.identity();
eagle.mountOrigin.y -= 40;
assert.deepEqual(cameraPose(animated, 6, frame), middle);
assert.equal(saved, JSON.stringify(animated));

// A curved flight leaving the far side of Earth stays above the surface.
const far = { ...mount[0], anchor: [-6371000, 0, 0], offset: [-400000, 0, 0] };
for (let i = 0; i <= 1000; i++) {
  const pose = mountPath(far, mount[1], i / 1000, frame);
  assert.ok(pose.position.length() >= earth.radius);
}

// Quarter-turn from Earth to another point, with a cut to a fixed bearing.
// Following uses the live object position. The fixed bearing is absolute.
const satellite = { ...eagle, position: new Vector3(10, 0, 10) };
frame.targets.set("satellite", satellite);
const turns = { ...shot, tracks: { aim: [aim[0], { time: 8, target: "satellite" },
  { time: 9, target: "satellite", bearing: [0, 0, 0, 1], ease: "cut" }] } };
close(forward(cameraPose(turns, 7, frame)).x, Math.SQRT1_2);
satellite.position.y += 3;
faces(cameraPose(turns, 8.5, frame), satellite);
close(forward(cameraPose(turns, 9, frame)).z, -1);
frame.targets.delete("satellite");
assert.doesNotThrow(() => cameraPose(turns, 4, frame));
assert.throws(() => cameraPose(turns, 8, frame), /unavailable/);
assert.doesNotThrow(() => cameraPose(turns, 9, frame));

// A custom x coordinate changes the easing. x=u³ and y=u give y=.5 at x=.125.
const custom = { ease: "custom", curve: [0, 1/3, 0, 2/3] };
close(keyProgress(custom, .125), .5);
close(keyProgress(custom, -1), 0);
close(keyProgress(custom, 2), 1);
const zoom = [{ time: 1, target: "", amount: 1 }, { time: 9, target: "", amount: 3, ...custom }];
close(sampleKeys(zoom, 2).amount, 2);
close(sampleKeys(zoom, 10).amount, 3);
const track = [{ time: 0, x: 2, y: -1 }];
const pan = [{ time: 0, x: 90, y: 30 }];
const layered = { ...shot, tracks: { pan, track, zoom } };
assert.ok(validShot(layered));
// A superseded quick zoom can end above the new starting angle.
const overridden = { ...layered, aim: "zoom", endFov: shot.fov + 1 };
assert.ok(validShot(overridden));
assert.ok(!validShot({ ...overridden, tracks: undefined }));
const combo = cameraPose(layered, 2, frame);
assert.deepEqual(combo.position.toArray(), [2, -1, 10]);
close(forward(combo).y, .5);
close(forward(combo).x, Math.sqrt(.75));
close(Math.tan(combo.fov * Math.PI / 360), Math.tan(shot.fov * Math.PI / 360) / 2);
const framed = { ...shot, tracks: { zoom: [{ ...zoom[0], target: "subject" }], aim: [aim[0]] } };
faces(cameraPose(framed, 2, frame), eagle);

// Absolute orbit angles preserve multiple revolutions through both poles.
const orbit = [{ time: 0, x: 0, y: 0, z: 0, target: "Earth" },
  { time: 8, x: 720, y: 0, z: 0, target: "Earth", radius: 8 }];
const revolving = { ...shot, tracks: { orbit, aim: [aim[0]] } };
assert.ok(validShot(revolving));
let previous;
for (let i = 0; i <= 160; i++) {
  const pose = cameraPose(revolving, i / 20, frame);
  faces(pose, earth);
  close(pose.position.length(), 10 + i / 20);
  if (i === 20) close(pose.position.y, -11);
  if (previous) assert.ok(pose.rotation.angleTo(previous) < .1);
  previous = pose.rotation;
}

// Temporal samples never straddle an instantaneous keyframe change,
// even when the shot has a fractional start or the simulation is paused.
const cut = { ...shot, tracks: { zoom: [zoom[0], { ...zoom[1], time: 2, ease: "cut" }] } };
const cuts = compileTimeline([{ ...shot, duration: .2 }, { type: "time", operation: "pause" }, cut], 0, 1).cuts;
const samples = () => exposureTimes(132, { fps: 60, temporalSamples: 8, shutterAngle: 360, cuts });
for (const t of [1.998, 2, 2.002]) {
  cut.tracks.zoom[1].time = t;
  assert.ok(samples().every(ms => (ms >= (t + .2) * 1000) === (t <= 2)));
}

for (const tracks of [null, [], false, { unsupported: zoom }, { aim: [] }, { zoom: [null] },
  { aim: aim.slice().reverse() }, { mount: [mount[0], mount[0]] }, { aim: [{ ...aim[0], time: 11 }] },
  { aim: [{ ...aim[0], bearing: [0, 0, 0, 0] }] }, { zoom: [{ ...zoom[0], amount: .001 }] },
  { orbit: [{ ...orbit[0], z: NaN }] }, { track: [{ time: 0, x: 2 }] }, { pan: [{ ...pan[0], ease: "bad" }] },
  { zoom: [{ ...zoom[1], curve: [1, 2, 3, 4] }] }, { mount: [{ ...mount[0], anchor: [0, 1] }] }])
  assert.ok(!validShot({ ...shot, tracks }), JSON.stringify(tracks));
console.log("Animated mounts, aim, orbit, framing, custom interpolation and hard cuts passed");
