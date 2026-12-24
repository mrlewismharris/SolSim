import { MathUtils, Vector3 } from "three";
import { events as e } from "./apollo-events.mjs";
import { bells, j2Exit } from "./apollo-launch.mjs";

const smooth = MathUtils.smoothstep;
// Display colours, luminous reach in metres and expansion slope. Vacuum
// exhaust is deliberately enhanced for readability at the mission camera.
const hydrogen = { fringe: [0.24, 0.51, 1], brightness: 1.58, flare: 0.45 };
const service = { fringe: [1, 0.39, 0.21], brightness: 1.64, flare: 0.49 };
const descent = { fringe: [1, 0.53, 0.28], brightness: 1.66, flare: 0.39 };
const ascent = { fringe: [1, 0.46, 0.32], brightness: 1.56, flare: 0.34 };
const attitude = { fringe: [0.73, 0.53, 1], brightness: 1.26, flare: 0 };

// NASA Apollo 11 Mission Report, table 8.6-II and sections 4 and 7.4.9.
// The return correction and rendezvous manoeuvres use reaction control.
const sps = [
  [e.evade, e.evadeEnd],
  [e.mcc, e.mccEnd],
  [e.loi, e.loiEnd],
  [e.circ, e.circEnd],
  [e.tei, e.teiEnd],
];
const csmJets = [
  [e.rcs, e.rcsEnd],
  [e.finalSep, e.finalEnd],
  [e.homeTrim, e.homeEnd],
];
function burn(t, start, stop, rise = 0.24, fall = 0.18) {
  return smooth(t, start, start + rise) * (1 - smooth(t, stop - fall, stop));
}
function firing(t, windows, rise, fall) {
  for (const [start, stop] of windows) if (t >= start && t < stop) return burn(t, start, stop, rise, fall);
  return 0;
}

// All coordinates are local to the moving stage. These are the actual
// nozzle lips in the scaled GLBs, including the asymmetry of Eagle's quads.
const columbiaAft = [
  [-2.05, -5.67, -1.57],
  [-1.62, -5.67, 1.94],
  [1.46, -5.67, -2],
  [1.89, -5.67, 1.51],
];
const columbiaForward = [
  [-2.06, -3.94, -1.55],
  [-1.61, -3.94, 1.95],
  [1.44, -3.94, -2.01],
  [1.9, -3.94, 1.49],
];
const eagleForward = [
  [-1.65, 1.54, -1.92],
  [1.69, 1.54, -1.92],
  [-1.75, 1.44, 1.72],
  [1.82, 1.44, 1.74],
];
const eagleAft = [
  [-1.65, 0.58, -1.92],
  [1.69, 0.58, -1.92],
  [-1.75, 0.81, 1.72],
  [1.82, 0.81, 1.74],
];
const eagleLateral = [
  [-1.49, 1.05, -2.12],
  [1.52, 1.07, -2.12],
];

// Sample the actual nozzle schedule once for the display and the renderer.
// Within each RCS array the aft bank precedes the forward and lateral banks.
export function apolloPower(t) {
  const first = bells.map((_, i) => {
    const ignition = e.ignite + Math.ceil(i / 2) * 0.28;
    return burn(t, ignition, i ? e.meco : e.centre, 2.6, 0.24);
  });
  const second = bells.map((_, i) => burn(t, e.second, i ? e.seco : e.centre2, 0.55, 0.35));
  const single = burn(t, e.third, e.parkCut, 0.6, 0.3) + burn(t, e.tli, e.tliEnd, 0.6, 0.3);
  const main = firing(t, sps);
  const translate = firing(t, csmJets, 0.065, 0.075);
  const separate = burn(t, e.sep, e.sepEnd, 0.065, 0.075);
  const throttle =
    0.25 +
    0.75 * smooth(t, e.fixed - 1, e.fixed + 1) -
    0.44 * smooth(t, e.throttle, e.approach) -
    0.17 * smooth(t, e.approach, e.manual);
  const down =
    burn(t, e.doi, e.doiEnd) * (0.26 + 0.24 * smooth(t, e.doi + 14, e.doi + 16)) +
    burn(t, e.pdi, e.shutdown) * throttle;
  const up = burn(t, e.ascent, e.insert, 0.13, 0.16);
  // The timeline gives instants for the two corrections and first braking
  // pulse. Their short firing durations and nozzle selections are estimates.
  const lateral =
    burn(t, e.csi, e.csiEnd, 0.06, 0.07) +
    burn(t, e.trim1, e.trim1 + 0.8, 0.06, 0.07) +
    burn(t, e.trim2, e.trim2 + 1, 0.06, 0.07);
  const reverse =
    burn(t, e.cdh, e.cdhEnd, 0.06, 0.07) +
    burn(t, e.brake, e.brake + 1.3, 0.06, 0.07) +
    burn(t, e.tpf, e.tpfEnd, 0.06, 0.07);
  const forward = burn(t, e.settle, e.pdi, 0.06, 0.07) + burn(t, e.tpi, e.tpiEnd, 0.06, 0.07);

  return {
    first,
    second,
    third: [single],
    service: [main],
    descent: [down],
    ascent: [up],
    columbia: [...columbiaAft.map(() => translate), ...columbiaForward.map(() => separate)],
    eagle: [
      ...eagleAft.map(() => forward),
      ...eagleForward.map(() => reverse),
      ...eagleLateral.map(() => lateral),
    ],
  };
}

export function spacecraftBurns(mounts, jet, glow) {
  const { first, second, third, sm, lower, upper, capsule } = mounts;
  // While the discarded stage is in the jet, move the light down the
  // luminous column. Fall back to the bell light once the gap opens up.
  function hydrogenGlow(stage, trailing, y, power, reach) {
    const gap = -trailing.position.y;
    const plume = trailing.visible ? 1 - smooth(gap, 52, 85) : 0;
    const spread = Math.min(1, gap / 28) * plume;
    glow(stage, y - 12 * spread, 0x98caff, power * (1 + 48 * spread * spread), reach + 80 * plume);
  }
  const cluster = bells.map(([x, z], i) => jet(second, x * 0.64, 42.4, z * 0.64, 1.01, i, hydrogen));
  const j2 = jet(third, 0, j2Exit, 0, 1.04, 0, hydrogen);
  const command = jet(sm, 0, -11.07, 0, 1.34, 0, service);
  const dps = jet(lower, 0, -3.08, 0, 0.69, 0, descent);
  const aps = jet(upper, 0, -0.55, 0, 0.39, 0, ascent);

  // The shield is at -3.16 in Columbia's local frame. Flow wraps around
  // its rim, towards the nose, and follows the capsule through rotation.
  const plasma = jet(capsule, 0, -3.62, 0, 1.94, 0, { plasma: true }, new Vector3(0, 1, 0));

  function bank(parent, positions, direction, radius) {
    const jets = positions.map(([x, y, z], i) => jet(parent, x, y, z, radius, i, attitude, direction));
    return (power, start) => {
      jets.forEach((fire, i) => fire(power[start + i], radius * 29, 0.36));
    };
  }
  const translate = bank(sm, columbiaAft, new Vector3(0, -1, 0), 0.11);
  const separate = bank(sm, columbiaForward, new Vector3(0, 1, 0), 0.11);
  const forward = bank(upper, eagleAft, new Vector3(0, -1, 0), 0.069);
  const reverse = bank(upper, eagleForward, new Vector3(0, 1, 0), 0.069);
  const lateral = bank(upper, eagleLateral, new Vector3(0, 0, -1), 0.069);

  return (t, height, engines) => {
    const {
      second: power,
      third: [single],
      service: [main],
      descent: [down],
      ascent: [up],
      columbia,
      eagle,
    } = engines;
    const bankPower = power.reduce((sum, p) => sum + p, 0);
    cluster.forEach((fire, i) => fire(power[i], 41, 0.38));
    j2(single, 37, 0.41);
    command(main, 19, 0.44);
    dps(down, 12, 0.49, Math.max(0, height + 0.42));
    aps(up, 9, 0.48, Math.max(0, height));
    translate(columbia, 0);
    separate(columbia, columbiaAft.length);
    forward(eagle, 0);
    reverse(eagle, eagleAft.length);
    lateral(eagle, eagleAft.length + eagleForward.length);

    // Heating peaks during the fast, high portion of entry and subsides
    // well before the drogue deployment as the capsule slows.
    const heat = smooth(t, e.entry, e.entry + 93) * (1 - smooth(t, e.entry + 122, e.entry + 340));
    plasma(heat, 15, 0.27);

    // Reuse the launch light. A hot bell lights nearby metal even when
    // the core is occluded by the spacecraft from the viewer's angle.
    if (heat) glow(capsule, -3.54, 0xff5623, heat * 16, 6);
    else if (bankPower) hydrogenGlow(second, first, 41, bankPower * 18, 14);
    else if (single) hydrogenGlow(third, second, j2Exit - 0.82, single * 30, 9);
    else if (main) glow(sm, -11.86, 0xffb484, main * 32, 9);
    else if (down) glow(lower, -3.08 - Math.min(0.5, height + 0.22), 0xffb881, down * 11, 5);
    else if (up) glow(upper, -0.55 - Math.min(0.4, height), 0xffbc93, up * 6, 4);
  };
}
