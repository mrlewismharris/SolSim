import { MathUtils as M, Matrix4, Quaternion, Vector3 as V } from "three";
import { Rotation_EQJ_EQD } from "astronomy-engine";
import { eciToGeodetic } from "satellite.js";
import { artemis2, events as e } from "./artemis2-events.mjs";
import { orionStates, moonStates, orionAttitudes } from "./artemis2-ephemeris.mjs";
import { entryStates } from "./artemis2-entry.mjs";
import { advance, bracket, chart, gravityJ2, interpolate, row } from "./earth-flight.js";
import { artemisClock, createArtemisOrbit, ofDate, surfacePoint } from "./artemis-state.js";

const { at, angle } = artemisClock(artemis2.start);
const { smoothstep: smooth, degToRad: rad } = M;
const orion = orionStates.map(r => row(...r));
const luna = moonStates.map(r => row(...r));
const entry = entryStates.map(r => row(...r));
const attitudes = orionAttitudes.map(([t, ...q]) => ({ t, q: new Quaternion(...q).normalize() }));

// Approximate RL10 direction in equatorial-of-date axes. Azimuth from
// −X towards +Y, elevation above the equator and derivatives in deg/s.
// Fit to AROW before the BET solution begins. See docs/artemis2-orbit.md.
const angles = [
  row(e.apogee, 14.13483117, 10.45299733, 0, .008927365, -.044848649, 0),
  row(6541, 14.28263839, 6.47056754, 0, -.005005689, -.006064618, 0),
  row(6784, 12.87266754, 7.31602627, 0, -.002171117, .004261622, 0),
  row(7050, 14.94385096, 8.01425325, 0, .018879522, .008085858, 0),
  row(7267, 21.02540373, 11.29663859, 0, .036341663, .018961710, 0),
  row(e.apogeeEnd, 28.51884682, 14.38898544, 0, .046980680, .013483002, 0),
];
function thrustAxis(t) {
  const { x, y } = interpolate(angles, M.clamp(t, e.apogee, e.apogeeEnd));
  return new V(-Math.cos(rad(x)) * Math.cos(rad(y)),
    Math.sin(rad(x)) * Math.cos(rad(y)), Math.sin(rad(y)));
}

function firstOrbit() {
  // The velocity and apsides in JANNAF describe insertion. Propagate
  // back to MECO for a tangent constraint on the ascent curve.
  const frames = [row(e.meco, -1426.410884, 5597.611958, 3040.535225,
    -8.210001764, -1.121476499, -.5822774971)];
  const coast = (_, p) => gravityJ2(p);
  function raise(_, p, v) {
    const impulse = v.clone().normalize().multiplyScalar(.045621049)
      .addScaledVector(p.clone().normalize(), .017107051)
      .addScaledVector(p.clone().cross(v).normalize(), -.000058971);
    return gravityJ2(p).addScaledVector(impulse, 1 / (e.raiseEnd - e.raise));
  }
  function boost(t, p) {
    // Constant flow, 4.55 km/s exhaust velocity. Acceleration is
    // referenced to the first archived observation during this burn.
    const acceleration = 1 / (1 / .001991459741 - (t - 6541.539) / 4.5481957);
    return gravityJ2(p).addScaledVector(thrustAxis(t), acceleration);
  }
  const start = orion[0];
  for (const [stop, step, acceleration] of [[e.raise, 10, coast], [e.raiseEnd, 1, raise],
    [e.apogee, 10, coast], [e.apogeeEnd, 4, boost], [start.t, 10, coast]]) {
    while (frames.at(-1).t < stop) {
      const prev = frames.at(-1);
      frames.push(advance(prev, Math.min(stop, prev.t + step), acceleration));
    }
  }
  // Match the BET position and velocity after the upper stage burn.
  // This distributes unmodelled venting, release and targeting errors
  // across the coast, leaving both RL10 manoeuvres unaltered.
  const rotation = Rotation_EQJ_EQD(at(start.t)), end = frames.at(-1);
  const residual = [row(e.apogeeEnd, 0, 0, 0, 0, 0, 0), {
    t: start.t, p: ofDate(rotation, start.p).sub(end.p), v: ofDate(rotation, start.v).sub(end.v),
  }];
  return t => {
    const point = interpolate(frames, t);
    return t <= e.apogeeEnd ? point : point.add(interpolate(residual, t));
  };
}

let earthOrbit, ascent;
const icps = t => (earthOrbit ??= firstOrbit())(t);

// Downrange, WGS84 height and crossrange (km), with slopes in km/s.
// Flight day and postflight times override the press kit predictions.
function launchPath() {
  const pad = chart(artemis2.lat, artemis2.lon, artemis2.heading,
    t => eciToGeodetic(icps(t), angle(t)));
  const rows = [
    row(0, 0, 0, 0, 0, 0, 0),
    row(e.pitch, 0, .111, 0, 0, .0313, 0),
    row(16, 0.0111206, 0.6355161, 0, 0.0036067, 0.0849976, 0),
    row(25, 0.0863650, 1.6333734, 0, 0.0143615, 0.1361674, 0),
    row(36, 0.3723574, 3.4451470, 0, 0.0404158, 0.1915802, 0),
    row(45, 0.8792670, 5.3463978, 0, 0.0740694, 0.2299654, 0),
    row(51, 1.4082616, 6.7979208, 0, 0.1033019, 0.2539903, 0),
    row(e.sonic, 1.9975357, 8.1221521, 0, 0.1334808, 0.2764044, 0),
    row(60, 2.5882541, 9.2691907, 0, 0.1627179, 0.2976619, 0),
    row(66, 3.7190718, 11.1632327, 0, 0.2161561, 0.3345231, 0),
    row(e.maxq, 5.2075527, 13.2945501, 0, 0.2823071, 0.3769253, 0),
    row(78, 7.1286441, 15.6912678, 0, 0.3594015, 0.4217934, 0),
    row(84, 9.5379911, 18.3553058, 0, 0.4453059, 0.4662790, 0),
    row(90, 12.4921279, 21.2881787, 0, 0.5411169, 0.5115459, 0),
    row(98, 17.3752466, 25.6298414, 0, 0.6816408, 0.5744527, 0),
    row(106, 23.4179805, 30.4778866, 0, 0.8295148, 0.6367839, 0),
    row(112, 28.7256253, 34.4241939, 0, 0.9388090, 0.6770832, 0),
    row(117, 33.6343617, 37.8747896, 0, 1.0231985, 0.7013605, 0),
    row(121, 37.8492785, 40.7044664, 0, 1.0828194, 0.7119793, 0),
    row(124, 41.1568799, 42.8443595, 0, 1.1212255, 0.7136386, 0),
    row(e.boosters, 44.57, 44.98, 0, 1.153, .709, 0),
    row(141, 61.6462843, 54.6272235, -0.0166499, 1.2870958, 0.6690709, -0.0023326),
    row(165, 95.4194575, 69.8352885, -0.1145351, 1.5309047, 0.5973582, -0.0056894),
    row(e.fairing, 133.4906487, 82.7299754, -0.2750638, 1.7820420, 0.5228690, -0.0081455),
    row(220, 196.3715399, 97.7014468, -0.5744204, 2.1512694, 0.4118469, -0.0103240),
    row(250, 266.4233069, 108.4606204, -0.8983072, 2.5249843, 0.3056730, -0.0110573),
    row(280, 348.3068524, 116.1248031, -1.2251888, 2.9423248, 0.2077968, -0.0105237),
    row(320, 478.5486217, 122.3477033, -1.6000000, 3.5884440, 0.1113262, -0.0078415),
    row(350, 594.5098997, 125.0579010, -1.7744566, 4.1559298, 0.0755685, -0.0031907),
    row(375, 705.0363310, 126.9180711, -1.7766999, 4.6978324, 0.0792137, 0.0034267),
    row(400, 830.0083178, 129.3538149, -1.5823523, 5.3125507, 0.1230862, 0.0125366),
    row(415, 912.6985814, 131.5428633, -1.3454581, 5.7171742, 0.1717793, 0.0191989),
    row(430, 1001.6421590, 134.5922776, -1.0018993, 6.1455209, 0.2374892, 0.0267585),
    row(442, 1077.5126573, 137.8146728, -0.6412089, 6.5009824, 0.3011205, 0.0334523),
    row(460, 1199.3957884, 144.2058182, 0.0590500, 7.0420987, 0.4117528, 0.0445696),
    pad.boundary(e.meco),
  ];
  return t => pad.geography(interpolate(rows, Math.max(0, t)));
}

// Atmospheric flight follows the post-RTC3 prediction in Earth-fixed
// coordinates. Preserve the forward bay release and parachute sequence
// on the replay clock. Stretch the final descent to first water contact.
const forecastStart = 782298.866;
function entryPoint(time) {
  const t = Math.min(time, e.splash);
  const seconds = t - e.entry;
  const phase = (a, b) => smooth(t, a, b);
  const predicted = seconds + (593 - (e.cover - e.entry)) * phase(e.entry + 50, e.cover)
    + (81 - (e.mains - e.cover)) * phase(e.drogue, e.mains)
    + (143.975 - (e.splash - e.mains)) * phase(e.mains + 15, e.splash);
  const source = forecastStart + predicted;
  const rotation = Rotation_EQJ_EQD(at(source));
  const geo = eciToGeodetic(ofDate(rotation, interpolate(entry, predicted)), angle(source));
  // Remove the sub-metre vertical datum offsets at 400,000 ft and sea level.
  geo.height += M.lerp(.000080665, .000100871, phase(e.entry, e.splash));
  if (t >= e.splash) geo.height = 0;
  return surfacePoint(geo, angle(time));
}

// Continue the last BET cubic by seven seconds to the 400,000 ft
// crossing. Reconcile the forecast with the incoming state over the
// first 300 seconds of entry. The displacement is mainly along-track.
let entryDelta;
function reconcile() {
  const rotation = Rotation_EQJ_EQD(at(e.entry));
  const difference = t => ofDate(rotation, interpolate(orion, t)).sub(entryPoint(t));
  const p = difference(e.entry);
  const v = difference(e.entry + .01).sub(p).multiplyScalar(100);
  return [{ t: e.entry, p, v }, row(e.entry + 300, 0, 0, 0, 0, 0, 0)];
}
function inertialPoint(t, rotation) {
  if (t < e.meco) return surfacePoint((ascent ??= launchPath())(t), angle(t));
  if (t < orion[0].t) return icps(t);
  if (t < e.entry) return ofDate(rotation, interpolate(orion, t));
  const p = entryPoint(t);
  if (t < e.entry + 300) p.add(interpolate(entryDelta ??= reconcile(), t));
  return p;
}

function steering(t, p) {
  if (t >= e.apogee - 120 && t <= e.apogeeEnd + 120) {
    const fraction = smooth(Math.min(t - e.apogee, e.apogeeEnd - t), -120, 0);
    return M.radToDeg(p.angleTo(icps(t + .05).sub(icps(t - .05))) - p.angleTo(thrustAxis(t))) * fraction;
  }
  if (t >= e.raise - 60 && t <= e.raiseEnd + 60)
    return 20.2 * smooth(Math.min(t - e.raise, e.raiseEnd - t), -60, 0);
  if (t <= 70 || t >= e.split + 60) return 0;
  const trim = [[70, 0], [e.boosters, 3.4], [e.fairing, 6.3], [286, 14.8],
    [375, 13], [442, 10], [e.meco, 6.2], [e.split, 6.2], [e.split + 60, 0]];
  const i = trim.findIndex(([time]) => time >= t);
  const [a, from] = trim[i - 1], [b, to] = trim[i];
  return M.lerp(from, to, smooth(t, a, b));
}

function attitude(time, rotation, fixed) {
  const [a, b, , u] = bracket(attitudes, time);
  const axes = rotation.rot.map(([x, y, z]) => fixed(new V(x, y, z)));
  const frame = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(...axes));
  return frame.multiply(a.q.clone().slerp(b.q, M.clamp(u, 0, 1)));
}

export const artemis2Orbit = createArtemisOrbit(artemis2, e, luna, inertialPoint, steering, attitude);
