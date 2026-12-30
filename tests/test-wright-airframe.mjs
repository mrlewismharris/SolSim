import assert from "node:assert/strict";
import { Box3, LinearMipmapLinearFilter, Matrix4, Vector3 } from "three";
import { createWrightAirframe } from "../src/spacecraft/wright-airframe.js";
import { wrightFlight, attitude } from "../src/spacecraft/wright-flight.js";
import { trials } from "../src/spacecraft/wright-events.mjs";

const { root, update } = createWrightAirframe();
const close = (x, y, limit = .00001) =>
  assert.ok(Math.abs(x - y) <= limit, `${x} vs ${y} ± ${limit}`);
const find = name => {
  const obj = root.getObjectByName(name);
  assert.ok(obj, name);
  return obj;
};
const box = obj => new Box3().setFromObject(obj, true);
const lower = find("Lower wing"), upper = find("Upper wing");
const elevator = find("Forward elevator"), rudders = find("Double rear rudder");
const port = find("Port propeller"), starboard = find("Starboard propeller");
const crank = find("Flywheel and 8-tooth sprockets"), cam = find("Valve camshaft");
const roller = find("Forward rail roller"), skids = find("Ash skids and forward stays");
const cradle = find("Hip cradle");
const inch = .0254, foot = 12 * inch;

// Mipmaps on cloth, casting and timber prevent the fine grain from
// aliasing in tracking shots. Check the deck shadow against the actual
// engine, pilot and upright coordinates and a clear bay on the same wing.
const engine = find("Wright–Taylor four-cylinder engine");
const rigging = find("Warping stays and interplane posts");
const finishes = new Set([lower.material.map]);
for (const assembly of [engine, rigging])
  for (const { material } of assembly.children)
    if (material.roughnessMap) finishes.add(material.roughnessMap);
assert.equal(finishes.size, 3);
for (const map of finishes) {
  assert.ok(map.generateMipmaps && map.anisotropy >= 4);
  assert.equal(map.minFilter, LinearMipmapLinearFilter);
  assert.ok(map.image.width >= 256);
}
const ao = lower.material.aoMap;
assert.ok(ao && ao.channel === 1 && !upper.material.aoMap);
const { data, width, height } = ao.image;
function occlusion(x, z) {
  return data[Math.floor((x + 1.4) * width / 2.1) + width * Math.floor((z + 6.3) * height / 12.6)];
}
for (const [x, z] of [[0, .365], [-.14, -.454], [.58, 2.454], [-.835, -.454]])
  assert.ok(occlusion(x, z) < 123);
assert.equal(occlusion(0, 3), 255);
assert.equal(lower.geometry.attributes.uv1.count, lower.geometry.attributes.position.count);

// Two crank revolutions give one four-stroke cycle. At each peak exhaust
// lift, the previous cylinder in the firing order is drawing in its charge.
const inlet = find("Inlet springs"), exhaust = find("Exhaust springs"), rockers = find("Exhaust rockers");
const matrix = new Matrix4(), firing = [0, 2, 3, 1];
for (let i = 0; i < 4; ++i) {
  const phase = (3 / 4 + i / 2) * Math.PI;
  update({ propAngle: phase * 16 / 23 });
  for (let cylinder = 0; cylinder < 4; ++cylinder) {
    inlet.getMatrixAt(cylinder, matrix);
    close(matrix.elements[5], cylinder === firing[(i + 3) % 4] ? 1 - .007 / .045 : 1);
    exhaust.getMatrixAt(cylinder, matrix);
    close(matrix.elements[5], cylinder === firing[i] ? 1 - .009 / .044 : 1);
    rockers.getMatrixAt(cylinder, matrix);
    close(matrix.elements[6], cylinder === firing[i] ? Math.sin(.009 / .085) : 0);
  }
}

// Use actual vertices with the blades upright. The catalogue rounds the
// aircraft height to 2.8 m. The forward roller is below the skid datum.
update({ propAngle: -4 * Math.PI / 23 });
root.updateMatrixWorld();
const bounds = box(root), size = bounds.getSize(new Vector3());
close(size.x, 253 * inch);
close(size.z, 484 * inch);
close(bounds.min.y, -.0972);
close(bounds.max.y, 2.8, .016);
const wingBox = box(upper);
close(wingBox.max.y, 97 * inch, .009);
close(wingBox.max.x - wingBox.min.x, 78 * inch);
close(wingBox.max.z + wingBox.min.z, 4.125 * inch);
close(wingBox.max.y - box(lower).max.y, 74 * inch);
const foreplane = box(find("Upper elevator"));
close(foreplane.max.z - foreplane.min.z, 12 * foot);
close(foreplane.max.x - foreplane.min.x, 30 * inch);
close(box(skids).min.y, 0);
close(box(roller).min.y, -.0972);
close(starboard.position.z - port.position.z, 2 * 61.8125 * inch);
// Recover the two bearing surfaces in a section through the truck.
const soles = [new Box3(), new Box3()];
skids.traverse(o => {
  if (!o.isMesh) return;
  const p = new Vector3();
  for (let i = 0; i < o.geometry.attributes.position.count; i++) {
    o.getVertexPosition(i, p);
    if (Math.abs(p.y) < .00001) soles[Number(p.z > 0)].expandByPoint(p);
  }
});
for (const [i, sole] of soles.entries()) {
  close(sole.getCenter(new Vector3()).z, (2 * i - 1) * 28.5 * inch);
  assert.ok(sole.min.x < 0 && sole.max.x > 0);
}
for (const rotor of [port, starboard]) {
  const blades = box(rotor.getObjectByName("Twisted spruce blades"));
  close(blades.max.y - blades.min.y, 102 * inch);
}

// Recover the areas independently from the mesh. Keep the uncertainty in
// the tip outlines explicit. See docs/wright-airframe.md for discrepancies.
const a = new Vector3(), b = new Vector3(), c = new Vector3();
function projectedArea(mesh, axis) {
  let area = 0;
  const { index } = mesh.geometry;
  for (let i = 0; i < index.count; i += 3) {
    mesh.getVertexPosition(index.getX(i), a);
    mesh.getVertexPosition(index.getX(i + 1), b);
    mesh.getVertexPosition(index.getX(i + 2), c);
    area += Math.abs(b.sub(a).cross(c.sub(a))[axis]) / 2;
  }
  return area / foot ** 2;
}
close((projectedArea(upper, "y") + projectedArea(lower, "y")) / 2, 510, 3.1);
close(projectedArea(find("Upper elevator"), "y") + projectedArea(find("Lower elevator"), "y"), 48, 3.6);
close(projectedArea(find("Port fin"), "z") + projectedArea(find("Starboard fin"), "z"), 20, .74);

// Sweep a conservative cylindrical envelope across the full blade width.
// Intersect triangle edges, including long stay wires which cross the
// propeller plane even though their ends are well clear of it.
function propClearance() {
  let minimum = Infinity;
  const rotor = port.getObjectByName("Twisted spruce blades");
  const blade = box(rotor);
  const radius = Math.hypot(51 * inch, .096);
  const q = new Vector3();
  root.traverse(mesh => {
    if (!mesh.isMesh || mesh.parent === port || mesh.parent === starboard || mesh.isInstancedMesh) return;
    const { index, attributes } = mesh.geometry;
    const count = index?.count ?? attributes.position.count;
    const read = (i, p) => mesh.getVertexPosition(index ? index.getX(i) : i, p).applyMatrix4(mesh.matrixWorld);
    for (let i = 0; i < count; i += 3) {
      for (let j = 0; j < 3; j++) {
        read(i + j, a);
        read(i + (j + 1) % 3, b);
        if (Math.max(a.x,b.x) < blade.min.x || Math.min(a.x,b.x) > blade.max.x) continue;
        const dx = b.x - a.x;
        const k = dx ? (blade.min.x - a.x) / dx : 0;
        const l = dx ? (blade.max.x - a.x) / dx : 1;
        const start = Math.max(0, Math.min(k, l)), end = Math.min(1, Math.max(k, l));
        const dy = b.y - a.y, dz = b.z - a.z;
        for (const { position: centre } of [port, starboard]) {
          const t = ((centre.y-a.y)*dy + (centre.z-a.z)*dz) / (dy*dy + dz*dz || 1);
          q.lerpVectors(a, b, Math.max(start, Math.min(end, t)));
          minimum = Math.min(minimum, Math.hypot(q.y-centre.y, q.z-centre.z) - radius);
        }
      }
    }
  });
  return minimum;
}
const clearance = propClearance();
assert.ok(clearance > .03 && clearance < .06, clearance);

// A positive warp lifts the starboard trailing edge and increases the
// incidence of the port wing. Both decks and the cradle move in phase.
const tip = wing => {
  let index, score = -Infinity;
  const p = wing.geometry.attributes.position;
  for (let i = 0; i < p.count; ++i) {
    const s = p.getZ(i) - p.getX(i);
    if (s > score) { score = s; index = i; }
  }
  return wing.getVertexPosition(index, new Vector3());
};
const before = tip(lower), above = tip(upper);
const chain = find("Crossed port chain"), straight = find("Starboard chain");
assert.ok(chain.count > straight.count);
const pin = chain.instanceMatrix.array.slice(0, 16);
update({ propAngle: .1, warp: .045, elevator: .135, rudder: .12 });
close(crank.rotation.x, .1 * 23 / 8);
close(cam.rotation.x, crank.rotation.x / 2);
close(port.rotation.x, -starboard.rotation.x);
close(starboard.rotation.x, .1 + 4 * Math.PI / 23);
assert.notDeepEqual(chain.instanceMatrix.array.slice(0, 16), pin);
close(cradle.position.z, -.454 + .045);
close(rudders.rotation.y, .12);
close(elevator.rotation.z, .135);
assert.ok(tip(lower).y > before.y + .06);
close(tip(upper).y - above.y, tip(lower).y - before.y);
const bent = tip(lower);
update({ warp: -.045 });
close(tip(lower).y, 2 * before.y - bent.y);

// Contact with rail, launch truck and sand in mission coordinates.
const residuals = [];
function seek(time) {
  const f = wrightFlight(time);
  update(f);
  root.position.y = f.y;
  root.rotation.copy(attitude(f));
  root.updateMatrixWorld();
}
for (const run of trials) {
  for (const t of [run.roll, run.lift - 2, run.lift]) {
    seek(t);
    close(box(roller).min.y, .106, .0002);
    close(box(skids).min.y, .2032);
  }
  seek(run.lift + .02);
  assert.ok(box(roller).min.y > .106);
  let worst = 0;
  for (let i = 0; i <= 50; ++i) {
    seek(run.land + i * .01);
    const bottom = Math.min(box(roller).min.y, box(skids).min.y, box(lower).min.y);
    close(bottom, 0, .0002);
    worst = Math.max(worst, Math.abs(bottom));
    if (i === 0 && run.trial === 3) {
      assert.ok(box(roller).min.y > .2);
      close(box(lower).min.y, 0, .0001);
    }
  }
  residuals.push((worst * 1000).toFixed(4));
  close(box(skids).min.y, 0, .0002);
  assert.ok(box(rudders).min.y > .025);
  assert.ok(box(elevator).min.y > .1);
  close(elevator.position.y, run.trial === 4 ? .694 : 1.022);
}

// Rewind from a collapsed elevator and stopped engine through earlier
// trials. Include the instance transforms and the wing deformation.
function snapshot(t) {
  seek(t);
  return [elevator, rudders, cradle, crank, cam, starboard, port].map(o => o.matrixWorld.toArray())
    .concat([tip(lower).toArray(), ...[chain, straight, find("Timing chain"), inlet, exhaust, rockers].map(o => o.instanceMatrix.array.slice())]);
}
const saved = snapshot(3.7);
snapshot(5162);
snapshot(3915.1);
snapshot(-3);
assert.deepEqual(snapshot(3.7), saved);
console.log(`Wright Flyer dimensions, controls, drive, release and landings passed. Blade clearance ${(1000 * clearance).toFixed(1)} mm.`);
console.log(`Largest sand contact errors in mm by trial — ${residuals.join(", ")}.`);
