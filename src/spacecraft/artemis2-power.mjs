import { events as e } from "./artemis2-events.mjs";
import { slsPower } from "./artemis-power.mjs";

// MET and duration in seconds. Small translations are representative
// quartets. NASA's flight-day reports do not give individual valve times.
export const artemis2Burns = [
  ["manual", "orionRcs", 3], ["approach", "orionRcs", 2],
  ["side", "orionRcs", 2], ["depart", "orionRcs", 36],
  ["uss", "oms", 14.5], ["perigee", "oms", 43], ["tli", "oms", e.cutoff - e.tli],
  ["otc3", "aux", 17.5], ["rtc1", "orionRcs", 15],
  ["rtc2", "aux", 9], ["rtc3", "aux", 8], ["cmRaise", "cmRcs", 18],
].map(([key, bank, duration]) => ({ key, bank, start: e[key], end: e[key] + duration }));

export function artemis2Power(t) {
  return slsPower(t, e, artemis2Burns);
}
