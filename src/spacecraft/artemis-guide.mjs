import { events as e } from "./artemis-events.mjs";

export const artemisIssues = {
  power: {
    title: "Four feeds switch off",
    text: "Four switches open in the service module’s power distribution unit. Controllers restore power to the affected circuits. The bay location and time are estimates.",
  },
  damage: {
    title: "Pieces of Avcoat break away",
    text: "Gas trapped under the charred surface cracks the heat shield between heating pulses. The cabin stays protected. The timing and pattern of damage are reconstructed.",
  },
  bolts: {
    title: "Separation bolts overheat",
    text: "Gaps around three of the four bolts let more heat reach the metal than expected. Erosion could let hot gas behind the shield. The affected locations and timing are illustrative.",
  },
};

export const artemisChapters = [];
function chapter(key, lead, duration, title, credit, caption) {
  const start = Math.round((e[key] - lead) * 1000) / 1000;
  artemisChapters.push({ key, start, end: Math.min(e.end, start + duration), title, credit, caption });
}

chapter("pad", 0, 16, "One more try at 39B", "16 Nov 2022",
  "Two earlier launch attempts ended on the pad. Tonight a leak brings a repair team back to the fuel lines. A range radar problem also costs time. The new target is 1:47 a.m. in Florida.");
chapter("deluge", 5, 12, "A curtain of water", "Mobile launcher",
  "Water pours onto the launcher to damp the pressure waves. Near the base of the orange core, sparks burn off hydrogen before the four liquid engines start.");
chapter("ignite", 2, 7, "Four engines first", "RS-25",
  "All four engines flew on space shuttles. The flight computers check their thrust before the two solid boosters commit this rocket to flight.");
chapter("lift", 1, 9, "The first flight of SLS", "Block 1",
  "The white boosters supply most of the thrust at liftoff. The umbilicals pull clear as the 98-metre stack leaves its supports.");
chapter("pitch", 0, 24, "Clearing the tower", "Ascent",
  "Orion rolls onto its course over the Atlantic. The view switches from across the water to a tracking camera. Choose Core · looking down to watch the pad shrink between the boosters.");
chapter("maxq", 7, 15, "Through maximum pressure", "Ascent",
  "The air thins faster than the rocket gains speed. The load from rushing air soon starts to fall. The throttle profile here is estimated.");
chapter("boosters", 10, 23, "Two empty casings", "Staging",
  "Thrust falls away in the five-segment boosters. Small separation motors push them clear. The four RS-25s continue to draw liquid hydrogen and oxygen from the core.");
chapter("fairing", 4, 20, "Uncovering Orion", "Protection",
  "Three panels peel off the service module. Five seconds later the tower pulls the protective cover off the capsule. Inside, instrumented mannequins stand in for astronauts.");
chapter("meco", 5, 36, "Passing the job upstairs", "Core cutoff",
  "Watch the core separate after its engines shut down. The single RL10 inside the adapter will perform two burns. The core falls back toward the Pacific.");
chapter("arrays", 4, 25, "Unfolding the wings", "Solar power",
  "Orion has four hinged solar wings. Highlights skips ahead partway through the twelve-minute deployment. Switch it off to see the complete motion.");
chapter("deployed", 21, 29, "A camera on each wing", "Orion",
  "Look back along the panels to the reflective crew module. Cameras on the wings give controllers a way to examine the spacecraft throughout the flight.");
chapter("raise", 3, 29, "Lifting the low point", "ICPS",
  "The first RL10 burn raises the low end of the orbit clear of Earth. The upper stage will restart as the stack comes back around.");
chapter("tli", 6, 24, "Leaving Earth orbit", "Injection",
  "The RL10 lights again. This burn takes about eighteen minutes. By cutoff, Orion will have enough speed to coast all the way out to the Moon.");
chapter("cutoff", 8, 15, "The long coast begins", "Upper stage",
  "Earth will keep slowing the spacecraft for days. The speed it loses buys altitude. The Moon moves a substantial fraction of the way around Earth before Orion arrives.");
chapter("detach", 6, 30, "Orion flies free", "About 08:42 UTC",
  "The broadcast switches from an animation to Orion’s view of the departing upper stage. Ten CubeSats ride on that stage. Timers release them later, outside Orion’s view.");
chapter("otc1", 4, 21, "A first engine check", "Course trim",
  "A reused shuttle manoeuvring engine fires on the European Service Module. This early correction gives controllers a chance to check the engine they will need behind the Moon.");
chapter("opf", 5, 26, "A burn behind the Moon", "21 Nov",
  "Earth has slipped behind the Moon. Orion runs its main engine for nearly two and a half minutes. The Moon’s gravity bends the flight path out toward a much higher orbit.");
chapter("outbound", 11, 24, "Over the far side", "First pass",
  "Orion skims about 130 km above the Moon. The surface fills the view. Watch the horizon curve away as the spacecraft climbs out again.");
chapter("link", 3, 14, "Silence at Mission Control", "23 Nov",
  "A change to the ground communications link interrupts contact for 47 minutes. Orion continues to operate autonomously. Engineers recover the stored flight data after the link returns.");
chapter("dri", 4, 23, "Into a distant retrograde orbit", "25 Nov",
  "Orion spends about six days circling opposite the Moon’s motion around Earth. The arc reaches so far out that the instruments use Earth as their reference again.");
chapter("eclipse", 8, 22, "Two worlds in line", "28 Nov",
  "The Moon begins to cover Earth. From Orion, the smaller world looks larger because it is much closer. Earth will disappear completely for about 53 minutes.");
chapter("far", 6, 19, "The farthest point", "28 Nov",
  "Orion reaches about 438,586 km from Earth’s centre. It has gone farther than any earlier spacecraft built to carry people to space and bring them home.");
chapter("drd", 5, 22, "Turning for home", "1 Dec",
  "A 105-second burn sends Orion back toward the Moon. The next close pass will use lunar gravity to help aim the capsule at Earth.");
chapter("power", 5, 16, "The power path", "4 Dec",
  "These circuits supply heaters and propulsion equipment. The interruption leaves navigation and communications working. Earlier trips affected a separate connection to the crew module.");
chapter("rpf", 5, 21, "The last big burn", "5 Dec",
  "The main engine fires for 207 seconds. This burn and a second swing past the Moon set up the narrow entry corridor back at Earth.");
chapter("inbound", 7, 19, "One last look", "Second pass",
  "The second low pass is again about 130 km above the lunar surface. Over the next six days the Moon shrinks behind Orion.");
chapter("sm", 5, 28, "Only the capsule returns", "11 Dec",
  "The service module has provided power, propulsion and cooling. Springs push the two modules apart. Only the crew module carries a heat shield for the return.");
chapter("entry", 4, 21, "Into the atmosphere", "Entry interface",
  "Orion arrives at nearly 11 kilometres per second. The broad heat shield faces the flow. The capsule steers by banking to change the direction of its lift.");
chapter("skip", 4, 20, "Climbing again", "Skip entry",
  "Lift carries Orion back into thinner air. Splitting the return into two heating pulses lets the capsule cover more distance and land closer to the recovery team.");
chapter("damage", 5, 18, "Between heat pulses", "Avcoat",
  "The outer layer chars to carry heat away. After recovery engineers will find missing pieces larger than they expected, a finding that changes plans for crewed flights.");
chapter("second", 3, 17, "Back into thick air", "Second entry",
  "The capsule descends again. A second heating pulse and several changes of bank bring it toward the target west of Baja California.");
chapter("bolts", 4, 17, "Four points of attachment", "Thermal protection",
  "The bolts that once joined the capsule to the service module pass through its heat shield. Each needs protection where metal meets Avcoat.");
chapter("cover", 5, 24, "Opening the parachute bay", "Descent",
  "Small parachutes pull off the forward cover. Two drogues steady the capsule while it is still moving too fast for the large main parachutes.");
chapter("mains", 6, 29, "Three mains take the load", "Descent",
  "Pilot parachutes draw out the three mains. Their skirts open in stages to limit the shock on the capsule and suspension lines.");
chapter("splash", 12, 25, "Back in the Pacific", "17:40 UTC",
  "Orion touches down near Guadalupe Island after 25 days and almost eleven hours. Watch the canopies fall away and the flotation bags inflate.");
chapter("end", 30, 30, "Waiting for USS Portland", "Recovery",
  "The replay ends on the water. Controllers kept Orion powered for another two hours to measure heat soaking into the cabin. Sailors then brought it into the ship’s flooded well deck.");
