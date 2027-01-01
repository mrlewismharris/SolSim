import assert from "node:assert/strict";
import { PerspectiveCamera, Quaternion, Vector3 } from "three";
import { falconCamera, falconFrame, falconRecovery } from "../src/camera/falcon-broadcast.mjs";
import { apolloPower } from "../src/spacecraft/apollo-burns.js";
import { events as apollo } from "../src/spacecraft/apollo-events.mjs";
import { events as griffin } from "../src/spacecraft/griffin-events.mjs";
import { falconPower, merlinMounts } from "../src/spacecraft/falcon-flight.js";
import { createFalcon } from "../src/spacecraft/falcon.js";
import { engineLevels, fuelBudget } from "../src/spacecraft/engine-levels.js";
import { flight, starlink62, times } from "../src/spacecraft/missions.js";
import { starlink313 } from "../src/spacecraft/starship-flight.js";
import { raptorState } from "../src/spacecraft/raptors.js";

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

// Use the throttle of firing engines, including during a partial-bank burn.
assert.deepEqual(engineLevels([0, 0.0001]), { lit: 0, throttle: 0 });
assert.deepEqual(engineLevels([0.25, 0, 0.75]), { lit: 2, throttle: 0.5 });
assert.equal(engineLevels(apolloPower(apollo.pdi + 5).descent).throttle, 0.25);
assert.equal(engineLevels(apolloPower(apollo.fixed + 3).descent).throttle, 1);
assert.equal(Math.round(engineLevels(apolloPower(apollo.touch).descent).throttle * 100), 39);

function budget(e, engines) {
  const remaining = fuelBudget({ e, engines });
  // A full mission includes every restart, even those after payload release.
  for (const key of Object.keys(engines)) {
    assert.equal(remaining(key, e.pad), 1);
    assert.equal(remaining(key, e.catalogue ?? e.end), 0);
    const times = Object.values(e).sort((a, b) => a - b);
    const expected = times.map(t => remaining(key, t));
    assert.ok(expected.every((value, i) => value >= 0 && value <= (i ? expected[i - 1] : 1)), key);
    assert.deepEqual(times.reverse().map(t => remaining(key, t)), expected.reverse());
  }
  return remaining;
}
const lunarFuel = budget(apollo, apolloPower(0));
assert.equal(lunarFuel("third", apollo.parkCut), lunarFuel("third", apollo.tli));
assert.ok(lunarFuel("third", apollo.tli) > 0.69);
assert.ok(lunarFuel("descent", apollo.pdi) < 1); // Earlier descent orbit insertion.
assert.ok(lunarFuel("descent", apollo.touch) > 0);
assert.equal(lunarFuel("descent", apollo.shutdown), 0);
assert.ok(lunarFuel("eagle", apollo.trim1) > lunarFuel("eagle", apollo.trim1 + 1));
assert.equal(lunarFuel("eagle", apollo.trim1 + 1), lunarFuel("eagle", apollo.trim2));
const griffinFuel = budget(griffin, falconPower({ t: 0, e: griffin }));
assert.ok(griffinFuel("lander", griffin.mcc) > griffinFuel("lander", griffin.mcc + 9));
assert.equal(griffinFuel("lander", griffin.mcc + 9), griffinFuel("lander", griffin.trim));
const falcon = times(starlink62), starship = times(starlink313);
const falconFuel = budget(falcon, falconPower({ t: 0, e: falcon }));
assert.equal(falconFuel("core", falcon.meco), falconFuel("core", falcon.entry));
// The two burns have similar durations, with three engines on entry and
// one at landing. Account for the half-ramp areas on ignition and cutoff.
const entry = 3 * (falcon.entryEnd - falcon.entry - 1);
const landing = falcon.touch - falcon.landing - 0.75;
const share = falconFuel("core", falcon.landing) / falconFuel("core", falcon.entry);
assert.ok(Math.abs(share - landing / (entry + landing)) < 0.001);
assert.ok(falconFuel("upper", falcon.seco) > 0);
const starshipFuel = budget(starship, raptorState(0, starship));
assert.ok(starshipFuel("ship", starship.deorbit) > starshipFuel("ship", starship.flip));
assert.ok(starshipFuel("ship", starship.flip) > 0);
assert.equal(starshipFuel("ship", starship.shipCatch), 0);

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
  [516, "deck", 0, 0],
  [535, "orbit", 0, 0],
  [549, "deck", 0, 0],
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
  "Throttle and fuel budgets for all four replays, Merlin nozzle alignment, camera coverage and rewind passed",
);
