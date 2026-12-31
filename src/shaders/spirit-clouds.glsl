// Local east, up and south. Project cloud detail in metres so a turn
// changes the line of sight without dragging the cloud deck round with it.
uniform sampler2D grain;
uniform vec2 drift;
uniform vec3 horizon, sun, moon;
uniform float day, twilight, cover, mist, bank, height;
varying vec3 ray;

float clouds(vec2 p) {
  mat2 twist = mat2(1.64,-1.23,1.23,1.64);
  float sum = 0., weight = .515;
  for(int i=0;i<6;i++) {
    sum += texture2D(grain,p/256.).r*weight;
    weight *= .5;
    p = twist*p;
  }
  return sum;
}

void main() {
  vec3 d = normalize(ray);
  float a = max(d.y,0.);
  float glow = max(0.,dot(d,sun));
  float low = exp(-a*6.);
  float edge = exp(-a*18.);
  float stars = smoothstep(.976,1.,texture2D(grain, d.xz/(1.+a)*2.).r);
  vec3 night = vec3(.002,.005,.016)+stars*.58;
  vec3 dusk = vec3(.085,.105,.25)*exp(-a*2.) + vec3(.012,.024,.066);
  vec3 blue = mix(vec3(.04,.17,.4),vec3(.34,.56,.82),sqrt(low));
  vec3 color = mix(mix(night,dusk,twilight),blue,day);
  color = mix(color,horizon,edge);
  vec3 gold = mix(vec3(1.,.39,.12),vec3(1.,.96,.84),smoothstep(0.,.29,sun.y));
  color += gold*(.56*pow(glow,8.)*low+.27*pow(glow,60.)+.9*pow(glow,640.))*twilight;
  color += gold*4.*smoothstep(.99998,.999994,glow);
  float lunar = max(0.,dot(d,moon));
  vec3 disc = (d-lunar*moon)/.00452;
  vec3 normal = disc-moon*sqrt(max(0.,1.-dot(disc,disc)));
  float phase = smoothstep(-.08,.08,dot(normal,sun));
  color += (1.-day)*vec3(.46,.58,.82)*(.064*pow(lunar,82.)+phase*smoothstep(.999984,.999993,lunar));

  // A lower stratus layer hides the sea after Newfoundland. Light the
  // visible crests from the difference between two neighbouring samples.
  #ifdef STRATUS
    vec2 p = (drift + ray.xz)*.0023;
    // Offset successive contours along the sightline. The low sun
    // catches the upper ridges while the troughs stay in blue shadow.
    p += .24*d.xz*clouds(p*.47);
    float visibility = 1.-smoothstep(6000.,24000.,length(ray.xz));
  #else
    vec2 p = (drift + (4100.-height)*d.xz/max(.03,a))*.00055;
    float visibility = smoothstep(.015,.16,a);
  #endif
  float n = clouds(p);
  float light = clamp(.48 + 3.*(n-clouds(p+sun.xz*.27)),0.,1.);
  vec3 cloud = mix(vec3(.012,.021,.042),vec3(.45,.52,.595),day);
  cloud += (light*.49+pow(glow,8.)*.16)*gold*twilight;
  cloud += vec3(.13,.14,.24)*light*(1.-day)*twilight;
  #ifdef STRATUS
    float crest = smoothstep(.14,.82,n+.22*(light-.5));
    vec3 shadow = mix(vec3(.011,.021,.048),vec3(.14,.19,.29),twilight);
    cloud = mix(shadow,cloud+.1*twilight,crest);
    cloud = mix(cloud,horizon,mist);
    gl_FragColor = vec4(mix(horizon,cloud,visibility),bank*visibility);
  #else
    float density = smoothstep(.49,.65,n+.39*(cover-.31));
    color = mix(color,cloud,density*visibility);
    gl_FragColor = vec4(mix(color,horizon,mist),1.);
  #endif
  #include <colorspace_fragment>
}
