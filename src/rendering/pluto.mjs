import { BaryState, CorrectLightTravel, GeoVector, HelioVector, MakeTime, Vector } from "astronomy-engine";
import samples from "../../data/pluto.json" with { type: "json" };

// Astronomy Engine integrates Pluto from the edge of its cache for every
// distant date. Outside that cache interpolate the same orbit sampled by
// scripts/pluto.mjs. Coordinates and tangents are J2000 equatorial AU.
export function plutoPosition(date) {
  const time = MakeTime(date);
  const offset = (Math.abs(time.tt) - samples.edge) / samples.interval;
  const rows = time.tt < 0 ? samples.past : samples.future;
  if (offset <= 0 || offset > rows.length - 1) return HelioVector("Pluto", time);

  const i = Math.min(Math.floor(offset), rows.length - 2);
  const a = rows[i], b = rows[i + 1];
  const t = offset - i, u = 1 - t;
  function cubic(k) {
    return ((1 + 2 * t) * u * u * a[k] + t * u * u * a[k + 3] +
            (1 + 2 * u) * t * t * b[k] - u * t * t * b[k + 3]) / samples.scale;
  }
  // Compute the Sun's faster barycentric motion at the actual instant.
  const sun = BaryState("Sun", time);
  return new Vector(cubic(0) - sun.x, cubic(1) - sun.y, cubic(2) - sun.z, time);
}

export function plutoFromEarth(date) {
  const time = MakeTime(date);
  if (Math.abs(time.tt) <= samples.edge) return GeoVector("Pluto", time, true);
  // Match GeoVector's aberration correction by backdating both bodies.
  const result = CorrectLightTravel(t => {
    const p = plutoPosition(t), earth = HelioVector("Earth", t);
    return new Vector(p.x - earth.x, p.y - earth.y, p.z - earth.z, t);
  }, time);
  result.t = time;
  return result;
}
