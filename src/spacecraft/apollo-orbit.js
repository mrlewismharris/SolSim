import { Vector3 as V, MathUtils as M, Quaternion } from "three";
import { apollo11, events as e } from "./apollo-events.mjs";
import { launchHeight, pad39A, padDeparture, rolloutStart, stackCentre } from "./apollo-launch.mjs";
import { descent, landingLatitude, landingLongitude, pdi, pdiAngle, remainingMotion } from "./apollo-descent.mjs";
import { columbiaOrbit, eagleOrbit } from "./apollo-columbia.mjs";
import { sample } from "./missions.js";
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
const undock = columbiaOrbit(e.undock);
const redock = columbiaOrbit(e.redock);
const redockAngle = eagleOrbit(e.redock, redock, redock.altitude).angle;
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
// End the coast at perilune with zero vertical speed. Powered descent
// supplies its own position and velocity until Eagle lifts off again.
const lunarArrival = [
  [e.balance, 63800, 1.03],
  [e.loi - 3600, 5000, 1.58],
  [e.loi, 160.57, 2.515],
  [e.loiEnd, 111.3, 1.67],
  [e.circ, 114.46, 1.67],
  [e.circEnd, 114.08, 1.627],
  [e.undock, undock.altitude, 1.625],
  [e.doi, 104.45, 1.635],
  [e.doiEnd, 107, 1.61],
  [e.pdi, pdi.altitude, pdi.speed],
];
const lunarDeparture = [
  [e.touch, 0, 0],
  [e.ascent, 0, 0],
  [e.ascent + 10, 0.1, 0.022],
  [e.insert, 18.52, 1.688],
  [e.csi, 87.8, 1.624],
  [e.cdh, 87.5, 1.63],
  [e.tpi, 81.67, 1.64],
  [e.redock, redock.altitude, 1.628],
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
];

// Apollo 11 Mission Report, table 7-VII. Fly the short arc across the
// date line to the onboard landing fix. The intermediate samples estimate
// the lifting entry, including the brief climb and near-vertical last leg.
const earthRadius = 6371;
const entry = normal(-3.19, 171.96);
const splash = normal(13.30, -169.15);
const trackPole = entry.clone().cross(splash).normalize();
const entryRange = earthRadius * entry.angleTo(splash);
// GET, remaining surface range (km), speed along the surface (km/s).
// The reported 11.03 km/s at entry is inertial. Projected onto the
// rotating Earth the capsule covers about 10.4 km/s at the surface.
const downrange = [
  [e.sm, entryRange + 6430, 4.61],
  [e.entry, entryRange, 10.4],
  [e.entry + 55, 2205, 10.36],
  [e.entry + 134, 1502, 7.45],
  [e.entry + 260, 655, 6],
  [e.entry + 380, 134, 2.68],
  [e.entry + 475, 2.65, 0.08],
  [e.drogue, 0, 0],
];
// GET, altitude (km), descent rate (km/s).
const entryHeights = [
  [e.sm, 3293.4, 5.7],
  [e.entry, 121.92, 1.245],
  [e.entry + 55, 68, 0.69],
  [e.entry + 100, 51, 0],
  [e.entry + 200, 61, 0],
  [e.entry + 360, 35, 0.07],
  [e.entry + 475, 20, 0.3],
  [e.drogue, 7.3, 0.145],
  [e.mains, 3.05, 0.055],
  [e.mains + 20, 2.68, 0.009],
  [e.final, 0.4572, 0.007],
  // Preserve the final descent to contact instead of braking to a hover.
  [e.splash, 0, 2 * 0.4572 / (e.splash - e.final) - 0.007],
];

const ascentTrack = [
  [0, ...pad39A],
  [e.pitch, ...pad39A],
  [66.3, 28.614, -80.5853],
  [83, 28.624, -80.5499],
  [162.3, 28.86, -79.6764],
  [460, 31.11, -69.43],
  [549, 31.87, -64.1467],
  [699, 32.64, -53.4588],
  [e.park, 32.65, -52.7],
  [730, 32.65, -50.64],
];
export function parkingOrbit(time) {
  const a = ((time - e.park) * tau) / (88.18 * 60);
  const start = normal(32.65, -52.7),
    east = Y.clone().cross(start).normalize();
  return start
    .multiplyScalar(Math.cos(a))
    .addScaledVector(east, Math.sin(a))
    .applyAxisAngle(Y, (-(time - e.park) * tau) / 86164);
}

export function apolloOrbit(date, moon, followColumbia = false) {
  const t = (+date - apollo11.start) / 1000;
  const face = moon.clone().normalize().negate(),
    east = Y.clone().cross(face).normalize(),
    pole = face.clone().cross(east);
  const landing = face
    .clone()
    .applyAxisAngle(pole, landingLongitude)
    .multiplyScalar(Math.cos(landingLatitude))
    .addScaledVector(pole, Math.sin(landingLatitude));
  const local = t >= e.balance && t < e.teiEnd + 40000;
  const table = local
    ? (t < e.pdi ? lunarArrival : lunarDeparture)
    : (t < e.balance ? outbound : inbound);
  let altitude = sample(table, t, 1),
    speed = sample(table, t, 2);
  const landingMotion = t >= e.pdi && t < e.ascent ? descent(t) : null;
  if (landingMotion) ({ altitude, speed } = landingMotion);
  let point, up, forward, padOffset, columbia, entryDirection;
  const crawl = phase(t, e.pad, e.arrive);
  if (t < e.park) {
    const lat = sample(ascentTrack, t, 1),
      lon = sample(ascentTrack, t, 2);
    // East out of the VAB, then northeast along the pad 39A branch.
    const bend = phase(crawl, 0.4, 1);
    up = normal(
      M.lerp(rolloutStart[0], lat, bend),
      M.lerp(rolloutStart[1], -80.628, phase(crawl, 0, 0.4)) + bend * (lon + 80.628),
    );
    // Telemetry measures climb above the deck. Keep the full stack
    // offset until the launch site has left the local scene.
    const height =
      launchHeight(crawl) * (1 - M.smoothstep(t, padDeparture, e.park));
    point = up.clone().multiplyScalar(6371 + height / 1000 + altitude);
    if (t < padDeparture) {
      const ground =
        t <= e.pitch ? up : normal(...pad39A);
      // Project the displacement at deck radius, below the moving target.
      padOffset = ground
        .clone()
        .sub(up)
        .multiplyScalar(6371000 + height - stackCentre);
    }
    if (t >= e.pad && t < e.arrive) speed = 5.63 / (e.arrive - e.pad);
  } else if (t < e.injection) {
    up = parkingOrbit(t);
    forward = parkingOrbit(t + 1)
      .projectOnPlane(up)
      .normalize();
    point = up.clone().multiplyScalar(6371 + altitude);
  } else if (t < e.balance) {
    const dt = t - e.injection;
    const departure = parkingOrbit(e.injection).applyAxisAngle(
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
    // Ease the phase correction into the adjacent docked arcs, leaving
    // lunar arrival and departure unchanged.
    const approach = (s) => pdiAngle + (e.pdi - s) * omega +
      M.smoothstep(s, e.circEnd, e.undock) *
        (undock.angle - pdiAngle - (e.pdi - e.undock) * omega);
    const departure = (s) => -(s - e.ascent) * omega +
      (1 - M.smoothstep(s, e.redock, e.jettison)) *
        (redockAngle + (e.redock - e.ascent) * omega);
    let angle, across;
    if (t >= e.undock && t <= e.redock) {
      columbia = columbiaOrbit(t);
      if (landingMotion) {
        angle = landingMotion.along / (1737.4 * Math.cos(landingLatitude));
        across = landingMotion.across;
      } else {
        ({ angle, altitude, across } = eagleOrbit(t, columbia, altitude));
      }
      const radial = landing.clone().applyAxisAngle(pole, columbia.angle);
      columbia.point = moon.clone().addScaledVector(radial, 1737.4 + columbia.altitude + 0.0035);
      columbia.rotation = columbia.angle - angle;
    } else {
      angle = t < e.undock ? approach(t) : departure(t);
    }
    if (t < e.loi) {
      const u = phase(t, e.balance, e.loi);
      const target = approach(e.loi) + landingLongitude;
      angle =
        approach(e.loi) +
        (tau * Math.ceil(target / tau) - target) * (1 - u ** 18);
      altitude += (moon.length() - 6371 - 320000 - 1737.4 - 63800) * (1 - u);
    }
    if (t > e.teiEnd) {
      const a = departure(e.teiEnd) + landingLongitude;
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
    if (across)
      up.applyAxisAngle(
        up.clone().cross(pole).normalize(),
        -across / 1737.4,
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
  } else if (t < e.sm) {
    // Continue the entry track backwards to meet the returning spacecraft.
    // The angular rate falls off with distance, leaving Earth's rotation.
    const dt = e.sm - t;
    const nearEarth = dt / (1 + dt / 1600);
    const [, range, rate] = downrange[0];
    // Match the vertical velocity as well as the tangent at separation.
    const [, height, down] = entryHeights[0];
    altitude = M.lerp(height + dt * down, altitude, M.smoothstep(dt, 0, 600));
    const target = splash.clone()
      .applyAxisAngle(trackPole, -(range + rate * nearEarth) / earthRadius)
      .applyAxisAngle(Y, (dt - nearEarth) * tau / 86164);
    const u = phase(t, e.teiEnd + 40000, e.sm);
    up = arc(moon.clone().normalize(), target, M.smoothstep(u ** 5, 0, 1));
    point = up.clone().multiplyScalar(earthRadius + altitude + 0.001);
  } else {
    const [remaining, groundSpeed] = remainingMotion(downrange, Math.min(t, e.drogue));
    const [height, down] = remainingMotion(entryHeights, Math.min(t, e.splash));
    altitude = t >= e.splash ? 0 : height;
    const radius = earthRadius + altitude + 0.001;
    up = splash.clone().applyAxisAngle(trackPole, -remaining / earthRadius);
    point = up.clone().multiplyScalar(radius);
    forward = Y.clone().cross(up).normalize();
    const along = groundSpeed * radius / earthRadius;
    speed = t >= e.splash ? 0 : Math.hypot(along, down);
    if (t <= e.drogue) {
      // Keep the camera's east/up/south basis stable. The heat shield
      // follows the actual Earth-relative velocity, even when rewinding.
      const tangent = trackPole.clone().cross(up);
      entryDirection = new V(
        along * tangent.dot(forward),
        -down,
        along * tangent.dot(forward.clone().cross(up)),
      ).normalize();
    }
  }
  forward ??= Y.clone().cross(up).normalize();
  // Re-anchor the camera, sky and telemetry together. Preserve the other
  // vehicle in the new flight frame so switching targets never moves it.
  let eagle;
  const lunarCoordinates = (v) => ({
    latitude: Math.asin(v.dot(pole)),
    longitude: Math.atan2(v.dot(east), v.dot(face)),
  });
  if (columbia) {
    const radial = columbia.point.clone().sub(moon).normalize();
    columbia.lunarGeo = lunarCoordinates(radial);
    if (followColumbia && t < e.redock) {
      eagle = { point, altitude, lunarGeo: lunarCoordinates(up) };
      point = columbia.point;
      up = radial;
      forward = up.clone().cross(pole).normalize();
      altitude = columbia.altitude;
      speed = (1737.4 + altitude) * (columbia.angle - columbiaOrbit(t + 1).angle);
    }
  }
  const right = forward.clone().cross(up).normalize();
  if (columbia) {
    const delta = (eagle ?? columbia).point.clone().sub(point).multiplyScalar(1000);
    (eagle ?? columbia).offset = new V(delta.dot(forward), delta.dot(up), delta.dot(right));
  }
  // Express the surveyed site in the moving flight frame, including the
  // curvature and the change in local vertical during approach and ascent.
  let landingSite;
  if (local && !eagle && t >= e.pdi && t < e.insert) {
    const delta = landing.clone().multiplyScalar(1737.4)
      .addScaledVector(up, -1737.4 - altitude - .0035).multiplyScalar(1000);
    const project = (v) => new V(v.dot(forward), v.dot(up), v.dot(right));
    const west = landing.clone().cross(pole).normalize();
    landingSite = {
      offset: project(delta), up: project(landing), west: project(west),
    };
  }
  if (padOffset)
    padOffset.set(
      padOffset.dot(forward),
      padOffset.dot(up),
      padOffset.dot(right),
    );
  const geo = {
    latitude: Math.asin(point.y / point.length()),
    longitude: Math.atan2(-point.z, point.x),
    height: point.length() - 6371,
  };
  const lunarGeo = local ? lunarCoordinates(up) : null;
  const chute =
    M.smoothstep(t, e.mains - 12, e.mains + 7) -
    M.smoothstep(t, e.splash, e.splash + 8);
  // Leave room for the expanding plume above the replay controls.
  const stack = 1 - M.smoothstep(t, e.split, e.split + 15);
  const plumeView = M.smoothstep(t, 1, 16) * stack;
  // Keep both vehicles framed during close formation. Resume following
  // Eagle alone as the separation grows beyond the local scene.
  const gap = (eagle ?? columbia)?.offset.length() ?? 0;
  const formation = Math.min(50, gap * 2.7) * (1 - M.smoothstep(gap, 35, 250));
  const range =
    121 + formation +
    174 * stack +
    (86 + 55 * M.smoothstep(altitude, 0, 36)) * plumeView -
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
              ? eagle ? "Columbia" : "Eagle"
              : t < e.jettison
                ? "Docked"
                : "Columbia";
  return {
    geo,
    pos: {
      lunarMission: true,
      mission: apollo11,
      absent: t < e.pad || t > e.end,
      velocity: { x: 0, y: 0, z: 0 },
      flight: {
        t,
        e,
        point,
        moon,
        up,
        right,
        forward,
        range,
        plumeView,
        stage,
        altitude,
        speed,
        local,
        crawl,
        padOffset,
        lunarGeo,
        landingMotion: eagle ? null : landingMotion,
        eagle,
        landingSite,
        entryDirection,
        columbia,
        chute,
      },
    },
  };
}
