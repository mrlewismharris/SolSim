import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Group, Vector3 } from "three";
import { sr71Flight } from "../src/spacecraft/sr71-flight.js";
import { beale } from "../src/spacecraft/sr71-site.mjs";
import { concreteGeometry } from "../src/spacecraft/sr71-terrain-airfield.js";
import { placeTerrain, terrainGrids } from "../src/spacecraft/sr71-terrain.js";
import { events } from "../src/spacecraft/sr71-events.mjs";

const asset = name => readFileSync(new URL("../public/sr71/" + name, import.meta.url));
for (const [name, width, height] of [
  ["california", 5120, 4096], ["local", 3072, 3072],
  ["apron", 3072, 3072], ["edwards", 2048, 2048],
]) {
  const data = asset(name + ".webp");
  assert.equal(data.toString("ascii", 8, 16), "WEBPVP8 ");
  assert.equal(data.readUInt16LE(26), width);
  assert.equal(data.readUInt16LE(28), height);
}
const relief = asset("relief.bin");
assert.equal(relief.length, 2 * (769 ** 2 + 2 * 257 ** 2));
const grids = terrainGrids(relief.buffer.slice(relief.byteOffset, relief.byteOffset + relief.length));

// Every child edge falls on a parent segment, including the four corners.
// Check all 1,462 unique edge vertices rather than sampling selected views.
for (const [level, left, top, ratio] of [[1, 178, 115, 25], [2, 66, 45, 8]]) {
  const parent = grids[level - 1], child = grids[level];
  const width = parent.parameters.widthSegments + 1;
  const { widthSegments: w, heightSegments: h } = child.parameters;
  const vertex = n => new Vector3().fromBufferAttribute(parent.attributes.position, n);
  for (let j = 0; j <= h; ++j) {
    for (let i = 0; i <= w; ++i) {
      if (j && i && j < h && i < w) continue;
      const k = (top + Math.floor(j / ratio)) * width + left + Math.floor(i / ratio);
      const horizontal = !j || j === h;
      const expected = vertex(k).lerp(vertex(k + (horizontal ? 1 : width)),
        ((horizontal ? i : j) % ratio) / ratio);
      const actual = new Vector3().fromBufferAttribute(child.attributes.position, j * (w + 1) + i);
      assert.ok(actual.distanceTo(expected) < .002);
    }
  }
}

// NASA runway survey, Appendix C p. 157. Each end has its own painted half.
const concrete = concreteGeometry();
concrete.computeBoundingBox();
const bounds = concrete.boundingBox.getSize(new Vector3());
assert.ok(Math.abs(2 * bounds.x - 12000 * .3048) < .001);
assert.ok(Math.abs(bounds.z - 300 * .3048) < .001);
assert.ok(Math.abs(bounds.y - (bounds.z / 2 - 3.81) * .01) < .00001);
const up = new Vector3(0, 1, 0);
const bearing = Math.PI / 2 - beale.heading;
const apron = grids[2].attributes.position;
let below = 0;
for (let k = 0; k < apron.count; k++) {
  const p = new Vector3().fromBufferAttribute(apron, k).applyAxisAngle(up, -bearing);
  if (p.x >= 0 && p.x <= beale.length && Math.abs(p.z) <= beale.width / 2) {
    assert.ok(p.y < -bounds.y);
    below++;
  }
}
assert.ok(below > 400);

// Independent modern FAA coordinates of the opposite threshold. Use
// horizontal error because the runway profile is deliberately levelled.
const field = new Group();
const runwayPoint = (x, z) => new Vector3(x, 0, z)
  .applyAxisAngle(up, bearing).applyQuaternion(field.quaternion).add(field.position);
const opposite = {
  latitude: (39 + 7.229470 / 60) * Math.PI / 180,
  longitude: -(121 + 25.789365 / 60) * Math.PI / 180,
  altitude: .032035,
};
placeTerrain(field, opposite);
const threshold = runwayPoint(beale.length, 0);
assert.ok(Math.hypot(threshold.x, threshold.z) < .5);

// Controlled comparison with Apollo's Earth radius at the same site.
const sphere = place => new Vector3().setFromSphericalCoords(
  6371000, Math.PI / 2 - place.latitude, Math.PI / 2 + place.longitude,
);
const start = sphere(beale);
const east = up.clone().cross(start).normalize();
const north = start.clone().cross(east).normalize();
const along = north.multiplyScalar(Math.cos(beale.heading)).addScaledVector(east, Math.sin(beale.heading));
const axis = start.clone().cross(along).normalize();
const error = start.applyAxisAngle(axis, beale.length / 6371000).distanceTo(sphere(opposite));
assert.ok(error > 6.33 && error < 6.35);
for (const t of [events.pad, events.roll, events.rotate, 0, events.touch,
  events.chute, events.end, events.pad]) {
  const f = sr71Flight(t);
  placeTerrain(field, f);
  assert.ok(runwayPoint(f.runwayX, 0).distanceTo(new Vector3(0, -f.agl, 0)) < .001);
}
const pass = sr71Flight(events.tower);
placeTerrain(field, pass);
const tower = runwayPoint(beale.towerX, beale.towerZ);
assert.ok(Math.hypot(tower.x, tower.z) < .001);
assert.ok(-tower.y - 46.5 > 60);
console.log("SR-71 terrain, deck, registration and tower clearance passed");
