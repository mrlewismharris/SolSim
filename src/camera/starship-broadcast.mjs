import { MathUtils, Vector3 } from "three";
import { dispenserOffset, starshipPose, v3Rotation } from "../spacecraft/starship-flight.js";

const { smoothstep, degToRad } = MathUtils;
// Space Affairs' Flight 16 replays. Read the in-picture flight clock at
// 00:51:49 in part one and 11:24:00 (T+22:30:35) in part two.
// Skip the T-1:00 hold. The overlay resets briefly after the booster
// catch and resumes with a two-second change in its clock offset.
export function flight16Video(t) {
  const arrival = t >= 39995;
  return {
    id: arrival ? "gF_CCoCEYy8" : "sZ1Q-9AcoAs",
    seconds: Math.max(0, Math.floor(arrival ? t - 39995 : t + (t < -60 ? 3030 : t < 430 ? 3109 : 3111))),
    available: t >= -600 && (t < 39688 || (arrival && t < 81800)),
  };
}

// Flight-clock cuts sampled from the Space Affairs launch and return
// replays. Follow the vehicle feed in split screens. Skip presenter
// segments, camera dropouts and the tracking camera's loss of lock.
const boosterFeed = 165;
const resumeShip = 473;
const cuts = [
  [-600, "aerial"],
  [-405, "pad"],
  [-371, "aerial"],
  [-271, "coast"],
  [-196, "flyby"],
  [-185, "coast"],
  [-84, "tower"],
  [-60, "coast"],
  [-47, "pad"],
  [1.8, "flyby"],
  [7.7, "chase"],
  [17, "track"],
  [26.6, "aft"],
  [49, "track"],
  [76, "aft"],
  [boosterFeed, "track"],
  [207, "fin"],
  [234, "track"],
  [293, "fin"],
  [352, "engines"],
  [380, "approach"],
  [386, "catch"],
  [414, "crown"],
  [434, "catch"],
  [resumeShip, "aft"],
  [494, "port"],
  [534, "aft"],
  [1445, "port"],
  [1545, "deck"],
  [1571, "port"],
  [2080, "slot"],
  [4600, "orbit"],
  [77681, "deck"],
  [77706, "port"],
  [79390, "flap"],
  [79710, "deck"],
  [79722, "flap"],
  [80174, "deck"],
  [80219, "flap"],
  [80241, "deck"],
  [80253, "flap"],
  [80900, "track"],
  [80934, "flap"],
  [81012, "track"],
  [81052, "approach"],
  [81074, "padCatch"],
  [81085, "catch"],
];
// The viewer chooses the specific payload to follow during deployment.
export function flight16Subjects(t, e, followShip) {
  return {
    booster: t >= boosterFeed && t < resumeShip,
    ship: t >= e.deploy - 10 && t < e.end ? followShip : t >= e.deorbit - 10 && t < e.shipCatch + 20,
  };
}

function directedCamera(t) {
  return cuts.findLast(([start]) => t >= start)?.[1] ?? "";
}

export const flight16Cameras = {
  coast: "Starbase overview",
  aerial: "Pad 2 aerial",
  tower: "Tower base",
  pad: "Pad 2 low",
  flyby: "Tower · lift-off",
  chase: "Aerial tracking",
  track: "Long lens",
  engines: "Raptor close-up",
  approach: "Tower approach",
  catch: "Catch aerial",
  crown: "Tower · booster ring",
  padCatch: "Tower · ship catch",
  aft: "Ship · looking aft",
  port: "Ship · opposite flap",
  deck: "Ship · engine deck",
  fin: "Booster · grid fin",
  flap: "Ship · flap",
  orbit: "Ship · orbital",
  ring: "Hot-stage ring · inside",
  skirt: "Ship · engine skirt",
  bay: "V3 bay · inside",
  slot: "V3 dispenser",
  sat: "V3 · looking back",
};

export function flight16Available(f, id) {
  if (!f || f.t < f.e.pad) return false;
  if (id === "sat") return f.deployed && f.age <= 90;
  if (f.deployed && f.age > 11) return false;
  const { t, e, booster, returning } = f;
  switch (id) {
    case "coast":
    case "aerial":
    case "tower":
    case "pad":
      return t < 16;
    case "flyby":
      return t < 10;
    case "chase":
      return t >= 0 && t < 27;
    case "track":
      return t < e.seco || (returning && t >= e.transonic - 60);
    case "engines":
      return booster && t >= e.landing - 15 && t < e.touch;
    case "crown":
      return booster && t >= e.touch;
    case "padCatch":
      return returning && t >= e.flip;
    case "approach":
    case "catch":
      return (booster && t >= e.landing) || (returning && t >= e.flip - 14);
    case "port":
    case "aft":
      return !booster && !f.deployed && t < e.entry;
    case "deck":
      return !booster && !f.deployed && (t < e.entry || returning);
    case "fin":
      return booster || t < e.split;
    case "flap":
      return returning && t < e.flip;
    case "ring":
      return t < e.split + 2.3;
    case "skirt":
      return t < e.split + (booster ? 6 : 12);
    case "bay":
    case "slot":
      return t >= e.deploy - 10 && t < e.end;
    case "orbit":
      return !booster && !f.deployed && t >= e.split;
    default:
      return false;
  }
}

export function flight16Camera(mode, f) {
  if (!f || !mode) return "";
  if (mode === "staging") {
    if (f.t >= f.e.split - 4 && f.t < f.e.split + 9) return flight16Available(f, "ring") ? "ring" : "skirt";
    mode = "auto";
  }
  // Illustrative close-ups around the selected satellite's exit. Keep
  // the exterior feed for the release itself and for Follow Ship.
  if (mode === "auto" && !f.ship) {
    if (f.age >= -4 && f.age < 0) return "bay";
    if (f.deployed && f.age >= 1.6 && f.age < 20) return "sat";
  }
  const id = mode === "auto" ? directedCamera(f.t) : mode;
  return flight16Available(f, id) ? id : "";
}

// Anchor links to the active stage, including during the shift of focus
// at hot staging. An onboard camera shows bearings from its own lens.
export function rocketAnchor(f, orientation) {
  if (["aft", "port", "deck", "ring", "skirt", "fin", "bay", "flap"].includes(f.cameraId)) return null;
  const pose = starshipPose(f);
  const body = f.booster ? pose.heavy : pose.ship;
  const anchor = new Vector3(0, f.booster ? 52 : 26, 0);
  if (f.cameraId === "slot") anchor.set(0, 36.5, 4.5);
  if (f.cameraId === "sat") anchor.set(0, 36.5 - 10 * smoothstep(f.age, 3, 22), 4.5);
  return anchor.applyEuler(body.rotation).add(body.position).add(pose.offset).applyQuaternion(orientation);
}

// Pad-frame metres, +Y up. The same pose drives geometry and camera
// mounts so the lens stays attached across staging, roll and scrubbing.
export function starshipFrame(id, f, aspect, point, orientation) {
  const { t, booster, altitude } = f;
  const { ship, heavy, pad, offset } = starshipPose(f);
  const position = new Vector3(),
    target = new Vector3(),
    up = new Vector3(0, 1, 0);
  let span,
    fov,
    onboard = false,
    ground = false;
  function fixed(x, y, z, height) {
    position.set(x, y, z).add(pad);
    span = height;
    ground = true;
  }
  function aboard(body, lens, aim, vertical, degrees) {
    position
      .set(...lens)
      .applyEuler(body.rotation)
      .add(body.position)
      .add(offset);
    target
      .set(...aim)
      .applyEuler(body.rotation)
      .add(body.position)
      .add(offset);
    up.set(...vertical).applyEuler(body.rotation);
    onboard = true;
    fov = degrees;
  }
  // Roll the lens about its optical axis, using the visible vehicle
  // axis as the reference even when the camera points almost straight up.
  function roll(body, angle) {
    const back = position.clone().sub(target).normalize();
    up.set(0, 1, 0).applyEuler(body.rotation).projectOnPlane(back);
    if (up.lengthSq() < 1e-8) up.set(0, 0, 1).projectOnPlane(back);
    up.normalize().applyAxisAngle(back, -degToRad(angle));
  }
  switch (id) {
    case "coast":
      fixed(545, 333, 328, 535);
      target.set(-58, 101, -25).add(pad);
      break;
    case "aerial":
      fixed(195, 153, -205, 250);
      target.x = -14;
      break;
    case "tower":
      fixed(49, 3, 48, 100);
      target.set(-9, 96, 0).add(pad);
      break;
    case "pad":
      fixed(257, 6.2, -92, 198 + 54 * smoothstep(t, 0, 6));
      target.y = -6;
      break;
    case "flyby":
      fixed(32, 190, -36, 41);
      target.set(0, 136, 0).add(pad);
      break;
    case "chase":
      fixed(215, 650, -355, 224 - 48 * smoothstep(t, 9, 16));
      target.y = 2;
      ground = false;
      break;
    case "track": {
      if (t < 30) {
        // The fast zoom-out at T+20 reveals a long, foreshortened plume.
        const pull = smoothstep(t, 17, 24);
        fixed(-26, 12, -480, 185 + 86 * pull);
        target.y = -18 - 81 * pull;
        roll(ship, 2 + 11 * pull);
      } else if (t < f.e.split) {
        fixed(800, 8, -3500, 347);
        target.y = -25;
        roll(ship, 117 + 27 * smoothstep(t, 53, 75));
      } else if (booster) {
        fixed(-1200, 9, 4300, 620 - 330 * smoothstep(t, 209, 265));
      } else if (f.returning) {
        fixed(1420, 10, -5450, t < 81010 ? 115 : 67 - 31 * smoothstep(t, 81012, 81038));
        roll(ship, 18 - 107 * smoothstep(t, 81021, 81042));
      } else {
        fixed(-1200, 9, 4300, 115);
      }
      break;
    }
    case "engines": {
      const pass = smoothstep(t, 361, 372);
      fixed(75, 8, -445, 65 - 25 * smoothstep(t, 352, 366));
      target.copy(heavy.position).add(new Vector3(0, -12 * pass, 0).applyEuler(heavy.rotation));
      roll(heavy, -65 + 166 * pass);
      break;
    }
    case "approach":
      if (booster) fixed(210, 25, -268, 155 + 215 * smoothstep(altitude, 0.05, 0.54));
      else fixed(31, 32, -690, 286 + 789 * smoothstep(altitude, 0.42, 1.9));
      break;
    case "padCatch":
      fixed(77, 8, -171, 213);
      target.set(-8, 101, 0).add(pad);
      break;
    case "crown":
      fixed(24, 129, -17, 19);
      target.set(0, 100, 0).add(pad);
      break;
    case "catch":
      fixed(193, 137, -181, 219);
      target.set(-9, 87, 0).add(pad);
      break;
    case "deck":
      aboard(ship, [-3.57, 1.12, -2.06], [0, -0.52, 0], [0, 1, 0], 92);
      break;
    case "port":
      aboard(ship, [6.65, 42, -1.6], [3.8, 4, -1.8], [0, 0, -1], 72);
      break;
    case "aft":
      // The later aft feed puts the limb below the ship.
      if (t < 76) aboard(ship, [-6.65, 42, -1.6], [-3.8, 4, -1.8], [0.22, 0, 1], 72);
      else aboard(ship, [-1.6, 42, -6.65], [-1.8, 4, -3.8], [-1, 0, 0.25], 72);
      break;
    case "fin":
      aboard(heavy, [5.62, 59, 1.75], [10, 10, -4], [0.05, 0, -1], 79);
      break;
    case "flap":
      aboard(ship, [-6.8, 43, -1.1], [-10, 12, -5.5], t < 80300 ? [0.6, 0, 0.8] : [1, 0, 0.12], 83);
      break;
    case "ring": {
      aboard(heavy, [0, 69.55, 4.02], [0, 71.6, 0], [0, 1, 0], 94);
      target.lerp(ship.position, smoothstep(t, f.e.split, f.e.split + 1.8));
      break;
    }
    case "skirt":
      aboard(ship, [-3.65, 0.02, 1.81], [0, -3, 0], [-1, 0, 0], 88);
      target
        .set(0, 68 - 26 * smoothstep(t, f.e.split + 3, f.e.split + 9), 0)
        .applyEuler(heavy.rotation)
        .add(heavy.position);
      fov -= 47 * smoothstep(t, f.e.split + 2, f.e.split + 10);
      break;
    case "bay":
      aboard(ship, [0.85, 36.18, -3.92], [0, 36.3, 3.5], [0, 1, 0], 66);
      break;
    case "sat":
      onboard = true;
      // A short inspection boom rides the rigid bus as the arrays turn.
      position
        .set(1.9, 4.35, 2.05)
        .applyAxisAngle(up, v3Rotation(f.age))
        .add(dispenserOffset(f.age))
        .add(offset);
      target
        .set(0, 36.5 - 10 * smoothstep(f.age, 3, 22), 4.5)
        .applyEuler(ship.rotation)
        .add(ship.position)
        .add(offset);
      fov = 79 - 38 * smoothstep(f.age, 5, 56);
      break;
    case "slot":
      aboard(ship, [-9, 42, 12], [0, 36, 6 + (f.deployed ? f.age * 0.45 : 0)], [0, 1, 0], 67);
      break;
    case "orbit":
      position.set(28, 49, 65);
      span = 74;
      break;
  }
  for (const v of [position, target, up]) v.applyQuaternion(orientation);
  const range = position.distanceTo(target);
  const tangent = (fov ? Math.tan(degToRad(fov / 2)) : span / (2 * range)) / Math.min(1, aspect / 1.1);
  return {
    position,
    target,
    up,
    range,
    tangent,
    ground,
    onboard,
    eye: point.clone().addScaledVector(position, 0.001),
  };
}
