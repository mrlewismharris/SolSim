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
uniform float launchSky;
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

// Coverage controls the weather systems, noise shapes the individual clouds.
// All distances are in km. Mip levels follow the projected pixel footprint.
uniform highp sampler3D cloudNoise,lobeNoise,detailNoise;
uniform sampler2D weather;
uniform float weatherMix;
uniform float viewportHeight;
uniform bool cloudShadows;

// Mix neighbouring coverage into the local field before sculpting the
// cloud tops. Broad mips fill small breaks without covering clear regions.
float coverage(vec2 st){
 float local=0.;
 if(weatherMix<1.){
  float fine=textureLod(clouds,st,1.).r;
  float broad=textureLod(clouds,st,3.3).r;
  local=mix(fine,broad,.37)+.12*min(broad,1.-fine);
 }
 if(weatherMix<=0.)return local;
 float fine=textureLod(weather,st,.5).r;
 float broad=textureLod(weather,st,2.35).r;
 float recent=mix(fine,broad,.34);
 return mix(local,recent*mix(recent,1.,.20)*.94,weatherMix);
}
vec4 sampleNoise(highp sampler3D volume,vec3 p,float scale,float footprint){
 float lod=max(0.,log2(footprint/scale));
 return textureLod(volume,p/(64.*scale),lod);
}
vec3 eddy(vec3 p,float scale,float footprint){
 return sampleNoise(cloudNoise,p,scale,footprint).rgb-.5;
}
float lobe(vec3 p,float scale,float footprint){
 return sampleNoise(lobeNoise,p,scale,footprint).r-.48;
}
float detail(vec3 p,float scale,float footprint){
 return sampleNoise(detailNoise,p,scale,footprint).r-.5;
}
float shape(vec3 p,float footprint,float cover,float seed){
 // Below the lower edge of the noise blend, all octaves have zero weight.
 const float noiseStart=.005;
 if(cover<=noiseStart)return cover;
 // Bend the smaller lobes along the larger formations. A gently sheared
 // vertical profile keeps the base and crown of each bank connected.
 vec3 q=p+normalize(p)*(length(p)-6375.)*.42;
 // Give successive cloud generations different detail at the same coverage.
 q+=vec3(1.,.63,-.82)*seed;
 vec3 flow=eddy(q,27.,footprint);
 q+=flow*13.+eddy(q.zxy,5.4,footprint)*2.6;
 float lobes=.49*lobe(q,4.6,footprint)+.29*lobe(q.yzx,1.38,footprint)
           +.155*lobe(q.zxy,.42,footprint);
 float fringe=.19*detail(q,1.3,footprint)+.13*eddy(q.zxy,.46,footprint).g;
 if(footprint<.65)fringe+=(1.-smoothstep(.2,.65,footprint))*
     (.10*detail(q,.15,footprint)+.055*eddy(q.yzx,.043,footprint).b);
 float edge=1.-smoothstep(.32,.92,cover);
 return cover+smoothstep(noiseStart,.22,cover)*
   (.34*flow.x+lobes+fringe*(.25+.75*edge));
}
uniform highp sampler2D windMap;
uniform vec2 windSeeds;
uniform vec3 windPhase;
// Low, middle and high decks. Approximate centre height and thickness (km),
// and optical depth at full coverage. Thin cirrus transmits more sunlight.
const vec3 decks[3]=vec3[3](vec3(1.5,1.8,2.15),vec3(4.2,3.4,1.75),vec3(9.2,3.6,.88));
uniform vec3 layerOpacity;
vec2 gridUV(vec2 st,int layer){
 return vec2(st.x-.5+.5/360.,(181.*float(layer)+(1.-st.y)*180.+.5)/543.);
}
vec2 sampleField(vec3 p,float pixel,float seed,int layer,vec3 velocity){
 vec2 st=uv(normalize(p));
 float sat=coverage(st);
 float model=textureLod(windMap,gridUV(st,layer),0.).a;
 // Preserve the satellite detail while using GFS to separate overlapping decks.
 float c=sat*(.34+.54*model)+model*.26;
 if(c<.002)return vec2(0.);
 float f=shape(p,pixel,c,seed+float(layer)*127.);
 if(layer==2){
  // Smooth cirrus along the local upper wind. Use a short line filter
  // so direction changes do not warp the planet-wide coordinates.
  vec3 axis=velocity/max(1.,length(velocity));
  vec3 q=p+seed;
  float streak=0.;
  for(int i=-2;i<=2;i++)streak+=detail(q+axis*float(i)*2.,2.,pixel);
  f+=streak*.24*smoothstep(0.,.3,c);
 }
 return vec2(c,max(0.,mix(c,f,layer==2?.66:.84)));
}
vec2 movingField(vec3 p,float pixel,int layer){
 vec3 n=normalize(p);
 vec3 velocity=textureLod(windMap,gridUV(uv(n),layer),0.).xyz;
 velocity-=n*dot(velocity,n);
 float radius=length(p);
 vec2 a=vec2(0.);
 if(windPhase.z<1.)a=sampleField(normalize(p-velocity*windPhase.x)*radius,pixel,windSeeds.x,layer,velocity);
 if(windPhase.z<=0.)return a;
 vec2 b=sampleField(normalize(p-velocity*windPhase.y)*radius,pixel,windSeeds.y,layer,velocity);
 return mix(a,b,windPhase.z);
}
// Accumulate continuous optical depth instead of clipping opacity at a
// threshold. A diffuse veil connects the denser cores of each bank.
float opticalDepth(vec2 field,int layer){
 float f=field.y;
 return decks[layer].z*(.09*field.x+.14*f+1.07*f*f);
}
float shellDistance(float b,float altitude){
 float delta=altitude*(12742.+altitude);
 return delta/(sqrt(b*b+delta)+b);
}
float cloudShadow(vec3 n,float pixel){
 float light=dot(n,sun);
 if(!cloudShadows || light<=0.)return 0.;
 vec3 origin=n*6371.;
 float b=6371.*light;
 float transmission=1.;
 for(int layer=0;layer<3;layer++){
  if(layerOpacity[layer]<=0.)continue;
  vec3 deck=decks[layer];
  float start=shellDistance(b,deck.x-.5*deck.y);
  float span=shellDistance(b,deck.x+.5*deck.y)-start;
  float d=shellDistance(b,deck.x);
  vec2 field=movingField(origin+sun*d,max(pixel,d*.0093),layer);
  float depth=opticalDepth(field,layer)*min(3.,span/deck.y);
  transmission*=1.-layerOpacity[layer]*(1.-exp(-depth));
  if(transmission<.0067)break;
 }
 return smoothstep(0.,.085,light)*(1.-transmission);
}
float shellRoot(float h,float altitude){
 return sqrt(max(0.,h+altitude*(12742.+altitude)));
}
uniform sampler2D streets;
// Triplanar mapping keeps blocks anchored to the surface across the date line.
vec3 streetBand(vec3 p,vec3 w){
 return texture2D(streets,p.yz).rgb*w.x+
        texture2D(streets,p.zx).rgb*w.y+
        texture2D(streets,p.xy).rgb*w.z;
}
vec3 cityEmission(vec3 n,vec3 mask,float water,float pixel){
 vec3 p=n*6371.;
 vec3 w=pow(abs(n),vec3(8.));
 w/=dot(w,vec3(1.));
 float density=smoothstep(.015,.94,mask.r)*(1.-smoothstep(.12,.87,water));
 // Different scales represent individual lamps, blocks and whole districts.
 vec3 lamps=streetBand(p/24.,w);
 vec3 blocks=streetBand(p.zxy/103.,w.zxy);
 vec3 districts=streetBand(p.yzx/413.,w.yzx);
 float blockScale=smoothstep(.022,.19,pixel);
 float districtScale=smoothstep(.16,.85,pixel);
 vec3 pattern=mix(mix(lamps,blocks,blockScale),districts,districtScale);
 float network=waves(p.xy*.22+p.z*.12)+.55*waves(p.yz*1.3+p.x*.8);
 float built=smoothstep(.04,.98,density+.46*network+.7*(districts.r-.12));
 vec3 light=pattern*(.42+1.18*built)+.27*blocks+.18*districts;
 return density*(vec3(.019,.011,.006)+light*(.49+.80*built)*vec3(1.,.85,.79));
}
// Sample a wider footprint beneath higher clouds. Match the terrain atlas
// crossfade so the reflected glow also tracks imagery changes.
float atlasGlow(float base,vec2 st,sampler2D atlas,vec2 origin,float cols,int layer,float radius){
 if(layer!=1 || cols<1.)return base;
 vec2 tile=vec2(mod(st.x*cols-origin.x,cols),(1.-st.y)*cols*.5-origin.y)/4.;
 vec2 tc=vec2(tile.x,1.-tile.y);
 float edge=max(abs(tile.x-.5),abs(tile.y-.5));
 vec4 light=textureLod(atlas,tc,max(1.,log2(radius*cols*512./40030.)));
 return mix(base,light.r,(1.-smoothstep(.35,.5,edge))*smoothstep(.5,1.,light.a));
}
vec3 cityGlow(vec3 normal,float altitude){
 vec2 st=uv(normal);
 float radius=4.+altitude*2.6;
 float base=textureLod(nightMap,st,max(.5,log2(radius/4.9))).r;
 float glow=atlasGlow(base,st,currentMap,currentOrigin,currentColumns,currentLayer,radius);
 if(tileMix<1.){
  float old=atlasGlow(base,st,previousMap,previousOrigin,previousColumns,previousLayer,radius);
  glow=mix(old,glow,smoothstep(0.,1.,tileMix));
 }
 return vec3(1.,.56,.25)*max(0.,glow-.025)*(1.08/(1.+altitude*.22));
}

vec4 cloudLayer(vec3 ray,float b,float h,bool fromBelow){
 float trans=1.;
 vec3 scattering=vec3(0.);
 for(int j=0;j<3;j++){
  int layer=fromBelow?j:2-j;
  if(layerOpacity[layer]<=0. || trans<.012)continue;
  vec3 deck=decks[layer];
  float outer=shellRoot(h,deck.x+.5*deck.y);
  float inner=shellRoot(h,deck.x-.5*deck.y);
  float start=fromBelow?-b+inner:-b-outer;
  float span=outer-inner;
  float pixel=max(.001,start*2.*inv[1][1]/viewportHeight);
  float center=-b+(fromBelow?1.:-1.)*shellRoot(h,deck.x);
  if(center<0.)continue;
  vec3 p=eye+ray*center;
  vec2 field=movingField(p,pixel,layer);
  float depth=opticalDepth(field,layer)*min(2.,span/deck.y);
  if(depth<.0001)continue;
  float absorb=layerOpacity[layer]*(1.-exp(-depth))*smoothstep(0.,deck.y,center);
  vec3 normal=normalize(p);
  float light=dot(normal,sun);
  float daylight=smoothstep(-.10,.16,light);
  vec3 dark=vec3(.016,.025,.046)*(.75+.38*field.y);
  if(daylight<1.)dark+=cityGlow(normal,deck.x)*(.7+.3*field.y);
  // The second wind-advected field only affects direct illumination.
  // Keep both lighting models throughout twilight.
  vec3 color=dark;
  if(daylight>0.){
   vec3 tint=mix(vec3(1.,.54,.29),vec3(1.),smoothstep(-.035,.24,light));
   vec3 lit=tint*(.70+.32*sqrt(max(light,0.)));
   vec3 shade=vec3(.41,.51,.64)*(.65+.35*daylight);
   float slope=field.y-movingField(p+sun*3.,pixel,layer).y;
   float bright=clamp(.58+.32*field.y+1.05*slope+.055*float(layer)-(fromBelow?.29:0.),.08,1.);
   color=mix(dark,mix(shade,lit,bright),daylight);
  }
  scattering+=trans*absorb*color;
  trans*=1.-absorb;
  if(trans<.012)break;
 }
 return vec4(scattering/max(.00001,1.-trans),1.-trans);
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
 vec4 deck=cloudLayer(ray,b,h,false);
 float pixel=(-b-sqrt(h))*2.*inv[1][1]/viewportHeight;
 float shadow=deck.a>.999?0.:cloudShadow(n,pixel);
 // Keep diffuse skylight in shadow, with a slightly cooler tint.
 vec3 land=tex*vec3(.88,1.04,1.2)*(.56+.55*sqrt(max(0.,light)));
 land*=1.-vec3(.49,.44,.36)*shadow;
 vec3 cities=vec3(0.);
 if(day<1.)cities=cityEmission(n,lights,water,pixel);
 vec3 night=cities+vec3(.003,.005,.009);
 vec3 color=mix(night,land,day);
 vec2 km=6371.*vec2(n.x+.7*n.z,n.y-.6*n.z);
 vec2 wind=mat2(.86,.51,-.51,.86)*km;
 float swell=waves(wind*vec2(.08,.27))+.6*waves(wind*vec2(.22,1.1));
 float ripple=exp(.76*swell+.8*waves(wind*vec2(1.,4.)));
 color+=reflection(ray,n,.127+.025*swell,ripple)*smoothstep(.1,.9,water)*(1.-shadow);
 color=mix(color,deck.rgb,deck.a);
 color+=cities*(1.-day)*deck.a*(.13+.25*(1.-deck.a));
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
 vec4 background=vec4(color,opacity);
 float panorama=ground?1.:launchSky;
 vec4 localSky=vec4(0.);
 if(panorama>0.){
  float a=dot(ray,up);
  float day=smoothstep(-.2,.1,dot(sun,up));
  vec3 blue=mix(vec3(.69,.84,.96),vec3(.07,.36,.75),sqrt(max(0.,a)));
  color=mix(color,blue+color*.3,day)+vec3(.07,.14,.24)*exp(-abs(a)*6.);
  vec3 east=normalize(cross(vec3(0.,1.,0.),up)+vec3(0.,0.,.000001));
  float x=atan(dot(ray,east),dot(ray,cross(up,east)));
  float hills=.015*sin(12.*x)+.008*cos(39.*x)+.004*sin(134.*x)+.002*cos(356.*x)+.001*sin(830.*x);
  float ridge=.022+.013*cos(18.*x)+.006*sin(57.*x)+.5*hills;
  opacity=max(opacity,max(day,1.-smoothstep(max(ridge,hills+.009),.12,a)));
  if(a>=ridge){
   float b=dot(eye,ray);
   vec4 deck=cloudLayer(ray,b,6371.*6371.-dot(eye,eye)+b*b,true);
   float alpha=deck.a*smoothstep(.01,.15,a);
   color=mix(color,deck.rgb,alpha);
   opacity+=alpha*(1.-opacity);
  }
  // The ground panorama uses illustrative distances for hills and water.
  float shadow=0.;
  if(a<ridge){
   float range=a<-.019 ? .002/(-a) : (a<hills+.009 ? 3. : 10.);
   vec3 terrain=normalize(eye+ray*range);
   shadow=cloudShadow(terrain,range*2.*inv[1][1]/viewportHeight);
  }
  if(a<ridge)color=vec3(.033,.062,.102)+day*vec3(.26,.33,.38);
  if(a<hills+.009)color=vec3(.021,.042,.066)+day*vec3(.12,.22,.27);
  if(a<hills*.45-.008)color=vec3(.014,.032,.051)+day*vec3(.06,.13,.15);
  if(a<-.019){
   float water=sin(a*780.+sin(x*65.)+sin(x*335.))*.014;
   color=vec3(.015,.04,.075)+day*(vec3(.09,.21,.3)+water+vec3(.22,.24,.26)*exp(8.*a));
   color+=reflection(ray,up,.16,clamp(.45+water*38.,.04,1.))*(1.-shadow);
  }
  color*=1.-vec3(.49,.44,.36)*shadow;
  localSky=vec4(color,opacity);
  if(panorama>=1.){gl_FragColor=localSky;return;}
  color=background.rgb;
  opacity=background.a;
 }
 {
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
 gl_FragColor=mix(vec4(color,opacity),localSky,panorama);
}

