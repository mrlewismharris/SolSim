import { MathUtils, Vector3 } from "three";
import { events } from "../spacecraft/apollo-events.mjs";
import { bells, pad39A, trenchDepth } from "../spacecraft/apollo-launch.mjs";

const { smoothstep, lerp, degToRad } = MathUtils;
const [lat, lon] = pad39A;
const vertical = new Vector3().setFromSphericalCoords(
  1,
  degToRad(90 - lat),
  degToRad(90 + lon),
);
const east = new Vector3(0, 1, 0).cross(vertical).normalize();
const south = east.clone().cross(vertical);
const deck = vertical.clone().multiplyScalar(6371 + trenchDepth / 1000);

// Approximate station offsets in metres east and south of LC-39A, then
// height above grade. Project onto the globe, even for the distant tracker.
export function station(label, x, z, height) {
  const up = vertical
    .clone()
    .multiplyScalar(6371000)
    .addScaledVector(east, x)
    .addScaledVector(south, z)
    .normalize();
  return { label, up, eye: up.clone().multiplyScalar(6371 + height / 1000) };
}

export const broadcastStations = {
  press: station("Press site", -3350, 3450, 12),
  overhead: station("Tower overhead", -9, 7, trenchDepth + 47),
  deck: station("Engine deck", 18, 6.35, trenchDepth + 1.8),
  pad: station("Pad perimeter", -465, -580, 9),
  tower: station("Tower 027", -9, 6, trenchDepth + 56),
  cape: station("Cape tracker", 1800, 6200, 12),
  patrick: station("Patrick AFB", 1300, 45000, 14),
};
// Keep the basin anchored to the press site as the camera follows the stack.
export const pressRight = deck.clone().cross(broadcastStations.press.up).normalize();

// Cuts measured against range zero in KSC film B-1372. Sample the clock
// directly so a seek or a change in replay speed needs no transition state.
const cuts = [
  [events.arrive, "press"],
  [-11.8, "overhead"],
  [-7.7, "deck"],
  [-1.7, "pad"],
  [5.5, "tower"],
  [10, "cape"],
  [63, "patrick"],
];
export const broadcastAvailable = (t) =>
  t >= events.arrive && t < events.split + 5;
export function broadcastCamera(mode, t) {
  if (!mode || !broadcastAvailable(t)) return "";
  return mode === "auto" ? cuts.findLast(([start]) => t >= start)[1] : mode;
}

export function broadcastFrame(id, { t, point, up }, aspect) {
  const station = broadcastStations[id];
  // Earth and sky use geocentric km. Launch hardware uses metres with
  // the origin moving with the rocket. Subtract before going to the GPU.
  const position = station.eye.clone().sub(point).multiplyScalar(1000);
  const target = up.clone().multiplyScalar(-18 * smoothstep(t, 0, 18));
  let span; // vertical field of view at the focal plane in metres
  if (id === "press") {
    target.addScaledVector(up, -20 * (1 - smoothstep(t, 0, 8)));
    span = lerp(550, 300, smoothstep(t, -21, -12));
  } else if (id === "pad") {
    target.addScaledVector(up, -26 * (1 - smoothstep(t, 0, 7)));
    span = lerp(152, 260, smoothstep(t, -1, 7));
  } else if (id === "cape") {
    // Pick up the stack above the smoke, then widen for the growing plume.
    const pickup = smoothstep(t, 5, 10) * (1 - smoothstep(t, 17, 24));
    target.addScaledVector(up, lerp(-23, 15, smoothstep(t, 11, 17)) * pickup);
    span = lerp(265, 345, smoothstep(t, 20, 60)) + 98 * pickup;
  } else if (id === "patrick") {
    span = 249 + 65 * smoothstep(t, 104, 145);
  } else {
    // The two tower shots and the deck shot have fixed sight lines.
    // When held manually, pan up after the flyby to keep the stack in view.
    const flyby = id === "tower";
    const follow = flyby ? smoothstep(t, 10, 15) : smoothstep(t, 0, 6);
    const aim = deck.clone().sub(point).multiplyScalar(1000);
    if (id === "overhead") {
      aim
        .addScaledVector(east, -2.4)
        .addScaledVector(south, 2.2)
        .addScaledVector(vertical, 4);
      span = 39;
    } else if (id === "deck") {
      // Look past the near fin to the service mast and outboard F-1 in camera 005.
      const [x, z] = bells[2];
      aim
        .addScaledVector(east, x)
        .addScaledVector(south, z + 1.9)
        .addScaledVector(vertical, 5.72);
      span = 9.55;
    } else {
      aim.addScaledVector(vertical, 52);
      span = 19;
    }
    target.lerp(aim, 1 - follow);
    span = lerp(span, 235, follow);
  }
  const range = position.distanceTo(target);
  // Limit wide-angle distortion when the stack passes directly overhead.
  const tangent = Math.min(1.1, span / (2 * range * Math.min(1, aspect / 0.8)));
  return { position, target, range, tangent, eye: station.eye, up: station.up, ground: true };
}
