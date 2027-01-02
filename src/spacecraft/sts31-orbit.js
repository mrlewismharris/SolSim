import { Vector3 as V, MathUtils as M } from "three";
import { eciToGeodetic, gstime, sgp4, twoline2satrec } from "satellite.js";
import { advance, bracket, chart, earthState, gravityJ2, heading, interpolate, row, spin } from "./earth-flight.js";
import { events as e, landingSite as site, sts31 } from "./sts31-events.mjs";

// Discovery only, NORAD 20579. Satellite List, NASA Prediction Bulletin
// and CelesTrak's Shuttle archive. See docs/sts31-flight.md. The epoch
// of 20580 is nearly identical to the second one but it is Hubble.
const elements = [
  ["1 20579U 90037A   90114.57620854  .00000000  00000-0  00000-0 0 00029",
   "2 20579 028.4676 230.5666 0021936 059.7727 300.5497 14.90549087    10"],
  ["1 20579U 90037 A  90115.92010824  .00000000  00000-0  00000-0 0  0018",
   "2 20579 028.4695 222.0079 0005057 294.6488 065.4027 14.83847627000216"],
  ["1 20579U 90 37  A 90117.10416666  .00002331  00000-0  25599-3 0   432",
   "2 20579  28.4724 214.4778 0006679 321.4080 256.4255 14.84204124   381"],
  ["1 20579U 90 37  A 90119.28139091 -.00012100  00000-0 -13967-2 0   518",
   "2 20579  28.4658 200.6184 0005824 352.6543   6.5074 14.85183898   711"],
].map(pair => twoline2satrec(...pair));

const epoch = (sts31.start - Date.UTC(1990, 0, 0)) / 86400000;
const initial = gstime(new Date(sts31.start));
const theta = t => initial + spin * t;
const { DEG2RAD: rad, smoothstep: smooth } = M;
const vector = ({ x, y, z }) => new V(x, y, z);
function predict(index, t) {
  const sat = elements[index];
  const state = sgp4(sat, (t - 86400 * (sat.epochdays - epoch)) / 60);
  return { t, p: vector(state.position), v: vector(state.velocity) };
}

// Integrate finite burns at the recorded impulse. For the deorbit burn
// choose the radial component that reaches 400,000 ft at recorded entry.
const deorbit = 26.84956 * rad;
function extend(rows, end, fps = 0, angle = 0) {
  let now = rows.at(-1);
  const a = fps * .0003048 / Math.abs(end - now.t);
  function acceleration(t, p, v) {
    const force = gravityJ2(p);
    if (!a) return force;
    const direction = v.clone().normalize();
    const normal = p.clone().projectOnPlane(direction).normalize();
    return force.addScaledVector(direction, a * Math.cos(angle))
      .addScaledVector(normal, a * Math.sin(angle));
  }
  while (now.t !== end) {
    const next = Math.abs(end - now.t) < 10 ? end : now.t + Math.sign(end - now.t) * 10;
    now = advance(now, next, acceleration);
    rows.push(now);
  }
}

function orbitPath() {
  const transfer = [predict(0, e.omsCut)];
  extend(transfer, e.oms, 496.7);
  extend(transfer, e.meco);
  transfer.reverse();

  const trim = [predict(0, e.trim)];
  extend(trim, e.trimCut, 33.5);
  extend(trim, 64000);
  const returnArc = [predict(3, e.retro)];
  extend(returnArc, e.retroCut, -571.2, -deorbit);
  extend(returnArc, e.entry);

  // Blend contemporaneous *positions* near the closest approaches of
  // successive element solutions, never angular elements across a wrap.
  function handover(t, start, end, from, to) {
    if (t <= start) return from();
    if (t >= end) return to();
    return from().lerp(to(), smooth(t, start, end));
  }
  function point(t) {
    if (t < e.omsCut) return interpolate(transfer, t);
    if (t < e.trim) return predict(0, t).p;
    if (t < 120000) return handover(t, 52000, 64000,
      () => interpolate(trim, t), () => predict(1, t).p);
    if (t < 240000) return handover(t, 188000, 200000,
      () => predict(1, t).p, () => predict(2, t).p);
    if (t < e.retro) return handover(t, 272000, 284000,
      () => predict(2, t).p, () => predict(3, t).p);
    return interpolate(returnArc, t);
  }
  return t => eciToGeodetic(point(t), theta(t));
}

// Local ground distance and altitude in km, slopes in km/s, pitch
// clockwise from vertical. Early knots use the press kit (p. 9) and
// NASA TV range calls. The final knot joins the propagated transfer.
function climb(pad) {
  const insertion = pad.boundary(e.meco);
  // Integrate the last two seconds backward from coast, tapering the
  // 3 g acceleration to zero between cutoff command and confirmation.
  const dt = e.meco - e.cutoff;
  const acceleration = new V(.0285, .003, .0008);
  const cutoff = {
    t: e.cutoff, pitch: 88.5,
    p: insertion.p.clone().addScaledVector(insertion.v, -dt).addScaledVector(acceleration, dt * dt / 6),
    v: insertion.v.clone().addScaledVector(acceleration, -dt / 2),
  };
  return [
    row(0, 0, 0, 0, 0, 0, 0, 0),
    row(e.roll, 0, .108, 0, 0, .034, 0, 0),
    row(9, .001, .185, 0, .002, .048, 0, 1),
    row(15, .048, .662, 0, .015, .094, 0, 9),
    row(28, .63, 2.368, 0, .072, .186, 0, 20),
    row(e.maxq, 4.071, 7.95, 0, .203, .28016, 0, 36),
    row(59, 5.572, 10.002, .001, .227, .305, .0001, 38),
    row(83, 14.04, 19.32, .011, .449, .529, .0009, 41),
    row(e.split, 46.0, 48.67, .13, .997, .764, .005, 54),
    row(170, 96.3, 75.93, .45, 1.266, .493, .010, 69),
    row(246, 224.6, 104.08, 1.6, 2.094, .214, .021, 80),
    row(338, 469.7, 111.5, 4.6, 3.321, -.058, .045, 90),
    row(410, 757.7, 103.6, 8.9, 4.763, -.092, .071, 91),
    row(e.limit, 956.56, 101.0, 12.1, 5.626, -.022, .088, 89),
    cutoff,
    { ...insertion, pitch: 88.5 },
  ];
}

// Entry in a chart centred on the main gear contact point. Slopes
// rotate through a right-hand heading alignment turn before finals.
// Final rows use height *above* the field and along-runway distance.
function descent(field) {
  const final = (dt, x, y, vx, vy, pitch) =>
    row(e.touch + dt, x, site.altitude + y, 0, vx, vy, 0, pitch);
  const knot = 1.852 / 3600;
  // Heading alignment cone. Integrate the decelerating horizontal
  // speed to set angular position, preserving the approach tangent.
  const turn = dt => {
    const duration = 56;
    const radius = duration * (.199 + .149) / (2 * Math.PI);
    const u = dt / duration, speed = .199 - .05 * u;
    const a = dt * (.199 - .025 * u) / radius;
    return row(e.touch - 160 + dt, -12.95 - radius * Math.sin(a),
      site.altitude + 4.267 + (duration - dt) * .052,
      radius * (1 + Math.cos(a)), -speed * Math.cos(a), -.052, -speed * Math.sin(a), 97 + u * 4);
  };
  return [
    { ...field.boundary(e.entry), pitch: 52 },
    row(e.touch - 1500, 4320, 77, 2770, -6.25, -.061, -3.77, 51),
    row(e.touch - 1200, 2510, 65, 1640, -5.30, -.033, -3.84, 51),
    row(e.touch - 900, 1190, 54, 694, -3.88, -.046, -1.99, 53),
    row(e.touch - 600, 378, 39, 231, -1.58, -.047, -1.17, 60),
    row(e.taem, 77, 25, 43, -.68, -.072, -.34, 77),
    row(e.touch - 250, 12, 14, 12, -.343, -.090, -.133, 89),
    row(e.touch - 180, -8.6, 9, 6.5, -.235, -.061, -.03, 94),
    ...Array.from({ length: 8 }, (_, i) => turn(7 * i)),
    final(-104, -12.95, 4.267, .149, -.052, 101),
    final(-67, -7.65, 2.073, .133, -.045, 100),
    final(-35, -3.66, .579, .117, -.043, 98),
    final(-19, -1.86, .093, .105, -.007, 86),
    final(-8, -.75, .027, .096, -.0035, 82),
    final(0, 0, 0, 180 * knot, -.0009144, 82),
    final(7, .618, 0, .083, 0, 83),
    final(12, (4564 - 1176) * .0003048 - .02029, 0, 144 * knot, 0, 92.991),
    final(22, 1.685, 0, 119 * knot, 0, 92.991),
    final(62, 8874 * .0003048, 0, 0, 0, 92.991),
  ];
}

function trajectory() {
  const orbit = orbitPath();
  const pad = chart(sts31.lat, sts31.lon, sts31.heading, orbit);
  const field = chart(site.lat, site.lon, site.heading, orbit);
  const ascent = climb(pad), entry = descent(field);
  const landing = t => {
    const p = interpolate(entry, Math.min(e.stop, t));
    // The vertical component of the gear velocity ceases at contact.
    if (t >= e.touch) p.y = site.altitude;
    return p;
  };
  const at = t => t < e.meco ? pad.geography(interpolate(ascent, Math.max(t, 0)))
    : t < e.entry ? orbit(t) : field.geography(landing(t));
  return { at, ascent, entry, landing };
}
let cache;
const path = () => cache ??= trajectory();
export const sts31Geo = t => path().at(t);
export const rolloutMetres = t => t <= e.touch ? 0 : path().landing(t).x * 1000;

function pitchAt(t, rows) {
  const [a, b, , u] = bracket(rows, t);
  // Main wheels hold the height as the nose rotates down. NSTS-08207
  // gives the pitch rate at nose contact as 2.9 degrees per second.
  if (b.t === e.nose) {
    const elapsed = b.t - a.t;
    return M.lerp(a.pitch, b.pitch, u * u * (3 - 2 * u))
      + elapsed * u * (1 - u) * ((1 - u) / 7 - 2.9 * u);
  }
  return M.lerp(a.pitch, b.pitch, u);
}
function bank(t) {
  if (t < e.entry) return 90 + 90 * smooth(t, e.roll, 15) - 180 * smooth(t, e.tank + 75, e.tank + 385);
  const dt = t - e.touch;
  return -63 * smooth(dt, -1690, -1620) + 127 * smooth(dt, -1340, -1290)
    - 119 * smooth(dt, -1020, -970) + 99 * smooth(dt, -740, -695)
    - 44 * smooth(dt, -480, -400) - 51 * smooth(dt, -176, -154)
    + 15 * smooth(dt, -154, -108) + 36 * smooth(dt, -117, -100);
}
function stage(t) {
  if (t < e.lift) return t >= e.hold && t < e.clear ? "Countdown hold" : "Pad 39B";
  if (t < e.split) return "Boosters + SSME";
  if (t < e.meco) return "Main engines";
  if (t < e.oms) return "Transfer orbit";
  if (t < e.omsCut) return "OMS-2";
  if (t < e.unberth) return "Discovery + Hubble";
  if (t < e.deploy) return "Hubble on arm";
  if (t < e.retro) return "Discovery";
  if (t < e.retroCut) return "Deorbit burn";
  if (t < e.entry) return "Coasting";
  if (t < e.taem) return "Atmospheric entry";
  if (t < e.touch) return "Glide";
  if (t < e.stop) return "Rollout";
  return "Edwards";
}

export function sts31Orbit(date) {
  const { at, ascent, entry, landing } = path();
  const t = (+date - sts31.start) / 1000;
  const state = earthState(t, at, theta(t), e.stop, e.touch);
  const { geo, up, motion, rotation, velocity } = state;
  const runway = heading(up, site.heading);
  const track = motion.clone().addScaledVector(rotation,
    smooth(t, e.split, e.meco) * (1 - smooth(t, e.retroCut, e.entry))).projectOnPlane(up).normalize();
  const forward = heading(up, sts31.heading).lerp(track, smooth(t, 20, 50))
    .lerp(runway, smooth(t, e.approach, e.approach + 30)).normalize();
  // Yaw tail-first for retrofire, then restore the nose-high entry attitude.
  const turn = smooth(t, e.retro - 800, e.retro - 180) - smooth(t, e.retroCut + 180, e.retroCut + 860);
  forward.applyAxisAngle(up, Math.PI * turn);
  const right = forward.clone().cross(up).normalize();
  const pitch = t < e.meco ? pitchAt(Math.max(t, 0), ascent)
    : t < e.entry ? 88.5 + 1.5 * smooth(t, e.tank, e.tank + 45) - deorbit / rad * turn
      - 38 * smooth(t, e.entry - 700, e.entry)
    : pitchAt(Math.min(e.stop, t), entry);
  const local = t >= e.entry ? landing(t) : null;
  if (local) local.y -= site.altitude;
  const flight = {
    ...state, t, e, mission: sts31, pitch, roll: bank(t) * rad, forward, right, runway,
    landingOffset: local?.multiplyScalar(-1000), stage: stage(t),
  };
  const period = 60000 * 2 * Math.PI / elements[t < e.trim ? 0 : t < 194000 ? 1 : t < 278000 ? 2 : 3].no;
  return {
    geo, period, pos: { mission: sts31, sts31: true, absent: t < e.pad || t > e.end, velocity, flight },
  };
}
