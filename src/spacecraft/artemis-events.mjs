// UTC throughout. AAS 23-363, fig. 7 gives ignition times to the second.
// The launch-day MET list contains estimates, even when quoted to a second.
// See docs/artemis.md for discrepancies with the public timeline and OEM.
const start = Date.parse("2022-11-16T06:47:44Z");
const utc = stamp => (Date.parse("2022-" + stamp + "Z") - start) / 1000;
const entry = utc("12-11T17:20:11");
const splash = utc("12-11T17:40:13");
const log = [];
function event(key, t, name, recorded = false) {
  log.push([key, t, name, recorded ? "Recorded" : "Reconstructed"]);
}
event("pad", -60, "Launch Complex 39B");
event("deluge", -16, "Sound suppression");
event("sparks", -12, "Hydrogen igniters");
event("ignite", -6.36, "RS-25 start sequence");
event("countdown", -5, "Final countdown");
event("lift", 0, "Booster ignition and liftoff", true);
event("pitch", 8, "Pitch and roll");
// JANNAF 2024 flight data and the postflight booster separation analysis.
event("maxq", 71, "Max Q", true);
event("boosterCut", 126, "Booster thrust tails off");
event("boosters", 130.818, "Booster separation", true);
event("fairing", 189, "Service module panels away");
event("escape", 194, "Abort tower jettison");
event("meco", 481, "Core cutoff", true);
event("split", 493, "Core stage separates", true);
event("arrays", 1089, "Solar wings unfolding");
event("deployed", 1809, "Four wings extended");
event("raise", 3176, "Perigee raise");
event("raiseEnd", 3198, "First RL10 cutoff");
event("tli", 5220, "Translunar injection");
event("cutoff", 6293, "Second RL10 cutoff");
// The live animation separates at 01:54:53. The next onboard image
// confirms it by 01:54:56.767. The first JSC vector is later still.
event("detach", 6893, "Orion separates from ICPS");
event("uss", 7140, "Separation manoeuvre", true);
event("cubes", utc("11-16T10:30:42"), "BioSentinel deployment", true);

// Deliberately omit OM-2. Flight controllers waived that manoeuvre.
for (const [key, stamp, name] of [
  ["otc1", "11-16T14:32:39", "Outbound correction 1"],
  ["otc2", "11-17T11:32:39", "Outbound correction 2"],
  ["otc3", "11-20T12:12:44", "Outbound correction 3"],
  ["soi", "11-20T19:09:06", "Entering lunar influence"],
  ["otc4", "11-21T06:44:14", "Outbound correction 4"],
  ["opf", "11-21T12:44:14", "Outbound powered flyby"],
  ["outbound", "11-21T12:57:37", "First lunar closest approach"],
  ["otc5", "11-22T06:02:44", "Outbound correction 5"],
  ["leave", "11-23T03:49:08", "Leaving lunar influence"],
  ["link", "11-23T06:09:00", "Ground link lost"],
  ["signal", "11-23T06:56:00", "Communications restored"],
  ["otc6", "11-24T21:52:28", "Outbound correction 6"],
  ["dri", "11-25T21:52:28", "Distant retrograde orbit insertion"],
  ["om1", "11-26T21:52:28", "Orbit maintenance 1"],
  ["eclipse", "11-28T16:05:24", "Moon begins to cover Earth"],
  ["hidden", "11-28T17:23:58", "Earth disappears behind the Moon"],
  ["emerge", "11-28T18:17:18", "Earth begins to reappear"],
  ["clear", "11-28T19:35:45", "Earth clears the Moon"],
  ["far", "11-28T21:06:22", "Farthest from Earth"],
  ["om3", "11-30T21:53:57", "Orbit maintenance 3"],
  ["drd", "12-01T21:53:57", "Distant retrograde orbit departure"],
  ["rtc1", "12-02T03:53:56", "Return correction 1"],
  ["reenter", "12-03T22:50:31", "Re-entering lunar influence"],
  ["power", "12-04T06:42:00", "Power feeds interrupted"],
  ["restored", "12-04T06:47:00", "Power feeds restored"],
  ["rtc2", "12-04T16:43:20", "Return correction 2"],
  ["rtc3", "12-05T10:43:20", "Return correction 3"],
  ["rpf", "12-05T16:43:20", "Return powered flyby"],
  ["inbound", "12-05T16:43:58", "Second lunar closest approach"],
  ["exit", "12-06T07:29:46", "Final exit from lunar influence"],
  ["rtc4", "12-06T10:43:20", "Return correction 4"],
  ["rtc5", "12-10T20:20:14", "Return correction 5"],
  ["rtc6", "12-11T12:20:14", "Final course correction"],
]) event(key, utc(stamp), name, ![
  "power", "restored", "soi", "leave", "reenter", "exit", "far", "outbound", "inbound",
  "eclipse", "hidden", "emerge", "clear",
].includes(key));

event("sm", utc("12-11T17:00:11"), "Service module separates", true);
event("entry", entry, "Entry interface", true);
event("skip", entry + 260, "Skip out of dense air");
event("damage", entry + 360, "Heat shield char loss");
event("second", entry + 551.425, "Second entry", true);
event("bolts", entry + 710, "Separation bolt erosion");
event("cover", entry + 950.125, "Forward bay cover release", true);
event("drogue", utc("12-11T17:36:06"), "Two drogues", true);
event("mains", utc("12-11T17:37:26"), "Three main parachutes", true);
event("splash", splash, "Pacific splashdown", true);
event("end", splash + 45, "Awaiting recovery");
export const events = Object.fromEntries(log.map(([key, t]) => [key, t]));

export const artemis1 = {
  id: "artemis1", title: "Artemis I", vehicle: "SLS Block 1", name: "Orion",
  site: "Kennedy · LC-39B", start, lat: 28.627161, lon: -80.620850, heading: 77.5,
  motion: "Reconstructed", events: log,
  phases: ["pad", "ignite", "lift", "maxq", "boosters", "fairing", "split", "arrays",
    "raise", "tli", "detach", "opf", "outbound", "dri", "eclipse", "hidden", "emerge", "far", "drd",
    "power", "rpf", "sm", "entry", "damage", "second", "bolts", "drogue", "mains", "splash", "end"],
  notes: {
    pad: "16 November 2022 · Uncrewed test flight. Launch moved 43 minutes into the window after leak repairs and a range delay.",
    maxq: "Thinner air will soon outweigh the effect of increasing speed. The pressure on the vehicle peaks here.",
    arrays: "Each of Orion’s four solar wings unfolds in three sections. Deployment takes about twelve minutes.",
    tli: "The upper stage restarts its single RL10 to send Orion to the Moon.",
    detach: "NASA’s onboard camera shows the upper stage moving away. The replay estimates the release time from the broadcast. The spent stage carries the CubeSat dispensers.",
    cubes: "BioSentinel is one of ten CubeSats released from the upper stage. The replay stays with Orion.",
    link: "During a ground network change, Houston loses contact for 47 minutes. Orion keeps flying autonomously.",
    power: "Four power limiters switch off unexpectedly. Controllers restore the feeds. The time shown is approximate.",
    hidden: "From Orion, the Moon now hides the entire Earth. The two discs will overlap for another two hours.",
    emerge: "After about 53 minutes completely out of view, Earth begins to emerge on the opposite side of the Moon.",
    far: "Orion reaches about 438,586 km from Earth’s centre. It will leave its distant retrograde orbit on 1 December.",
    damage: "Trapped gas fractures some of the charred Avcoat between heating pulses. The location and timing are illustrative.",
    bolts: "Three separation bolts erode more than expected. The capsule remains intact. Timing and damage are estimates.",
    splash: "11 December 2022 · Orion floats west of Baja California. Recovery teams aboard USS Portland stand by.",
    end: "Orion stayed powered for two hours of thermal tests. The crew module was later secured in USS Portland’s well deck.",
  },
};
