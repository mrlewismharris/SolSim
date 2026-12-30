// Evening apparitions of the inner planets and dark-sky views of the
// outer planets. Coordinates and dates refer to the observer on Earth.
const capeTown = { location: "Cape Town", lat: -33.92, lon: 18.43 };
const flagstaff = { location: "Flagstaff", lat: 35.20, lon: -111.65 };
const observations = {
  Earth: [{ location: "Sun against the stars", lat: 35, lon: 0 }, "2026-05-24T12:00Z", "Taurus"],
  Mercury: [capeTown, "2027-09-19T17:15Z", "Virgo"],
  Venus: [capeTown, "2026-08-27T17:00Z", "Virgo"],
  Mars: [flagstaff, "2027-03-13T06:00Z", "Leo"],
  Jupiter: [flagstaff, "2026-01-31T06:00Z", "Gemini"],
  Saturn: [capeTown, "2026-11-11T20:00Z", "Cetus"],
  Uranus: [flagstaff, "2027-11-20T08:00Z", "Taurus"],
  Neptune: [capeTown, "2026-11-05T20:00Z", "Pisces"],
  Pluto: [capeTown, "2027-09-11T20:00Z", "Capricornus"],
};

export function planetSky(target) {
  const [place, date, constellation] = observations[target];
  return { type: "zodiac", target: target === "Earth" ? "Sun" : target, ...place, time: Date.parse(date), constellation };
}
