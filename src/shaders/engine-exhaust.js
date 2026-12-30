// Also used to bound the screen pixels copied for refraction.
export const heat = { cutoff: .005, full: .18, amplitude: .009, fine: .57 };

// The camera and PS-1's mirror sample the same moving shock and wake.
export const entrySphere = { centre: 2.42, radius: 1.94 };
export const plasmaField = /* glsl */ `
const vec3 sphereCentre = vec3(0.,${entrySphere.centre},0.);

float sphereShock(float h) {
  return sqrt(max(0., 2.34*2.34 - pow(max(0.,2.34-h),2.))) + h*.072;
}

vec3 plasmaEmission(vec3 p, float h, float r, float edge) {
  vec2 uv = p.xz/max(edge,.25);
  vec4 eddy = textureLod(turbulence, vec3(uv * 6., h*.54 - seconds*12.)/32.,0.) - .5;
  float fine = textureLod(turbulence, (vec3(uv * 19., h*1.3 - seconds*29.) + 2.*eddy.xyz)/32.,0.).x - .5;
  float noise = eddy.y + .55*fine;
  float gap = abs(r - edge + noise * (.09 + h*.11));
  float shock = exp(-gap*6. - h*.51);
  float wake = exp(-gap*1.9 - h*.2) * max(0.,.89 + noise*2.7);
  return shock * vec3(3.,1.48,.43) + wake * vec3(1.5,.25,.08);
}
`;

export default /* glsl */ `
// Integrate a moving density field through each expanding exhaust jet.
// Local coordinates are metres with positive Y pointing downstream.
uniform highp sampler3D turbulence;
uniform float seconds, nozzle, spread, reach, extent, seed, power;
uniform float ambient;
varying vec3 entry, sight;

#ifdef HEAT
uniform sampler2D frameCopy;
uniform mat4 projectionMatrix;
uniform float strength;

vec4 refraction(vec3 d, float path, float angularSize) {
  // Estimate the length and centre of the hot part of this sight line.
  // Feather the boundaries, including the ends when looking up the bells.
  float column = 0., moment = 0.;
  for (int i = 0; i < 6; i++) {
    float s = (float(i) + .5) * path / 6.;
    vec3 p = entry + s*d;
    float age = p.y / extent;
    float r = length(p.xz) / (nozzle*1.55 + p.y*spread);
    float density = (1.-smoothstep(.55,1.,r)) * smoothstep(0.,.19*nozzle,p.y)
                  * (1.-smoothstep(.27,1.,age));
    column += density;
    moment += s*density;
  }
  if (column < .001) discard;
  vec3 centre = entry + d*(moment/column);
  float mask = 1. - exp(-column*path/(6.*nozzle));
  // Large rolling eddies draw finer ripples downstream. Sample in the
  // moving engine frame, so looking around never drags the pattern along.
  vec3 q = centre / nozzle;
  vec3 eddy = textureLod(turbulence, (q*vec3(14.,8.,14.)
    - vec3(0.,12.,0.)*seconds)/32., 0.).xyz - .5;
  vec2 fine = textureLod(turbulence, (q*vec3(57.,32.,57.) + 3.*eddy
    - vec3(0.,26.,0.)*seconds)/32., 0.).xy - .5;
  vec2 size = vec2(textureSize(frameCopy, 0));
  float amplitude = ${heat.amplitude} * size.y * smoothstep(${heat.cutoff},${heat.full},angularSize);
  vec2 shift = (eddy.xy + ${heat.fine}*fine) * amplitude * strength * mask;
  vec2 uv = clamp(gl_FragCoord.xy + shift, vec2(.5), size-.5)/size;
  return vec4(texture2D(frameCopy, uv).rgb, mask);
}
#endif

#if defined(RAPTOR) || defined(MERLIN)
// Resolve short distinct streams at the bells, then a common shear
// layer for a dense cluster. Integrate premultiplied radiance through the
// volume so unlit gaps remain visible in views looking up the skirt.
vec4 clusterJet(vec3 d, float path) {
  float air = sqrt(ambient);
  float column = 0., veil = 0.;
  #if MERGED
    const int samples = 22;
    #ifdef MERLIN
    // The shorter RP-1 wake breaks into compact, fast-moving eddies.
    float rate = 53.;
    float scale = 8.;
    #else
    // T+24: a weak peak in downstream edge motion around 22 pixels per
    // 40 ms for an ~80 px projected stack. Use ~7 stack lengths/s for
    // visible texture travel. This isn't a gas velocity measurement.
    float rate = 48.;
    float scale = 18.;
    #endif
  #else
    const int samples = 10;
    float rate = 80.;
    float scale = 6.;
  #endif
  float ds = path / float(samples);
  for (int i=0; i<samples; i++) {
    vec3 p = entry + d*((float(i)+.5)*ds);
    float age = p.y/reach;
    float radius = 1.55*nozzle + spread*p.y;
    vec2 uv = p.xz/radius;
    // Integer phase velocities repeat exactly when the 32 s clock wraps.
    vec3 q = vec3(uv*3.6, p.y/scale - seconds*rate + seed);
    vec4 roll = textureLod(turbulence,q/32.,0.)-.5;
    vec3 fine = textureLod(turbulence,
        (q*3.+vec3(0.,0.,seconds*19.)+1.6*roll.xyz)/32.,0.).xyz-.5;
    float shear = smoothstep(.02,.8,age);
    float noise = roll.z + .45*fine.r;
    float radial = length(uv + (.06+.6*shear)*(roll.xy+.38*fine.xy));
    float edge = (1.-smoothstep(.74,1.,length(uv))) * ds/radius;
    float cells = cos(p.y/nozzle*1.55 + .42*noise)*air*exp(-age*7.);
    float width = .62 - .22*age - .053*cells + (.13+.48*shear)*noise;
    float hot = 1.-smoothstep(max(.0,width-.26),max(.03,width+.06),radial);
    float haze = exp(-abs(radial-width)*6.)*max(0.,1.+1.6*noise);
    #if MERGED && R7
      edge *= smoothstep(.024,.145,age);
    #elif MERGED
      edge *= smoothstep(0.,.05,age);
    #endif
    float fade = 1.-smoothstep(.26,1.,age);
    column += edge * hot * fade*fade * max(.0,1.+noise*.75+cells*.36);
    veil += edge * haze * fade * (.24+.76*shear);
  }
  #if MERGED
    float density = power*mix(.15,4.1,air);
  #else
    float density = power*mix(.76,2.12,air);
  #endif
  #if R7
    // Five overlapping wakes, each fed by four main chambers. Let the
    // jets develop individually before they merge. Through the engine
    // pit lens the long axial path can wash out all twenty nozzles.
    float axial = smoothstep(.72,.99,-d.y);
    #if MERGED
      density *= mix(.73, .34, air) * (1.-.7*axial);
    #else
      density *= 1.-.55*axial;
    #endif
  #endif
  float bright = 1.-exp(-column*density);
  float halo = 1.-exp(-veil*density*.49);
  #ifdef MERLIN
  // Dense incandescent core with a ragged amber, soot-rich shear layer.
  vec3 core = mix(vec3(1.,.28,.07),vec3(1.,.66,.25),air);
  vec3 fringe = vec3(1.,.32,.062);
  vec3 color = mix(core,vec3(1.,.995,.88),smoothstep(.19,.88,bright));
  #else
  vec3 core = mix(vec3(.58,.48,1.),vec3(1.,.62,.77),air);
  vec3 color = mix(core,vec3(1.,.985,1.),smoothstep(.24,.97,bright));
  vec3 fringe = mix(vec3(.47,.41,1.),vec3(1.,.64,.52),air);
  #endif
  return vec4(color*bright + fringe*halo*(1.-bright), bright + .58*halo*(1.-bright));
}
#endif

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
${plasmaField}

// A detached bow shock wraps around the heat shield before shearing into
// the wake. The capsule sits inside this volume, so stop at its near wall.
vec4 entryPlasma(vec3 d, float path) {
  vec3 light = vec3(0.);
  float exposure = power;
#ifdef REFLECTIVE_SHELL
  // End the foreground integral exactly at the mirror to avoid stepped
  // rings. Leave headroom for reflected light under this additive pass,
  // retaining the bright, long columns of gas at the limb.
  vec3 start = entry - sphereCentre;
  float along = -dot(start,d);
  float halfChord = sqrt(max(0.,along*along - dot(start,start) + nozzle*nozzle));
  if (halfChord > 0. && along > 0.) {
    path = min(path, along - halfChord);
    exposure *= mix(1.,.17,smoothstep(0.,.64,halfChord/nozzle));
  }
#endif
  float ds = path / 24.;
  for(int i = 0; i < 24; i++) {
    vec3 p = entry + d * ((float(i) + .5) * ds);
    float h = max(0.,p.y-.08);
    float r = length(p.xz);
#ifdef SPHERE_ENTRY
    // The shock wraps the leading hemisphere and opens into the wake.
    #ifndef REFLECTIVE_SHELL
      if (length(p - sphereCentre) < nozzle) break;
    #endif
    float edge = sphereShock(h);
#else
    if (p.y > .46 && r < 1.95 * (1. - (p.y - .46) * .29)) break;
    float edge = 2.24 * sqrt(max(0.,1. - pow(max(0.,1. - h/1.18),2.))) + h * .105;
#endif
    float fade = (1.-smoothstep(.78,.99,r/(nozzle*1.55+p.y*spread))) * smoothstep(0.,.1,p.y);
    light += fade * ds * plasmaEmission(p, h, r, edge)
        * (1.-smoothstep(.34,1.,h/reach));
  }
  return vec4(1. - exp(-light * exposure),1.);
}
#endif

void main() {
#ifdef HEAT
  // Skip cone intersection and ray integration when the shift is zero.
  float angularSize = nozzle * gl_FragCoord.w * projectionMatrix[1][1];
  if (angularSize <= ${heat.cutoff}) discard;
#endif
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

#ifdef HEAT
  gl_FragColor = refraction(d, distanceInGas, angularSize);
#elif defined(RAPTOR) || defined(MERLIN)
  gl_FragColor = clusterJet(d, distanceInGas);
#elif defined(VACUUM)
  gl_FragColor = vacuumJet(d, distanceInGas);
#elif defined(PLASMA)
  gl_FragColor = entryPlasma(d, distanceInGas);
#else
  // Kerosene boosters. Separate the opaque, incandescent particle core
  // from the optically thin, luminous gas around it. Approximate the
  // visible emission of the weakly ionized gas, not an ionization solver.
  float depth = 0., heat = 0., gas = 0., mixing = 0.;
  float air = sqrt(ambient);
  float expansion = power * (1. - air);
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
    vec4 fine = textureLod(turbulence, (q*2.8+vec3(0.,0.,flowTime*2.))/32., 0.)-.5;
    float agitation = smoothstep(0.,.32,age);
    float radial = length(crossSection+eddy.xy*(.08+.36*agitation));
    float noise = eddy.z*.75 + fine.r*.42;
    // Pressure mismatch produces stationary compression cells. Broaden
    // their spacing and lose contrast as the jet expands into thin air.
    float cells = cos(p.y/nozzle * mix(1.65,.58,expansion) + eddy.x*.8)
                * exp(-age*7.) * air;
    float width = .61-.29*age + noise*(.21+.57*agitation) - .08*cells;
    float concentration = 1.-smoothstep(.05,max(.14,width+.17),radial);
    float fade = (1.-smoothstep(.14,1.,age))*exp(-age*2.3)
               * (1.-smoothstep(.78,1.,length(crossSection)));
    float column = fade * stepSize / radius;
    float weight = concentration * column * max(0.,1.+noise*2.4+cells*.32);
    float temp = clamp(1.-age*.63-radial*.83 + noise*.66 + cells*.12,0.,1.);
    depth += weight;
    heat += temp*weight;

    // Shear stretches bright filaments off the nozzle lip. Air entrainment
    // adds a warm afterburning layer that fades as ambient pressure drops.
    float rim = radial - (.56 + .15*agitation + .13*eddy.w - .06*cells);
    float strands = max(0., .38 + eddy.w*2.2 + fine.g*1.9);
    float layer = column * strands * exp(-abs(rim)*mix(17.,7.,agitation));
    gas += layer * exp(-age*3.) * (1.+.46*cells);
    mixing += layer * agitation;
  }
  float hot = heat/max(depth,.0001);
  float opacity = 1.-exp(-depth*power*mix(5.,1.35,expansion));
  vec3 flame = mix(vec3(.8,.31,.15),vec3(1.,.63,.25),smoothstep(.12,.6,hot));
  // Incandescent core near the bells, cooling to orange in the shear layer.
  float core = smoothstep(.28,.82,hot)*sqrt(power);
  flame = mix(flame,vec3(1.,1.,.91),core);
  flame.r = min(1.,flame.r + .13*power);
  // Premultiplied light lets the translucent edge glow against the sky
  // without painting an opaque silhouette over the neighbouring jets.
  vec3 emission = vec3(1.,.72,.49)*gas*.49 + vec3(1.,.34,.08)*mixing*air*.91;
  emission = 1. - exp(-emission * power * power);
  // Bound the contribution of overlapping sheets in a cluster.
  float veil = emission.r * (1.-opacity);
  gl_FragColor = vec4(flame*opacity + emission*(1.-opacity), opacity + .69*veil);
#endif
}
`;
