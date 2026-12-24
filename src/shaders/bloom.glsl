varying vec2 st;
uniform sampler2D lights;
uniform vec2 stepUV;
uniform vec3 emitter;
uniform float launchPower;

// Four bilinear taps at each scale soften the square mip footprints.
vec3 halo(vec2 p, float level) {
  vec2 d = .63 * exp2(level) * stepUV;
  return .25 * (textureLod(lights,p+d,level).rgb
              + textureLod(lights,p-d,level).rgb
              + textureLod(lights,p+vec2(d.x,-d.y),level).rgb
              + textureLod(lights,p+vec2(-d.x,d.y),level).rgb);
}

// Defocused internal reflections lie along the source / lens axis.
vec3 ghost(vec2 p, float scale, float level) {
  vec2 q = .5 + (p-.5) * scale;
  vec2 edge = min(q,1.-q);
  return halo(q,level) * smoothstep(0.,.09,min(edge.x,edge.y));
}

float iris(vec2 delta, float radius) {
  vec2 q=abs(delta)/radius;
  float d=max(max(q.x,q.y),.7071*(q.x+q.y));
  return .42*(1.-smoothstep(.52,1.1,d))+.58*exp(-abs(d-.87)*13.);
}

vec3 flare(vec3 core, float exposure) {
  vec2 uv=.5+.5*emitter.xy;
  float edge=max(abs(emitter.x),abs(emitter.y));
  if(emitter.z<=0. || edge>=1.) return vec3(0.);
  float energy=max(core.r,core.b);
  float intensity=emitter.z*smoothstep(.008,.38,energy)*(1.-smoothstep(.88,1.,edge));
  // Spread out the glare for wide shots. Ease off for a resolved source.
  intensity*=1.-.72*smoothstep(.23,.74,halo(uv,4.).r);
  vec2 scale=vec2(stepUV.y/stepUV.x,1.);
  vec2 p=(st-.5)*scale, s=(uv-.5)*scale, d=p-s;
  float r=length(d);
  vec3 tint=mix(vec3(1.,.66,.29),vec3(.47,.71,1.),smoothstep(-.05,.09,core.b-core.r));
  float line=exp(-abs(d.y)*300.-abs(d.x)*8.);
  float rays=pow(abs(cos(5.*atan(d.y,d.x)+.31)),32.)*exp(-r*23.);
  vec3 glare=tint*(.42*line+.17*rays+.28*exp(-r*13.));
  // Saturation spreads beyond the image of the bells, with a narrow
  // diffraction streak and a wider veil of light across the nearby smoke.
  float streakWidth=max(.003,stepUV.y);
  vec3 spill=vec3(1.,.90,.79)*exposure*(
      1.7*exp(-r*32.)+.32*exp(-r*10.)
      +.76*exp(-abs(d.y)/streakWidth-abs(d.x)*7.)+.48*rays);
  vec3 ghosts=vec3(.14,.055,.02)*iris(p-.61*s,.022)
            + vec3(.03,.11,.15)*iris(p+.48*s,.032)
            + vec3(.10,.04,.12)*iris(p+1.14*s,.067);
  return spill + intensity*(glare+ghosts*(1.+exposure)*smoothstep(.01,.17,length(s)));
}

void main() {
  vec3 tight = halo(st,.4);
  vec3 mid = halo(st,2.);
  vec3 wide = halo(st,3.65);
  vec3 veil = halo(st,5.);
  vec3 bloom = .19*tight + .34*mid + .48*wide + .49*veil;
  float exposure = 0.;
  vec3 core = vec3(0.);
  if (emitter.z > 0.) {
    core = halo(.5+.5*emitter.xy,1.);
    // Let the blurred highlights trace the actual plume, even when tilted.
    // Limit the extra scatter to the engine region and protect the core.
    vec2 delta = (st - (.5 + .5*emitter.xy))*vec2(stepUV.y/stepUV.x,1.);
    float local = emitter.z * (1.-smoothstep(.13,.46,length(delta)));
    bloom += local * (.38*mid + 1.05*wide + .65*veil);
    if (launchPower > 0.) {
      // Only drive the effect when bright exhaust reaches the camera.
      exposure = launchPower*smoothstep(.003,.075,max(core.r,core.b));
      exposure *= 1.-smoothstep(.85,1.,max(abs(emitter.x),abs(emitter.y)));
      bloom += exposure*local*(1.6*mid+2.4*wide+1.2*veil);
    }
  }

  // Horizontal diffraction has a much longer reach than the halo.
  vec3 streak = vec3(0.);
  for(int i=1;i<=10;i++) {
    float t=float(i);
    vec2 dx=vec2(t*(.5+.32*t)*stepUV.x,0.);
    float lod=.16*t;
    streak += (textureLod(lights,st+dx,lod).rgb
             + textureLod(lights,st-dx,lod).rgb)*(.024-.00155*t);
  }

  // Preserve structure inside resolved flames and the solar disc.
  vec3 light = (bloom+streak) / (1.+2.7*tight+1.6*wide);
  vec3 reflections = ghost(st,-1.8,3.5)*vec3(.13,.24,.31)
                   + ghost(st,-.79,4.6)*vec3(.26,.12,.07)
                   + ghost(st,2.9,3.9)*vec3(.08,.2,.16);
  light += reflections*smoothstep(.02,.24,length(st-.5));
  gl_FragColor=vec4(light+flare(core,exposure),1.);
}
