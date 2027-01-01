import { events as e } from "./artemis-events.mjs";
import { launchEpoch } from "../camera/artemis-launch.mjs";

// The same program on YouTube has a different lead-in. Offsets here are
// for NASA's own MP4s. Use only mission coverage, skipping studio features,
// music and the long intervals without a live view. See docs/artemis-tv.md.
const launch = "KSC-20221116-VP-MMS01-0001-Artemis_I_Live_Launch_Coverage_4K_FULL_PROGRAM_lowbitrate";
const flyby = "jsc2022m000273_Artemis_I_Outbound_Powered_Flyby_Coverage_Part_1";
const insertion = "jsc2022m000275_Artemis_I_Distant_Retrograde_Insertion_Coverage_221125";
const departure = "art001m1503352130-Artemis_I_Orion_Prepares_to_Leave_DRO_221201_1732085";
const recovery = "jsc2023m000058_Artemis_I_Entry_Splashdown_Recovery_Coverage_221211_720";

// Start inclusive, end exclusive, archive ID, title, video time at MET 0.
export const artemisCoverage = [
  [e.pad, 534, launch, "Launch", launchEpoch],
  [1150, 1520, launch, "Solar wings", launchEpoch],
  [e.raise - 60, e.raiseEnd + 60, launch, "Perigee raise", launchEpoch],
  [e.tli - 60, e.detach + 164, launch, "Moon departure", launchEpoch],
  [e.opf - 90, e.outbound + 160, flyby, "Lunar flyby", 9253.1 - e.opf],
  [e.dri - 65, e.dri + 95, insertion, "Orbit insertion", 1345 - e.dri],
  [e.drd - 60, e.drd + 140, departure, "Orbit departure", 1404.5 - e.drd],
  [e.sm - 60, e.sm + 36, recovery, "Separation", 3615 - e.sm],
  [e.entry - 60, e.end + 1, recovery, "Entry & recovery", 6022.3 - e.splash],
];

// The PAO feed and the view out of Orion's hatch have different delays.
// Preserve the documented flight clock. Interpolate video time between
// the visible deployments and the switch to the recovery ship long lens.
const descent = [
  [e.entry, 4820.3], [e.drogue, 5772.5], [e.mains, 5844.8], [e.splash - 90, 5932.3],
];

export function artemisVideo(t) {
  const window = artemisCoverage.find(([start, end]) => t >= start && t < end);
  if (!window) return null;
  const [, end, id, title, offset] = window;
  let seconds = t + offset, rate = 1;
  if (t >= e.entry && t < e.splash - 90) {
    const i = descent.findIndex(([time]) => time > t);
    const [a, from] = descent[i - 1], [b, to] = descent[i];
    rate = (to - from) / (b - a);
    seconds = from + (t - a) * rate;
  }
  return { title, id, seconds, rate, end: end + offset,
    src: `https://images-assets.nasa.gov/video/${id}/${id}~medium.mp4` };
}
