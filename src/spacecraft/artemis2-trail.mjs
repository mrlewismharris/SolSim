import { MathUtils, Vector3 } from "three";
import { artemis2Orbit } from "./artemis2-orbit.js";
import { artemis2, events as e } from "./artemis2-events.mjs";

const { smoothstep: ramp, lerp } = MathUtils;

// Reconstruct the Earth-fixed centreline once, sampling at roughly equal
// distances. No dependence on the previous frame, even on a reverse seek.
function centreline(sample, end) {
  const track = [];
  let from = sample(0), distance = 0, next = 0;
  for (let t = .25; t <= end; t += .25) {
    const to = sample(t);
    const step = from.distanceTo(to) * 1000;
    for (; next < distance + step; next += 14) {
      const u = (next - distance) / step;
      track.push({ t: t - .25 * (1 - u), point: from.clone().lerp(to, u) });
    }
    distance += step;
    from = to;
  }
  return track;
}

// The two expanding exhaust columns merge behind the bright jets.
// Model only the most recent 1.6 km of the visible trail. Width,
// illumination and mixing with outside air are estimates from the film.
export function createBoosterTrail(
  sample = time => artemis2Orbit(new Date(artemis2.start + time * 1000)).pos.flight.point,
  cutoff = e.boosterCut, endTime = e.boosters,
) {
  const samples = centreline(sample, endTime);
  const delta = new Vector3();
  return ({ point, mount, t, altitude }, puff) => {
    let lo = 0, hi = samples.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (samples[mid].t < t) lo = mid + 1;
      else hi = mid;
    }
    for (let i = lo - 1; i >= 0 && i >= lo - 124; --i) {
      const emission = samples[i];
      const age = t - emission.t;
      delta.subVectors(emission.point, point).multiplyScalar(1000);
      const d = delta.length();
      if (d >= 1600) break;
      const start = ramp(d, 22, 99) * ramp(emission.t, 0, 4);
      const end = (1 - ramp(d, 1100, 1600)) * (1 - ramp(emission.t, cutoff - 5, endTime));
      const opacity = start * end;
      if (opacity < .002) continue;
      delta.add(mount.origin);
      const width = lerp(14, 25, ramp(altitude, 1, 32)) + Math.sqrt(d) * 1.04;
      const r = width * (1 + .14 * Math.sin(i * 2.4));
      const hot = (1 - ramp(d, 40, 170)) * .65;
      puff(delta.x, delta.y, delta.z, r, i * .711 + age * .32, .92 * opacity, hot, .89);
    }
  };
}
