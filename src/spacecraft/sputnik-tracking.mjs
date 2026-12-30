import { sputnik1 } from "./sputnik-events.mjs";
import { sputnikGeo } from "./sputnik-orbit.js";

// October 1957 UTC. Eckels et al., IGY Satellite Report 8, part I,
// tables 3 and 2. Only northbound crossings enter the phase fit.
export const northbound = [
  [7, 5, 10, 56], [10, 3, 37, 33], [11, 3, 37, 25], [12, 3, 36, 44],
  [13, 1, 59, 38], [13, 3, 35, 32], [14, 1, 57, 54], [14, 3, 33, 46],
  [15, 1, 55, 36], [15, 3, 31, 26], [16, 1, 52, 45], [17, 1, 49, 19],
  [18, 1, 45, 18], [19, 1, 40, 40], [19, 23, 59, 50], [20, 1, 35, 28],
  [20, 23, 54, 3], [21, 1, 29, 38], [21, 23, 47, 38], [22, 1, 23, 11],
  [22, 23, 40, 36], [23, 1, 16, 6], [23, 23, 32, 55], [24, 1, 8, 23],
  [24, 23, 24, 36], [25, 1, 0, 1], [25, 23, 15, 37],
];
// The available transcription repeats the identical 23 October row.
// Keep the 25 distinct southbound times.
export const southbound = [
  [6, 13, 32, 13], [7, 13, 33, 55], [8, 13, 35, 9], [10, 13, 36, 1],
  [11, 13, 35, 41], [12, 11, 58, 50], [12, 13, 34, 48], [13, 11, 57, 28],
  [14, 11, 55, 31], [15, 10, 17, 11], [15, 11, 53, 0], [16, 10, 14, 9],
  [16, 11, 49, 55], [17, 10, 10, 31], [17, 11, 46, 15], [18, 10, 6, 18],
  [18, 11, 42, 0], [19, 10, 1, 29], [20, 9, 56, 4], [21, 9, 50, 2],
  [22, 9, 43, 22], [23, 8, 0, 34], [24, 7, 52, 41], [24, 9, 28, 8], [25, 7, 44, 8],
];

// Compare the observations to the same trajectory used to render PS-1.
// Solve for 40° N over a two-minute bracket around the recorded time.
export function crossing(pass, north) {
  const recorded = Date.UTC(1957, 9, ...pass);
  const t = (recorded - sputnik1.start) / 1000;
  let lo = t - 60, hi = t + 60;
  while (hi - lo > .001) {
    const mid = (lo + hi) / 2;
    if ((sputnikGeo(mid).latitude < 40 * Math.PI / 180) === north) lo = mid;
    else hi = mid;
  }
  const model = sputnik1.start + Math.round((lo + hi) * 500);
  return { recorded, model, difference: (model - recorded) / 1000 };
}
