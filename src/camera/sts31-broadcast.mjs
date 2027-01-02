import { MathUtils, Vector3 } from "three";
import { events as e } from "../spacecraft/sts31-events.mjs";
import { sts31TV } from "../spacecraft/sts31-archive.mjs";
import { doorLatch, rcs } from "../spacecraft/sts31-orbiter.js";
import { armPose, payloadPose } from "../spacecraft/sts31-hubble.js";
import { padRotation, sill } from "../spacecraft/sts31-pose.mjs";
import { servicePort } from "../spacecraft/sts31-pad.js";

const { smoothstep: ramp, lerp } = MathUtils;
const v = (...args) => new Vector3(...args);
export const sts31Windows = {
  pad: ["Pad 39B", e.pad, 6],
  press: ["Press site", e.pad, 14],
  hood: ["Oxygen vent hood", e.pad, e.vent + 16],
  deck: ["Engine deck", e.pad, .55],
  track: ["Cape tracker", 4, e.split + 6],
  down: ["Tank · looking down", e.pad, e.tank],
  split: ["Booster separation", e.split - 24, e.split + 15],
  chase: ["Discovery · chase", 8, e.end + 1],
  tank: ["External tank separation", e.meco - 20, e.tank + 41],
  aft: ["Engine cluster", e.split + 15, e.entry],
  bay: ["Payload bay", e.doors - 30, e.closed + 4],
  arm: ["Canadarm", e.grapple - 300, e.stow + 1],
  hubble: ["Hubble", e.unberth + 230, e.deploy + 1800],
  array: ["Solar arrays", e.masts, e.deploy + 30],
  release: ["Discovery and Hubble", e.unberth, e.deploy + 180],
  entry: ["Heat shield", e.entry, e.taem],
  approach: ["Edwards approach", e.approach - 15, e.touch - 18],
  final: ["Runway 22 · long lens", e.touch - 48, e.end + 1],
  runway: ["Touchdown · side view", e.gear, e.end + 1],
};
export const sts31Cameras = Object.fromEntries(Object.entries(sts31Windows).map(([id,[name]]) => [id,name]));
const gaps = [
  [e.pad, "pad"], [e.vent - 6, "hood"], [e.vent + 14, "pad"],
  [86, "chase"], [e.split - 7, "split"], [e.split + 10, "chase"],
  [e.meco - 5, "tank"], [e.tank + 20, "chase"], [e.oms - 8, "aft"],
  [e.omsCut + 5, "chase"], [e.doors - 9, "bay"], [e.doors + 165, "chase"],
  [e.trim - 8, "aft"], [e.trimCut + 6, "chase"], [e.grapple - 120, "arm"],
  [e.unberth - 15, "bay"], [e.unberth + 105, "release"], [e.masts - 20, "hubble"],
  [e.arrays - 8, "array"], [e.arrays + 315, "release"], [e.second - 10, "array"],
  [e.unfurled, "release"], [e.deploy - 28, "arm"], [e.deploy + 17, "release"],
  [e.deploy + 95, "hubble"], [e.deploy + 225, "chase"], [e.separate2 - 6, "aft"],
  [e.separate2 + 10, "chase"], [e.stow - 170, "bay"], [e.stow + 5, "chase"],
  [e.close - 12, "bay"], [e.closed + 3, "chase"], [e.retro - 8, "aft"],
  [e.retroCut + 5, "chase"], [e.peak - 370, "entry"], [e.peak + 310, "chase"],
  [e.approach, "approach"], [e.touch - 44, "final"],
];

export function sts31Available(f, id) {
  const win = sts31Windows[id];
  return !!win && f?.t >= win[1] && f.t < win[2] && f.t <= e.end;
}

export function sts31Camera(mode, f) {
  if (!f || f.t < e.pad || f.t > e.end) return "";
  const id = mode === "auto" ? sts31TV(f.t) ?? gaps.findLast(([t]) => t <= f.t)[1] : mode;
  return sts31Available(f, id) ? id : "";
}

// All dimensions in metres. Resolve the same transforms as the renderer,
// including the fixed deck, moving payload and the runway beyond the nose.
export function sts31Frame(id, f, aspect) {
  const { t, up, pose: p } = f;
  const craft = point => point.clone().applyQuaternion(p.rotation).add(p.offset);
  const local = (...xyz) => craft(v(...xyz));
  const ground = point => point.applyQuaternion(padRotation).add(p.pad);
  const aircraftUp = v(0, 1, 0).applyQuaternion(p.rotation);
  const target = v();
  function frame(position, aim, halfHeight, vertical = up, settings = {}) {
    const range = position.distanceTo(aim);
    return {
      position, target: aim, up: vertical.clone(), range,
      eye: p.centre.clone().addScaledVector(position, .001),
      tangent: halfHeight / range * Math.max(1, 1.12 / aspect), ...settings,
    };
  }
  const site = { ground: true };
  if (id === "pad" || id === "press") {
    const distant = id === "press";
    const height = Math.max(0, f.altitude * 1000);
    const eye = distant ? v(4350, 5, 2730) : v(1080, -10, 192);
    return frame(ground(eye), ground(v(0, distant ? 28 + .77 * height : 37 + height, 5)),
      distant ? 110 : 76 + ramp(t, 0, 6) * 18, up, site);
  }
  if (id === "hood") return frame(ground(v(-7.4, 44, -10)), ground(v(0, 54.65, .19)), 3.4, up, site);
  if (id === "deck") return frame(ground(v(16.82, 1.21, -.57)), ground(v(sill, 4.41, 0)), 3.97, up, site);
  if (id === "hold") {
    const point = servicePort.clone().add(v(0, .43, -.68));
    return frame(ground(v(13.87, 11.49, -4.02)), ground(point), 1.45, up, site);
  }
  if (id === "track") {
    const side = t >= 24.12;
    const eye = side ? v(t < 59.46 ? 22000 : 45000, -6, 660) : v(1760, -7, -1650);
    const h = t < 59.46 ? 33 : 36;
    return frame(ground(eye), target, h, v(0,1,0).applyQuaternion(padRotation), site);
  }
  if (id === "down") {
    const dock = point => point.applyQuaternion(p.stack).add(p.base);
    return frame(dock(v(4.94, 42.3, -3.1)), dock(v(7.06, 10, -6.1)), 20.7,
      v(1,0,0).applyQuaternion(p.stack), { onboard: true });
  }
  if (id === "split") {
    const dt = Math.max(t - e.split, 0);
    const distance = 88 + 12 * dt;
    const aim = target.addScaledVector(p.axis, -Math.min(32, 1.6 * dt ** 2));
    return frame(local(-distance * .39, distance, distance * .26), aim, 37 + 6 * dt, p.axis);
  }
  if (id === "tank") {
    const drift = Math.max(t - e.tank, 0);
    return frame(local(-45, 29, 66 + drift), local(5, -4.5 - drift * .58, 0), 32 + drift * .49, aircraftUp);
  }
  if (id === "aft") return frame(local(-43, 11, -19), local(-10, .7, 0), 13, aircraftUp);
  if (id === "jet") return frame(local(-21, 3, -9), craft(rcs[2]), 1.36, aircraftUp);
  if (id === "bay") {
    const rise = ramp(t, e.unberth, e.unberth + 220) * (1 - ramp(t, e.deploy + 6, e.deploy + 40));
    return frame(local(-18, 12, 12), local(0, 1.2 + 6 * rise, 0), 12.4 + 7 * rise, aircraftUp);
  }
  if (id === "latch") return frame(local(-4.9, 5.2, 7.2), craft(doorLatch), .91, aircraftUp);
  if (id === "entry")
    return frame(local(37, -23, 36), local(0, -.6, 0), 22.4, aircraftUp);
  if (id === "chase") {
    const land = ramp(t, e.taem, e.touch);
    const ascent = 1 - ramp(t, e.tank + 1, e.tank + 25);
    const bank = t < e.entry ? 1 : -1;
    return frame(local(lerp(31, -36, land), 20 + 24 * ascent, (53 + 22 * ascent) * bank),
      target, 22 + 11 * ascent, aircraftUp);
  }
  if (["arm", "release", "hubble", "array", "snag"].includes(id)) {
    const h = payloadPose(t);
    const centre = craft(h.position);
    const near = (point, offset) => craft(offset.applyQuaternion(h.rotation).add(point));
    if (id === "release") {
      const height = h.position.length();
      return frame(local(16, 28, -48 - height), centre.multiplyScalar(.48).addScaledVector(p.offset, .52),
        20 + height * .52, aircraftUp);
    }
    if (id === "arm") {
      const { tip } = armPose(t);
      // Cut to a view under the wrist once Hubble clears the bay.
      const raised = t >= e.unberth + 290 && t < e.deploy + 28;
      const lower = t < e.deploy ? ramp(t, e.unberth + 190, e.unberth + 250) : 0;
      const eye = raised ? v(-3.3, -7.7, -1.5) : v(-3.5, 5 - 4 * lower, -10);
      return frame(craft(eye.add(tip)), craft(tip), raised ? 2.5 : 3.2, aircraftUp);
    }
    if (id === "hubble") return frame(near(h.position, v(7, 22, 11)), centre, 10.7, aircraftUp);
    const side = t < e.second - 10 ? -1 : 1;
    const issue = id === "snag";
    const panel = issue ? h.snag : h.position.clone().add(v(0,0,side*3.45).applyQuaternion(h.rotation));
    const camera = issue ? v(-4, 1.5, 4.9) : v(-10, 3, side * 10);
    return frame(near(panel, camera), craft(panel), issue ? 2.18 : 7.3, aircraftUp);
  }
  const field = point => point.applyQuaternion(p.runway).add(p.field);
  const dt = t - e.touch;
  if (id === "approach") return frame(field(v(-3100, 6, 3800)), local(0, 1, 0),
    lerp(104, 49, ramp(dt, -97, -52)), up, site);
  const final = id === "final";
  const distance = final ? 2675 : -48;
  const wide = final && dt >= -23.45 && dt < -17.84;
  const half = final ? lerp(29, 18, ramp(dt, -40, -8)) + 100 * wide : 22;
  return frame(field(v(distance, 4, final ? -342 : -300)), local(0, 1.8, 0), half, up, site);
}
