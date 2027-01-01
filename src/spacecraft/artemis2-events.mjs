// Flight-day reports use EDT. The mission clock, JSC vectors and the
// lunar science observation log use UTC. See docs/artemis2.md.
const start = Date.parse("2026-04-01T22:35:12Z");
const utc = stamp => (Date.parse("2026-04-" + stamp + "Z") - start) / 1000;
const tli = utc("02T23:49:50.084");
const entry = utc("10T23:53:31.394");
const splash = utc("11T00:07:27");
const log = [];
function event(key, t, name, recorded = false) {
  log.push([key, Math.round(t * 1000) / 1000, name, recorded ? "Recorded" : "Reconstructed"]);
}

// JANNAF postflight staging times take precedence over launch-day estimates.
event("pad", -60, "Launch Complex 39B");
event("deluge", -16, "Sound suppression");
event("sparks", -12, "Hydrogen igniters");
event("ignite", -6.36, "RS-25 start sequence");
event("countdown", -5, "Final countdown");
event("lift", 0, "Booster ignition and liftoff", true);
event("pitch", 7, "Pitch and roll");
event("sonic", 56, "Through Mach 1");
event("maxq", 72, "Max Q");
event("boosterCut", 125, "Booster thrust tails off");
event("boosters", 127, "Booster separation", true);
event("fairing", 188, "Service module panels away");
event("escape", 193, "Abort tower jettison");
event("meco", 481, "Core cutoff", true);
event("split", 493, "Core stage separates");
event("nozzle", 504, "RL10 nozzle extension");
event("arrays", 1080, "Solar wings unfolding");
event("deployed", 1400, "Four wings extended");
event("raise", 2992, "ICPS perigee raise");
event("raiseEnd", 3014, "First RL10 cutoff");
event("link", 3100, "Ground loses Orion’s downlink");
event("signal", 3400, "Two-way communications restored");
event("waste", 5400, "Waste system fault light");
event("apogee", 6369.984, "ICPS apogee raise");
event("apogeeEnd", 7445.66, "Second RL10 cutoff");
event("detach", 12145.084, "Orion separates from ICPS");
event("manual", 12565, "Manual control");
event("approach", 13525, "First close approach");
event("side", 15535, "Second close approach");
event("depart", 16000, "Automatic departure");
event("uss", utc("02T03:25:21"), "Upper stage separation burn");
event("disposal", utc("02T03:35:00"), "ICPS disposal burn");
event("cubes", utc("02T04:04:00"), "CubeSat deployment sequence");
event("restored", utc("02T04:05:00"), "Waste system back in service");
event("perigee", utc("02T12:07:50.084"), "Orion perigee raise");
event("tli", tli, "Translunar injection");
event("cutoff", tli + 350, "Orion main engine cutoff");
event("earthPhoto", utc("03T00:17:24"), "Earth photography", true);
event("waived", utc("03T18:03:17"), "Outbound correction waived");
event("vent", utc("04T09:00:00"), "Restricted waste vent");
event("pilot", utc("05T01:09:00"), "Deep-space piloting", true);
event("suits", utc("05T22:20:00"), "Survival suit tests");
event("otc3", utc("06T03:03:17.084"), "Outbound course correction");
// JSC BET revF Orion states and DE430 lunar centres. The apparent disc contacts
// are distinct from signal loss and acquisition at ground stations.
event("soi", 367375.470, "Entering lunar influence");
event("record", utc("06T17:56:00"), "Beyond Apollo 13’s record", true);
event("observe", utc("06T18:19:10"), "Lunar observations begin", true);
event("set", 432295.310, "Earthset begins");
event("hidden", 432492.268, "Earth disappears");
event("los", utc("06T22:44:00"), "Lunar radio blackout", true);
event("flyby", 433536.506, "Lunar closest approach");
event("far", 433775.187, "Farthest from Earth");
event("rise", 434687.024, "Earthrise begins");
event("clear", 434884.455, "Earth clears the Moon");
event("aos", utc("06T23:24:00"), "Houston reacquires Orion", true);
event("eclipse", 439055.903, "Solar eclipse begins");
event("total", 439158.333, "Sun hidden behind the Moon");
event("sunrise", 442424.143, "Sun reappears");
event("sunlight", 442552.436, "Full sunlight");
event("science", utc("07T01:48:10"), "Lunar observations end", true);
event("exit", 499712.091, "Leaving lunar influence");
event("rtc1", utc("08T00:03:17.084"), "Return correction 1");
event("garments", utc("08T21:00:00"), "Return garment tests");
event("returnLink", utc("10T00:53:00"), "Return link interrupted");
event("rtc2", utc("10T02:53:28.122"), "Return correction 2");
event("rtc3", utc("10T18:53:28.174"), "Final course correction");
event("sm", utc("10T23:33:28.252"), "Service module separates");
event("cmRaise", utc("10T23:37:00"), "Crew module raise burn");
event("entry", entry, "Entry interface");
event("blackout", entry + 30, "Plasma blackout");
event("peak", entry + 85.2, "Intense heating");
event("contact", utc("11T00:00:00"), "Voice contact restored", true);
event("cover", utc("11T00:03:27"), "Forward bay cover release");
event("drogue", utc("11T00:03:30"), "Two drogues");
event("mains", utc("11T00:04:41"), "Three main parachutes");
event("splash", splash, "Pacific splashdown", true);
event("end", splash + 45, "Awaiting recovery");
export const events = Object.fromEntries(log.map(([key, t]) => [key, t]));

export const artemis2 = {
  id: "artemis2", title: "Artemis II", vehicle: "SLS Block 1", name: "Orion · Integrity",
  site: "Kennedy · LC-39B", start, lat: 28.627161, lon: -80.620850, heading: 90,
  motion: "Reconstructed", events: log,
  phases: ["pad", "ignite", "lift", "maxq", "boosters", "fairing", "split", "arrays", "raise",
    "apogee", "detach", "manual", "approach", "side", "depart", "disposal", "cubes", "perigee", "tli", "cutoff",
    "earthPhoto", "vent", "pilot", "suits", "otc3", "soi", "record", "observe", "set", "hidden",
    "flyby", "far", "rise", "eclipse", "total", "sunrise", "exit", "rtc1", "garments", "rtc2",
    "rtc3", "sm", "cmRaise", "entry", "peak", "cover", "drogue", "mains", "splash", "end"],
  notes: {
    pad: "1 April 2026 · Reid Wiseman, Victor Glover, Christina Koch and Jeremy Hansen ride the first crewed SLS.",
    raise: "The upper stage fires near the high point of the first orbit to lift the low point clear of the atmosphere.",
    link: "A ground configuration issue interrupts the downlink. The crew can still hear Houston.",
    apogee: "The RL10 restarts to lift Orion into a long checkout orbit before the crew commits to leaving Earth.",
    detach: "Orion turns to face the spent upper stage. The docking camera looks along the nose of the crew module.",
    approach: "The crew uses the stage as a target. Relative distances, attitude and thruster pulses are reconstructed.",
    cubes: "The adapter carried ATENEA, K-RadCube, TACHELES and the Saudi Space Weather CubeSat. The deployment sequence is estimated.",
    tli: "Integrity’s main engine fires for 5 minutes 50 seconds. The Moon’s gravity will bend the flight path back toward Earth.",
    waived: "The departure burn was accurate enough to cancel the first two planned corrections.",
    los: "The Moon blocks the radio path to Earth. Observations continue during the planned blackout.",
    flyby: "6 April · About 6,545 km above the far side. Orion swings past the Moon without entering lunar orbit.",
    far: "The crew reaches about 406,770 km above Earth, farther than any previous human flight.",
    total: "The Moon hides the Sun for about 54 minutes. The crew searches the dark surface for impact flashes.",
    entry: "The heat shield meets the air on a shorter, steeper return path than Artemis I flew.",
    splash: "10 April in California · Integrity touches down off San Diego after 9 days, 1 hour, 32 minutes and 15 seconds.",
    end: "Navy divers helped the crew out onto an inflatable raft. Helicopters took all four astronauts to USS John P. Murtha.",
  },
};
