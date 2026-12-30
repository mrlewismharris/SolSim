import assert from "node:assert/strict";
import { Box3, Group, Raycaster, ShaderLib, Vector3 as V } from "three";
import { events as e, vostok1 } from "../src/spacecraft/vostok-events.mjs";
import { vostokOrbit } from "../src/spacecraft/vostok-orbit.js";
import { createVostokVehicle } from "../src/spacecraft/vostok-vehicle.js";

// Real flight geometry, materials, plume uniforms and kinematics. Only
// the offscreen canvases used for the launcher paint and probe are stubbed.
const root = new Group();
globalThis.document = {
  createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }),
};
const model = createVostokVehicle(root);
delete globalThis.document;
const { core, boosters, fairings, upper, service, capsule, hatch, cover,
  antennas, harness, seat, recovery, sphere, kit } = model;
function seek(t, followCapsule = false) {
  const flight = vostokOrbit(vostok1.start + Math.round(t * 1000)).pos.flight;
  model.update(t, { ...flight, followCapsule });
  root.updateMatrixWorld();
  return flight;
}
const close = (value, expected, tolerance = .00001) =>
  assert.ok(Math.abs(value - expected) <= tolerance, value + " vs " + expected);
function bounds(node) {
  const box = new Box3();
  node.traverseVisible(child => {
    if (child.material?.isMeshStandardMaterial) box.union(new Box3().setFromObject(child, true));
  });
  return box;
}
function jets(...radii) {
  const active = [];
  root.traverseVisible(node => {
    const nozzle = node.material?.uniforms?.nozzle?.value;
    if (nozzle) active.push(nozzle);
  });
  return radii.map(r => active.filter(x => x === r).length);
}
seek(e.pad);
const stack = bounds(root);
close(stack.min.y, 0);
close(stack.max.y, 38.36);
for (const axis of ["x", "z"]) close(stack.max[axis] - stack.min[axis], 10.303);
for (const b of boosters) close(bounds(b).max.y, 19.825);
close(bounds(core).max.y, 28.75);
close(bounds(upper).max.y, 31.73);
for (const half of fairings) close(bounds(half).min.y, 31.73);
for (const [name, n] of [["RD-107", 4], ["RD-108", 1], ["RD-0109", 1],
  ["Block E · Steering nozzle", 4], ["TDU-1", 1]])
  assert.equal(root.getObjectsByProperty("name", name).length, n, name);
root.traverse(o => {
  if (o.userData.inspection) assert.equal(o.userData.inspection.article, "Vostok 1");
});

// Exercise both shader patches together. Redeclaring the metres-per-pixel
// gradients as UV derivatives in main() made the entire shield disappear.
let skin;
capsule.traverse(o => {
  if (o.material?.customProgramCacheKey().startsWith("3KA-skin")) skin = o.material;
});
const shader = { ...ShaderLib.standard, uniforms: {} };
skin.onBeforeCompile(shader);
const main = shader.fragmentShader.split("void main()")[1];
assert.match(main, /vec3 dx = dFdx\(finishPos\)/);
assert.doesNotMatch(main, /vec2 dx = dFdx/);
assert.match(main, /saShine\*reflectedEarth/);
assert.equal(shader.uniforms.saBurn.value, 0);

// Look through the real aperture along the crew access axis. The centre
// and four shoulders see the hull, while the next ray sees the fairing.
const ray = new Raycaster();
function door(x, h) {
  const stack = fairings[0].parent;
  const start = stack.localToWorld(new V(x, h, 2));
  ray.set(start, new V(0, 0, -1).transformDirection(stack.matrixWorld));
  return ray.intersectObject(fairings[0], true);
}
for (const [x, y] of [[0, 34.36], [.39, 34.2], [-.39, 34.2], [0, 33.72], [0, 34.84]]) {
  assert.equal(door(x, y).length, 0);
  assert.ok(ray.intersectObject(capsule).length > 0);
}
assert.ok(door(.72, 34.36).length);
const locked = hatch.matrixWorld.clone();
seek(e.reseal + 4);
assert.ok(!hatch.matrixWorld.equals(locked));
seek(0);
assert.ok(hatch.matrixWorld.equals(locked));
assert.deepEqual(jets(.36, .155, .079), [20, 12, 0]);
seek(42.625);
close(Math.abs(boosters[1].getObjectByName("Steering chamber").rotation.z), Math.PI / 60);
close(boosters[3].getObjectByName("Steering chamber").rotation.z, 0);
seek(85 + 5 / 4.8);
close(core.getObjectByName("Steering chamber").rotation.x, -2.5 * Math.PI / 180);

// Lower struts, thrust and upper joints have different contacts. Verify
// that the initial tail swing has no transverse slip at each ball joint.
seek(e.links);
assert.deepEqual(jets(.36, .155, .079), [20, 4, 0]);
const pin = new V(0, 19.741, 1.585);
for (const [i, b] of boosters.entries()) {
  const time = i % 2 ? e.free : e.joints;
  const attached = b.parent.localToWorld(pin.clone());
  for (const t of [e.links, e.sideCut, time]) {
    seek(t);
    close(b.localToWorld(pin.clone()).distanceTo(attached), 0);
  }
  const at = t => {
    seek(t);
    return b.localToWorld(new V(0, 10, 2.34));
  };
  const left = at(time).sub(at(time - .001)).multiplyScalar(1000);
  const right = at(time + .001).sub(at(time)).multiplyScalar(1000);
  assert.ok(left.length() > 2 && left.distanceTo(right) < .03);
}
seek(e.free + .2);
assert.deepEqual(jets(.36, .155, .079), [4, 4, 4]);
seek(e.free + 2.5);
for (const b of boosters) {
  const p = b.localToWorld(pin.clone());
  assert.ok(Math.hypot(p.x, p.z) > 10);
}

seek(e.fairing + .04);
assert.equal(fairings[0].position.length(), 0);
assert.ok(fairings[1].position.z < 0);
seek(e.fairing1 + 1);
assert.ok(fairings[0].position.z > 3 && fairings[1].position.z < -3);
seek(e.third + .4);
assert.deepEqual(jets(.36, .368, .055), [4, 1, 4]);
seek(e.core);
assert.deepEqual(jets(.36, .368, .055), [0, 1, 4]);
close(core.position.length(), 0);
seek(e.core + 1);
assert.ok(bounds(core).max.y < bounds(upper).min.y);
seek(e.thirdCut);
assert.deepEqual(jets(.368, .055, .218), [0, 0, 0]);
seek(e.deploy);
assert.equal(antennas.length, 15);
assert.ok(antennas.every(a => !a.rotation.x));
close(upper.position.length(), 0);
seek(e.deploy + 2);
assert.ok(antennas.every(a => a.rotation.x > .5));
assert.ok(bounds(upper).max.y < bounds(service).min.y);
seek(e.nominal);
assert.deepEqual(jets(.368, .218), [0, 1]);
assert.equal(shader.uniforms.saShine.value, 1);
const inOrbit = antennas.map(a => a.matrixWorld.clone());
seek(e.delay + 1);
assert.deepEqual(jets(.218, .047), [0, 1]);
close(service.position.length(), 0);
seek(e.separate);
close(service.position.length(), 0);
const bands = service.getObjectsByProperty("name", "Retaining band");
assert.equal(bands.length, 4);
assert.ok(bands.every(band => band.rotation.x === 0));
// Each released band has to unwrap before the service module falls away.
const relative = new V();
for (let i = 0; i <= 70; i++) {
  seek(e.separate + i * .01);
  for (const band of bands) {
    const matrix = capsule.matrixWorld.clone().invert().multiply(band.matrixWorld);
    const { position } = band.geometry.attributes;
    for (let j = 0; j < position.count; j++) {
      relative.fromBufferAttribute(position, j).applyMatrix4(matrix);
      assert.ok(relative.length() >= 1.15, "band intersects the sphere");
    }
  }
}
assert.ok(bands.every(band => band.rotation.x > Math.PI / 2));
seek(e.separate + 4);
assert.ok(bounds(service).max.y < bounds(capsule).min.y);
seek(e.peak);
assert.deepEqual(jets(1.94), [1]);
seek(e.hatch);
assert.deepEqual(jets(1.94), [0]);
assert.equal(shader.uniforms.saShine.value, 0);
assert.equal(shader.uniforms.saBurn.value, 1);
close(hatch.position.length(), 0);
seek(e.eject);
assert.ok(hatch.position.z > 20);
assert.ok(seat.visible);
assert.ok(cover.visible);

// During the ~100 ms seat passage, test each vertex traversing the
// aperture against the inside of its 490 mm collar in hatch coordinates.
const vertex = new V();
let crossings = 0;
for (let dt = 0; dt < .12; dt += .005) {
  seek(e.eject + dt);
  const transform = hatch.parent.matrixWorld.clone().invert();
  seat.parent.traverseVisible(node => {
    if (!node.isMesh) return;
    const matrix = transform.clone().multiply(node.matrixWorld);
    const positions = node.geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      vertex.fromBufferAttribute(positions, i).applyMatrix4(matrix);
      if (vertex.z < .88 || vertex.z > 1.06) continue;
      crossings++;
      assert.ok(Math.hypot(vertex.x, vertex.y) < .49, "seat obstruction at +" + dt);
    }
  });
}
assert.ok(crossings > 100);
const active = parent => parent.children.filter(c => c.visible).length;
seek(e.capsuleDrogue + 2);
assert.equal(active(sphere), 1);
assert.equal(active(recovery), 1);
seek(e.capsuleMain + 12);
assert.ok(!seat.visible && !cover.visible);
assert.equal(active(recovery), 1);
assert.equal(active(sphere), 1);
const canopy = bounds(sphere).getSize(new V());
assert.ok(canopy.x > 19 && canopy.x < 21);
const { capsuleOffset } = seek(e.capsuleLand);
close(bounds(capsule).min.y - capsuleOffset.y, 33.86 - .8, .001);
seek(e.capsuleLand, true);
close(bounds(capsule).min.y - capsuleOffset.y, 33.86 - 1.15, .001);
seek(e.reserveOpen + 5);
assert.ok(!kit.visible);
assert.equal(active(recovery), 2);
seek(e.land);
close(bounds(harness).min.y, 33.86 - .8, .001);
assert.ok(bounds(recovery).max.y > 44);
seek(e.end);
assert.ok(bounds(recovery).max.y < 34 && bounds(sphere).max.y < 34);
seek(e.nominal);
assert.ok(antennas.every((a, i) => a.matrixWorld.equals(inOrbit[i])));
seek(e.pad);
assert.ok(bounds(root).equals(stack));
console.log("Vostok-K geometry, steering, separation, ejection and two landings passed.");
