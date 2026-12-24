uniform bool auroraEnabled;
uniform float auroraTime;

// WMM2025 centred dipole, 80.79 N, 72.76 W in the Earth-fixed frame.
// Reuse the periodic cloud volume so the Earth pass needs no extra samplers.
const vec3 magneticNorth = vec3(.04743583, .98710835, .15286254);
const vec3 magneticEast = normalize(vec3(.15286254, 0., -.04743583));
const vec3 magneticSide = cross(magneticNorth, magneticEast);

// Smooth the interpolation inside each voxel so folds have rounded crests.
vec4 auroraFlow(vec3 uvw) {
  vec3 cell = uvw * 64. - .5;
  vec3 f = fract(cell);
  return textureLod(cloudNoise,(floor(cell)+f*f*(3.-2.*f)+.5)/64.,0.);
}

vec3 auroraSegment(vec3 start, vec3 ray, float span) {
  vec3 end = start + span * ray;
  // Bound the two polar caps and the night side before sampling the volume.
  if (span <= 0. || max(abs(dot(start,magneticNorth)),abs(dot(end,magneticNorth))) < 5580.
      || min(dot(start,sun),dot(end,sun)) > -260.) return vec3(0.);

  vec2 sunPlane = vec2(dot(sun,magneticEast),dot(sun,magneticSide));
  float stride = max(6., span / 80.);
  vec3 radiance = vec3(0.);
  // Fixed screen-space jitter breaks up slicing on grazing lines of sight.
  float offset = .35 + .3 * hash(gl_FragCoord.xy);
  float pixel = length(start-eye) * 2. * inv[1][1] / viewportHeight;
  float transverse = length(cross(ray,magneticNorth)) * stride;
  float lod = log2(max(1.,max(pixel,transverse)/5.));
  for (int i=0; i<80; i++) {
    float t = (float(i) + offset) * stride;
    if (t>=span) break;
    vec3 p = start + ray * t;
    float h = length(p) - 6371.;
    float night = smoothstep(.04,.29,-dot(p,sun)/6500.);
    if (night<=0.) continue;

    // Follow tilted field lines. The oval expands towards the equator
    // around magnetic midnight. Warp it in the polar plane to avoid seams.
    vec2 q = vec2(dot(p,magneticEast),dot(p,magneticSide));
    q *= 1. - (h-110.) * .000228;
    q += 245. * sunPlane;
    if (dot(p,magneticNorth)<0.) q.x = -q.x;
    float radius = length(q);
    if (abs(radius-2240.) > 760.) continue;
    vec2 tangent = vec2(-q.y,q.x) / radius;
    vec4 broad = auroraFlow(vec3(q/24000.,auroraTime));
    vec2 fold = q + (broad.xy-.5)*410.;
    vec4 curl = auroraFlow(vec3(fold/6500.,auroraTime*3.));
    fold += (curl.xy-.5)*98.;
    vec4 fine = textureLod(cloudNoise,vec3(fold/1800.,auroraTime*8.),max(0.,lod-2.));
    float d = length(fold) - 2240. + (fine.r-.5)*13.;
    // A bright narrow sheet, a broken parallel arc and diffuse emission.
    vec3 dist = vec3(d, d-135.-100.*curl.z, d+135.+160.*broad.w);
    vec3 width = vec3(15.,11.,24.) + stride*.28;
    vec3 arcs = exp2(-dist*dist/(width*width));
    float sheet = dot(arcs,vec3(1.,.85*smoothstep(.3,.72,broad.z),.6*smoothstep(.4,.85,curl.w)));
    float halo = exp2(-d*d/28000.);
    if (sheet + halo < .002) continue;

    // Rapidly varying light along the curtain produces elongated rays.
    vec2 streak = fold + tangent * (fine.z-.5)*16.;
    float filament = textureLod(cloudNoise,vec3(streak/320.,auroraTime*16.),lod).r;
    float energy = (.24+1.25*broad.z) * (.22+1.35*curl.w);
    float strands = (.26+fine.y*1.2) * (.32+filament*filament*2.6);
    float base = 96. + 19.*curl.y + 5.*fine.z;
    float z = h-base;
    float green = smoothstep(-4.,7.,z)*exp(-max(0.,z-7.)/(21.+27.*fine.y));
    float red = smoothstep(32.,102.,z)*(1.-smoothstep(110.,198.,z));
    float violet = exp2(-z*z/46.)*smoothstep(.45,.9,energy);
    vec3 light = vec3(.115,1.,.39)*green + vec3(.36,.05,.27)*violet
               + vec3(.15,.022,.06)*red;
    radiance += night * energy * (sheet*strands + .032*halo) * light;
  }
  return radiance * stride;
}

vec3 polarLights(vec3 ray) {
  // Integrate only the visible parts of the 90–320 km shell. When the
  // ray clears Earth it can cross both the near and far sides of the oval.
  float b = dot(eye,ray);
  vec3 closest = eye - ray*b;
  float r2 = dot(closest,closest);
  if (r2>=6691.*6691.) return vec3(0.);
  float outer = sqrt(6691.*6691.-r2);
  float front = max(b,-outer);
  if (front>=outer) return vec3(0.);
  float inner = sqrt(max(0.,6461.*6461.-r2));
  vec3 sum = vec3(0.);
  if (front < -inner)
    sum = auroraSegment(closest+ray*front,ray,-inner-front);
  if (r2>6371.*6371. || b>=0.) {
    float back = max(inner,front);
    sum += auroraSegment(closest+ray*back,ray,outer-back);
  }
  return 1.-exp(-sum*.024);
}
