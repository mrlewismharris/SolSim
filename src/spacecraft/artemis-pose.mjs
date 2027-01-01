import { MathUtils, Matrix4, Quaternion, Vector3 } from "three";
import { RotateVector, Rotation_EQJ_EQD, SiderealTime, Vector } from "astronomy-engine";
import { artemisBurns } from "./artemis-power.mjs";
import { proximity } from "./artemis2-proximity.mjs";
import { artemis2 } from "./artemis2-events.mjs";
import { artemis1, events } from "./artemis-events.mjs";
import { surfaceHeight } from "./ocean.js";

const { smoothstep, degToRad, lerp } = MathUtils;
const Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
export const padYaw = degToRad(artemis1.heading - 180);
const crewBankTimes = [90, 192, 299, 388];
const bankTimes = [115.475, 390.45, 713.425, 793.425, 827.425, 864.4];

// Approximate thrust axes in EME2000. Integrate Earth and lunar gravity
// between the OEM vectors straddling each main or deep-space auxiliary
// burn and subtract that impulse from the observed change in velocity (see docs/artemis.md).
const thrustAxes = {
  otc1: [-.31697, .83850, .44323],
  otc3: [.93587, .14258, -.32220],
  opf: [-.32150, -.86014, -.39598],
  otc5: [.97231, .04566, .22918],
  otc6: [.16172, .36648, -.91627],
  dri: [-.43266, -.81928, -.37627],
  om3: [.36716, .86635, .33858],
  drd: [.99892, -.04576, .00836],
  rpf: [.89474, -.19372, -.40239],
  rtc5: [.50246, .70033, -.50702],
};

function coast(t, sun) {
  // Flight day 14 describes Orion's nominal tail-to-Sun coast. Rotate
  // the entire frame through the burn slew. Rebuilding roll from the
  // thrust axis near a celestial pole spun the camera at the return pass.
  const axis = sun.clone().negate();
  const side = Y.clone().cross(axis).normalize();
  const frame = new Matrix4().makeBasis(axis.clone().cross(side), axis, side);
  const attitude = new Quaternion().setFromRotationMatrix(frame);
  const burn = artemisBurns.find(b => thrustAxes[b.key] && t >= b.start - 420 && t <= b.end + 420);
  if (burn) {
    const date = new Date(artemis1.start + t * 1000);
    const v = RotateVector(Rotation_EQJ_EQD(date), new Vector(...thrustAxes[burn.key], date));
    const aim = new Vector3(v.x, v.z, -v.y).applyAxisAngle(Y, -degToRad(15 * SiderealTime(date))).normalize();
    const turn = new Quaternion().setFromUnitVectors(axis, aim);
    const fraction = smoothstep(Math.min(t - burn.start, burn.end - t), -420, 0);
    attitude.premultiply(new Quaternion().slerp(turn, fraction));
  }
  // Roll and the slew duration are estimates, independent of frame history.
  return attitude.multiply(
    new Quaternion().setFromAxisAngle(Y, .65 + .3 * Math.sin(t / 14000)));
}

// The origin shifts along the stack as each stage departs. Never move it
// away from the capsule to follow the parachutes. The ocean and flight
// instruments need the same datum even with the canopy camera selected.
export function artemisPose(f, basis, sun) {
  const { t, e } = f;
  const ramp = (a, b) => smoothstep(t, a, b);
  const pitch = degToRad(f.pitch);
  const rotation = basis.clone().multiply(new Quaternion().setFromAxisAngle(Z, -pitch));
  if (t < e.detach) {
    // The two flights share the fixed launcher, but roll to different azimuths.
    const yaw = f.artemis2 ? degToRad(artemis2.heading - 180) : padYaw;
    rotation.multiply(new Quaternion().setFromAxisAngle(Y, yaw * (1 - ramp(e.pitch, 22))));
  } else if (f.artemis2) {
    // The stage and vehicle use the same backflip pivot until the last
    // adapter view. Blend to JSC's recovered body frame for deep space.
    if (t <= e.cubes + 60)
      rotation.multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), proximity(t, e).flip));
    if (t > e.cubes + 60 && t < e.entry)
      rotation.slerp(f.attitude2, ramp(e.cubes + 60, e.cubes + 420));
  } else if (t < e.sm + 35) {
    rotation.slerp(coast(t, sun), ramp(e.detach + 120, e.detach + 490));
  }
  const slew = f.artemis2 ? e.entry - 70 : e.sm + 35;
  if (t >= slew) {
    // Rea et al. table 3 covers Artemis I only. The shorter crewed
    // descent uses estimated reversals until the chute bay points up.
    const bank = (f.artemis2 ? crewBankTimes : bankTimes).reduce((angle, time) =>
      lerp(angle, -angle, smoothstep(t - e.entry, time - 5, time + 5)), .87);
    const trim = 1 - ramp(e.cover - 75, e.cover);
    const retro = basis.clone()
      .multiply(new Quaternion().setFromAxisAngle(Z, (Math.PI - pitch) * trim))
      .multiply(new Quaternion().setFromAxisAngle(Y, bank * trim))
      .multiply(new Quaternion().setFromAxisAngle(Z, -.31 * trim));
    if (!f.artemis2) rotation.copy(coast(t, sun));
    rotation.slerp(retro, ramp(slew, f.artemis2 ? e.entry : e.sm + 200));
  }
  const centre = 49 + 28 * ramp(e.split, e.split + 19) + 5 * ramp(e.detach, e.detach + 17)
    + 2.65 * ramp(e.sm, e.sm + 12);
  const offset = new Vector3();
  const age = t - e.splash;
  if (age >= -1) {
    const dt = Math.max(0, age);
    const damping = Math.exp(-2.1 * dt);
    const heave = surfaceHeight(0, 0, dt) - .36 + damping * (.51 * Math.cos(4 * dt) - 1.1 * Math.sin(4 * dt));
    offset.copy(f.up).multiplyScalar(heave * smoothstep(age, -1, 0));
    const slope = (surfaceHeight(2, 0, dt) - surfaceHeight(-2, 0, dt)) / 4;
    rotation.multiply(new Quaternion().setFromAxisAngle(Z, .18 * damping * Math.sin(5 * dt) + slope * ramp(e.splash, e.splash + 1)));
  }
  f.top = Y.clone().applyQuaternion(rotation);
  f.sunLocal = sun.clone().applyQuaternion(rotation.clone().invert());
  f.mount = { rotation, origin: offset.addScaledVector(f.top, -centre) };
  f.chute = ramp(e.drogue, e.drogue + 6) - ramp(e.splash, e.splash + 8);
  f.range = 155 - 111 * ramp(e.split + 2, e.split + 26) - 9 * ramp(e.detach + 3, e.detach + 29)
    - 21 * ramp(e.sm + 3, e.sm + 23) + f.chute * (75 + 113 * ramp(e.mains, e.mains + 9));
}

export function artemisStage(t, e = events) {
  if (t >= e.detach && t < e.depart) return "Proximity operations";
  if (t >= e.depart && t < e.sm) return "Integrity";
  if (t >= e.power && t < e.restored) return "Orion · 4 trips";
  return t < e.boosters ? "SLS Block 1" : t < e.split ? "Core stage" :
    t < e.detach ? "ICPS + Orion" : t < e.sm ? "Orion" : t < e.splash ? "Crew module" : "Afloat";
}
