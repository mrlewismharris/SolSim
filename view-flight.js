import { MathUtils, Quaternion } from "three";

export function flightDuration() {
  return document.getElementById("animateView").checked
    ? document.getElementById("viewDuration").valueAsNumber
    : 0;
}

// Wall-clock time keeps View independent of paused or reversed simulation time.
export function departure({ camera, sky }) {
  const duration = flightDuration();
  return duration
    ? {
        duration,
        start: performance.now(),
        eye: sky.eye.value.clone(),
        rotation: camera.quaternion.clone(),
      }
    : null;
}
export function updateApproach(view, tracking) {
  const flight = view.departure;
  if (!flight) return;
  const t = (performance.now() - flight.start) / flight.duration;
  if (t >= 1 || tracking || !flightDuration()) {
    view.departure = null;
    return;
  }
  flight.remaining = 1 - MathUtils.smoothstep(t, 0, 1);
  flight.turn = 1 - MathUtils.smoothstep(t, 0, 0.48);
  return flight;
}
// Move along a curved approach outside the destination sphere and ease
// through large distance ratios without crossing the body's centre.
export function approachBody(offset, center, flight) {
  const delta = flight.eye.clone().sub(center);
  const end = offset.length();
  if (delta.length() < end) return;
  const start = delta.normalize();
  const direction = offset.clone().normalize();
  const arc = new Quaternion().setFromUnitVectors(direction, start);
  const distance = flight.eye.distanceTo(center);
  offset.applyQuaternion(new Quaternion().slerp(arc, flight.remaining));
  offset.multiplyScalar(Math.pow(distance / end, flight.remaining));
}
