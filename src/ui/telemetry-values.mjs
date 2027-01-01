import { distanceParts, speedPerSecondParts, surfaceSpeedParts, useSurfaceSpeed } from "./units.mjs";

const deg = 180 / Math.PI;

// Shared by the live readout and the video overlay. The Wright Flyer
// reconstruction reports metres and m/s. Other flight solutions use km.
export function telemetryValues({ pos, geo }, lunar) {
  const { flight, velocity } = pos;
  const precision = pos.wright || pos.spirit ? 5 : 2;
  const coordinate = (angle, positive, negative) =>
    [Math.abs(angle * deg).toFixed(precision) + "°", angle >= 0 ? positive : negative];
  return [
    pos.wright ? [(flight.wright.height / .3048).toFixed(1), "ft", "(" + flight.wright.height.toFixed(2) + " m)"]
      : pos.spirit ? [Math.round(flight.altitude / .0003048).toLocaleString("en-US"), "ft", "(" + Math.round(flight.altitude * 1000) + " m)"]
      : distanceParts(lunar ? geo.height : flight?.altitude ?? geo.height, 1),
    pos.sr71 || pos.spirit ? [(flight.speed / .00044704).toFixed(1), "mph", "(" + (flight.speed * 3600).toFixed(1) + " km/h)"]
      : pos.wright ? [(flight.wright.speed / .44704).toFixed(1), "mph", "(" + flight.wright.speed.toFixed(2) + " m/s)"]
      : useSurfaceSpeed(flight) ? surfaceSpeedParts(flight.speed)
      : speedPerSecondParts(flight?.speed ?? Math.hypot(velocity.x, velocity.y, velocity.z)),
    coordinate(geo.latitude, "N", "S"),
    coordinate(geo.longitude, "E", "W"),
  ];
}
