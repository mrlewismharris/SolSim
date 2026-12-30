import { MathUtils as M, Vector3 as V } from "three";
import { RotateVector, Rotation_EQJ_EQD, SiderealTime, Vector } from "astronomy-engine";
import { eciToGeodetic, geodeticToEcf } from "satellite.js";
import { events as e, vostok1 } from "./vostok-events.mjs";
import { brakeThrottle } from "./vostok-power.mjs";

const rad = Math.PI / 180, earth = 6371, period = 89.44 * 60;
const pole = new V(0, 1, 0), spin = 2 * Math.PI / 86164.0905;
const epoch = new Date(Date.UTC(1961, 3, 12, 6, 18, 27));
const t0 = (+epoch - vostok1.start) / 1000;
const sidereal = SiderealTime(epoch) * 15 * rad;
const theta = t => sidereal + spin * (t - t0);

// J2000 to equator of date. Propagate with conventional Z north, km and
// km/s. The renderer uses +Y north and −Z east at the prime meridian.
function ofDate(x, y, z) {
  const v = RotateVector(Rotation_EQJ_EQD(epoch), new Vector(x, y, z, epoch));
  return new V(v.x, v.y, v.z);
}
const world = v => new V(v.x, v.z, -v.y);
const normal = ({ latitude, longitude }) =>
  new V().setFromSphericalCoords(1, Math.PI / 2 - latitude, Math.PI / 2 + longitude);
const geoOf = (up, height) => ({
  latitude: Math.atan2(up.y, Math.hypot(up.x, up.z)), longitude: Math.atan2(-up.z, up.x), height,
});
function heading(up, degrees) {
  const east = pole.clone().cross(up).normalize();
  return up.clone().cross(east).applyAxisAngle(up, -degrees * rad);
}

// US Standard Atmosphere 1976, table 1. Density in kg/m³ every 5 km.
// Interpolate log density to avoid discontinuous accelerations in entry.
const density = [
  1.225, .73643, .41351, .19476, .08891, .040084, .01841, .0084634,
  .0039957, .0019663, .0010269, .0005681, .00030968, .00016321,
  8.2829e-5, 3.9921e-5, 1.8458e-5, 8.2195e-6, 3.44e-6, 1.3873e-6,
  5.6044e-7, 2.3325e-7, 9.6734e-8, 4.2794e-8, 2.2199e-8,
];
export function air(h) {
  if (h >= 120) return 0;
  const u = Math.max(0, h / 5), i = Math.floor(u);
  return density[i] * (density[i + 1] / density[i]) ** (u - i);
}

const omega = new V(0, 0, spin);
const ballisticCoefficient = 500; // kg/m², estimated for the sphere
function thrustAxis(p, v) {
  const axis = p.clone().cross(v).normalize();
  return v.clone().normalize().applyAxisAngle(axis, -9 * rad)
    .multiplyScalar(-Math.cos(rad)).addScaledVector(axis, -Math.sin(rad));
}

// Same direction in the rotating scene as in the inertial integrator.
export function retroAxis({ geocentric, motion, rotation }) {
  return thrustAxis(geocentric, motion.clone().add(rotation));
}

function acceleration(t, p, v) {
  const r = p.length(), f = 1.5 * .00108262668 * (6378.137 / r) ** 2;
  const a = p.clone().multiplyScalar(1 + f * (1 - 5 * (p.z / r) ** 2));
  a.z += 2 * f * p.z;
  a.multiplyScalar(-398600.4418 / r ** 3);
  if (t > e.retro && t < e.retroCut) {
    // Symmetric ramps at the measured rise and pressure loss. The
    // integrated impulse is 132 m/s. Cant is fitted, not telemetry.
    const rise = e.nominal - e.retro, fall = e.retroCut - e.loss;
    const duration = e.retroCut - e.retro - (rise + fall) / 2;
    a.addScaledVector(thrustAxis(p, v), .132 * brakeThrottle(t) / duration);
  }
  if (r < 6500) {
    const relative = v.clone().sub(omega.clone().cross(p));
    const rho = air(eciToGeodetic(p, 0).height);
    a.addScaledVector(relative, -500 * rho * relative.length() / ballisticCoefficient);
  }
  return a;
}

// Cache a short vector ephemeris once, independent of playback history.
// Shorter RK4 steps resolve the braking transient and peak drag. End a
// step at every thrust change so no sample straddles a change in slope.
function advance({ t, p, v }, next) {
  const h = next - t;
  const add = (x, y, dt) => x.clone().addScaledVector(y, dt);
  const a1 = acceleration(t, p, v);
  const v2 = add(v, a1, h / 2);
  const a2 = acceleration(t + h / 2, add(p, v, h / 2), v2);
  const v3 = add(v, a2, h / 2);
  const a3 = acceleration(t + h / 2, add(p, v2, h / 2), v3);
  const v4 = add(v, a3, h);
  const a4 = acceleration(next, add(p, v3, h), v4);
  const sum = (x, a, b, c, d) => add(x, a, h / 6)
    .addScaledVector(b, h / 3).addScaledVector(c, h / 3).addScaledVector(d, h / 6);
  return { t: next, p: sum(p, v, v2, v3, v4), v: sum(v, a1, a2, a3, a4) };
}

function propagate() {
  // Gammal & Tuchin (2025), table 11, first row. The first whole UTC
  // second following separation is 0.20 s after the release contact.
  const initial = {
    t: t0, p: ofDate(2248.5451, 1819.5039, 5887.2834), v: ofDate(-6.248684, 4.624573, .958950),
  };
  const rows = [advance(initial, e.thirdCut), initial];
  for (const [end, step] of [[e.retro, 8], [e.nominal, .5], [e.loss, .5],
    [e.retroCut, .5], [e.entry, 4], [e.eject, .5]]) {
    while (rows.at(-1).t < end) {
      const last = rows.at(-1);
      rows.push(advance(last, Math.min(end, last.t + step)));
    }
  }
  return rows;
}

function bracket(rows, t) {
  let a = 0, b = rows.length - 1;
  while (b > a + 1) {
    const mid = (a + b) >> 1;
    if (rows[mid].t <= t) a = mid;
    else b = mid;
  }
  const dt = rows[b].t - rows[a].t;
  return [rows[a], rows[b], dt, (t - rows[a].t) / dt];
}

function interpolate(rows, t) {
  const [a, b, dt, u] = bracket(rows, t);
  return a.p.clone().lerp(b.p, u * u * (3 - 2 * u))
    .addScaledVector(a.v, dt * u * (1 - u) ** 2)
    .addScaledVector(b.v, -dt * u * u * (1 - u));
}
let ephemeris;
const orbitGeo = t => eciToGeodetic(interpolate(ephemeris ??= propagate(), t), theta(t));

// Spherical logarithm in the local map frame. The vertical component
// stores altitude separately, not height above a flat tangent plane.
function chart(latitude, longitude, bearing) {
  const up = normal({ latitude: latitude * rad, longitude: longitude * rad });
  const along = heading(up, bearing), across = along.clone().cross(up);
  function local(geo) {
    const n = normal(geo), angle = up.angleTo(n);
    const scale = angle ? earth * angle / Math.sin(angle) : earth;
    return new V(n.dot(along) * scale, geo.height, n.dot(across) * scale);
  }
  function geography({ x, y, z }) {
    const angle = Math.hypot(x, z) / earth;
    const scale = angle ? Math.sin(angle) / (earth * angle) : 1 / earth;
    const n = up.clone().multiplyScalar(Math.cos(angle))
      .addScaledVector(along, scale * x).addScaledVector(across, scale * z);
    return geoOf(n, y);
  }
  function boundary(t) {
    const p = local(orbitGeo(t)), before = local(orbitGeo(t - .01));
    return { t, p, v: p.clone().sub(before).multiplyScalar(100) };
  }
  return { geography, boundary };
}

const pad = chart(vostok1.lat, vostok1.lon, vostok1.heading);
const field = chart(51 + 16 / 60, 45 + 59 / 60, 40);
const row = (t, x, y, z, vx, vy, vz, pitch) =>
  ({ t, p: new V(x, y, z), v: new V(vx, vy, vz), pitch });

// Estimated downrange, altitude and crossrange in km, slopes in km/s
// and pitch from vertical. Neither integrated thrust nor the timing
// contacts in NIIP-5 are direct measurements of velocity over Earth.
function ascentArc() {
  return [
    row(0, 0, 0, 0, 0, 0, 0, 0),
    row(e.full, 0, .034, 0, 0, .014, 0, 0),
    row(e.pitch, 0, .098, 0, 0, .029, 0, 0),
    row(20, .020, .795, 0, .005, .090, 0, 5),
    row(40, .685, 3.86, -.001, .066, .227, -.0001, 17),
    row(60, 3.47, 10.27, -.005, .232, .422, -.0004, 29),
    row(80, 11.25, 21.2, -.020, .580, .680, -.0013, 40),
    row(100, 28.22, 37.44, -.060, 1.142, .958, -.0023, 49),
    row(e.throttle, 49.24, 53.22, -.099, 1.66, 1.15, -.003, 54),
    row(e.free, 59.14, 59.96, -.115, 1.79, 1.19, -.002, 55),
    row(e.backup, 687.5, 166, 3.7, 5.51, .167, .050, 87),
    row(e.core, 733.8, 167.3, 4.1, 5.60, .15, .048, 88),
    { ...pad.boundary(e.thirdCut), pitch: 90 },
  ];
}

// Independent atmospheric paths. The geometry starts at the same seat
// centre with a 20 m/s ejection impulse. The reserve opens in two steps.
// Touchdown times constrain the curves more tightly than the wind does.
function landingArcs() {
  const start = field.boundary(e.eject);
  const pilot = { ...start, v: start.v.clone().add(new V(0, Math.sqrt(39), 19).multiplyScalar(.001)) };
  return {
    capsule: [
      start,
      row(e.capsuleDrogue, -.814, 4, -1.892, .005, -.114, .0006),
      row(e.capsuleDrogue + 6, -.784, 3.505, -1.888, .005, -.056, .001),
      row(e.capsuleMain, -.692, 2.5, -1.861, .005, -.05, .0017),
      row(e.capsuleMain + 8, -.651, 2.221, -1.846, .005, -.018, .002),
      row(e.capsuleLand, 0, 0, -1.5, .003, -.011, .002),
    ],
    pilot: [
      pilot,
      row(e.eject + 5, -.921, 6.42, -1.84, .006, -.100, .008),
      row(e.main, -.756, 3.5, -1.627, .003, -.057, .004),
      row(e.main + 5, -.741, 3.34, -1.607, .003, -.009, .004),
      row(e.reserve, -.337, 2, -.955, .002, -.0073, .004),
      row(e.reserveOpen, -.288, 1.82, -.854, .002, -.0071, .004),
      row(e.land - 8, -.002, .04, -.007, .0005, -.005, .0017),
      row(e.land, 0, 0, 0, 0, -.005, 0),
    ],
  };
}

let ascent, landing;
function localAt(t, capsule) {
  landing ??= landingArcs();
  return capsule ? interpolate(landing.capsule, Math.min(t, e.capsuleLand))
    : interpolate(landing.pilot, Math.min(t, e.land));
}

export function vostokGeo(t, capsule = false) {
  if (t < e.thirdCut) return pad.geography(interpolate(ascent ??= ascentArc(), Math.max(t, 0)));
  if (t < e.eject) return orbitGeo(t);
  return field.geography(localAt(t, capsule));
}

function kinematics(t, capsule = false) {
  const geo = vostokGeo(t, capsule), altitude = geo.height, up = normal(geo);
  const point = up.clone().multiplyScalar(earth + altitude);
  const physical = time => world(geodeticToEcf(vostokGeo(time, capsule)));
  const geocentric = world(geodeticToEcf(geo));
  // One-sided at instantaneous ejection. Do not differentiate through
  // the switch to the pilot, or average touchdown with a stationary pose.
  let motion = new V();
  if (t > 0 && t < (capsule ? e.capsuleLand : e.land)) {
    const left = Math.max(t - .01, t >= e.eject ? e.eject : 0);
    const right = Math.min(t + .01, t < e.eject ? e.eject : capsule ? e.capsuleLand : e.land);
    motion = physical(right).sub(physical(left)).divideScalar(right - left);
  }
  const rotation = pole.clone().cross(geocentric).multiplyScalar(spin);
  const inertial = motion.clone().add(rotation).applyAxisAngle(pole, theta(t));
  const velocity = new V(inertial.x, -inertial.z, inertial.y);
  return {
    geo, point, geocentric, altitude, up, motion, rotation, velocity,
    speed: motion.length(), inertialSpeed: velocity.length(),
  };
}

export function vostokOrbit(date) {
  const t = (+date - vostok1.start) / 1000, time = M.clamp(t, e.pad, e.end);
  const state = kinematics(time);
  const { geo, up, motion, rotation, velocity } = state;
  const track = motion.clone().addScaledVector(rotation, M.smoothstep(t, e.free, e.thirdCut)
    * (1 - M.smoothstep(t, e.entry, e.peak))).projectOnPlane(up).normalize();
  const forward = heading(up, vostok1.heading)
    .lerp(track, M.smoothstep(t, e.pitch, 30))
    .lerp(heading(up, 40), M.smoothstep(t, e.peak, e.hatch)).normalize();
  const right = forward.clone().cross(up).normalize();
  let pitch = t <= 0 ? 0 : 90;
  if (t > 0 && t < e.thirdCut) {
    const [a, b, , u] = bracket(ascent, t);
    pitch = M.lerp(a.pitch, b.pitch, u);
  }
  const stage = t < e.free ? "Vostok-K" : t < e.core ? "Block A" : t < e.deploy ? "Block E"
    : t < e.retro ? "Vostok 1" : t < e.retroCut ? "Retrofire" : t < e.separate ? "Combined flight"
    : t < e.eject ? "Descent module" : t < e.main ? "Ejection seat" : t < e.land ? "Gagarin" : "Landed";
  const flight = {
    ...state, t, e, stage, forward, right, pitch, landingMotion: t >= e.eject,
    capsuleOffset: new V(), landingOffset: new V(),
  };
  if (time >= e.eject) {
    const pilot = localAt(time, false);
    flight.landingOffset.copy(pilot).multiplyScalar(-1000);
    flight.capsuleOffset.copy(localAt(time, true)).sub(pilot).multiplyScalar(1000);
    flight.capsule = kinematics(time, true);
  }
  return {
    geo,
    period: 1000 * period,
    pos: { mission: vostok1, vostok: true, absent: t < e.pad || t > e.end, velocity, flight },
  };
}
