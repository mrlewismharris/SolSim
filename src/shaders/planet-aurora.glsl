struct Aurora {
  vec3 tint;
  vec3 axis;
  float oval;
  float height;
};
uniform Aurora aurora;
uniform highp sampler3D auroraNoise;
uniform bool auroraEnabled, crustal, nightOnly;
uniform float auroraTime;

// Sample in body-fixed coordinates. Integer offsets through the periodic
// noise volume keep the animation continuous across playback clock wraps.
vec3 emissionAt(vec3 p, vec3 toSun) {
  float night = smoothstep(-.05,.38,-dot(p,toSun));
  float radius = length(cross(p,aurora.axis));
  float offset = radius - aurora.oval;
  bool diffuse = aurora.oval == 0.;
  if (!diffuse && abs(offset) > .16) return vec3(0.);
  if (diffuse && night == 0.) return vec3(0.);

  vec3 drift = vec3(0.,0.,auroraTime);
  vec4 broad = textureLod(auroraNoise,p*.12 + drift,0.);
  vec3 warp = p + .058*(broad.xyz-.5);
  vec4 fold = textureLod(auroraNoise,warp*.52 + 3.*drift,0.);
  float activity = smoothstep(.25,.82,broad.w*.75 + fold.y*.25);
  if (diffuse) {
    // Venus has patchy nightside emission. On Mars concentrate brighter
    // patches over the magnetised southern highlands, with a diffuse veil.
    float strength = .19;
    if (crustal) {
      float highlands = smoothstep(.56,.96,dot(p,vec3(-.707,-.707,0.)));
      strength = .084 + .48*highlands;
    }
    return aurora.tint * strength * night * activity*activity * (.25 + fold.x);
  }

  float d = offset + .08*(broad.x-.5) + .019*(fold.z-.5);
  if (aurora.height == 0.)
    return aurora.tint * .54 * activity * exp2(-d*d/.004) * (.32 + .68*night);

  // Broken secondary arc, a broad halo and fine strands along the field.
  vec3 delta = vec3(d, d-.024-.014*fold.y, d) / vec3(.006,.004,.036);
  vec3 arc = exp2(-delta*delta);
  float strand = textureLod(auroraNoise,warp*2.8 + 10.*drift,0.).x;
  float sheet = (arc.x + .8*arc.y*activity) * (.4 + 1.35*strand);
  vec3 colour = mix(aurora.tint,vec3(1.),.28*arc.x);
  float visibility = mix(nightOnly ? 0. : .42, 1., night);
  return colour * visibility * (.34 + activity) * (sheet + .16*arc.z);
}

// Both the sky and orbital views integrate the same layer, from opposite
// ends. Limit limb brightening where the ray runs along a curtain.
vec3 curtain(vec3 start, vec3 dir, float span, vec3 toSun) {
  // A linear segment that never reaches either polar cap can be skipped.
  vec3 end = start + dir * span;
  if (aurora.oval > 0.) {
    float limit = aurora.oval + .16;
    float pole = max(abs(dot(start,aurora.axis)),abs(dot(end,aurora.axis)));
    if (pole*pole < 1.-limit*limit) return vec3(0.);
  } else if (min(dot(start,toSun),dot(end,toSun)) > .06) return vec3(0.);
  vec3 sum = vec3(0.);
  for (int i=0; i<8; ++i) {
    vec3 p = start + dir * (span*(float(i)+.5)/8.);
    float h = (length(p)-1.)/aurora.height;
    float weight = smoothstep(.06,.34,h)*(1.-smoothstep(.42,1.,h));
    sum += weight * emissionAt(normalize(p),toSun);
  }
  return 1.-exp(-sum * (.35*min(3.,span/aurora.height)));
}
