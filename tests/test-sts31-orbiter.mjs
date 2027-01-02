import assert from "node:assert/strict";
import { Box3, Quaternion, Raycaster, Vector3 as V } from "three";
import { events as e } from "../src/spacecraft/sts31-events.mjs";
import { armPose, blankets, hstEnd, payloadPose } from "../src/spacecraft/sts31-hubble.js";
import { buildOrbiter, doorLatch, gearHeight, oms, rcs, ssme, ssmeAxes } from "../src/spacecraft/sts31-orbiter.js";
import { checkFaces, probeMissionShot } from "./mission-depth-probes.mjs";
import { sts31Frame } from "../src/camera/sts31-broadcast.mjs";

const { group, hst, update } = buildOrbiter();
function close(a, b, tolerance = 0.00001) {
  assert(Math.abs(a - b) < tolerance, a + " vs " + b);
}
function set(t) {
  update(t);
  group.updateMatrixWorld();
}
// Check visible geometry, including the final merged groups.
function bounds(parent, transform = (p) => p) {
  const box = new Box3();
  const p = new V();
  parent.traverseVisible((obj) => {
    if (!obj.isMesh) return;
    const pos = obj.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++)
      box.expandByPoint(transform(p.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld)));
  });
  return box;
}

set(e.pad);
const box = bounds(group);
close(box.max.x - box.min.x, 37.04);
close(box.max.z - box.min.z, 23.8);
close(box.max.y + gearHeight(0), 16.55, 0.015);
assert.equal(ssme.length, 3);
assert.equal(oms.length, 2);
assert.equal(rcs.length, 7);
// Each main plume's axis is perpendicular to the ring at the bell exit.
// Sight back towards four points around the 1.19 m lip from downstream.
for (const [i, axis] of ssmeAxes.entries()) {
  const q = new Quaternion().setFromUnitVectors(new V(-1, 0, 0), axis);
  for (let j = 0; j < 4; j++) {
    const a = j * Math.PI / 2;
    const rim = new V(0, 1.155 * Math.cos(a), 1.155 * Math.sin(a)).applyQuaternion(q).add(ssme[i]);
    const back = new Raycaster(rim.addScaledVector(axis, 0.6), axis.clone().negate());
    const [hit] = back.intersectObject(group);
    close(hit.distance, 0.6);
  }
}
const telescope = bounds(hst);
close(telescope.max.x - telescope.min.x, 13.3, 0.005);
close(telescope.max.y - telescope.min.y, 4.3, 0.015);
let envelope = 0;
bounds(hst, (p) => {
  if (p.y > 0) envelope = Math.max(envelope, Math.hypot(p.y / 2.165, p.z / 2.58));
  return p;
});
assert(envelope < 0.994, "Stowed Hubble breaches the radiator envelope");

// The arm is a pair of fixed-length links plus a wrist, all in metres.
// Sweep each active interval through the rotation above the bay and
// first departure. Include the full elbow clearance from the cylinder,
// high-gain antenna booms and the rolling blankets.
let steps = 0;
for (const [a, b] of [
  [e.grapple - 300, e.grapple],
  [e.unberth, e.unberth + 540],
  [e.arrays, e.arrays + 300],
  [e.deploy - 850, e.deploy + 160],
  [e.stow - 170, e.stow],
]) {
  for (let t = a; t <= b; t += 0.5) {
    steps++;
    const { shoulder, elbow, wrist, tip } = armPose(t);
    const { position, rotation, grapple } = payloadPose(t);
    close(shoulder.distanceTo(elbow), 6.37);
    close(elbow.distanceTo(wrist), 7.06);
    close(wrist.distanceTo(tip), 1.26);
    if (t >= e.grapple && t <= e.deploy) close(tip.distanceTo(grapple), 0);
    const inverse = rotation.invert();
    for (const [from, to] of [
      [shoulder, elbow],
      [elbow, wrist],
      [wrist, tip],
    ]) {
      for (let j = 0; j <= 24; j++) {
        const p = from.clone().lerp(to, j / 24);
        assert(p.x < 9.27 || p.y > 2.31, "Arm through cabin at " + t);
        const { x, y, z } = p.sub(position).applyQuaternion(inverse);
        if (Math.abs(x) < 6.65) {
          assert(Math.hypot(y, z) > (x < -1.39 ? 2.05 : 1.53) + 0.205, "Arm through Hubble at " + t);
        }
        if (t >= e.arrays) {
          if (Math.abs(x) < 1.44 && Math.abs(y) < 6.3 * blankets(t, Math.sign(z)))
            assert(Math.abs(Math.abs(z) - 3.45) > 0.24, "Arm through array at " + t);
          if (Math.abs(x - 1.11) < 0.32 && Math.abs(z) < 0.32) assert(Math.abs(y) > 5.4, "Arm through HGA at " + t);
        }
      }
    }
  }
}
close(armPose(e.deploy).tip.distanceTo(payloadPose(e.deploy).grapple), 0);
close(armPose(e.deploy + 15).tip.distanceTo(payloadPose(e.deploy + 15).grapple), 1.05);
close(payloadPose(e.separate).position.distanceTo(payloadPose(e.deploy).position), 0);
assert(payloadPose(e.separate + 6).position.x < payloadPose(e.deploy).position.x);
for (const t of [e.grapple, e.unberth, e.masts, e.snag, e.deploy, e.separate, e.separate2]) {
  const at = payloadPose(t);
  assert(at.position.distanceTo(payloadPose(t + 0.001).position) < 0.002);
  assert(at.rotation.angleTo(payloadPose(t - 0.001).rotation) < 0.0001);
}
close(blankets(e.snag, -1), 1);
close(blankets(e.second, 1), 0);
close(blankets(e.snag, 1), 1 / 6);
close(blankets(e.retry, 1), 1 / 6);
close(blankets(e.resume, 1), 5 / 24);
close(blankets(e.unfurled, 1), 1);
set(e.deploy);
const worldToHst = hst.matrixWorld.clone().invert();
const deployed = bounds(hst, (p) => p.applyMatrix4(worldToHst));
close(deployed.max.y, 6.05, 0.06);
close(deployed.min.y, -6.05, 0.06);

// Hubble travels aft above the fin. Check vertices against a conservative
// envelope around the swept tail until even the aperture has passed it.
let margin = 10;
for (let t = e.separate + 42; t <= e.separate + 118; t += 1) {
  set(t);
  bounds(hst, (p) => {
    const { x, y, z } = p;
    if (x >= -18.6 && x <= -8.64 && Math.abs(z) < 1) {
      const fin = 10.03 - Math.max(0, x + 16.55);
      margin = Math.min(margin, Math.max(y - fin, Math.abs(z) - 0.24));
    }
    return p;
  });
}
assert(margin > 0.25, "Hubble crosses the tail");
set(hstEnd);
assert(!hst.visible);
set(e.deploy);
assert(hst.visible);

// The second leaf latches manually. Neither leaf moves during the stop.
const left = group.getObjectByName("Port door");
const right = group.getObjectByName("Starboard door");
set(e.doors + 60);
close(left.rotation.x, 0);
assert(right.rotation.x > 3);
set(e.close + 60);
close(left.rotation.x, 0);
assert(right.rotation.x > 3);
set(e.latch);
close(right.rotation.x, 0);
set(e.manual);
close(right.rotation.x, 0);
for (const t of [
  e.pad,
  e.doors + 30,
  e.unberth,
  e.masts + 40,
  e.antenna + 46,
  e.snag,
  e.deploy,
  e.latch,
  e.gear + 3,
  e.stop,
]) {
  set(t);
  checkFaces(group);
}

const nose = group.getObjectByName("Nose gear");
const main = group.getObjectByName("Port gear");
set(e.gear);
assert(!main.visible && !nose.visible);
for (const [t, angle] of [
  [e.touch, 8],
  [e.nose, -2.991],
  [e.stop, -2.991],
]) {
  set(t);
  const pitch = (angle * Math.PI) / 180;
  const runway = (p) => p.applyAxisAngle(new V(0, 0, 1), pitch);
  const ground = gearHeight(pitch);
  assert(main.visible && nose.visible);
  close(ground + bounds(main, runway).min.y, 0, 0.0004);
  const clearance = ground + bounds(nose, runway).min.y;
  if (t === e.touch) assert(clearance > 3.8);
  else close(clearance, 0, 0.0004);
}

// Probe the same foreground and depth paths as the production shots.
// Centre rays through the latch, L3A and stalled cassette additionally
// check that the switch and the drive can be seen from their issue shots.
const scenePose = { centre: new V(6371, 0, 0), rotation: new Quaternion(), offset: new V() };
let hits = 0;
for (const [id, t, aim] of [
  ["jet", e.jet, rcs[2]],
  ["bay", e.doors - 0.001],
  ["bay", e.doors + 36],
  ["arm", e.grapple],
  ["arm", e.deploy, payloadPose(e.deploy).grapple],
  ["arm", e.deploy + 9],
  ["release", e.deploy + 30],
  ["array", e.snag],
  ["snag", e.snag, payloadPose(e.snag).snag],
  ["hubble", e.deploy + 9],
  ["bay", e.latch - 0.001],
  ["latch", e.latch, doorLatch],
  ["latch", e.closed, doorLatch],
]) {
  set(t);
  for (const aspect of [0.47, 1.6]) {
    const shot = sts31Frame(id, { t, up: new V(0, 1, 0), pose: scenePose }, aspect);
    if (aim) {
      close(aim.distanceTo(shot.target), 0);
      const lens = new Raycaster(shot.position, aim.clone().sub(shot.position).normalize());
      const meshes = [];
      group.traverseVisible((n) => {
        if (n.isMesh) meshes.push(n);
      });
      const [hit] = lens.intersectObjects(meshes, false);
      // A ray along the cuff meets its first collar about 30 cm
      // before reaching the fixture. Check the actual foreground part.
      if (id === "arm") assert.equal(hit?.object.parent.name, "End effector");
      else assert(hit && hit.point.distanceTo(aim) < 0.27, id + " obstruction");
    }
    for (const zoom of [0.38, 8]) {
      hits += probeMissionShot(
        group,
        { ...shot, tangent: shot.tangent / zoom },
        id,
        id + " " + t,
        undefined,
        aspect,
      );
    }
  }
}
assert(hits > 200);
console.log(
  "STS-31 hardware passed",
  steps,
  "arm poses,",
  hits,
  "depth samples, tail margin",
  margin.toFixed(3),
  "m",
);
