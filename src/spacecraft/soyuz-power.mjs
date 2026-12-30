import { MathUtils } from "three";
import { events } from "./soyuz-events.mjs";

const { smoothstep } = MathUtils;

// Axial datum shared by the camera and launch vehicle, measured up from
// the RD-108 exits. Subtract the shrouded payload height and add the SA offset.
export const payloadBase = 49.012 - 12.913;
export const cabin = payloadBase + 3.82;

// Estimated SKD thrust ramps in seconds, also used by the orbit integrator.
export const skdRise = .17, skdFall = .14;
export function skdThrottle(t, e = events) {
  const burn = (start, stop) => t >= start && t < stop
    ? Math.min(1, (t - start) / skdRise, (stop - t) / skdFall) : 0;
  return burn(e.early, e.earlyCut) + burn(e.correction, e.correctionCut) + burn(e.trim, e.trimCut)
    + burn(e.adjust, e.adjustCut) + burn(e.retro, e.retroCut);
}

// Commands and release contacts are separate. The ramps between them are
// estimates. Each chamber shares its engine's pump and throttle.
export function soyuzPower(t, e = events) {
  const pilot = .18 * smoothstep(t, e.ignite, e.intermediate);
  const start = pilot + .43 * smoothstep(t, e.intermediate, e.intermediate + .5)
    + .27 * smoothstep(t, e.thrust, e.lift) + .12 * smoothstep(t, e.lift, e.full);
  const side = start * (1 - .38 * smoothstep(t, e.throttle, e.throttle + 1))
    * (1 - smoothstep(t, e.sideCut, e.free));
  const core = start * (1 - .5 * smoothstep(t, e.preliminary, e.third))
    * (1 - smoothstep(t, e.cutoff - .2, e.cutoff));
  const third = smoothstep(t, e.third, e.core) * (1 - smoothstep(t, e.thirdCut - .23, e.thirdCut));
  return {
    rd107: Array(16).fill(side),
    rd108: Array(4).fill(core),
    rd0110: Array(4).fill(third),
    skd: [skdThrottle(t, e)],
    // Only the planned branch includes a soft-landing ignition.
    soft: Array(4).fill(e.release === e.separate && t >= e.rockets && t < e.land ? 1 : 0),
  };
}
