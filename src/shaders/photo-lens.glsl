varying vec2 st;
uniform sampler2D source;
uniform highp sampler2D depthMap;
uniform vec2 focus, clip;
uniform float focusPower;
uniform bool orthographic;
uniform mat4 rayMatrix;
uniform vec4 earth;

// Inverse distance along the optical axis, with zero at infinity.
float diopters(vec2 uv) {
  float z = texture2D(depthMap, uv).r;
  if (z < 1.) {
    if (orthographic) return 1. / mix(clip.x, clip.y, z);
    return mix(1. / clip.x, 1. / clip.y, z);
  }
  // Earth is shaded on a full-screen quad with no depth writes. Intersect
  // that same sphere, converting its kilometres to the vehicle's metres.
  if (earth.w > 0.) {
    vec3 ray = (rayMatrix * vec4(uv * 2. - 1., 1., 1.)).xyz;
    float b = dot(earth.xyz, ray);
    float det = b * b - dot(ray, ray) * earth.w;
    if (b < 0. && det >= 0.) return .001 * (sqrt(det) - b) / earth.w;
  }
  return 0.;
}

float defocus() {
  // Encode signed defocus with colour. Scale relative to the nearer plane
  // to give the same controls useful travel for a close-up or a whole planet.
  float d = diopters(st), f = focusPower >= 0. ? focusPower : diopters(focus);
  return clamp(2.0 * (d - f) / max(max(d, f), 1.e-12), -1., 1.);
}

#ifdef PREFILTER
void main() {
  float coc = defocus();
  gl_FragColor = vec4(texture2D(source, st).rgb, .5 + .5 * coc);
}
#else
uniform sampler2D blurred;
uniform vec2 pixel;
uniform float radius, gain;

vec3 bokeh(vec3 sharp) {
  float coc = defocus();
  // Sample a golden-angle spiral through the aperture. Use coarser
  // levels for large apertures so the samples overlap even in a 4K photo.
  const int taps = 32;
  float lod = max(0., log2(radius / 7.));
  vec2 dir = vec2(1., 0.);
  vec4 foreground = vec4(0.), background = vec4(0.);
  for (int i = 0; i < taps; i++) {
    float d = (float(i) + .5) / float(taps);
    vec4 tap = textureLod(blurred, st + pixel * dir * radius * d, lod);
    float c = 2. * tap.a - 1.;
    // Weight each ring by its area. Gather a separate front layer so
    // defocused foreground edges spill onto the scenery behind them.
    vec4 lit = vec4(tap.rgb * tap.rgb, 1.) * d;
    float nearWeight = smoothstep(d - .14, d + .14, c) * smoothstep(.5, 2., c * radius);
    foreground += lit * nearWeight / max(.03, c * c);
    background += lit * smoothstep(d - .14, d + .14, max(coc, min(-c, -coc)));
    dir = mat2(-.737369, .675490, -.675490, -.737369) * dir;
  }
  vec3 farColor = mix(sharp, sqrt(background.rgb / max(.00001, background.a)),
                      smoothstep(.5, 2., abs(coc) * radius) * smoothstep(0., .2, background.a));
  vec3 nearColor = sqrt(foreground.rgb / max(.00001, foreground.a));
  return mix(farColor, nearColor, min(1., foreground.a * 2. / float(taps)));
}

void main() {
  vec3 color = texture2D(source, st).rgb;
  if (radius > 0.) color = bokeh(color);
  // The resolved canvas is sRGB. Apply photographic stops in linear light.
  vec3 linear = sRGBTransferEOTF(vec4(color, 1.)).rgb;
  gl_FragColor = sRGBTransferOETF(vec4(linear * gain, 1.));
}
#endif
