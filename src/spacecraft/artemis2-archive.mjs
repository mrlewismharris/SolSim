import { events as e } from "./artemis2-events.mjs";

// NASA Image and Video Library, ~medium.mp4 renditions only. These offsets
// include each programme's own lead-in. See docs/artemis2-tv.md.
const launch = "KSC-20260401-VP-JCR01-0001-Artemis_II_Live_Launch_Coverage_4K-M19183";
const firstBurn = "art002m1200912324";
const secondBurn = "art002m1200920011_Apogee_Raise_Burn";
const day1 = "Artemis_II_Flight_Day_1_NoLowerThirds";
const day2 = "jsc2026m000060_ArtemisIIFlightDay2Highlights_NoLowerThirds";
const day6 = "jsc2026m000073_ArtemisIIFlightDay6Highlights_NoLowerThirds";
const earthset = "art002m1200962241_Goodnight-Earth_mp4";
const day10 = "jsc2026m000086_ArtemisIIFlightDay10Highlights_NoLowerThirds";
const recovery = "KSC-20260410-MH-JBP01-0001-Artemis_II_Splashdown_GSS_Visual_60fps-M19183";
const cameraRecordings = new Set([firstBurn, secondBurn, earthset, recovery]);

// At 30 fps, frame 604552 is the first flash under both booster skirts.
// Frame numbers below start at video time 05:34:48.000 (frame 602640).
// Round to the nearest replay millisecond after subtracting the epoch.
const launchEpoch = 604552 / 30;
const met = frame => Math.round((frame - 1912) * 1000 / 30) / 1000;
export const artemis2LaunchCuts = [
  [e.pad, "profile"], [met(202), "skirts"], [met(382), "towerLow"],
  [met(836), "profile"], [met(1674), "deck"], [met(1757), "skirts"],
  // The programme briefly loses picture as SLS clears the tower.
  [met(1994), "profile"], [met(2307), "lagoon"], [met(2479), "closeTrack"],
  [met(2744), "south"], [met(3400), "wideTrack"], [met(3530), "south"],
  [met(3797), "aft"], [met(4000), "horizon"], [met(4541), "airborne"],
  [met(5253), "horizon"],
  // Keep the boosters in view during two audience reaction shots.
  [met(5720), "staging"], [met(6021), "airborne"], [met(6325), "down"],
  [met(6565), "airborne"], [met(7500), "panels"], [met(7931), "longTrack"],
  [met(8657), "airborne"], [met(10093), "longTrack"], [met(10262), "down"],
  [met(10804), "airborne"], [met(11246), "down"], [met(11663), "longTrack"],
  [met(12776), "airborne"], [met(13139), "coreFlight"], [met(13648), "airborne"],
  [met(14671), "down"], [met(15590), "airborne"], [met(16230), "coreFlight"],
  // NASA's animation continues burning after actual cutoff.
  [met(16593), "joint"], [met(17608), "upper"],
];

// Start inclusive, end exclusive, recording, guide label, video time at
// MET 0. The flight-day edits contain time jumps. Never run across a
// missing interval just to keep the video panel open.
export const artemis2Coverage = [
  [e.pad, 840, launch, "Launch", launchEpoch],
  [e.arrays - 10, 1800, launch, "Solar wings", launchEpoch],
  [e.raise - 32, e.raiseEnd + 25, firstBurn, "Perigee raise", 53.65 - e.raise],
  [e.signal, e.signal + 20, day1, "Voice check", 1612 - e.signal],
  [e.waste - 6, e.waste + 29, day1, "Crew checkout", 1639 - e.waste],
  [e.apogee - 30, e.apogeeEnd + 25, secondBurn, "Apogee raise", 538.4 - e.apogee],
  [e.detach - 6, e.detach + 13, day1, "ICPS release", 1807.9 - e.detach],
  [e.manual - 8, e.manual + 22, day1, "Manual control", 1865 - e.manual],
  [e.approach - 14, e.approach + 12, day1, "Docking camera", 1913 - e.approach],
  [e.side - 10, e.side + 10, day1, "Side target", 1938 - e.side],
  [e.perigee - 24, e.perigee + 70, day2, "Orion perigee", 356 - e.perigee],
  [e.tli - 22, e.tli + 37, day2, "Moon departure", 662.2 - e.tli],
  [e.tli + 98, e.tli + 128, day2, "Looking back", 722 - (e.tli + 120)],
  [e.cutoff - 10, e.cutoff + 28, day2, "Burn complete", 798 - e.cutoff],
  [e.record - 26, e.record + 53, day6, "Distance record", 668 - e.record],
  [e.set - 45, e.set + 63, day6, "Lunar limb", 1240 - e.set],
  [e.hidden - 36, e.hidden + 5, earthset, "Earthset", 46.5 - e.hidden],
  [e.hidden + 5, e.los + 3, day6, "Behind the Moon", 1345.5 - e.los],
  [e.flyby - 2, e.flyby + 22, day6, "Closest approach", 1385 - e.flyby],
  [e.aos, e.aos + 29, day6, "Earth returns", 1470.6 - e.aos],
  [e.total - 30, e.total + 63, day6, "Solar eclipse", 1720.1 - e.total],
  [e.sunrise - 46, e.sunrise + 36, day6, "Sunlight returns", 2203.4 - e.sunrise],
  [e.sm - 43, e.sm + 5, day10, "Service module", 816.3 - e.sm],
  [e.entry - 55, e.entry + 29, day10, "Entry interface", 1204.5 - e.entry],
  [e.splash - 642, e.splash - 585, day10, "Entry heating", 1950 - e.splash],
  [e.cover - 45, e.splash - 125, day10, "Parachutes", 1538 - e.mains],
  [e.splash - 125, e.splash - 17.5, recovery, "Pacific descent", 131.4 - e.splash],
  [e.splash - 17.5, e.end + 1, day10, "Splashdown", 1681.97 - e.splash],
];

export function artemis2Video(t) {
  const window = artemis2Coverage.find(([start, end]) => t >= start && t < end);
  if (!window) return null;
  const [, end, id, title, offset] = window;
  let seconds = t + offset, rate = 1;
  // Day 10 compresses the descent. Keep the cover and three mains at
  // their visible deployment frames without changing the flight clock.
  if (t >= e.cover - 45 && t < e.mains) {
    if (t >= e.cover) rate = (1538 - 1473.5) / (e.mains - e.cover);
    seconds = 1473.5 + (t - e.cover) * rate;
  }
  const source = id === launch ? "NASA TV" : cameraRecordings.has(id) ? "NASA camera" : "NASA replay";
  return { title, id, source, seconds, rate, end: end + offset,
    src: `https://images-assets.nasa.gov/video/${id}/${id}~medium.mp4` };
}
