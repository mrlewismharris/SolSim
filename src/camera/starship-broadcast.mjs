import { MathUtils, Vector3 } from "three";
import { dispenserOffset, starshipPose, v3Rotation } from "../spacecraft/starship-flight.js";

const { smoothstep, degToRad } = MathUtils;
// Space Affairs' Flight 16 replays. Read the in-picture flight clock at
// 00:51:50 in part one and 11:24:00 (T+22:30:35) in part two.
// The countdown holds at T-1:00. Skip the hold when entering that minute.
export function flight16Video(t) {
  const arrival = t >= 39995;
  return {
    id: arrival ? "gF_CCoCEYy8" : "sZ1Q-9AcoAs",
    seconds: Math.max(0, Math.floor(arrival ? t - 39995 : t + (t < -60 ? 3030 : 3110))),
    available: t >= -600 && (t < 39688 || (arrival && t < 81800)),
  };
}

// Approximate cuts between 10-second storyboard samples. Follow one feed
// in split-screen sequences. The dispenser view illustrates dark releases.
const boosterFeed = 166;
const resumeShip = 397;
const cuts = [
  [-600, "aerial"],
  [-128, "tower"],
  [-110, "aerial"],
  [-90, "coast"],
  [-44, "pad"],
  [5, "chase"],
  [17, "track"],
  [27, "aft"],
  [46, "track"],
  [76, "aft"],
  [boosterFeed, "track"],
  [206, "fin"],
  [236, "track"],
  [296, "fin"],
  [356, "engines"],
  [376, "approach"],
  [385, "catch"],
  [resumeShip, "aft"],
  [488, "orbit"],
  [1552, "aft"],
  [1578, "orbit"],
  [2080, "slot"],
  [4600, "orbit"],
  [77720, "aft"],
  [79410, "flap"],
  [80900, "track"],
  [80954, "flap"],
  [81010, "track"],
  [81067, "approach"],
  [81079, "catch"],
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
  chase: "Aerial tracking",
  track: "Long lens",
  engines: "Raptor close-up",
  approach: "Tower approach",
  catch: "Catch aerial",
  aft: "Ship · looking aft",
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
    case "chase":
      return t >= 0 && t < 27;
    case "track":
      return t < e.seco || (returning && t >= e.transonic - 60);
    case "engines":
      return booster && t >= e.landing - 15;
    case "approach":
    case "catch":
      return (booster && t >= e.landing) || (returning && t >= e.flip);
    case "aft":
      return !booster && !f.deployed && t < e.entry;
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
  if (["aft", "ring", "skirt", "fin", "bay", "flap"].includes(f.cameraId)) return null;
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
    fov = degrees;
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
    case "chase":
      fixed(230, 675, 320, 335 + 140 * smoothstep(t, 6, 16));
      target.y = -42;
      ground = false;
      break;
    case "track": {
      fixed(-1200, 9, 4300, 0);
      const axis = new Vector3(0, 1, 0).applyEuler((booster ? heavy : ship).rotation);
      const broadside = axis.cross(position.clone().normalize()).length();
      span = (t < 140 ? 224 : 125) * (0.42 + 0.86 * broadside);
      if (t < 27) target.y -= 36;
      break;
    }
    case "engines":
      fixed(1260, 7, -530, 52);
      target.copy(heavy.position);
      break;
    case "approach":
      fixed(198, 9, -295, 214 + 440 * smoothstep(altitude, 0.04, 1.3));
      target.lerp(pad.clone().add(new Vector3(-12, 95, 0)), 0.28);
      break;
    case "catch":
      fixed(193, 137, -181, 219);
      target.x = -9;
      target.y = 10;
      break;
    case "aft":
      aboard(ship, [-6.65, 42, -1.6], [-3.8, 4, -1.8], [0, 0, 1], 72);
      break;
    case "fin":
      aboard(heavy, [5.62, 59, 1.75], [8, 10, 8], [-0.56, 0, -0.84], 79);
      break;
    case "flap":
      aboard(ship, [-6.8, 43, -1.1], [-10, 12, -5.5], [1, 0, 0.12], 83);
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
    eye: point.clone().addScaledVector(position, 0.001),
  };
}
