import assert from "node:assert/strict";
import * as T from "three";
import { bootDust, createTrail } from "../src/spacecraft/apollo-trail.js";

const steps = [
  { t: 1, x: 5, z: -1, yaw: 0 },
  { t: 2, x: 5, z: -1, yaw: Math.PI / 2 },
  { t: 2, x: -55, z: -9, yaw: Math.PI / 2 },
  { t: 2, x: 16.7, z: 18.35, yaw: 0 },
  { t: 3, x: 23, z: 20, yaw: 1 },
  { t: 4, x: 30, z: 15, yaw: 0 },
];
const { map, update, clearance } = createTrail(steps);
assert.equal(map.format, T.RedFormat);
assert.equal(map.minFilter, T.LinearMipmapLinearFilter);
assert.ok(map.generateMipmaps);
const { width, height, data } = map.image;
function sample(x, z) {
  const uv = map.transformUv(new T.Vector2(.5 + x / 240, .5 - z / 240));
  const row = Math.min(height - 1, Math.floor(uv.y * height));
  const col = Math.min(width - 1, Math.floor(uv.x * width));
  return data[row * width + col];
}
assert.equal(clearance(-55, -9), -.22);
assert.ok(Math.abs(clearance(4.4, -1) - .38) < 1e-8);
assert.ok(clearance(0, 0) > 1);
assert.equal(sample(5, -1), 255);
update(1);
assert.ok(sample(5, -1) < 210);
assert.ok(sample(5, -1.13) < 240);
assert.equal(sample(5.13, -1), 255);
assert.notEqual(sample(5, -.92), sample(5, -.94), "ribs vary across the sole");
const first = data.slice();
const version = map.version;
update(1.9);
assert.equal(map.version, version, "no upload between footfalls");
update(2);
assert.ok(sample(5.13, -1) < 240);
assert.ok(sample(-55.13, -9) < 240, "simultaneous steps and distant traverse");
assert.equal(sample(-55, -9.13), 255);
assert.ok(sample(16.7, 18.35) < 240, "the trail reaches the TV tripod");
const crossed = data.slice();
update(3);
assert.ok(sample(22.97, 19.97) < 255);
assert.equal(sample(25, 21), 255, "no streak outside the map");
const edgeVersion = map.version;
update(4);
assert.equal(map.version, edgeVersion, "off-map contact needs no upload");
update(1);
assert.deepEqual(data, first, "rewind restores the earlier print under a crossing");
update(0);
assert.ok(data.every(value => value === 255));
update(2);
assert.deepEqual(data, crossed, "direct seek matches continuous playback");

const surface = new T.Group();
const dust = bootDust(surface, [{ t: 3, kick: 1, x: 5, z: -1, yaw: 0 }], () => 0);
const spray = surface.children[0];
dust(3.24, 1);
assert.ok(spray.visible && spray.geometry.drawRange.count > 0);
const grains = spray.geometry.attributes.position.array.slice(0, 3 * spray.geometry.drawRange.count);
dust(3.04, 1);
dust(3.24, 1);
assert.deepEqual(spray.geometry.attributes.position.array.slice(0, grains.length), grains);
dust(3.9, 1);
assert.equal(spray.visible, false);
dust(2.99, 0);
assert.equal(spray.visible, false);
console.log("Apollo EVA bootprints, ground UVs, rock clearance, crossings, dust and rewind passed");
