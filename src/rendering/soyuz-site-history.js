// Both the relief mesh and the ascent atlas cover the Energia complex.
// Work in geographic coordinates so the 10 m and 44 m tiles agree while
// they crossfade. Bounds traced on the two Sentinel mosaics (km).
export const soyuzSiteHistory = `
float soyuzCorridor(vec2 p, vec2 a, vec2 b) {
  vec2 d = b - a;
  return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.));
}
float soyuzGrain(vec2 xy) {
  vec3 v = fract(xy.xyx * vec3(.1031, .103, .0973));
  v += dot(v, v.yzx + 33.33);
  return fract((v.x + v.y) * v.z);
}
float soyuzSoil(vec2 xy) {
  vec2 a = floor(xy), f = fract(xy);
  f *= f * (3. - 2. * f);
  return mix(mix(soyuzGrain(a), soyuzGrain(a + vec2(1.,0.)), f.x),
             mix(soyuzGrain(a + vec2(0.,1.)), soyuzGrain(a + 1.), f.x), f.y) - .5;
}
vec3 soyuzSteppe(vec3 land, vec2 lonLat, sampler2D mosaic, vec2 coord, vec2 kmPerTile) {
  // Evaluate the gradients before the footprint test. The orbital atlas
  // and local relief do not use the same colour space or mip levels.
  vec2 dx = dFdx(coord), dy = dFdy(coord);
  if (any(greaterThan(abs(lonLat - vec2(63.18,46.03)),vec2(.18,.05)))) return land;
  vec2 p = (lonLat - vec2(63.,46.)) * vec2(77.5,111.2);
  // Yubileyniy runway and apron, Energia test stand and Proton Site 200.
  // The N1 pads at Site 110 and their assembly hall were already here.
  float air = soyuzCorridor(p, vec2(17.17,4.97), vec2(21.43,6.83));
  float apron = length(p - vec2(19.29,5.38));
  float stand = soyuzCorridor(p, vec2(23.45,.75), vec2(23.68,1.12));
  float proton = soyuzCorridor(p, vec2(2.41,4.34), vec2(2.95,4.));
  float cover = max(max(1. - smoothstep(.16,.59,air), 1. - smoothstep(.18,.61,apron)),
                    max(1. - smoothstep(.42,1.12,stand), 1. - smoothstep(.34,1.03,proton)));
  if (cover <= 0.) return land;
  // Carry over open steppe to the north at the same ground scale and
  // exposure. The small offset variation avoids repeating a field edge.
  // The land 2 km north of the runway is much brighter than the
  // airfield surroundings. Use the closer strip west of its centreline.
  bool strip = air < .59 || apron < .61;
  vec2 shift = strip ? vec2(-1.30,.60) : vec2(-.45,2.17);
  shift += .11 * vec2(sin(2.*p.y),cos(2.*p.x));
  vec3 soil = textureGrad(mosaic, coord + shift / kmPerTile, dx, dy).rgb;
  if (strip) soil *= vec3(.97,.96,.98);
  return mix(land, soil, cover);
}
`;
