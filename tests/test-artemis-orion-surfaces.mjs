import assert from "node:assert/strict";
import { Group, Raycaster, Vector3 } from "three";
import { checkFaces } from "./mission-depth-probes.mjs";
import { finishes } from "../src/spacecraft/artemis-hardware.js";
import { orion } from "../src/spacecraft/artemis-orion.js";
import { events as flight1 } from "../src/spacecraft/artemis-events.mjs";
import { events as flight2 } from "../src/spacecraft/artemis2-events.mjs";
import { artemisPower } from "../src/spacecraft/artemis-power.mjs";
import { artemis2Power } from "../src/spacecraft/artemis2-power.mjs";

const v = (...xyz) => new Vector3(...xyz);
const vertex = (mesh, i) => v().fromBufferAttribute(mesh.geometry.attributes.position, i)
  .applyMatrix4(mesh.matrixWorld);

// Probe each decal from outside its own assembly, including antenna
// bases and window frames. Upper and lower vertices check both tapers.
function checkPaint(root) {
  let count = 0;
  root.traverseVisible(mesh => {
    if (!mesh.material?.userData.paintedDecal) return;
    assert(mesh.material.map);
    count++;
    let owner = mesh.parent;
    while (!owner.name) owner = owner.parent;
    const shell = [];
    owner.traverseVisible(o => {
      if (o.material?.isMeshStandardMaterial && !o.material.userData.paintedDecal) shell.push(o);
    });
    const seen = new Set();
    for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
      const point = vertex(mesh, i);
      const key = point.toArray().join();
      if (seen.has(key)) continue;
      seen.add(key);
      const direction = point.clone().setY(0).normalize().negate();
      const ray = new Raycaster(point.addScaledVector(direction, -.08), direction, 0, .2);
      const gap = ray.intersectObjects(shell, false)[0]?.distance - .08;
      assert(gap > .005 && gap < .02, `${owner.name} paint clearance ${gap}`);
    }
  });
  assert.equal(count, 18);
}

for (const [e, power] of [[flight1, artemisPower], [flight2, artemis2Power]]) {
  const crewed = e === flight2, root = new Group(), m = finishes();
  // Keep the paint geometry in a headless run. No bitmap is needed.
  const context = new Proxy({}, { get: () => () => {} });
  globalThis.document = { createElement: () => ({ getContext: () => context }) };
  globalThis.Path2D = class {};
  const update = orion(root, m, { jet: () => () => {} }, { value: null }, crewed);
  delete globalThis.Path2D;
  delete globalThis.document;
  function seek(t, key) {
    update({ e, t, engines: power(t), artemis2: crewed, guideFocus: { key }, sunLocal: v(.6, .8, 0) });
    root.updateMatrixWorld();
    checkFaces(root);
  }
  seek(e.pad);
  checkPaint(root);
  seek(e.deployed, crewed ? "waste" : undefined);

  // A radial slice outside the fittings must cross just one curved
  // shell at the ESM shoulder, raised bands and both capsule rims.
  const service = root.getObjectByName("European Service Module");
  const crew = root.getObjectByName("Orion crew module");
  const radial = v(Math.sin(.126), 0, Math.cos(.126));
  for (const y of [82.35, 82.53, 82.548, 82.61, 83.33, 84.01, 84.034, 84.056, 86.398]) {
    const unit = y < 84 ? service : crew;
    const eye = radial.clone().multiplyScalar(y < 86 ? 2.65 : 1.6).setY(y);
    const ray = new Raycaster(eye, radial.clone().negate(), 0, y < 82.7 ? .7 : .48);
    assert.equal(ray.intersectObject(unit).length, 1, `Single exterior skin at ${y}`);
  }
}
console.log("Artemis I and II Orion skins, joints and paint clearances OK");
