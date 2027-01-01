// Reproduce the early flight checks in docs/artemis-orbit.md. No JSC
// vectors, fitted inclination or numerical gravity model in the coast check.
import { Vector3 as V } from "three";
import { geodeticToEcf } from "satellite.js";
import { apollo11, events as apollo } from "../src/spacecraft/apollo-events.mjs";
import { apolloOrbit } from "../src/spacecraft/apollo-orbit.js";
import { artemis1, events as artemis } from "../src/spacecraft/artemis-events.mjs";
import { artemisOrbit } from "../src/spacecraft/artemis-orbit.js";
import { air, spin } from "../src/spacecraft/earth-flight.js";

const R = 6378.137, mu = 398600.4418, nm = 1.852;
function ellipse(low, high) {
  const a = R + (low + high) / 2, e = (high - low) / (2 * a);
  const n = Math.sqrt(mu / a ** 3);
  return {
    // Ascending branch from perigee. Use negative time for descent.
    age(height) {
      const E = Math.acos((a - R - height) / (a * e));
      return (E - e * Math.sin(E)) / n;
    },
    height(t) {
      const mean = n * t;
      let E = mean;
      for (let j = 0; j < 6; j++) E -= (E - e * Math.sin(E) - mean) / (1 - e * Math.cos(E));
      return a * (1 - e * Math.cos(E)) - R;
    },
    fpa(height) {
      const r = R + height;
      return Math.acos(Math.sqrt(a * (1 - e * e) / (r * (2 - r / a)))) * 180 / Math.PI;
    },
    apogee: Math.PI / n,
  };
}

// Stress the datum and timing assumptions. Sample the last quoted
// half-unit on each insertion measurement and the full 0–31° latitude
// span (up to 6 km geoid correction) at each end independently.
const samples = { arrays: [], tli: [], fpa: [] };
for (const hi of [972.55, 972.65]) for (const lo of [15.85, 15.95]) {
  const first = ellipse(lo * nm, hi * nm);
  for (const h of [87.25 * nm - 6, 87.35 * nm]) for (const d of [-1, 1]) {
    const sincePerigee = first.age(h);
    const apex = 481 + first.apogee - sincePerigee;
    samples.fpa.push(first.fpa(h));
    samples.arrays.push(first.height(sincePerigee + 1089 - 481 + d) + (d > 0 ? 6 : 0));
    // Instantaneous raise at the computed apex. Also sample the log's
    // lower perigee value and a one-minute shift in estimated ignition.
    for (const low of [181, 100 * nm]) {
      const next = ellipse(low, hi * nm);
      samples.tli.push(next.height(next.apogee + 5220 - apex + d * 60) + (d < 0 ? 6 : 0));
    }
  }
}
for (const [name, values] of Object.entries(samples))
  console.log(name, "two-body range", Math.min(...values), Math.max(...values));

const moon = new V(384400, 0, 0); // Ignored during Apollo ascent.
for (const [mission, e, orbit, insertion] of [
  [apollo11, apollo, apolloOrbit, apollo.park],
  [artemis1, artemis, artemisOrbit, artemis.meco],
]) {
  const state = t => orbit(new Date(mission.start + Math.round(t * 1000)), moon);
  const pos = t => new V().copy(geodeticToEcf(state(t).geo));
  const pressure = t => {
    const { altitude, speed } = state(t).pos.flight;
    return .5 * air(altitude) * (1000 * speed) ** 2 / 47.880259;
  };
  let peak = 0, q = 0;
  for (let i = 1; i < (e.boosters ?? e.split) * 100; i++) {
    const value = pressure(i / 100);
    if (value > q) { peak = i / 100; q = value; }
  }
  console.log(mission.title, "peak time and psf", peak, q, "at marker", pressure(e.maxq));
  for (const t of [e.maxq, e.boosters ?? e.split, insertion + .02]) {
    const p = pos(t), fixed = pos(t + .01).sub(pos(t - .01)).multiplyScalar(50);
    const v = fixed.clone().add(new V(0, 0, spin).cross(p));
    const { speed, altitude } = state(t).pos.flight;
    console.log(t, { altitude, speed, fixed: fixed.length(), inertial: v.length(),
      fpa: 90 - p.angleTo(v) * 180 / Math.PI });
  }
}
