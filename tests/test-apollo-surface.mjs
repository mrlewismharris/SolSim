import assert from "node:assert/strict";
import { Group, Raycaster, Vector3, ShaderLib } from "three";
import { intersectModel } from "../src/camera/view-flight.js";
import { apollo11, events as e } from "../src/spacecraft/apollo-events.mjs";
import { apolloOrbit } from "../src/spacecraft/apollo-orbit.js";
import { regolith } from "../src/spacecraft/lunar-regolith.js";
import { tranquilityFloor } from "../src/spacecraft/tranquility.js";
import { lunarReadout } from "../src/ui/lunar-telemetry.mjs";

const moon = new Vector3(333200, 81037, -150862);
const at = (t) => apolloOrbit(apollo11.start + t * 1000, moon).pos.flight;
const stamp = (Date.UTC(1969, 6, 20, 20, 17, 3) - apollo11.start) / 1000;
assert.equal(lunarReadout(at(e.park)), null);
assert.equal(lunarReadout(at(e.entry)), null);
assert.equal(lunarReadout(at(stamp)).altitude, "21.0 m");
assert.deepEqual(lunarReadout(at(e.touch)), {
  altitude: "0.0 m",
  latitude: "0.67416° N",
  longitude: "23.47314° E",
});
assert.equal(lunarReadout(at(e.undock)).altitude, "72.35 mi (116.43 km)");

// Transform flight coordinates back into the fixed frame. The same
// surface point must survive horizontal drift, ascent and reversed seeks.
function anchor(f) {
  const d = f.landingSite.offset;
  return f.point
    .clone()
    .sub(moon)
    .multiplyScalar(1000)
    .addScaledVector(f.forward, d.x)
    .addScaledVector(f.up, d.y)
    .addScaledVector(f.right, d.z);
}
const reference = anchor(at(e.touch));
for (const t of [
  e.touch - 200,
  e.touch - 55.1,
  e.touch - 54.9,
  stamp,
  e.flag,
  e.ascent + 30,
  stamp,
]) {
  const f = at(t);
  assert.ok(anchor(f).distanceTo(reference) < 0.0001);
  assert.ok(Math.abs(f.landingSite.west.dot(f.landingSite.up)) < 1e-9);
}
assert.ok(at(e.touch - 160).landingSite.offset.length() < 1800);
assert.ok(at(e.ascent + 30).landingSite.offset.x < -500);

const terrain = new Group();
regolith(terrain, {
  seed: 19690720,
  clearRadius: 6.4,
  floor: tranquilityFloor,
});
const ground = terrain.children[0];
const { position, uv, normal } = ground.geometry.attributes;
const stride = Math.sqrt(position.count);
let west = 0;
for (let i = 0; i < position.count; i++) {
  const x = position.getX(i),
    z = position.getZ(i),
    y = position.getY(i);
  assert.ok(normal.getY(i) > 0);
  assert.ok(Math.abs((uv.getX(i) - 0.5) * 240 - x) < 0.001);
  assert.ok(Math.abs((0.5 - uv.getY(i)) * 240 - z) < 0.001);
  if (x * x + z * z < 36) assert.ok(Math.abs(y) < 0.002);
  if (Math.hypot(x + 75, z) < 4) west = Math.min(west, y);
  if (i % stride === 0) assert.ok(x < -4050);
}
assert.ok(west < -3 && west > -6);
const hit = intersectModel(
  new Raycaster(new Vector3(0, 10, 0), new Vector3(0, -1, 0)),
  ground,
);
assert.ok(hit && Math.abs(hit.point.y) < 0.002);
const shader = {
  uniforms: {},
  fragmentShader: ShaderLib.lambert.fragmentShader,
};
ground.material.onBeforeCompile(shader);
assert.ok(shader.fragmentShader.includes("diffuseColor.a *="));
assert.ok(shader.uniforms.impactMap.value.isDataTexture);
console.log(
  "Lunar telemetry, fixed landing site, terrain and inspection verified",
);
