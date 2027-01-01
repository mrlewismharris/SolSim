import { MathUtils, Vector3 } from "three";
import { separation } from "./starlink.js";

const { smoothstep, degToRad } = MathUtils;
const axis = new Vector3(0, 0, 1);

function cluster(n, radius) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (2 * Math.PI * i) / n;
    return i ? [radius * Math.cos(a), radius * Math.sin(a)] : [0, 0];
  });
}
export const merlinMounts = cluster(8, 1.17);
export const griffinMounts = cluster(6, 0.72);

// The mission clock drives both stages even when the camera is on one.
export function falconPower({ t, e }) {
  const burn = (begin, end, rise = 1, fall = 0.6) =>
    smoothstep(t, begin, begin + rise) * (1 - smoothstep(t, end - fall, end));
  const heavy = e.sideCut !== undefined;
  if (heavy) {
    const side = burn(e.ignite, e.sideCut);
    const core = burn(e.ignite, e.meco);
    const upper = burn(e.ses, e.park) + burn(e.tli, e.cutoff);
    const pulse = (a, b) => burn(a, b, 0.4, 0.4);
    const lander =
      pulse(e.mcc, e.mcc + 8) +
      pulse(e.trim, e.trim + 4) +
      pulse(e.loi, e.capture) +
      pulse(e.circ, e.polar) +
      pulse(e.doi, e.doi + 15) +
      pulse(e.pdi, e.touch);
    return {
      left: merlinMounts.map(() => side),
      core: merlinMounts.map(() => core),
      right: merlinMounts.map(() => side),
      upper: [upper],
      lander: griffinMounts.map(() => lander),
    };
  }
  const ascent = burn(e.ignite, e.meco, e.lift - e.ignite, 0.5);
  const entry = burn(e.entry, e.entryEnd, 1, 1);
  const landing = burn(e.landing, e.touch, 1, 0.5);
  const upper = burn(e.ses, e.seco, 0.5, 0.5) + burn(e.restart, e.cutoff, 0.25, 0.25);
  // Centre plus the opposing pair for entry, centre only for touchdown.
  const core = merlinMounts.map(
    (_, i) => ascent + (i === 0 ? entry + landing : i === 2 || i === 6 ? entry : 0),
  );
  return { core, upper: [upper] };
}

// Same moving origin and separation geometry as the rendered stack.
export function falconPose(f) {
  const { t, e, booster, pitch, km, altitude } = f;
  const phase = Math.max(0, t - e.split);
  const angle = -degToRad(pitch);
  const focus = new Vector3(0, booster ? -22 : -7 + 16 * smoothstep(phase, 0, 12), 0);
  const release = Math.max(0, t - e.deploy);
  if (release > 0) {
    const [along, radial, cross] = separation(f.payload.index, release);
    focus.lerp(new Vector3(-radial, 18.4 + release * 1.2 + along, cross), smoothstep(release, 0, 25));
  }
  if (!booster || t < e.touch - 1.5) focus.applyAxisAngle(axis, angle);
  return {
    focus,
    angle,
    core: booster ? 0 : -phase * 1.65 - 1.55 * Math.max(0, t - e.ses) ** 2,
    tilt: booster ? 0 : phase * 0.016,
    pad: new Vector3(-km * 1000, -50 - altitude * 1000, 0),
  };
}

export function placePayload(g, i, state) {
  const release = Math.max(state.t - state.e.deploy, 0);
  const settle = smoothstep(release, 10, 68);
  const [along, radial, cross] = separation(i, release);
  g.position.set(-radial, 18.4 + release * 1.2 + along, cross);
  const offset = state.offsets?.get(i);
  if (offset) {
    const [x, y, z] = separation(state.payload.index, release);
    g.position.lerp(new Vector3(-y - offset.y, 18.4 + release * 1.2 + x + offset.x,
      z + offset.z), smoothstep(release, 5, 65));
  }
  // The launcher lies along +X at deployment. Settle into the same
  // attitude as the orbit model before the camera hands over.
  const tumble = Math.sin(release * 0.06) * (1 - settle);
  g.rotation.set(Math.sin(i * 7) * tumble * .28, Math.cos(i) * tumble * .19, settle * Math.PI / 2);
}
