import { distance } from "./units.mjs";

// The orbit solver measures clearance at the feet, whereas the scene
// origin follows the spacecraft centre several metres above the ground.
export function lunarReadout(flight) {
  if (!flight?.lunarGeo) return null;
  const { latitude, longitude } = flight.lunarGeo;
  const km = Math.max(0, flight.altitude);
  const angle = (value, positive, negative) =>
    ((Math.abs(value) * 180) / Math.PI).toFixed(5) +
    "° " +
    (value < 0 ? negative : positive);
  return {
    altitude: km < 1 ? (km * 1000).toFixed(1) + " m" : distance(km, 2),
    latitude: angle(latitude, "N", "S"),
    longitude: angle(longitude, "E", "W"),
  };
}
