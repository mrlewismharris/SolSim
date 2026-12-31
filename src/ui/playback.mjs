import { firstYear, lastYear } from "./ages.mjs";

const suffixes = ["", "k", "m", "b", "t"];
export const speeds = [
  -1e5, -1e4, -1e3, -100, -10, -1, 0.25, 1, 5, 10, 20, 100,
  ...suffixes.slice(1).flatMap((_, i) => [1, 10, 100].map(n => n * 1000 ** (i + 1))),
];

export function speedLabel(speed) {
  let unit = 0;
  while (Math.abs(speed) >= 1000 && unit < suffixes.length - 1) {
    speed /= 1000;
    unit++;
  }
  return speed + suffixes[unit] + "×";
}

// Reduce elapsed time before adding the base to retain millisecond precision
// even when a frame spans many millennia. Astronomical year zero is 1 BC.
const start = Date.UTC(firstYear, 0, 1);
const end = Date.UTC(lastYear + 1, 0, 1);
const span = end - start;
export const playbackBounds = { start, end: end - 1 };

export function playbackTime(base, delta = 0) {
  const time = base + delta;
  if (time >= start && time < end) return { time, looped: false };
  const offset = (base - start + delta % span) % span;
  return { time: start + (offset < 0 ? offset + span : offset), looped: true };
}
