import { beale } from "./sr71-site.mjs";

// The two measured speeds were averaged. Only their mean is published.
// Assign a modest split to illustrate the loss of speed on the return.
// See docs/sr71-flight.md for the course, timing and source disagreements.
export const recordKmh = 3529.56;
export const gateDistance = 25000;
// Whole milliseconds survive a trip through Date at either timing gate.
// These durations reproduce the mean at its published precision.
const first = 2120;
const firstEnd = first + 25.271;
const second = 3660;
const record = second + 25.731;
const timeline = [
  ["pad", -44, "Beale Air Force Base"],
  ["countdown", -33, "Afterburners"],
  ["roll", -28, "Brake release"],
  ["rotate", -4, "Rotation"],
  ["lift", 0, "Wheels up"],
  ["gearUp", 2, "Gear retracts"],
  ["refuel", 300, "Tanker contact · est."],
  ["release", 720, "Boom disconnects · est."],
  ["sound", 972.3, "Through Mach 1"],
  ["first", first, "Pass 1 · entry"],
  ["firstEnd", firstEnd, "Pass 1 · 25 km"],
  ["turn", 2240, "90° left"],
  ["right", 2490, "270° right"],
  ["second", second, "Pass 2 · entry"],
  ["unstart", second + 2, "Inlet unstart"],
  ["record", record, "Pass 2 · 25 km"],
  ["descend", 3760, "Return to northern California"],
  ["tower", 4960, "Beale tower pass"],
  ["approach", 4980, "270° to final"],
  ["gearDown", 5110, "Undercarriage down"],
  ["touch", 5210, "Touchdown"],
  ["chute", 5212, "Drag chute opens"],
  ["jettison", 5230, "Chute release"],
  ["end", 5260, "Rollout complete"],
];
export const events = Object.fromEntries(timeline.map(([key, t]) => [key, t]));

export const sr71 = {
  id: "sr71", title: "SR-71 Blackbird", name: "Speed record", vehicle: "SR-71A",
  site: "Beale AFB, California", motion: "Reconstructed",
  // Morning in California. The date is documented, the UTC clock is illustrative.
  start: Date.UTC(1976, 6, 28, 16),
  lat: beale.latitude * 180 / Math.PI, lon: beale.longitude * 180 / Math.PI,
  heading: beale.heading * 180 / Math.PI,
  events: timeline.map(row => [...row, "Reconstructed"]),
  phases: timeline.map(([key]) => key),
  notes: {
    pad: "28 July 1976 · Eldon Joersz and George Morgan try again after clouds spoiled the previous day’s measurements. All clock times are estimates.",
    countdown: "Two Pratt & Whitney J58s build thrust. The replay uses the modern runway alignment.",
    roll: "The wheels start turning. The takeoff run is reconstructed from typical Blackbird performance.",
    rotate: "Joersz raises the nose while the main wheels still carry the load.",
    lift: "Blackbird 61-7958 leaves Beale. The same aircraft set a closed-course record the day before.",
    gearUp: "The gear folds away as the jet accelerates.",
    refuel: "A typical SR-71 sortie started with a partial fuel load and a tanker rendezvous. This meeting is illustrative.",
    release: "The Blackbird breaks away to accelerate. The route to Edwards and the fuel estimates are reconstructed.",
    sound: "As the airspeed rises, shock waves form at the inlets. Watch the spikes move aft later in the climb.",
    first: "Joersz establishes 80,600 ft over Edwards. Both passes follow the same estimated line between gates 25 km apart.",
    firstEnd: "One pass is only half the test. Flying the other way reduces the effect of wind.",
    turn: "Joersz recalled a turn about 180 miles across, starting with a quarter turn to the left.",
    right: "A long right turn brings the crew back onto the line, facing the opposite way.",
    second: "The rules require the second entry to be within 300 ft of the first. The exit must be within 150 ft of entry.",
    unstart: "An inlet loses its shock pattern. Joersz checks the pitch-up to stay within the height limit. Side and timing are estimates.",
    record: "The mean of the two passes sets the record at 3,529.56 km/h (about 2,193 mph). The separate speeds are estimates.",
    descend: "The crew head back to Beale. The route and descent are illustrative.",
    tower: "Joersz recalled a fast pass over the control tower at right angles to the runway.",
    approach: "The crew pull up and turn through 270° to line up with the runway.",
    gearDown: "The three sets of wheels lower for landing.",
    touch: "The main wheels touch first. The nose settles as the Blackbird slows.",
    chute: "A parachute adds drag to shorten the landing run.",
    jettison: "The crew release the chute before it can foul the tail.",
    end: "Back at Beale. The record aircraft is preserved at the Museum of Aviation in Georgia.",
  },
};
