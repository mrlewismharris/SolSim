import { MathUtils } from "three";
import { apolloTransmission } from "../spacecraft/apollo-archive.mjs";
import { sites, tvPan } from "../spacecraft/apollo-eva.js";
import { events as e } from "../spacecraft/apollo-events.mjs";

const { degToRad, lerp, smoothstep } = MathUtils;
const fit = aspect => Math.min(1, aspect * .75);

function frame(f, position, target, up, tangent, ground = false) {
  return { position, target, up, tangent, ground,
    range: position.distanceTo(target),
    eye: f.point.clone().addScaledVector(position, .001) };
}

// A fixed, low sight line over the Pacific. Bring the virtual camera
// inside the local water mesh and keep sight of the main parachutes
// even when the real TV crew are searching the predawn sky.
export function recoveryTV(f, aspect, besideFilm) {
  const dt = f.t - e.splash;
  const position = f.forward.clone().multiplyScalar(-1360)
    .addScaledVector(f.right, 1020).addScaledVector(f.up, 29 - f.altitude * 1000);
  // The deck and spectators come into the wider shot between +331
  // and +333 on the CBS clock. Hold the sea horizon below centre.
  const deck = dt >= 1;
  const target = f.up.clone().multiplyScalar(deck ? 39 : 23);
  const field = deck ? 175 : lerp(190, 126, smoothstep(dt, -155, -35));
  const span = field * (besideFilm ? 1.14 : 1);
  const tangent = span / (2 * position.distanceTo(target) * fit(aspect));
  const shot = frame(f, position, target, f.up, tangent, true);
  shot.nearLimit = 120;
  return shot;
}

// A clear sight line just outside the hull takes the place of Columbia's
// windows. The Moon and Earth are rendered by the sky pass. Aim along the
// sight line in the local metre frame rather than at a distant point in km.
function windowView(f, axis, up, tangent, roll = 0) {
  const position = axis.clone().multiplyScalar(14);
  const target = position.clone().addScaledVector(axis, 10);
  return frame(f, position, target, up.clone().applyAxisAngle(axis, degToRad(roll)), tangent);
}

// Source seconds and apparent diameter as a fraction of the 4:3 picture
// height, measured from the Flight Journal reels. Hold between zooms.
// The return transmission opens on the Moon and ends on Earth.
const discs = {
  "0103236": [[2,.17], [22,.24], [35,.4], [55,.86], [170,.87], [230,.66],
    [320,.66], [360,.34], [510,.41], [565,.64], [846,.64], [881,.42], [905,.16]],
  "0305800": [[0,.5]],
  "0311030": [[0,.56], [75,.5], [98,.47], [154,.12], [165,.39], [178,.4]],
  "0335945": [[0,.08], [45,.08], [60,.15], [75,.23], [100,.44], [665,.45], [701,.08],
    [2074,.08], [2094,.37], [2110,.15], [2118,.08]],
  "0550900": [[5080,.22], [5180,.31]],
  "1553616": [[0,.24], [80,.18], [116,.04], [860,.06], [901,.28], [925,.36]],
  "1773224": [[535,.06], [560,.34], [588,.55]],
};

function bodyView(f, aspect, id, s, besideFilm) {
  const moon = id === "1553616" && s < 120;
  const axis = moon ? f.moon.clone().sub(f.point) : f.point.clone().negate();
  const radius = Math.asin((moon ? 1737.4 : 6371) / axis.length());
  const keys = discs[id];
  const i = keys.findLastIndex(([at]) => at <= s);
  const [start, size] = keys[Math.max(0, i)];
  const [stop, next] = keys[i + 1] ?? [start + 1, size];
  const diameter = i < 0 ? size : lerp(size, next, smoothstep(s, start, stop));
  // Ease out the closest zoom beside a separate guide. Keep the source
  // scale when the guide is closed and in unadorned cinematic shots.
  const scale = besideFilm ? diameter / (1 + .85 * diameter) : diameter;
  const tangent = Math.tan(radius) / (scale * Math.min(1, aspect));
  return windowView(f, axis.normalize(), f.right, tangent);
}

// The first orbital pass starts nearly level with the lunar limb. As the
// crew look down, craters fill the screen. Pick up the limb again towards
// the terminator. These are estimated looks, not surveyed crater fixes.
function orbitView(f, aspect, id, s) {
  const limb = Math.asin(1737.4 / f.point.distanceTo(f.moon));
  let level = 0, roll = 0;
  if (id === "0782355") {
    level = 1 - smoothstep(s, 402, 421) + smoothstep(s, 455, 475) - smoothstep(s, 485, 503);
    roll = -13 + 13 * smoothstep(s, 0, 80) - 12 * smoothstep(s, 97, 217);
  } else if (id === "0784932") level = smoothstep(s, 406, 445);
  const angle = lerp(degToRad(34), limb - degToRad(3), level);
  const axis = f.forward.clone().multiplyScalar(Math.sin(angle)).addScaledVector(f.up, -Math.cos(angle));
  const fov = lerp(id === "0784932" ? 12 : 20, 39, level);
  return windowView(f, axis, f.up, Math.tan(degToRad(fov / 2)) / fit(aspect), roll);
}

export function columbiaTV(f, aspect, besideFilm) {
  const reel = apolloTransmission(f.t);
  if (!reel) return null;
  const { id, epoch } = reel, s = f.t - epoch;
  if (id === "0103236" || (id === "0305800" && s < 36) ||
      (id === "0311030" && (s < 105 || s >= 151 && s < 186)) ||
      (id === "0335945" && (s < 779 || s >= 2072)) ||
      (id === "0550900" && s >= 5080 && s < 5386) ||
      (id === "1553616" && (s < 120 || s >= 860)) ||
      (id === "1773224" && s >= 535))
    return bodyView(f, aspect, id, s, besideFilm);
  if (id.startsWith("078") && !(id === "0783320" && s >= 711 && s < 790))
    return orbitView(f, aspect, id, s);

  // No cabin interior in the flight model. Keep the docked pair visible
  // for the inspection and frame Columbia alone after lunar departure.
  const docked = f.t < e.jettison;
  const target = f.forward.clone().multiplyScalar(docked ? -3 : -2);
  const position = f.right.clone().multiplyScalar(docked ? 25 : 15)
    .addScaledVector(f.up, 5).addScaledVector(f.forward, 4);
  return frame(f, position, target, f.up, (besideFilm ? .6 : .42) / fit(aspect));
}

// Local landing frame in metres west, up and north. The MESA image has
// a clockwise roll. The 35° lunar-day lens replaces the wide lens just
// before the plaque reading. No change of lens at the ground relay cuts.
export function lunarTV(f, aspect, besideFilm) {
  const { t, landingSite, up, forward, right } = f;
  if (t < e.tvMoon || t >= e.read + 132 && t < e.pan ||
      t >= e.littleWest && t < e.littleWest + 192) return null;
  const base = landingSite.offset.y;
  const local = (x, height, z) => forward.clone().multiplyScalar(x)
    .addScaledVector(up, base + height).addScaledVector(right, z);
  const longLens = Math.tan(degToRad(17.5)) * .75;
  if (t < e.pan) {
    const position = local(2.92, 1.18, 1.99);
    const target = local(4.05, 1.33, -.93);
    const vertical = up.clone().applyAxisAngle(target.clone().sub(position).normalize(), degToRad(-11));
    // Keep the footpad above the playback controls, even at full stride.
    const tangent = t < e.plaque - 49 ? Math.tan(degToRad(40)) * .83
      : longLens * (besideFilm ? 1.4 : 1);
    return frame(f, position, target, vertical, tangent / fit(aspect), true);
  }
  const yaw = tvPan(t);
  const facing = forward.clone().multiplyScalar(Math.sin(yaw)).addScaledVector(right, Math.cos(yaw));
  // The mesh sits 65 mm above the landing datum at this surveyed site.
  // Move the lens just beyond the front glass of the rotating TV head.
  const position = local(sites.tv.x, 1.315, sites.tv.z).addScaledVector(facing, .19);
  const settled = smoothstep(t - e.pan, 153, 170);
  const target = position.clone().addScaledVector(facing, 24.6)
    .addScaledVector(up, .94 * settled);
  // Keep both astronauts clear of the inset and the antenna below the clock.
  const room = besideFilm ? .23 : .14;
  const shot = frame(f, position, target, up, longLens * (1 + room * settled) / fit(aspect), true);
  // The operator walks away from the lens after Houston clears the aim.
  shot.nearLimit = t < e.tripod + 12 ? .16 : 1;
  return shot;
}
