import { MathUtils, Vector3 } from "three";
import { apollo11, events as e } from "./apollo-events.mjs";
import { apolloOrbit, parkingOrbit } from "./apollo-orbit.js";
import { landingLatitude, landingLongitude } from "./apollo-descent.mjs";
import { columbiaOrbit } from "./apollo-columbia.mjs";

const { lerp, smoothstep, clamp, degToRad } = MathUtils;
const earthReturn = e.sm - 10000;
const lunarExit = e.teiEnd + 40000;
const north = new Vector3(0, 1, 0);
const nominalMoon = new Vector3(384400, 0, 0);
const sampleFlight = (t, moon = nominalMoon) =>
  apolloOrbit(apollo11.start + t * 1000, moon).pos.flight;
export const coordinates = (point) => ({
  latitude: Math.asin(point.y / point.length()),
  longitude: Math.atan2(-point.z, point.x),
});

// AS-506 Flight Evaluation Report, table 4-4. Reconstruct the coasts
// from separation to the report's simulated ocean impact coordinates.
const stages = [
  ["S-IC", e.split, e.apex, e.impact, 30.212, -74.038, 109],
  ["S-II", e.split2, e.apex2, e.impact2, 31.535, -34.844, 189],
].map(([name, split, apex, impact, lat, lon, peak]) => {
  const f = sampleFlight(split);
  const start = coordinates(f.point);
  return {
    name,
    split,
    apex,
    impact,
    peak,
    start,
    height: f.altitude,
    latitude: degToRad(lat),
    longitude: degToRad(lon),
  };
});
export function spentStages(t) {
  return stages
    .filter((s) => t >= s.split && t < s.impact + 10)
    .map((s) => {
      const progress = Math.min(1, (t - s.split) / (s.impact - s.split));
      const altitude =
        t < s.apex
          ? s.peak - (s.peak - s.height) * ((t - s.apex) / (s.split - s.apex)) ** 2
          : Math.max(0, s.peak * (1 - ((t - s.apex) / (s.impact - s.apex)) ** 2));
      return {
        name: s.name,
        latitude: lerp(s.start.latitude, s.latitude, progress),
        longitude: lerp(s.start.longitude, s.longitude, progress),
        altitude,
        impact: t >= s.impact,
        alpha: 1 - smoothstep(t, s.impact + 7, s.impact + 10),
      };
    });
}

// All camera weights are functions of GET. Rewinding, jumping over a
// burn or pausing halfway through it gives the same composition.
export function trackView(t) {
  const home = t >= e.tei;
  const lunar = smoothstep(t, e.balance, e.balance + 1800) - smoothstep(t, e.tei, e.teiEnd);
  const earth = 1 - smoothstep(t, e.tli, e.tliEnd) + smoothstep(t, earthReturn, e.sm - 3600);
  return { earth, lunar, transfer: 1 - lunar - earth, home };
}

// Distances between bodies use a schematic arc. Its progress follows the
// replay's radial distance tables, including the change of reference body.
export function transferFraction(f, moonDistance) {
  return clamp(
    f.local
      ? 1 - (1737.4 + f.altitude) / (moonDistance - 6371)
      : (f.point.length() - 6371) / (moonDistance - 6371),
    0,
    1,
  );
}

export function transferCourse(flight, home) {
  const { t, moon } = flight;
  const r = moon.length();
  const fraction = transferFraction(flight, r);
  const burn = home ? e.homeTrim : e.mcc;
  const cutoff = home ? e.homeEnd : e.mccEnd;
  const departure = home ? e.tei : e.tli;
  const injection = home ? e.teiEnd : e.tliEnd;
  const progress = smoothstep(t, departure, injection);
  // Exaggerate the pre-correction miss for legibility at inset scale.
  // Anchor the extrapolation at the spacecraft and relax it at cutoff.
  const miss = (1 - smoothstep(t, burn, cutoff)) * (home ? -1 : 1);
  const target = home ? 0 : 1;
  const past = [],
    future = [];
  for (let i = 0; i <= 56; i++) {
    const u = i / 56;
    past.push({ fraction: lerp(home ? 1 : 0, fraction, u), miss: 0 });
    future.push({ fraction: lerp(fraction, target, u * progress), miss: miss * u * u * progress });
  }
  return { fraction, past, future };
}

function orbitalPoint(t, body, flight) {
  const { lunarGeo } = body;
  const current = flight.t;
  const lunar = !!lunarGeo;
  if (
    lunar &&
    (body === flight.columbia || (body === flight && flight.eagle)) &&
    t >= e.undock &&
    t <= e.redock
  ) {
    const c = columbiaOrbit(t);
    return {
      latitude: landingLatitude,
      longitude: landingLongitude + c.angle,
      altitude: c.altitude,
    };
  }
  // Until ignition, keep projecting the parking orbit instead of silently
  // assuming the next injection or landing burn has already happened.
  if (!lunar && current <= e.tliEnd && t >= e.park) {
    return { ...coordinates(parkingOrbit(t)), altitude: 190 };
  }
  if (lunar && t > current && body !== flight.columbia && !(body === flight && flight.eagle)) {
    // Before LOI an unbraked vehicle continues past the limb. Blend the
    // tangent flight into the captured ellipse as the service engine fires.
    if (current < e.loiEnd && t > e.loi) {
      const start = Math.max(e.loi, current);
      const f = sampleFlight(start);
      const r = 1737.4 + f.altitude;
      const d = (t - start) * f.speed;
      const coast = f.lunarGeo.longitude - Math.atan2(d, r);
      const capture = sampleFlight(t);
      const angle = capture.lunarGeo.longitude - coast;
      const mix = smoothstep(current, e.loi, e.loiEnd);
      return {
        latitude: f.lunarGeo.latitude,
        longitude: coast + Math.atan2(Math.sin(angle), Math.cos(angle)) * mix,
        altitude: lerp(Math.hypot(r, d) - 1737.4, capture.altitude, mix),
      };
    }
    const next =
      current < e.doi ? e.doi : current < e.pdi ? e.pdi : current < e.tei ? e.tei : Infinity;
    if (t > next && current >= e.loiEnd && (current < e.pdi || current >= e.redock)) {
      const burn = sampleFlight(next);
      return {
        latitude: burn.lunarGeo.latitude,
        longitude: burn.lunarGeo.longitude - ((t - next) * 2 * Math.PI) / (119 * 60),
        altitude: burn.altitude,
      };
    }
  }
  // Evaluate the same replay between fixes. Only the short Earth return
  // arc needs sidereal rotation. Never advance the renderer's sky cache.
  const moon = flight.moon.clone();
  if (!lunar && current >= earthReturn)
    moon.applyAxisAngle(north, ((current - t) * 2 * Math.PI) / 86164);
  const f = sampleFlight(t, moon);
  return { ...(lunar ? f.lunarGeo : coordinates(f.point)), altitude: f.altitude };
}

export function localCourse(flight, body = flight) {
  const t = flight.t;
  const lunar = !!body.lunarGeo;
  const period = lunar ? 7140 : 5291;
  const isLM = flight.columbia && body !== flight.columbia && !(body === flight && flight.eagle);
  const start = lunar ? e.balance : t < e.balance ? 0 : earthReturn;
  const end = lunar ? lunarExit - 0.001 : t < e.balance ? e.injection : e.splash;
  let a = Math.max(start, t - period * 0.47),
    b = Math.min(end, t + period * 0.47);
  if (isLM) {
    a = Math.max(a, e.undock);
    b = Math.min(b, e.redock);
    if (t >= e.ascent) a = Math.max(a, e.ascent);
    else b = Math.min(b, e.touch);
  }
  if (t < 0) {
    a = 0;
    b = period * 0.47;
  }
  if (t >= e.splash) {
    a = e.entry;
    b = e.splash;
  }
  if (!lunar && t >= 0 && t < e.tliEnd) b = Math.max(b, t + period * 0.47);
  const now = { ...(body.lunarGeo ?? coordinates(body.point)), altitude: body.altitude };
  const segment = (limit) => {
    const points = [now];
    if (t >= e.touch && t < e.ascent && isLM) return points;
    const origin = clamp(t, start, end);
    if (limit === origin) return points;
    for (let i = 1; i <= 48; i++)
      points.push(orbitalPoint(lerp(origin, limit, i / 48), body, flight));
    return points;
  };
  return { now, past: segment(a), future: segment(b) };
}
