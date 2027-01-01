import { events as e } from "../spacecraft/artemis2-events.mjs";
import { artemis2LaunchCuts } from "../spacecraft/artemis2-archive.mjs";

// A lens can remain selectable beyond its time on air. Limit each one
// to the part of flight where its subject and mount are both present.
export const artemis2Windows = {
  profile: ["Launch complex · profile", e.pad, 13.167],
  skirts: ["Engine skirts · 813", e.pad, 2.733],
  towerLow: ["Mobile launcher · 933", e.pad, 3],
  deck: ["Engine deck", e.pad, .7],
  pad: ["Launcher perimeter", e.pad, 17],
  tower: ["Mobile launcher · upper deck", e.pad, 6.2],
  lagoon: ["Across the lagoon", e.pad, 18.9],
  tracker: ["Cape tracker", e.pad, 72],
  closeTrack: ["Coast · tight tracking", 13, 52],
  south: ["Southern range", 26, 72],
  wideTrack: ["Wide tracking", 36, 85],
  aft: ["Range · behind the plume", 52, 96],
  horizon: ["Range · booster trail", 65, 142],
  airborne: ["Airborne tracker", 82, e.meco],
  down: ["Core · looking down", e.pad, e.split],
  staging: ["Booster separation", e.boosters - 14, e.boosters + 14],
  panels: ["Orion · ascent", e.fairing - 25, e.escape + 16],
  coreFlight: ["Core · flight profile", 200, e.split + 2],
  longTrack: ["Distant track", 194, e.meco],
  joint: ["Core separation", e.meco - 12, e.split + 32],
  upper: ["ICPS and Orion", e.split, e.detach + 25],
  wingAft: ["Solar wing · upper stage", e.deployed, e.detach + 25],
  wing: ["Solar wing · Integrity", e.deployed, e.sm],
  array: ["Service module · wing view", e.deployed, e.sm],
  orion: ["Integrity exterior", e.split + 20, e.sm + 35],
  release: ["Orion · looking aft", e.detach + 3.767, e.detach + 56],
  formation: ["Proximity operations", e.detach, e.depart + 120],
  dock: ["Docking camera", e.detach + 232, e.depart + 120],
  disposal: ["ICPS disposal", e.disposal - 25, e.disposal + 60],
  cubes: ["CubeSat dispensers", e.cubes - 30, e.cubes + 60],
  engine: ["Service module · aft", e.detach + 20, e.sm],
  earth: ["Earth return view", e.detach, e.sm],
  moon: ["Lunar horizon", e.detach, e.sm],
  earthWindow: ["Earth from Orion", e.detach, e.sm],
  pair: ["Earthset and Earthrise", e.set - 420, e.clear + 420],
  eclipse: ["Solar eclipse", e.eclipse - 300, e.sunlight + 300],
  entryWindow: ["Earth at entry interface", e.entry - 55, e.entry + 29],
  capsule: ["Crew module", e.sm, e.end + 1],
  shield: ["Heat shield", e.sm + 15, e.cover],
  chutes: ["Parachutes", e.cover - 5, e.splash + 6],
  hatch: ["Looking up at the chutes", e.drogue, e.splash],
  recovery: ["Recovery · telephoto", e.splash - 132, e.end + 1],
  helicopter: ["Recovery · airborne", e.splash - 125, e.end + 1],
  sea: ["Waterline", e.splash - 15, e.end + 1],
};

export const artemis2Cameras = Object.fromEntries(
  Object.entries(artemis2Windows).map(([id, [title]]) => [id, title]));

export const artemis2Cuts = [
  ...artemis2LaunchCuts,
  [e.arrays - 12, "orion"], [e.deployed, "wing"],
  [e.raise - 32, "wingAft"], [e.raiseEnd + 25, "upper"], [e.link - 10, "orion"],
  [e.signal, "wing"], [e.waste - 12, "orion"], [e.apogee - 30, "wingAft"],
  [e.apogeeEnd + 25, "upper"], [e.detach - 6, "wingAft"], [e.detach + 13, "release"],
  [e.detach + 50, "formation"], [e.detach + 240, "dock"], [e.approach + 110, "formation"],
  [e.side - 380, "dock"], [e.depart + 30, "formation"], [e.depart + 110, "earth"],
  [e.uss - 8, "engine"], [e.uss + 28, "earth"], [e.disposal - 6, "disposal"],
  [e.disposal + 20, "earth"], [e.cubes - 5, "cubes"], [e.cubes + 45, "earth"],
  [e.perigee - 24, "engine"], [e.perigee + 70, "earth"], [e.tli - 22, "earthWindow"],
  [e.tli + 1.2, "engine"], [e.tli + 98, "earthWindow"], [e.tli + 128, "wing"],
  [e.cutoff - 10, "engine"], [e.cutoff + 28, "earth"], [e.earthPhoto - 10, "earthWindow"],
  [e.earthPhoto + 40, "earth"], [e.vent - 12, "orion"], [e.vent + 24, "earth"],
  [e.pilot - 10, "wing"], [e.pilot + 55, "moon"], [e.suits - 10, "orion"],
  [e.suits + 25, "moon"], [e.otc3 - 7, "engine"], [e.otc3 + 23, "moon"],
  [e.record - 26, "earth"], [e.observe, "moon"], [e.set - 420, "pair"],
  [e.hidden + 5, "moon"], [e.flyby + 22, "wing"], [e.far - 18, "moon"],
  [e.rise - 240, "pair"], [e.aos, "earth"], [e.aos + 35, "moon"],
  [e.eclipse - 150, "eclipse"], [e.sunlight + 35, "moon"], [e.exit, "earth"],
  [e.rtc1 - 8, "engine"], [e.rtc1 + 24, "earth"], [e.garments - 8, "wing"],
  [e.garments + 22, "earth"], [e.returnLink - 8, "orion"], [e.returnLink + 25, "earth"],
  [e.rtc2 - 5, "engine"], [e.rtc2 + 16, "earth"], [e.rtc3 - 8, "engine"],
  [e.rtc3 + 18, "earth"], [e.sm - 43, "wing"], [e.sm, "orion"],
  [e.sm + 14, "capsule"], [e.cmRaise - 6, "shield"], [e.cmRaise + 22, "capsule"],
  [e.entry - 55, "entryWindow"], [e.entry + 29, "capsule"],
  [e.peak - 10, "shield"], [e.peak + 24, "capsule"], [e.cover - 5, "chutes"],
  [e.splash - 125, "recovery"],
  [e.splash - 17.5, "helicopter"],
].map(([t, id]) => [Math.round(t * 1000) / 1000, id]);

export function artemis2Available(f, id) {
  const window = artemis2Windows[id];
  return !!f && !!window && f.t >= window[1] && f.t < window[2];
}
export function artemis2Camera(mode, f) {
  if (!mode || !f) return "";
  const id = mode === "auto" ? artemis2Cuts.findLast(([time]) => f.t >= time)?.[1] : mode;
  return artemis2Available(f, id) ? id : "";
}
