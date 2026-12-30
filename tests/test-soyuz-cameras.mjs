import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Group, PerspectiveCamera, Raycaster, Triangle, Vector3 } from "three";
import { createSoyuzVehicle } from "../src/spacecraft/soyuz-vehicle.js";
import { events, plannedEvents, soyuz5, soyuz5Planned } from "../src/spacecraft/soyuz-events.mjs";
import { approachPart } from "../src/camera/guide-focus.mjs";
import { soyuzChapters, plannedChapters, soyuzIssues } from "../src/spacecraft/soyuz-guide.mjs";
import { compareTime, compareReplayTime } from "../src/spacecraft/soyuz-scenarios.mjs";
import { soyuzOrbit } from "../src/spacecraft/soyuz-orbit.js";
import { cabin, soyuzPower } from "../src/spacecraft/soyuz-power.mjs";
import { fieldFrame, snowSurface } from "../src/spacecraft/soyuz-field.js";
import { fuelBudget } from "../src/spacecraft/engine-levels.js";
import { missionNear } from "../src/camera/mission-depth.js";
import {
  historicalViews, plannedViews, soyuzAvailable, soyuzCamera, soyuzFrame, soyuzPose,
  separationAttitudes, soyuzCameras, soyuzIssueFrame,
} from "../src/camera/soyuz-broadcast.mjs";

// Cast the camera centre line through the actual transformed hardware.
// Node needs only the label drawing calls from the material generator.
const vehicle = new Group();
let model;
try {
  globalThis.document = { createElement: () => ({
    getContext: () => ({ fillRect() {}, fillText() {} }),
  }) };
  model = createSoyuzVehicle(vehicle);
} finally {
  delete globalThis.document;
}
function visibleHardware(f) {
  const { pose } = f;
  vehicle.quaternion.copy(pose.rotation);
  vehicle.position.copy(pose.offset).addScaledVector(pose.axis, -pose.focus);
  model.update(f.t, { ...f, ...separationAttitudes(f) });
  vehicle.updateMatrixWorld(true);
  const solid = [];
  vehicle.traverseVisible(node => {
    if (node.isMesh && node.material.isMeshStandardMaterial) solid.push(node);
  });
  return solid;
}
function sightline(f, id, zoom) {
  const solid = visibleHardware(f);
  const shot = soyuzFrame(id, f, 1.6, zoom);
  const ray = new Raycaster(shot.position, shot.target.clone().sub(shot.position).normalize());
  const near = missionNear(shot.position.length(), shot, id);
  const hit = ray.intersectObjects(solid, false)[0];
  if (hit) assert(hit.distance > near, id + " clips vehicle at " + f.t);
  return hit?.distance;
}

function checkIssue(key, f) {
  const before = f.pose.offset.clone(), solid = visibleHardware(f);
  const wide = soyuzIssueFrame(key, f, 1.6);
  // Follow the complete move with the mission held at the event.
  const camera = new PerspectiveCamera(), id = soyuzCamera("auto", f);
  const from = soyuzFrame(id, f, 1.6);
  let span = Infinity;
  for (let step = 0; step <= 64; step++) {
    camera.position.copy(from.position);
    camera.up.copy(from.up);
    camera.lookAt(from.target);
    const shot = approachPart(camera, from, wide, step / 64, f.pose.centre, .42, 1);
    const size = shot.range * shot.tangent;
    assert(size < span && size > 0, key + " zoom at " + step);
    assert(missionNear(camera.position.length(), shot, id) < shot.range);
    if (!step) assert(camera.position.distanceTo(from.position) < 1e-6);
    if (key === "rockets")
      assert(camera.position.dot(f.up) + 1 + f.altitude * 1000 > .5, "zoom above snow");
    span = size;
  }
  if (key === "rockets") {
    // A much wider manual view must avoid diving below the field when
    // it swings underneath the capsule from high above the parachute.
    const canopy = soyuzFrame("canopy", f, 1.6);
    for (let step = 0; step <= 64; step++) {
      camera.position.copy(canopy.position);
      camera.up.copy(canopy.up);
      camera.lookAt(canopy.target);
      approachPart(camera, canopy, wide, step / 64, f.pose.centre, .42, 1);
      assert(camera.position.dot(f.up) >= wide.floor - 1e-6, "canopy zoom above snow");
    }
  }
  assert(camera.position.distanceTo(wide.position) < 1e-6);
  assert(wide.target.clone().sub(camera.position).normalize().distanceTo(
    camera.getWorldDirection(new Vector3())) < 1e-6);
  const ray = new Raycaster(wide.position, wide.target.clone().sub(wide.position).normalize());
  const hit = ray.intersectObjects(solid, false)[0];
  assert(hit && hit.distance > missionNear(wide.position.length(), wide, soyuzCamera("auto", f)));
  assert(hit.point.distanceTo(wide.target) < .04, key + " off marker");
  if (key === "fault") assert.equal(hit.object.parent.name, "Electrical instrument");
  if (key === "snag") assert.equal(hit.object, model.transfer.crew[0].tether);
  if (key === "fan") assert.equal(hit.object.parent, model.transfer.crew[0].toggle);
  if (key === "separate") assert(model.service.getObjectById(hit.object.id));
  if (key === "seal") assert(hit.object.material.emissive.r > 1);
  if (key === "twist") assert(hit.object.parent === model.recovery.gear);
  for (const aspect of [1360 / 850, 390 / 844, 844 / 390]) {
    const shot = soyuzIssueFrame(key, f, aspect);
    assert(shot.eye.length() > 6371 && shot.tangent > 0 && Number.isFinite(shot.tangent));
    assert(Math.abs(shot.range - shot.position.distanceTo(shot.target)) < 1e-7);
    assert(shot.target.equals(wide.target) && shot.position.equals(wide.position));
    const view = shot.target.clone().sub(shot.position).normalize();
    const across = view.clone().cross(shot.up);
    assert(across.length() > .01, key + " singular close-up");
    if (key !== "rockets") continue;
    assert(shot.position.dot(f.up) + 1 + f.altitude * 1000 > .5, "lens above snow");
    const vertical = across.normalize().clone().cross(view);
    for (const [x, z] of [[.709, 0], [0, .709], [-.709, 0], [0, -.709]]) {
      const motor = vehicle.localToWorld(new Vector3(x, cabin - 1, z)).sub(shot.position);
      const halfHeight = shot.tangent * motor.dot(view);
      assert(Math.abs(motor.dot(across)) + .17 < aspect * halfHeight);
      assert(Math.abs(motor.dot(vertical)) + .17 < halfHeight);
    }
  }
  assert(before.equals(f.pose.offset));
}

const cases = [
  [soyuz5, events, soyuzChapters, historicalViews],
  [soyuz5Planned, plannedEvents, plannedChapters, plannedViews],
];

for (const [mission, e, chapters, { cuts, windows }] of cases) {
  const { planned } = mission, other = planned ? soyuz5 : soyuz5Planned;
  const state = t => {
    const f = soyuzOrbit(mission.start + Math.round(1000 * t), mission).pos.flight;
    f.pose = soyuzPose(f);
    return f;
  };
  const sorted = times => times.every((time, i) => Number.isFinite(time) && (!i || time > times[i - 1]));
  assert.equal(soyuzIssueFrame("pad", state(e.pad), 1.6), undefined);
  for (const key of Object.keys(soyuzIssues)) {
    if (planned) assert.equal(soyuzIssueFrame(key, state(e[key] ?? e.pad), 1.6), undefined);
    else {
      assert(soyuzIssues[key].title && soyuzIssues[key].text);
      assert(chapters.some(step => step.start < e[key] && e[key] < step.end), key + " in highlights");
      checkIssue(key, state(e[key]));
    }
  }
  assert(sorted(mission.events.map(([, t]) => t)));
  assert(sorted(mission.phases.map(key => e[key])));
  assert.equal(new Set(mission.events.map(([key]) => key)).size, mission.events.length);
  for (const [key, t,, grade] of mission.events) {
    assert(mission.notes[key] && (planned ? grade === "Predicted" : ["Recorded", "Reconstructed"].includes(grade)));
    assert(Math.abs(compareTime(compareTime(t, mission), other) - t) < 1e-6, key);
    const time = mission.start + Math.round(1000 * t);
    const switched = compareReplayTime(time, mission, other);
    assert.equal(switched, other.start + Math.round(compareTime(t, mission, other) * 1000), key);
    assert.equal(compareReplayTime(switched, other, mission), time, key + " at replay clock precision");
  }
  // Highlights once skipped the entire first arrival. Keep both
  // rotations and the view across the open hatches on screen.
  for (const [key, length] of [["swingIn", 22], ["lookBack", 5], ["floatIn", 45]]) {
    assert(mission.phases.includes(key));
    assert(chapters.some(ch => ch.start <= e[key] && ch.end >= e[key] + length), key + " in Highlights");
    const f = state(e[key]);
    assert.equal(soyuzCamera("auto", f), "transfer");
  }
  for (const [key, length] of [["swingIn", 21], ["floatIn", 17]]) {
    for (let dt = 0; dt <= length; dt++) {
      const f = state(e[key] + dt);
      const shot = soyuzFrame("transfer", f, 1.6);
      const vertical = new Vector3(0, 0, 1).applyQuaternion(f.pose.rotation);
      assert(shot.up.dot(vertical) > .999, "camera rolls with the legs");
    }
  }
  assert.equal(chapters[0].start, e.pad);
  assert.equal(chapters.at(-1).end, e.end);
  for (const [i, chapter] of chapters.entries()) {
    assert(Object.hasOwn(e, chapter.key) && chapter.start < chapter.end, chapter.title);
    if (i) assert(chapters[i - 1].end <= chapter.start, chapter.title);
  }
  assert.equal(Object.keys(windows).length, Object.keys(soyuzCameras).length - (planned ? 2 : 0));
  assert(sorted(cuts.map(([t]) => t)));
  for (const [i, [t, id]] of cuts.entries()) {
    const until = cuts[i + 1]?.[0] ?? e.end;
    for (const at of [t, (t + until) / 2, until - .001])
      assert.equal(soyuzCamera("auto", state(at)), id, "cut at " + at);
  }

  // Test the first and last millisecond, all events in the shot and
  // intervening samples, including long orbital coasts.
  for (const [id, [start, end]] of Object.entries(windows)) {
    assert(soyuzCameras[id] && start < end);
    for (const t of [start - .001, end + .001]) assert(!soyuzAvailable(state(t), id));
    const samples = Object.values(e).filter(t => t >= start && t <= end);
    for (let i = 0; i <= 32; i++) samples.push(start + i / 32 * (end - start));
    for (const t of samples) {
      const f = state(t);
      assert.equal(soyuzCamera(id, f), id);
      for (const aspect of [1360 / 850, 390 / 844, 844 / 390]) {
        const shot = soyuzFrame(id, f, aspect);
        assert(shot.eye.length() > 6371 && shot.tangent > 0 && Number.isFinite(shot.tangent));
        const dir = shot.target.clone().sub(shot.position).normalize();
        assert(dir.cross(shot.up).length() > .001, id + " singular up at " + t);
        const distance = shot.position.length();
        const near = missionNear(distance, shot, id);
        assert(near > 0 && near < shot.range && shot.range < distance + 16000, id + " depth at " + t);
      }
    }
  }

  // Direct entry seeks, including rewind from the snow, must reproduce
  // the detached modules' original attitudes and the cabin's current pose.
  for (const t of [e.shield, e.release, e.separate]) {
    const after = state(t + .001);
    const q = separationAttitudes(after)[t === e.shield ? "shieldRotation"
      : t === e.separate ? "separateRotation" : "releaseRotation"];
    state(e.end);
    assert(q.angleTo(state(t).pose.rotation) < 1e-6);
    assert(q.angleTo(state(t - .001).pose.rotation) < .004);
    assert(after.pose.rotation.angleTo(state(t + .001).pose.rotation) < 1e-6);
  }
  const first = state(plannedEvents.retro);
  const aligned = first.pose.axis.dot(first.forward);
  assert(planned ? aligned < -.999 : aligned < -.8 && aligned > -.9);
  assert(state(e.retro).pose.axis.dot(state(e.retro).forward) < -.999);
  const lead = t => {
    const f = state(t);
    return f.pose.axis.dot(f.motion.normalize());
  };
  assert(planned ? lead(e.entry + 30) < -.999 : lead(e.recorder) > .999);
  assert(lead(e.peak) < -.999);
  let previous = state(e.separate).pose.rotation;
  for (let ms = 100; ms < (e.land - e.separate) * 1000; ms += 100) {
    const now = state(e.separate + ms / 1000).pose.rotation;
    assert(previous.angleTo(now) < (planned ? .01 : .33), "attitude discontinuity at " + ms);
    previous = now;
  }
  assert(state(e.main + 20).pose.range > 70);
  assert(state(e.rockets).pose.range < 10);
  assert(state(e.land).pose.offset.length() < .001);
  const rate = t => {
    const radial = time => new Vector3(1, 0, 0).applyQuaternion(state(time).pose.rotation);
    return radial(t).cross(radial(t + .01)).dot(state(t).up) * 100 * 180 / Math.PI;
  };
  assert(Math.abs(rate(e.drogue) - (planned ? 0 : 180)) < .1);
  if (!planned) assert(rate(e.twist + 8) < -11);
  const budget = fuelBudget({ engines: soyuzPower(0, e), e, planned });
  assert.equal(budget("soft", e.rockets - 1), 1);
  assert.equal(budget("soft", e.land), planned ? 0 : 1);
  assert.equal(budget("skd", e.retroCut), 0);
  const name = planned ? "planned" : "historical";
  const { centre, rotation } = fieldFrame(name);
  const atRest = state(e.land);
  assert(centre.distanceTo(atRest.point) < 1e-9);
  assert(new Vector3(0, 1, 0).applyQuaternion(rotation).angleTo(atRest.up) < 1e-7);
  for (const time of [e.drogue, e.main, e.shield, e.land - 50, e.land]) {
    const f = state(time);
    const ground = centre.clone().sub(f.pose.centre).multiplyScalar(1000);
    const radial = ground.clone().applyQuaternion(rotation.clone().invert());
    assert(Math.hypot(radial.x, radial.z) < 4600, "capsule above full resolution terrain");
    assert(Math.abs(radial.y + 1000 * f.altitude) < 22, "Earth fixed terrain height");
  }

  const detail = [
    ["site", e.towers], ["engines", e.ignite], ["pad", 2], ["climb", 14],
    ["tracker", 73], ["cross", 118], ["fairing", 160], ["lattice", 286],
    ["deploy", e.deploy], ["limb", 800], ["approach", e.handoff],
    ["port", e.dock], ["transfer", e.khrunov + 115], ["brake", e.retro + 20],
    ["separate", e.separate + 6], ["entry", e.peak], ["canopy", e.main + 60],
    ["landing", e.land - .5],
  ];
  if (!planned) detail.push(["hatch", e.recorder + 8]);
  for (const [id, t] of detail) {
    const f = state(t);
    for (const z of [.38, 48]) {
      const distance = sightline(f, id, z);
      // A formation shot deliberately centres the empty gap at wide
      // angles. The detail view must place the lens on real hardware.
      if (z > 1) assert(distance > 0, id + " misses at full zoom, T+" + t);
    }
  }
  for (const t of [e.drogue, e.main + 60, e.shield, e.land - 1, e.end]) {
    const f = state(t);
    const detail = soyuzFrame("canopy", f, 1.6, 48);
    assert(detail.target.distanceTo(f.pose.offset) < 1e-6, "detail follows the capsule");
    assert(sightline(f, "canopy", 48));
  }
  const bytes = readFileSync("public/soyuz/" + name + ".bin");
  const grid = new Int16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 2);
  assert.equal(grid.length, 257 ** 2);
  const surface = snowSurface(grid);
  assert(surface.boundingSphere.radius < 11315);
  const p = surface.attributes.position;
  assert.equal(p.getY((p.count - 1) / 2), 0);
  surface.dispose();
  console.log(name, Object.keys(windows).length, "cameras,", cuts.length, "cuts,", chapters.length, "chapters");
}

// The inside shot passes under a moving hatch and back down the outer
// wall. Measure clearance to the visible triangles, including the handle,
// instead of treating the opening as an unobstructed cylinder.
{
  const tri = new Triangle(), nearest = new Vector3();
  let clearance = Infinity;
  for (let ms = 0; ms < 20000; ms += 100) {
    const f = soyuzOrbit(soyuz5.start + Math.round(events.open * 1000) + ms).pos.flight;
    f.pose = soyuzPose(f);
    const eye = soyuzFrame("egress", f, 1.6).position;
    for (const mesh of visibleHardware(f)) {
      if (!model.capsule.getObjectById(mesh.id) || mesh.isInstancedMesh) continue;
      const { index, attributes: { position } } = mesh.geometry;
      const local = mesh.worldToLocal(eye.clone());
      const point = (v, i) => v.fromBufferAttribute(position, index ? index.getX(i) : i);
      for (let i = 0; i < (index?.count ?? position.count); i += 3) {
        point(tri.a, i);
        point(tri.b, i + 1);
        point(tri.c, i + 2);
        tri.closestPointToPoint(local, nearest);
        clearance = Math.min(clearance, nearest.distanceTo(local));
      }
    }
  }
  assert(clearance > .04 && Number.isFinite(clearance), "egress lens clearance " + clearance);
  console.log("Egress minimum sampled eye clearance", clearance.toFixed(3), "m");
}
