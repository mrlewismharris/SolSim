import { soyuz5, soyuz5Planned, soyuzSchedule } from "./soyuz-events.mjs";

// There was only one launch. Keep one result in search and the calendar,
// with separate clocks, event grades and replay bounds for each scenario.
export const soyuzScenarios = [soyuz5, soyuz5Planned];
export const isSoyuz = mission => soyuzScenarios.includes(mission);

// Align corresponding events, never absolute UTC during the two different
// return windows. Interpolate within each interval so a paused comparison
// is reversible even at an event unique to one version of the flight.
const anchors = ["manual", "retro", "retroCut", "separate", "entry", "peak",
  "drogue", "main", "shield", "rockets", "land", "end"];
export function compareTime(t, from, to = from === soyuz5 ? soyuz5Planned : soyuz5) {
  if (from === to) return t;
  const a = soyuzSchedule(from), b = soyuzSchedule(to);
  if (t <= a.manual) return t;
  for (let i = 1; i < anchors.length; i++) {
    const lo = anchors[i - 1], hi = anchors[i];
    if (t > a[hi]) continue;
    const u = (t - a[lo]) / (a[hi] - a[lo]);
    return b[lo] + (b[hi] - b[lo]) * u;
  }
  return b.end;
}

// The replay clock stores whole milliseconds. A rounded time in the
// shorter scenario can map back just before a cut. Prefer the exact event
// when its projection matches the source clock to the millisecond.
export function compareReplayTime(time, from, to) {
  const elapsed = time - from.start;
  const event = to.events.find(([, t]) =>
    Math.round(compareTime(t, to, from) * 1000) === Math.round(elapsed));
  const t = event?.[1] ?? compareTime(elapsed / 1000, from, to);
  return to.start + Math.round(t * 1000);
}
