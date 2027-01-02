import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { BufferSource, Input, WEBM } from "mediabunny";
import { PerspectiveCamera, Vector3 } from "three";
import { events as e, sts31 } from "../src/spacecraft/sts31-events.mjs";
import { sts31Coverage, sts31Video, nextSts31Video, sts31TV } from "../src/spacecraft/sts31-archive.mjs";
import { sts31Chapters } from "../src/spacecraft/sts31-guide.mjs";
import { sts31Orbit } from "../src/spacecraft/sts31-orbit.js";
import { padRotation, sts31Pose, tankHeight } from "../src/spacecraft/sts31-pose.mjs";
import { sts31Available, sts31Camera, sts31Frame } from "../src/camera/sts31-broadcast.mjs";

// Optical checks from JSC-24404 p. 1 and Appendices B and C. Keep
// the measured discrepancy from the flight report's engineering times.
for (const [key, utc, delta] of [
  ["split", "24T12:35:56.776", -36], ["split", "24T12:35:56.807", -67],
  ["split", "24T12:35:56.823", -83], ["touch", "29T13:49:56.981", -731],
  ["touch", "29T13:49:57.049", -799], ["touch", "29T13:49:57.115", -865],
  ["nose", "29T13:50:09.194", -944], ["nose", "29T13:50:09.229", -979],
  ["stop", "29T13:50:56.574", 1676], ["stop", "29T13:50:59.712", -1462],
]) {
  const replay = sts31.start + Math.round(e[key] * 1000);
  assert.equal(replay - Date.parse("1990-04-" + utc + "Z"), delta, key);
}

// File offsets measured against the source pictures, independent of the
// commentary. Include the hold, the controller's command and the response.
const anchors = [
  [e.vent, "hood", 5], [e.hold, "hold", 8], [e.lift, "launch", 34],
  [e.split, "split", 12], [e.unberth, "unberth", 0], [e.masts, "masts", 0],
  [e.antenna, "antenna", 0], [e.arrays, "port", 0], [e.snag, "starboard", 39],
  [e.resume, "restart", 11], [e.deploy + 35, "free", 0], [e.touch, "edwards", 103],
  [e.nose, "edwards", 115], [e.stop, "edwards", 165],
];
for (const [t, id, offset] of [...anchors, ...anchors.toReversed()]) {
  const clip = sts31Video(t);
  assert.equal(clip.id, id);
  assert.equal(clip.seconds, offset);
  assert.equal(clip.href, "https://svs.gsfc.nasa.gov/13081/");
}
for (const t of [e.pad, e.hold + 30, 95, e.tank, e.deploy, e.end]) {
  assert.equal(sts31Video(t), undefined);
  assert.equal(sts31TV(t), undefined);
}
for (const [i, { start, stop, shots }] of sts31Coverage.entries()) {
  const clip = sts31Video(start);
  assert.equal(nextSts31Video(start - .001), start);
  assert.equal(nextSts31Video(start), sts31Coverage[i + 1]?.start);
  assert.equal(sts31Video(start - .001), undefined);
  assert.equal(sts31Video(stop), undefined);
  assert.equal(sts31Video(stop - .001).id, clip.id);
  assert.equal(clip.seconds, 0);
  let through = start;
  for (const chapter of sts31Chapters)
    if (chapter.start <= through && chapter.end > through) through = chapter.end;
  assert(through >= stop, "Highlights skips part of " + clip.id);
  // Test the actual offline assets, including the last playable frame.
  const input = new Input({ formats: [WEBM], source: new BufferSource(await readFile("public" + clip.src)) });
  const video = await input.getPrimaryVideoTrack();
  assert.equal(await video.getCodec(), "vp9");
  assert.equal(await (await input.getPrimaryAudioTrack()).getCodec(), "opus");
  assert(Math.abs(await video.computeDuration() - clip.end) < 1 / 24, clip.id);
  input.dispose();
  for (const [j, [cut, id]] of shots.entries()) {
    const last = (shots[j + 1]?.[0] ?? stop) - .001;
    for (const t of [last, cut, (last + cut) / 2, cut]) {
      assert.equal(sts31TV(t), id);
      assert(sts31Available({ t, e }, id), id + " unavailable at " + t);
      assert.equal(sts31Camera("auto", { t, e }), id);
      assert.equal(sts31Camera("", { t, e }), "");
    }
  }
}
for (const [t, id] of [[-31.23, "press"], [-9.43, "deck"], [-.37, "pad"],
  [3.02, "press"], [8.66, "track"], [e.split, "split"], [e.snag, "array"],
  [e.touch, "runway"], [e.nose, "final"]]) assert.equal(sts31TV(t), id);

// Project into the original 4:3 TV frame. The initial pad and press views
// clipped the mast and the rising tank. Later the tracker looked almost
// directly into the exhaust, hiding the side of Discovery.
for (const t of [-18, 0, 3.02, 8.6, 8.659, 8.66, 24.119, 24.12, 59.459, 59.46, 82]) {
  const f = sts31Orbit(new Date(sts31.start + Math.round(t * 1000))).pos.flight;
  f.pose = sts31Pose(f);
  const shot = sts31Frame(sts31Camera("auto", f), f, 4 / 3);
  const camera = new PerspectiveCamera(360 * Math.atan(shot.tangent) / Math.PI, 4 / 3, .04, 700000);
  camera.position.copy(shot.position);
  camera.up.copy(shot.up);
  camera.lookAt(shot.target);
  camera.updateMatrixWorld();
  const { base, stack, pad } = f.pose;
  const foot = base.clone().project(camera);
  const tip = new Vector3(0, tankHeight, 0).applyQuaternion(stack).add(base).project(camera);
  const checks = [foot, tip];
  if (t <= 0) checks.push(new Vector3(2, 91.76, 27.1).applyQuaternion(padRotation).add(pad).project(camera));
  for (const p of checks) assert(Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) <= 1, "clipped at " + t);
  // Single-frame estimates in docs/sts31-tv.md. Allow six percentage
  // points for the blurred outlines and perspective at an unknown site.
  if (t === -18) {
    assert(Math.abs((foot.y + 1) / 2 - .26) < .06, "pad base");
    assert(Math.abs((checks[2].y + 1) / 2 - .86) < .06, "mast tip");
  }
  if (t === 8.6) assert(Math.abs((tip.y + 1) / 2 - .8) < .06, "press site aim");
  if (t === 82) assert(Math.abs((tip.x - foot.x) / 2 - .34) < .06, "tracker span");
}
console.log("STS-31 NASA TV assets, timing, gaps, cuts and reverse seeks passed");
