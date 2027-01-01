import { events as e } from "./artemis2-events.mjs";

export const artemis2Issues = {
  link: {
    title: "Houston can’t hear the crew",
    text: "Orion’s antenna still receives Houston. A ground relay configuration interrupts the return path for voice and data. Controllers restore the link. The event time is approximate.",
  },
  waste: {
    title: "A fault light during checkout",
    text: "A light blinks on the cabin toilet during activation. The crew and Houston troubleshoot it and restore service. The cutaway is illustrative and the timing approximate.",
  },
  vent: {
    title: "Wastewater backs up",
    text: "The urine tank drains too slowly through the overboard vent. The crew uses backup bags while controllers work to restore flow. The close-up shows the estimated outlet position. The restriction is internal.",
  },
  returnLink: {
    title: "Telemetry drops out",
    text: "A change in data rate interrupts the return link before the second correction. Houston restores two-way contact. The view shows the radio path on Orion. The time is approximate and no antenna failure is implied.",
  },
};

export const artemis2Chapters = [];
function chapter(key, lead, duration, title, credit, caption) {
  const start = Math.round((e[key] - lead) * 1000) / 1000;
  artemis2Chapters.push({ key, start, end: Math.min(e.end, start + duration), title, credit, caption });
}

chapter("pad", 0, 30, "Four aboard Integrity", "1 April 2026",
  "Reid Wiseman commands the first crewed flight of SLS. Victor Glover is the pilot. Christina Koch and Canada’s Jeremy Hansen are the mission specialists. Their name for Orion is Integrity.");
chapter("deluge", 14, 21, "The last half minute", "Kennedy · 39B",
  "An extended hold moved liftoff to 6:35 p.m. in Florida. Water floods the launcher to damp pressure waves. Sparks burn off hydrogen before the engines start.");
chapter("ignite", 2.64, 9, "Four liquid engines", "RS-25",
  "The orange core holds oxygen and hydrogen in separate tanks. The flight computers check all four engines before committing to booster ignition.");
chapter("lift", 0, 19, "Liftoff", "22:35 UTC",
  "The two white boosters deliver most of the thrust. Watch the umbilicals pull away. The stack climbs past the tower and begins to turn over the Atlantic.");
chapter("maxq", 9, 22, "Through maximum pressure", "Ascent",
  "Speed is still climbing, but the thinning air soon reduces the load on the rocket. The core engines throttle back up.");
chapter("boosters", 8, 27, "Two trails diverge", "Staging",
  "Small separation motors push the spent boosters clear of the core. The four RS-25s have nearly six more minutes to burn.");
chapter("fairing", 5, 21, "The windows clear", "Orion",
  "Three panels peel off the European Service Module. The abort tower then takes the protective cover off the crew module, opening the view through its windows.");
chapter("meco", 6, 50, "Core stage cutoff", "Main engines",
  "The core falls behind. Inside the adapter the RL10 engine extends its nozzle. Its first task is to lift the low point of this orbit clear of Earth.");
chapter("arrays", 5, 27, "Unfolding the wings", "Power",
  "Four wings open in sections. At each tip a camera can look back along the panels at the crew module. To see the whole deployment, turn off Highlights.");
chapter("deployed", 13, 28, "Power for the crew", "Earth orbit",
  "The arrays supply electricity for navigation, life support and communications. The crew has time to test these systems before leaving Earth orbit.");
chapter("raise", 5, 32, "Raising perigee", "ICPS",
  "Near the high point of this first orbit the upper stage fires its RL10. This short burn puts the low point about 185 km above Earth.");
chapter("link", 6, 17, "One-way traffic", "Relay network",
  "The crew can hear the ground. Houston, however, needs a working link in the opposite direction to monitor the spacecraft and talk to the crew.");
chapter("waste", 6, 18, "Setting up the cabin", "Life support",
  "In weightlessness the toilet relies on airflow to collect waste. The crew checks the system before settling into the long checkout orbit.");
chapter("apogee", 8, 26, "A much higher orbit", "RL10 restart",
  "The upper stage fires again near the low point. The far end of the orbit stretches to more than 70,000 km above Earth.");
chapter("apogeeEnd", 12, 21, "Time to test Integrity", "High Earth orbit",
  "The crew will spend most of a day checking systems. If a problem rules out the lunar flight, they can still return to Earth on this orbit.");
chapter("detach", 6, 33, "Orion flies free", "2 April UTC",
  "The upper stage now becomes a practice target. After spring release Integrity turns through half a revolution to point its nose back at the stage.");
chapter("manual", 8, 25, "Taking the controls", "Docking camera",
  "At roughly 90 metres the crew takes over. Small jets on the service module move the spacecraft. The camera looks out over the nose toward the open ring of the adapter.");
chapter("approach", 14, 25, "Inside the ring", "First approach",
  "The crew brings Orion within about nine metres of the stage. Look for the target inside the adapter. Both the hold distance and the approach path are estimates.");
chapter("side", 15, 28, "A second target", "Side approach",
  "After backing away, the crew lines up on a second mark on the side of the stage. This is a handling test. The two vehicles never dock.");
chapter("depart", 5, 25, "Backing away", "Automatic control",
  "Orion fires its small jets to move clear. The docking camera tracks the receding target to test how future crews might measure distance without GPS.");
chapter("uss", 5, 28, "Opening the distance", "Service module",
  "A second manoeuvre carries Orion farther from the spent stage. The two vehicles now have separate destinations.");
chapter("disposal", 4, 16, "The last RL10 firing", "Upper stage",
  "This brief burn aims the stage back toward the Pacific. The view follows the stage while the instruments continue to track Orion.");
chapter("cubes", 4, 37, "Four small passengers", "Stage adapter",
  "The adapter releases ATENEA, K-RadCube, TACHELES and the Saudi Space Weather CubeSat. The order and spring motions are illustrative. The stage later re-enters over the Pacific.");
chapter("perigee", 5, 28, "A second perigee raise", "Orion",
  "Near the top of the long orbit, Integrity adjusts its course for the return toward Earth. The next major burn will come as it swings through the low point.");
chapter("tli", 7, 31, "Departure for the Moon", "2 April · 23:49 UTC",
  "Orion’s main engine fires for five minutes and fifty seconds. These are the first people to leave Earth orbit since the crew of Apollo 17 in 1972.");
chapter("cutoff", 10, 22, "A free return", "Injection complete",
  "The Moon will be in the right place to bend the flight path back toward Earth. Follow the dashed line on the Earth–Moon track to see where the crew is going.");
chapter("earthPhoto", 3, 20, "Looking home", "3 April",
  "Wiseman photographs Earth through the window. The crew can see an entire hemisphere at once. The burn was so accurate that controllers cancel the next two planned corrections.");
chapter("vent", 6, 18, "Draining the tank", "4 April",
  "A new problem affects the line that carries urine overboard. Troubleshooting includes warming the vent. This is separate from the earlier fault light.");
chapter("pilot", 5, 20, "Flying in deep space", "Flight day 4",
  "Koch and Hansen take turns at the controls for 41 minutes. They test two thruster modes, one for rotation alone and one that also lets them move the spacecraft sideways, up, down, forward and back.");
chapter("suits", 5, 20, "Testing the pressure suits", "Flight day 5",
  "Inside the cabin the crew checks for leaks and tests how well they can move, eat and drink in pressurised suits. The suits can sustain them if the cabin loses pressure.");
chapter("otc3", 4, 26, "Fine adjustment", "6 April UTC",
  "A 17.5-second correction refines the flyby. The Moon is still moving along its orbit as Integrity approaches.");
chapter("soi", 6, 16, "A change of reference", "Lunar approach",
  "The gimbal switches to the Moon. Altitude now measures height above the lunar surface, and the speed readout follows motion relative to the Moon.");
chapter("record", 5, 20, "Beyond Apollo 13", "Human distance record",
  "The crew passes the distance reached by Jim Lovell, Jack Swigert and Fred Haise in 1970. Integrity will keep climbing away from Earth for about five more hours.");
chapter("observe", 2, 23, "Thirty observing targets", "Lunar science",
  "The crew takes turns at the windows with cameras and a list of targets. Low sunlight brings out ridges, crater walls and changes of colour.");
chapter("set", 6, 31, "Earthset", "Far side",
  "The near edge of Earth slips behind the Moon. Turn off Highlights to watch the whole disc disappear. The ground link drops near the end of Earthset.");
chapter("hidden", 13, 25, "The last sliver", "Lunar limb",
  "Earth disappears behind the lunar surface. The published times for radio contact are rounded and differ slightly from the calculated disc contacts.");
chapter("los", 4, 18, "Radio silence", "Deep Space Network",
  "The Moon interrupts the link for about forty minutes. Orion keeps recording. The ground must wait until the crew emerges to hear their observations.");
chapter("flyby", 10, 28, "Over the far side", "6 April · 23:00 UTC",
  "Integrity passes about 6,545 km above the surface. No engine fires here. Lunar gravity turns the spacecraft toward home without trapping it in orbit.");
chapter("far", 7, 18, "Farther than any crew", "Flight day 6",
  "At the top of the arc, Integrity is about 406,770 km above Earth. The spacecraft has already passed its closest point to the Moon.");
chapter("rise", 5, 32, "Earthrise", "Lunar limb",
  "The first slice of blue emerges beyond the far side. Earth grows back into view as Integrity moves along its return path.");
chapter("aos", 6, 23, "Houston answers", "Radio contact",
  "The Deep Space Network picks up Integrity again. The crew can report what they saw behind the Moon.");
chapter("eclipse", 5, 24, "An eclipse from Orion", "7 April UTC",
  "The Moon begins to cover the Sun. From the spacecraft it looks many times wider than the solar disc.");
chapter("total", 9, 24, "In the Moon’s shadow", "Totality",
  "For about 54 minutes the Moon blocks direct sunlight. The crew looks for brief flashes from impacts on the dark surface.");
chapter("sunrise", 7, 29, "Sunlight returns", "Eclipse exit",
  "The Sun appears at the opposite limb. The crew finishes its observing programme, then sorts the photographs and recordings for the science team.");
chapter("exit", 5, 16, "Leaving lunar space", "Return coast",
  "The instruments return to Earth as their reference. The crew reviews observations with the scientists in Houston.");
chapter("rtc1", 5, 25, "A small push home", "8 April UTC",
  "A fifteen-second firing changes the spacecraft’s velocity by less than half a metre per second. Small changes here move the eventual entry point by many kilometres.");
chapter("garments", 4, 19, "Preparing for gravity", "Flight day 8",
  "The crew tests compression garments for the return to Earth. Houston drops the planned radiation shelter demonstration to allow time for cabin preparations.");
chapter("returnLink", 5, 15, "A break in the data", "10 April UTC",
  "Ground controllers are preparing the next course adjustment when the spacecraft stops sending data during a rate change.");
chapter("rtc2", 4, 19, "Narrowing the corridor", "Flight day 9",
  "With communications restored, the crew monitors a nine-second burn. Entry must be steep enough to return safely while keeping heating and acceleration within limits.");
chapter("rtc3", 5, 21, "Final correction", "Flight day 10",
  "An eight-second firing fine-tunes the approach to the Pacific. The crew stows equipment and prepares the cabin for entry.");
chapter("sm", 8, 32, "Only the capsule returns", "23:33 UTC",
  "Springs push the European Service Module away. The engines and solar wings will burn up over the Pacific. The crew module has its own batteries and thrusters.");
chapter("cmRaise", 4, 26, "Heat shield forward", "Crew module",
  "The capsule fires its own jets to adjust the approach. The broad heat shield must face the flow as the spacecraft reaches the upper atmosphere.");
chapter("entry", 6, 26, "At the edge of the air", "Entry interface",
  "At about 122 km altitude the crew is moving faster than ten kilometres a second. Plasma around the capsule will interrupt radio contact for about six minutes.");
chapter("peak", 6, 24, "A shorter path through heat", "Avcoat",
  "A steeper descent limits the time gases can build up under the charred surface. After recovery engineers find nine areas of char loss, down from 103 on Artemis I.");
chapter("contact", 5, 18, "Through the blackout", "11 April UTC",
  "Houston hears the crew again. The capsule is descending toward the recovery area off the coast of California.");
chapter("cover", 5, 27, "The parachute bay opens", "Descent",
  "The forward cover lifts away. Two drogues steady the capsule and slow it enough for the main parachutes.");
chapter("mains", 7, 30, "Three orange and white mains", "Final descent",
  "Pilot chutes pull out the mains. Their skirts open in stages to limit the sudden pull on the lines and the crew.");
chapter("splash", 35, 49, "Back in the Pacific", "10 April · California",
  "Integrity touches down off San Diego after nine days, one hour and 32 minutes in flight. The crew stays aboard as the flotation bags inflate.");
chapter("end", 29, 29, "Recovery off San Diego", "USS John P. Murtha",
  "The replay ends afloat. Navy divers helped the astronauts out onto an inflatable raft. Helicopters took all four to the recovery ship for medical checks.");
