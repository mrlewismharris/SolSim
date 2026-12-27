import {
  AngleBetween, Constellation, Ecliptic, Equator, EquatorFromVector, GeoVector,
  Horizon, KM_PER_AU, MakeTime, NextGlobalSolarEclipse, NextLunarEclipse, Observer,
  RotateVector, Rotation_EQJ_ECL, Rotation_EQJ_EQD, Search, SearchGlobalSolarEclipse,
  SearchLunarEclipse, SiderealTime, SphereFromVector, Spherical, VectorFromSphere,
} from "astronomy-engine";
import { Vector3 } from "three";

const engine = { source: "Astronomy Engine", sourceUrl: "https://github.com/cosinekitty/astronomy" };
const signed = degrees => (degrees + 540) % 360 - 180;

// A geographically distributed subset of public/places.json. The site is
// chosen for the actual UTC instant, not a fixed hemisphere or timezone.
const sites = [
  ["Anchorage", 61.22, -149.90], ["Honolulu", 21.31, -157.86], ["Papeete", -17.53, -149.57],
  ["Calgary", 51.08, -114.08], ["Flagstaff", 35.20, -111.65], ["Mexico City", 19.44, -99.13],
  ["Quito", -0.21, -78.50], ["Santiago", -33.45, -70.67], ["San Juan", 18.44, -66.13],
  ["Halifax", 44.65, -63.60], ["Nuuk", 64.20, -51.73], ["Rio de Janeiro", -22.92, -43.23],
  ["Ponta Delgada", 37.75, -25.67], ["Dakar", 14.72, -17.48], ["London", 51.50, -0.12],
  ["Lagos", 6.45, 3.39], ["Oslo", 59.92, 10.75], ["Cape Town", -33.92, 18.43],
  ["Cairo", 30.05, 31.25], ["Nairobi", -1.28, 36.81], ["Moscow", 55.75, 37.61],
  ["Antananarivo", -18.91, 47.51], ["Port Louis", -20.17, 57.50], ["Montevideo", -34.86, -56.17],
  ["Dubai", 25.23, 55.28], ["Malé", 4.17, 73.50], ["Almaty", 43.33, 76.91],
  ["Delhi", 28.67, 77.23], ["Singapore", 1.29, 103.85], ["Ulaanbaatar", 47.92, 106.91],
  ["Perth", -31.95, 115.84], ["Hong Kong", 22.31, 114.18], ["Yakutsk", 62.03, 129.74],
  ["Darwin", -12.43, 130.85], ["Tokyo", 35.69, 139.75], ["Sydney", -33.92, 151.18],
  ["Auckland", -36.85, 174.76], ["Suva", -18.13, 178.44],
].map(([location, lat, lon]) => ({ location, lat, lon, observer: new Observer(lat, lon, 0) }));

function nightSite(time, target, other) {
  const rotation = Rotation_EQJ_EQD(time);
  const ofDate = vector => EquatorFromVector(RotateVector(rotation, vector));
  const sun = ofDate(GeoVector("Sun", time, true));
  const radiant = typeof target !== "string" && ofDate(target);
  let best, score = -Infinity;
  for (const { location, lat, lon, observer } of sites) {
    const height = eq => Horizon(time, observer, eq.ra, eq.dec).altitude;
    const light = height(sun);
    if (light > (other ? -6 : -18)) continue;
    const first = radiant || Equator(target, time, observer, true, true);
    const second = other && Equator(other, time, observer, true, true);
    const altitude = Math.min(height(first), second ? height(second) : 90);
    if (altitude < 8) continue;
    const separation = second && AngleBetween(first.vec, second.vec);
    // Near an occultation, prefer a site where the planet clears the lunar limb.
    if (target === "Moon" && other && separation < 0.35) continue;
    const value = altitude - Math.max(0, light + 15);
    if (value > score) {
      score = value;
      best = { location, lat, lon, altitude, separation };
    }
  }
  return best;
}

// The site that maximises the target's altitude at a given solar elevation.
// Project toward the target along Earth's terminator, then offset sunward.
function terminatorSite(t, target, solarAltitude, location) {
  const sun = new Vector3().copy(GeoVector("Sun", t, true)).normalize();
  const direction = new Vector3().copy(target);
  const site = direction.clone().projectOnPlane(sun).normalize();
  site.addScaledVector(sun, Math.tan(solarAltitude * Math.PI / 180));
  const { lat, lon } = SphereFromVector(RotateVector(Rotation_EQJ_EQD(t), site));
  const altitude = 90 - site.angleTo(direction) * 180 / Math.PI;
  return { location, altitude, lat, lon: signed(lon - 15 * SiderealTime(t)) };
}

function solarSite(eclipse) {
  if (eclipse.latitude !== undefined) {
    return { location: "Path centre", lat: eclipse.latitude, lon: eclipse.longitude };
  }
  // Partial eclipses have no centre line on Earth. Prefer a clear horizon,
  // moving closer to sunrise/sunset if the discs would miss (e.g. Jan 1935).
  const t = eclipse.peak;
  const direction = GeoVector("Moon", t, true);
  const candidate = altitude => ({
    ...terminatorSite(t, direction, altitude, "Partial eclipse zone"), altitude,
  });
  const site = candidate(5);
  const observer = new Observer(site.lat, site.lon, 0);
  const sun = Equator("Sun", t, observer, true, true);
  const moon = Equator("Moon", t, observer, true, true);
  const radii = (695700 / sun.dist + 1737.4 / moon.dist) / KM_PER_AU;
  return AngleBetween(sun.vec, moon.vec) * Math.PI / 180 < radii ? site : candidate(0.5);
}

function eclipses(start, end, events) {
  for (const [target, first, next] of [
    ["Sun", SearchGlobalSolarEclipse, NextGlobalSolarEclipse],
    ["Moon", SearchLunarEclipse, NextLunarEclipse],
  ]) {
    // The new or full moon that seeds the search can precede the peak.
    for (let e = first(start.AddDays(-1)); e.peak.ut < end.ut; e = next(e.peak)) {
      if (e.peak.ut < start.ut) continue;
      const solar = target === "Sun";
      const time = +e.peak.date;
      const kind = e.kind;
      const label = kind[0].toUpperCase() + kind.slice(1);
      const description = solar
        ? kind === "total" ? "The Moon covers the Sun at the centre of the shadow."
          : kind === "annular" ? "A ring of sunlight surrounds the Moon at maximum eclipse."
          : "The Moon crosses part of the Sun’s disc near the horizon."
        : kind === "total" ? `The entire Moon passes into Earth’s shadow for about ${Math.round(2 * e.sd_total)} minutes.`
          : kind === "partial" ? "Earth’s dark central shadow crosses part of the Moon."
          : "The Moon dims subtly as it passes through Earth’s outer shadow.";
      events.push({
        id: `eclipse-${target}-${time}`, type: "eclipse", kind, time, target, description,
        title: `${label} ${solar ? "solar" : "lunar"} eclipse`,
        ...(solar ? solarSite(e) : nightSite(e.peak, target)), ...engine,
      });
    }
  }
}

// Geocentric conjunction in apparent ecliptic longitude, as defined by
// https://aa.usno.navy.mil/faq/asa_glossary. Sample each body only once
// per day, then refine crossings in either direction during retrograde motion.
const bodies = ["Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"];
const longitude = (body, t) => Ecliptic(GeoVector(body, t, true)).elon;
function conjunctions(start, end, events) {
  let previous = bodies.map(body => longitude(body, start));
  for (let day = start; day.ut < end.ut; day = day.AddDays(1)) {
    const tomorrow = day.AddDays(1);
    const current = bodies.map(body => longitude(body, tomorrow));
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const before = signed(previous[i] - previous[j]);
        const after = signed(current[i] - current[j]);
        if (before * after > 0 || Math.abs(after - before) > 180) continue;
        const target = bodies[i], other = bodies[j];
        const sign = Math.sign(after - before);
        const peak = Search(t => sign * signed(longitude(target, t) - longitude(other, t)), day, tomorrow);
        if (!peak) continue;
        const site = nightSite(peak, target, other);
        if (!site) continue; // No usable view away from solar glare.
        const time = +peak.date;
        events.push({
          id: `conjunction-${target}-${other}-${time}`, type: "conjunction", time, target, other,
          title: `${target} and ${other}`,
          description: `The pair share an ecliptic longitude. From ${site.location}, they appear ${site.separation.toFixed(2)}° apart.`,
          ...site, ...engine,
        });
      }
    }
    previous = current;
  }
}

// International Meteor Organization, 2026 Meteor Shower Calendar, Table 5.
// Solar longitude at peak, radiant RA and declination, all in J2000 degrees.
// Use the nominal stream longitude, not a fixed day of the Gregorian year.
const showerSource = "https://www.imo.net/files/meteor-shower/cal2026.pdf#page=25";
const showers = [
  ["Quadrantids", 283.15, 230, 49], ["Alpha Centaurids", 319.4, 211, -58],
  ["Lyrids", 32.32, 271, 34], ["Eta Aquariids", 45.5, 338, -1],
  ["Southern Delta Aquariids", 128, 340, -16], ["Perseids", 140, 48, 58],
  ["Aurigids", 158.6, 91, 39], ["Draconids", 195.4, 262, 54],
  ["Orionids", 208, 95, 16], ["Leonids", 235.27, 152, 22],
  ["Geminids", 262.2, 112, 33], ["Ursids", 270.7, 217, 76],
];
const ecliptic = Rotation_EQJ_ECL();
const solarLongitude = t => SphereFromVector(RotateVector(ecliptic, GeoVector("Sun", t, true))).lon;
function meteors(start, end, events) {
  const first = solarLongitude(start), last = solarLongitude(end);
  for (const [name, peakLongitude, ra, dec] of showers) {
    if (signed(first - peakLongitude) > 0 || signed(last - peakLongitude) <= 0) continue;
    const peak = Search(t => signed(solarLongitude(t) - peakLongitude), start, end);
    if (!peak) continue;
    const direction = VectorFromSphere(new Spherical(dec, ra, 1), peak);
    const site = nightSite(peak, direction) ?? terminatorSite(peak, direction, -19, "Night side");
    const radiant = Constellation(ra / 15, dec).name;
    events.push({
      id: `meteor-${peakLongitude}-${peak.date.getUTCFullYear()}`,
      type: "meteor", time: +peak.date, target: null, ra, dec,
      title: `${name} meteor shower`,
      description: `Estimated peak. Meteors appear to radiate from ${radiant}, ${Math.round(site.altitude)}° above the horizon here.`,
      ...site, source: "International Meteor Organization", sourceUrl: showerSource,
    });
  }
}

// Calendar months are one-based UTC. Event times are Unix milliseconds.
export function astronomicalEvents(year, month) {
  const start = MakeTime(new Date(Date.UTC(year, month - 1, 1)));
  const end = MakeTime(new Date(Date.UTC(year, month, 1)));
  const events = [];
  eclipses(start, end, events);
  conjunctions(start, end, events);
  meteors(start, end, events);
  return events.sort((a, b) => a.time - b.time);
}
