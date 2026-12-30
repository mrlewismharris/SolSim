import { ages, marchEquinox } from "./ages.mjs";
import { astronomicalEvents } from "./astronomical-events.mjs";
import { solarBackdrop } from "./equinox.js";

// Each step has a title, explanation and activity.
export const lessons = {
  aurora: {
    title: "Auroras",
    intro: "Look north from Sweden, watch a curtain of light change shape, then compare it with the southern lights.",
    steps: [
      ["Why the poles glow",
        "Earth’s magnetic field guides energetic particles into the upper atmosphere near the magnetic poles. When they collide with atoms and molecules, the air gives off light.",
        "Look north from 64° N. Drag along the horizon to trace the green arc."],
      ["Colours at different heights",
        "Excited oxygen often glows green near 62 mi (100 km) and red higher up. Nitrogen can add blue or violet. The bright folds change as particles enter different parts of the atmosphere.",
        "Press Play to watch this simulated curtain move. Try changing the playback speed."],
      ["A second oval",
        "Magnetic field lines also reach the southern hemisphere. Here it is June, winter in Antarctica. A dark sky makes the southern lights easier to see.",
        "Compare this southern view with the first step. Where is the brightest band?"],
    ],
  },
  zodiac: {
    title: "Constellations and the zodiac",
    intro: "Follow the Sun’s annual path through the stars and find the constellation that brings the count to thirteen.",
    steps: [
      ["A pattern and a place",
        "The blue lines join stars into familiar patterns. Astronomers also divide the whole sky into named regions. The Sun is in Taurus here, even if it sits outside the lines of the bull.",
        "Zoom out to see neighbouring constellations. The simulator hides daylight so the stars remain visible."],
      ["The Sun’s path",
        "As Earth orbits, the Sun appears to move along a path called the ecliptic. The amber ticks mark where it crosses from one constellation into another. A month later it has reached Gemini.",
        "Use Back and Next to compare May and June. Watch the background shift around the centred Sun."],
      ["The thirteenth constellation",
        "In December the Sun crosses Ophiuchus, the serpent bearer. The ecliptic passes through thirteen constellations of unequal width. The twelve traditional zodiac signs each span thirty degrees.",
        "Read the Sun’s position under the age name. The age depends on the March equinox, even in December."],
    ],
  },
  precession: {
    title: "Axial precession",
    intro: "Track the March equinox across thousands of years and discover when the Sun moves from Pisces into Aquarius.",
    steps: [
      ["200 BC · Aries",
        "The Sun and Moon tug on Earth’s equatorial bulge. Its spin axis slowly changes direction, taking about 26,000 years to trace a circle. This moves the equinox westward against the stars.",
        "Find Aries along the amber line. Each step centres the Sun as it crosses the celestial equator northward."],
      ["2026 · Pisces",
        "Since 200 BC the equinox has moved about 31 degrees. The Sun now lies in Pisces. SolSim names each age for the constellation containing the Sun’s centre at the March equinox.",
        "Press ‹ in the age bar to return to the first Pisces equinox. Press it again to reach the start of Aries."],
      ["2326 · Still in Pisces",
        "Three centuries move the equinox about four degrees. That closes part of the gap to Aquarius. Ages have different lengths because the constellation boundaries are uneven.",
        "Compare the Sun with the tick towards Aquarius. Use › to jump straight to the next age."],
      ["2598 · Aquarius",
        "The moving equinox point crosses the official constellation boundary around 2597. In this model, 2598 is the first annual March equinox with the Sun’s centre in Aquarius.",
        "Use the arrows to visit more ages. Select the age name to centre the March equinox for any year on the clock."],
    ],
  },
  orbit: {
    title: "Orbital mechanics",
    intro: "Visit the International Space Station and experiment with the shape, speed and period of a model orbit.",
    steps: [
      ["Falling around Earth",
        "Gravity pulls the station towards Earth while its sideways motion carries it over the curving surface. A higher circular orbit takes longer to complete and needs a lower speed.",
        "Raise the altitude in the diagram. Press Play to compare with the station’s own orbit."],
      ["Stretch an orbit",
        "A short forward burn at the low point, or perigee, raises the opposite side of the orbit. The new high point is apogee. Earth lies at one focus of the ellipse.",
        "Raise the model’s apogee while keeping perigee at 249 mi (400 km). Compare the two speeds."],
      ["Equal time, different distances",
        "A satellite speeds up as it falls closer to Earth and slows as it climbs away. In equal time intervals the line from Earth to the satellite sweeps out equal areas.",
        "Move the time slider. The dots mark equal times. Where are they farthest apart?"],
    ],
  },
  assist: {
    title: "Gravity assists",
    intro: "Visit Jupiter and use a model flyby to change a spacecraft’s speed relative to the Sun.",
    steps: [
      ["Borrowing orbital motion",
        "Jupiter bends the spacecraft’s path. Far from Jupiter, its incoming and outgoing speeds match in the planet’s frame. In the Sun’s frame, Jupiter’s own orbital motion changes the result.",
        "Select Pass behind and Pass ahead. Which path adds speed relative to the Sun?"],
      ["A closer encounter",
        "A closer pass exposes the craft to stronger gravity. For the same approach speed, the trajectory turns through a larger angle. The model measures distance from Jupiter’s centre.",
        "Change the closest approach and watch the deflection angle. The model assumes a safe pass above the atmosphere."],
      ["Speed limits the turn",
        "A faster approach leaves less time for gravity to turn the spacecraft. Energy gained by the craft comes from the planet’s orbit. The effect on a massive planet is tiny.",
        "Increase the approach speed. Compare the bend and the change in Sun-relative speed."],
    ],
  },
  seasons: {
    title: "Seasons",
    intro: "Compare the line between day and night in March, June and December from the same position above Earth.",
    steps: [
      ["March · The equinox",
        "Earth’s axis tilts about 23.4 degrees from the perpendicular to its orbital plane. At the equinox neither pole leans towards the Sun. Day and night are nearly equal.",
        "Trace the boundary between daylight and darkness. Notice where it meets the poles."],
      ["June · Northern summer",
        "The north now tilts towards the Sun. Sunlight strikes the northern hemisphere more directly and the days are longer. Near the North Pole the Sun stays up all day.",
        "Drag to look down on the Arctic. Reset the demonstration to compare with December."],
      ["December · Southern summer",
        "Six months later the same tilt points the southern hemisphere towards the Sun. Longer days and steeper sunlight now warm the south while the Arctic spends the day in darkness.",
        "Switch to Photo for a pair of real solstice views. Compare the polar caps."],
    ],
  },
  eclipse: {
    title: "Eclipses",
    intro: "Stand in the Moon’s shadow, compare a ring of sunlight with totality and watch Earth’s shadow cross the Moon.",
    steps: [
      ["A total solar eclipse",
        "On 12 August 2026 the Moon completely covers the bright face of the Sun along a narrow path. The faint solar atmosphere, called the corona, becomes visible around the Moon.",
        "Press Play at 10× to watch sunlight reappear. Reset to return to maximum eclipse."],
      ["A ring of sunlight",
        "The Moon’s distance varies along its elliptical orbit. On 17 February 2026 it appears too small to cover the Sun completely, leaving a bright ring at maximum eclipse.",
        "Compare the edge of the Moon with the first step. Both views are simulations."],
      ["Earth in the middle",
        "During the lunar eclipse of 3 March 2026, the Moon crosses Earth’s shadow. Earth’s atmosphere filters and bends some sunlight into the shadow, giving the Moon a reddish colour.",
        "Zoom out to see the surrounding sky. Try other eclipse dates in Calendar."],
    ],
  },
};

export function demonstration(id, step) {
  switch (id) {
    case "aurora":
      return { type: "aurora", lat: step === 2 ? -74 : 64, lon: 19,
        location: step === 2 ? "Antarctica" : "Northern Sweden",
        time: Date.UTC(2026, step === 2 ? 5 : 11, 21, 23, 0, step === 1 ? 15 : 0) };
    case "zodiac":
      return solarBackdrop([Date.UTC(2026, 4, 24, 12), Date.UTC(2026, 5, 24, 12), Date.UTC(2026, 11, 10, 12)][step]);
    case "precession":
      return solarBackdrop(step === 3 ? ages().find(age => age.name === "Aquarius").start
        : marchEquinox([-199, 2026, 2326][step]));
    case "orbit":
      return { type: "camera", mode: ["third", "horizon", "bird"][step], speed: 100 };
    case "assist":
      return { type: "camera", body: "Jupiter", time: Date.UTC(2026, 0, 10, step * 2),
        yaw: [25, -25, 5][step], pitch: [20, 38, 65][step], speed: 1000 };
    case "seasons":
      return { type: "camera", body: "Earth", time: Date.UTC(2026, [2, 5, 11][step], step ? 21 : 20, 12), speed: 1000 };
    case "eclipse":
      return astronomicalEvents(2026, [8, 2, 3][step]).find(event => event.type === "eclipse");
  }
}
