import { MathUtils } from "three";
import { events } from "./artemis-events.mjs";

// Belair et al., table 1. Translational burns only. Times in seconds.
// Each row drives both the hardware and the planned-use fuel integral.
export const artemisBurns = [
  ["uss", "aux", 10.5], ["otc1", "oms", 30.5], ["otc2", "orionRcs", 8.6],
  ["otc3", "aux", 5.5], ["otc4", "orionRcs", 7.5], ["opf", "oms", 149.6],
  ["otc5", "aux", 5.6], ["otc6", "aux", 15.2], ["dri", "oms", 87.9],
  ["om1", "orionRcs", 1.23], ["om3", "aux", 94.9], ["drd", "oms", 105.1],
  ["rtc1", "orionRcs", 4.8], ["rtc2", "orionRcs", 17], ["rtc3", "orionRcs", 21.92],
  ["rpf", "oms", 207.1], ["rtc4", "orionRcs", 5], ["rtc5", "aux", 7.2],
  ["rtc6", "orionRcs", 8.4],
].map(([key, bank, duration]) => ({ key, bank, start: events[key], end: events[key] + duration }));

const { smoothstep } = MathUtils;
export function artemisPower(t) {
  return slsPower(t, events, artemisBurns);
}

// Both Block 1 flights share the ascent engine layout. Only Artemis I
// uses the second RL10 firing for translunar injection.
export function slsPower(t, e, burns) {
  const ramp = (a, b) => smoothstep(t, a, b);
  const burning = (a, b) => ramp(a, a + .12) * (1 - ramp(b - .1, b));
  // Relative to the flown 109% rating. JANNAF 2024 reports 100% for
  // max Q and 85% for separation bolt load relief. Ramps are estimated.
  const rating = 100 + 9 * ramp(-1, 0) - 9 * (ramp(42, 58) - ramp(77, 94))
    - 24 * (ramp(116, 125) - ramp(e.boosters + 1, e.boosters + 7));
  const thrust = rating / 109 * (1 - ramp(e.meco, e.meco + .7));
  const solid = ramp(0, .23) * (1 - .31 * ramp(38, 59) + .15 * ramp(74, 90))
    * (1 - ramp(e.boosterCut - 9, e.boosters));
  const power = {
    rs25: [0, .12, .24, .36].map(dt => thrust * ramp(e.ignite + dt, -2 + dt)),
    srb: [solid, solid],
    icps: [burning(e.raise, e.raiseEnd) + burning(e.apogee ?? e.tli, e.apogeeEnd ?? e.cutoff)],
    oms: [0], aux: Array(8).fill(0), orionRcs: Array(24).fill(0),
  };
  if (e.cmRaise != null) {
    power.cmRcs = Array(12).fill(0);
    power.icps[0] += burning(e.disposal, e.disposal + 2);
  }
  const burn = burns.find(b => t >= b.start && t < b.end);
  if (burn) {
    const { bank, start, end } = burn;
    // Representative axial quartet. The individual valve sequence and
    // independent attitude-control pulses are outside the flight log.
    power[bank].fill(burning(start, end), 0, bank === "orionRcs" || bank === "cmRcs" ? 4 : power[bank].length);
  }
  return power;
}
