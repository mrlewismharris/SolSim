import { MathUtils as M } from "three";
import { events as e } from "./sts31-events.mjs";

// NSTS-08207, table I. Command offsets within a bank are recorded.
// Ramps are reconstructed. 100% on the gauge means the flight maximum
// (104% of rated power). Order is SSME 1, 2, 3, left/right SRB and OMS.
const ramp = M.smoothstep;
export function sts31Power(t) {
  function main(start, power, reduce, throttle, full, limit) {
    const level = 100 + 4 * ramp(t, power, power + 1)
      - 7 * ramp(t, reduce, reduce + 2)
      - 30 * ramp(t, throttle, throttle + 5)
      + 37 * ramp(t, full, full + 6)
      - 39 * ramp(t, limit, e.cutoff);
    return level / 104 * ramp(t, start, start + 4) * (1 - ramp(t, e.cutoff, e.meco));
  }
  function solid(low, end) {
    const peak = .86 + .14 * ramp(t, 0, 20) - .38 * ramp(t, 22, 54)
      + .16 * ramp(t, 55, 74) - .16 * ramp(t, 80, 108);
    return ramp(t, 0, .18) * (peak - .55 * ramp(t, 109, low)) * (1 - ramp(t, low, end));
  }
  const burn = (start, end, rise) =>
    ramp(t, start, start + rise) * (1 - ramp(t, end - rise, end));
  const left = burn(e.oms, e.omsCut - .1, .3) + burn(e.retro, e.retroCut, .3);
  const right = burn(e.oms + .1, e.omsCut, .3) + burn(e.retro, e.retroCut - .2, .3);
  // RCS layout L1A, L2A, L3A, R1A, R2A, R3A, F2F. L3A failed off.
  // Only L1A and F2F are identified as separation cues in table I.
  const trim = burn(e.trim, e.trimCut, .1);
  const aft = trim + burn(e.jet, e.jet + 6, .1) + burn(e.separate, e.separate + 3, .1);
  return {
    ssme: [
      main(-6.333, e.power, e.reduce, e.throttle, e.full, e.limit),
      main(-6.427, 3.973, 18.054, 28.134, 59.175, 448.626),
      main(e.ignite, 3.95, 18.031, 28.111, 59.153, 448.612),
    ],
    srb: [solid(e.left, e.leftCut), solid(e.tail, e.rightCut)],
    oms: [left, right],
    rcs: [aft, trim, 0, aft, trim, 0, burn(e.separate2, e.separate2 + 4, .1)],
  };
}
