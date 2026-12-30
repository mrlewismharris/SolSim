import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Box3, FileLoader, Group, Raycaster, Texture, TextureLoader, Vector3 } from "three";
import { events as e, grade, sputnik1, trenchFloor } from "../src/spacecraft/sputnik-events.mjs";
import { padRotation, sputnikPose } from "../src/camera/sputnik-broadcast.mjs";
import { sputnikOrbit } from "../src/spacecraft/sputnik-orbit.js";
import { aralSea, sputnikAtlas } from "../src/rendering/sputnik-atlas.js";
import { createSputnikSite } from "../src/spacecraft/sputnik-site.js";
import { steppeMap, steppeVisibility } from "../src/spacecraft/sputnik-ground.js";

// The globe, mirror and track maps share a closed shoreline. Its winding
// selects the lake on the D3 sphere, and the size excludes the modern remnant.
const [coast] = aralSea.coordinates;
assert.deepEqual(coast[0], coast.at(-1));
const rad = Math.PI / 180;
let area = 0;
for (let i = 1; i < coast.length; i++) {
  const [lon, lat] = coast[i], [prevLon, prevLat] = coast[i - 1];
  assert(lon > 58 && lon < 62 && lat > 43 && lat < 47);
  area += (lon - prevLon) * rad * (Math.sin(lat * rad) + Math.sin(prevLat * rad)) / 2;
}
assert(Math.abs(area * 6371 ** 2 - 67500) < 100);

// Exercise the real draw meshes, including the DEM. Stub the browser-only
// canvas and image decoding while checking the actual bundled assets.
const asset = (path) => readFileSync(new URL("../public" + path, import.meta.url));
const world = new Group();
const imageLoader = TextureLoader.prototype.load;
const fileLoader = FileLoader.prototype.load;
let pad;
try {
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({ fillRect() {}, createRadialGradient: () => ({ addColorStop() {} }) }),
    }),
  };
  TextureLoader.prototype.load = (path) => {
    assert.ok(asset(path).length > 10000);
    return new Texture();
  };
  FileLoader.prototype.load = (path, done) => {
    const bytes = asset(path);
    assert.equal(bytes.length, 255 ** 2);
    done(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
  };
  pad = createSputnikSite(world);
  const rings = [];
  const insideMask = (x, y) => assert(x >= 0 && x <= 512 && y >= 2304 && y <= 2816);
  globalThis.document.createElement = () => ({
    getContext: () => ({
      drawImage: (img, ...rect) => assert.deepEqual(rect, [0, 0, 2304, 2304]),
      beginPath() {},
      moveTo(x, y) { insideMask(x, y); rings.push([x, y]); },
      lineTo: insideMask, closePath() {},
      fill: rule => assert.equal(rule, "evenodd"),
    }),
  });
  const atlas = sputnikAtlas({
    load(path, done) {
      const texture = new TextureLoader().load(path);
      done(texture);
      return texture;
    },
  });
  assert.equal(atlas.image.height, 2816);
  assert.equal(rings.length, 4, "shoreline and three islands");
} finally {
  TextureLoader.prototype.load = imageLoader;
  FileLoader.prototype.load = fileLoader;
  delete globalThis.document;
}

const arms = world.getObjectsByProperty("name", "Tulip support arm");
const forks = world.getObjectsByProperty("name", "Lower guide");
const couplings = world.getObjectsByProperty("name", "Air and cold connectors");
const towers = world.getObjectsByProperty("name", "Access tower");
const cable = world.getObjectByName("Cable mast");
const terrain = world.children[0].children.find((child) => child.material?.map === steppeMap());
assert.equal(arms.length, 4);
assert.equal(forks.length, 4);
assert.equal(couplings.length, 4);
assert.equal(towers.length, 2);
assert.equal(world.getObjectsByProperty("isSpotLight", true).length, 3);
const geometry = terrain.geometry;
assert.equal(terrain.material.depthWrite, true);
assert.ok(terrain.material.alphaTest > 0);
geometry.computeBoundingBox();
assert.ok(geometry.boundingBox.min.y < -20 && geometry.boundingBox.max.y > 4);
const { position, normal, uv } = geometry.attributes;
assert.ok(geometry.index.array instanceof Uint16Array);
assert.equal(geometry.index.count, 6 * (254 ** 2 - 16 ** 2));
const index = (east, south) => (127 + south) * 255 + 127 + east;
assert.equal(position.getX(index(112, 0)), 3500);
assert.equal(position.getZ(index(0, -1)), -31.25);
assert.equal(position.getX(index(127, 0)), 14000);
for (let s = -8; s <= 8; s++) {
  for (const end of [-8, 8]) {
    assert.ok(position.getY(index(s, end)) === 0 && position.getY(index(end, s)) === 0);
  }
}
// Heights and north-up texture samples must stay registered when the
// spacing increases beyond the central 7 km.
for (const k of [index(-32, 0), index(41, -15), index(119, -124)]) {
  assert.ok(Math.abs(uv.getX(k) - ((sputnik1.lon - 63.1615) / 0.3614 + position.getX(k) / 28000)) < 1e-6);
  assert.ok(Math.abs(uv.getY(k) - ((sputnik1.lat - 45.794) / 0.252 - position.getZ(k) / 28000)) < 1e-6);
  assert.ok(normal.getY(k) > 0.9 && Math.hypot(normal.getX(k), normal.getZ(k)) > 0);
}
assert.ok(Math.abs(position.getY(index(-32, 0)) + 4.13) < 0.01);
assert.ok(Math.abs(position.getY(index(0, -32)) + 11.51) < 0.01);
const seek = (t, height = 0) => {
  pad.update(t, height);
  world.updateMatrixWorld();
};
seek(e.pad);
const deck = world.getObjectByName("Tyuratam · Site 1/5");
const trench = world.getObjectByName("Flame trench");
assert.equal(new Box3().setFromObject(trench).min.y, trenchFloor);
assert.equal(grade - trenchFloor, 41);
// Exactly one exposed surface on the shoulders of the bridge. Previously
// a backing block was coplanar with the slab and flickered in the aerial.
const down = new Vector3(0, -1, 0);
for (const s of [-1, 1]) {
  const ray = new Raycaster(new Vector3(5.42, grade + 1, s * 14.21), down);
  const hits = ray.intersectObject(deck).filter(({ distance }) => Math.abs(distance - 1) < 0.001);
  assert.equal(hits.length, 1);
}
// The lined bed and both earthen banks meet continuously along the duct.
for (const x of [24, 62, 100, 179, 194]) {
  const rim = x < 186 ? 73 - ((x - 19) * 54) / 167 : 205 - x;
  for (const s of [-1, 1]) {
    const heights = [0, 0.5, 0.99, 1.01].map((u) => {
      const ray = new Raycaster(new Vector3(x, grade, s * u * rim), down);
      const [hit] = ray.intersectObjects([terrain, trench]);
      assert.ok(hit && hit.point.y >= trenchFloor && hit.point.y <= grade);
      return hit.point.y;
    });
    assert.ok(heights[0] <= heights[1] && heights[1] < heights[2] && heights[2] <= heights[3]);
    assert.ok(heights[3] - heights[2] < 1);
  }
}
// Verify the physical launch attitude, not just four right angles. Block
// B's local +Z must lie exactly on the first guide and load-bearing arm.
const at = (t) => sputnikOrbit(new Date(sputnik1.start + t * 1000)).pos.flight;
const pose = sputnikPose(at(e.pad), at(e.deploy));
const downrange = new Vector3(0, 0, 1).applyQuaternion(pose.rotation).applyQuaternion(padRotation.clone().invert());
assert.ok(Math.abs((Math.atan2(downrange.x, -downrange.z) * 180) / Math.PI - sputnik1.heading) < 1e-5);
for (const [i, arm] of arms.entries()) {
  const tip = arm.localToWorld(new Vector3(-5.1, 8.8, 0));
  assert.ok(Math.abs(Math.hypot(tip.x, tip.z) - 2.1) < 1e-6);
  assert.equal(tip.y, 18);
  const axis = downrange.clone().applyAxisAngle(new Vector3(0, 1, 0), (i * Math.PI) / 2);
  assert.ok(tip.setY(0).normalize().distanceTo(axis) < 1e-6);
  assert.ok(forks[i].getWorldPosition(new Vector3()).setY(0).normalize().distanceTo(axis) < 1e-6);
  // The rollers flank the fin at the same height as the guide shoes
  // on the engine skirt. The connector block reaches the same skirt.
  const centre = axis.clone().multiplyScalar(2.78);
  for (const s of [-1, 1]) {
    const roller = forks[i].localToWorld(new Vector3(-1.79, -1.92, s * 0.36));
    assert.ok(Math.abs(roller.y - 2.83) < 1e-6);
    assert.ok(Math.abs(roller.setY(0).distanceTo(centre) - 1.34) < 0.084);
  }
  const block = couplings[i].localToWorld(new Vector3(-2.04, -2.43, -0.1));
  assert.ok(Math.abs(block.setY(0).distanceTo(centre) - 1.33) < 0.09);
}
assert.ok(towers.every((tower) => new Box3().setFromObject(tower).max.y > 26));
seek(e.ignite);
assert.ok(towers.every((tower) => new Box3().setFromObject(tower, true).max.y < 17));
assert.ok(!arms.some((arm) => arm.rotation.z));
assert.ok(!cable.rotation.z);
seek(e.second);
assert.ok(couplings.every((c) => c.rotation.z === 0));
seek(e.lift);
assert.ok(cable.rotation.z < -1.2);
assert.ok(couplings.every((c) => c.rotation.z > 0));
assert.ok(forks.every((g) => g.rotation.z === 0));
assert.ok(!arms.some((arm) => arm.rotation.z));
// Cameras below the apron have a clear line to every engine group.
for (const dx of [-2, 2])
  for (const dz of [-2, 2]) {
    const ray = new Raycaster(new Vector3(dx, 0, dz), new Vector3(0, -1, 0));
    const [floor] = ray.intersectObject(deck);
    assert.ok(floor.distance > 26 && floor.distance < 34);
  }
seek(0.04);
assert.ok(forks.every((g) => g.rotation.z > 0));
assert.ok(arms.every((a) => a.rotation.z === 0));
seek(1);
const releasing = arms.map((arm) => arm.matrixWorld.clone());
seek(4);
for (const arm of arms) {
  assert.ok(arm.rotation.z < -0.6 && arm.rotation.z > -0.7);
  assert.ok(new Box3().setFromObject(arm, true).min.y > grade);
}
const [yard, infill] = terrain.children;
assert.equal(infill.visible, false);
seek(30, 1900);
assert.ok(yard.visible && infill.visible && trench.parent.visible);
assert.equal(infill.material.opacity, 0.5);
assert.equal(yard.material.opacity, 1);
seek(32, 2800);
assert.equal(deck.visible, true);
assert.equal(trench.parent.visible, false);
assert.equal(yard.visible, false);
assert.equal(infill.material.opacity, 1);
assert.equal(infill.visible, true);
assert.equal(terrain.material.opacity, 1);
assert.equal(steppeVisibility(3000), 1);
seek(42, 5250);
assert.equal(terrain.material.opacity, 0.5);
assert.equal(infill.material.opacity, 0.5);
seek(50, 7500);
assert.equal(steppeVisibility(7500), 0);
assert.equal(deck.visible, false);
seek(1);
assert.equal(deck.visible, true);
assert.equal(trench.parent.visible, true);
assert.equal(infill.visible, false);
assert.ok(arms.every((arm, i) => arm.matrixWorld.equals(releasing[i])));
seek(e.pad);
assert.ok([cable, ...towers, ...arms, ...forks, ...couplings].every((part) => part.rotation.z === 0));
console.log("Sputnik 1 · Site 1/5 geometry and replay passed");
