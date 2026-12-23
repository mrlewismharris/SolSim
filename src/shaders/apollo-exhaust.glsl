// Integrate a moving density field through each expanding exhaust jet.
// Local coordinates are metres with positive Y pointing downstream.
uniform highp sampler3D turbulence;
uniform float seconds, nozzle, spread, reach, extent, seed, power;
varying vec3 entry, sight;

#ifdef VACUUM
uniform vec3 fringe;
uniform float brightness;

// Integrate radiance, not just the silhouette. A narrow incandescent stream
// sits inside a faster-expanding, progressively more transparent mantle.
vec4 vacuumJet(vec3 d, float path) {
  vec3 light = vec3(0.);
  float phase = seconds * 12.;
  float ds = path / 18.;
  for (int i = 0; i < 18; i++) {
    vec3 p = entry + d * ((float(i) + .5) * ds);
    float age = p.y / reach;
    float h = p.y / nozzle;
    float r = 1.55 * nozzle + p.y * spread;
    vec2 uv = p.xz / r;
    // Coordinates follow diverging streamlines. The axial frequencies are
    // integer cycles per 32 s so even multi-day seeks retain sub-frame detail.
    vec3 q = vec3(uv * 4.6, h * .39 - phase + seed);
    vec4 swirl = textureLod(turbulence, q / 32., 0.) - .5;
    vec3 strand = textureLod(turbulence,
      (vec3(uv * 19., h * .82 - seconds * 21. + seed) + 2.3 * swirl.xyz) / 32., 0.).xyz - .5;
    float shear = smoothstep(.0, .25, age);
    vec2 wind = (swirl.xy + .31 * strand.xy) * (.085 + .38 * shear);
    float radial = length(uv + wind);
    float noise = swirl.z * .94 + strand.z * .53 + swirl.w * .28;
    float rim = .6 + .11 * shear + noise * (.07 + .29 * shear);
    float edge = 1. - smoothstep(.74, .99, length(uv));
    float cloud = 1. - smoothstep(.06, rim + .18, radial);
    float thread = max(0., .94 + noise * (1.2 + 2.26 * shear));
    float core = exp(-radial * radial * (7. + 16. * shear) - 5.1 * age);
    // Thin, feathered streamers peel away from the nozzle lip.
    float band = radial - (.55 - .16 * age + .085 * noise);
    float lip = exp(-abs(band) * 36. - 4.8 * age);
    float streak = smoothstep(.12, .49, strand.x + swirl.w * .64)
                 * exp(-abs(radial - .34) * 6. - age * 1.9);
    float falloff = edge * (1. - smoothstep(.23, 1., age)) * ds / r;
    vec3 mantle = mix(fringe, vec3(.94,.95,1.), .26 * exp(-3. * age));
    light += falloff * thread * (mantle * (1.24 * cloud * exp(-1.68 * age) + 1.85 * streak + 1.74 * lip)
      + vec3(1.,.98,.94) * (2.05 * core + .6 * lip));
  }
  // Compress the core locally, retaining coloured detail through the tail.
  vec3 emission = vec3(1.) - exp(-light * power * brightness);
  return vec4(emission, 1.);
}
#endif

#ifdef PLASMA
// A detached bow shock wraps around the heat shield before shearing into
// the wake. The capsule sits inside this volume, so stop at its near wall.
vec4 entryPlasma(vec3 d, float path) {
  vec3 light = vec3(0.);
  float ds = path / 24.;
  for(int i = 0; i < 24; i++) {
    vec3 p = entry + d * ((float(i) + .5) * ds);
    float h = max(0.,p.y-.08);
    float r = length(p.xz);
    if (p.y > .46 && r < 1.95 * (1. - (p.y - .46) * .29)) break;
    float edge = 2.24 * sqrt(max(0.,1. - pow(max(0.,1. - h/1.18),2.))) + h * .105;
    vec2 uv = p.xz/max(edge,.25);
    vec4 eddy = textureLod(turbulence, vec3(uv * 6., h*.54 - seconds*12.)/32.,0.) - .5;
    float fine = textureLod(turbulence, (vec3(uv * 19., h*1.3 - seconds*29.) + 2.*eddy.xyz)/32.,0.).x - .5;
    float noise = eddy.y + .55*fine;
    float gap = abs(r - edge + noise * (.09 + h*.11));
    float shock = exp(-gap*6. - h*.51);
    float wake = exp(-gap*1.9 - h*.2) * max(0.,.89 + noise*2.7);
    float fade = (1.-smoothstep(.78,.99,r/(nozzle*1.55+p.y*spread))) * smoothstep(0.,.1,p.y);
    light += fade * ds * (shock * vec3(3.,1.48,.43) + wake * vec3(1.5,.25,.08))
        * (1.-smoothstep(.34,1.,h/reach));
  }
  return vec4(1. - exp(-light * power),1.);
}
#endif

void main() {
  vec3 d = normalize(sight);
  float r = nozzle * 1.55 + entry.y * spread;
  float dr = d.y * spread;
  // Exit the enclosing cone or one of its two end planes, whichever
  // comes first. The entrance can itself be on an end plane.
  float a = dot(d.xz,d.xz) - dr*dr;
  float b = dot(entry.xz,d.xz) - r*dr;
  float c = min(0., dot(entry.xz,entry.xz) - r*r);
  float distanceInGas = (d.y > 0. ? extent-entry.y : entry.y) / max(abs(d.y), 0.0001);
  float disc = b*b-a*c;
  if (disc > 0. && (a > 0.00001 || b > 0.)) {
    float root = sqrt(disc);
    float side = b > 0. ? -c/(b+root) : (root-b)/a;
    distanceInGas = min(distanceInGas,side);
  }
  if (distanceInGas <= 0.) discard;

#ifdef VACUUM
  gl_FragColor = vacuumJet(d, distanceInGas);
#elif defined(PLASMA)
  gl_FragColor = entryPlasma(d, distanceInGas);
#else
  float depth = 0., heat = 0.;
  float stepSize = distanceInGas / 12.;
  // Advect both turbulence scales together, independently of burn timing.
  float flowTime = seconds * 2.5;
  float flow = flowTime * 6.5 + seed;
  for (int i=0; i<12; i++) {
    vec3 p = entry + d*((float(i)+0.5)*stepSize);
    float age = p.y/reach;
    float radius = nozzle*1.55 + p.y*spread;
    vec2 crossSection = p.xz/radius;
    // Stretch eddies along the flow. The finer octave trails the main
    // flow so the strands shear and break apart downstream.
    vec3 q = vec3(crossSection*3.6, p.y/nozzle*.072-flow);
    vec4 eddy = textureLod(turbulence, q/32., 0.)-.5;
    float fine = textureLod(turbulence, (q*2.8+vec3(0.,0.,flowTime*2.))/32., 0.).r-.5;
    float agitation = smoothstep(0.,.32,age);
    float radial = length(crossSection+eddy.xy*(.08+.36*agitation));
    float noise = eddy.z*.75 + fine*.42;
    float width = .61-.28*age + noise*(.21+.57*agitation);
    float concentration = 1.-smoothstep(.05,max(.14,width+.17),radial);
    float fade = (1.-smoothstep(.14,1.,age))*exp(-age*2.3);
    float cells = cos(p.y/nozzle*2.4 + eddy.x*2.) * exp(-age*9.);
    float density = concentration * fade * (1.+noise*2.4+cells*.12);
    float temp = clamp(1.-age*.63-radial*.83 + noise*.66 + cells*.048,0.,1.);
    float weight = max(0.,density)*stepSize/radius;
    depth += weight;
    heat += temp*weight;
  }
  float hot = heat/max(depth,.0001);
  float opacity = 1.-exp(-depth*power*4.8);
  vec3 flame = mix(vec3(.8,.31,.15),vec3(1.,.63,.25),smoothstep(.12,.6,hot));
  // Incandescent core near the bells, cooling to orange in the shear layer.
  float core = smoothstep(.28,.82,hot)*sqrt(power);
  flame = mix(flame,vec3(1.,1.,.91),core);
  flame.r = min(1.,flame.r + .13*power);
  gl_FragColor = vec4(flame,opacity);
#endif
}
