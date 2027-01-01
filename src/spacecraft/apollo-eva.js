import { MathUtils } from "three";
import { events as e } from "./apollo-events.mjs";

const { lerp, smoothstep, clamp, degToRad } = MathUtils;
const { sin, cos, atan2, PI } = Math;
const gravity = 1.62;

// Metres west and north of Eagle. The ALSJ photogrammetry and traverse
// maps constrain these stations, not every individual footprint.
// https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11Photogrammetry.html
export const eagleYaw = degToRad(103.3);
export const sites = {
  flag: { x: 8.26, z: 6.72, yaw: degToRad(156) },
  foil: { x: 3.98, z: 7.64, yaw: -PI / 2 },
  // The lander is left of centre, with the flag to its right.
  tv: { x: 16.7, z: 18.35, yaw: atan2(-16.7, -18.35) - degToRad(4.6) },
  seismic: { x: 0, z: -27, yaw: PI / 2 },
  laser: { x: 1.2, z: -21.5, yaw: PI / 2 },
};

// ALSJ 109:59:28–110:02:53. The optical view and the actual tripod
// follow the same holds from NNE to south and Houston's final corrections.
export function tvPan(t, yaw = sites.tv.yaw) {
  const dt = t - e.pan;
  const bearing = -22.5 - 38 * smoothstep(dt, 30, 37) - 40 * smoothstep(dt, 44, 51)
    - 40 * smoothstep(dt, 88, 95) - 39.5 * smoothstep(dt, 115, 124);
  const adjust = smoothstep(t - e.tripod, -27, -22) - .5 * smoothstep(t - e.tripod, -19, -14);
  return lerp(degToRad(bearing), yaw - degToRad(2.5), smoothstep(dt, 153, 170)) +
    degToRad(5 * adjust);
}

const inward = eagleYaw - PI;
// Heights and offsets at the tread surface of the nine rungs of the GLB.
// Project onto the surveyed leg, including the off-centre ladder rails.
const rungs = [
  [3.844, .798], [3.747, 1.009], [3.649, 1.220],
  [3.555, 1.425], [3.465, 1.620], [3.365, 1.836],
  [3.268, 2.047], [3.170, 2.258], [3.076, 2.464],
];
function ladder(distance, y) {
  return {
    x: distance * sin(eagleYaw) - .062 * cos(eagleYaw),
    z: distance * cos(eagleYaw) + .062 * sin(eagleYaw),
    yaw: inward, y,
  };
}
const rails = rungs.map(([z, y]) => ladder(z + .09, y));
const porch = ladder(2.63, 3.14);
const pad = ladder(4.22, .032);
const soil = ladder(4.81);
const bearing = (a, b) => atan2(b.x - a.x, b.z - a.z);
const turnBy = (a, b) => atan2(sin(b - a), cos(b - a));
function foot(p, side) {
  const across = side * (p.y == null ? .165 : .122);
  return { x: p.x + across * cos(p.yaw), z: p.z - across * sin(p.yaw), y: p.y, yaw: p.yaw };
}

// Compile the two routes to timed sole contacts. Nothing is integrated
// from frame to frame, even during the two-foot hops and the ladder test.
function traverse(pilot) {
  const moves = [], prints = [];
  let time = pilot ? e.ladder2 : e.porch;
  let current = { left: foot(porch, 1), right: foot(porch, -1), ...porch };
  function move(p, duration, side, lift, style = "step") {
    const left = side < 0 ? current.left : foot(p, 1);
    const right = side > 0 ? current.right : foot(p, -1);
    const next = { left, right, x: p.x, z: p.z, yaw: p.yaw };
    const end = time + duration;
    moves.push({ start: time, end, from: current, to: next, lift, side, style });
    const kick = style === "hop" ? .76 : style === "step" && duration < 1 ? lift * 5.9 : 0;
    for (const sole of [left, right]) {
      if (sole.y == null && sole !== current.left && sole !== current.right)
        prints.push({ t: end, kick, ...sole });
    }
    time = end;
    current = next;
  }
  function waitUntil(t) {
    if (t < time - .001) throw new Error("Overlapping EVA moves at " + t);
    time = t;
  }
  function turn(yaw) {
    const delta = turnBy(current.yaw, yaw);
    if (Math.abs(delta) < .03) return;
    const n = Math.ceil(Math.abs(delta) / .67);
    const start = current.yaw;
    const first = delta > 0 ? 1 : -1;
    for (let k = 1; k <= n; k++) {
      const p = { ...current, yaw: start + delta * k / n };
      move(p, .34, first, .045, "pivot");
      move(p, .32, -first, .042, "pivot");
    }
  }
  function walk(x, z, speed = .61, hops = false) {
    const start = current, yaw = bearing(start, { x, z });
    const distance = Math.hypot(x - start.x, z - start.z);
    turn(yaw);
    const length = hops ? .78 : Math.min(.56, .32 + speed * .19);
    const n = Math.ceil(distance / length);
    const duration = distance / (speed * n);
    const p = { x, z, yaw };
    for (let k = 1; k <= n; k++) {
      const pace = { x: lerp(start.x, x, k / n), z: lerp(start.z, z, k / n), yaw };
      if (hops) move(pace, duration, 0, gravity * duration ** 2 / 8, "hop");
      else move(pace, duration, k % 2 ? 1 : -1, .095 + speed * .06);
    }
    if (!hops) move(p, .52, n % 2 ? -1 : 1, .08);
  }
  function jump(seconds) {
    move(current, seconds, 0, gravity * seconds ** 2 / 8, "hop");
  }
  // The porch, the rail ends and the dish are distinct supporting surfaces.
  function climb(up) {
    const route = [porch, ladder(2.85, 3.02), ...rails.slice().reverse()];
    if (up) route.reverse();
    for (const p of route.slice(1)) {
      move(p, .91, up ? 1 : -1, .086, "rung");
      move(p, .76, up ? -1 : 1, .068, "rung");
    }
  }
  const first = pilot ? e.secondStep : e.step;
  waitUntil(pilot ? first - 47 : e.ladder - 61);
  climb(false);
  waitUntil(pilot ? first - 25 : e.ladder - 38);
  move(pad, 1.04, 0, .188, "hop");
  // Each crew member verified that he could get back to the bottom rung.
  if (pilot) {
    waitUntil(first - 18);
    jump(1.87);
  }
  waitUntil(pilot ? first - 12 : e.ladder - 32);
  move(rails[0], 1.1, 0, .225, "hop");
  waitUntil(pilot ? first - 5 : e.ladder - 15);
  move(pad, 1.04, 0, .188, "hop");
  // Armstrong tested the surface with his left boot, keeping the other
  // on the dish for several seconds. Retain SolSim's recorded step cue.
  waitUntil(first - 2.8);
  move(soil, 2.8, 1, .29);
  waitUntil(first + (pilot ? 2 : 24));
  move(soil, 2.6, -1, .29);

  if (!pilot) {
    waitUntil(e.examine + 37);
    walk(5.96, -1.5, .39); turn(inward);
    waitUntil(e.lowerCam - 21);
    walk(4.76, .85); turn(-PI / 2);
    waitUntil(e.photo);
    walk(5.59, -1.07); turn(inward);
    for (let k = 1; k <= 7; k++) {
      waitUntil(e.photo + 37 + 9 * k);
      turn(inward - k * .72);
    }
    waitUntil(e.sample - 12);
    walk(6.32, 1.28); turn(.4);
    waitUntil(e.sample + 46);
    walk(7.75, 2.24, .42); turn(-1.24);
    waitUntil(e.sample + 107);
    walk(5.12, 1.58); turn(-PI / 2);
    waitUntil(e.exit);
    walk(7.68, -3.83); turn(bearing(current, pad));
    waitUntil(e.secondStep + 72);
    for (const seconds of [1.12, 1.28, 1.6]) {
      jump(seconds);
      time += 1.16;
    }
    waitUntil(e.secondStep + 128);
    walk(5.4, -2.42); turn(bearing(current, pad));
    waitUntil(e.plaque - 31);
    walk(4.88, -1.65); turn(bearing(current, pad));
    waitUntil(e.read + 65);
    walk(4.4, 1.05); turn(-1.61);
    waitUntil(e.pan - 64);
    // Operate from the west side, outside the sweep of the TV lens.
    walk(10.4, 5.5); walk(17.37, 18.35); turn(bearing(current, sites.tv));
    waitUntil(e.tripod + 4);
    walk(12, 6); walk(4.68, 1.08); turn(-1.61);
    waitUntil(e.flag - 144);
    walk(8.87, 6.61); turn(bearing(current, sites.flag));
    waitUntil(e.flag + 31);
    walk(10.2, 4.2); turn(bearing(current, sites.flag));
    waitUntil(e.flag + 110);
    walk(4.31, .77); turn(-1.61);
    waitUntil(e.call - 40);
    walk(9.6, 5.33); turn(bearing(current, sites.tv));
    waitUntil(e.callEnd + 11);
    walk(5.33, 2.08); turn(-1.9);
    // Bulk sampling, panoramas and inspection around the landing gear.
    waitUntil(e.bulk + 24);
    walk(11, 1.43); walk(15, -3.14); turn(-1.3);
    for (let k = 1; k <= 5; k++) {
      waitUntil(e.bulk + 65 + k * 104);
      walk(13 - k * 1.42, k % 2 ? 1.5 : -3.56); turn(k * 1.15);
    }
    waitUntil(e.gear - 56);
    walk(4.54, 1.85); turn(-2.18);
    waitUntil(e.bulkEnd + 72);
    walk(5.7, 8.3); walk(1.55, 12); turn(PI);
    waitUntil(e.gear + 420);
    walk(-6, 6); walk(-7, -3); walk(-17.25, -10.1); turn(1);
    waitUntil(e.bay - 128);
    walk(-4, -7); walk(3.2, -6); walk(3.2, -3.21); turn(-.77);
    waitUntil(e.seismic - 80);
    walk(3.2, -11); walk(1.82, -21.55); turn(-1.5);
    waitUntil(e.laser + 98);
    walk(2.9, -25); turn(-1);
    waitUntil(e.littleWest);
    walk(-6, -15, 1); walk(-14, -7.6, 1); walk(-59.7, -4.7, 1);
    for (let k = 1; k <= 6; k++) {
      waitUntil(e.littleWest + 75 + 7 * k);
      turn(-.48 - k * .31);
    }
    waitUntil(e.littleWest + 130);
    walk(-14, -7.6, 1); walk(-4, -6, 1); walk(3.96, -4.22, 1);
    waitUntil(e.windEnd - 212);
    walk(6.2, .4); walk(8.77, 2.7); turn(-2.03);
    waitUntil(e.windEnd - 102);
    walk(4.62, 1.34); turn(-1.93);
    waitUntil(e.inside - 197);
    walk(6.41, -2.43); turn(bearing(current, pad));
    waitUntil(e.inside + 37);
    walk(4.91, .78); turn(-1.72);
  } else {
    waitUntil(first + 48);
    walk(5.7, -.33, .41); jump(.89); time += .7; jump(.97);
    waitUntil(first + 80);
    walk(4.76, -.66); turn(inward);
    waitUntil(first + 155);
    walk(5, 2.2); walk(8, 4.5); turn(-1.44);
    waitUntil(e.plaque - 44);
    walk(5.96, -.18); turn(bearing(current, pad));
    waitUntil(e.read + 82);
    walk(4.79, 3.12); turn(-1.98);
    waitUntil(e.pan + 37);
    walk(4.6, 7.67); turn(-PI / 2);
    waitUntil(e.wind + 22);
    walk(4.58, 3.42); turn(-1.9);
    waitUntil(e.flag - 127);
    walk(7.39, 5.84); turn(bearing(current, sites.flag));
    waitUntil(e.flag + 35);
    walk(7.08, 7.88); turn(bearing(current, { x: 10.2, z: 4.2 }));
    waitUntil(e.flag + 120);
    walk(6.49, 7.58); walk(6.1, 3.22); walk(7.85, 2.35); turn(.8);
    // ALSJ 110:13–110:15. Run the TV lane, try the two-footed gait,
    // then return to alternating strides.
    waitUntil(e.mobility);
    for (let leg = 0; leg < 6; leg++) {
      if (leg % 2) walk(6.98, .93, 1.15);
      else walk(16.12, 16.88, leg === 2 ? .79 : 1.1, leg === 2);
    }
    waitUntil(e.call - 33);
    walk(8.2, 5); turn(bearing(current, sites.tv));
    waitUntil(e.callEnd + 10);
    walk(4.91, .58); turn(-1.57);
    waitUntil(e.bulk + 203);
    walk(10.86, 2.98); turn(-2.76);
    waitUntil(e.bulk + 347);
    walk(4.9, 3.42); walk(1.64, 4.72); turn(PI);
    waitUntil(e.gear - 190);
    walk(-4.6, 4.6); walk(-5.25, .9); turn(1.9);
    waitUntil(e.gear + 96);
    walk(-4.9, -5.72); walk(2.33, -5.4); turn(-.3);
    waitUntil(e.gear + 386);
    walk(5.7, -2.82); walk(5.84, 3.86); turn(-2.7);
    waitUntil(e.bay - 245);
    walk(5.5, -3.6); walk(2.27, -3.82); turn(-.52);
    waitUntil(e.seismic - 64);
    walk(4.2, -13); walk(3.4, -23); walk(.67, -27); turn(-PI / 2);
    waitUntil(e.laser + 68);
    walk(.97, -25.65); turn(bearing(current, sites.seismic));
    waitUntil(e.laser + 131);
    walk(0, -25.6); turn(PI);
    waitUntil(e.data - 46);
    walk(2.1, -23.45); walk(4, -9); walk(5.4, -3); walk(4.66, 1.05); turn(-1.8);
    waitUntil(e.rocks + 56);
    walk(8.57, 3.93); turn(2.26);
    waitUntil(e.windEnd - 63);
    walk(4.56, 7.61); turn(-PI / 2);
    waitUntil(e.windEnd + 14);
    walk(5.25, 2.64); turn(-1.84);
  }
  const last = pilot ? e.inside : e.inside2;
  waitUntil(last - (pilot ? 91 : 57));
  walk(soil.x, soil.z); turn(inward);
  waitUntil(last - 42);
  move(pad, 1.16, 1, .31);
  move(pad, 1.11, -1, .31);
  waitUntil(last - 33);
  move(rails[0], 1.1, 0, .225, "hop");
  waitUntil(last - 24);
  climb(true);
  return { moves, prints };
}
let routes;
function crewRoutes() {
  return routes ??= [traverse(false), traverse(true)];
}
export function footprints() {
  return crewRoutes().flatMap(route => route.prints).sort((a, b) => a.t - b.t);
}

// A fully resolved pair of soles in the landing frame, including the
// contact that stays fixed for the duration of the opposite leg's swing.
function stance(t, route, floor) {
  const { moves } = route;
  let lo = 0, hi = moves.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (moves[mid].end < t) lo = mid + 1;
    else hi = mid;
  }
  const { start, end, from, to, side, style, lift } = moves[lo];
  const u = clamp((t - start) / (end - start), 0, 1);
  const air = style === "hop";
  const f = air ? u : smoothstep(u, 0, 1);
  const arc = 4 * u * (1 - u);
  const rise = lift * (air ? arc : arc ** 2);
  const yaw = from.yaw + turnBy(from.yaw, to.yaw) * f;
  function sole(a, b) {
    const x = lerp(a.x, b.x, f), z = lerp(a.z, b.z, f);
    const y = lerp(a.y ?? floor(a.x, a.z), b.y ?? floor(b.x, b.z), f);
    return {
      x, z, y: y + (a === b ? 0 : rise),
      yaw: a.yaw + turnBy(a.yaw, b.yaw) * f,
    };
  }
  const left = sole(from.left, to.left), right = sole(from.right, to.right);
  const previous = moves[lo - 1], next = moves[lo + 1];
  const continuing = previous?.end === start;
  const continues = next?.start === end;
  const walk = (continuing ? 1 : smoothstep(t, start, start + .22)) *
    (continues ? 1 : 1 - smoothstep(t, end - .22, end));
  // Smooth the pelvis through each footfall while the supporting sole
  // stays in place. A fast lope includes a brief ballistic flight phase.
  let x = (left.x + right.x) / 2, z = (left.z + right.z) / 2;
  if (style === "step" && end - start < 1) {
    const entering = continuing && previous.style === "step" ? u * (1 - u) ** 2 : 0;
    const leaving = continues && next.style === "step" ? u * u * (u - 1) : 0;
    const centre = (pose, axis) => (pose.left[axis] + pose.right[axis]) * .5;
    function shift(axis) {
      return .5 * (entering * (centre(to, axis) - centre(previous?.from ?? from, axis)) +
        leaving * (centre(next?.to ?? to, axis) - centre(from, axis)));
    }
    if (entering || leaving) {
      x += shift("x");
      z += shift("z");
    }
    if (lift > .15 && leaving) {
      const remaining = end - t;
      const flight = Math.min(.31, (end - start) * .52);
      const h = gravity * .5 * remaining * Math.max(0, flight - remaining);
      left.y += h;
      right.y += h;
    }
  }
  const y = Math.min(left.y, right.y);
  return { x, y, z, yaw, left, right, side, arc, walk };
}

const flat = () => 0;
export function evaPose(t, index, floor = flat) {
  const pilot = index === 1;
  const first = pilot ? e.secondStep : e.step;
  const last = pilot ? e.inside : e.inside2;
  if (t < (pilot ? e.ladder2 : e.porch) || t >= last) return null;
  const { x, y, z, yaw, left, right, side, arc, walk } = stance(t, crewRoutes()[index], floor);
  function local(p) {
    return {
      x: (p.x - x) * cos(yaw) - (p.z - z) * sin(yaw),
      y: p.y - y,
      z: (p.x - x) * sin(yaw) + (p.z - z) * cos(yaw),
      yaw: turnBy(yaw, p.yaw),
    };
  }
  const a = local(left), b = local(right);
  const during = (start, end, fade = 2) =>
    smoothstep(t, start - fade, start) * (1 - smoothstep(t, end, end + fade));
  const climb = (1 - smoothstep(t, first + (pilot ? 4 : 64), first + (pilot ? 6 : 70)) +
    smoothstep(t, last - 48, last - 43)) * (1 - smoothstep(y, 2.3, 3.1) * .68);
  const activity = pilot
    ? Math.max(during(e.wind - 33, e.wind + 6), during(e.seismic - 27, e.seismic + 50),
        during(e.laser + 120, e.laser + 205), during(e.windEnd - 19, e.windEnd + 6),
        during(e.bulk + 230, e.bulk + 295), during(e.rocks + 82, e.windEnd - 75))
    : Math.max(during(e.lowerCam, e.camera), during(e.photo, e.photo + 114),
        during(e.sample, e.sampleEnd), during(e.ladder2, e.secondStep + 18),
        during(e.pan - 18, e.tripod), during(e.bulk + 25, e.bulkEnd),
        during(e.laser - 54, e.laser + 36), during(e.littleWest + 75, e.littleWest + 126),
        during(e.transfer - 68, e.transfer));
  const salute = pilot ? during(e.flag + 48, e.flag + 57, 1.1) : 0;
  const reach = (1 - walk) * Math.max(activity * (.84 + .13 * sin(t * .86)),
    during(e.flag - 18, e.flag + 10), during(e.plaque - 3, e.plaque + 4));
  const work = pilot
    ? Math.max(during(first + 92, first + 103), during(e.bulk + 230, e.bulk + 295),
        during(e.seismic - 24, e.seismic + 27), during(e.rocks + 82, e.windEnd - 75))
    : Math.max(during(first + 4, e.examine), during(e.sample, e.sampleEnd),
        during(e.bulk + 43, e.bulkEnd), during(e.laser - 30, e.laser + 16));
  const bend = (1 - walk) * work * (.6 + .35 * sin(.54 * t));
  const idle = t + index * 4.2;
  return {
    time: t, x, y, z, yaw, left: a, right: b, walk, climb, reach, salute, bend,
    gripHeight: 1.09 - .19 * smoothstep(y, 1.64, 2.49),
    swing: clamp((a.z - b.z) * 2 + (a.y - b.y) * 3.6 * climb, -1, 1),
    weight: -side * arc + (1 - arc) * .25 * sin(.83 * idle),
    look: (1 - salute) * (.23 * sin(.57 * idle) + .19 * sin(.17 * idle)) * (1 - .77 * walk),
  };
}
