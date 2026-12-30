import { MathUtils as M, Quaternion, Vector3 as V } from "three";
import { gstime } from "satellite.js";
import { events as e, sputnik1 } from "./sputnik-events.mjs";

const rad = Math.PI / 180;
const tau = 2 * Math.PI;
const day = 86400;
const earth = 6371;
const spin = tau / 86164.0905;
const pole = new V(0, 1, 0);
const initialPeriod = 5770.2;
// The IGY ground point is the radial intersection with the reference
// ellipsoid. The orbit uses geocentric angles. Maps use geographic ones.
// See docs/sputnik-orbit.md for this interpretation and its limits.
const polarRatio2 = (1 - 1 / 298.257223563) ** 2;
export const geocentricLatitude = latitude => Math.atan(polarRatio2 * Math.tan(latitude));
const latitude = geocentricLatitude(sputnik1.lat * rad);
const longitude = sputnik1.lon * rad;
const heading = sputnik1.heading * rad;
const pad = new V().setFromSphericalCoords(1, Math.PI / 2 - latitude, Math.PI / 2 + longitude);
const east = pole.clone().cross(pad).normalize();
const course = pad.clone().cross(east).multiplyScalar(Math.cos(heading))
  .addScaledVector(east, Math.sin(heading));

// Launch-frame kilometres from the 17 October range report, table 3.
// X points downrange along the firing azimuth, Y up and Z to the right.
// A tangent-plane height differs from altitude by ~41 km at insertion.
const across = course.clone().cross(pad);
const position = (x, y, z) => pad.clone().multiplyScalar(earth + y)
  .addScaledVector(course, x).addScaledVector(across, z);
const endpoint = [733.685, 187.552, 5.868];
const target = position(...endpoint);
const insertionAngle = Math.asin(target.y / target.length() / Math.sin(65.1 * rad));
const nodeAtCutoff = Math.atan2(-target.z, target.x)
  - Math.atan2(Math.cos(65.1 * rad) * Math.sin(insertionAngle), Math.cos(insertionAngle));

// Use the measured radius and latitude to set both the low point and
// the phase. Invert r = a(1-e²)/(1+e cos ν) with the reported high point.
// Table 1 of IGY Satellite Report 8 supplies four estimates of the
// perigee direction and its rate. Reproduce with scripts/sputnik-fit.mjs.
const initialApsis = 50.71045909 * rad;
const radioRate = -.27 * rad;
const radioDays = (e.silent - e.cutoff) / day;
const trueAnomaly = insertionAngle - initialApsis;
const radius = target.length(), high = earth + 947;
const low = radius * high * (1 + Math.cos(trueAnomaly)) / (2 * high - radius * (1 - Math.cos(trueAnomaly)));
const eccentricAnomaly = 2 * Math.atan(Math.sqrt(low / high) * Math.tan(trueAnomaly / 2));
const initialMean = eccentricAnomaly - (high - low) / (high + low) * Math.sin(eccentricAnomaly);
const initialTurns = (initialApsis + initialMean) / tau;

// Quartic fit to the northbound 40° N radio fixes in IGY Satellite Report 8,
// table 3. Mean argument of latitude in turns, days since orbital insertion.
// The fit describes the radio observation window, not a 92-day extrapolation.
const a = 0.1671809558956163, b = 14.970507344633592, c = 0.002516301430929505;
const d = 0.000013824602579226227, h = 5.372043672058648e-8;
const turns = days => a + days * (b + days * (c + days * (d + days * h)));
const rate = days => b + days * (2 * c + days * (3 * d + 4 * h * days));
const firstFix = (e.tracking - e.cutoff) / day;
function hermite(p, q, dp, dq, u) {
  return p + (q - p) * u * u * (3 - 2 * u) + u * (1 - u) * ((1 - u) * dp - u * dq);
}

// Mean rates per day. Integrate the secular J2 terms on the shrinking
// ellipse, in addition to Earth's rotation, to move the ground track.
function elements(t, perigee, apogee, inclination, period) {
  const days = (t - e.cutoff) / day;
  const i = inclination * rad;
  const n = period ? day / period : rate(days);
  const semilatus = 2 * (earth + perigee) * (earth + apogee) / (2 * earth + perigee + apogee);
  const j2 = 1.5 * 1.08262668e-3 * tau * n * (6378.137 / semilatus) ** 2;
  return {
    days, perigee, apogee, i, n,
    nodeRate: -j2 * Math.cos(i),
    apsidalRate: days <= radioDays ? radioRate : j2 * (5 * Math.cos(i) ** 2 - 1) / 2,
  };
}
// Heights (km), inclination (degrees), nodal period (seconds).
// The post-Christmas rows model an accelerating decay to the entry interface.
const decay = [
  elements(e.cutoff, low - earth, 947, 65.1, initialPeriod),
  elements(e.silent, 216, 865, 65.1),
  elements(e.decay, 203, 600, 65.03, 92.7 * 60),
  elements(e.late, 196, 462, 65, 91 * 60),
  elements(e.end - day, 161, 261, 65, 89 * 60),
  elements(e.entry, 119, 124, 65, 87 * 60),
];
const integral = (x, y, dt, u) => dt * (x + (y - x) * u / 2);
Object.assign(decay[0], { node: 0, apsis: initialApsis, phase: initialTurns });
for (let j = 1; j < decay.length; j++) {
  const p = decay[j - 1], q = decay[j], dt = q.days - p.days;
  q.node = p.node + integral(p.nodeRate, q.nodeRate, dt, 1);
  q.apsis = p.apsis + integral(p.apsidalRate, q.apsidalRate, dt, 1);
  q.phase = j === 1 ? turns(q.days) : p.phase + integral(p.n, q.n, dt, 1);
}

function ellipse(t) {
  // Continue the last secular rates during entry, so precession and
  // vertical speed do not stop abruptly at the atmospheric interface.
  const days = (t - e.cutoff) / day;
  let j = 1;
  while (j < decay.length - 1 && days > decay[j].days) j++;
  const p = decay[j - 1], q = decay[j], dt = days - p.days;
  const u = dt / (q.days - p.days);
  const perigee = M.lerp(p.perigee, q.perigee, u);
  const apogee = M.lerp(p.apogee, q.apogee, u);
  const inclination = M.lerp(p.i, q.i, u);
  const node = p.node + integral(p.nodeRate, q.nodeRate, dt, u);
  const apsis = p.apsis + integral(p.apsidalRate, q.apsidalRate, dt, u);
  let n, phase;
  if (days < firstFix) {
    // Match the reconstructed launch track and measured insertion period
    // to both the phase and slope of the first radio pass.
    const f = days / firstFix;
    const n0 = day / initialPeriod, n1 = rate(firstFix), target = turns(firstFix);
    phase = hermite(initialTurns, target, firstFix * n0, firstFix * n1, f);
    n = n0 + f * ((6 * (target - initialTurns) / firstFix - 4 * n0 - 2 * n1) * (1 - f)
      + (n1 - n0) * f);
  } else if (j === 1) {
    n = rate(days);
    phase = turns(days);
  } else {
    n = M.lerp(p.n, q.n, u);
    phase = p.phase + integral(p.n, q.n, dt, u);
  }
  // End the last revolution with a short illustrative decelerating entry.
  const elapsed = Math.max(0, t - e.entry);
  const entry = elapsed / (e.end - e.entry);
  phase -= elapsed * n / day * 0.08 * entry ** 4;
  const axis = earth + (perigee + apogee) / 2;
  // The optical/range heights and the IGY mean elements describe
  // different ellipses. Use IGY for angular motion during tracking,
  // keeping the measured height envelope for the radial component.
  const shape = (apogee - perigee) / (2 * axis);
  const weight = M.smoothstep(days, 0, firstFix) * (1 - M.smoothstep(days, radioDays, radioDays + 7));
  const ecc = M.lerp(shape, .04902002404 - .00009254529622 * days, weight);
  const mean = tau * (phase % 1) - apsis;
  let E = mean;
  for (let k = 0; k < 3; k++)
    E -= (E - ecc * Math.sin(E) - mean) / (1 - ecc * Math.cos(E));
  const anomaly = Math.atan2(Math.sqrt(1 - ecc * ecc) * Math.sin(E), Math.cos(E) - ecc);
  const angle = apsis + anomaly;
  const altitude = axis * (1 - shape * shape) / (1 + shape * Math.cos(anomaly)) - earth - 55 * entry ** 2;
  return {
    inclination, angle, node, altitude,
    orbit: {
      apogee, perigee, period: day / n, inclination: inclination / rad,
      argumentOfPerigee: apsis / rad, meanEccentricity: ecc,
      number: 1 + Math.floor(phase - initialTurns),
    },
  };
}

function coast(t) {
  const { angle, node, inclination, altitude, orbit } = ellipse(t);
  const up = new V(Math.cos(angle), Math.sin(angle) * Math.sin(inclination),
    -Math.sin(angle) * Math.cos(inclination))
    .applyAxisAngle(pole, nodeAtCutoff + node - spin * (t - e.cutoff));
  return { up, altitude, orbit };
}

// Match the rotating orbit's velocity exactly at the join. The range
// report's final XYZ are extrapolations beyond the last optical fix.
const step = .01;
function pointAt(t) {
  const { up, altitude } = coast(t);
  return up.multiplyScalar(earth + altitude);
}
const endRate = pointAt(e.cutoff + step).sub(pointAt(e.cutoff - step)).multiplyScalar(.5 / step);
const finalVelocity = [course, pad, across].map(axis => endRate.dot(axis));
function components(speed, elevation, sideRate) {
  const plane = Math.sqrt(speed ** 2 - sideRate ** 2);
  return [plane * Math.cos(elevation * rad), plane * Math.sin(elevation * rad), sideRate];
}

// t (s), X/Y/Z (km), their slopes (km/s), then pitch from local vertical.
// The optical arcs in tables 1 and 2 constrain the ends of both burns.
// Preserve the recorded anchors and smooth the noisy intervening fixes.
const ascent = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [e.pitch, 0, .032, 0, 0, .0128, 0, .5],
  [e.full, 0, .047, 0, 0, .0156, 0, .32],
  [8, 0, .087, 0, 0, .025, 0, 0],
  [20, .024, .752, 0, .006, .092, 0, 4],
  [40, .76, 3.90, -.001, .073, .235, -.00012, 16],
  [60, 3.68, 10.64, -.008, .242, .44, -.0007, 28],
  [80, 11.78, 22.17, -.032, .59, .72, -.00175, 39],
  [100, 30.51, 39.10, -.084, 1.18, 1, -.003, 49],
  [110, 44.250, 49.815, -.114, ...components(1.977, 37.4, -.0028), 52],
  [e.split, 54.780, 57.720, -.131, ...components(2.189, 36 + 16 / 60, -.0026), 53],
  [285.112, 657.560, 193.720, 4.578, ...components(6.883, -3.7, .113), 94],
  // Smoothed estimate at the last published speed sample. Taper the
  // acceleration as chamber pressure falls and meet the orbit tangent.
  [294.112, 722.35, 188.735, 5.633, 7.604, -.779, .158, 90],
  [e.cutoff, ...endpoint, ...finalVelocity, 90],
];
function climb(t) {
  if (t <= 0) return { up: pad.clone(), altitude: 0, pitch: 0 };
  let j = 1;
  while (ascent[j][0] < t) j++;
  const p = ascent[j - 1], q = ascent[j], dt = q[0] - p[0];
  const u = (t - p[0]) / dt;
  const sample = k => hermite(p[k], q[k], p[k + 3] * dt, q[k + 3] * dt, u);
  const point = position(sample(1), sample(2), sample(3));
  const altitude = point.length() - earth;
  // Steepen the gravity turn early in the core burn, approaching a
  // nearly horizontal attitude before pressure drops near burnout.
  const pitch = M.lerp(p[7], q[7], p[0] === e.split ? 1 - (1 - u) ** 1.5 : u);
  return { up: point.normalize(), altitude, pitch };
}

const stateAt = t => t < e.cutoff ? climb(t) : coast(t);
const geoOf = ({ up, altitude }) => ({
  latitude: Math.atan2(up.y, Math.hypot(up.x, up.z) * polarRatio2),
  longitude: Math.atan2(-up.z, up.x),
  height: altitude,
});

// Lightweight elapsed-time sampler for the Earth inset and ground track.
export const sputnikGeo = t => t > e.end
  ? { ...geoOf(stateAt(e.end)), afterEntry: true }
  : geoOf(stateAt(t));

export function sputnikOrbit(date) {
  const t = (+date - sputnik1.start) / 1000;
  const time = M.clamp(t, e.pad, e.end);
  const state = stateAt(time);
  const { up: radial, altitude, orbit } = state;
  const geocentric = radial.clone().multiplyScalar(earth + altitude);
  // Differentiate the same Earth-fixed path used by the globe and map.
  function neighbour(dt) {
    const p = stateAt(time + dt);
    return p.up.multiplyScalar(earth + p.altitude);
  }
  const motion = time <= 0 ? new V() : neighbour(step).sub(neighbour(-step)).multiplyScalar(.5 / step);
  const rotation = pole.clone().cross(geocentric).multiplyScalar(spin);
  const inertial = motion.clone().add(rotation).applyAxisAngle(pole, gstime(date));
  // The range data are Earth-relative. Keep the readouts in distinct
  // frames even as the camera turns to follow the inertial ground tangent.
  const speed = motion.length(), inertialSpeed = inertial.length();
  motion.addScaledVector(rotation, M.smoothstep(time, e.split, e.cutoff));
  // Project the local frame onto SolSim's spherical map only after
  // deriving both velocities in the physical frame. The display latitude
  // must agree with the pad, the tracking log and the two inset maps.
  const up = radial.clone();
  up.y /= polarRatio2;
  up.normalize();
  const point = up.clone().multiplyScalar(earth + altitude);
  const project = new Quaternion().setFromUnitVectors(radial, up);
  const forward = time < 8.1
    ? course.clone().projectOnPlane(radial).normalize()
    : motion.projectOnPlane(radial).normalize();
  forward.applyQuaternion(project);
  const right = forward.clone().cross(up).normalize();
  const pitch = state.pitch ?? 90;
  const stage = t < e.joints ? "R-7" : t < e.cutoff ? "Block A"
    : t < e.deploy ? "Orbit insertion" : t < e.entry ? "PS-1" : t < e.end ? "Re-entry" : "Burn-up";
  const flight = { t, e, stage, point, geocentric, up, forward, right, pitch, altitude, speed, inertialSpeed, orbit };
  return {
    geo: geoOf(state),
    period: 1000 * (orbit?.period ?? initialPeriod),
    pos: {
      mission: sputnik1,
      sputnik: true,
      absent: t < e.pad || t > e.end,
      velocity: new V(inertial.x, -inertial.z, inertial.y),
      flight,
    },
  };
}

// Same launch-frame coordinates (metres) and Earth-relative speed (m/s)
// as the range observations in the optical log.
export function sputnikLaunch(t) {
  const { geocentric, speed } = sputnikOrbit(new Date(sputnik1.start + Math.round(t * 1000))).pos.flight;
  const relative = geocentric.clone().addScaledVector(pad, -earth);
  return [relative.dot(course), relative.dot(pad), relative.dot(across), speed].map(v => v * 1000);
}
