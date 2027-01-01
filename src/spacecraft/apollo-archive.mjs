import { events as e } from "./apollo-events.mjs";
import { archive, radioAt } from "./apollo-guide.mjs";

// The journal names its reels by GET (hhhmmss). Film time and the
// identically named mission log events can differ by several minutes.
const get = stamp => Number(stamp.slice(0, 3)) * 3600 +
  Number(stamp.slice(3, 5)) * 60 + Number(stamp.slice(5, 7));
const ksc = "KSC-19690716-MH-NAS01-0001-Apollo_11_Launch_President_Johnson_Jack_King_Narration_Press_Site-B_1372";
const launch = {
  id: ksc, title: "Launch", source: "KSC", epoch: -3392.4,
  src: `https://images-assets.nasa.gov/video/${ksc}/${ksc}~small.mp4`,
  href: "https://images.nasa.gov/details/" + ksc,
};
const journal = "https://apollojournals.org/afj/ap11fj/";
const surface = "https://apollojournals.org/alsj/a11/";

// Start inclusive, end exclusive. Only scheduled excerpts with a verified
// source clock. Leave out the two untimed TV recordings and the green
// leader on the first Goldstone pass. See docs/apollo-tv.md.
const cabin = [
  ["0103236", 2, 923, "Earth", "04nav-housekeep"],
  ["0302755", 3, 193, "Guidance computer", "06day2-tv"],
  ["0305111", 0, 398, "Exercise", "06day2-tv"],
  ["0305800", 0, 361, "Earth & instruments", "06day2-tv"],
  ["0311030", 0, 269, "Earth", "06day2-tv"],
  ["0335945", 0, 2124, "Earth & crew", "06day2-tv"],
  ["0550900", 0, 5447, "Inside Eagle", "09day3-entering-eagle"],
  ["0782355", 0, 517, "Lunar horizon", "13day4-tv-orbit"],
  ["0783320", 0, 972, "Lunar orbit", "13day4-tv-orbit"],
  ["0784932", 0, 482, "Sea of Tranquility", "13day4-tv-orbit"],
  ["1553616", 0, 931, "Homeward TV", "23day7-tv-food-prep"],
  // The kinescope combines two transmissions. Use the end of the main
  // programme, counting back from Armstrong's sign-off at 177:44:24.
  ["1773224", 429, 591, "Final address", "25day8-reentry-stowage", "1773433"],
].map(([id, from, to, title, page, anchor = id]) => {
  const epoch = get(anchor);
  return { start: epoch + from, stop: epoch + to, epoch, id, title,
    source: id === "1773224" ? "Kinescope" : "NASA TV",
    src: journal + "video/a11-" + id + "tv.mp4", href: journal + page + ".html" };
});

export function apolloTransmission(t) {
  return cabin.find(({ start, stop }) => t >= start && t < stop);
}

// NASA's restored live TV. The second field is the duration in mmss.
// At overlapping joins let the next reel take over at its own GET.
const lunar = [
  "1092055-0325", "1092418-0354", "1092807-0312", "1093115-0332",
  "1093444-0255", "1093734-0323", "1094050-0331", "1094420-0320",
  "1094736-0321", "1095052-0357", "1095445-0319", "1095801-0320",
  "1100117-0349", "1100504-0310", "1100814-0324", "1101133-0052",
  "1101221-0239", "1101457-0332", "1101825-0444", "1102305-0203",
  "1102505-0316", "1102816-0404", "1103216-0255", "1103506-0308",
  "1103812-0342", "1104149-0322", "1104507-0324", "1104826-0400",
  "1105222-0037", "1105254-0241", "1105530-0331", "1105858-0348",
  "1110243-0252", "1110530-0502", "1111209-0333", "1111539-0412",
  "1111946-0306", "1112249-0242", "1112527-0302", "1112824-0416",
  "1113237-0256", "1113529-0327",
].map((id, i, reels) => {
  const epoch = get(id);
  const length = Number(id.slice(8, 10)) * 60 + Number(id.slice(10));
  const start = Math.max(epoch, i === 0 ? e.tvMoon : e.step + 17);
  const stop = Math.min(epoch + length, i === 0 ? e.step - 38 : e.inside2,
    reels[i + 1] ? get(reels[i + 1]) : Infinity);
  return { start, stop, epoch, id, source: "NASA TV",
    title: start < e.exit ? "First steps" : start < e.plaque ? "Aldrin" :
      start < e.pan ? "Eagle" : start < e.tripod ? "Panorama" : "Moonwalk",
    href: surface + "video11.html", src: surface + "a11v." + id + ".mp4" };
});

// The CBS countdown reads 05:10 at +21 s and 04:46 at +45 s.
// Anchor its predicted zero to the mission report's time of splashdown.
const cbsZero = e.splash - 331;
export const hornetTV = {
  id: "YR6Wg2FOYEI", source: "CBS News", title: "Pacific splashdown",
  href: "https://www.youtube.com/watch?v=YR6Wg2FOYEI",
  epoch: cbsZero, start: cbsZero, stop: e.splash + 20,
  available: true, excerpt: true, silent: true,
};

// Preserve the local excerpts: their pictures and radio are separate and
// they play without a network connection. Do not duplicate their images.
const local = (record, id, start, stop, title) => ({
  ...record, id, start, stop, epoch: start, title, src: archive + id + ".mp4", silent: true,
});
export const apolloCoverage = [
  { ...launch, start: -60, stop: -30 },
  local(launch, "launch", -30, 20, "Liftoff"),
  { ...launch, start: 20, stop: e.split + 5 },
  ...cabin, ...lunar,
  local(lunar[0], "step", e.step - 38, e.step + 17, "First step"),
  hornetTV,
].sort((a, b) => a.start - b.start);

export function apolloVideo(t) {
  const reel = apolloCoverage.find(({ start, stop }) => t >= start && t < stop);
  if (!reel) return null;
  const { epoch, stop, id, title, source, href, src } = reel;
  // Keep the independently timed radio and captions. Later TV reels also
  // have AC-3 or PCM soundtracks that are not portable across browsers.
  const silent = !!reel.silent || !!radioAt(t);
  const stream = src ? { src } : { available: reel.available, excerpt: reel.excerpt };
  return { id, title, source, href, ...stream, silent, rate: 1, seconds: t - epoch, end: stop - epoch };
}

export function nextApolloVideo(t) {
  // A cut between adjacent reels is not another broadcast.
  return apolloCoverage.find(({ start }, i, all) =>
    start > t && (!i || start > all[i - 1].stop))?.start ?? null;
}
