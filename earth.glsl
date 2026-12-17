varying vec2 screen;
uniform mat4 inv,cam;
uniform vec2 currentOrigin, previousOrigin;
uniform float currentColumns, previousColumns, tileMix;
uniform int currentLayer, previousLayer;
uniform sampler2D currentMap, previousMap, currentWater, previousWater;
uniform bool currentHasMask, previousHasMask;
uniform sampler2D dayMap,nightMap,clouds,moonMap,waterMap;
uniform vec3 eye,sun,moon;
uniform bool ground,clearSky;
uniform float moonRadius;
uniform sampler2D sunMap;
const float pi=3.14159265;
vec2 uv(vec3 n){
 return vec2(.5-atan(n.z,n.x)/(2.*pi),.5+asin(clamp(n.y,-1.,1.))/pi);
}
vec3 sky(vec3 ray){
 vec3 color=vec3(.007,.015,.035);
 float m=length(ray-moon);
 if(m<moonRadius){
  vec3 l=normalize(cross(moon,vec3(0,1,0)));
  vec3 q=(ray-moon)/moonRadius;
  vec3 n=q-moon*sqrt(max(0.,1.-dot(q,q)));
  color=texture2D(moonMap,uv(vec3(dot(n,l),dot(n,cross(l,moon)),dot(n,-moon)))).rgb*(.23+1.6*max(0.,dot(n,sun)));
 }
 float s=length(ray-sun);
 float aa=max(.00002,fwidth(s)*.6);
 if(m<moonRadius)return color;
 if(s<.00465+aa){
   vec3 tangent=normalize(cross(sun,vec3(0.,1.,0.)));
   vec3 q=(ray-sun)/.00465;
   float z=sqrt(max(0.,1.-dot(q,q)));
   vec3 disk=texture2D(sunMap,uv(vec3(dot(q,tangent),dot(q,cross(tangent,sun)),z))).rgb;
   color+=(disk*vec3(1.18,1.09,.94)+vec3(.12,.075,.025))*(.58+.57*z)*(1.-smoothstep(.00465-aa,.00465+aa,s));
 }
 return color;
}
// Surface-anchored patches of changing wave roughness. Fade before the
// wavelength drops below the pixel footprint to avoid glittering in motion.
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float waves(vec2 p){
 float weight=1.-smoothstep(.35,1.35,length(fwidth(p)));
 vec2 i=floor(p), f=fract(p);
 f=f*f*(3.-2.*f);
 float value=mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                 mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
 return (value-.5)*weight;
}
// A rough water surface reflects the solar disc across a distribution of wave slopes.
vec3 reflection(vec3 ray, vec3 n, float roughness, float ripple){
 float l=dot(n,sun), v=-dot(n,ray);
 if(l<=0.||v<=0.)return vec3(0.);
 vec3 halfDir=normalize(sun-ray);
 float nh=max(.01,dot(n,halfDir));
 float slope=(1.-nh*nh)/(nh*nh);
 float variance=roughness*roughness;
 float distribution=exp(-slope/variance)/(pi*variance*pow(nh,4.));
 float fresnel=.0204+.9796*pow(clamp(1.-dot(sun,halfDir),0.,1.),5.);
 float energy=distribution*fresnel*ripple/(4.*max(.12,v));
 vec3 tint=mix(vec3(1.,.52,.18),vec3(1.,.95,.82),smoothstep(0.,.38,l));
 return tint*(1.-exp(-energy*6.))*smoothstep(0.,.05,l);
}
struct Surface {
 vec3 land;
 vec3 lights;
 float water;
};

// Each atlas has its own origin and level. Sample both at the same physical
// location, even when a drag or zoom continues after a download completes.
Surface readSurface(Surface base,vec2 st,sampler2D imagery,sampler2D mask,
                    vec2 origin,float cols,int layer,bool hasMask){
 if(cols<1.)return base;
 vec2 tile=vec2(mod(st.x*cols-origin.x,cols),(1.-st.y)*cols*.5-origin.y)/4.;
 vec2 tc=vec2(tile.x,1.-tile.y);
 vec4 data=texture2D(imagery,tc);
 float edge=max(abs(tile.x-.5),abs(tile.y-.5));
 float weight=1.-smoothstep(.35,.5,edge);
 // A coarse mip softens the boundary of sparse or missing tiles.
 float coverage=textureLod(imagery,tc,6.).a;
 weight*=smoothstep(.5,1.,coverage);
 if(hasMask)base.water=mix(base.water,texture2D(mask,tc).a,weight);
 if(layer==1){
  base.lights=mix(base.lights,data.rgb*vec3(1.,.84,.62),weight*data.a);
 }else{
  if(layer==2)weight*=smoothstep(.02,.10,length(data.rgb));
  base.land=mix(base.land,data.rgb,weight*data.a);
 }
 return base;
}

vec3 planet(vec3 ray, float h, float b){
 vec3 n=normalize(eye+ray*(-b-sqrt(max(h,0.))));
 vec2 st=uv(n);
 // Keep texture derivatives continuous across the date line.
 st.x+=round(uv(normalize(eye)).x-st.x);
 float light=dot(n,sun);
 float day=smoothstep(-.13,.16,light);
 Surface base=Surface(texture2D(dayMap,st).rgb,texture2D(nightMap,st).rgb,texture2D(waterMap,st).r);
 Surface surface=readSurface(base,st,currentMap,currentWater,currentOrigin,currentColumns,currentLayer,currentHasMask);
 if(tileMix<1.){
  Surface old=readSurface(base,st,previousMap,previousWater,previousOrigin,previousColumns,previousLayer,previousHasMask);
  float blend=smoothstep(0.,1.,tileMix);
  surface.land=mix(old.land,surface.land,blend);
  surface.lights=mix(old.lights,surface.lights,blend);
  surface.water=mix(old.water,surface.water,blend);
 }
 vec3 tex=surface.land, lights=surface.lights;
 float water=surface.water;
 float cloud=texture2D(clouds,st).r;
 float fine=texture2D(clouds,st*vec2(7.,6.)+.23).r;
 float grain=texture2D(clouds,fract(st*43.)*.8+.1).r;
 cloud=clamp(cloud*(.8+.55*fine+.5*grain)+.09*fine,0.,1.);
 vec3 land=mix(tex*vec3(.88,1.04,1.2),vec3(1.),cloud)*(.56+.55*sqrt(max(0.,light)));
 vec3 cities=max(lights-vec3(.022,.028,.052),vec3(0.));
 vec3 night=cities*vec3(1.22,1.07,1.05)*(1.-.46*cloud)
            +vec3(.003,.005,.009)+cloud*vec3(.006,.009,.015);
 vec3 color=mix(night,land,day);
 vec2 km=6371.*vec2(n.x+.7*n.z,n.y-.6*n.z);
 vec2 wind=mat2(.86,.51,-.51,.86)*km;
 float swell=waves(wind*vec2(.08,.27))+.6*waves(wind*vec2(.22,1.1));
 float ripple=exp(.76*swell+.8*waves(wind*vec2(1.,4.)));
 color+=reflection(ray,n,.127+.025*swell,ripple)*smoothstep(.1,.9,water)*pow(1.-cloud,2.);
 float edge=pow(1.-max(0.,-dot(n,ray)),5.);
 vec3 haze=mix(vec3(.06,.36,.82),vec3(.35,.71,1.),day);
 color=mix(color,haze,.84*edge*mix(.045,1.,day));
 return color+vec3(.28,.44,.5)*pow(edge,5.)*mix(.045,1.,day);
}
void main(){
 vec3 ray=normalize(mat3(cam)*(inv*vec4(screen,1.,1.)).xyz);
 vec3 color=sky(ray);
 // Alpha controls how much of the stellar background this ray obscures.
 float opacity=length(ray-moon)<moonRadius || length(ray-sun)<.0049 ? 1. : 0.;
 if(clearSky){gl_FragColor=vec4(color,opacity);return;}
 vec3 up=normalize(eye);
 if(ground){
  float a=dot(ray,up);
  float day=smoothstep(-.2,.1,dot(sun,up));
  vec3 blue=mix(vec3(.69,.84,.96),vec3(.07,.36,.75),sqrt(max(0.,a)));
  color=mix(color,blue+color*.3,day)+vec3(.07,.14,.24)*exp(-abs(a)*6.);
  vec3 east=normalize(cross(vec3(0.,1.,0.),up)+vec3(0.,0.,.000001));
  float x=atan(dot(ray,east),dot(ray,cross(up,east)));
  float hills=.015*sin(12.*x)+.008*cos(39.*x)+.004*sin(134.*x)+.002*cos(356.*x)+.001*sin(830.*x);
  float ridge=.022+.013*cos(18.*x)+.006*sin(57.*x)+.5*hills;
  opacity=max(opacity,max(day,1.-smoothstep(max(ridge,hills+.009),.12,a)));
  if(a<ridge)color=vec3(.033,.062,.102)+day*vec3(.26,.33,.38);
  if(a<hills+.009)color=vec3(.021,.042,.066)+day*vec3(.12,.22,.27);
  if(a<hills*.45-.008)color=vec3(.014,.032,.051)+day*vec3(.06,.13,.15);
  if(a<-.019){
   float water=sin(a*780.+sin(x*65.)+sin(x*335.))*.014;
   color=vec3(.015,.04,.075)+day*(vec3(.09,.21,.3)+water+vec3(.22,.24,.26)*exp(8.*a));
   color+=reflection(ray,up,.16,clamp(.45+water*38.,.04,1.));
  }
 }else{
  float b=dot(eye,ray);
  float h=6371.*6371.-dot(eye,eye)+b*b;
  if(b<0.&&h>=0.){
   color=planet(ray,h,b);
   opacity=1.;
  }
  else if(b<0.){
   float alt=-h/12742.;
   opacity=max(opacity,exp(-alt/65.));
   float lit=smoothstep(-.14,.14,dot(normalize(eye-ray*b),sun));
   color+=mix(.045,1.,lit)*(vec3(.05,.32,.94)*exp(-alt/52.)+vec3(.38,.65,.8)*exp(-alt/13.)+vec3(.024,.085,.23)*exp(-alt/160.));
  }
 }
 gl_FragColor=vec4(color,opacity);
}

