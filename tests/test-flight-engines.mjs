import assert from "node:assert/strict";
import { PerspectiveCamera, Quaternion, Vector3 } from "three";
import { falconCamera, falconFrame, falconRecovery } from "../src/camera/falcon-broadcast.mjs";
import { apolloPower } from "../src/spacecraft/apollo-burns.js";
import { events as apollo } from "../src/spacecraft/apollo-events.mjs";
import { events as griffin } from "../src/spacecraft/griffin-events.mjs";
import { falconPower, merlinMounts } from "../src/spacecraft/falcon-flight.js";
import { createFalcon } from "../src/spacecraft/falcon.js";
import { flight, starlink62 } from "../src/spacecraft/missions.js";

const count = (values) => values.filter((v) => v > 0.001).length;
assert.equal(count(apolloPower(0).first), 5);
assert.equal(count(apolloPower(apollo.centre + 1).first), 4);
assert.equal(count(apolloPower(apollo.centre2 + 1).second), 4);
assert.equal(count(apolloPower(apollo.tli + 1).third), 1);
assert.equal(count(apolloPower(apollo.loi + 1).service), 1);
assert.equal(count(apolloPower(apollo.rcs + 1).columbia), 4);
assert.equal(count(apolloPower(apollo.pdi + 1).descent), 1);
assert.equal(count(apolloPower(apollo.ascent + 1).ascent), 1);
assert.equal(count(apolloPower(apollo.trim1 + 0.3).eagle), 2);
for (const [t, expected] of [
  [0, [9, 9, 9, 0, 0]],
  [griffin.sideSep, [0, 9, 0, 0, 0]],
  [griffin.tli + 2, [0, 0, 0, 1, 0]],
  [griffin.pdi + 3, [0, 0, 0, 0, 7]],
  [griffin.touch, [0, 0, 0, 0, 0]],
]) {
  const power = falconPower({ t, e: griffin });
  assert.deepEqual([power.left, power.core, power.right, power.upper, power.lander].map(count), expected);
}
const camera = new PerspectiveCamera();
camera.position.set(0, 0, 200);
camera.updateMatrixWorld();
const axis = new Quaternion(),
  sun = new Vector3(0, 1, 0),
  origin = new Vector3(6371, 0, 0);
const sample = (t) => ({
  ...flight(starlink62, t, falconRecovery(t) && "broadcast"),
  payload: starlink62.payloads[0],
});
for (let t = -60; t <= 3983; t++) {
  const f = sample(t);
  const id = falconCamera("auto", f);
  assert.ok(id, "Missing shot at " + t);
  const shot = falconFrame(id, f, 1.6, origin, axis);
  assert.ok(Number.isFinite(shot.tangent) && shot.tangent > 0 && shot.range > 0);
  assert.ok(
    shot.target.clone().sub(shot.position).cross(shot.up).length() > 0.001,
    "Degenerate view at " + t,
  );
  assert.ok(shot.eye.distanceTo(origin.clone().addScaledVector(shot.position, 0.001)) < 1e-9);
}

const draw = createFalcon(starlink62);
const renderer = { shadowMap: { enabled: false }, render() {} };
const checks = [
  [0, "tower", 9, 0],
  [20, "track", 9, 0],
  [125, "aft", 9, 0],
  [145, "ring", 0, 0],
  [159, "vacuum", 0, 1],
  [189, "forward", 0, 1],
  [380, "fins", 3, 1],
  [400, "vacuum", 0, 1],
  [490, "fins", 1, 1],
  [505, "deck", 1, 1],
  [507, "deck", 0, 1],
  [516, "vacuum", 0, 0],
  [3264, "vacuum", 0, 1],
  [3915, "forward", 0, 0],
];
for (const [t, id, n, m] of [...checks, ...checks.toReversed()]) {
  const f = sample(t);
  assert.equal(falconCamera("auto", f), id);
  const power = (f.engines = falconPower(f));
  assert.deepEqual([count(power.core), count(power.upper)], [n, m]);
  const scene = draw(renderer, camera, f, axis, sun);
  const jets = [],
    vacuum = [];
  scene.traverse((node) => {
    const flags = node.material?.defines;
    if (flags?.MERLIN && !flags.MERGED) jets.push(node);
    if (flags?.VACUUM) vacuum.push(node);
    if (node.visible && (flags?.MERLIN || flags?.VACUUM || flags?.HEAT)) {
      const { extent, nozzle, spread } = node.material.uniforms;
      // The shader expands the shared cylinder independently for each engine.
      assert.ok(node.frustumCulled && node.boundingSphere);
      assert.equal(node.boundingSphere.center.lengthSq(), 0, "sort transparent jets by nozzle");
      for (const h of [0, extent.value]) {
        const rim = new Vector3(nozzle.value * 1.55 + h * spread.value, -h, 0);
        assert.ok(node.boundingSphere.distanceToPoint(rim) < 1e-6);
      }
    }
  });
  assert.equal(jets.length, 9);
  assert.equal(vacuum.length, 1);
  assert.equal(vacuum[0].visible, !!m);
  jets.forEach((mesh, i) => {
    const [x, z] = merlinMounts[i];
    assert.deepEqual(mesh.position.toArray(), [x, -42.94, z]);
    assert.equal(mesh.visible, power.core[i] > 0.001);
    assert.equal(mesh.material.uniforms.power.value, power.core[i]);
    if (mesh.visible) assert.ok(mesh.material.uniforms.extent.value > 0);
  });
  if (t === 380)
    assert.deepEqual(
      power.core.flatMap((p, i) => (p ? [i] : [])),
      [0, 2, 6],
    );
}
console.log(
  "Apollo, Griffin and Falcon 9 firing schedules, Merlin nozzle alignment, camera coverage and rewind passed",
);
