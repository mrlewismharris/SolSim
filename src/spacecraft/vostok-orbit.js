import { MathUtils as M, Vector3 as V } from "three";
import { RotateVector, Rotation_EQJ_EQD, SiderealTime, Vector } from "astronomy-engine";
import { eciToGeodetic } from "satellite.js";
import { events as e, vostok1 } from "./vostok-events.mjs";
import { brakeThrottle } from "./vostok-power.mjs";
import { advance, air, bracket, chart, earthState, gravityJ2, heading, interpolate, row, spin } from "./earth-flight.js";

export { air };
const rad = Math.PI / 180, period = 89.44 * 60;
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
  const a = gravityJ2(p);
  if (t > e.retro && t < e.retroCut) {
    // Symmetric ramps at the measured rise and pressure loss. The
    // integrated impulse is 132 m/s. Cant is fitted, not telemetry.
    const rise = e.nominal - e.retro, fall = e.retroCut - e.loss;
    const duration = e.retroCut - e.retro - (rise + fall) / 2;
    a.addScaledVector(thrustAxis(p, v), .132 * brakeThrottle(t) / duration);
  }
  if (p.length() < 6500) {
    const relative = v.clone().sub(omega.clone().cross(p));
    const rho = air(eciToGeodetic(p, 0).height);
    a.addScaledVector(relative, -500 * rho * relative.length() / ballisticCoefficient);
  }
  return a;
}

function propagate() {
  // Gammal & Tuchin (2025), table 11, first row. The first whole UTC
  // second following separation is 0.20 s after the release contact.
  const initial = {
    t: t0, p: ofDate(2248.5451, 1819.5039, 5887.2834), v: ofDate(-6.248684, 4.624573, .958950),
  };
  const rows = [advance(initial, e.thirdCut, acceleration), initial];
  for (const [end, step] of [[e.retro, 8], [e.nominal, .5], [e.loss, .5],
    [e.retroCut, .5], [e.entry, 4], [e.eject, .5]]) {
    while (rows.at(-1).t < end) {
      const last = rows.at(-1);
      rows.push(advance(last, Math.min(end, last.t + step), acceleration));
    }
  }
  return rows;
}

let ephemeris;
const orbitGeo = t => eciToGeodetic(interpolate(ephemeris ??= propagate(), t), theta(t));

const pad = chart(vostok1.lat, vostok1.lon, vostok1.heading, orbitGeo);
const field = chart(51 + 16 / 60, 45 + 59 / 60, 40, orbitGeo);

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

function kinematics(t, capsule) {
  // Differentiate one-sided at seat ejection.
  return earthState(t, time => vostokGeo(time, capsule), theta(t),
    capsule ? e.capsuleLand : e.land, e.eject);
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
