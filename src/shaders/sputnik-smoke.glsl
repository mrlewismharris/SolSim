uniform highp sampler3D turbulence;
uniform vec3 sunlight;
uniform vec4 engine;
varying vec3 fromJet;
varying vec2 st;
varying vec4 puff;
varying float clearance;

void main() {
  float r=length(st);
  if (r>1. || clearance<0.) discard;
  vec3 p=vec3(st*2.7,puff.x);
  vec4 a=texture(turbulence,p/32.)-.5;
  vec4 b=texture(turbulence,(p*2.8+1.6*a.xyz)/32.)-.5;
  vec4 c=texture(turbulence,(p*7.4+b.xyz)/32.)-.5;
  vec4 d=texture(turbulence,(p*17.+c.xyz)/32.)-.5;
  float noise=dot(vec4(a.x,b.w,c.z,d.y),vec4(.35,.22,.13,.065));
  float depth=.72-r+noise;
  float alpha=puff.y*smoothstep(-.15,.22,depth)*(1.-smoothstep(.77,1.,r));
  if(alpha<.002) discard;
  vec2 curve=st+a.yz*.59+b.xy*.38+c.xy*.23+d.xz*.11;
  vec3 n=normalize(vec3(curve,sqrt(max(.015,.87-dot(curve,curve)))));
  // In the shadow of the gantries, light from the plume reaches the
  // underside of the tumbling exhaust before it reaches the upper curls.
  float diffuse=clamp(.46+.48*dot(n,sunlight)+noise,0.,1.);
  vec3 color=mix(vec3(.043,.055,.094),vec3(.29,.345,.42),diffuse);
  color*=mix(.78,1.64,puff.w);
  float hot=clamp(puff.z*(1.-n.y*.72+noise),0.,1.);
  color=mix(color,mix(vec3(.56,.215,.058),vec3(1.,.78,.47),diffuse),hot);
  float scatter=exp(-dot(fromJet.xy,fromJet.xy)*.0019-abs(fromJet.z)*.027);
  float direct=engine.w*scatter*max(0.,1.25+noise-depth*.47);
  color+=vec3(1.,.51,.2)*direct+vec3(.03,.14,.36)*direct*direct;
  gl_FragColor=vec4(color,alpha*smoothstep(0.,.2,clearance));
}
