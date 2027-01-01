import { MathUtils, Quaternion, Vector3 } from "three";
import { events as e } from "../spacecraft/artemis-events.mjs";
import { artemisPadBasis, artemisPadOffset } from "../spacecraft/artemis-orbit.js";
import { crewFrame } from "./artemis2-frame.mjs";
import { launchCuts, launchWindows } from "./artemis-launch.mjs";
import { padYaw } from "../spacecraft/artemis-pose.mjs";
import { artemisWingView } from "../spacecraft/artemis-orion.js";

const { smoothstep, lerp } = MathUtils;
const v = (...xyz) => new Vector3(...xyz);
// Only these lenses have structure immediately beside the optical axis.
const onboard = new Set(["wing", "wingAft", "array", "release", "hatch"]);
// Match the replay clock's millisecond resolution at fractional cuts.
// Subtracting 14 from 130.818 otherwise delays the opening by one tick.
const beforeBoosters = lead => Math.round((e.boosters - lead) * 1000) / 1000;
export const padRotation = new Quaternion().setFromRotationMatrix(artemisPadBasis)
  .multiply(new Quaternion().setFromAxisAngle(v(0, 1, 0), padYaw));

export const artemisWindows = {
  ...launchWindows,
  pad: ["Launcher perimeter", e.pad, 17],
  tower: ["Mobile launcher · upper deck", e.pad, 6.2],
  deck: ["Engine deck", e.pad, .7],
  tracker: ["Cape tracker", e.pad, 72],
  down: ["Core · looking down", e.pad, e.split],
  staging: ["Booster separation", beforeBoosters(14), e.boosters + 14],
  panels: ["Orion · ascent", e.fairing - 25, e.escape + 16],
  coreFlight: ["Core · flight profile", 232.5, e.split + 2],
  longTrack: ["Distant track", 232.5, e.meco],
  joint: ["Core separation", e.meco - 12, e.split + 29],
  upper: ["ICPS and Orion", e.split, e.detach + 25],
  wing: ["Solar wing camera", e.deployed, e.sm],
  release: ["Orion · looking aft", e.detach + 3.767, e.detach + 60],
  array: ["Service module · wing view", e.deployed, e.sm],
  orion: ["Orion exterior", e.split + 20, e.sm + 35],
  engine: ["Service module · aft", e.detach + 12, e.sm],
  earth: ["Earth return view", e.detach, e.sm],
  moon: ["Lunar horizon", e.detach, e.sm],
  pair: ["Earth occultation", e.eclipse - 360, e.clear + 360],
  capsule: ["Crew module", e.sm, e.end + 1],
  shield: ["Heat shield", e.sm + 15, e.cover],
  chutes: ["Parachutes", e.cover - 5, e.splash + 6],
  hatch: ["Looking up at the chutes", e.drogue, e.splash],
  recovery: ["Recovery · telephoto", e.splash - 90, e.end + 1],
  sea: ["Waterline", e.splash - 15, e.end + 1],
};
export const artemisCameras = Object.fromEntries(Object.entries(artemisWindows).map(([id, [title]]) => [id, title]));
export const artemisCuts = [
  ...launchCuts,
  // Keep the hardware in frame through the tracker dropout / title card.
  [e.fairing - 7, "panels"], [205.6, "airborne"], [232.5, "coreFlight"],
  [299.967, "longTrack"], [309.433, "coreFlight"], [347.6, "longTrack"],
  [355.1, "coreFlight"], [e.meco, "joint"],
  [e.split + 17, "upper"], [e.arrays - 10, "orion"], [e.deployed + 1, "wing"],
  [e.raise - 7, "upper"], [e.raiseEnd + 10, "wing"], [e.tli - 8, "upper"],
  [e.tli + 40, "wing"], [e.cutoff - 20, "upper"], [e.detach + 3.767, "release"],
  [e.detach + 60, "earth"],
  [e.otc1 - 7, "engine"], [e.otc1 + 38, "earth"], [e.soi, "moon"],
  [e.opf - 9, "engine"], [e.opf + 14, "moon"], [e.outbound + 15, "wing"],
  [e.link - 6, "orion"], [e.dri - 65, "array"], [e.dri + 8, "engine"],
  [e.dri + 63, "array"], [e.dri + 95, "moon"],
  [e.eclipse - 360, "pair"], [e.clear + 360, "earth"], [e.drd - 60, "array"],
  [e.drd + 140, "moon"], [e.power - 12, "orion"], [e.power + 20, "wing"],
  [e.rpf - 9, "engine"], [e.rpf + 14, "moon"], [e.inbound + 38, "earth"],
  [e.sm - 10, "orion"], [e.sm + 14, "capsule"], [e.entry + 160, "shield"],
  [e.skip - 14, "capsule"], [e.damage + 14, "shield"], [e.second + 15, "capsule"],
  [e.cover - 4, "chutes"], [e.drogue + 1, "hatch"],
  [e.splash - 90, "recovery"], [e.splash + 20, "capsule"],
];

export function artemisAvailable(f, id) {
  const window = artemisWindows[id];
  return !!f && !!window && f.t >= window[1] && f.t < window[2];
}
export function artemisCamera(mode, f) {
  if (!mode || !f) return "";
  const id = mode === "auto" ? artemisCuts.findLast(([time]) => f.t >= time)?.[1] : mode;
  return artemisAvailable(f, id) ? id : "";
}

// Use the rendered model's rotation and origin, including its changing
// centre of interest and water contact. Span is vertical coverage in metres.
export function artemisFrame(id, f, aspect, zoom = 1, dock, guide = false) {
  const { t, point, mount, e } = f;
  const sidePanel = (dock === "left" || dock === "right") && aspect >= 1.2;
  const besideFilm = sidePanel && guide;
  const world = p => p.applyQuaternion(mount.rotation).add(mount.origin);
  const station = p => p.applyQuaternion(padRotation).add(f.padOffset ?? artemisPadOffset(point));
  const ramp = (a, b) => smoothstep(t, a, b);
  function shot(position, target, up, span, ground = false) {
    const range = position.distanceTo(target);
    return { position, target, up, range, ground, onboard: onboard.has(id),
      tangent: span / (2 * range * Math.min(1, aspect / 1.13)),
      eye: point.clone().addScaledVector(position, .001) };
  }
  const vehicle = (p, target, span, up = v(0, 1, 0)) =>
    shot(world(p), world(target), up.applyQuaternion(mount.rotation), span);
  // Independent of the stack roll. The site stays fixed in the Earth
  // frame even after the terrain mesh has been culled. Include curvature
  // in the station height for the longer baselines.
  function ground(x, y, z, target, span) {
    const p = station(v(x, y - (x * x + z * z) / 12742000, z));
    return shot(p, target, p.clone().addScaledVector(point, 1000).normalize(), span, true);
  }
  if (f.artemis2) {
    const custom = crewFrame(id, f, { vehicle, shot, ground, world, station, ramp, besideFilm, zoom });
    if (custom) return custom;
  }
  switch (id) {
    case "perimeter":
      return ground(2720, -22, 90, station(v(0, 45, 0)), 249);
    case "icps":
      return ground(-73, 97, 142, station(v(besideFilm ? -2.8 : -7.9, 70, 0)), besideFilm ? 32 : 20.8);
    case "profile":
      return ground(116, -12, 430, station(v(-10, besideFilm ? 51 : 62, 0)), besideFilm ? 125 : 94.4);
    case "skirts":
      return ground(-13.8, 1.68, .48, station(v(0, 5.52, .84)), besideFilm ? 18.8 : 12.63);
    case "overhead":
      return ground(-12.9, 103, 1.8, station(v(0, 86, 0)), 14);
    case "lagoon": {
      const rise = ramp(5, 15.4);
      const view = ground(4740, -22, 2930, station(v(-29, 91 + 227 * rise, 0)), 411 + 576 * rise);
      view.shoreRight = station(v()).sub(view.position).cross(view.up).normalize();
      return view;
    }
    case "closeTrack":
      return ground(5800, -18, -310, world(v(0, 12, 0)), 228 - 48 * ramp(15, 40));
    case "south":
      return ground(15900, -20, 9400, world(v(0, -12, 0)), 405 - 205 * ramp(33, 86));
    case "wideTrack":
      return ground(6800, -22, 1100, world(v(0, -35, 0)), 1220);
    case "aft":
      return ground(2390, -19, -2810, world(v(0, -18, 0)),
        125 - 46 * ramp(95, 114) + 145 * ramp(126, 137));
    case "horizon":
      return ground(22200, -17, 21900, world(v(0, 15 - 95 * ramp(139, 148), 0)),
        119 + 244 * ramp(137, 150));
    case "airborne":
      return ground(34500, 14400, -63000, v(), 301);
    case "longTrack":
      return ground(15600, -16, 8500, v(), 620);
    case "coreFlight": {
      const aim = world(v(0, 31, 0));
      if (besideFilm) aim.addScaledVector(f.up, -26 / Math.max(1, zoom));
      return { ...shot(f.right.clone().multiplyScalar(169).addScaledVector(f.top, -47),
        aim, f.up, besideFilm ? 236 : 112), subjectRadius: 55 };
    }
    case "deck":
      return shot(station(v(6.1, 2.35, 2.2)), station(v(-1, 1.9, 0)), f.up, 7.6, true);
    case "tower":
      return shot(station(v(-10.7, 93, -5.4)), world(v(0, 82, 0)), f.up, 28 + 42 * ramp(0, 7), true);
    case "pad":
      return shot(station(v(137, 34, 60)), world(v(-6, 49, 0)), f.up, 156 + 78 * ramp(0, 11), true);
    case "tracker":
      return shot(station(v(1800, -20, -2260)), v(), f.up, 185 + 117 * ramp(0, 21), true);
    case "down":
      // The lens sits 55 cm outside the tank. Leave room for the near
      // edge in portrait crops while retaining more detail on the pad.
      return { ...vehicle(v(4.75, 59, .28), v(9, 0, 0), 85, v(1, 0, 0)), nearLimit: .2 };
    case "staging":
      return vehicle(v(104, 31, 13), v(0, (f.artemis2 ? 43 : 32) - 15 * ramp(e.boosters, e.boosters + 6), 0),
        (f.artemis2 ? 114 : 94) + 92 * ramp(e.boosters, e.boosters + 7));
    case "panels": {
      // The lens is outside the 98.15 m stack, centred at station 49.
      // Its known 50 m envelope gives the unfolding wings extra precision.
      const span = 32 + 29 * ramp(e.fairing, e.escape + 4);
      const camera = v(33, 88, 19), target = v(0, 85, 0);
      if (sidePanel && guide) {
        // The engine readout covers the left wing at fairing release.
        // Move the framing towards the gap between readout and guide.
        const left = v(-camera.z, 0, camera.x).setLength(.095 * span / Math.max(1, zoom));
        camera.add(left);
        target.add(left);
      }
      const frame = vehicle(camera, target, span);
      frame.subjectRadius = 50;
      return frame;
    }
    case "joint":
      return vehicle(v(21, 76, 39), v(0, 69, 0), 27 + 24 * ramp(e.split, e.split + 12));
    case "upper": {
      // Track the real limb through parking orbit. Looking slightly
      // forward past the nozzle leaves room for the RL10 plume and the
      // increasing gap between the stages. Keep the horizon level.
      const burn = ramp(e.raise - 7, e.raise) - ramp(e.raiseEnd, e.raiseEnd + 9)
        + ramp((e.apogee ?? e.tli) - 8, e.apogee ?? e.tli) - ramp(e.apogeeEnd ?? e.cutoff, (e.apogeeEnd ?? e.cutoff) + 15);
      const angle = Math.acos(6371 / point.length()) - .075;
      const eye = f.right.clone().multiplyScalar(.92).addScaledVector(f.forward, -.4)
        .setLength(36 * Math.cos(angle)).addScaledVector(f.up, 36 * Math.sin(angle));
      const aim = world(v(0, 75.6 - burn * 4 - 4 * ramp(e.detach, e.detach + 18), 0));
      const span = 22 + 6 * burn + 12 * ramp(e.detach - 12, e.detach + 10);
      return shot(eye.add(aim), aim, f.up, span);
    }
    case "wing": {
      const { eye, target, up } = artemisWingView(f);
      return vehicle(eye, target, 10, up);
    }
    case "release": {
      // Look past the service module to the open ring of the receding
      // ICPS. The separation hardware and camera share the same mount.
      const eye = v(3.1, 82.2, -1.65);
      // In the narrow strip beside the recording, keep the departing
      // adapter in the gap by panning along its 1.04 m/s coast.
      const aim = besideFilm ? v(0, 79 - 1.04 * (t - e.detach), 0) : v(-3.6, 70.7, 2.2);
      return vehicle(eye, aim, besideFilm ? 1.94 * eye.distanceTo(aim) : 22, v(-.47, 0, -.88));
    }
    case "array": {
      const { eye } = artemisWingView(f);
      return vehicle(v(2.65, 78.25, 1.52), eye.multiplyScalar(.55).add(v(0, 36, 0)),
        6.2, v(0, 0, 1));
    }
    case "orion": {
      // A forward quarter view of unfolding solar arrays, then rotate
      // with the spacecraft once it separates from the upper stage.
      const open = ramp(e.arrays, e.deployed);
      const tilt = .35 * (1 - ramp(e.deployed, e.detach));
      return vehicle(v(-12 - tilt * 25, 103, 23), v(0, 82.5, 0), 14 + 8 * open);
    }
    case "engine":
      return vehicle(v(18, 62, 18), v(0, 80, 0), 25);
    case "moon":
    case "earth": {
      // Keep the capsule to one side of the line of sight to the body.
      const lunar = id === "moon";
      const relative = lunar ? point.clone().sub(f.moon) : point;
      const away = relative.clone().normalize();
      const across = v(0, 1, 0).cross(away).normalize();
      // Look along the limb on the two low passes. Rotate the sightline
      // towards the oblique sunlight so the array does not go edge-on.
      const radius = Math.asin((lunar ? 1737.4 : 6371) / relative.length());
      if (lunar) {
        across.applyAxisAngle(away, -1.4 * smoothstep(radius, .15, 1));
        away.applyAxisAngle(across, radius * .88 * smoothstep(radius, .08, .55));
      } else if (sidePanel) {
        // Place the Moon below the guide at maximum distance.
        across.applyAxisAngle(away, .82);
      }
      const up = away.clone().cross(across);
      // Pull back and narrow the lens together as the body recedes.
      // Orion keeps its scale while a distant disc stays resolvable.
      const distant = 1 - smoothstep(radius, .015, .18);
      const distance = Math.max(35, Math.min(35 + 160 * distant, 6 / Math.tan(radius)));
      if (sidePanel) {
        // Leave the engine banks on the left clear of the spacecraft.
        // Aim just below Earth so the capsule, Earth and Moon form a
        // triangle. At high zoom bring the aim back onto Orion.
        const bias = 1 - smoothstep(zoom, 1, 2.5);
        const aim = across.multiplyScalar((lunar ? -3.5 : -5.8) * bias)
          .addScaledVector(up, (lunar ? 2 : 3.8) * bias);
        const eye = away.multiplyScalar(distance).add(aim);
        if (!lunar) eye.addScaledVector(up, 5 * distant);
        return shot(eye, aim, up, lunar ? 31 : 36);
      }
      const shift = lunar ? -3.5 - 6 * distant : 6.7 + 3.2 * distant;
      const offset = across.multiplyScalar(shift).addScaledVector(up, 2.3);
      return shot(away.multiplyScalar(distance).add(offset), offset, up, lunar ? 27 : 30);
    }
    case "pair": {
      // Centre the two directions, including the partial phases on
      // either side of the 53-minute interval when Earth disappears.
      const eye = point.clone().setLength(-14);
      const sight = f.moon.clone().sub(point).normalize().add(eye.clone().normalize()).setLength(100);
      if (sidePanel) {
        const right = sight.clone().cross(v(0, 1, 0)).normalize();
        const up = right.clone().cross(sight).normalize();
        const bias = 1 - smoothstep(zoom, 1, 2);
        sight.addScaledVector(right, -(guide ? 3.45 : 1.3) * bias).addScaledVector(up, bias);
        return shot(eye, sight.add(eye), up, 14.8);
      }
      return shot(eye, sight.add(eye), v(0, 1, 0), 8.4);
    }
    case "shield":
      return vehicle(v(1, 73, 2), v(0, 83.7, 0), 8.8, v(0, 0, 1));
    case "capsule": {
      const tilt = ramp(e.cover - 90, e.cover);
      return vehicle(v(8, lerp(79, 87, tilt), 8), v(0, 85, 0),
        9 + 8 * (1 - tilt) + 4 * ramp(e.splash, e.splash + 4));
    }
    case "chutes": {
      // Widen for the cover extraction before the drogues appear. The
      // mains reach line stretch well before their skirts inflate fully.
      const height = 2 + 27 * ramp(e.cover - .55, e.cover + .95)
        - 13 * ramp(e.cover + 2.8, e.drogue - .6) + 20 * ramp(e.mains - 1.8, e.mains + 2.6);
      // Centre magnified shots on Orion instead of empty space between
      // the capsule and the suspended canopies.
      const centre = height * (1 - smoothstep(zoom, 1, 2));
      return shot(f.forward.clone().multiplyScalar(36 + height * 4).addScaledVector(f.up, centre),
        f.up.clone().multiplyScalar(centre), f.up, height * 3 + 9);
    }
    case "hatch":
      // Above the crown, looking along the risers. Offset the lens
      // from the line roots and keep all three inflated skirts visible.
      return vehicle(v(1.25, 86.8, 0), v(0, 130, 0), besideFilm ? 61 : 48, v(1, 0, 0));
    case "recovery": {
      const h = f.altitude * 1000;
      const aim = 34 * (1 - ramp(e.splash + 1, e.splash + 10)) * (1 - smoothstep(zoom, 1, 2));
      const eye = f.forward.clone().multiplyScalar(2210).addScaledVector(f.up, 14 - h);
      const span = 167 + 49 * ramp(e.splash - 12, e.splash) - 188 * ramp(e.splash + 13, e.splash + 21);
      return shot(eye, f.up.clone().multiplyScalar(aim), f.up, span, true);
    }
    case "sea": {
      const h = f.altitude * 1000;
      const target = f.up.clone().multiplyScalar(-Math.min(.1 * h, 3));
      return shot(f.forward.clone().multiplyScalar(24 + h).addScaledVector(f.up, 1.5 - h),
        target, f.up, 13 + Math.min(h * .7, 24), true);
    }
    case "power": return vehicle(v(5, 82, 5), v(1.45, 81.8, 1.45), 4.9);
    case "damage": return vehicle(v(2.4, 78.8, 2.4), v(.98, 83.61, 1), 3.7, v(0, 0, 1));
    case "bolts": return vehicle(v(3.15, 80.4, 0), v(1.86, 83.72, 0), 1.6, v(0, 0, 1));
  }
}
