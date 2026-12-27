import assert from "node:assert/strict";
import { earthRadius, earthOrbit, orbitPoint, jupiterFlyby } from "../src/ui/orbit-math.mjs";

function near(actual, expected, tolerance = 1e-7) {
  assert.ok(Math.abs(actual - expected) < tolerance, actual + " differs from " + expected);
}

const low = earthOrbit(400, 400);
near(orbitPoint(low, .2).speed, 7.67, .01);
near(low.period / 60, 92.4, .1);
near(earthOrbit(35793, 35793).period, 86164, 1);
for (const height of [400, 12000, 35800]) {
  const orbit = earthOrbit(400, height);
  const nearPoint = orbitPoint(orbit, 0);
  const farPoint = orbitPoint(orbit, .5);
  near(nearPoint.altitude, 400);
  near(farPoint.altitude, height);
  near(farPoint.speed * (height + earthRadius), nearPoint.speed * (400 + earthRadius));
  for (let i = 0; i <= 100; i++) {
    const { x, y } = orbitPoint(orbit, i / 100);
    const c = x / orbit.a + orbit.e, s = y / orbit.b;
    near(c * c + s * s, 1);
    near(Math.sin(Math.atan2(s, c) - orbit.e * s - 2 * Math.PI * i / 100), 0);
  }
}

for (const radii of [1.5, 4, 8]) {
  for (const speed of [8, 16, 35]) {
    const gain = jupiterFlyby(true, radii, speed);
    const loss = jupiterFlyby(false, radii, speed);
    assert.ok(gain.after > gain.before && loss.after < loss.before);
    near(gain.after ** 2 - gain.before ** 2, loss.before ** 2 - loss.after ** 2);
    near(Math.hypot(...gain.position(0)), radii);
    assert.ok(gain.position(0)[0] < 0 && loss.position(0)[0] > 0);
    const asymptote = Math.acos(-1 / gain.e) - 1e-8;
    const [x, y] = gain.position(-asymptote);
    near(x / y, 0);
    const [u, v] = gain.position(asymptote);
    near(Math.atan2(u, v), gain.turn);
  }
}
assert.ok(jupiterFlyby(true, 2, 16).turn > jupiterFlyby(true, 4, 16).turn);
assert.ok(jupiterFlyby(true, 4, 16).turn > jupiterFlyby(true, 4, 32).turn);
