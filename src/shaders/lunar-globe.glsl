varying vec2 screen;
uniform mat4 inv, cam;
uniform vec3 sun, lunarEye, lunarFace, lunarPole;
uniform float eyeHeight, detailMix, period;
uniform sampler2D moonMap, detailMap, reliefMap;
uniform vec2 groundOrigin;

const float radius = 1737.4;
const float pi = 3.14159265;

// Slopes are stored in metres per metre. Mip filtering smooths away
// subpixel rims before lighting, including when looking along the horizon.
vec3 relief(vec2 p) {
  vec3 s = texture2D(reliefMap, p).rgb * 255. - 128.;
  return s * vec3(1./320., 1./320., 1./255.);
}

void main() {
  vec3 ray = normalize(mat3(cam) * (inv * vec4(screen,1.,1.)).xyz);
  float b = dot(lunarEye,ray);
  // The CPU passes camera height separately to preserve sub-metre clearance.
  float c = eyeHeight * (2.*radius + eyeHeight);
  float h = b*b - c;
  if (b >= 0. || h < 0.) discard;
  float range = c / (-b + sqrt(h));
  vec3 n = normalize(lunarEye + ray*range);
  vec3 east = normalize(cross(lunarPole,lunarFace));
  vec3 pole = cross(lunarFace,east);
  vec2 st = vec2(atan(dot(n,east),dot(n,lunarFace))/(2.*pi),
                 asin(clamp(dot(n,pole),-1.,1.))/pi) + .5;
  // Unwrap around the eye rather than the prime meridian.
  float centre = atan(dot(lunarEye,east),dot(lunarEye,lunarFace))/(2.*pi)+.5;
  st.x += round(centre-st.x);
  vec3 base = mix(texture2D(moonMap,st).rgb,texture2D(detailMap,st).rgb,detailMix);

  // Work in surface metres west and north. Compute small angles relative
  // to the camera's subpoint to keep the ground still at walking height.
  vec3 up = normalize(lunarEye);
  vec3 west = normalize(cross(up,pole));
  vec3 north = cross(west,up);
  float dx = range * dot(ray,west);
  float dz = range * dot(ray,north);
  float y = dot(up,pole), latitudeCos = length(cross(up,pole));
  float planar = (radius+eyeHeight+range*dot(ray,up))*latitudeCos - dz*y;
  float bend = dx*dx / max(.00001,length(vec2(planar,dx))+planar);
  vec2 delta = vec2(atan(dx,planar),atan(dz-y*bend,radius+eyeHeight+range*dot(ray,up)+latitudeCos*bend));
  vec2 q = (groundOrigin + delta * (radius*1000.))/period;
  vec3 a = relief(q + vec2(.38,.15));
  vec3 b1 = relief(q*8. + vec2(.26,.91) + a.xy*.054);
  vec3 c1 = relief(q*64. + vec2(.31,.58));
  vec3 d = relief(q*512. + vec2(.76,.19));
  vec3 e = relief(q*4096. + vec2(.16,.43));
  vec3 soil = .22*a + .34*b1 + .52*c1 + .69*d + .78*e;

  vec3 w = normalize(cross(n,pole));
  vec3 normal = normalize(n + w * soil.x + cross(w,n) * soil.y);
  float elevation = dot(n,sun);
  float light = max(0.,dot(normal,sun));
  float day = smoothstep(-.035,.025,elevation);
  // Preserve mare/highland contrast. Near the surface the exposure
  // approaches the regolith material used by the landing-site geometry.
  vec3 orbital = base * (.12 + 1.55*sqrt(max(0.,elevation)));
  float close = 1.-smoothstep(5.,80.,range);
  vec3 rock = mix(base,vec3(.32,.315,.309),close*.68);
  vec3 color = rock * (.13 + day * (.68 + .72*sqrt(light)));
  color *= clamp(1. + .65*soil.z, .53, 1.34);
  gl_FragColor = vec4(mix(color,orbital,smoothstep(550.,3000.,eyeHeight)),1.);
}
