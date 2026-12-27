import assert from "node:assert/strict";
import { Group, Raycaster, Vector3 } from "three";
import { buildPad, buildStack } from "../src/spacecraft/starship-hardware.js";

// Only the UVs and physical surfaces are needed here, not the canvas paint.
const context = { fillRect() {}, beginPath() {}, lineTo() {}, fill() {} };
globalThis.document = { createElement: () => ({ getContext: () => context }) };
const stack = new Group();
const { ship, flaps, dispenser } = buildStack(stack);
delete globalThis.document;
ship.position.y = 71;
const pad = new Group();
buildPad(pad)({ t: -8, e: {} });
pad.updateMatrixWorld();

// A ray through a flap should encounter the steel panel above the shield.
const inward = new Vector3(0, 0, -1);
stack.updateMatrixWorld();
for (const { joint, side } of flaps) {
  const origin = joint.localToWorld(new Vector3(side * 1.25, 2.53, 1));
  const hits = new Raycaster(origin, inward).intersectObject(joint);
  assert.equal(hits.length, 2);
  assert.ok(hits[1].distance - hits[0].distance > 0.03, "distinct flap faces");
}

// The booster collar must stop before the first band on the ship.
const seam = new Raycaster(new Vector3(0.12, 71.09, 5), inward, 0, 0.48);
assert.equal(seam.intersectObject(stack).length, 1);
const slot = new Raycaster(new Vector3(0.12, 71 + 36.5, 5), inward, 0, 1);
for (const age of [-8, 0, -8]) {
  dispenser(age);
  stack.updateMatrixWorld();
  assert.equal(slot.intersectObject(ship).length, age === 0 ? 0 : 1, "reversible shutter");
}

// Inspect the physical joints, intersection paint, tank farm and trench.
function surface(x, y, z) {
  const ray = new Raycaster(new Vector3(x, y + 0.04, z), new Vector3(0, -1, 0), 0, 0.08);
  const hits = ray.intersectObject(pad);
  assert.equal(hits.length, 1, `one surface at ${x}, ${y}, ${z}`);
  return hits[0].object.material;
}
assert.ok(surface(-52, -0.04, -29).map.generateMipmaps);
assert.ok(surface(-159.1, 0.06, -44).map.generateMipmaps);
surface(-187.1, 0.06, -44.1);
surface(-152.3, -0.04, -26);
surface(0.05, 7.935, 0.03);
console.log("Starship flaps, staging collar, shutter, Starbase paving and trench passed");
