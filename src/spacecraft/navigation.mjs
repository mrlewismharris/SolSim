import { Vector3 as V, MathUtils } from "three";
import { MassProduct } from "astronomy-engine";

const pole = new V(0, 1, 0);
const gravityRatio = MassProduct("Moon") / MassProduct("Earth");

// Earth and the Moon are the two competing primaries on the transfer
// trajectories. Compare GM/r² at the craft, independently of camera cuts.
export function referenceBody({ flight }, parent) {
  if (parent) return parent;
  // Orion's flight-day logs use a fixed lunar sphere of influence.
  if (flight?.artemis) return flight.local ? "Moon" : "Earth";
  if (flight?.moon && flight.point.distanceToSquared(flight.moon) <
      gravityRatio * flight.point.lengthSq()) return "Moon";
  return "Earth";
}

// Express positions and model directions in the same rotating frame as
// each mission's ground track. SolSim uses +Y north and -Z east at 0°.
function moonFixed(vector, flight) {
  let axes = flight.axes;
  if (!axes) {
    // Apollo's reconstruction keeps the near side facing Earth.
    const face = flight.moon.clone().normalize().negate();
    const east = pole.clone().cross(face).normalize();
    axes = { face, east, pole: face.clone().cross(east) };
  }
  return new V(vector.dot(axes.face), vector.dot(axes.pole), -vector.dot(axes.east));
}
function position({ pos, geo }, body) {
  const f = pos.flight;
  if (f?.moon) return body === "Moon" ? moonFixed(f.point.clone().sub(f.moon), f) : f.point;
  return new V().setFromSphericalCoords(
    (pos.bodyRadius ?? 6371) + geo.height, Math.PI / 2 - geo.latitude, Math.PI / 2 + geo.longitude,
  );
}

export function directions(point, top, velocity) {
  const up = point.clone().normalize();
  const east = pole.clone().cross(up);
  if (east.lengthSq() < 1e-20) east.set(0, 0, -1);
  else east.normalize();
  const north = up.clone().cross(east);
  function angles(vector) {
    const x = vector.dot(east), y = vector.dot(north);
    const horizontal = Math.hypot(x, y);
    return {
      heading: horizontal < 1e-6 * vector.length() ? null
        : MathUtils.euclideanModulo(Math.atan2(x, y), 2 * Math.PI),
      pitch: Math.atan2(vector.dot(up), horizontal),
    };
  }
  return { top: angles(top), travel: velocity.lengthSq() > 1e-12 ? angles(velocity) : null };
}

// Differentiate the reconstructed path, including vertical motion and
// surface rotation. A fixed time step works while paused, seeking or playing
// backwards. Never take a difference across a change of tracked vehicle.
export function navigation(date, state, parent, sample) {
  const { pos } = state;
  const body = referenceBody(pos, parent);
  const point = position(state, body);
  const f = pos.flight;
  let top = f?.top ?? pos.top ?? point;
  if (body === "Moon" && f?.top) top = moonFixed(top, f);
  if (f?.surface?.velocity)
    return { body, ...directions(point, top, moonFixed(f.surface.velocity, f)) };
  // These missions supply Earth-fixed velocity directly. In particular,
  // avoid differencing across ejection or the returns to the rail.
  if (pos.sts31 || pos.soyuz || pos.vostok || pos.wright || pos.sr71 || pos.spirit) return { body, ...directions(point, top, f.motion) };
  // At the exact instant of contact a centred sample includes the last
  // fraction of a second of descent. Respect the mission's full stop.
  if (f?.speed === 0) return { body, ...directions(point, top, new V()) };
  function nearby(ms) {
    const next = sample(new Date(+date + ms));
    const other = next.pos.flight;
    if (!!f !== !!other || !!f?.booster !== !!other?.booster ||
        !!f?.eagle !== !!other?.eagle || !!f?.deployed !== !!other?.deployed) return point;
    return position(next, body);
  }
  const velocity = nearby(100).clone().sub(nearby(-100)).multiplyScalar(5);
  return { body, ...directions(point, top, velocity) };
}
