import { MathUtils, Vector3 } from "three";
import { falconPose } from "../spacecraft/falcon-flight.js";

const { smoothstep, degToRad } = MathUtils;
const axis = new Vector3(0, 0, 1);
export const falconCameras = {
  pad: "SLC-40 · ground",
  tower: "SLC-40 · tower",
  wide: "Cape · wide",
  track: "Long lens",
  aft: "Stage 1 · looking aft",
  ring: "Interstage · inside",
  vacuum: "Merlin Vacuum",
  forward: "Stage 2 · payload",
  fins: "Booster · grid fins",
  deck: "Drone ship",
  orbit: "Orbital tracking",
};

// SpaceX Starlink Mission, 19 April 2023. The 18:55 recording ends
// after first-stage recovery and the initial upper-stage cutoff.
const liftoff = 541;
export const falconWebcastEnd = 1135 - liftoff;
export function falconVideo(t) {
  const seconds = t + liftoff;
  return {
    id: "kpoMcjTvylk",
    source: "SpaceX",
    title: "Starlink 6-2",
    seconds: Math.max(0, seconds),
    available: seconds >= 0 && t < falconWebcastEnd,
  };
}
export function nextFalconVideo(t) {
  if (t < -liftoff) return -liftoff;
}

// Alternate feeds during split screens. The late burn and release shots
// illustrate the mission timeline beyond launch and recovery coverage.
const cuts = [
  [-3600, "pad"],
  [-141, "tower"],
  [7, "pad"],
  [11, "wide"],
  [16, "track"],
  [118, "aft"],
  [137, "ring"],
  [152, "vacuum"],
  [165, "fins"],
  [181, "forward"],
  [197, "vacuum"],
  [211, "fins"],
  [245, "vacuum"],
  [272, "fins"],
  [298, "vacuum"],
  [333, "fins"],
  [394, "vacuum"],
  [428, "fins"],
  [470, "vacuum"],
  [483, "fins"],
  [503.5, "deck"],
  [526, "orbit"],
  [543, "deck"],
  [561, "orbit"],
  [3259, "vacuum"],
  [3271, "orbit"],
  [3907, "forward"],
  [3925, "orbit"],
];
function feed(t) {
  return cuts.findLast(([start]) => t >= start)?.[1];
}
export function falconRecovery(t) {
  const id = feed(t);
  return id === "fins" || id === "deck";
}
export function falconAvailable(f, id) {
  if (!f || f.t < f.e.pad || f.t > f.e.end) return false;
  const { t, e, booster } = f;
  switch (id) {
    case "tower":
      return t < 8;
    case "pad":
    case "wide":
      return t < 18;
    case "track":
      return t < e.split;
    case "aft":
      return t >= 0 && t < e.split;
    case "ring":
      return t < e.ses && !booster;
    case "vacuum":
      return t >= e.split + 2 && !booster;
    case "fins":
      return booster;
    case "deck":
      return booster && t >= e.touch - 8;
    case "forward":
      return !booster && t >= e.fairing - 5 && t < e.deploy + 20;
    case "orbit":
      return !booster && t >= e.split;
    default:
      return false;
  }
}
export function falconCamera(mode, f) {
  const id = mode === "auto" && f ? feed(f.t) : mode;
  // A guided landing jump selects the booster four seconds early,
  // while the scheduled split-screen panel still shows the upper stage.
  if (mode === "auto" && f?.booster && id === "vacuum") return "fins";
  return falconAvailable(f, id) ? id : "";
}

export function falconFrame(id, f, aspect, point, orientation, auto = false) {
  const { t, e, altitude } = f;
  const { focus, angle, core, tilt, pad } = falconPose(f);
  const position = new Vector3(),
    target = new Vector3(),
    up = new Vector3(0, 1, 0);
  let span,
    fov,
    onboard = false,
    ground = false;
  function fixed(x, y, z, height) {
    position.set(x, y, z).add(pad).sub(focus);
    span = height;
    ground = true;
  }
  function aboard(lens, aim, vertical, degrees, lower = false) {
    for (const [vector, coords] of [
      [position, lens],
      [target, aim],
      [up, vertical],
    ]) {
      vector.set(...coords);
      if (lower) {
        vector.applyAxisAngle(axis, tilt);
        if (vector !== up) vector.y += core;
      }
      vector.applyAxisAngle(axis, angle);
      if (vector !== up) vector.sub(focus);
    }
    onboard = true;
    fov = degrees;
  }
  switch (id) {
    case "tower": {
      // At 08:34 the tower feed briefly fills the frame with the
      // fairing. The same elevated view then holds through liftoff.
      const nose = auto && t >= -34 && t < -23;
      fixed(39, 75, 57, auto ? (nose ? 22 : 79) : 118);
      target.set(0, nose ? 70 : auto ? 45 : 49, 0).add(pad).sub(focus);
      break;
    }
    case "pad":
      // Keep the same range with a clear sight line past the hangar.
      if (auto && t >= 7) {
        fixed(116, 3, 70, 151);
        target.set(0, 64 + 55 * smoothstep(t, 8, 11), 0).add(pad).sub(focus);
      } else {
        fixed(116, 3, 70, 119 + 98 * smoothstep(t, 0, 10));
        target.y = -12 * smoothstep(t, 0, 8);
      }
      break;
    case "wide":
      // The launch webcast holds the shoreline and plume in place as
      // the vehicle climbs to the top of the frame. The manual lens tracks.
      fixed(-440, 10, 980, auto ? 650 : 490);
      if (auto) target.set(0, 141, 0).add(pad).sub(focus);
      else target.y = -120;
      break;
    case "track": {
      const pull = smoothstep(t, 37, 78);
      fixed(-650, 7, 23300, auto ? 132 + 94 * pull : 151 + 75 * pull);
      target.y = -8;
      const back = position.clone().sub(target).normalize();
      up.applyAxisAngle(axis, angle)
        .projectOnPlane(back)
        .normalize()
        .applyAxisAngle(back, degToRad(4 + (auto ? 137 : 113) * smoothstep(t, 23, 105)));
      break;
    }
    case "aft":
    case "fins":
      aboard([-2.48, -0.5, 0], [-3.3, -17, 0], [-1, 0, 0], 92, true);
      break;
    case "ring":
      aboard([1.51, -5.2, 0.15], [0, -1, 0], [1, 0, 0], 84, true);
      break;
    case "vacuum":
      aboard([2.64, -0.24, 0.38], [0, -2.85, 0], [0, 0, 1], 99);
      break;
    case "forward":
      // Stay inside the taper of the closed lining through fairing release.
      aboard([1.48, 14.78, 1.31], [0.9, 18.4 + Math.max(0, t - e.deploy) * 1.2, 0], [1, 0, 0], 86);
      break;
    case "deck": {
      onboard = true;
      const height = altitude * 1000;
      position.set(26 + Math.max(0, e.touch - t) ** 2 * 0.36, -42 - height, 5).sub(focus);
      // The deck feed looks just above the horizon. The booster drops
      // into this fixed view. Keep the manual view trained on the stage.
      if (auto) target.copy(position).add(new Vector3(-26, 7, -5));
      else target.y = -6;
      fov = auto ? 54 : 89;
      break;
    }
    case "orbit":
      position.set(19, 26, 45);
      span = 47 + 45 * smoothstep(t, e.deploy + 12, e.end);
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
