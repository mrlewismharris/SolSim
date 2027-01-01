import assert from "node:assert/strict";
import { Group, PerspectiveCamera, Raycaster, Vector3 as V } from "three";
import { baikonurVideo, nextBaikonurVideo, transferTV } from "../src/spacecraft/baikonur-archive.mjs";
import { sputnik1, events as s } from "../src/spacecraft/sputnik-events.mjs";
import { beaconCue } from "../src/spacecraft/sputnik-guide.mjs";
import { vostok1 } from "../src/spacecraft/vostok-events.mjs";
import { vostokChapters } from "../src/spacecraft/vostok-guide.mjs";
import { vostokOrbit } from "../src/spacecraft/vostok-orbit.js";
import { vostokPose, vostokFrame, vostokCamera } from "../src/camera/vostok-broadcast.mjs";
import { soyuz5, soyuz5Planned } from "../src/spacecraft/soyuz-events.mjs";
import { soyuzChapters } from "../src/spacecraft/soyuz-guide.mjs";
import { soyuzOrbit } from "../src/spacecraft/soyuz-orbit.js";
import { soyuzPose, soyuzFrame, soyuzCamera } from "../src/camera/soyuz-broadcast.mjs";
import { createSoyuzVehicle } from "../src/spacecraft/soyuz-vehicle.js";
import { missionNear } from "../src/camera/mission-depth.js";

for (const mission of [sputnik1, soyuz5Planned]) {
  assert.equal(nextBaikonurVideo(mission, -Infinity), undefined);
  assert.equal(baikonurVideo(mission, 102130), undefined);
  assert.equal(transferTV(mission, 102130), undefined);
}
for (const t of [s.deploy, s.return, s.tracking]) {
  assert.equal(beaconCue(t), 0);
  assert.equal(baikonurVideo(sputnik1, t), undefined);
}

for (const [mission, chapters, id, times] of [
  [vostok1, vostokChapters, "C_q307ltuY4", [[1076.3, 7, 33]]],
  [soyuz5, soyuzChapters, "I5_niJ2Irj8", [[102129.7, 6.5, 30], [102224.2, 30.5, 57.5]]],
]) {
  assert.equal(nextBaikonurVideo(mission, 0), times[0][0]);
  for (const [i, [start, from, end]] of times.entries()) {
    const stop = start + (end - from);
    assert(chapters.some(ch => ch.start <= start && ch.end >= stop));
    assert.equal(nextBaikonurVideo(mission, start - .001), start);
    assert.equal(nextBaikonurVideo(mission, start), times[i + 1]?.[0]);
    assert.equal(baikonurVideo(mission, start - .001), undefined);
    assert.equal(baikonurVideo(mission, stop), undefined);
    for (const t of [start, stop - .001, start + .125, start]) {
      const clip = baikonurVideo(mission, t);
      assert(clip.available && clip.excerpt);
      assert.equal(clip.source, "Retro Space HD");
      assert.equal(clip.id, id);
      assert.equal(clip.end, end);
      assert(Math.abs(clip.seconds - from - (t - start)) < 1e-8);
    }
  }
}

assert.equal(vostokCamera("auto", { t: 1076.299 }), "horizon");
assert.equal(vostokCamera("auto", { t: 1102.3 }), "horizon");
for (const t of [1076.3, 1080.3, 1102.299]) {
  const f = vostokOrbit(vostok1.start + Math.round(t * 1000)).pos.flight;
  const pose = f.pose = vostokPose(f);
  const id = vostokCamera("auto", f);
  assert.equal(id, "detail");
  const shot = vostokFrame(id, f, 1.6);
  const cabin = pose.offset.clone().addScaledVector(pose.axis, 33.86 - pose.focus);
  const hatch = new V(-.95 / Math.SQRT2, Math.sqrt(1 - .95 ** 2), .95 / Math.SQRT2);
  assert(shot.target.distanceTo(cabin) < 1e-7);
  assert(shot.position.clone().sub(cabin).normalize().dot(hatch.applyQuaternion(pose.rotation)) > .999);
}

// Check the lenses against both docked ships and the animated crew.
const root = new Group();
globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) };
const model = createSoyuzVehicle(root);
delete globalThis.document;
const { helmet, suit } = model.transfer.crew[1];
for (const [start, stop, view, span] of [
  [102129.7, 102136.7, "exit", 1.95],
  [102136.7, 102153.2, "wide", 3.42],
  [102224.2, 102251.2, "suit", 1.72],
]) {
  for (let i = 0; i <= 8; i++) {
    const t = start + (stop - .001 - start) * i / 8;
    const f = soyuzOrbit(soyuz5.start + Math.round(t * 1000), soyuz5).pos.flight;
    const pose = f.pose = soyuzPose(f);
    assert.equal(transferTV(f.mission, f.t), view);
    const id = soyuzCamera("auto", f);
    assert.equal(id, "transfer");
    root.quaternion.copy(pose.rotation);
    root.position.copy(pose.offset).addScaledVector(pose.axis, -pose.focus);
    model.update(f.t, f);
    root.updateMatrixWorld(true);
    const head = helmet.getWorldPosition(new V());
    const solid = [];
    root.traverseVisible(n => { if (n.isMesh && n.material.isMeshStandardMaterial) solid.push(n); });
    for (const aspect of [1.6, 390 / 844]) {
      const shot = soyuzFrame(id, f, aspect);
      if (aspect > 1) assert(Math.abs(shot.tangent * shot.range * 2 - span) < 1e-7);
      assert(shot.position.clone().sub(shot.target).normalize().dot(pose.axis) > .92);
      const near = missionNear(shot.position.length(), shot, id);
      const camera = new PerspectiveCamera(Math.atan(shot.tangent) * 360 / Math.PI, aspect, near, 16000);
      camera.position.copy(shot.position);
      camera.up.copy(shot.up);
      camera.lookAt(shot.target);
      camera.updateMatrixWorld();
      const { x, y } = head.clone().project(camera);
      assert(Math.max(Math.abs(x), Math.abs(y)) < .65);
      const ray = new Raycaster(shot.position, head.clone().sub(shot.position).normalize());
      const [hit] = ray.intersectObjects(solid, false);
      assert(hit.distance > near && suit.getObjectById(hit.object.id), "helmet obstructed at " + t);
    }
  }
}
console.log("Baikonur TV excerpts, guide windows, camera cuts and crew sightlines passed");
