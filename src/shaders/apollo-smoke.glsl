uniform highp sampler3D turbulence;
uniform vec3 sunlight;
uniform vec4 engine;
varying vec3 fromJet;
varying vec2 st;
varying vec4 puff;
varying float clearance;

void main() {
  float radius = length(st);
  if (radius >= 1. || clearance < 0.) discard;
  // Warp the rim at several scales. Sample the same eddies for density
  // and light so the sun catches the folds as the cloud rolls over.
  vec3 q = vec3(st*2.65, puff.x);
  vec4 curl = texture(turbulence,q/32.)-.5;
  vec4 lobe = texture(turbulence,(q*2.5+curl.xyz*1.4)/32.)-.5;
  vec4 fold = texture(turbulence,(q*6.+lobe.yzw)/32.)-.5;
  vec4 fine = texture(turbulence,(q*16.+fold.xyz)/32.)-.5;
  float noise = dot(vec4(curl.z,lobe.y,fold.z,fine.w),vec4(.31,.18,.085,.05));
  float mass = .79-radius+noise;
  float vapour = smoothstep(.68,1.,puff.w);
  float edge = smoothstep(-.12,.16+vapour*.25,mass);
  float alpha = edge * (1.-smoothstep(.83,1.,radius)) * puff.y;
  if(alpha<.003) discard;

  vec2 xy = st + .56*curl.xy + .36*lobe.xz + .19*fold.xy + .11*fine.xy;
  vec3 normal = normalize(vec3(xy,sqrt(max(.04,.81-dot(xy,xy)))));
  float light = dot(normal,sunlight);
  // Skylight cools the shadows while sunlit steam stays nearly neutral.
  float sky = smoothstep(-.85,.92,normal.y);
  float lit = clamp(.14 + .43*sky + .46*light + noise*.68,0.,1.);
  vec3 shade = mix(vec3(.16,.18,.21),vec3(.49,.53,.58),puff.w);
  vec3 sunlit = mix(vec3(.76,.705,.65),vec3(1.,.99,.965),puff.w);
  vec3 color = mix(shade,sunlit,lit);
  color = mix(color,mix(vec3(.64,.71,.8),vec3(1.),lit),vapour);
  // Light scattered through the foreground bank follows the ascending
  // nozzles. Attenuate along the sightline and break it up at the rim.
  vec2 delta = fromJet.xy;
  delta.y *= .72;
  float scatter = exp(-abs(fromJet.z)*.015 - dot(delta,delta)*.00195);
  float rim = smoothstep(.12,.8,st.y);
  // Apollo 11 still KSC-69PC-442: amber under the billows, cream on the
  // lit folds. Preserve shadow detail even where the trench lights the smoke.
  float bounce = clamp(puff.z*(1.45-.9*st.y+noise),0.,1.);
  vec3 warm = mix(vec3(.72,.39,.19),vec3(1.,.87,.64),lit);
  color = mix(color,warm,bounce);
  // Direct transmission around the nozzles blooms through amber into white.
  float glow = engine.w*scatter*(1.-vapour)*max(0.,1.7+noise*2.5-.4*mass+1.2*rim);
  color += vec3(1.,.55,.23)*glow + vec3(.15,.29,.5)*glow*glow;
  gl_FragColor = vec4(color,alpha*smoothstep(0.,.18,clearance));
}
