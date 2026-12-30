import assert from "node:assert/strict";
import { Box3, Group, Quaternion, Vector3 as V } from "three";
import { createRescuer } from "../src/spacecraft/soyuz-rescuer.js";
import { team, rescuePose, rescuePrints } from "../src/spacecraft/soyuz-search.mjs";

const close = (a, b, eps = 1e-6) => assert(Math.abs(a - b) < eps, a + " vs " + b);
const events = { rescueLand: 262537.2 };
const up = new V(0, 1);
let samples = 0, tracks = 0;
for (const [i, route] of team.entries()) {
  const rig = createRescuer(new Group(), i);
  const { root, body, head, anchors, release, legs, arms } = rig;
  const prints = rescuePrints(i);
  function seek(age) {
    const t = events.rescueLand + route.delay + age;
    const pose = rescuePose(t, events, i);
    rig.update({ t, ...pose });
    root.updateMatrixWorld(true);
    return pose;
  }
  // No world-space parent transform may leak into the parachute anchors.
  root.position.set(5, 17, -2);
  root.rotation.y = route.yaw;
  for (const [j, age] of [2.3, 3.15].entries()) {
    seek(age);
    close(anchors[j].distanceTo(release[j]), 0);
    const point = new V(j ? .17 : -.17, .534, .026).applyMatrix4(body.matrix);
    close(anchors[j].distanceTo(point), 0);
    const releaseBuckle = new V(j ? .142 : -.142, .417, .161).applyMatrix4(body.matrix);
    assert(arms[j].tip.position.distanceTo(releaseBuckle) < .11);
  }
  root.position.set(0, 0, 0);
  root.rotation.y = 0;
  seek(-3);
  assert(legs.every(l => l.tip.position.y > .15) && arms.every(a => a.tip.position.y > 1.5));
  seek(.69);
  assert(head.getWorldPosition(new V()).y < .8);
  const palm = new Box3().setFromObject(arms[1 - i % 2].tip, true).min.y;
  assert(palm >= -.001 && palm < .01, "the supporting glove meets the snow");

  const joints = [body, head, ...[...arms, ...legs].flatMap(l => [l.upper, l.lower, l.tip])];
  const last = joints.map(() => new Quaternion());
  const stop = 5 + route.steps / 2;
  for (let k = -100; k <= (stop + 12) * 100; k++) {
    const { age, arrive, step, angle, position } = seek(k / 100);
    for (const [j, joint] of joints.entries()) {
      assert(joint.matrixWorld.elements.every(Number.isFinite));
      if (k > -100) assert(last[j].angleTo(joint.quaternion) < .12, "joint snaps at " + age);
      last[j].copy(joint.quaternion);
    }
    for (const limb of [...arms, ...legs]) {
      const arm = arms.includes(limb);
      close(limb.upper.position.distanceTo(limb.lower.position), arm ? .309 : .421);
      close(limb.lower.position.distanceTo(limb.tip.position), arm ? .286 : .425);
    }
    if (age >= 0) close(Math.min(...legs.map(l => l.tip.position.y)), .103);
    if (age > 5 && arrive < 0) {
      const count = Math.floor(step);
      const boot = legs[count % 2].tip;
      close(boot.position.y, .103);
      close(boot.position.z + .62 * step, .62 * (count + .5));
      // Fractional touchdown times can leave step just short of an
      // integer even on the exact 500 ms boundary.
      const strike = Math.round(step);
      if (strike > 0 && strike < route.steps && Math.abs(step - strike) < .0001) {
        const landing = legs[strike % 2].tip;
        const centre = new V(0, -.103, .061).applyQuaternion(landing.quaternion).add(landing.position)
          .applyAxisAngle(up, angle).add(position);
        const stamp = prints[strike];
        assert(Math.hypot(centre.x - stamp.x, centre.z - stamp.z) < .013, "boot misses print");
        tracks++;
      }
    }
    samples++;
  }
  const height = new Box3().setFromObject(root, true).max.y;
  assert(height > 1.67 && height < 1.82);
  seek(stop + 1.45);
  const end = arms[1].tip;
  const before = end.matrixWorld.clone();
  if (!i) {
    assert(end.position.x > .06 && end.position.y > 1.39);
    const reach = new Box3().setFromObject(end, true).max.z;
    assert(reach > .8 && reach < .94, "first glove reaches up towards the viewer");
  }
  seek(-2);
  seek(stop + 1.45);
  assert(before.equals(end.matrixWorld), "greeting is independent of seek order");
}
assert.equal(tracks, team.reduce((n, route) => n + route.steps - 1, 0));
console.log(`Soyuz recovery · ${team.length} jumpers, ${samples} poses, ${tracks} foot strikes and harness release passed`);
