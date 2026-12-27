const cards = {
  sic: [
    "Saturn V · S-IC",
    "First stage",
    "Five F-1 engines powered liftoff. The centre engine shut down first, followed by the four outer engines just before staging.",
    "S-IC",
  ],
  sii: [
    "Saturn V · S-II",
    "Second stage",
    "Five hydrogen-fuelled J-2 engines accelerated Apollo 11 after the first stage separated.",
    "S-II",
  ],
  sivb: [
    "Saturn V · S-IVB",
    "Third stage",
    "The third stage put Apollo 11 into Earth orbit. Its J-2 engine restarted to send the spacecraft towards the Moon.",
    "S-IVB",
  ],
  fairing: [
    "Apollo spacecraft",
    "Saturn V payload",
    "Columbia rode above the adapter that enclosed Eagle. After leaving Earth orbit, Columbia turned around to dock with Eagle and pull it free.",
    "Apollo spacecraft",
  ],
  tower: [
    "Launch escape system",
    "Crew safety",
    "The tower could pull the command module away from the rocket in an emergency. Apollo 11 jettisoned it during the second-stage burn.",
    "Launch escape system",
  ],
  capsule: [
    "Columbia",
    "Command module",
    "Armstrong, Aldrin and Collins travelled to the Moon in Columbia. Collins piloted it in lunar orbit while Armstrong and Aldrin landed in Eagle.",
    "Command module Columbia",
  ],
  service: [
    "Columbia · Service module",
    "Propulsion and life support",
    "The service module supplied power, oxygen and propulsion. It separated from the command module before Earth re-entry.",
    "Apollo command and service module",
  ],
  descent: [
    "Eagle · Descent stage",
    "Lunar module",
    "The descent engine slowed Eagle for landing at Tranquility Base. The lower stage stayed on the Moon as the launch platform for the ascent stage.",
    "Apollo Lunar Module Eagle",
  ],
  ascent: [
    "Eagle · Ascent stage",
    "Lunar module",
    "The crew cabin and ascent engine carried Armstrong and Aldrin back into lunar orbit to rendezvous with Columbia.",
    "Apollo Lunar Module Eagle",
  ],
  terrain: [
    "Tranquility Base",
    "Lunar landing site",
    "Eagle landed here in the Sea of Tranquility on 20 July 1969.",
  ],
  armstrong: [
    "Neil Armstrong",
    "Commander",
    "Armstrong piloted Eagle to the landing site and was the first person to step onto the Moon.",
  ],
  aldrin: [
    "Buzz Aldrin",
    "Lunar module pilot",
    "Aldrin joined Armstrong on the surface and helped deploy the lunar experiments.",
  ],
  flag: [
    "Lunar Flag Assembly",
    "Tranquility Base",
    "A horizontal rod held the US flag out in the airless lunar environment.",
  ],
  solarWind: [
    "Solar Wind Composition Experiment",
    "Tranquility Base",
    "The crew exposed a sheet of foil to the solar wind and brought it back to Earth for analysis.",
  ],
  lunarTV: [
    "Lunar television camera",
    "Tranquility Base",
    "After the first steps, Armstrong moved the TV camera from Eagle’s equipment bay to a tripod to show the work around the lander.",
  ],
  seismometer: [
    "Passive seismic experiment",
    "Tranquility Base",
    "The seismometer recorded vibrations in the lunar surface.",
    "Apollo Lunar Surface Experiments Package",
  ],
  reflector: [
    "Laser retroreflector",
    "Tranquility Base",
    "The array reflects laser pulses back towards Earth so researchers can measure the distance to the Moon.",
    "Lunar Laser Ranging experiment",
  ],
  chutes: [
    "Columbia · Parachutes",
    "Earth landing system",
    "The parachutes slowed the command module for splashdown in the Pacific.",
    "Apollo command and service module",
  ],
  flotation: [
    "Columbia · Flotation equipment",
    "Recovery",
    "Inflatable bags helped right the command module after splashdown. The flotation collar steadied it during recovery.",
    "Apollo 11",
  ],
  vab: [
    "Vehicle Assembly Building",
    "Kennedy Space Center",
    "Crews assembled Saturn V on its mobile launcher in a high bay. The crawler carried the complete stack through the inverted-T door on 20 May 1969.",
  ],
  control: [
    "Launch Control Center",
    "Kennedy Space Center",
    "The launch team monitored the Saturn V and directed the countdown from the firing rooms beside the Vehicle Assembly Building.",
    "Launch Control Center",
  ],
  mobile: [
    "Mobile launcher",
    "Launch platform and umbilical tower",
    "The platform supported Saturn V during rollout and launch. Swing arms connected the tower to the rocket until departure.",
    "Mobile launcher platform",
  ],
  crawler: [
    "Crawler-transporter",
    "Rollout",
    "This tracked vehicle carried the mobile launcher and Saturn V from the Vehicle Assembly Building to Pad 39A.",
  ],
  pad: [
    "Launch Complex 39A",
    "Kennedy Space Center",
    "Apollo 11 lifted off from this pad on 16 July 1969. The flame trench carried the exhaust away from the launcher.",
    "Kennedy Space Center Launch Complex 39A",
  ],
};

// The same card applies to every visible child, including meshes loaded later.
export function apolloPart(group, key) {
  const [name, role, description, article = name] = cards[key];
  group.userData.inspection = {
    name,
    facts: "Apollo 11 · " + role,
    description,
    article,
    viewOnly: true,
  };
}
