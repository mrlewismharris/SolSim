import assert from "node:assert/strict";
import { Group, MathUtils, PerspectiveCamera, Vector3 as V } from "three";
import { missionNear } from "../src/camera/mission-depth.js";
import { halfFovTangent } from "../src/camera/view-flight.js";
import { cuts, followVostok, vostokAvailable, vostokCamera, vostokCameras,
  vostokFrame, vostokPose, windows } from "../src/camera/vostok-broadcast.mjs";
import { events as e, vostok1 as mission } from "../src/spacecraft/vostok-events.mjs";
import { vostokChapters } from "../src/spacecraft/vostok-guide.mjs";
import { retroAxis, vostokOrbit } from "../src/spacecraft/vostok-orbit.js";
import { vostokPower } from "../src/spacecraft/vostok-power.mjs";
import { createVostokVehicle } from "../src/spacecraft/vostok-vehicle.js";
import { navigation } from "../src/spacecraft/navigation.mjs";
import { createMissionCamera } from "../src/ui/mission-camera.mjs";
import { events as sputnik, grade } from "../src/spacecraft/sputnik-events.mjs";
import { sputnikPower } from "../src/spacecraft/sputnik-power.mjs";
import { engineLevels, fuelBudget } from "../src/spacecraft/engine-levels.js";

const date = t => mission.start + Math.round(1000 * t);
const at = (t, mode) => {
  const state = followVostok(vostokOrbit(date(t)), mode);
  const f = state.pos.flight;
  f.pose = vostokPose(f);
  assert.equal(state.geo, f.geo);
  assert.equal(state.pos.velocity, f.velocity);
  return f;
};
assert.deepEqual(Object.keys(windows), Object.keys(vostokCameras));
assert.equal(vostokChapters.length, 29);
assert.equal(vostokChapters[0].start, e.pad);
assert.equal(vostokChapters.at(-1).end, e.end);
for (const [i, chapter] of vostokChapters.entries()) {
  assert(chapter.title && chapter.caption && mission.notes[chapter.key]);
  assert(chapter.start < chapter.end && chapter.end <= (vostokChapters[i + 1]?.start ?? e.end), chapter.key);
}
for (const [i, [t, id]] of cuts.entries()) {
  const next = cuts[i + 1]?.[0] ?? e.end;
  assert(t < next && vostokCamera("auto", { t }) === id, id);
  assert.equal(vostokCamera("auto", { t: next - .001 }), id, "cut expires early " + id);
}
const times = [...Object.values(e), ...cuts.map(([t]) => t), ...Object.values(windows).flat(),
  ...vostokChapters.flatMap(c => [c.start, c.end])].flatMap(t => [t - .001, t, t + .001]);
function sample(t) {
  const f = at(t, "auto"), id = vostokCamera("auto", f);
  assert.equal(Boolean(f.followCapsule), id === "capsule");
  const shot = id && vostokFrame(id, f, 1.6);
  return [id, f.stage, f.pose.centre, f.pose.rotation, f.pose.offset, shot, vostokPower(f.t)];
}
const captures = times.map(sample);
for (let i = times.length - 1; i >= 0; i--) assert.deepEqual(sample(times[i]), captures[i], "rewind " + times[i]);

// Check the support pivot at the documented 13 mm swing and the actual
// direction of the acceleration at every tenth of a second in the burn.
const point = (f, h) => f.pose.axis.clone().multiplyScalar(h - f.pose.focus).add(f.pose.offset);
const launchPoint = (f, h) => point(f, h).sub(f.pose.pad);
const peak = at(e.intermediate + .278), launch = at(0);
assert(launchPoint(peak, 18).distanceTo(launchPoint(launch, 18)) < .00001);
assert(Math.abs(launchPoint(peak, grade).distanceTo(launchPoint(launch, grade)) - .013) < .0001);
let previous, maxRate = 0, maxCant = 0;
for (let tick = -100; tick <= e.end * 10; tick++) {
  const f = at(tick / 10);
  assert(Math.abs(f.pose.axis.length() - 1) < 1e-7);
  if (previous) maxRate = Math.max(maxRate, MathUtils.radToDeg(previous.angleTo(f.pose.rotation)) * 10);
  if (f.t >= e.retro && f.t <= e.retroCut)
    maxCant = Math.max(maxCant, MathUtils.radToDeg(retroAxis(f).angleTo(f.pose.axis)));
  previous = f.pose.rotation;
}
assert(maxRate < 6.1 && maxCant < .00001, JSON.stringify({ maxRate, maxCant }));

const aspects = [390 / 844, 1280 / 720, 844 / 390];
const eye = new PerspectiveCamera();
const yaw = MathUtils.degToRad(68), pitch = MathUtils.degToRad(7);
function aim(id, f, aspect) {
  const shot = id && vostokFrame(id, f, aspect);
  if (shot) {
    assert(shot.eye.length() >= 6371.001 && shot.range > 0);
    eye.position.copy(shot.position);
    eye.up.copy(shot.up);
    eye.lookAt(shot.target);
  } else {
    eye.position.copy(f.forward).multiplyScalar(Math.cos(yaw)).addScaledVector(f.right, Math.sin(yaw))
      .multiplyScalar(Math.cos(pitch)).addScaledVector(f.up, Math.sin(pitch))
      .multiplyScalar(f.pose.range * Math.max(1, 1.15 / aspect));
    eye.up.copy(f.up);
    eye.lookAt(0, 0, 0);
  }
  eye.aspect = aspect;
  eye.near = missionNear(eye.position.length(), shot, id);
  eye.far = eye.position.length() + 16000;
  eye.fov = MathUtils.radToDeg(2 * Math.atan(shot ? shot.tangent : halfFovTangent));
  eye.updateMatrixWorld();
  eye.updateProjectionMatrix();
  assert(eye.matrixWorldInverse.elements.every(Number.isFinite));
  assert(eye.projectionMatrix.elements.every(Number.isFinite));
  assert(eye.near > 0 && eye.near < (shot ? shot.range : f.pose.range));
}
function visible(p, label) {
  const { x, y, z } = p.clone().project(eye);
  assert(Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) <= 1, label + " " + [x, y, z]);
}
let checks = 0;
for (const [id, [start, end]] of Object.entries(windows)) {
  assert(!vostokAvailable({ t: start - .001 }, id) && !vostokAvailable({ t: end + .001 }, id));
  const steps = Math.ceil((end - start) / (end - start > 120 ? 1 : .05));
  for (let i = 0; i <= steps; i++) {
    const f = at(MathUtils.lerp(start, end, i / steps), id);
    assert.equal(vostokCamera(id, f), id);
    for (const aspect of aspects) {
      aim(id, f, aspect);
      const label = id + " " + f.t + "s " + aspect;
      if (["site", "pad", "tracker", "climb"].includes(id))
        for (const y of [0, 38.36]) visible(point(f, y), label);
      if (["shroud", "release", "horizon", "detail", "brake", "tumble", "wake", "seat"].includes(id))
        visible(point(f, 33.86), label);
      if (id === "lattice") visible(point(f, 28.75), label);
      if (id === "cross") visible(point(f, 18), label);
      if (id === "engines") for (const z of [-5, 5])
        visible(point(f, 0).add(new V(0, 0, z).applyQuaternion(f.pose.rotation)), label);
      checks++;
    }
  }
}

// Project the actual baked canopy gore vertices through inflation and
// collapse. Also cover the independent subject offsets after a camera cut.
globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) };
const root = new Group(), model = createVostokVehicle(root);
delete globalThis.document;
for (const [id, group, cues] of [
  ["capsule", model.sphere, [e.eject, e.capsuleDrogue, e.capsuleMain, e.capsuleLand]],
  ["canopy", model.recovery, [e.eject, e.drogue, e.main, e.reserve, e.reserveOpen, e.land]],
]) {
  for (const t0 of cues) for (let i = 0; i <= 40; i++) {
    const f = at(t0 + i / 4, id);
    root.quaternion.copy(f.pose.rotation);
    root.position.copy(f.pose.offset).addScaledVector(f.pose.axis, -f.pose.focus);
    model.update(f.t, f);
    root.updateMatrixWorld();
    for (const camera of [id, ...(id === "canopy" ? [""] : [])]) for (const aspect of aspects) {
      aim(camera, f, aspect);
      const label = (camera || "third") + " at " + f.t + "s, aspect " + aspect;
      visible(group.getWorldPosition(new V()), label);
      group.traverseVisible(node => {
        if (!node.isMesh) return;
        const vertices = node.geometry.attributes.position;
        for (let j = 0; j < vertices.count; j += 17)
          visible(new V().fromBufferAttribute(vertices, j).applyMatrix4(node.matrixWorld), label);
      });
    }
  }
}

const budget = fuelBudget({ engines: vostokPower(0), e });
const other = fuelBudget({ engines: sputnikPower(0), e: sputnik });
assert.notEqual(budget, other);
for (const [key, count, on, off] of [["rd107", 16, 0, e.joints], ["rd108", 4, e.third + .5, e.cutoff],
  ["rd0109", 1, e.third + .5, e.thirdCut], ["tdu", 1, e.nominal, e.retroCut]]) {
  assert.equal(engineLevels(vostokPower(on)[key]).lit, count);
  assert.equal(engineLevels(vostokPower(off)[key]).lit, 0);
  assert.equal(budget(key, e.pad), 1);
  assert(budget(key, on) > 0 && budget(key, on) < 1);
  assert.equal(budget(key, e.end), 0);
}
const ui = { cameraSubject: {}, showEventSubject: {}, resumeCamera: {} };
const view = { broadcast: "" };
const controls = createMissionCamera(view, mode => view.broadcast = mode, {}, id => ui[id]);
controls.reset(mission, e);
function visit(key) {
  const t = e[key];
  controls.jump(mission, key);
  controls.follow(mission, date(t));
  const f = at(t, controls.vostokSubject());
  controls.update(mission, f, vostokCamera(view.broadcast, f), date(t));
  return f.stage;
}
assert.equal(visit("capsuleLand"), "Capsule landed");
assert.equal(visit("land"), "Landed");
view.broadcast = "canopy";
controls.override("manual");
assert.equal(visit("capsuleMain"), "Gagarin");
assert.equal(ui.showEventSubject.textContent, "Show empty capsule");
ui.showEventSubject.onclick();
assert.equal(visit("capsuleMain"), "Empty capsule");
controls.enableAuto();
assert.equal(visit("capsuleLand"), "Capsule landed");
controls.override("drag");
view.broadcast = "";
assert.equal(visit("capsuleLand"), "Capsule landed");
assert.equal(ui.resumeCamera.hidden, false);
ui.resumeCamera.onclick();
assert.equal(visit("land"), "Landed");
for (const [t, mode, stopped] of [[e.lift, "", true], [e.retro, "auto", false],
  [e.capsuleLand, "capsule", true], [e.capsuleLand, "canopy", false], [e.land, "auto", true]]) {
  const state = followVostok(vostokOrbit(date(t)), mode);
  const f = state.pos.flight;
  f.top = vostokPose(f).top;
  const result = navigation(date(t), state);
  assert.equal(result.body, "Earth");
  assert.equal(result.travel === null, stopped);
  if (t === e.retro) assert(Math.abs(result.top.pitch - result.travel.pitch) > .1);
}
console.log({ checks, maxRate, maxCant, chapters: vostokChapters.length, cuts: cuts.length });
