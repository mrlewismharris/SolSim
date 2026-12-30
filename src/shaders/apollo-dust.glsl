// Fine grains leave the impact zone in shallow, radial fans. Sample the
// direction as a vector so no seam appears when the camera circles Eagle.
uniform highp sampler3D turbulence;
uniform float seconds, strength, clearance, layer;
varying vec2 ground;
void main() {
  float r = length(ground);
  if (r >= 22.) discard;
  vec2 direction = ground / max(.01, r);
  float flight = r - seconds * 23.;
  vec3 bands = texture(turbulence, vec3(direction * 8., flight * .2 + layer * 7.)/32.).xyz;
  vec3 grains = texture(turbulence, vec3(direction * 37. + bands.xy, flight * .8)/32.).xyz;
  float fan = .13 + .65 * bands.x + .52 * grains.x;
  float rays = smoothstep(.32, 1.08, fan);
  float start = .42 + min(5., clearance * .21);
  float density = smoothstep(start * .24, start + .5, r)
                * (1. - smoothstep(3. + bands.z * 6., 22., r));
  float scatter = strength * density * (.1 + .9 * rays);
  vec3 dust = mix(vec3(.46,.44,.42), vec3(.93,.88,.79), grains.y);
  gl_FragColor = vec4(dust, scatter * mix(.48,.23,layer));
}
