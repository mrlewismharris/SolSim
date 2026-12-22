// Integrate a moving density field through each expanding exhaust jet.
// Local coordinates are metres with positive Y pointing downstream.
uniform highp sampler3D turbulence;
uniform float seconds, nozzle, spread, reach, extent, seed, power, hydrogen;
varying vec3 entry, sight;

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
    float fade = (1.-smoothstep(.14,1.,age))*exp(-age*mix(2.3,.4,hydrogen));
    float cells = cos(p.y/nozzle*2.4 + eddy.x*2.) * exp(-age*9.);
    float density = concentration * fade * (1.+noise*2.4+cells*.12);
    float temp = clamp(1.-age*.63-radial*.83 + noise*.66 + cells*.048,0.,1.);
    float weight = max(0.,density)*stepSize/radius;
    depth += weight;
    heat += temp*weight;
  }
  float hot = heat/max(depth,.0001);
  float opacity = 1.-exp(-depth*power*mix(4.8,1.45,hydrogen));
  vec3 flame = mix(vec3(.8,.31,.15),vec3(1.,.63,.25),smoothstep(.12,.6,hot));
  // Incandescent core near the bells, cooling to orange in the shear layer.
  float core = smoothstep(.28,.82,hot)*sqrt(power);
  flame = mix(flame,vec3(1.,1.,.91),core);
  flame.r = min(1.,flame.r + .13*power);
  vec3 pale = mix(vec3(.42,.58,.92),vec3(.91,.95,1.),hot);
  gl_FragColor = vec4(mix(flame,pale,hydrogen),opacity);
}
