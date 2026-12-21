// Angular distance of the Sun's centre above the spherical Earth limb.
export function solarClearance(altitudeKm, zenithDotSun) {
  return (
    Math.asin(Math.min(1, Math.max(-1, zenithDotSun))) +
    Math.acos(6371 / (6371 + altitudeKm))
  );
}

// Visible circular segment of the Sun. The Earth's limb is practically
// straight across the half-degree solar disc at station altitude.
export function visibleSun(clearance, radius = 0.00465) {
  const t = clearance / radius;
  if (t <= -1) return 0;
  if (t >= 1) return 1;
  return (Math.acos(-t) + t * Math.sqrt(1 - t * t)) / Math.PI;
}
