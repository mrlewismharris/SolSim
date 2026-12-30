// All times are seconds from range zero on 15 January 1969. Moscow time
// in the contemporary reports was UTC+3. See docs/soyuz-history.md.
const start = Date.UTC(1969, 0, 15, 7, 4, 56, 800);
const utc = (day, h, m, s = 0) => (Date.UTC(1969, 0, day, h, m, s) - start) / 1000;
// Reconstructed field centres and WGS84 half extents of each 16 km inset.
// Keep the orbit, local terrain and Skadi sampling on the same footprint.
export const landingSites = {
  historical: { lat: 51.55, lon: 62.30, dx: .11533, dy: .07190 },
  planned: { lat: 49.97, lon: 72.65, dx: .11186, dy: .07195 },
};
const recorded = "Recorded";
// RGANTD records the duration of mated flight to the second. The
// announcements of initial capture and undocking have minute precision.
const undock = utc(16, 12, 55);
const jointFlight = 4 * 3600 + 33 * 60 + 49;
const firstCrossing = utc(16, 10, 56);
const secondCrossing = utc(16, 11, 27);
const firstWindow = utc(18, 5, 48, 49);
const impact = utc(18, 7, 59, 12);
const common = [
  ["pad", -1800, "Site 1 · Baikonur", "Boris Volynov, Yevgeny Khrunov and Aleksei Yeliseyev are aboard Soyuz 5. Vladimir Shatalov is already in orbit in Soyuz 4."],
  ["fault", -1500, "Instrument replacement", "An electrical fault threatens the launch. In the bitter cold Viktor Aleshin replaces an instrument and secures three of its four bolts. The engineers clear the rocket to fly."],
  ["retract", -1300, "Work platforms withdraw", "The launch team clears the last work areas around the rocket."],
  ["towers", -1200, "Service towers lower", "The towers move away. Four smaller arms still carry the weight of the launcher."],
  ["arm", -900, "Escape system armed", "In an emergency the tower motor can pull the crew clear."],
  ["start", -68, "Launch sequence", "The automatic sequence prepares the four side blocks and central core for ignition."],
  ["mast", -32, "Cable mast retracts", "The mast swings away from the launch vehicle."],
  ["ignite", -8, "Ignition", "Five engines light their twenty main combustion chambers above the flame trench."],
  ["countdown", -5, "Final countdown", "The engines build up thrust while the supports hold the stack."],
  ["intermediate", -4, "Intermediate thrust", "The turbopumps accelerate and the exhaust brightens."],
  ["thrust", -2, "Main thrust command", "The thrust approaches the weight of the fully fuelled rocket."],
  ["lift", 0, "Liftoff", "The rocket lifts off its supports. Soyuz 4 is already moving along the orbital plane that Soyuz 5 must reach.", recorded],
  ["full", 4, "Full thrust", "The four boosters and the core carry the crew clear of Site 1."],
  ["pitch", 8, "Pitch over", "The launcher turns east of north into the orbital plane of Soyuz 4."],
  ["maxq", 60.81, "Max Q", "The aerodynamic pressure reaches its peak."],
  ["throttle", 114, "Booster thrust reduction", "Thrust falls on the four side blocks ahead of staging."],
  ["split", 117, "Staging command", "The flight sequence starts releasing the side blocks."],
  ["links", 117.25, "Lower links release", "The booster tails can now swing out."],
  ["sideCut", 117.5, "Booster cutoff", "Thrust decays as the core begins pulling away."],
  ["free", 118, "The Korolev cross", "The four boosters tip away from the central Block A."],
  ["escape", 157, "Escape tower jettison", "The tower pulls away from the top of the fairing."],
  ["fairingCommand", 160.5, "Fairing command", "The release mechanism unlocks the two halves."],
  ["fairing", 161, "Fairing separation", "The shroud opens, exposing the folded solar panels."],
  ["preliminary", 283.5, "Core throttles down", "The upper stage prepares to fire through the open lattice."],
  ["third", 284.8, "Block I ignition", "The four main chambers of the upper stage ignite while it is still attached to the core."],
  ["cutoff", 285.7, "Core cutoff", "The central engine shuts down."],
  ["core", 286, "Core separation", "Block A falls behind as Block I continues to accelerate. From Soyuz 4 Shatalov can now see the exhaust trail."],
  ["skirt", 291, "Skirt jettison", "The panels around the upper stage engine fall away."],
  ["thirdCut", 525, "Upper stage cutoff", "The spacecraft and spent upper stage coast together."],
  ["deploy", 535, "Soyuz 5 separates", "The crew are in orbit. On the instrument panel a timer starts and the navigation globe turns.", recorded],
  ["arrays", 540, "Solar panels unfold", "The wings and antennas open on the first three-person Soyuz flight."],
  ["early", utc(15, 10, 5), "Early adjustment · estimate", "A short firing here helps match the initial orbit. Reports differ on whether this was separate from Volynov’s later correction."],
  ["earlyCut", utc(15, 10, 5, 3), "Coasting", "Soyuz 5 coasts towards its next rendezvous adjustment."],
  ["correction", utc(15, 14, 30), "Orbit correction", "Volynov turns the spacecraft manually and fires the main engine to set up the rendezvous."],
  ["correctionCut", utc(15, 14, 30, 4), "Correction complete", "The crew settle in for a cold first night in the orbital compartment."],
  ["trim", utc(16, 7, 17), "Rendezvous trim", "A final small adjustment brings the two orbits closer."],
  ["trimCut", utc(16, 7, 17) + 1.85, "Coast to rendezvous", "Soyuz 5 will be the passive target. Shatalov will bring Soyuz 4 to meet it."],
  ["rendezvous", utc(16, 7, 37), "Igla acquisition", "The automatic approach begins over the Pacific.", recorded],
  ["kilometre", utc(16, 7, 47, 55), "One kilometre apart", "Shatalov closes the last kilometre. Soon the crew will see a dot against the clouds.", recorded],
  ["handoff", utc(16, 8, 1), "Manual approach · 100 m", "Shatalov takes over from Igla. Volynov keeps the docking socket pointed at Soyuz 4."],
  ["hold", utc(16, 8, 5), "Station keeping", "The spacecraft pause over Africa to wait for television contact with Soviet ground stations."],
  ["approach", utc(16, 8, 17), "Final approach", "Shatalov brings the docking probe of Soyuz 4 into the socket of Soyuz 5."],
  ["dock", utc(16, 8, 20), "Docking with Soyuz 4", "Mechanical capture joins two crewed spacecraft in orbit for the first time.", recorded],
  ["latch", undock - jointFlight, "Docking joint secured", "The probe draws the docking rings together and the locking mechanism engages. The connection carries electricity but has no passage for the crew."],
  ["suits", utc(16, 8, 30), "Suiting up", "Volynov helps Khrunov and Yeliseyev into their Yastreb suits, then seals himself in the descent module."],
  ["eva", utc(16, 10, 55), "Spacewalk begins", "After depressurisation the orbital compartment serves as an airlock."],
  ["khrunov", firstCrossing, "Khrunov crosses", "Khrunov braces his gloves against the hatch rim and pauses halfway out above South America."],
  ["snag", firstCrossing + 30, "Umbilical snag", "Khrunov eases back into the hatch so Yeliseyev can free the cable from the life-support pack."],
  ["fan", firstCrossing + 49, "Suit fan stops", "The air in Khrunov’s suit is still. He feels for the switch below his helmet and restarts the fan."],
  ["swingIn", firstCrossing + 175, "Khrunov turns the rail", "At the Soyuz 4 hatch, Khrunov turns a handrail and swings his feet into the opening."],
  ["lookBack", firstCrossing + 215, "A look back", "The spacewalkers look across at one another from the two open hatches. Half the transfer is complete."],
  ["yeliseyev", secondCrossing, "Yeliseyev crosses", "With Khrunov inside Soyuz 4, Yeliseyev makes the second crossing within range of Soviet television receivers."],
  ["camera", secondCrossing + 17, "Camera lost", "A film camera floats out of Soyuz 5. The television transmission preserves a record of the crossing."],
  ["floatIn", secondCrossing + 194, "Yeliseyev glides inside", "Khrunov waits clear of the hatch. Yeliseyev lines up with the opening, releases the rail and floats through."],
  ["evaEnd", utc(16, 11, 32), "Transfer complete", "The men close the hatch of Soyuz 4. They have brought Shatalov letters and newspapers printed after he left Earth."],
  ["undock", undock, "Undocking", "The two spacecraft part after about four and a half hours together.", recorded],
  ["solo", utc(17, 6, 50, 47), "Soyuz 4 lands", "Shatalov, Khrunov and Yeliseyev land near Karaganda. Volynov remains aloft alone.", recorded],
  ["adjust", utc(17, 11, 46), "Solo orbit correction", "Volynov orients Soyuz 5 by hand and fires the engine during his 36th orbit. The exact time and size of this adjustment are estimates."],
  ["adjustCut", utc(17, 11, 46, 1), "Orbit adjusted", "Volynov continues work alone, conducting experiments and showing Earth to television viewers."],
  ["manual", utc(18, 5, 39), "Manual orientation", "Volynov has only about nine minutes of daylight to align the ship for the first braking opportunity."],
];

const historical = [
  ["missed", firstWindow, "First window missed", "Volynov needs two more minutes to line up the ship. There is no braking burn on this pass.", recorded],
  ["report", utc(18, 5, 56), "Baikal calls the ground", "Volynov reports the missed burn. Controllers tell him to use automatic guidance on the next orbit."],
  ["orient", utc(18, 7, 8), "Automatic orientation", "The backup programme turns the engine into the direction of travel."],
  ["retro", utc(18, 7, 20, 37), "Deorbit burn", "The engine fires beyond the reach of Soviet tracking stations."],
  ["retroCut", utc(18, 7, 23, 45), "Braking complete", "The orbit now intersects the atmosphere."],
  ["separate", utc(18, 7, 32, 41), "Failed separation", "The orbital module departs but the service module stays attached. Volynov reports that he can still see a solar panel."],
  ["entry", utc(18, 7, 40, 36), "Entry · 100 km", "Air begins to act on the solar panels. The bulky service module trails behind the capsule."],
  ["nose", utc(18, 7, 40, 44), "Nose-first re-entry", "The hatch faces the heat. Deceleration pulls Volynov out of his seat against the straps."],
  ["recorder", utc(18, 7, 41, 6), "Wire recorder", "Volynov switches on the recorder above his left shoulder. He describes the emergency on magnetic wire that might survive a fire."],
  ["seal", utc(18, 7, 41, 29), "Hatch seal overheats", "Volynov smells burning resin around the hatch. The titanium bulkhead holds."],
  ["release", utc(18, 7, 42, 5), "Service module breaks free", "The capsule tumbles, then turns its heat shield into the airflow. The cause of the delayed release remains uncertain."],
  ["peak", utc(18, 7, 45, 51) + .5, "Ballistic descent · peak load", "The uncontrolled descent subjects Volynov to about nine times his weight."],
  ["drogue", utc(18, 7, 47, 26) + .5, "Drogue · 10 km", "Volynov reports half a turn per second as the parachute sequence begins."],
  ["main", utc(18, 7, 48, 11) + .5, "Main parachute", "The canopy opens above the spinning spacecraft."],
  ["twist", utc(18, 7, 48, 18) + .5, "Lines twist", "The lines wind into a braid. They hold, then unwind and spin the capsule the other way."],
  ["shield", utc(18, 7, 51, 7) + .4, "Heat shield release", "The shield drops away, exposing the landing rockets."],
  ["rockets", impact - .7, "Landing rockets fail", "The capsule reaches the snow without the usual final braking impulse."],
  ["land", impact, "Crash landing", "The impact injures Volynov and breaks the roots of his front teeth. He survives the landing far short of the target.", recorded],
  ["open", impact + 14, "Hatch opens", "Volynov opens the hatch. Ash falls from the burnt seal and the metal around the opening has sharp edges."],
  ["egress", impact + 21, "Leaving the capsule", "He climbs carefully out of the smoky cabin in a flight suit and light leather shoes."],
  ["outside", impact + 34, "On the steppe", "Volynov stands beside the capsule in the snow. He recalled a temperature of −38°C."],
];

// The aircrew reported the position. Rescuers arrived separately.
// From touchdown the event times are screen time, with waits abridged.
const recovery = [
  ["airliner", impact + 45, "Passenger plane overhead", "Volynov recalled that a passing airliner spotted him. The aircraft type, route and altitude are illustrative."],
  ["reportPosition", impact + 55, "Position relayed", "The crew radios the location to the search teams. Volynov waits close to the still-warm capsule."],
  ["rescue", impact + 65, "Rescue parachutes", "The replay skips the wait for a separate search aircraft. Its rescue team descends under parachutes."],
  ["rescueLand", impact + 84, "Rescuers touch down", "The team lands in the snow and releases the harnesses. The wind carries the canopies clear."],
  ["approachCrew", impact + 90, "Across the snow", "The rescuers head for the scorched capsule. Volynov has stayed nearby for warmth."],
  ["found", impact + 102, "Contact with Volynov", "Three soldiers and a senior lieutenant reach Volynov. He asks whether his hair has turned grey."],
  ["end", impact + 114, "Rescue complete", "Volynov is safe. He rejoins his crewmates at Baikonur that evening."],
];

const planned = [
  ["retro", firstWindow, "First-window deorbit burn", "In this scenario Volynov completes alignment in time and fires the braking engine on the first pass."],
  ["retroCut", utc(18, 5, 51, 57), "Braking complete", "The spacecraft heads for the planned return corridor towards Karaganda."],
  ["separate", utc(18, 6, 0, 53), "Clean separation", "Both the orbital module and the service module fall clear, leaving the heat shield exposed."],
  ["entry", utc(18, 6, 8, 18), "Heat shield first · 100 km", "The heat shield takes the load and the hatch stays in the wake."],
  ["peak", utc(18, 6, 15, 44), "Guided descent · peak load", "The capsule uses lift to spread deceleration over a longer path."],
  ["drogue", utc(18, 6, 18, 9) + .3, "Drogue · 10 km", "The pilot parachutes extract the drogue, slowing the capsule."],
  ["main", utc(18, 6, 18, 54) + .3, "Main parachute", "The main canopy fills and its lines stay clear."],
  ["shield", utc(18, 6, 21, 56) + .3, "Heat shield release", "The shield drops away, exposing the landing rockets."],
  ["rockets", utc(18, 6, 30) - .7, "Landing rockets fire", "A brief burst from the solid motors softens the last metre of descent."],
  ["land", utc(18, 6, 30), "Soft landing", "Volynov touches down in the intended region near Karaganda, one orbit earlier than he did in 1969."],
  ["end", utc(18, 6, 31), "Recovery zone", "In this alternative outcome the capsule is within the area covered by the waiting recovery teams."],
];

function flightPlan(id, title, sequence, { nominal = false } = {}) {
  const events = sequence.map(([key, t, title, , grade = "Reconstructed"]) =>
    [key, Math.round(t * 1000) / 1000, title, nominal ? "Predicted" : grade]);
  const minor = new Set(["retract", "arm", "start", "mast", "countdown", "intermediate", "thrust",
    "full", "pitch", "throttle", "links", "sideCut", "fairingCommand", "preliminary", "cutoff",
    "earlyCut", "correctionCut", "trimCut", "adjustCut", "suits", "report"]);
  return {
    id, title, name: title,
    vehicle: "Soyuz · 11A511",
    site: "Baikonur · Site 1/5",
    motion: nominal ? "Predicted" : "Reconstructed",
    planned: nominal,
    start,
    lat: 45.9203,
    lon: 63.3423,
    heading: 62,
    events,
    phases: events.map(([key]) => key).filter(key => !minor.has(key)),
    notes: Object.fromEntries(sequence.map(([key, , , note]) => [key, note])),
  };
}
const times = m => Object.fromEntries(m.events.map(([key, t]) => [key, t]));
export const soyuz5 = flightPlan("soyuz5", "Soyuz 5", [...common, ...historical, ...recovery]);
export const soyuz5Planned = flightPlan("soyuz5-planned", "Soyuz 5 · Planned", [
  ...common.filter(([key]) => !["fault", "snag", "fan", "camera"].includes(key)), ...planned,
], { nominal: true });
export const events = times(soyuz5);
export const plannedEvents = times(soyuz5Planned);
// In the nominal case the command and release share one timeline stop.
plannedEvents.release = plannedEvents.separate;

export function soyuzSchedule(mission) {
  return mission.planned ? plannedEvents : events;
}
