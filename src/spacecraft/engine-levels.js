import { artemis2Power } from "./artemis2-power.mjs";
import { artemisPower } from "./artemis-power.mjs";
import { sts31Power } from "./sts31-power.mjs";
import { soyuzPower } from "./soyuz-power.mjs";
import { vostokPower } from "./vostok-power.mjs";
import { sputnikPower } from "./sputnik-power.mjs";
import { apolloPower } from "./apollo-burns.js";
import { falconPower } from "./falcon-flight.js";
import { raptorState } from "./raptors.js";

// A pair of engines at full power reads 100% even if the other engines
// are off. The adjacent nozzle count conveys how many are contributing.
export function engineLevels(power) {
  let lit = 0, thrust = 0;
  for (const value of power) {
    if (value <= 0.001) continue;
    lit++;
    thrust += value;
  }
  return { lit, throttle: lit ? thrust / lit : 0 };
}

// Use simulated nozzle power to estimate each group's planned propellant
// use in equivalent full-power engine seconds.
// This assumes equal flow at full power within a group and excludes reserves.
function integrate(e, powerAt) {
  const keys = Object.keys(powerAt(0));
  function sample(t) {
    const power = powerAt(t);
    const rates = keys.map(key => power[key].reduce((sum, value) => sum + value, 0));
    return { t, rates };
  }

  // Anchor on both sides of each event for early ignitions and sub-second
  // RCS pulses. Refine changes in power, skipping hours of steady coast.
  const times = [...new Set(Object.values(e).flatMap(t => [t - 1, t, t + 1]))].sort((a, b) => a - b);
  const points = [sample(times[0])];
  points[0].used = keys.map(() => 0);
  function append(a, b) {
    const dt = b.t - a.t;
    if (dt > 0.05) {
      const mid = sample((a.t + b.t) / 2);
      if (a.rates.some((rate, i) =>
        (dt > 1 && rate !== b.rates[i]) || Math.abs(rate + b.rates[i] - 2 * mid.rates[i]) > 0.001,
      )) {
        append(a, mid);
        append(mid, b);
        return;
      }
    }
    b.used = a.used.map((used, i) => used + dt * (a.rates[i] + b.rates[i]) / 2);
    points.push(b);
  }
  for (let i = 1; i < times.length; i++) append(points.at(-1), sample(times[i]));
  const total = points.at(-1).used;
  return (key, t) => {
    // Absolute time makes the result independent of frame rate and seeks.
    let lo = 0, hi = points.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (points[mid].t <= t) lo = mid;
      else hi = mid;
    }
    const a = points[lo], b = points[hi], i = keys.indexOf(key);
    const used = a.used[i] + (b.used[i] - a.used[i]) * (t - a.t) / (b.t - a.t);
    // A failed soft-landing bank never uses its charge.
    return total[i] ? 1 - used / total[i] : 1;
  };
}

// The replays have distinct engine banks. Event maps can be rebuilt
// on every frame, so cache by vehicle layout rather than object identity.
const budgets = new Map();
export function fuelBudget({ engines, e, planned, fuel }) {
  // These aircraft carry their own reconstructed fuel budgets, including
  // the Blackbird’s mid-flight refuelling.
  if (engines.j58 || engines.j5) return () => fuel;
  const vehicle = engines.ssme ? "discovery" : engines.cmRcs ? "sls2" : engines.rs25 ? "sls" : engines.rd0110 ? (planned ? "soyuz-planned" : "soyuz") : engines.rd0109 ? "vostok" : engines.rd107 ? "sputnik" : engines.booster ? "starship" : engines.lander ? "heavy" : engines.core ? "falcon" : "apollo";
  if (!budgets.has(vehicle)) {
    const powerAt = t =>
      engines.ssme ? sts31Power(t) : engines.cmRcs ? artemis2Power(t) : engines.rs25 ? artemisPower(t) : engines.rd0110 ? soyuzPower(t, e) : engines.rd0109 ? vostokPower(t) : engines.rd107 ? sputnikPower(t) : engines.booster ? raptorState(t, e) : engines.core ? falconPower({ t, e }) : apolloPower(t);
    budgets.set(vehicle, integrate(e, powerAt));
  }
  return budgets.get(vehicle);
}
