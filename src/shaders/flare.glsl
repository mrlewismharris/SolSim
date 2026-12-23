varying vec2 screen;
uniform vec2 source;
uniform float aspect,strength,radius,warmth;
uniform sampler2D obstruction;
uniform bool masked;

// Soft iris reflections on the line through the optical centre.
vec3 ghost(vec2 p,float offset,float size,vec3 tint){
 vec2 q=(p-source*offset)/size;
 float angle=atan(q.y,q.x);
 float d=length(q)*cos(mod(angle+.392699,.785398)-.392699);
 vec3 r=vec3(d)+vec3(-.021,0.,.021);
 vec3 rim=exp(-abs(r-.92)*24.);
 return tint*(.38*rim+.62*(1.-smoothstep(vec3(.77),vec3(1.05),r)));
}

void main(){
 vec2 p=screen*vec2(aspect,1.);
 vec2 delta=p-source;
 float d=length(delta);
 float angle=atan(delta.y,delta.x);
 float light=strength;
 // Normalize the disc's area in the 32x32 visibility mask.
 if(masked)light*=min(1.,textureLod(obstruction,vec2(.5),5.).r*1.27324);
 vec3 tint=mix(vec3(1.,.91,.74),vec3(1.,.42,.12),warmth);
 float r=max(0.,d-radius);
 float glow=.17*exp(-r*2.6)+.52*exp(-r*12.)+1.3*exp(-r*58.);
 float blades=pow(abs(cos(angle*5.+.36)),26.);
 float rays=blades*.55*exp(-r*8.)+pow(blades,6.)*.45*exp(-r*3.6);
 float streak=exp(-abs(delta.y)*340.-abs(delta.x)*2.7);
 vec3 color=tint*(glow+rays+.28*streak);
 color+=vec3(.17,.3,.55)*exp(-abs(d-.27)*80.)*.14;
 vec3 ghosts=ghost(p,.58,.054,vec3(.024,.075,.093))
  +ghost(p,.34,.13,vec3(.057,.026,.013))
  +ghost(p,-.29,.042,vec3(.092,.044,.026))
  +ghost(p,-.54,.082,vec3(.022,.068,.057))
  +ghost(p,-.91,.18,vec3(.057,.035,.096))
  +ghost(p,-1.36,.33,vec3(.057,.022,.014));
 color+=ghosts*smoothstep(0.,.45,length(source));
 // Suppress internal glare when the photosphere is resolved.
 float exposure=smoothstep(.06,.42,radius);
 color*=mix(1.,.19*smoothstep(radius-.015,radius+.025,d),exposure);
 gl_FragColor=vec4(color*light,1.);
}
