import { MathUtils } from "three";
import { events as e } from "./vostok-events.mjs";

const smooth = MathUtils.smoothstep;
export const sideSteering = t => 1 - smooth(t, e.steering, e.steering + .09);

// Trapezoidal TDU burn. The orbit integrator uses this same curve.
export const brakeThrottle = t => Math.max(0, Math.min(1,
  (t - e.retro) / (e.nominal - e.retro), (e.retroCut - t) / (e.retroCut - e.loss)));

// OKB-1 §ж and range report §II. Contacts fix the sequence, not the
// individual throttle ramps. Use the measured 0.16 s spread on the first
// intermediate step, with illustrative order B, V, G, D.
export function vostokPower(t) {
  const pilot = .18 * smooth(t, e.ignite, e.intermediate - .5);
  const side = [0, .05, .11, .16].map(delay =>
    (pilot + .43 * smooth(t - delay, e.intermediate, e.intermediate + .4)
      + .19 * smooth(t, e.thrust, e.thrust + .65) + .2 * smooth(t, e.full, e.full + .7))
    * (1 - .39 * smooth(t, e.throttle, e.throttle + 1))
    * (1 - smooth(t, e.sideCut, e.joints)));
  const core = (pilot + .82 * smooth(t, e.intermediate, e.thrust))
    * (1 - .5 * smooth(t, e.preliminary, e.preliminary + .8))
    * (1 - smooth(t, e.cutoff - .18, e.cutoff));
  // Block E lights through the open lattice while Block A is still firing.
  const upper = smooth(t, e.third, e.third + 1.8)
    * (1 - smooth(t, e.thirdCut - .2, e.thirdCut));
  return {
    rd107: side.flatMap(level => Array(4).fill(level)),
    rd108: Array(4).fill(core),
    rd0109: [upper],
    tdu: [brakeThrottle(t)],
  };
}
