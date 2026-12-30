import { events as e } from "./sputnik-events.mjs";

// Keep the busy moments continuous. Give the four-way separation and the
// first signal their own lead-ins even when selected from the chapter menu.
export const sputnikChapters = [
  ["pad", e.pad, 14, "A railway into the steppe",
    "Follow the rails to the circular launch table. In August 1957 a U-2 photographed this remote site near Tyuratam. Two months later, the first artificial satellite would leave from here.",
    "site/tyuratam-1957.gif", "CIA · August 1957", "Aerial photograph of the railway, launch table and flared exhaust trench at Tyuratam"],
  ["retract", e.retract + 20, 31, "Hanging over the pit",
    "Watch the access towers fold back. Four smaller arms grip the shoulders of the side boosters. The rocket hangs over a deep channel that carries exhaust away from the pad."],
  ["ignite", e.ignite - 4, 12.5, "Twenty main chambers",
    "Look up through the turntable. Each of the five large engines feeds four main chambers. Twelve smaller nozzles around them steer the rocket."],
  ["lift", -4, 12, "The arms swing clear",
    "At 19:28:34 UTC, thrust lifts the rocket off its four supports. Counterweights pull the arms clear. The central engine is at full power while the side engines still have one more thrust step to go."],
  ["pitch", 8, 15, "A late engine",
    "Block G reaches full thrust about 1.2 seconds late. The steering chambers correct the pitch error. At 16 seconds a separate fault upsets the balance between kerosene and oxygen consumption."],
  ["maxq", e.maxq - 5, 12, "Through the lower atmosphere",
    "Speed is still rising, but air density is falling. Around this point the airflow puts its greatest pressure on the rocket. The time shown is an estimate."],
  ["split", e.throttle - 1, 18, "The Korolev cross",
    "First the boosters throttle back. Watch the tails pivot out before the upper joints let go. Look for three oxygen jets. Pressure readings suggest the vent on the fourth booster, Block V, stayed shut."],
  ["cutoff", e.cutoff - 6, 18, "One second early",
    "As the kerosene supply falters, chamber pressure falls and the turbine spins faster. A safety switch stops Block A about a second early, with PS-1 still under the cap."],
  ["deploy", e.deploy - 6, 16, "The first signal",
    "The cap springs free. As the 83.6 kg sphere leaves its mount, four antennas open and its two transmitters take turns sending pulses on 20.005 and 40.002 MHz."],
  ["reflector", e.deploy + 10, 12, "Which object did people see?",
    "The core carries two radar reflectors. Telemetry suggests only one opened. Many observers who thought they saw the 58 cm satellite actually saw this much larger stage."],
  ["sunrise", e.sunrise - 8, 21, "Sunlight on aluminium",
    "Watch the reflection move across the spinning shell. The polished finish helped control its temperature. Inside, silver-zinc batteries supplied power in sunlight and darkness alike.",
    "mockup.jpg", "NASA · model", "A model of Sputnik with antenna fittings on its polished shell"],
  ["apogee", e.apogee - 4, 13, "The high point",
    "Sputnik slows as it climbs to roughly 947 km above Earth. Compare its speed here with the next chapter, when it passes much closer to the atmosphere."],
  ["perigee", e.perigee - 6, 14, "Skimming the atmosphere",
    "At perigee, the satellite is moving fastest. Even here there are enough gas molecules to slow it slightly. Each pass lowers the far side of the next orbit."],
  ["return", e.return - 3, 13, "Around Earth once",
    "One burst of radio signals could have come from a rocket on its way down. Hearing the beeps return after a circuit of Earth confirmed the achievement."],
  ["tracking", e.tracking - 4, 14, "Listening from the ground",
    "Radio observers timed crossings of 40° north. This crossing on 7 October is one of the observations used to reconstruct the flight. Watch the latitude change."],
  ["silent", e.silent - 5, 14, "The batteries run down",
    "Listeners reported a weakening, continuous tone near the end. The last observations here are from 25 October. The exact moment the batteries gave out is unknown."],
  ["decay", e.decay, 12, "A shrinking ellipse",
    "By 9 December, atmospheric drag had lowered the high point of the orbit to about 600 km. Compare the altitude curve with the first revolution."],
  ["late", e.late, 12, "A faster lap",
    "The satellite now travels a shorter path closer to Earth. A lap takes about 91 minutes, five minutes less than it did on launch day."],
  ["entry", e.entry, 12, "The last pass",
    "As the orbit shrinks into denser air, drag builds rapidly. The date of re-entry is known. The precise time, path and breakup shown here are estimates."],
  ["end", e.end - 24, 24, "4 January 1958",
    "After about 92 days, Sputnik burned up in the atmosphere. Its brief radio transmissions and changing orbit had given observers a new way to study Earth from space."],
].map(([key, start, duration, title, caption, media, credit, alt]) =>
  ({ key, start, end: start + duration, title, caption, media, credit, alt }));

// One archival excerpt, replayed as an illustration. These are editorial
// cues, not claims about when or where the recording was made.
const cues = [e.deploy, e.return, e.tracking];
export function beaconCue(t) {
  const start = cues.find(time => t >= time && t < time + 4.392);
  return start === undefined ? null : t - start;
}
