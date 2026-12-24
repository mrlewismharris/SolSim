import { MathUtils } from "three";
import { events as e } from "./apollo-events.mjs";

// Flight-frame +X is downrange, +Y is radially outward. Slew the docked
// stack onto the local vertical with Eagle's docking tunnel facing down.
// Slew times are estimated. At DOI the -Y nozzle points downrange.
export function eaglePitch(t) {
  const vertical = MathUtils.smoothstep(t, e.ready, e.undock - 30);
  const turn = MathUtils.smoothstep(t, e.doi - 180, e.doi - 10);
  const upright = MathUtils.smoothstep(t, e.pdi, e.touch - 20);
  const climb = MathUtils.smoothstep(t, e.ascent, e.insert);
  return (Math.PI / 2) * (3 - vertical - turn - upright - climb);
}

// Columbia's +Y thruster exhaust points away from the Moon for the
// radial-down separation burn (Apollo 11 Mission Report, section 4.9).
export function columbiaPitch(t) {
  return (Math.PI / 2) * MathUtils.smoothstep(t, e.sepEnd, e.sepEnd + 180);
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
  [e.alarm1 - epoch, 8 / foot, 110],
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
const forward = remaining([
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
]);
const right = remaining([
  [-94, 0],
  [17, 0],
  [25, 0.55],
  [32, 0],
  [end, -2.1],
]);
// Reconstructed braking before the first paired altitude/speed call.
forward.unshift(
  [
    e.pdi - epoch,
    (0.36 * 1737.4 * Math.cos(landingLatitude)) / foot,
    1.67 / foot,
  ],
  [-163, 15500, 395],
);
// Cubic Hermite distance remaining and its negative derivative.
function motion(keys, t) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [a, h, v] = keys[i],
    [b, k, w] = keys[i + 1];
  if (t < a) return [h * foot, 0];
  const dt = b - a,
    u = (t - a) / dt;
  const c = 3 * (k - h) + dt * (2 * v + w),
    d = 2 * (h - k) - dt * (v + w);
  return [
    (h + u * (-dt * v + u * (c + u * d))) * foot,
    (v - (u * (2 * c + 3 * d * u)) / dt) * foot,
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
  const [altitude, down] = motion(heights, s);
  const [along, v] = motion(forward, s);
  const [across, lateral] = motion(right, s);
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
