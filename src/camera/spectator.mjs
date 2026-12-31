import { MathUtils } from "three";

const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");

// Hold the wide shot for a beat, then rack the lens without moving the
// observer or changing the sightline. Sample mission time for seeks and video.
export function spectatorScale(elapsed) {
  if (reduced?.matches) return 1;
  return 5 ** (1 - MathUtils.smootherstep(elapsed, .85, 1.27));
}

// Use the first ground tracker cut after tower clearance. Later cuts to
// the same station and manually selected lenses retain normal magnification.
const launchCuts = {
  apollo11: ["cape", 10],
  griffin1: ["beach", 7],
  sputnik1: ["tracker", 3],
  vostok1: ["tracker", 5],
  soyuz5: ["tracker", 4.5],
  "soyuz5-planned": ["tracker", 4.5],
  "56287": ["wide", 11],
  starlink313: ["track", 17],
};

export function launchScale(mission, { cameraId, t }) {
  const cut = launchCuts[mission.id];
  return cut && cameraId === cut[0] && t >= cut[1] ? spectatorScale(t - cut[1]) : 1;
}
