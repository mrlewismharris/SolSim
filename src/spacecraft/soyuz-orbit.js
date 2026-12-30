import { MathUtils as M, Vector3 as V } from "three";
import { eciToGeodetic, gstime, json2satrec, sgp4 } from "satellite.js";
import { soyuz5, events, plannedEvents, landingSites, soyuzSchedule } from "./soyuz-events.mjs";
import { skdFall, skdRise, skdThrottle } from "./soyuz-power.mjs";
import {
  advance, air, bracket, chart, earthState, gravityJ2, heading, interpolate, row, spin,
} from "./earth-flight.js";

const theta0 = gstime(new Date(soyuz5.start));
const theta = t => theta0 + spin * t;
const omega = new V(0, 0, spin);

// Grahn's archived target elements for 1969-005A, revolution 7. The
// rev 7 and 24 eccentricities bracket the reported post-burn heights.
// Average their magnitudes while preserving true anomaly to first order
// at the measured ascending node. See docs/soyuz-history.md for residuals.
function initialState() {
  const t = (Date.UTC(1969, 0, 15) - soyuz5.start) / 1000 + .71883878 * 86400;
  const eccentricity = (.0017410 + .0027263) / 2;
  const anomaly = M.degToRad(294.1547);
  const sat = json2satrec({
    NORAD_CAT_ID: 3656, EPOCH: new Date(soyuz5.start + t * 1000).toISOString(),
    INCLINATION: 51.6856, RA_OF_ASC_NODE: 228.6785, ARG_OF_PERICENTER: 66.1302,
    MEAN_ANOMALY: M.radToDeg(anomaly + 2 * (.0017410 - eccentricity) * Math.sin(anomaly)),
    ECCENTRICITY: eccentricity, MEAN_MOTION: 16.19091383,
    MEAN_MOTION_DOT: .09999998, MEAN_MOTION_DDOT: 0, BSTAR: 0,
  });
  const { position, velocity } = sgp4(sat, 0);
  return { t, p: new V().copy(position), v: new V().copy(velocity) };
}

// Extend the shared second-degree gravity field with the third and fourth
// zonal harmonics of EGM96. s is sine of geocentric latitude. Differentiate
// the Legendre polynomials with respect to s before projecting onto Z.
function gravity(p) {
  const a = gravityJ2(p), r = p.length(), s = p.z / r, k = 6378.137 / r;
  const c3 = 398600.4418 / r ** 2 * k ** 3 * -2.53241e-6;
  const c4 = 398600.4418 / r ** 2 * k ** 4 * -1.61962e-6;
  const p3 = s * (5 * s * s - 3) / 2, d3 = (15 * s * s - 3) / 2;
  const p4 = (35 * s ** 4 - 30 * s * s + 3) / 8, d4 = s * (35 * s * s - 15) / 2;
  a.addScaledVector(p, (c3 * (4 * p3 + s * d3) + c4 * (5 * p4 + s * d4)) / r);
  a.z -= c3 * d3 + c4 * d4;
  return a;
}

function forces(e, plan) {
  return (t, p, v) => {
    const a = gravity(p), throttle = skdThrottle(t, e);
    if (throttle) {
      // km/s. Exclude half of each linear rise/fall from full-thrust time.
      const [start, end, dv] = t >= e.retro ? [e.retro, e.retroCut, plan ? -.091035 : -.08709]
        : t >= e.adjust ? [e.adjust, e.adjustCut, .0005]
        : t >= e.trim ? [e.trim, e.trimCut, .001]
        : t >= e.correction ? [e.correction, e.correctionCut, .0024]
        : [e.early, e.earlyCut, .0017];
      const effective = end - start - (skdRise + skdFall) / 2;
      a.addScaledVector(v, dv * throttle / (effective * v.length()));
    }

    const relative = v.clone().sub(omega.clone().cross(p));
    const h = eciToGeodetic(p, 0).height;
    // Effective scale height above the density table. Separate ballistic
    // coefficients (kg/m²) for the stack and the free descent module.
    const rho = h < 120 ? air(h) : 2.2199e-8 * Math.exp((120 - h) / 22);
    const beta = t < e.release ? 222 : 565;
    const drag = 500 * rho * relative.length() / beta;
    a.addScaledVector(relative, -drag);
    if (plan && t >= e.release && h < 95) {
      const lift = p.clone().projectOnPlane(relative).normalize();
      a.addScaledVector(lift, drag * relative.length() * .19);
      a.addScaledVector(lift.cross(relative), drag * .011);
    }
    return a;
  };
}

let sharedOrbit;
function propagate(e, plan) {
  const acceleration = forces(e, plan), rows = sharedOrbit?.slice() ?? [initialState()];
  function to(end, step) {
    let last = rows.at(-1);
    const direction = Math.sign(end - last.t);
    while (direction * (end - last.t) > 0) {
      last = advance(last, last.t + direction * Math.min(step, Math.abs(end - last.t)), acceleration);
      rows.push(last);
    }
  }
  function burn(start, stop) {
    to(start, 20);
    to(start + skdRise, skdRise / 2);
    to(stop - skdFall, 1);
    to(stop, skdFall / 2);
  }
  if (!sharedOrbit) {
    // Work backwards through the first two burns from the rev 7 state, then
    // forwards to the first return window. All scenarios fly this arc.
    for (const [start, stop] of [[e.correction, e.correctionCut], [e.early, e.earlyCut]]) {
      to(stop, 20);
      to(stop - skdFall, skdFall / 2);
      to(start + skdRise, .5);
      to(start, skdRise / 2);
    }
    to(e.thirdCut - 1, 20);
    rows.reverse();
    burn(e.trim, e.trimCut);
    burn(e.adjust, e.adjustCut);
    to(plannedEvents.retro, 20);
    sharedOrbit = rows.slice();
  }
  burn(e.retro, e.retroCut);
  to(e.separate, 4);
  to(e.release, .5);
  to(e.drogue, .5);
  return rows;
}

// Estimated downrange, altitude, crossrange (km), their rates (km/s)
// and launch pitch from vertical. Match both position and velocity to
// the orbit integrated back from the post-correction tracking epoch.
function ascentArc(pad, e) {
  return [
    row(0, 0, 0, 0, 0, 0, 0, 0),
    row(e.full, 0, .020, 0, 0, .011, 0, 0),
    row(e.pitch, 0, .094, 0, 0, .026, 0, 0),
    row(20, .023, .74, 0, .006, .087, 0, 5),
    row(40, .7, 3.65, 0, .069, .208, 0, 18),
    row(60, 3.6, 9.67, 0, .243, .405, 0, 31),
    row(80, 11.8, 19.7, 0, .619, .614, 0, 45),
    row(100, 29.2, 33.86, 0, 1.153, .81, 0, 55),
    row(e.free, 55.3, 50.1, 0, 1.69, .97, 0, 60),
    // Fit the climb and pitch together so thrust stays near the vehicle
    // axis. The shorter Block I intervals follow its increasing acceleration
    // as propellant drains. See docs/soyuz-history.md for the residuals.
    row(e.fairing, 136.657, 88.492, -.316, 2.10599, .81218, -.01414, 68),
    row(240, 341.236, 142.238, -2.045, 3.13985, .57015, -.02586, 73),
    row(e.core, 504.271, 166.979, -3.137, 3.99776, .52694, -.01948, 74),
    row(326, 670.803, 185.273, -3.734, 4.33482, .39018, -.00965, 76),
    row(366, 851.457, 198.366, -3.84, 4.70015, .26605, .00505, 78),
    row(406, 1047.551, 206.804, -3.244, 5.11977, .16051, .02576, 80),
    row(446, 1262.409, 211.539, -1.671, 5.64376, .08034, .05419, 83),
    row(486, 1501.052, 213.591, 1.225, 6.3218, .02797, .09238, 86),
    { ...pad.boundary(e.thirdCut), pitch: 90 },
  ];
}

// Wind drift is estimated in a fixed ground chart aligned 75° east
// of north. One-sided differentiation preserves the pre-impact speed.
function descentArc(field, e, planned) {
  const start = field.boundary(e.drogue);
  const { x, z } = start.p;
  return [
    start,
    row(e.drogue + 6, x + .1, 9.25, z, .009, -.091, 0),
    row(e.main, x + .38, 6.19, z * .9, .006, -.070, -.001),
    row(e.main + 8, x + .425, 5.91, z * .89, .005, -.009, -.001),
    row(e.shield, .7 * x, 4.35, z * .7, .005, -.008, -.001),
    row(e.land - 15, -.022, .112, -.003, .002, -.0074, .0004),
    row(e.rockets, -.0005, planned ? .0031 : .00518, 0, .001, -.0074, 0),
    row(e.land, 0, 0, 0, 0, planned ? -.00145 : -.0074, 0),
  ];
}

function trajectory(e, planned) {
  const ephemeris = propagate(e, planned);
  const orbit = t => eciToGeodetic(interpolate(ephemeris, t), theta(t));
  const pad = chart(soyuz5.lat, soyuz5.lon, soyuz5.heading, orbit);
  const { lat, lon } = planned ? landingSites.planned : landingSites.historical;
  const field = chart(lat, lon, 75, orbit);
  const ascent = ascentArc(pad, e), descent = descentArc(field, e, planned);
  const local = t => interpolate(descent, Math.min(t, e.land));
  const at = t => t < e.thirdCut
    ? pad.geography(interpolate(ascent, Math.max(0, t)))
    : t < e.drogue ? orbit(t) : field.geography(local(t));
  return { at, ascent, local };
}

let historical, planned;
function path(mission) {
  return mission.planned ? planned ??= trajectory(plannedEvents, true)
    : historical ??= trajectory(events, false);
}

export const soyuzGeo = (t, mission = soyuz5) => path(mission).at(t);

// Port-to-port distances in metres. Shatalov pauses over the African
// coast before the final run. Soft capture seats the extended probe
// 455 mm into the cone. The drive then pulls the last 220 mm of travel.
const range = [
  row(events.rendezvous, 10000, 0, 0, -17, 0, 0),
  row(events.kilometre, 1000, 0, 0, -2.1, 0, 0),
  row(events.handoff, 100, 0, 0, -.42, 0, 0),
  row(events.hold, 40, 0, 0, 0, 0, 0),
  row(events.approach, 40, 0, 0, 0, 0, 0),
  row(events.dock, .22, 0, 0, -.18, 0, 0),
];
function dockingRange(t, e) {
  if (t < e.rendezvous || t > e.solo) return Infinity;
  if (t < e.dock) return interpolate(range, t).x;
  if (t < e.latch) return .22 * (1 - M.smoothstep(t, e.dock, e.latch));
  if (t < e.undock) return 0;
  const dt = t - e.undock;
  return dt * (.16 + .34 * M.smoothstep(dt, 10, 80));
}

function stage(t, e, nominal) {
  if (t < e.free) return "11A511";
  if (t < e.core) return "Block A";
  if (t < e.deploy) return "Block I";
  if (t >= e.dock && t < e.undock) return "Soyuz 5 + 4";
  if (t < e.retro) return "Soyuz 5";
  if (t < e.retroCut) return "Retrofire";
  if (t < e.separate) return "Coasting";
  if (t < e.release) return t < e.nose ? "Service module attached" : "Hatch first";
  if (t < e.entry) return "Descent module";
  if (t < e.drogue) return nominal ? "Guided entry" : "Ballistic entry";
  if (t < e.main) return "Drogue";
  if (t < e.land) return "Main parachute";
  if (nominal) return "Soft landing";
  if (t < e.open) return "Crash landing";
  if (t < e.egress) return "Opening hatch";
  if (t < e.outside) return "Leaving capsule";
  if (t >= e.found) return "Crew located";
  if (t >= e.approachCrew) return "Rescue team";
  if (t >= e.rescueLand) return "Rescuers landing";
  if (t >= e.rescue) return "Rescue parachutes";
  if (t >= e.reportPosition) return "Position relayed";
  if (t >= e.airliner) return "Airliner overhead";
  return "Beside capsule";
}

export function soyuzOrbit(date, mission = soyuz5) {
  const { at, ascent, local } = path(mission);
  const e = soyuzSchedule(mission);
  const t = (+date - mission.start) / 1000;
  const state = earthState(t, at, theta(t), e.land);
  const { geo, up, motion, rotation, velocity } = state;
  const track = motion.clone().addScaledVector(rotation, M.smoothstep(t, e.free, e.thirdCut)
    * (1 - M.smoothstep(t, e.retroCut, e.entry))).projectOnPlane(up).normalize();
  const forward = heading(up, mission.heading)
    .lerp(track, M.smoothstep(t, e.pitch, 30))
    .lerp(heading(up, 75), M.smoothstep(t, e.peak, e.drogue)).normalize();
  const right = forward.clone().cross(up).normalize();
  let pitch = t <= 0 ? 0 : 90;
  if (t > 0 && t < e.thirdCut) {
    const [a, b, , u] = bracket(ascent, t);
    pitch = M.lerp(a.pitch, b.pitch, u);
  }
  const flight = {
    ...state, t, e, mission, planned: mission.planned, pitch, forward, right,
    stage: stage(t, e, mission.planned), dockingRange: dockingRange(t, e),
    landingMotion: t >= e.drogue,
    landingOffset: t < e.drogue ? new V() : local(t).multiplyScalar(-1000),
  };
  return {
    geo, period: (t < e.correction ? 88.66 : t < e.dock ? 88.92 : t < e.adjust ? 88.85 : 88.6) * 60000,
    pos: { mission, soyuz: true, absent: t < e.pad || t > e.end, velocity, flight },
  };
}
