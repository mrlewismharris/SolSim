// Approximate vertical Rayleigh optical depths at 680, 550 and 440 nm.
// The shorter wavelengths scatter out of the beam first (lambda^-4).
const vec3 rayleighDepth = vec3(.046, .108, .264);
vec3 transmission(float columns) {
  return exp(-rayleighDepth * columns);
}

// A curved atmosphere has a finite grazing path (~38 vertical columns).
// Normalise to the zenith exposure already baked into the sky textures.
float extraAirMass(float elevation) {
  float h = max(0., elevation);
  return max(0., 2. / (h + sqrt(h*h + .0028)) - 1.);
}

vec3 scatteredLight(float elevation, float sunHeight, float cosine, float column) {
  // Single scattering with the Rayleigh phase function. Approximate the
  // incoming solar path at the middle of the scattering column.
  vec3 incident = transmission(.5 * column * extraAirMass(sunHeight + .02));
  vec3 scattered = 1. - transmission(column * (1. + extraAirMass(elevation)));
  float phase = .75 * (1. + cosine*cosine);
  return sqrt(incident * scattered * phase) * smoothstep(-.16, .08, sunHeight);
}

vec3 daySky(vec3 base, float elevation, float sunHeight, float cosine, float column) {
  float sunset = smoothstep(.3, 1., cosine) * (1. - smoothstep(0., .22, sunHeight));
  vec3 light = scatteredLight(elevation, sunHeight, cosine, column);
  return mix(base, light, column * mix(.52, .96, sunset));
}
