import assert from "node:assert/strict";
import { distance, speedPerHour, speedPerSecond, surfaceSpeedParts, useSurfaceSpeed } from "../src/ui/units.mjs";

assert.equal(distance(384400), "238,855 mi (384,400 km)");
assert.equal(distance(1.5, 1), "0.9 mi (1.5 km)");
assert.equal(distance(400, 2), "248.55 mi (400.00 km)");
assert.equal(distance(0), "0 mi (0 km)");
assert.equal(speedPerHour(27600), "17,150 mph (27,600 km/h)");
assert.equal(speedPerSecond(7.69), "4.78 mi/s (7.69 km/s)");
assert.deepEqual(surfaceSpeedParts(0.000007), ["0.023", "ft/s", "(0.007 m/s)"]);
assert.deepEqual(surfaceSpeedParts(0.04417), ["144.91", "ft/s", "(44.17 m/s)"]);
assert.equal(surfaceSpeedParts(0).join(" "), "0.000 ft/s (0.000 m/s)");
const crawler = { speed: 5.63 / ((7 * 60 + 16) * 60) };
assert.ok(useSurfaceSpeed(crawler));
assert.equal(surfaceSpeedParts(crawler.speed).join(" "), "0.706 ft/s (0.215 m/s)");
assert.ok(useSurfaceSpeed({ speed: 0, landingMotion: {}, altitude: 0 }));
assert.equal(useSurfaceSpeed({ speed: 0 }), false);
assert.equal(useSurfaceSpeed({ speed: 1.62 }), false);
assert.equal(useSurfaceSpeed(), false);
// Round from the original measurement, even when the km reading rounds up.
assert.equal(distance(5.6), "3 mi (6 km)");
