import assert from "node:assert/strict";
import { Group, Matrix4, PerspectiveCamera, Vector3 } from "three";
import { createServer } from "vite";
import {
  columbiaPitch, eaglePitch, serviceClear, setApolloAttitude,
} from "../src/spacecraft/apollo-descent.mjs";
import { apolloOrbit } from "../src/spacecraft/apollo-orbit.js";
import { apollo11, events as e } from "../src/spacecraft/apollo-events.mjs";
import { tranquilityFloor } from "../src/spacecraft/tranquility.js";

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
const { floor } = tranquilityFloor(() => 0.5);
const dust = lunarDust(surface, noise, floor);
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
// The spray follows Eagle over the crater rim, down to the pads, through
// liftoff and on rewind. Every ground vertex within the fan must be present.
const fan = surface.children[0].children[0];
const ground = floor.getAttribute("position");
assert.equal(fan.geometry.getAttribute("position"), ground);
assert.ok(fan.geometry.index.count < floor.index.count / 8);
const covered = new Set(fan.geometry.index.array);
for (const t of [e.dust + 1, e.dust + 14, e.touch, e.ascent + 1, e.dust + 1]) {
  const { landingSite: { offset, west, up }, altitude } = flightAt(t);
  surface.position.copy(offset);
  const north = new Vector3().crossVectors(west, up);
  surface.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(west, up, north));
  dust(t, altitude * 1000);
  const origin = fan.material.uniforms.origin.value;
  assert.ok(origin.clone().applyQuaternion(surface.quaternion).add(offset).length() < 1e-8);
  for (let i = 0; i < ground.count; ++i) {
    const x = ground.getX(i) - origin.x, z = ground.getZ(i) - origin.z;
    if (x * x + z * z < 22 * 22) assert.ok(covered.has(i));
  }
}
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

// The incoming orbit must meet the integrated braking arc without a jump
// in position, velocity or attitude, including during a backwards seek.
const ignition = flightAt(e.pdi);
assert.ok(Math.abs(ignition.landingMotion.along - 480) < 5);
for (const dt of [-0.05, 0.05]) {
  const velocity = flightAt(e.pdi + dt).point.sub(ignition.point).divideScalar(dt);
  assert.ok(velocity.distanceTo(ignition.forward.clone().multiplyScalar(ignition.speed)) < 0.001);
}
for (let t = e.pdi; t <= e.touch; t += 0.1)
  assert.ok(Math.abs(eaglePitch(t) - eaglePitch(t - 0.1)) < 0.005, "smooth pitch at " + t);

// Check the actual descent nozzle against horizontal motion. The face-up
// roll leaves the engine braking, and P64 starts well short of vertical.
const vehicle = new Group();
function aftTilt(t) {
  setApolloAttitude(vehicle, flightAt(t));
  const plume = new Vector3(...check(t, "lower").direction).applyQuaternion(vehicle.quaternion);
  return Math.atan2(plume.x, -plume.y) * 180 / Math.PI;
}
const gate = flightAt(e.approach).landingMotion;
assert.ok(Math.abs(gate.along - 8) < 0.5 && Math.abs(gate.forward - 0.152) < 0.005);
assert.ok(aftTilt(e.faceUp) > 70);
assert.ok(Math.abs(aftTilt(e.approach) - 54) < 2);
assert.ok(Math.abs(aftTilt(e.approach + 6) - 46) < 2);
// Lighter braking over West Crater, then a second pitch back to slow down.
const crossing = e.manual + 6, braking = e.manual + 36;
assert.ok(Math.abs(aftTilt(crossing) - 6) < 1);
assert.ok(Math.abs(aftTilt(braking) - 15) < 2);
for (const t of [crossing, braking, e.dust + 4, e.touch - 24, e.touch - 11, braking]) {
  const before = flightAt(t - 1).landingMotion, after = flightAt(t + 1).landingMotion;
  const deceleration = (before.forward - after.forward) * 500; // m/s²
  const expected = Math.atan2(deceleration, 1.62) * 180 / Math.PI;
  assert.ok(Math.abs(aftTilt(t) - expected) < 1, "thrust follows braking at " + t);
}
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

// Compare both physical axes to motion in the rotating Earth frame, including
// the northward crossing of the Pacific and the vertical part of the descent.
function entryAxes(t, heating = true) {
  const flight = flightAt(t);
  setApolloAttitude(vehicle, flight);
  const worldAxis = (axis) => {
    const { x, y, z } = axis.applyQuaternion(vehicle.quaternion);
    return flight.forward.clone().multiplyScalar(x)
      .addScaledVector(flight.up, y).addScaledVector(flight.right, z);
  };
  const travel = flightAt(t + 0.1).point.sub(flightAt(t - 0.1).point).normalize();
  const shield = worldAxis(new Vector3(0, -1, 0));
  assert.ok(shield.dot(travel) > 0.999, "heat shield leads at " + t);
  if (heating) {
    const wake = worldAxis(new Vector3(...check(t, "capsule").direction));
    assert.ok(wake.dot(travel) < -0.999, "plasma trails at " + t);
  } else assert.deepEqual(active(t), []);
  return vehicle.quaternion.clone();
}
const peak = entryAxes(e.entry + 100);
for (const t of [e.entry + 290, e.entry + 20, e.entry + 150]) entryAxes(t);
entryAxes(e.drogue - 20, false);
for (const t of [e.drogue, e.mains, e.splash, e.upright, e.touch]) {
  setApolloAttitude(vehicle, flightAt(t));
  assert.ok(vehicle.quaternion.w > 0.99999, "upright after seeking to " + t);
  assert.deepEqual(entryAxes(e.entry + 100), peak);
}
for (const t of [serviceClear, e.drogue]) {
  setApolloAttitude(vehicle, flightAt(t - 0.01));
  const before = vehicle.quaternion.clone();
  setApolloAttitude(vehicle, flightAt(t + 0.01));
  assert.ok(vehicle.quaternion.angleTo(before) < 0.001, "smooth turn at " + t);
}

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
