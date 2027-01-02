import { events as e } from "./sts31-events.mjs";

// Excerpts of NASA's edited STS-31 Mission Highlights Resource Tape, SVS
// 13081. All cuts are local seconds in these files. Leave real gaps where
// the tape skips ahead, particularly between ascent and SRB separation.
// See docs/sts31-tv.md for source offsets and substitutes for ground shots.
function excerpt(id, title, start, duration, first, cuts = []) {
  // The replay clock can land exactly on a cut. Round once to its
  // millisecond grid so e.g. −34 + 37.02 doesn't miss the +3.02 frame.
  const shots = [[0, first], ...cuts].map(([offset, camera]) =>
    [Math.round((start + offset) * 1000) / 1000, camera]);
  return { id, title, start, stop: start + duration, shots };
}

export const sts31Coverage = [
  excerpt("hood", "Vent hood", e.vent - 5, 15, "hood"),
  excerpt("hold", "Countdown hold", e.hold - 8, 26, "pad", [[1.92, "press"], [6.64, "pad"]]),
  excerpt("launch", "Liftoff", e.clear - 3, 120, "pad", [
    [2.77, "press"], [11.99, "pad"], [17.25, "deck"], [21.87, "pad"],
    [24.57, "deck"], [33.63, "pad"], [37.02, "press"], [42.66, "track"],
  ]),
  excerpt("split", "Booster separation", e.split - 12, 22, "track", [[6, "split"]]),
  excerpt("unberth", "Lifting Hubble", e.unberth, 28, "bay"),
  excerpt("masts", "Array masts", e.masts, 22, "hubble"),
  excerpt("antenna", "High-gain antennas", e.antenna, 22, "hubble"),
  excerpt("port", "Port array", e.arrays, 40, "array"),
  excerpt("starboard", "Starboard array", e.snag - 39, 50, "array"),
  excerpt("restart", "Array restart", e.resume - 11, 15, "array"),
  // The cut from Houston already shows a free telescope. Never use it
  // for the moment of release or during the arm's initial withdrawal.
  excerpt("free", "Hubble in orbit", e.deploy + 35, 35, "hubble"),
  excerpt("edwards", "Runway 22", e.touch - 103, 168, "approach", [
    [60.54, "final"], [102.08, "runway"], [108.2, "final"],
  ]),
];

const at = t => sts31Coverage.find(({ start, stop }) => t >= start && t < stop);

export function sts31Video(t) {
  const clip = at(t);
  if (!clip) return;
  const { id, title, start, stop } = clip;
  return { id, title, source: "NASA TV · edited", href: "https://svs.gsfc.nasa.gov/13081/",
    src: "/sts31/" + id + ".webm", seconds: t - start, end: stop - start };
}

export function nextSts31Video(t) {
  return sts31Coverage.find(clip => clip.start > t)?.start;
}

export function sts31TV(t) {
  const clip = at(t);
  return clip?.shots.findLast(([cut]) => t >= cut)[1];
}
