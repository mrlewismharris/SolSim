import { events, plannedEvents } from "./soyuz-events.mjs";

// Each key names a flight event and the hardware in its inspection shot.
// Source limits and the reconstructed times are in docs/soyuz-history.md.
export const soyuzIssues = {
  fault: {
    title: "Electrical fault",
    text: "A faulty instrument threatens launch. Aleshin fits three of four bolts on its replacement. The bay and instrument are illustrative.",
  },
  snag: {
    title: "Suit cable snagged",
    text: "Khrunov’s umbilical catches on the life support pack by his knees. The cable carries power and communications to his suit.",
  },
  fan: {
    title: "Suit fan stopped",
    text: "Without ventilation, carbon dioxide can build up inside the suit. The switch below the helmet may have caught on the cable.",
  },
  separate: {
    title: "Failed separation",
    text: "The joint between the capsule and the service module hasn’t released. The service module still covers the heat shield.",
  },
  seal: {
    title: "Hatch seal overheating",
    text: "The hatch takes the heat of nose-first entry. Volynov smells burning resin.",
  },
  twist: {
    title: "Parachute lines twisted",
    text: "The spinning capsule has wound the lines together. As they unwind, the capsule will spin the other way.",
  },
  rockets: {
    title: "Landing rockets failed",
    text: "The rockets under the capsule fail to slow its fall. Impact is less than a second away.",
  },
};

// Both paths include the transfer. Only the historical return ends
// with the search for Volynov on the steppe.
function tour(e, planned) {
  const chapters = [];
  function add(key, lead, duration, title, credit, caption) {
    const start = Math.round(1000 * (e[key] - lead)) / 1000;
    const end = Math.min(e.end, Math.round(1000 * (start + duration)) / 1000);
    chapters.push({ key, start, end, title, credit, caption });
  }
  add("pad", 0, 16, "Three up, one down", planned ? "What if?" : "15 Jan 1969", planned
    ? "This is the Planned scenario. Boris Volynov will fly the same rendezvous and send his two crewmates home on Soyuz 4. We’ll see how he might have landed if everything had worked."
    : "Boris Volynov, Yevgeny Khrunov and Aleksei Yeliseyev are waiting at Baikonur. Their destination is another spacecraft. Only Volynov will return in this one.");
  if (!planned) add("fault", 5, 17, "Three bolts in the cold", "Launch crew",
    "An instrument has to be replaced high on the rocket. With his hands freezing, Viktor Aleshin manages to fasten three bolts. The team accepts the repair. The time shown is approximate.");
  add("towers", 2, 26, "Opening the launch table", "Site 1/5",
    "The tall service structures tip away. Look for the four small arms still holding the rocket at its waist. The railway behind them brought the launcher here on its side.");
  add("mast", 4, 13, "The last connections", "Countdown",
    "The cable mast swings clear. Above the spacecraft, a narrow escape tower can pull the crew free if the booster fails early in flight.");
  add("ignite", 4, 10, "Twenty flames", "Engine pit",
    "Four strap-on boosters surround the core. Each of the five engines feeds four large chambers. The smaller nozzles steer the rocket.");
  add("lift", 2, 10, "The weight comes off", "Baikonur",
    "As thrust overcomes the weight of the rocket, the counterweights swing the four support arms outward. Later in the climb Shatalov can see the trail from Soyuz 4.");
  add("pitch", 0, 22, "Looking back at the pad", "Ascent",
    "The vehicle turns northeast to match the orbit of Soyuz 4. The rail line and exhaust trench shrink below. The surrounding terrain uses modern survey data.");
  add("maxq", 6, 13, "Maximum pressure", "Estimate",
    "The rocket keeps accelerating, but the air gets thinner. Their combined effect on the airframe peaks around this point in the climb.");
  add("split", 7, 18, "The Korolev cross", "Staging",
    "Watch the four tails swing outward before the top joints let go. The spent boosters form a cross around the core, which keeps burning.");
  add("escape", 5, 18, "Under the shroud", "Ascent",
    "First the escape tower pulls away. Then the protective shell splits down the middle. The rounded compartment at the nose will serve as an airlock tomorrow.");
  add("third", 6, 20, "Fire through the lattice", "Block I",
    "The upper stage starts firing through the open truss while the core is still attached. After the core drops away, three panels come off the engine skirt.");
  add("deploy", 14, 32, "A ship of three parts", "7K-OK",
    "The last stage cuts off, coasts and releases Soyuz 5. Follow the solar wings as they unfold. They belong to the service module behind the bell-shaped return capsule.");
  add("early", 5, 13, "An early adjustment", "Estimate",
    "The orbital measurements suggest a small adjustment before Volynov’s main correction. Accounts differ on whether the engine fired separately here. The timing is an estimate.");
  add("correction", 5, 15, "Setting up a meeting", "Orbit trim",
    "A short burn changes the size of the orbit. Even a small change in the time for one lap alters where the two ships will meet the next day.");
  add("handoff", 0, 18, "Shatalov takes control", "16 Jan",
    "Vladimir Shatalov flies Soyuz 4 toward the docking socket of Soyuz 5. Volynov holds his ship steady. The automatic Igla system has brought them within about a hundred metres.");
  add("approach", 4, 18, "After the hold", "Rendezvous",
    "The pilots have delayed the final approach for television coverage. Look between the two round orbital compartments for the projecting probe on Soyuz 4.");
  add("dock", 10, 25, "First contact", "08:20 UTC",
    "The probe enters the cone. For the first time two spacecraft with people aboard have docked in orbit. The joint can carry electrical connections, but the crew cannot crawl through it.");
  add("latch", 5, 17, "A door to space", "Docked",
    "The probe draws the rings together and the joint locks. We estimate this moment by counting back the recorded 4 hours, 33 minutes and 49 seconds of joint flight from undocking.");
  add("eva", 5, 16, "The airlock opens", "Spacewalk",
    "Volynov seals himself in the return capsule and lets the air out of the orbital compartment. Shatalov has prepared the matching compartment on Soyuz 4.");
  add("khrunov", 5, planned ? 67 : 32, "Khrunov goes first", "Soyuz 5",
    "Over South America, Khrunov emerges headfirst. Watch him brace his gloves on the narrow rim and pause halfway out before he pushes off.");
  if (!planned) add("snag", 3, 19, "A cable catches", "Yastreb",
    "Khrunov backs into the hatch just far enough for Yeliseyev to free the cable. Now he can ease the pack and his boots through.");
  if (!planned) add("fan", 3, 17, "Air in the suit", "Yastreb",
    "Khrunov can no longer hear the fan or feel air moving. He can’t see the switch below his helmet. Watch him find it by touch and restart the fan.");
  add("khrunov", -76, 15, "Hand over hand", "Handrails",
    "Watch the right shoulder lead. The pressurised suit resists bending. Each push on a handrail keeps the whole body moving until the next grip.");
  add("khrunov", -106, 29, "Across the join", "Transfer",
    "The rails stop short of the docking ring. Khrunov has to secure his safety lines to Soyuz 4 before he can leave Soyuz 5 behind. The timing of each movement is estimated.");
  add("swingIn", 9, 34, "Swinging feet first", "Soyuz 4",
    "Khrunov turns the entry rail, grips it and swings both feet in a wide arc towards the hatch. Yeliseyev described this manoeuvre. The rail’s shape and hinge are estimated.");
  add("lookBack", 15, 40, "A look back", "Both hatches",
    "Khrunov steadies himself halfway inside and looks back at Yeliseyev in the other hatch. He will connect his power lead to Soyuz 4 so it can supply the second suit.");
  add("yeliseyev", 5, 35, "Yeliseyev follows", "Soyuz 5", planned
    ? "The second spacewalker follows the route across the docking joint. In this scenario the crew keep their film camera and complete the transfer without trouble."
    : "A film camera slips away. The ships are now in range of Soviet TV receivers. The recording shows Yeliseyev on the right and an animation on the left. Timing is approximate.");
  add("yeliseyev", -101, 27, "Between spacecraft", "Free float",
    "Yeliseyev briefly lets go. The lines keep him attached as he drifts away from the handrails. " +
    (planned ? "Watch the gloves open and reach back for the rail." : "The TV close-up on the right shows this crossing. Its exact time is unknown."));
  add("yeliseyev", -144, 20, "Mail from Earth", "Soyuz 4",
    "Shatalov is about to receive letters and newspapers printed after he took off. The men have brought them along on the first transfer between crewed spacecraft.");
  add("floatIn", 4, 50, "Gliding inside", "Soyuz 4",
    "Khrunov has moved to the far wall. Yeliseyev lets go, lines up with the opening and floats straight through. The feet-first orientation here is an estimate.");
  add("evaEnd", 5, 14, "A crew of three again", "Soyuz 4",
    "The receiving hatch closes. The orbital compartment can fill with air again. On the other side of the docking ring, Volynov is now alone.");
  add("undock", 4, 31, "Flying apart", "12:55 UTC",
    "After more than four hours together the spacecraft separate. Watch the gap open between the two docking faces as Soyuz 4 backs away.");
  add("solo", 4, 16, "One crew home", "17 Jan",
    "Shatalov, Khrunov and Yeliseyev land in Kazakhstan. Volynov has one more day in orbit. He will need daylight to set up his own return by eye.");
  add("adjust", 4, 13, "A last correction", "Orbit 36",
    "Volynov makes one more manual adjustment before his last night in orbit. The Soviet announcement identifies the orbit. The exact time and length of the burn are estimates.");
  add("manual", 4, 19, "Nine minutes of daylight", "18 Jan",
    "The ship has come out of shadow just before the first landing opportunity. Volynov needs a view of Earth to align the ship along all three axes before firing the engine.");
  if (!planned) add("missed", 6, 19, "The window closes", "05:48 UTC",
    "The engine stays silent. Volynov estimates he needed two more minutes. Mission control has already sent instructions for a second attempt under automatic control one orbit later.");
  add("retro", 6, 23, planned ? "First window" : "Braking out of contact", planned ? "What if?" : "Second window", planned
    ? "Suppose Volynov had finished aligning the ship in time. At the scheduled first opportunity the engine fires along the direction of travel, slowing Soyuz for a landing near Karaganda."
    : "On the next pass, automatic control lines up the engine. The spacecraft is out of contact with Soviet ground stations as the braking burn begins.");
  add("separate", 7, 22, planned ? "Three separate paths" : "Failed separation", planned ? "What if?" : "Return", planned
    ? "Both outer modules come away on command. Only the descent module remains. Its wide heat shield is now clear to face the air."
    : "The orbital compartment flies away. But Volynov can still see a solar panel through the window. That tells him the service module is still attached, covering the heat shield.");
  add("entry", 5, planned ? 31 : 12, planned ? "Heat shield first" : "The wrong end leads", "100 km", planned
    ? "The wide base leads. The capsule can use its small amount of lift to adjust how far it flies. The hatch stays sheltered behind the heat shield."
    : "The air catches the solar panels and pulls the service module behind the cabin. The exposed hatch now faces the oncoming air.");
  if (planned) {
    add("entry", -36, 65, "A protected hatch", "What if?",
      "On the historical flight Volynov faced the heat and switched on a wire recorder. Here the service module is gone. The hatch stays out of the hot airflow, and the capsule keeps its guidance.");
  } else {
    add("nose", 1, 12, "Nose-first re-entry", "Hatch",
      "The roof of the cabin takes the heat. Volynov should be pressed into his couch. Instead the straps are holding him down.");
    add("recorder", 2, 37, "The wire recorder", "Reconstruction",
      "Volynov reaches over his left shoulder and switches on a recorder. He describes what is happening so investigators will have a record on magnetic wire, which might survive a fire.");
    add("release", 5, 23, "The service module lets go", "About 85 km",
      "Volynov smells burning resin around the hatch. The joint finally gives way. The capsule tumbles and turns its shield into the flow. The cause of the release is still disputed.");
  }
  add("peak", 9, 21, planned ? "A lifting descent" : "Ballistic descent", planned ? "What if?" : "Ballistic", planned
    ? "With controlled lift the capsule can slow down over a longer path. Compare this height profile with the steeper ballistic return on the Historical timeline."
    : "With the shield leading again, the capsule falls without guidance. Accounts put the peak load near 9 g. This reconstruction reaches 8.35 g.");
  add("drogue", 5, 21, "The braking parachute", "10 km", planned
    ? "Small pilot parachutes pull out the drogue. Its job is to slow and steady the capsule before the much larger main canopy opens."
    : "The parachute sequence begins. Volynov reports spinning at roughly half a turn per second. The crew on the ground fear the main lines will tangle.");
  add("main", 5, 30, planned ? "An open canopy" : "The lines twist", "Parachute", planned
    ? "The main canopy inflates cleanly. With the lines straight, the descent module settles into a steady fall."
    : "The suspension lines wind together and the spin stops. The lines hold. The capsule turns back the other way as they unwind. The cycle repeats almost until impact.");
  add("shield", 5, 16, "Dropping the shield", "Descent",
    "The scorched shield drops away underneath the capsule. Behind it are the small solid rockets meant to slow the last part of the fall.");
  add("land", 13, 26, planned ? "Soft landing" : "Crash landing", planned ? "What if?" : "Kazakhstan", planned
    ? "The landing rockets fire just above the snow. The capsule settles near the planned recovery area, one orbit earlier than the actual landing."
    : "The landing rockets fail to slow the capsule. Accounts differ on how many fired. The hard landing breaks the roots of Volynov’s front teeth.");
  if (planned) {
    add("end", 17, 17, "Within the recovery zone", "What if?",
      "This landing is a simulation. Switch to Historical in the timeline to compare where Volynov actually came down and how the landing felt.");
    return chapters;
  }
  add("open", 0, 7, "Opening the hatch", "Pilot’s view",
    "Ash falls into the cabin as Volynov pulls the hatch inward. The fierce heat of entry has left sharp, hardened metal around the opening.");
  add("egress", 0, 13, "Over the rim", "Reconstruction",
    "Volynov squeezes past the rough edge and climbs down the outside of the capsule. He has only a flight suit and light leather shoes. The movements and timing are estimates.");
  add("outside", 0, 11, "Beside the capsule", "−38 °C",
    "Volynov recalled warming himself beside the scorched capsule. The search teams expected him hundreds of kilometres away. From here the replay shortens the wait for help.");
  add("airliner", 0, 10, "A passenger plane overhead", "Reconstruction",
    "A scheduled passenger flight passes over the steppe. Its crew spots the landing site. The aircraft shown is an Ilyushin Il-18, a period example. The actual type is unknown.");
  add("reportPosition", 0, 10, "A call from the air", "Aircrew",
    "The crew passes the coordinates to the search teams. The airliner flies on. Volynov is still waiting in the snow below.");
  add("rescue", 0, 19, "Parachutes in the sky", "Later",
    "Some time later, Volynov sees parachutes overhead. The rescuers have jumped from a separate search aircraft. Their descent and landing positions are reconstructed.");
  add("rescueLand", 0, 6, "Touchdown in the snow", "Rescue team",
    "The rescuers land one after another. Watch the lines go slack as the canopies fall downwind.");
  add("approachCrew", 0, 12, "The last few metres", "Rescue team",
    "Three soldiers and a senior lieutenant hurry across the snow toward the capsule. Volynov has survived the return alone.");
  add("found", 0, 12, "Back in company", "Volynov’s account",
    "As the rescuers reach him, Volynov asks if his hair has turned grey. They reassure him it hasn’t. By evening he is back with his crewmates at Baikonur.");
  return chapters;
}
export const soyuzChapters = tour(events, false);
export const plannedChapters = tour(plannedEvents, true);
