import { MathUtils, Quaternion, Vector3 } from "three";
import { stackCentre } from "./apollo-launch.mjs";
import { events as e } from "./apollo-events.mjs";
import { sample } from "./missions.js";

// Flight-frame +X is downrange, +Y is radially outward. Slew the docked
// stack onto the local vertical with Eagle's docking tunnel facing down.
// Slew times are estimated. At DOI the -Y nozzle points downrange.
export function eaglePitch(t) {
  if (t > e.ascent)
    return -(Math.PI / 2) * MathUtils.smoothstep(t, e.ascent, e.insert);
  if (t >= e.touch) return 0;
  if (t >= e.pdi) return MathUtils.degToRad(sample(descentPitch, t - epoch, 1));
  const vertical = MathUtils.smoothstep(t, e.ready, e.undock - 30);
  const turn = MathUtils.smoothstep(t, e.doi - 180, e.doi - 10);
  return (Math.PI / 2) * (3 - vertical - turn);
}

// Columbia's +Y thruster exhaust points away from the Moon for the
// radial-down separation burn (Apollo 11 Mission Report, section 4.9).
export function columbiaPitch(t) {
  return (Math.PI / 2) * MathUtils.smoothstep(t, e.sepEnd, e.sepEnd + 180);
}

export const serviceClear = e.sm + 30;
const shield = new Vector3(0, -1, 0);
const separation = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -Math.PI / 2);

// The Saturn model is rebased around each remaining stage and later
// around the two docking vehicles. Camera mounts share that translation.
export function apolloCentre(t) {
  const smooth = MathUtils.smoothstep;
  const raised =
    smooth(t, e.split, e.split + 15) * 42.5 +
    smooth(t, e.split2, e.split2 + 20) * 30.8;
  return t < e.detach
    ? stackCentre + raised * 0.47
    : 3.5 *
      (smooth(t, e.rcs, e.dock) -
        smooth(t, e.undock, e.undock + 30) +
        smooth(t, e.redock - 180, e.redock) -
        smooth(t, e.jettison, e.jettison + 40));
}

export function setApolloAttitude(vehicle, { t, entryDirection }) {
  const smooth = MathUtils.smoothstep;
  if (t >= serviceClear && t < e.drogue) {
    // Align the shield with travel through the air. The attached plasma
    // streams back along +Y. The track becomes vertical by drogue deployment.
    const q = vehicle.quaternion.setFromUnitVectors(shield, entryDirection);
    // Allow an estimated 45 seconds to turn once the service module is clear.
    if (t < serviceClear + 45)
      q.slerp(separation, 1 - smooth(t, serviceClear, serviceClear + 45));
    return;
  }
  let pitch = -Math.PI / 2;
  if (t < e.detach) pitch *= smooth(t, e.pitch, 460);
  else if (t >= e.ready && t < e.redock) pitch = eaglePitch(t);
  else if (t >= e.drogue)
    pitch = Math.PI * (smooth(t, e.splash, e.splash + 6) - smooth(t, e.upright - 12, e.upright));
  // Clear all three axes when seeking out of the entry attitude.
  vehicle.rotation.set(0, 0, pitch);
}

// NASA Apollo 11 Lunar Surface Journal, "The First Lunar Landing".
// https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.landing.html
// Times relative to GET 102:45:00. Feet and ft/s match the callouts.
// Altitude is rounded and some readings lag their actual crossing times.
export const landingLatitude = (0.67416 * Math.PI) / 180;
export const landingLongitude = (23.47314 * Math.PI) / 180;
const foot = 0.0003048;
const epoch = 102 * 3600 + 45 * 60;
const end = e.touch - epoch;
const heights = [
  // Time, height, down rate. Earlier descent rates and missing rates estimated.
  [e.pdi - epoch, 15.24 / foot, 0],
  // Nominal braking profile (NASA, Apollo Lunar Descent and Ascent
  // Trajectories, Table I), joined to Apollo 11's actual high gate.
  [-539, 44934, 50],
  [-457, 39201, 89],
  [e.throttle - epoch, 24639, 106],
  [e.approach - epoch, 7129, 125],
  [-163, 3000, 75],
  [-149, 2000, 60],
  [-119, 750, 23],
  [-113, 700, 21],
  [-109, 600, 19],
  [-104, 540, 15],
  [-94, 400, 9],
  [-87, 350, 4],
  [-78, 300, 3.5],
  [-68, 270, 1.5],
  [-53, 250, 2.5],
  [-44, 220, 3.5],
  [-36, 200, 4.5],
  [-29, 160, 6.5],
  [-20, 120, 4],
  [-15, 100, 3.5],
  [-6, 75, 0.5],
  [8, 60, 2.5],
  [17, 40, 2.5],
  [21, 30, 2.5],
  [25, 20, 0.5],
  [end, 0, 1.7],
];
// Integrate the velocity segments backward from the surveyed touchdown
// point. The last forward call was qualitative. Sideways drift follows
// the crew debrief, with only the final leftward speed measured here.
function remaining(rates) {
  let distance = 0;
  const result = [];
  for (let i = rates.length - 1; i >= 0; i--) {
    const [time, speed] = rates[i];
    if (i < rates.length - 1) {
      const [next, other] = rates[i + 1];
      distance += ((next - time) * (speed + other)) / 2;
    }
    result.unshift([time, distance, speed]);
  }
  return result;
}
const finalRates = [
  [-94, 58],
  [-74, 47],
  [-53, 19],
  [-44, 13],
  [-37, 11],
  [-27, 9],
  [-15, 9],
  [-6, 6],
  [8, 2],
  [25, 4],
  [32, 1],
  [end, 0],
];
// Reconstructed ground speeds. Use the nominal braking profile until
// approach, then fit the remaining range to the crew's speed calls.
const forward = remaining([
  [e.pdi - epoch, 5530],
  [e.fixed - epoch, 5500],
  [-539, 3980],
  [-457, 3058],
  [e.throttle - epoch, 1450],
  [-313, 1320],
  [e.approach - epoch, 500],
  [-180, 300],
  [-163, 217],
  [-149, 163],
  [-119, 99],
  [e.holdAlt - epoch, 73],
  [e.manual - epoch, 60],
  ...finalRates,
]);
const right = remaining([
  [-94, 0],
  [17, 0],
  [25, 0.55],
  [32, 0],
  [end, -2.1],
]);

// Estimated degrees aft of local vertical, guided by the Apollo 11 Mission
// Report (Fig. 5-5) and the Surface Journal's description of the P64 pitch-over.
// The earlier face-up roll is about the thrust axis and doesn't end braking.
const descentPitch = [
  [e.pdi - epoch, 90],
  [-595, 81],
  [e.faceUp - epoch, 73],
  [e.throttle - epoch, 65],
  [-287, 59],
  [e.approach - epoch, 54],
  [e.antenna - epoch + 1, 46],
  [-180, 41],
  [-150, 30],
  [-120, 20],
  [e.holdAlt - epoch, 17],
];
// Over West Crater Armstrong eased off, then pitched back to brake again.
// Near the surface resolve thrust into braking and vertical support (ft/s²).
// Smooth the turns between intervals and use reported down rates to avoid
// pitching in response to small errors in the rounded altitude calls.
const lunarGravity = 1.62 / (foot * 1000);
for (let i = 0; i < finalRates.length - 1; i++) {
  const [a, v] = finalRates[i], [b, w] = finalRates[i + 1];
  const dt = b - a;
  const brake = (v - w) / dt;
  const support = lunarGravity + (sample(heights, a, 2) - sample(heights, b, 2)) / dt;
  const tilt = MathUtils.radToDeg(Math.atan2(brake, support));
  const ease = Math.min(3, dt / 4);
  descentPitch.push([i === 0 ? e.manual - epoch : a + ease, tilt], [b - ease, tilt]);
}
descentPitch.push([end, 0]);

// Cubic Hermite distance remaining and its negative derivative.
export function remainingMotion(keys, t, unit = 1) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [a, h, v] = keys[i],
    [b, k, w] = keys[i + 1];
  if (t < a) return [h * unit, 0];
  const dt = b - a,
    u = (t - a) / dt;
  const c = 3 * (k - h) + dt * (2 * v + w),
    d = 2 * (h - k) - dt * (v + w);
  return [
    (h + u * (-dt * v + u * (c + u * d))) * unit,
    (v - (u * (2 * c + 3 * d * u)) / dt) * unit,
  ];
}
export function descent(t) {
  if (t >= e.touch)
    return {
      altitude: 0,
      down: 0,
      along: 0,
      forward: 0,
      across: 0,
      right: 0,
      speed: 0,
    };
  const s = Math.max(t, e.pdi) - epoch;
  const [altitude, down] = remainingMotion(heights, s, foot);
  const [along, v] = remainingMotion(forward, s, foot);
  const [across, lateral] = remainingMotion(right, s, foot);
  const scale = 1 + altitude / 1737.4;
  return {
    altitude,
    down,
    along,
    forward: v * scale,
    across,
    right: lateral * scale,
    speed: Math.hypot(down, v * scale, lateral * scale),
  };
}

// The incoming orbit and powered descent share the same position and
// velocity at ignition. The forward speed is measured at flight altitude.
export const pdi = descent(e.pdi);
export const pdiAngle = pdi.along / (1737.4 * Math.cos(landingLatitude));
