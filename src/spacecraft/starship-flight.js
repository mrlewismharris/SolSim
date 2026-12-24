import { Euler, MathUtils, Matrix4, Quaternion, Vector3 } from "three";
import { gstime } from "satellite.js";
import { group313 } from "./starlink.js";

// Flight 16, B23/S43. SpaceX's published relative timeline is approximate.
// https://www.spacex.com/launches/starship-flight-16/
// The manifest identifies spacecraft, not dispenser order or individual times.
export const starlink313 = {
  id: "starlink313",
  title: "Starlink Group 31-3",
  name: "Flight 16 · Booster 23 / Ship 43",
  vehicle: "Starship V3",
  site: "Starbase, Texas · Pad 2",
  motion: "Reconstructed",
  start: Date.parse("2026-12-21T21:13:57Z"),
  lat: 25.996167,
  lon: -97.154444,
  count: group313.length,
  payloads: group313,
  events: [
    ["pad", -600, "Starbase · Pad 2"],
    ["countdown", -5, "Countdown"],
    ["ignite", -2, "Raptor startup"],
    ["lift", 0, "Liftoff"],
    ["maxq", 58, "Max Q"],
    ["meco", 139, "Most engines off"],
    ["split", 142, "Hot staging"],
    ["boostback", 148, "Boostback burn"],
    ["boostEnd", 184, "Boostback cutoff"],
    ["landing", 366, "Booster landing burn"],
    ["touch", 390, "Booster 23 catch"],
    ["seco", 486, "Ship engine cutoff"],
    ["restart", 1540, "Orbital insertion"],
    ["cutoff", 1558, "Insertion cutoff"],
    ["deploy", 2087, "First V3 release"],
    ["arrays", 2117, "First arrays open · est."],
    ["lastDeploy", 4510, "Last V3 release"],
    ["end", 4600, "24 satellites deployed"],
    ["train", 6310, "Train · 30 min later"],
    ["raising", 26110, "Orbit raising · 6 h"],
    ["deorbit", 77691, "Ship 43 deorbit burn"],
    ["entry", 79475, "Atmospheric entry"],
    ["heating", 80220, "Heat shield · est."],
    ["transonic", 80935, "Transonic descent"],
    ["flip", 81065, "Landing flip"],
    ["shipCatch", 81082, "Ship 43 catch"],
    ["catalogue", 90910, "Catalogue orbits · 24 h"],
  ],
  notes: {
    countdown:
      "At Starbase, 33 Raptor engines lift Booster 23 and Ship 43 from Pad 2. The stack carries 24 Starlink V3 satellites.",
    split:
      "Five booster engines stay lit as Ship 43 starts its six engines. The open ring above the booster lets the exhaust escape.",
    boostback:
      "Super Heavy turns around and briefly relights all 33 engines. It steps down to 13 and then three. The ship continues east towards orbit.",
    landing:
      "The webcast shows 12 engines lighting for the landing burn, then five and finally two as Booster 23 settles into the tower.",
    touch:
      "The tower arms close under the booster's catch pins. The same tower will receive the ship the next day.",
    seco: "Ship 43 coasts above Earth with the satellites stowed inside its payload bay.",
    restart: "One sea-level Raptor fires for about 20 seconds to complete orbital insertion.",
    deploy:
      "The dispenser pushes one folded spacecraft through a slot in the hull. Individual release times and order are illustrative.",
    arrays:
      "The two banks of solar blankets extend after the satellite clears the ship. The extension timing is estimated.",
    lastDeploy: "The last of 24 spacecraft leaves the bay. The deployment window spans roughly 40 minutes.",
    train:
      "Choose any of the 24 payloads to follow its individual path. Gold markers show the rest of the group.",
    deorbit: "One engine slows Ship 43. The lower part of its orbit now intersects the atmosphere.",
    entry:
      "The tiled side faces into the airflow. The flaps control the ship's attitude as it sheds orbital speed.",
    heating:
      "The bow shock heats the air in front of the vehicle. The glow illustrates the hot gas around the tiled surface.",
    flip: "The landing engines swing the ship upright for the final approach to the tower.",
    shipCatch:
      "The arms catch Ship 43 at Pad 2. Both stages are back at Starbase while the satellites remain in orbit.",
    catalogue:
      "Each satellite now follows its own catalogue elements. Early paths are estimates blended into the propagated orbits.",
  },
};
const m = starlink313;
const e = Object.fromEntries(m.events.map(([id, time]) => [id, time]));
export const release313 = (index) =>
  e.deploy + Math.round((index * (e.lastDeploy - e.deploy)) / (m.count - 1));
const { smoothstep, degToRad, lerp } = MathUtils;
const z = new Vector3(0, 0, 1);
const R = 6371,
  h = 270,
  n = Math.sqrt(398600.44 / (R + h) ** 3);
const sidereal = (t) => gstime(new Date(m.start + t * 1000));
function basis(up, along) {
  const forward = new Vector3().copy(along).projectOnPlane(up).normalize();
  return new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(up, forward, up.clone().cross(forward)),
  );
}
function padFrame(t, descending) {
  const lat = degToRad(m.lat),
    lon = degToRad(m.lon) + sidereal(t);
  const up = new Vector3(Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat));
  const east = new Vector3(-Math.sin(lon), Math.cos(lon), 0);
  const tilt = Math.acos(Math.cos(degToRad(30.5)) / Math.cos(lat));
  return basis(up, east.applyAxisAngle(up, descending ? -tilt : tilt));
}
const departure = padFrame(0, true),
  arrival = padFrame(e.shipCatch, false);
const rotate = (q, angle) => q.clone().multiply(new Quaternion().setFromAxisAngle(z, angle));
// Interpolation keys in seconds, km above site, downrange km and pitch from
// vertical. Altitudes and final approach times approximate the in-picture
// clock and readouts in the two Flight 16 replays. The course is illustrative.
const ascent = [
  [-600, 0, 0, 0],
  [0, 0, 0, 0],
  [10, 0.19, 0.002, 1],
  [30, 1.7, 0.1, 7],
  [58, 7.8, 2, 21],
  [100, 26.7, 22, 45],
  [e.split, 53.5, 81, 64],
  [e.boostEnd, 80, 164, 69],
  [280, 139, 431, 78],
  [390, 192, 900, 84],
  [e.seco, 231, 1510, 89],
  [e.restart, 269, 9260, 90],
  [e.cutoff, h, 9406, 90],
];
const recovery = [
  [e.split, 53.5, 81, 64],
  [e.boostback, 56.2, 90, -55],
  [164, 67.5, 107, -110],
  [e.boostEnd, 79, 102, -91],
  [210, 89.4, 84, -37],
  [265, 78, 49, -12],
  [330, 32, 11, -8],
  [e.landing, 3.6, 1, -6],
  [379, 0.52, 0.056, -2],
  [386, 0.045, 0.006, 0],
  [e.touch, 0, 0, 0],
  [e.seco, 0, 0, 0],
];
const descent = [
  [e.deorbit, h, -22100, -90],
  [77800, 269, -21570, -90],
  [e.entry, 100, -9120, 60],
  [79775, 83.9, -6890, 55],
  [80400, 65, -2410, 51],
  [80585, 53.9, -1340, 54],
  [80855, 33.2, -112, 58],
  [e.transonic, 20.6, -24, 75],
  [80987, 10, -12, 82],
  [81035, 4.1, -2.1, 85],
  [e.flip, 1, -0.24, 85],
  [e.flip + 5, 0.46, -0.065, 12],
  [e.flip + 9, 0.104, -0.012, 3],
  [e.flip + 11, 0.051, -0.004, 1],
  [e.shipCatch - 2, 0.008, 0, 0],
  [e.shipCatch, 0, 0, 0],
  [81160, 0, 0, 0],
];
const earthRate = (2 * Math.PI) / 86164;
const injection = rotate(departure, 9406 / 6550 + e.cutoff * earthRate);
const coast = (t) => rotate(injection, n * (t - e.cutoff));
const returnCorrection = rotate(
  arrival,
  descent[0][2] / 6550 + (e.deorbit - e.shipCatch) * earthRate,
).multiply(coast(e.deorbit).invert());

function stateAt(q, theta, height, speed, offset) {
  const p = new Vector3(R + height, 0, 0);
  if (offset) p.add(new Vector3(offset.y, offset.x, -offset.z).multiplyScalar(0.001));
  p.applyQuaternion(q);
  const lon = Math.atan2(p.y, p.x) - theta;
  const geo = {
    latitude: Math.asin(p.z / p.length()),
    longitude: Math.atan2(Math.sin(lon), Math.cos(lon)),
    height: p.length() - R,
  };
  // Keep a tangent for the orbit camera even when stopped on the tower.
  return { geo, pos: { velocity: new Vector3(0, speed || 1e-8, 0).applyQuaternion(q) } };
}

// In the ship frame +X is along track and +Z points out of the dispenser.
// Limit cross-track drift to an orbital oscillation as the train spreads.
export function dispenserOffset(age) {
  // Accelerate off the carriage from rest. Match the velocity at the lip.
  if (age < 0) {
    const u = Math.max(0, 1 + age / 4);
    return new Vector3(10, 0, 0.6 + u * u * (5.1 - 1.2 * u));
  }
  return new Vector3(10 - 0.48 * age * smoothstep(age, 0, 30), 0, 4.5 + (1.65 * Math.sin(age * n)) / n);
}

export function v3Rotation(age) {
  return (-Math.PI / 2) * (1 - smoothstep(age, 4, 26));
}

// Body origins are the nozzle planes, in metres relative to the focus.
// At hot staging keep the joint fixed while the focus moves to one stage.
export function starshipPose({ t, e, booster, returning, altitude, km, pitch, age, deployed }) {
  const dt = Math.max(0, t - e.split);
  const separation = Math.min(500, dt * (1.6 + dt * 1.25));
  const joint = 9 + (booster ? 26.5 : -35.5) * smoothstep(dt, 0, 9);
  const entry = returning
    ? smoothstep(t, e.entry - 180, e.entry) * (1 - smoothstep(t, e.flip - 20, e.flip + 3))
    : 0;
  const angle = -degToRad(pitch);
  const axis = (a, length) => new Vector3(-Math.sin(a), Math.cos(a), 0).multiplyScalar(length);
  const shipAngle = booster ? -degToRad(64) : angle;
  const base = booster ? 65 : returning ? 76 : 82;
  return {
    heavy: {
      position: axis(angle, joint - 71 - (booster ? 0 : separation)),
      rotation: new Euler(0, 0, angle + (booster ? 0 : smoothstep(dt, 0, 14) * 2.65)),
    },
    ship: {
      position: axis(shipAngle, joint + (booster ? separation : 0)),
      rotation: new Euler(0, (-Math.PI / 2) * entry, shipAngle, "ZYX"),
    },
    entry,
    base,
    pad: new Vector3(-1000 * km, -base - altitude * 1000, 0),
    offset: deployed ? dispenserOffset(age).multiplyScalar(-smoothstep(age, 0, 16)) : new Vector3(),
  };
}

export function flight16Orbit(payload, date, elements, propagate, followBooster, followShip, sample) {
  const t = (+date - m.start) / 1000;
  if (t >= e.catalogue) return propagate(date, elements);
  const theta = gstime(date);
  const booster = followBooster && t >= e.split && t < e.seco;
  const ship = followShip && t >= e.deploy && t < e.shipCatch + 20;
  const age = t - release313(payload.index);
  const deployed = !ship && age >= 0;
  const returning = ship && t >= e.deorbit;
  let q,
    altitude,
    km = 0,
    pitch = 90,
    speed = n * (R + h),
    offset;
  if (t < e.cutoff || returning) {
    const keys = booster ? recovery : returning ? descent : ascent;
    altitude = sample(keys, t, 1);
    km = sample(keys, t, 2);
    pitch = sample(keys, t, 3);
    const rate = (k) => (sample(keys, t + 0.05, k) - sample(keys, t - 0.05, k)) * 10;
    speed = Math.hypot(rate(1), rate(2));
    const dt = returning ? t - e.shipCatch : t;
    q = rotate(returning ? arrival : departure, km / 6550 + dt * earthRate);
    if (t <= 0 || (booster && t >= e.touch) || (returning && t >= e.shipCatch)) {
      q = padFrame(t, !returning);
      speed = 0;
    }
    if (!booster && !returning) speed = lerp(speed, n * (R + h), smoothstep(t, e.restart, e.cutoff));
    if (returning) speed = lerp(n * (R + h), speed, smoothstep(t, e.deorbit, e.deorbit + 35));
  } else {
    q = coast(t);
    if (ship) pitch -= 180 * smoothstep(t, e.deorbit - 45, e.deorbit);
    altitude = h;
    if (ship) q.premultiply(new Quaternion().slerp(returnCorrection, smoothstep(t, e.lastDeploy, e.deorbit)));
    // Move to the dispenser over the last few seconds before release so
    // sampling across the release instant cannot teleport a ground track.
    if (!ship && age < 0 && age > -4) offset = dispenserOffset(age).multiplyScalar(smoothstep(age, -4, 0));
    if (deployed) {
      const blend = smoothstep(t, e.lastDeploy + 90, e.catalogue);
      offset = dispenserOffset(age).multiplyScalar(1 - blend);
      if (blend > 0) {
        // Rotate the orbital frame, never interpolate a chord through Earth.
        const target = propagate(date, elements);
        const targetFrame = ({ geo, pos }, angle) => {
          const a = geo.longitude + angle,
            c = Math.cos(geo.latitude);
          return basis(new Vector3(c * Math.cos(a), c * Math.sin(a), Math.sin(geo.latitude)), pos.velocity);
        };
        if (!elements.flight16Alignment) {
          const end = new Date(m.start + e.catalogue * 1000);
          elements.flight16Alignment = targetFrame(propagate(end, elements), gstime(end)).multiply(
            coast(e.catalogue).invert(),
          );
        }
        q.premultiply(new Quaternion().slerp(elements.flight16Alignment, blend));
        q.slerp(targetFrame(target, theta), smoothstep(t, e.catalogue - 600, e.catalogue));
        altitude = lerp(h, target.geo.height, blend);
      }
    }
  }
  const onPad = booster ? 0.065 : returning ? 0.076 : 0.082;
  const result = stateAt(q, theta, altitude + onPad * (1 - smoothstep(altitude, 0, 10)), speed, offset);
  if (!deployed || age <= 90) {
    const stage = booster ? "Booster 23" : t < e.split ? "Starship V3" : deployed ? payload.name : "Ship 43";
    Object.assign(result.pos, {
      mission: m,
      absent: t < e.pad,
      flight: {
        t,
        e,
        starship: true,
        booster,
        ship,
        returning,
        payload,
        age,
        deployed,
        altitude,
        km,
        pitch,
        speed,
        stage,
      },
    });
  }
  return result;
}
