import { MathUtils, Quaternion, Vector3 } from "three";
import { events as e } from "./sputnik-events.mjs";

const smooth = MathUtils.smoothstep;

// Command and contact times from the range report of 17 October 1957.
// Thrust fractions and transition shapes are estimates. One RD-107 drives
// four main chambers. Its two steering chambers shut off separately.
const intermediate = 60.5 / 99.4;
export const sideSteering = t => 1 - smooth(t, e.split, e.split + .09);

export function sputnikPower(t) {
  // Preliminary thrust lasts 6.7 s. Block G lagged by 0.4–0.5 s on the
  // first step and by 1.2 s on the main step *after* leaving the pad.
  const preliminary = .18 * smooth(t, e.ignite, e.countdown - 6.7);
  const second = (.8 - intermediate) * smooth(t, e.second, e.second + .45);
  const reduce = 1 - (1 - intermediate) * smooth(t, e.throttle, e.throttle + 1.2);
  const tail = 1 - smooth(t, e.sideCut, e.joints);
  function side(firstDelay, mainDelay) {
    const first = (intermediate - .18) * smooth(t - firstDelay, e.countdown, e.countdown + .35);
    const main = .2 * smooth(t - mainDelay, e.full, e.full + .65);
    return (preliminary + first + second + main) * reduce * tail;
  }
  const normal = side(0, 0), late = side(.45, 1.2);
  // The safety switch cleared the engine after a sustained pressure loss.
  const core = (preliminary + .82 * smooth(t, e.main, e.second))
    * (1 - smooth(t, e.starvation, e.cutoff));
  return {
    rd107: Array.from({ length: 16 }, (_, i) => i >= 8 && i < 12 ? late : normal),
    rd108: Array(4).fill(core),
  };
}

// Local metres along +Y from the R-7 thrust plane. Cap the local displacement
// once both companions have left the close-up to keep sub-mm detail stable.
export const sputnikCentre = (t) => 28.7 + 2.73 * MathUtils.clamp(t - e.deploy, 0, 300);

// Integral of smoothstep for a finite impulse followed by steady coasting.
function drift(age, ramp) {
  const u = MathUtils.clamp(age / ramp, 0, 1);
  return ramp * u ** 3 * (1 - 0.5 * u) + Math.max(0, age - ramp);
}

// The reflector camera shares this motion of Block A. The core and nose
// cap rotate about their own centres of mass after separation.
export function coreDrift(t) {
  const coast = drift(t - e.deploy, 1.6);
  // No abrupt tank pressure drop indicated a braking jet. Retain just a
  // small assumed tip-off rate and transverse drift from spring release.
  return { lateral: -0.018 * coast, turn: 0.004 * coast, coast };
}

// Approximate the rapid initial spin decay and much slower subsequent
// decline in Beletskii's Oct 4–25 measurements. Integrate the linear rpm
// segments analytically so phase is independent of step size and seek order.
const spin = [
  [0, 10.7],
  [0.6, 9.6],
  [1, 7.4],
  [1.5, 7],
  [20, 6.4],
];
const axis = new Vector3(0.1, 1, -0.07).normalize();
export function sputnikAttitude(t) {
  // Let the four antenna hinges clear their slots before beginning roll.
  const days = drift(t - e.deploy - 0.42, 0.26) / 86400;
  let turns = 0;
  for (let i = 1; i < spin.length; i++) {
    const [start, a] = spin[i - 1],
      [end, b] = spin[i];
    const dt = MathUtils.clamp(days - start, 0, end - start);
    turns += dt * 1440 * (a + ((b - a) * dt) / (2 * (end - start)));
  }
  // No fading measurements after the transmitter went silent.
  const [last, rpm] = spin.at(-1);
  turns += Math.max(0, days - last) * rpm * 1440;
  return new Quaternion().setFromAxisAngle(axis, 2 * Math.PI * (turns % 1));
}
