import assert from "node:assert/strict";
import { Box3, Group, Vector3 } from "three";
import { createAirliner } from "../src/spacecraft/soyuz-airliner.js";

// Aeropedia, Il-18. Measure the real fuselage, span and tapered planform.
// Use the built meshes including the wing portion inside the fuselage.
const scene = new Group(), { root, rotors, update } = createAirliner(scene);
const close = (a, b, tolerance = .00001) => assert(Math.abs(a - b) < tolerance, a + " vs " + b);
const bounds = new Box3().setFromObject(root, true);
const size = bounds.getSize(new Vector3());
close(size.x, 35.9);
close(size.z, 37.4);
const stations = [[0, -.856], [4.71, -.84], [10.034, -.484], [17.96, .087], [18.532, .133], [18.70, .156]];
let area = 0;
for (const sign of [-1, 1]) {
  let chord, span;
  for (const [z, y] of stations) {
    const xs = [];
    root.traverseVisible(mesh => {
      if (!mesh.material?.vertexColors || mesh.material.transparent) return;
      const p = mesh.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        if (Math.abs(p.getZ(i) - z * sign) < 1e-5 && Math.abs(p.getY(i) - y) < 1e-5 && Math.abs(p.getX(i)) < 4)
          xs.push(p.getX(i));
      }
    });
    const next = Math.max(...xs) - Math.min(...xs);
    assert(next > 0 && (chord == null || chord > next));
    if (chord) area += (chord + next) / 2 * (z - span);
    span = z;
    chord = next;
  }
}
close(area, 140, .01);

// Four left-hand AV-68I propellers. The circle swept by each blade must
// clear its neighbour and the 3.5 m cabin at every relative phase.
assert.equal(rotors.length, 4);
for (const [i, rotor] of rotors.entries()) {
  assert(Math.abs(rotor.position.z) > 1.75 + 2.25);
  if (i) assert(rotor.position.z - rotors[i - 1].position.z > 4.5);
  assert.equal(rotor.children.length, 4);
  for (const blade of rotor.children) {
    const p = blade.geometry.attributes.position;
    let radius = 0;
    for (let j = 0; j < p.count; j++) radius = Math.max(radius, Math.hypot(p.getY(j), p.getZ(j)));
    close(2 * radius, 4.5, .002);
  }
}
function phase(t) {
  update(t);
  return rotors.map(r => r.rotation.x);
}
const start = phase(0), later = phase(.001);
for (const i of rotors.keys()) close(later[i] - start[i], -1075 * 2 * Math.PI / 60000);
const before = phase(262492.8);
phase(262513);
assert.deepEqual(phase(262492.8), before);
console.log("Il-18 passenger aircraft dimensions, engine clearance and rewind passed.", { area });
