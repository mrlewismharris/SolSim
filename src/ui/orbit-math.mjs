// Two-body teaching models. Distances in km, times in s and speeds in km/s.
// Use the same spherical radii and gravitational parameters as the renderer
// and spacecraft orbits. Ignore drag, moons and other perturbations.
export const earthRadius = 6371;
const earthMu = 398600.44;
const jupiterRadius = 71492;
const jupiterMu = 126686534;
const jupiterSpeed = 13.06;

export function earthOrbit(perigee, apogee) {
  const a = earthRadius + (perigee + apogee) / 2;
  const e = (apogee - perigee) / (2 * a);
  const b = a * Math.sqrt(1 - e * e);
  return { a, b, e, period: 2 * Math.PI * Math.sqrt(a ** 3 / earthMu) };
}

// Solve Kepler's equation so equal slider intervals represent equal times.
// Coordinates are relative to Earth's centre, with perigee on the +x axis.
export function orbitPoint({ a, b, e }, fraction) {
  const mean = 2 * Math.PI * fraction;
  let anomaly = mean;
  for (let i = 0; i < 8; i++)
    anomaly -= (anomaly - e * Math.sin(anomaly) - mean) / (1 - e * Math.cos(anomaly));
  const x = a * (Math.cos(anomaly) - e);
  const y = b * Math.sin(anomaly);
  const radius = Math.hypot(x, y);
  const speed = Math.sqrt(earthMu * (2 / radius - 1 / a));
  return { x, y, altitude: radius - earthRadius, speed };
}

// Hyperbolic flyby with the incoming excess velocity along +y relative to
// Jupiter. Jupiter moves along +x relative to the Sun. Turning towards +x
// increases heliocentric speed. Reflecting the pass reverses the exchange.
// https://science.nasa.gov/learn/basics-of-space-flight/primer/
// https://orbital-mechanics.space/the-orbit-equation/hyperbolic-trajectories/
export function jupiterFlyby(behind, radii, speed) {
  const e = 1 + radii * jupiterRadius * speed ** 2 / jupiterMu;
  const turn = 2 * Math.asin(1 / e);
  const sign = behind ? 1 : -1;
  const before = Math.hypot(jupiterSpeed, speed);
  const after = Math.hypot(jupiterSpeed + sign * speed * Math.sin(turn), speed * Math.cos(turn));

  // Position at true anomaly v in Jupiter radii, with the planet at the origin.
  function position(v) {
    const r = radii * (1 + e) / (1 + e * Math.cos(v));
    const angle = v + turn / 2;
    return [-sign * r * Math.cos(angle), r * Math.sin(angle)];
  }
  return { e, turn, before, after, position };
}
