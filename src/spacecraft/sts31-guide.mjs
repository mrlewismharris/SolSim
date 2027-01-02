import { events as e } from "./sts31-events.mjs";

export const sts31Issues = {
  hold: {
    title: "Oxygen valve still open",
    text: "The countdown stops at T−31 seconds. The launch sequencer hasn’t closed the outboard fill and drain valve. The team cycles it manually. This reconstruction shows the oxygen connection beside the internal valve.",
  },
  jet: {
    title: "Aft jet fails to fire",
    text: "Jet L3A on the left pod fails during propellant settling. The crew deselect it and later isolate its supply manifold after signs of a leak. Other thrusters can do the work. NASA gives the time to the minute. The view is reconstructed.",
  },
  snag: {
    title: "Hubble’s second solar array stops",
    text: "The drive stops before the blanket can unroll fully. Hubble needs both wings to generate power. Controllers try again as Bruce McCandless and Kathryn Sullivan prepare to go outside. The timing and amount of travel are estimates.",
  },
  latch: {
    title: "Automatic door closure stops",
    text: "The crew must secure both doors before re-entry. A configuration warning interrupts the sequence. Engineers later suspect a slow signal from the right aft latch switch. This view and the timing are reconstructed.",
  },
};

export const sts31Chapters = [];
function add(key, lead, seconds, title, caption, media) {
  const start = Math.round((e[key] - lead) * 1000) / 1000;
  const end = Math.min(e.end, Math.round((start + seconds) * 1000) / 1000);
  const credit = media ? "NASA · " + media.split(".")[0].toUpperCase() : "STS-31 · Reconstruction";
  sts31Chapters.push({ key, title, start, end, caption, credit, media });
}

add("pad", 0, 15, "A second launch day",
  "An auxiliary power unit stopped the 10 April countdown. Two weeks later Discovery is ready again. Five astronauts and the Hubble Space Telescope are aboard.");
add("access", 3, 27, "Leaving the White Room",
  "Watch the bridge pull away from the crew hatch. The larger structure that gave workers access to Hubble has already swung clear.");
add("vent", 5, 19, "Clearing the tank",
  "The hood carries cold oxygen vapour away from the orange tank to prevent ice forming at its tip. The hood lifts, then the arm swings aside.");
add("hold", 8, 26, "A hold at 31 seconds",
  "The launch team stops the countdown for 2 minutes 52 seconds. SolSim’s clock measures actual time to liftoff, so it keeps moving through the hold.");
add("clear", 3, 21, "Cleared to go",
  "The valve now indicates closed. Watch water start flowing over the platform to protect Discovery from the sound of its own engines.");
add("ignite", 6.43, 20, "Three engines, then two boosters",
  "Sparks burn off excess hydrogen before the three main engines start. Once the solid motors ignite, eight hold-down bolts release the stack.");
add("roll", 0, 23, "Rolling east",
  "Discovery rolls onto its back as it pitches over the Atlantic. Look for the orange tank moving above the orbiter.");
add("maxq", 22.01, 56, "Through the thick air",
  "The main engines throttle down to reduce aerodynamic loads. Listen for the call to throttle up. A full blue gauge means 104% of the original rated power.");
add("split", 12, 22, "Booster separation",
  "The right booster burns out first. Small motors at both ends push the empty cases away. Recovery ships will collect them from the Atlantic.");
add("meco", 7, 18, "Main engines off",
  "The orbiter carries its three large engines home. The external tank has finished supplying them with liquid oxygen and hydrogen.");
add("tank", 5, 20, "The tank falls away",
  "The tank leaves on a path back into the atmosphere. Discovery still needs a long burn to raise the low point of its orbit.");
add("jet", 2, 16, "Settling propellant",
  "The smaller jets on the two pods can turn the orbiter and move it sideways or along its path. Watch the left pod as the crew check a failed jet.");
add("oms", 4, 20, "Climbing to Hubble’s orbit",
  "The engines on the two pods beside the tail fire for just over five minutes. This direct ascent skipped the usual first manoeuvre.");
add("doors", 4, 37, "Opening the bay",
  "The doors carry radiators that shed heat in orbit. Inside, a telescope nearly as wide as the bay rides between the wings.");
add("trim", 4, 18, "A nearly circular orbit",
  "A 137-second firing of the smaller jets trims the orbit to about 331 by 332 nautical miles. The crew can now prepare to lift Hubble out.", "S31-12-031.jpg");
add("grapple", 26, 35, "Hawley takes hold",
  "Steve Hawley guides the end of the Canadian arm onto Hubble’s grapple fixture. The arm will support the telescope until its antennas and solar wings are ready.");
add("unberth", 1, 29, "Out of the cradle",
  "With the restraints released, Hawley lifts the telescope slowly between the open doors. The arm can move the telescope in weightlessness, but it still has to stop eleven tonnes.");
add("unberth", -244, 22, "Above the bay",
  "Hawley moves Hubble forward and rolls it into position. The path between the recorded views is reconstructed.", "s31-04-027.jpg");
add("masts", 0, 22, "Swinging out the masts",
  "The two solar array carriers pivot away from the telescope. Each one holds a pair of flexible blankets rolled up for launch.");
add("antenna", 0, 22, "A link to the ground",
  "Two dish antennas swing out. They will send Hubble’s observations to Earth through relay satellites.");
add("arrays", 0, 40, "The first wing",
  "Watch two blankets unroll in opposite directions. This is Hubble’s original solar array design. Later servicing crews replaced it.");
add("snag", 39, 50, "The second wing stops",
  "The second array fails to deploy normally. On the ground, engineers have to decide whether the blanket is really under too much tension.");
add("retry", 3, 21, "A spacewalk on standby",
  "A second attempt gives only a partial extension. McCandless and Sullivan suit up and the crew lower the airlock pressure.", "s31-03-027.jpg");
add("resume", 11, 31, "One more attempt",
  "Controllers bypass the automatic tension check and send another command. The wing moves again. The astronauts can stay inside Discovery.");
add("unfurled", 10, 19, "Two wings in sunlight",
  "Both arrays are out. Controllers check the telescope before Hawley lets go, one orbit later than originally planned.", "S31-76-026.jpg");
add("deploy", 9, 26, "Release over Earth",
  "At 19:37:51 UTC on 25 April, Hawley releases Hubble. Look for the gap opening between the end of the arm and the telescope.");
add("separate", 3, 44, "Discovery moves clear",
  "Loren Shriver and Charlie Bolden move Discovery away. The telescope in the NASA footage is already free of the arm.");
add("separate2", 4, 15, "Staying within reach",
  "A second jet firing puts Discovery on station nearby. The crew can still return to Hubble if the ground team needs help.", "s31-76-039.jpg");
add("science", 0, 16, "The rest of the flight",
  "With Hubble on its own, the crew continue experiments including growing protein crystals. They also photograph Earth with IMAX cameras.");
add("close", 2, 24, "Packing up",
  "The arm is stowed and the crew begin closing the payload bay. The doors must form a smooth outer shell for entry.");
add("latch", 7, 17, "Checking the latches",
  "A warning interrupts automatic closure near the aft end of the starboard door. The crew switch to manual control.");
add("manual", 3, 35, "Secured for entry",
  "The crew finish latching the doors and confirm the bay is secure. Discovery can now turn tail-first for its return burn.");
add("retro", 6, 21, "Leaving orbit",
  "Both manoeuvring engines fire for 291 seconds. Slowing Discovery by about 174 metres per second brings its path down into the atmosphere.");
add("entry", 2, 17, "Back into the air",
  "Discovery crosses 400,000 feet. The nose is high so the black tiles underneath take the heating. The flight back to Edwards is an unpowered glide.");
add("peak", 6, 18, "Heat and bank",
  "Watch the glowing gas along the nose and wing edges. The crew manage the descent by banking. The timing and intensity of the glow are estimates.");
add("approach", 0, 61.54, "Final approach to Edwards",
  "Discovery is lined up with Runway 22. The concrete strip stretches 15,000 feet across the California desert.");
add("gear", 23.46, 42.46, "The last few seconds",
  "The landing gear takes six seconds to extend. With thirteen seconds left before contact, all three sets of wheels are locked down.");
add("touch", 0, 18, "Main wheels first",
  "The main wheels touch at 180 knots. Shriver holds the nose up for another twelve seconds as the orbiter slows.");
add("brake", 4, 47, "Carbon brakes",
  "Discovery is the first Shuttle to land with carbon brakes. The wheels stop just over a minute after the main gear touched the runway.");
add("end", 17, 17, "Five days in space",
  "Discovery’s tenth flight is over. Hubble is in orbit. A flaw in its primary mirror will lead to a very different Shuttle mission in 1993.", "s31-s-135.jpg");
