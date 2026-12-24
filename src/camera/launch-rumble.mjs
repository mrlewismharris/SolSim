import { MathUtils } from "three";

const smooth = MathUtils.smoothstep;

// A small shift in fractions of frame height. Use mission time so pausing,
// stepping and rewinding never accumulate camera drift.
export function launchRumble(t, ignition, metres) {
  const time = t - metres / 343;
  const strength = smooth(time, ignition, ignition + 1.6)
    * (1 - smooth(time, 2, 21))
    * (1 - smooth(metres, 4000, 9000))
    / Math.sqrt(1 + metres / 420);
  if (!strength) return null;
  const scale = .0025 * strength * (.84 + .16 * Math.sin(5.1 * time));
  return {
    x: scale * (.43 * Math.sin(44 * time) + .29 * Math.sin(73 * time + .8)
      + .16 * Math.sin(111 * time)),
    y: scale * (.52 * Math.sin(53 * time + .5) + .32 * Math.sin(86 * time)
      + .16 * Math.sin(123 * time + 2)),
  };
}
