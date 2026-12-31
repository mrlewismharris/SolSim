import { Vector3 as V } from "three";
import { geodeticToEcf } from "satellite.js";

const rad = Math.PI / 180, earth = 6371;
const pole = new V(0, 1, 0);
export const spin = 2 * Math.PI / 86164.0905;

// WGS84 distances per radian at the geodetic latitude, in metres.
export function metresPerRadian(lat) {
  const w = Math.sqrt(1 - .00669437999014 * Math.sin(lat) ** 2);
  return { north: 6335439.32729 / w ** 3, east: 6378137 * Math.cos(lat) / w };
}

// Propagation uses Z north. SolSim renders Y north and −Z east.
const world = v => new V(v.x, v.z, -v.y);
const normal = ({ latitude, longitude }) =>
  new V().setFromSphericalCoords(1, Math.PI / 2 - latitude, Math.PI / 2 + longitude);
const geoOf = (up, height) => ({
  latitude: Math.atan2(up.y, Math.hypot(up.x, up.z)), longitude: Math.atan2(-up.z, up.x), height,
});
export function heading(up, degrees) {
  const east = pole.clone().cross(up).normalize();
  return up.clone().cross(east).applyAxisAngle(up, -degrees * rad);
}

// US Standard Atmosphere 1976, table 1. Density in kg/m³ every 5 km.
// Interpolate log density to avoid discontinuous accelerations in entry.
const density = [
  1.225, .73643, .41351, .19476, .08891, .040084, .01841, .0084634,
  .0039957, .0019663, .0010269, .0005681, .00030968, .00016321,
  8.2829e-5, 3.9921e-5, 1.8458e-5, 8.2195e-6, 3.44e-6, 1.3873e-6,
  5.6044e-7, 2.3325e-7, 9.6734e-8, 4.2794e-8, 2.2199e-8,
];
export function air(h) {
  if (h >= 120) return 0;
  const u = Math.max(0, h / 5), i = Math.floor(u);
  return density[i] * (density[i + 1] / density[i]) ** (u - i);
}

// Acceleration in km/s², geocentric radius in km.
export function gravityJ2(p) {
  const r = p.length(), f = 1.5 * .00108262668 * (6378.137 / r) ** 2;
  const a = p.clone().multiplyScalar(1 + f * (1 - 5 * (p.z / r) ** 2));
  a.z += 2 * f * p.z;
  return a.multiplyScalar(-398600.4418 / r ** 3);
}

// Cache a short vector ephemeris once, independent of playback history.
// Shorter RK4 steps resolve the braking transient and peak drag. End a
// step at every thrust change so no sample straddles a change in slope.
export function advance({ t, p, v }, next, acceleration) {
  const h = next - t;
  const add = (x, y, dt) => x.clone().addScaledVector(y, dt);
  const a1 = acceleration(t, p, v);
  const v2 = add(v, a1, h / 2);
  const a2 = acceleration(t + h / 2, add(p, v, h / 2), v2);
  const v3 = add(v, a2, h / 2);
  const a3 = acceleration(t + h / 2, add(p, v2, h / 2), v3);
  const v4 = add(v, a3, h);
  const a4 = acceleration(next, add(p, v3, h), v4);
  const sum = (x, a, b, c, d) => add(x, a, h / 6)
    .addScaledVector(b, h / 3).addScaledVector(c, h / 3).addScaledVector(d, h / 6);
  return { t: next, p: sum(p, v, v2, v3, v4), v: sum(v, a1, a2, a3, a4) };
}

export function bracket(rows, t) {
  let a = 0, b = rows.length - 1;
  while (b > a + 1) {
    const mid = (a + b) >> 1;
    if (rows[mid].t <= t) a = mid;
    else b = mid;
  }
  const dt = rows[b].t - rows[a].t;
  return [rows[a], rows[b], dt, (t - rows[a].t) / dt];
}

export function interpolate(rows, t) {
  const [a, b, dt, u] = bracket(rows, t);
  return a.p.clone().lerp(b.p, u * u * (3 - 2 * u))
    .addScaledVector(a.v, dt * u * (1 - u) ** 2)
    .addScaledVector(b.v, -dt * u * u * (1 - u));
}

// Spherical logarithm in the local map frame. The vertical component
// stores altitude separately, not height above a flat tangent plane.
export function chart(latitude, longitude, bearing, orbitGeo) {
  const up = normal({ latitude: latitude * rad, longitude: longitude * rad });
  const along = heading(up, bearing), across = along.clone().cross(up);
  function local(geo) {
    const n = normal(geo), angle = up.angleTo(n);
    const scale = angle ? earth * angle / Math.sin(angle) : earth;
    return new V(n.dot(along) * scale, geo.height, n.dot(across) * scale);
  }
  function geography({ x, y, z }) {
    const angle = Math.hypot(x, z) / earth;
    const scale = angle ? Math.sin(angle) / (earth * angle) : 1 / earth;
    const n = up.clone().multiplyScalar(Math.cos(angle))
      .addScaledVector(along, scale * x).addScaledVector(across, scale * z);
    return geoOf(n, y);
  }
  function boundary(t) {
    const p = local(orbitGeo(t)), before = local(orbitGeo(t - .01));
    return { t, p, v: p.clone().sub(before).multiplyScalar(100) };
  }
  return { geography, boundary };
}

export const row = (t, x, y, z, vx, vy, vz, pitch) =>
  ({ t, p: new V(x, y, z), v: new V(vx, vy, vz), pitch });

export function earthState(t, at, theta, land, impulse = Infinity) {
  const geo = at(t), altitude = geo.height, up = normal(geo);
  const point = up.clone().multiplyScalar(earth + altitude);
  const physical = time => world(geodeticToEcf(at(time)));
  const geocentric = world(geodeticToEcf(geo));
  // Never average across liftoff, an impulsive change or touchdown.
  let motion = new V();
  if (t > 0 && t < land) {
    const left = Math.max(t - .01, t >= impulse ? impulse : 0);
    const right = Math.min(t + .01, t < impulse ? impulse : land);
    motion = physical(right).sub(physical(left)).divideScalar(right - left);
  }
  const rotation = pole.clone().cross(geocentric).multiplyScalar(spin);
  const inertial = motion.clone().add(rotation).applyAxisAngle(pole, theta);
  const velocity = new V(inertial.x, -inertial.z, inertial.y);
  return {
    geo, point, geocentric, altitude, up, motion, rotation, velocity,
    speed: motion.length(), inertialSpeed: velocity.length(),
  };
}
