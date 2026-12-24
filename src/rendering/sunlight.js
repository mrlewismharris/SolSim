// Angular distance of the Sun's centre above the spherical body's limb.
export function solarClearance(altitudeKm, zenithDotSun, radiusKm = 6371) {
  return (
    Math.asin(Math.min(1, Math.max(-1, zenithDotSun))) +
    Math.acos(radiusKm / (radiusKm + altitudeKm))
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

// At Earth the two discs are similar in size, so a straight limb would
// leave half the glare even in a total solar eclipse. Split their overlap
// at the common chord and subtract the two circular segments.
export function uneclipsedSun(separation, moonRadius, sunRadius = 0.00465) {
  if (separation >= moonRadius + sunRadius) return 1;
  if (separation <= Math.abs(moonRadius - sunRadius))
    return Math.max(0, 1 - (moonRadius / sunRadius) ** 2);
  const chord = (separation ** 2 + sunRadius ** 2 - moonRadius ** 2) / (2 * separation);
  const crescent = visibleSun(chord, sunRadius)
    - visibleSun(chord - separation, moonRadius) * (moonRadius / sunRadius) ** 2;
  return Math.min(1, Math.max(0, crescent));
}
