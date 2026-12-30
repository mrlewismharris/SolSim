import { Euler, MathUtils, Vector3 } from "three";
import { gstime } from "satellite.js";
import { sample } from "./missions.js";
import { events as e, trials, wrightFlyer } from "./wright-events.mjs";

const { clamp, smoothstep, DEG2RAD: rad } = MathUtils;
const truckHeight = .2032, takeoffX = 40 * .3048;
const liftSpeed = 2 * takeoffX / 7;
const parked = Math.atan(.0782 / 4.13) + Math.asin(.019 / Math.hypot(4.13,.0782));
const restHeight = 1.33 * Math.sin(parked);

// The close cameras and the rig use the same world-space footpath and
// local-space elevator linkage. The runner keeps going briefly after lift.
export function runX(t) {
  const u = clamp(t-7-.31, 0, 1.25);
  return .34 + (t <= 7 ? takeoffX * (Math.max(0,t)/7)**2
    : takeoffX + liftSpeed * (Math.min(.31,t-7)+u*(1-u/2.5)));
}
export const runZ = t => 6.52+.60*smoothstep(t,7.05,8.33);
export const leverAngle = elevator => 2.06*elevator;
export const gripPoint = (point, lever) =>
  point.set(.8-.233*Math.sin(lever),.522+.233*Math.cos(lever),-.674);

// Shape-preserving interpolation between estimates. The columns give
// seconds airborne, skid datum (m), nose-up pitch and right bank (degrees).
// The zero-velocity endpoints avoid a kick when the load leaves the truck.
// The third trial's gust and the fourth trial's late dive have separate keys.
const off = [0, truckHeight, 0, 0];
const profiles = [
  [off, [.95,.65,1.75,-3.3], [2.3,2.4,6,-.3], [3.24,2.94,1.5,-1],
    [4.5,1.94,-4,-2.7], [5.7,.91,1.1,-1], [7.9,2.7,5,1.9],
    [8.65,2.84,.3,1.3], [10,1.76,-2,-.5], [10.75,1.55,1,-1.2],
    [11.73,.84,-6,0], [12,.29,-4,0]],
  [off, [1.3,1.47,5,-1.3], [3,2.68,.3,-.3], [5.5,.8,-1,2.2],
    [6.6,1.48,4.6,1], [8.7,2.94,1,-1.4], [10.3,1.9,-2,2],
    [11.65,.61,-4,.4], [12,.15,-1,0]],
  [off, [1.6,1.62,4.7,-1.4], [3.45,2.3,-.8,.7], [5.65,1.16,-.6,1.3],
    [8.32,2.74,2,1], [10.87,1.4,-1.1,2.9], [12.28,.98,.7,5],
    [13.36,3.91,6.3,11], [13.74,4.06,1,9], [14.48,2.13,-6,-1],
    [15,.37,-1,-5.9]],
  [off, [1.9,2.33,4.6,-2], [3.4,2.88,.8,.9], [6.5,1.07,0,1.3],
    [9.2,2.79,2.8,-1.2], [13,1.46,-.5,-.3], [16.4,2.38,2,2],
    [20.3,1.85,-.8,-1.9], [24,2.65,1,.4], [29,2.42,.1,1],
    [36,2.56,.4,-.9], [42,2.44,.21,.6], [49,2.52,.13,-.5],
    [54.5,2.46,.33,-1], [56,2.83,3,1.6], [57.25,2.13,-2,1],
    [58,2.54,2,0], [58.8,1.02,-8,0], [59,.52,-8.9,0]],
];

// Yaw about vertical, pitch about the lateral axis, then roll about the
// resulting longitudinal axis. Model coordinates are +X nose, +Z starboard.
export const attitude = f => new Euler(f.bank, -f.yaw, f.pitch, "YZX");

// Lowest support in the current attitude. During the first fraction of a
// second after impact the machine rocks back onto the skids and front roller.
function clearance(pitch, bank, warp) {
  const s = Math.sin(pitch), c = Math.cos(pitch);
  const bottom = (x, y, z) => -x*s + c*(z*Math.sin(bank) - y*Math.cos(bank));
  const side = Math.sign(bank);
  return Math.max(
    bottom(2.8, -.0782, side*.036) + .019*Math.hypot(s, c*Math.cos(bank)),
    bottom(-1.33, 0, side*.724), bottom(2.62, 0, side*.724),
    // Outboard rib and hem vertices of the warped lower wing.
    bottom(.528548, .238211 + side*warp*.081, side*5.994067),
    bottom(-1.129598, .195988 + side*warp*1.734, side*5.547233),
    bottom(-1.198116, .189459 + side*warp*1.768, side*5.451475),
    bottom(-1.271363, .183246 + side*warp*1.835, side*5.355717),
    bottom(-1.312811, .179270 + side*warp*1.852, side*5.286375),
  );
}

// Quadratic roll, then a smooth acceleration towards cruise. The integral
// of the exponential gives the prescribed range at first contact. The truck
// inherits the launch velocity and coasts to a stop beyond the rail.
function position(run, t) {
  const { duration, distance, trial } = run;
  const a = clamp(t, 0, duration);
  const integral = u => u + 2 * Math.expm1(-u / 2);
  const cruise = (distance - liftSpeed*duration) / integral(duration);
  const post = clamp(t - duration, 0, .26);
  const sink = post * (1 - post / .52);
  const lastSpeed = liftSpeed - cruise * Math.expm1(-duration / 2);
  const x = t < 0 ? takeoffX * (Math.max(0, t+7) / 7) ** 2
    : takeoffX + liftSpeed*a + cruise*integral(a) + lastSpeed*sink;
  const coastTime = 2 * (18.6 - takeoffX) / liftSpeed;
  const truckX = t < 0 ? x : 18.6 - (18.6 - takeoffX) * Math.max(0, 1-t/coastTime)**2;
  const z = trial === 3 ? 2.8 * smoothstep(a, 12.35, 15)
    : trial === 1 ? -.66 * smoothstep(a, 0, 1.45) * (1 - smoothstep(a, 2, 9)) : 0;
  const yaw = (trial === 3 ? 9 * smoothstep(a, 12.4, 13.85) - 6 * smoothstep(a, 14, 15)
    : trial === 1 ? -5.7 * smoothstep(a, 0, .93) + 6.7 * smoothstep(a, 1, 4) - smoothstep(a, 5, 9) : 0) * rad;
  const keys = profiles[trial-1];
  const settle = smoothstep(t, duration, duration + (trial === 3 ? .46 : .29));
  const pitch = sample(keys, a, 2) * rad * (1 - settle) + parked*settle;
  const bank = sample(keys, a, 3) * rad * (1 - settle);
  const warp = (sample(keys, a+.32, 3) - sample(keys, a-.32, 3)) * .0045
    * smoothstep(a, 0, .5) * (1 - smoothstep(a, duration-.32, duration));
  const elevator = rad * clamp(1.45 * sample(keys, a+.38, 2) +
    2.6 * (sample(keys, a+.52, 2) - sample(keys, a, 2)), -13, 12) *
    smoothstep(t, -.65, 0) * (1 - settle);
  const support = clearance(pitch, bank, warp);
  const y = t >= duration ? support : Math.max(support,
    sample(keys, a, 1) + (support - keys.at(-1)[1]) * smoothstep(a, duration-.23, duration));
  return { x, y, z, truckX, yaw, pitch, bank, warp, rudder: 2.7*warp, elevator };
}

export function wrightFlight(t) {
  const run = trials.findLast(r => r.start <= t) ?? trials[0];
  const { trial, lift, duration, wind } = run;
  const time = clamp(t, run.start, run.stop);
  const a = time - lift;
  const landedTime = a - duration;
  const interval = trial < 4 && t >= run.stop;
  const p = position(run, a);
  const moving = a > -7 && landedTime < .26;
  const velocity = new Vector3();
  if (moving) {
    const epsilon = .0005;
    const l = position(run, a - epsilon), r = position(run, a + epsilon);
    velocity.set(r.x-l.x, r.y-l.y, r.z-l.z).divideScalar(2*epsilon);
  }
  // Fit 1,071 crank turns from release to stop, counting a one-second
  // linear coast as half a second at full speed. Exact tachograph timing was lost.
  const rate = 1071 / (7 + 59 + .5);
  const coast = clamp(landedTime, 0, 1);
  const turns = rate * (7 + Math.min(a, duration) + coast*(1 - .5*coast));
  const rpm = rate * 60 * (1 - coast);
  const height = Math.max(0, p.y - restHeight);
  const stage = interval ? "Interval" : trial + " · " + (a < -7 ? "Ready" : a < 0 ? "On rail"
    : landedTime < 0 ? "In flight" : landedTime < .46 ? "Contact" : "Landed");
  return {
    ...p, e, t, time, trial, run, stage, interval, airborneTime: a, runTime: a + 7, landedTime,
    damage: trial === 4 ? smoothstep(landedTime, 0, .19) : 0,
    velocity, speed: Math.hypot(velocity.x, velocity.z),
    airspeed: Math.hypot(velocity.x + wind*.44704, velocity.y, velocity.z),
    range: clamp(p.x - takeoffX, 0, run.distance), height, rpm, turns,
    propAngle: turns * (8 / 23) * 2 * Math.PI,
  };
}

// Local north/east distances on WGS84, anchored at the commemorative
// takeoff point. Only the interface to SolSim uses km and km/s.
export function wrightOrbit(date) {
  const t = (+date - wrightFlyer.start) / 1000;
  const f = wrightFlight(t);
  const lat = wrightFlyer.lat * rad;
  const w = Math.sqrt(1 - .00669437999 * Math.sin(lat)**2);
  const latitude = lat + (f.x - takeoffX) / (6335439.327 / w**3);
  const longitude = wrightFlyer.lon * rad + f.z * w / (6378137 * Math.cos(lat));
  const geo = { latitude, longitude, height: (f.height + 3) / 1000 };
  const up = new Vector3().setFromSphericalCoords(1, Math.PI/2-latitude, Math.PI/2+longitude);
  const east = new Vector3(0,1,0).cross(up).normalize();
  const north = up.clone().cross(east);
  const fixed = v => north.clone().multiplyScalar(v.x).addScaledVector(up, v.y).addScaledVector(east, v.z);
  const motion = fixed(f.velocity).multiplyScalar(.001);
  const top = fixed(new Vector3(0,1,0).applyEuler(attitude(f)));
  const angle = longitude + gstime(date);
  const velocity = new Vector3(-Math.sin(latitude)*Math.cos(angle), -Math.sin(latitude)*Math.sin(angle), Math.cos(latitude));
  const absent = t < e.pad || t > e.end;
  const flight = { t, e, wright: f, altitude: f.height/1000, speed: f.speed/1000, stage: f.stage, top, motion };
  return { pos: { mission: wrightFlyer, wright: true, flight, absent, velocity }, geo };
}
