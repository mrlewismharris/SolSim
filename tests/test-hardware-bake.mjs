import assert from "node:assert/strict";
import { BoxGeometry, Group, MeshStandardMaterial, PlaneGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { bake, group, part } from "../src/spacecraft/griffin-hardware.js";

// Compare with baking one complete vertex per triangle corner. Order,
// winding, hard normals and UV seams must survive the remapping exactly.
function check(root) {
  root.updateMatrixWorld();
  const expected = new Map();
  root.traverse(mesh => {
    if (!mesh.isMesh) return;
    const { geometry, material } = mesh;
    const flat = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    if (!expected.has(material)) expected.set(material, []);
    expected.get(material).push(flat.applyMatrix4(mesh.matrixWorld));
  });
  bake(root);
  assert.equal(root.children.length, expected.size);
  for (const { material, geometry } of root.children) {
    const reference = mergeGeometries(expected.get(material));
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    for (const [name, attribute] of Object.entries(reference.attributes)) {
      assert.deepEqual(flat.attributes[name].array, attribute.array, name);
    }
  }
}

const root = new Group(), metal = new MeshStandardMaterial();
const shared = new BoxGeometry(1, 2, 3);
const original = shared.clone();
const holder = group(root, 4, 1, -3);
holder.rotation.x = .45;
part(holder, shared, metal).scale.set(2, 3, 1);
part(holder, new PlaneGeometry().toNonIndexed(), metal, 2, 3, 4);
part(root, new BoxGeometry().toNonIndexed(), new MeshStandardMaterial());
part(root, shared, metal, -4).rotation.z = -.2;
check(root);
assert(root.children[0].geometry.index.array instanceof Uint16Array);
assert.equal(root.children[0].geometry.attributes.position.count, 2 * 24 + 6);
assert.equal(root.children[1].geometry.index, null);
assert.deepEqual(shared.attributes.position.array, original.attributes.position.array);
assert.deepEqual(shared.index.array, original.index.array);

// Each panel fits in 16 bits, but the combined batch uses vertex 65535.
const array = new Group(), panel = new PlaneGeometry(2, 1, 255, 127);
for (const x of [-1, 1]) part(array, panel, metal, x);
check(array);
const { index } = array.children[0].geometry;
assert(index.array instanceof Uint32Array);
assert(index.array.includes(65535));
console.log("Baked hardware retains every triangle, normal and UV across mixed and large batches");
