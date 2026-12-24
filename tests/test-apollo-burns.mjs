import assert from "node:assert/strict";
import { Group, PerspectiveCamera, Vector3 } from "three";
import { createServer } from "vite";
import { columbiaPitch, eaglePitch } from "../src/spacecraft/apollo-descent.mjs";
import { apolloOrbit } from "../src/spacecraft/apollo-orbit.js";
import { apollo11, events as e } from "../src/spacecraft/apollo-events.mjs";

// Use Vite's real GLSL imports without opening a port or a browser.
const loader = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null, ws: false },
  optimizeDeps: { noDiscovery: true },
});
const modules = await Promise.all([
  loader.ssrLoadModule("/src/spacecraft/apollo-exhaust.js"),
  loader.ssrLoadModule("/src/spacecraft/apollo-dust.js"),
]).finally(() => loader.close());
const [{ apolloExhaust, launchNoise }, { lunarDust }] = modules;
const mounts = Object.fromEntries(
  ["first", "second", "third", "sm", "upper", "lower", "capsule"].map((k) => [
    k,
    new Group(),
  ]),
);
const surface = new Group(),
  site = new Group(),
  camera = new PerspectiveCamera();
const noise = { value: launchNoise() };
const jets = apolloExhaust(mounts, noise);
const dust = lunarDust(surface, noise);
const active = (t, height = 1000) => {
  jets({ t, altitude: height / 1000 }, site, camera, new Vector3(1, 0, 0));
  dust(t, height);
  return Object.entries(mounts).flatMap(([key, parent]) =>
    parent.children
      // Heat refraction is one separate volume over the entire cluster.
      .filter((m) => m.visible && m.isMesh && !m.material.defines.HEAT)
      .map((m) => {
        const u = m.material.uniforms;
        assert.ok(u.power.value > 0 && u.power.value <= 1);
        assert.ok(u.extent.value > 0 && u.extent.value <= u.reach.value);
        return {
          key,
          power: u.power.value,
          extent: u.extent.value,
          phase: u.seconds.value,
          direction: new Vector3(0, -1, 0)
            .applyQuaternion(m.quaternion)
            .toArray(),
        };
      }),
  );
};
function check(t, key, count = 1, height) {
  const live = active(t, height);
  assert.deepEqual(
    live.map((m) => m.key),
    Array(count).fill(key),
    String(t),
  );
  return live[0];
}
check(5, "first", 5);
const shimmer = mounts.first.children.find(m => m.material?.defines.HEAT);
assert.ok(shimmer.visible && shimmer.material.uniforms.strength.value > 0);
check(e.centre + 0.2, "first", 4);
check(e.second + 1, "second", 5);
check(e.centre2 + 0.2, "second", 4);
check(e.third + 1, "third");
// A plume should reach the open interstage, then leave only the bell light.
for (const [lower, upper, start] of [
  [mounts.first, mounts.second, e.second],
  [mounts.second, mounts.third, e.third],
]) {
  lower.position.y = -35;
  active(start + 6);
  const light = upper.children.find(o => o.isPointLight);
  assert.ok(light.intensity > 0 && light.distance > 35 && light.color.b > light.color.r);
  const intensity = light.intensity;
  lower.position.y = -90;
  active(start + 12);
  assert.ok(light.distance < 35 && light.intensity < intensity);
  lower.position.y = -35;
  active(start + 6);
  assert.equal(light.intensity, intensity);
  active(start - 0.1);
  assert.equal(light.intensity, 0);
  lower.position.y = 0;
}
const tli = check(e.tli + 30, "third");
for (const start of [e.evade, e.mcc, e.loi, e.circ, e.tei])
  check(start + 1, "sm");
for (const start of [e.rcs, e.sep, e.finalSep, e.homeTrim])
  check(start + 1, "sm", 4);
assert.ok(check(e.sep + 1, "sm", 4).direction[1] > 0.99);
check(e.settle + 1, "upper", 4);
// Compare the rendered plume with motion measured from adjacent positions.
const flightAt = (t) =>
  apolloOrbit(apollo11.start + t * 1000, new Vector3(384400, 0, 0)).pos.flight;
for (const t of [e.undock, e.undock + 201, e.sep + 1, e.sepEnd, e.undock + 201]) {
  assert.equal(eaglePitch(t), Math.PI, "Eagle hatch faces the Moon");
  assert.equal(columbiaPitch(t), 0, "Columbia nose faces Eagle");
  const offset = flightAt(t).columbia.offset;
  if (t <= e.sep) assert.ok(Math.hypot(offset.x, offset.z) < .001);
  if (t > e.undock) assert.ok(offset.y < -12.19);
}
const fromColumbia = apolloOrbit(apollo11.start + (e.undock + 201) * 1000,
  new Vector3(384400, 0, 0), true).pos.flight;
assert.ok(Math.abs(fromColumbia.eagle.offset.y - 12.192) < .001);
assert.ok(flightAt(e.sepEnd).columbia.offset.y < -15, "radial burn opens the gap");
for (const t of [e.doi + 4, e.pdi + 5, e.faceUp, e.approach, e.insert - 10]) {
  const ascent = t >= e.ascent;
  const { direction } = check(t, ascent ? "upper" : "lower");
  const plume = new Vector3(...direction).applyAxisAngle(new Vector3(0, 0, 1), eaglePitch(t));
  const { forward, up } = flightAt(t);
  const travel = flightAt(t + 0.1).point.sub(flightAt(t - 0.1).point).projectOnPlane(up);
  const along = plume.x * forward.dot(travel.normalize());
  assert.ok(ascent ? along < 0 : along > 0, "plume direction at " + t);
}
assert.equal(eaglePitch(e.touch), 0);
assert.equal(eaglePitch(e.ascent), 0);
const high = check(e.fixed + 5, "lower");
assert.ok(check(e.manual + 1, "lower").power < high.power);
assert.ok(check(e.touch, "lower", 1, 0).extent <= 0.43);
assert.ok(surface.children[0].visible);
assert.ok(check(e.ascent + 0.5, "upper", 1, 0.4).extent <= 0.4);
check(e.ascent + 12, "upper");
assert.ok(!surface.children[0].visible);
for (const start of [e.csi, e.trim1, e.trim2])
  assert.ok(check(start + 0.4, "upper", 2).direction[2] < -0.99);
for (const start of [e.cdh, e.tpi, e.brake, e.tpf])
  check(start + 0.5, "upper", 4);
check(e.entry + 100, "capsule");
for (const stop of [
  e.meco,
  e.seco,
  e.parkCut,
  e.tliEnd,
  e.evadeEnd,
  e.loiEnd,
  e.shutdown,
  e.insert,
  e.tpfEnd,
  e.teiEnd,
  e.homeEnd,
  e.drogue,
  e.splash,
])
  assert.deepEqual(active(stop), []);
assert.deepEqual(check(e.tli + 30, "third"), tli);
assert.ok(!surface.children[0].visible);
console.log(
  "Apollo engine mounts, throttle, cutoffs, surface clearance, entry and rewind verified",
);
