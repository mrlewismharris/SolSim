import assert from "node:assert/strict";
import { Vector3 } from "three";
import { missionReading } from "../src/rendering/cinematic-instruments.js";
import { gimbalReading } from "../src/rendering/gimbal.mjs";
import { instrumentTrack } from "../src/rendering/instrument-track.mjs";
import { SampleDate } from "../src/rendering/video-sampling.mjs";
import { apollo11, events } from "../src/spacecraft/apollo-events.mjs";
import { apolloOrbit } from "../src/spacecraft/apollo-orbit.js";
import { missionOrbit, starlink62 } from "../src/spacecraft/missions.js";
import { spiritOrbit } from "../src/spacecraft/spirit-flight.js";
import { spirit } from "../src/spacecraft/spirit-events.mjs";
import { wrightOrbit } from "../src/spacecraft/wright-flight.js";
import { wrightFlyer } from "../src/spacecraft/wright-events.mjs";
import { telemetryValues } from "../src/ui/telemetry-values.mjs";

function frame(mission, t, sample) {
  const date = new Date(mission.start + Math.round(t * 1000));
  return { date, mission, state: sample(date), sample };
}

assert.deepEqual(gimbalReading(null), ["Stationary", ""]);
assert.deepEqual(gimbalReading({ heading: null, pitch: Math.PI / 2 }), ["—", "+90°"]);
assert.deepEqual(gimbalReading({ heading: 2 * Math.PI - .001, pitch: -.2 }), ["000°", "-11°"]);
const satellite = { geo: { latitude: 0, longitude: -Math.PI / 2, height: 400 },
  pos: { velocity: { x: 3, y: 4, z: 0 } } };
assert.deepEqual(telemetryValues(satellite), [
  ["248.5", "mi", "(400.0 km)"], ["3.11", "mi/s", "(5.00 km/s)"], ["0.00°", "N"], ["90.00°", "W"],
]);
const falcon = t => frame(starlink62, t, date => missionOrbit(starlink62, date, 0));
assert.deepEqual(missionReading(falcon(-.125)), { elapsed: "T−00:00:00.125", stage: "Falcon 9" });
assert.equal(missionReading({ ...falcon(-.001), date: new SampleDate(starlink62.start - .25) }).elapsed,
  "T−00:00:00.001");
assert.equal(missionReading(falcon(148)).stage, "Upper stage");
assert.equal(missionReading(falcon(147.999)).stage, "Falcon 9");
assert.equal(missionReading({ ...falcon(0), state: satellite }).stage, "In orbit");

const air = frame(spirit, 41255, spiritOrbit);
assert.equal(telemetryValues(air.state)[1][1], "mph");
const crossing = instrumentTrack(air);
assert.equal(crossing.samples[crossing.middle], air.state.geo);
assert.ok(crossing.region.dx < Math.PI);
const first = frame(wrightFlyer, 3, wrightOrbit), fourth = frame(wrightFlyer, 5120, wrightOrbit);
assert.equal(telemetryValues(first.state)[0][2], "(" + first.state.pos.flight.wright.height.toFixed(2) + " m)");
assert.ok(instrumentTrack(first).region.dy < instrumentTrack(fourth).region.dy);

// After a jump or rewind, retain the active vehicle and sample the Moon
// in its own coordinates. Within a UTC minute the route is reusable.
const moon = new Vector3(380000, 20000, -25000);
let samples = 0;
const at = (t, columbia) => frame(apollo11, t, date => {
  samples++;
  return apolloOrbit(date, moon, columbia);
});
const eagle = at(events.touch + 61, false);
assert.equal(missionReading(eagle).stage, "Eagle · Moon");
const landing = instrumentTrack(eagle);
assert.equal(landing.samples[landing.middle], eagle.state.pos.flight.lunarGeo);
samples = 0;
instrumentTrack(eagle);
assert.equal(samples, 0);
const earlier = instrumentTrack(at(events.touch + 1, false));
assert.equal(samples, 2, "one current state and one new minute of ground track");
const columbia = instrumentTrack(at(events.touch + 1, true));
assert.notDeepEqual(columbia.samples[0], earlier.samples[0]);
console.log("Cinematic instrument units, stage cuts, aircraft and lunar tracks passed");
