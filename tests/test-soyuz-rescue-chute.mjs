import assert from "node:assert/strict";
import { Box3, Group, Triangle, Vector3 as V } from "three";
import { createRescueChute } from "../src/spacecraft/soyuz-rescue-chute.js";

const xyz = (attr, n) => new V().fromBufferAttribute(attr, n);
const near = (a, b, eps) => assert(Math.abs(a - b) < eps, a + " vs " + b);
for (let i = 0; i < 4; i++) {
  const { root, update } = createRescueChute(new Group(), i);
  const fabric = root.getObjectByName("Vented percale canopy").geometry;
  const sheet = fabric.attributes.position;
  const lines = root.getObjectByName("28 suspension cords").geometry.attributes.position;
  const buckle = n => root.getObjectByName("Connector " + n).position;
  const left = new V(.092, 1.43, -.17), right = new V(.092, 1.43, .17);
  const sample = age => update({ age, t: 262566.2 + i + age, left, right });
  const snapshot = () => [sheet, fabric.attributes.normal, lines].map(a => a.array.slice());
  sample(0);
  const open = snapshot();
  const triangle = new Triangle();
  let area = 0;
  for (let k = 0; k < fabric.index.count; k += 3)
    area += triangle.setFromAttributeAndIndices(sheet, ...fabric.index.array.subarray(k, k + 3)).getArea();
  near(area, 82.5, 6);
  near(xyz(sheet, 0).distanceTo(xyz(sheet, 84)), .43, .016);
  const box = new Box3().setFromBufferAttribute(sheet);
  near(box.max.x - box.min.x, 7.4, .35);
  near(box.max.y, 13.6, .35);
  for (let frame = -5; frame <= 52; frame++) {
    const age = frame / 10;
    sample(age);
    box.setFromBufferAttribute(sheet);
    assert(box.min.y > 0 && new Box3().setFromBufferAttribute(lines).min.y > 0);
    if (age === 3) assert(buckle(1).y < .1 && buckle(3).y > 1);
    if (age > 4.9) assert(box.max.y < .6 && box.min.x > 5 && box.max.x < 12);
    for (let cord = 0; cord < 28; cord++) {
      const start = cord * lines.count / 28;
      const stop = start + lines.count / 28 - 1;
      const joint = buckle([1, 2, 4, 3][Math.floor(cord / 7)]);
      assert(xyz(lines, start).distanceTo(joint) < 1e-5);
      assert(xyz(lines, stop).equals(xyz(sheet, sheet.count - 169 + cord * 6)));
      let length = 0;
      for (let j = start; j < stop; j++) length += xyz(lines, j).distanceTo(xyz(lines, j + 1));
      near(length, 8.87, .012);
    }
  }
  const rest = snapshot();
  sample(0);
  assert.deepEqual(snapshot(), open);
  left.x = right.x = -7;
  sample(5.2);
  assert.deepEqual(snapshot(), rest);
}
console.log("Rescue canopies, suspension, staggered release and deterministic collapse verified");
