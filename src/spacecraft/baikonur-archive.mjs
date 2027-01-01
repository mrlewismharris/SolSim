import { events as v } from "./vostok-events.mjs";
import { events as s } from "./soyuz-events.mjs";

// Restored TV excerpts without a surviving mission clock. Place by phase,
// then follow the edit at its own rate. See docs/baikonur-tv.md.
function excerpt(start, from, end, id, title) {
  return { start, stop: start + (end - from), from, end, id, title };
}

export const cabinTV = excerpt(v.kamchatka - 4, 7, 33, "C_q307ltuY4", "Cabin TV · approximate");
const transfer = ["I5_niJ2Irj8", "TV right · animation left"];
const exit = excerpt(s.yeliseyev + 6.5, 6.5, 30, ...transfer);
const crossing = excerpt(s.yeliseyev + 101, 30.5, 57.5, ...transfer);
const vostok = [cabinTV], soyuz = [exit, crossing];

function schedule(mission) {
  if (mission?.id === "vostok1") return vostok;
  if (mission?.id === "soyuz5" && !mission.planned) return soyuz;
  return [];
}

const contains = (clip, t) => t >= clip.start && t < clip.stop;

export function nextBaikonurVideo(mission, t) {
  return schedule(mission).find(clip => clip.start > t)?.start;
}

export function baikonurVideo(mission, t) {
  const clip = schedule(mission).find(clip => contains(clip, t));
  if (!clip) return;
  return { id: clip.id, title: clip.title, source: "Retro Space HD", available: true,
    seconds: clip.from + (t - clip.start), end: clip.end, excerpt: true };
}

// Camera changes in the right-hand TV panel, in source seconds.
export function transferTV(mission, t) {
  if (schedule(mission) !== soyuz) return;
  if (contains(exit, t)) return exit.from + (t - exit.start) < 13.5 ? "exit" : "wide";
  if (contains(crossing, t)) return "suit";
}
