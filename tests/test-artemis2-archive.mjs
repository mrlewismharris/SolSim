import assert from "node:assert/strict";
import { artemis2Camera } from "../src/camera/artemis2-broadcast.mjs";
import { events as e } from "../src/spacecraft/artemis2-events.mjs";
import { artemis2Coverage, artemis2LaunchCuts, artemis2Video } from "../src/spacecraft/artemis2-archive.mjs";

// Durations measured on NASA's 30 fps medium renditions. A malformed
// fragment can silently restart a browser's player at the programme intro.
const recordings = new Map([
  ["KSC-20260401-VP-JCR01-0001-Artemis_II_Live_Launch_Coverage_4K-M19183", 23021.8],
  ["art002m1200912324", 382.6],
  ["art002m1200920011_Apogee_Raise_Burn", 2013.966],
  ["Artemis_II_Flight_Day_1_NoLowerThirds", 2009.7],
  ["jsc2026m000060_ArtemisIIFlightDay2Highlights_NoLowerThirds", 1145.3],
  ["jsc2026m000073_ArtemisIIFlightDay6Highlights_NoLowerThirds", 2512.133],
  ["art002m1200962241_Goodnight-Earth_mp4", 53],
  ["jsc2026m000086_ArtemisIIFlightDay10Highlights_NoLowerThirds", 2706.8],
  ["KSC-20260410-MH-JBP01-0001-Artemis_II_Splashdown_GSS_Visual_60fps-M19183", 176.933],
]);
let previous = -Infinity;
for (const [start, end, id, title] of artemis2Coverage) {
  assert(start >= previous && start < end, title);
  const first = artemis2Video(start), last = artemis2Video(end - .001);
  assert.equal(first.title, title);
  assert.equal(last.id, id);
  assert.equal(first.src, `https://images-assets.nasa.gov/video/${id}/${id}~medium.mp4`);
  assert(first.seconds > 0 && first.seconds < last.seconds, title);
  assert(last.seconds < first.end && first.end <= recordings.get(id), title);
  assert(artemis2Camera("auto", { t: start }) && artemis2Camera("auto", { t: end - .001 }), title);
  assert.notEqual(artemis2Video(end)?.title, title);
  if (start > previous) assert.equal(artemis2Video(start - .001), null);
  previous = end;
}
assert.equal(artemis2Video(e.end + 1), null);
assert.equal(artemis2Video(e.soi), null);
assert.equal(artemis2Video(e.lift).source, "NASA TV");
assert.equal(artemis2Video(e.raise).source, "NASA camera");
assert.equal(artemis2Video(e.splash).source, "NASA replay");

// The camera selector must pick up each cut on its first replay tick.
for (const [i, [t, id]] of artemis2LaunchCuts.entries()) {
  assert.equal(artemis2Camera("auto", { t }), id);
  if (i) assert.equal(artemis2Camera("auto", { t: t - .001 }), artemis2LaunchCuts[i - 1][1]);
}
// Compare representative shots independently of their frame conversions.
for (const [t, id] of [[-60, "profile"], [-50, "towerLow"], [-6, "deck"], [0, "skirts"],
  [5, "profile"], [15, "lagoon"], [21, "closeTrack"], [50, "wideTrack"],
  [e.boosters, "staging"], [151, "down"], [e.fairing, "panels"], [e.split, "joint"],
  [e.raise, "wingAft"], [e.detach, "wingAft"], [e.approach, "dock"], [e.side, "dock"],
  [e.tli, "earthWindow"], [e.tli + 120, "earthWindow"], [e.hidden, "pair"],
  [e.total, "eclipse"], [e.mains, "chutes"], [e.splash - 90, "recovery"], [e.splash, "helicopter"]]) {
  assert(artemis2Video(t));
  assert.equal(artemis2Camera("auto", { t }), id);
}
for (const [t, seconds] of [[0, 20151 + 22 / 30], [e.detach, 1807.9], [e.tli, 662.2], [e.tli + 120, 722],
  [e.hidden, 46.5], [e.total, 1720.1], [e.sunrise, 2203.4], [e.sm, 816.3],
  [e.cover, 1473.5], [e.mains, 1538], [e.splash, 1681.97]]) {
  assert(Math.abs(artemis2Video(t).seconds - seconds) < .001, t);
}
for (let t = e.cover - 1; t <= e.mains + 1; t++) {
  const a = artemis2Video(t), b = artemis2Video(t + 1);
  assert(Math.abs(b.seconds - a.seconds - a.rate) < 1e-6);
  assert(a.rate > .5 && a.rate <= 1.1);
  assert.equal(a.end, b.end);
}

// Opt into real network range requests. Check seeks both ways on each
// recording in the same HTML video element, including vertical Earthset.
if (process.env.ARTEMIS_TV === "1") {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent("<video muted playsinline></video>");
    for (const [start, end, id, title] of artemis2Coverage) {
      const a = artemis2Video(start), b = artemis2Video((start + end) / 2);
      const duration = await page.locator("video").evaluate(async (film, [a, b]) => {
        film.src = a.src + "#t=" + a.seconds.toFixed(3) + "," + a.end.toFixed(3);
        await film.play();
        film.pause();
        for (const clip of [b, a]) {
          film.playbackRate = clip.rate;
          await new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error("NASA seek timed out")), 15000);
            film.onseeked = () => { clearTimeout(timer); resolve(); };
            film.currentTime = clip.seconds;
          });
          if (Math.abs(film.currentTime - clip.seconds) > .025 || !film.videoWidth) {
            throw new Error("Failed to seek " + clip.title);
          }
        }
        return film.duration;
      }, [a, b]);
      assert(Math.abs(duration - recordings.get(id)) < .2, title);
      console.log("Verified NASA video", title, duration);
    }
  } finally {
    await browser.close();
  }
}
console.log("Artemis II archive clocks, handovers and launch cuts passed");
