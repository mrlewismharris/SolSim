import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Box3, FileLoader, Group, Raycaster, Texture, TextureLoader, Vector3 } from "three";
import { missionNear } from "../src/camera/mission-depth.js";
import { padRotation } from "../src/camera/sputnik-broadcast.mjs";
import { grade, trenchFloor } from "../src/spacecraft/sputnik-events.mjs";
import { followVostok, vostokFrame, vostokPose } from "../src/camera/vostok-broadcast.mjs";
import { events as e, vostok1 } from "../src/spacecraft/vostok-events.mjs";
import { vostokOrbit } from "../src/spacecraft/vostok-orbit.js";
import { createRecoverySite, createVostokSite } from "../src/spacecraft/vostok-site.js";
import { createVostokVehicle } from "../src/spacecraft/vostok-vehicle.js";

const pad = new Group(), world = new Group(), craft = new Group();
world.add(craft);
const textures = TextureLoader.prototype.load, files = FileLoader.prototype.load;
let site, vehicle;
try {
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({ fillRect() {}, fillText() {}, createRadialGradient: () => ({ addColorStop() {} }) }),
    }),
  };
  TextureLoader.prototype.load = () => new Texture();
  FileLoader.prototype.load = (path, done) => {
    const data = readFileSync(new URL("../public" + path, import.meta.url));
    done(data.buffer.slice(data.byteOffset, data.byteOffset + data.length));
  };
  site = createVostokSite(pad);
  vehicle = createVostokVehicle(craft);
} finally {
  TextureLoader.prototype.load = textures;
  FileLoader.prototype.load = files;
  delete globalThis.document;
}
const nearby = (a, b, tolerance = 1e-5) => assert(Math.abs(a - b) < tolerance, a + " vs " + b);
const at = (t, view = "") => {
  const state = vostokOrbit(vostok1.start + Math.round(1000 * t));
  const f = followVostok(state, view).pos.flight;
  f.pose = vostokPose(f);
  return f;
};
const seek = (t, height = 0) => {
  site.update(t, height);
  pad.updateMatrixWorld();
};
const bounds = o => new Box3().setFromObject(o, true);
const lift = pad.getObjectByName("Access lift");
const car = pad.getObjectByName("Vostok transporter-erector");
const net = pad.getObjectByName("Emergency net");
const cable = pad.getObjectByName("Cable mast");
const arms = pad.getObjectsByProperty("name", "Tulip support arm");
const guides = pad.getObjectsByProperty("name", "Lower guide");
const towers = pad.getObjectsByProperty("name", "Access tower");

seek(e.pad);
assert.equal(arms.length, 4);
assert.equal(guides.length, 4);
assert.equal(towers.length, 2);
assert.equal(pad.getObjectsByProperty("isSpotLight", true).length, 0);
pad.traverse(o => {
  const label = o.userData.inspection;
  if (label) assert.match(label.facts, /^Vostok 1/);
});
nearby(bounds(pad.getObjectByName("Flame trench")).min.y, trenchFloor);
nearby(bounds(car).min.y, grade + .102);
nearby(bounds(lift).min.y, 32.89);
const local = padRotation.clone().invert();
const direction = (x, z) => new Vector3(x, 0, z).normalize()
  .applyQuaternion(at(0).pose.rotation).applyQuaternion(local);
const axis = direction(0, 1);
nearby(Math.atan2(axis.x, -axis.z) * 180 / Math.PI, 34 + 37 / 60 + 59.2 / 3600);
for (const [i, arm] of arms.entries()) {
  const tip = arm.localToWorld(new Vector3(-5.1, 8.8));
  const aim = axis.clone().applyAxisAngle(new Vector3(0, 1, 0), i * Math.PI / 2);
  nearby(tip.y, 18);
  nearby(tip.setY(0).distanceTo(aim.clone().multiplyScalar(2.1)), 0);
  nearby(guides[i].getWorldPosition(new Vector3()).setY(0).normalize().distanceTo(aim), 0);
}
const escape = direction(-1, 1);
assert(escape.x > .95);
const down = new Vector3(0, -1, 0);
const netHit = new Raycaster(escape.clone().multiplyScalar(30).setY(12), down).intersectObject(net)[0];
assert(netHit && netHit.point.y > grade && netHit.point.y < 8.1);
// Transform the real broadcast lenses back into the pad frame. Sample
// the stack only as far as its surface, where the tulip shoes touch it.
const sightline = (id, t, height) => {
  const f = at(t);
  const frame = vostokFrame(id, f, 16 / 9);
  const eye = frame.position.sub(f.pose.pad).applyQuaternion(local);
  const target = height === undefined
    ? frame.target.sub(f.pose.pad).applyQuaternion(local) : new Vector3(0, height, 0);
  const sight = target.sub(eye);
  const far = sight.length() - (height === undefined ? 0 : 1.5);
  return new Raycaster(eye, sight.normalize(), missionNear(frame.range, frame, id), far);
};
const path = sightline("port", e.erector);
for (let i = 0; i <= 60; i++) {
  seek(e.erector + i * 2);
  assert.equal(path.intersectObject(car).length, 0, "Clear hatch sightline");
  // Keep a 1.4 m keep-out cylinder around the 1.35 m shroud. Test
  // actual baked vertices throughout both the slide and the tilt.
  const p = new Vector3();
  car.traverse(o => {
    if (!o.isMesh) return;
    const { position } = o.geometry.attributes;
    for (let j = 0; j < position.count; j++) {
      p.fromBufferAttribute(position, j).applyMatrix4(o.matrixWorld);
      assert(p.x * p.x + p.z * p.z > 1.4 ** 2);
    }
  });
}
seek(e.retract + 54);
assert(bounds(lift).min.y < 9);
seek(e.erectorClear);
assert(bounds(car).max.x < -8);
seek(e.towers);
assert(towers.every(tower => bounds(tower).max.y > 26));
seek(e.mast);
assert(towers.every(tower => bounds(tower).max.y < 17));
nearby(cable.rotation.z, 0);
seek(e.ignite);
assert(cable.rotation.z < -1.28);
const equipment = [...arms, ...towers, ...guides, cable, car];
for (let y = 9; y <= 35; y += 2) {
  const ray = sightline("site", e.ignite, y);
  assert.equal(ray.intersectObjects(equipment).length, 0, "Aerial ignition view at " + y + " m");
}
assert.equal(sightline("engines", e.ignite).intersectObjects(equipment).length, 0);
for (const x of [-2, 2]) for (const z of [-2, 2]) {
  const ray = new Raycaster(new Vector3(x, 0, z), down);
  assert(ray.intersectObject(pad)[0].distance > 26);
}
seek(e.lift);
assert([...arms, ...guides].every(o => !o.rotation.z));
seek(.01);
assert([...arms, ...guides].every(o => o.rotation.z));
seek(.4);
const trusses = arms.map(o => o.matrixWorld.clone());
for (const arm of arms) {
  const degrees = -arm.rotation.z * 180 / Math.PI;
  assert(degrees >= 3.5 && degrees <= 4.1, "NIIP-5 p.59");
}
seek(32, 2000);
assert(car.parent.visible);
const relief = pad.children[0].children.find(o => o.material?.defines?.DAYLIGHT_SITE);
assert(relief && relief.children.every(o => o.material.defines?.DAYLIGHT_SITE));
seek(42, 5400);
assert(!car.parent.visible);
seek(60, 7500);
assert(!car.parent.parent.visible);
seek(.4);
assert(arms.every((arm, i) => arm.matrixWorld.equals(trusses[i])));

const fields = createRecoverySite(world);
const inspect = (t, view) => {
  const f = at(t, view);
  fields.update(f);
  const { rotation, axis, focus, offset } = f.pose;
  craft.quaternion.copy(rotation);
  craft.position.copy(offset).addScaledVector(axis, -focus);
  vehicle.update(t, f);
  world.updateMatrixWorld();
  return f;
};
const ground = world.children.at(-1);
inspect(e.hatch, "seat");
assert.equal(ground.visible, false);
inspect(e.eject + 5, "canopy");
assert.equal(ground.visible, true);
const field = ground.getObjectByName("Smelovka · Volga fields");
assert(field.material.opacity > 0 && field.material.opacity < 1);
assert(field.geometry.index.array instanceof Uint16Array);
for (const view of ["capsule", "canopy"]) {
  for (const t of [e.capsuleLand, e.land, e.end, e.land - .1, e.land]) {
    const f = inspect(t, view);
    const height = (node, reference) => {
      const p = node.getWorldPosition(new Vector3());
      const ray = new Raycaster(p, f.up.clone().negate());
      const hit = ray.intersectObject(field)[0];
      assert(hit);
      nearby(hit.distance, reference, .002);
    };
    height(vehicle.capsule, 1.15);
    if (t >= e.land - 1) height(vehicle.harness, .8 + Math.max(0, e.land - t) * 5);
  }
}
inspect(e.pad);
assert(!ground.visible);
console.log("Vostok 1 · launch site, truss travel and independent ground contact passed");
