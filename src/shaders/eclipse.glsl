struct MoonShadow {
  vec3 offset;
  float umbra, penumbra, air;
};
uniform MoonShadow eclipse;

vec3 eclipseLight(vec3 n, vec3 sunDirection) {
  if (eclipse.penumbra <= 0.) return vec3(1.);
  vec3 across = n - sunDirection * dot(n, sunDirection);
  float d = length(eclipse.offset + across);
  if (d >= eclipse.penumbra) return vec3(1.);
  // The extended solar disc makes a soft penumbra. Past the tip of
  // the umbra, the parent covers only part of the Sun even on axis.
  float direct = smoothstep(abs(eclipse.umbra), eclipse.penumbra, d);
  if (eclipse.umbra < 0.) {
    float ratio = (eclipse.penumbra + eclipse.umbra) / (eclipse.penumbra - eclipse.umbra);
    direct = 1. - (1. - direct) * ratio * ratio;
  }
  // Refracted light crosses more dense air deeper in the shadow. Use an
  // illustrative exposure to retain mare and crater detail during totality.
  float depth = 1. - clamp(d / max(.001, eclipse.umbra), 0., 1.);
  vec3 copper = transmission((16. + 20.*depth) * eclipse.air);
  float totality = smoothstep(-1., 1., eclipse.umbra - length(eclipse.offset));
  vec3 indirect = vec3(.018) + copper * mix(.66, 1.32, totality) * min(eclipse.air, 1.);
  // A small exposed crescent of the Sun quickly overwhelms the refracted
  // glow. Combine intensities before returning to display space.
  float exposed = direct / (.25 + .75 * direct);
  return sqrt(mix(indirect * indirect, vec3(1.), exposed));
}
