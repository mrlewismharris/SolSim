import { Vector3 as V, MathUtils as M, Quaternion } from "three";
import { apollo11, events as e } from "./apollo-events.mjs";
import { descent } from "./apollo-descent.mjs";
import { sample } from "./missions";
const rad = Math.PI / 180,
  tau = 2 * Math.PI,
  Y = new V(0, 1, 0);
const normal = (lat, lon) =>
  new V().setFromSphericalCoords(1, (90 - lat) * rad, (90 + lon) * rad);
const arc = (a, b, x) =>
  a
    .clone()
    .applyQuaternion(
      new Quaternion().slerp(new Quaternion().setFromUnitVectors(a, b), x),
    );
const phase = (t, a, b) => M.clamp((t - a) / (b - a), 0, 1);
// Elapsed seconds, altitude km, speed km/s. Interpolate between flight
// report milestones. Positions between fixes are a visual reconstruction.
const outbound = [
  [0, 0, 0],
  [10, 0.06, 0.015],
  [30, 1.15, 0.095],
  [66.3, 7.85, 0.321],
  [83, 13.57, 0.504],
  [135.2, 44, 1.62],
  [162.3, 66.7, 2.4],
  [300, 146, 3.45],
  [460.62, 180.16, 5.3],
  [549, 187.38, 6.52],
  [699.33, 191.13, 7.79],
  [e.park, 191.08, 7.79],
  [e.tli, 186, 7.79],
  [e.injection, 334.44, 10.834],
  [e.detach, 7065.7, 7.61],
  [e.dock, 9848, 6.91],
  [e.evade, 30781, 4.474],
  [e.mcc, 202748, 1.532],
  [e.balance, 320000, 1.03],
];
const lunar = [
  [e.balance, 63800, 1.03],
  [e.loi - 3600, 5000, 1.58],
  [e.loi, 160.57, 2.515],
  [e.loiEnd, 111.3, 1.67],
  [e.circ, 114.46, 1.67],
  [e.circEnd, 114.08, 1.627],
  [e.undock, 116.5, 1.625],
  [e.doi, 104.45, 1.635],
  [e.doiEnd, 107, 1.61],
  [e.pdi, 15.24, 1.69],
  [e.touch, 0, 0],
  [e.ascent, 0, 0],
  [e.ascent + 10, 0.1, 0.022],
  [e.insert, 18.52, 1.688],
  [e.csi, 87.8, 1.624],
  [e.cdh, 87.5, 1.63],
  [e.tpi, 81.67, 1.64],
  [e.redock, 112.23, 1.628],
  [e.jettison, 114, 1.626],
  [e.tei, 97.04, 1.639],
  [e.teiEnd, 107.6, 2.618],
  [e.teiEnd + 3600, 6450, 1.7],
  [e.teiEnd + 40000, 63000, 1.28],
];
const inbound = [
  [e.teiEnd, 375000, 2.618],
  [e.homeTrim, 313150, 1.242],
  [e.sm - 10000, 52600, 3.6],
  [e.sm, 3293.4, 9.026],
  [e.entry, 121.92, 11.03],
  [e.entry + 130, 60, 6],
  [e.entry + 360, 35, 0.65],
  [e.drogue, 7.3, 0.145],
  [e.mains, 3.05, 0.055],
  [e.mains + 20, 2.68, 0.009],
  [e.final, 0.4572, 0.007],
  [e.splash, 0, 0],
];
const ascentTrack = [
  [0, 28.6084, -80.6041],
  [13.2, 28.6084, -80.6041],
  [66.3, 28.614, -80.5853],
  [83, 28.624, -80.5499],
  [162.3, 28.86, -79.6764],
  [460, 31.11, -69.43],
  [549, 31.87, -64.1467],
  [699, 32.64, -53.4588],
  [e.park, 32.65, -52.7],
  [730, 32.65, -50.64],
];
export function apolloOrbit(date, moon) {
  const t = (+date - apollo11.start) / 1000;
  const face = moon.clone().normalize().negate(),
    east = Y.clone().cross(face).normalize(),
    pole = face.clone().cross(east);
  const landing = face
    .clone()
    .applyAxisAngle(pole, 23.47314 * rad)
    .multiplyScalar(Math.cos(0.67416 * rad))
    .addScaledVector(pole, Math.sin(0.67416 * rad));
  const local = t >= e.balance && t < e.teiEnd + 40000;
  const table = local ? lunar : t < e.balance ? outbound : inbound;
  let altitude = sample(table, t, 1),
    speed = sample(table, t, 2);
  const landingMotion = t >= e.pdi && t < e.ascent ? descent(t) : null;
  if (landingMotion) ({ altitude, speed } = landingMotion);
  let point, up, forward;
  const crawl = phase(t, e.pad, e.arrive);
  const earthOrbit = (time) => {
    const a = ((time - e.park) * tau) / (88.18 * 60);
    const start = normal(32.65, -52.7),
      east = Y.clone().cross(start).normalize();
    return start
      .multiplyScalar(Math.cos(a))
      .addScaledVector(east, Math.sin(a))
      .applyAxisAngle(Y, (-(time - e.park) * tau) / 86164);
  };
  if (t < e.park) {
    const lat = sample(ascentTrack, t, 1),
      lon = sample(ascentTrack, t, 2);
    // East out of the VAB, then northeast along the pad 39A branch.
    const bend = phase(crawl, 0.4, 1);
    up = normal(
      M.lerp(28.5856, lat, bend),
      M.lerp(-80.6508, -80.628, phase(crawl, 0, 0.4)) + bend * (lon + 80.628),
    );
    point = up
      .clone()
      .multiplyScalar(
        6371 + 0.056 * (1 - M.smoothstep(t, 0, e.park)) + altitude,
      );
    if (t >= e.pad && t < e.arrive) speed = 5.63 / (e.arrive - e.pad);
  } else if (t < e.injection) {
    up = earthOrbit(t);
    forward = earthOrbit(t + 1)
      .projectOnPlane(up)
      .normalize();
    point = up.clone().multiplyScalar(6371 + altitude);
  } else if (t < e.balance) {
    const dt = t - e.injection;
    const departure = earthOrbit(e.injection).applyAxisAngle(
      Y,
      (-dt * tau) / 86164,
    );
    const f = dt / (dt + 1500);
    up = arc(
      departure,
      moon.clone().normalize(),
      f / ((e.balance - e.injection) / (e.balance - e.injection + 1500)),
    );
    point = up.clone().multiplyScalar(6371 + altitude);
  } else if (local) {
    // Retrograde lunar orbit anchored to the landing longitude. Ease
    // horizontal travel to zero during final descent and restart on ascent.
    const omega = tau / (119 * 60);
    const approach = (s) => 0.36 + (e.pdi - s) * omega;
    const departure = (s) =>
      -omega * (s - e.ascent) * M.smoothstep(s, e.ascent, e.insert);
    let angle =
      t < e.pdi
        ? approach(t)
        : landingMotion
          ? landingMotion.along / (1737.4 * Math.cos(0.67416 * rad))
          : departure(t);
    if (t < e.loi) {
      const u = phase(t, e.balance, e.loi);
      const target = approach(e.loi) + 23.47314 * rad;
      angle =
        approach(e.loi) +
        (tau * Math.ceil(target / tau) - target) * (1 - u ** 18);
      altitude += (moon.length() - 6371 - 320000 - 1737.4 - 63800) * (1 - u);
    }
    if (t > e.teiEnd) {
      const a = departure(e.teiEnd) + 23.47314 * rad;
      const u = phase(t, e.teiEnd, e.teiEnd + 40000);
      angle =
        departure(e.teiEnd) -
        (a - tau * Math.floor(a / tau)) * (1 - (1 - u) ** 10);
      altitude +=
        (moon.length() - 6371 - sample(inbound, t, 1) - 1737.4 - altitude) *
        u *
        u;
    }
    if (t > e.loiEnd && t < e.circ)
      altitude += 202 * Math.sin(Math.PI * 2 * phase(t, e.loiEnd, e.circ)) ** 2;
    up = landing.clone().applyAxisAngle(pole, angle);
    if (landingMotion)
      up.applyAxisAngle(
        up.clone().cross(pole).normalize(),
        -landingMotion.across / 1737.4,
      );
    if (t < e.loi || t > e.teiEnd)
      up.addScaledVector(
        pole,
        -up.dot(pole) *
          (t < e.loi
            ? 1 - M.smoothstep(t, e.balance, e.loi)
            : M.smoothstep(t, e.teiEnd, e.teiEnd + 40000)),
      ).normalize();
    forward = up.clone().cross(pole).normalize();
    point = moon.clone().addScaledVector(up, 1737.4 + altitude + 0.0035);
  } else {
    const dt = e.splash - t;
    const finish = normal(13.3, -169.15);
    const entry = normal(-4, 175);
    const initial = entry.applyAxisAngle(
      Y,
      (Math.max(0, e.entry - t) * tau) / 86164,
    );
    const u = phase(t, e.teiEnd + 40000, e.entry);
    up =
      t < e.entry
        ? arc(moon.clone().normalize(), initial, u ** 5)
        : arc(initial, finish, 1 - Math.max(0, dt / (e.splash - e.entry)) ** 4);
    point = up.clone().multiplyScalar(6371 + altitude + 0.001);
  }
  forward ??= Y.clone().cross(up).normalize();
  const right = forward.clone().cross(up).normalize();
  const geo = {
    latitude: Math.asin(point.y / point.length()),
    longitude: Math.atan2(-point.z, point.x),
    height: point.length() - 6371,
  };
  const lunarGeo = local
    ? {
        latitude: Math.asin(up.dot(pole)),
        longitude: Math.atan2(up.dot(east), up.dot(face)),
      }
    : null;
  const chute =
    M.smoothstep(t, e.mains - 12, e.mains + 7) -
    M.smoothstep(t, e.splash + 4, e.splash + 18);
  // Continuous framing through separation and docking, in metres.
  const range =
    268 -
    147 * M.smoothstep(t, e.split, e.split + 15) -
    54 * M.smoothstep(t, e.split2, e.split2 + 20) -
    25 * M.smoothstep(t, e.extract, e.extract + 40) -
    11 * M.smoothstep(t, e.undock, e.undock + 40) +
    8 * M.smoothstep(t, e.redock - 80, e.redock) -
    23 * M.smoothstep(t, e.sm + 10, e.sm + 50) +
    12 * M.smoothstep(t, e.drogue - 10, e.drogue) +
    105 * chute;
  const stage =
    t < e.arrive
      ? "Crawler"
      : t < 0
        ? "On pad"
        : t < e.detach
          ? t < e.split
            ? "Saturn V"
            : t < e.split2
              ? "S-II"
              : "S-IVB"
          : t < e.undock
            ? "Columbia + Eagle"
            : t < e.redock
              ? "Eagle"
              : t < e.jettison
                ? "Docked"
                : "Columbia";
  return {
    geo,
    pos: {
      apollo: true,
      mission: apollo11,
      absent: t < e.pad || t > e.end,
      velocity: { x: 0, y: 0, z: 0 },
      flight: {
        t,
        e,
        point,
        up,
        right,
        forward,
        range,
        stage,
        altitude,
        speed,
        local,
        crawl,
        lunarGeo,
        landingMotion,
        chute,
      },
    },
  };
}
