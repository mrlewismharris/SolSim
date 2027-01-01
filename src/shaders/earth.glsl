varying vec2 screen;
uniform mat4 inv,cam;
uniform vec2 currentOrigin, previousOrigin;
uniform vec2 currentEyeTile, previousEyeTile;
uniform vec2 currentInset, previousInset;
uniform vec3 groundOrigin;
uniform vec2 coastEye;
uniform float currentColumns, previousColumns, tileMix;
uniform int currentLayer, previousLayer;
uniform sampler2D currentMap, previousMap, currentWater, previousWater;
uniform bool currentHasMask, previousHasMask;
uniform sampler2D dayMap,nightMap,clouds,moonMap,waterMap;
uniform vec3 eye,sun,moon,lunarEye,lunarFace,lunarPole;
uniform bool ground,clearSky,nearMoon,auroraLesson,lunarLesson;
uniform float earthHeight;
uniform float launchSky,nightExposure,coastWeight;
uniform bool coastalLaunch,capeReady,texas,baikonur,soyuzWinter,pacific,pressForeground;
uniform sampler2D surfaceDetail;
uniform float moonRadius,airColumn;
uniform vec2 solarDisc;
uniform sampler2D sunMap;
const float pi=3.14159265;
vec2 uv(vec3 n){
 return vec2(.5-atan(n.z,n.x)/(2.*pi),.5+asin(clamp(n.y,-1.,1.))/pi);
}
vec3 sky(vec3 ray){
 vec3 color=vec3(.007,.015,.035);
 float m=length(lunarEye)>0.?10.:length(ray-moon);
 if(m<moonRadius){
  vec3 n;
  if(lunarLesson){
   // Closest approach in lunar radii avoids subtracting two large ranges.
   vec3 q=(ray*dot(ray,moon)-moon)/moonRadius;
   n=normalize(q-ray*sqrt(max(0.,1.-dot(q,q))));
   vec3 east=cross(lunarPole,lunarFace);
   vec3 local=vec3(dot(n,lunarFace),dot(n,lunarPole),-dot(n,east));
   // Lommel-Seeliger scattering preserves mare contrast at full Moon.
   float light=max(0.,dot(n,sun));
   float shade=.09+1.98*light/max(.025,light+max(0.,dot(n,-ray)));
   color=texture2D(moonMap,uv(local)).rgb*shade;
  }else{
   vec3 l=normalize(cross(moon,vec3(0,1,0)));
   vec3 q=(ray-moon)/moonRadius;
   n=q-moon*sqrt(max(0.,1.-dot(q,q)));
   color=texture2D(moonMap,uv(vec3(dot(n,l),dot(n,cross(l,moon)),dot(n,-moon)))).rgb*(.23+1.6*max(0.,dot(n,sun)));
  }
  color*=eclipseLight(n,sun);
 }
 float s=length(ray-sun);
 float aa=max(.00002,fwidth(s)*.6);
 if(m<moonRadius)return color*(1.-.86*solarDisc.y);
 if(solarDisc.y>0. && m<moonRadius*4.){
   // Streamers radiate from the Sun, occluded by the near edge of the Moon.
   vec3 east=normalize(cross(sun,vec3(0.,1.,0.)));
   float a=atan(dot(ray,cross(east,sun)),dot(ray,east));
   float h=m/moonRadius-1.;
   float rays=.7+.16*sin(a*9.+sin(a*6.))+.09*sin(a*33.)+.05*cos(a*91.);
   float corona=.76*exp(-55.*h)+rays*(.59*exp(-8.*h)+.23*exp(-2.6*h));
   color+=vec3(.87,.94,1.)*corona*solarDisc.y;
 }
 if(s<solarDisc.x+aa){
   vec3 tangent=normalize(cross(sun,vec3(0.,1.,0.)));
   vec3 q=(ray-sun)/solarDisc.x;
   float z=sqrt(max(0.,1.-dot(q,q)));
   vec3 disk=texture2D(sunMap,uv(vec3(dot(q,tangent),dot(q,cross(tangent,sun)),z))).rgb;
   color+=(disk*vec3(1.18,1.09,.94)+vec3(.12,.075,.025))*(.58+.57*z)*(1.-smoothstep(solarDisc.x-aa,solarDisc.x+aa,s));
 }
 return color;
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
 float aerial;
};

// Each atlas has its own origin and level. Sample both at the same physical
// location, even when a drag or zoom continues after a download completes.
Surface readSurface(Surface base,vec2 st,sampler2D imagery,sampler2D mask,
                    vec2 origin,float cols,int layer,bool hasMask,
                    vec2 eyeTile,vec2 insetCenter,bool localAtlas,vec3 delta){
 if(cols<1.)return base;
 vec2 tile;
 if(localAtlas){
  vec2 offset=vec2(delta.x,layer==3?delta.z:delta.y);
  tile=(eyeTile+offset*cols)/4.;
 }else{
  float v=(1.-st.y)*.5;
  if(layer==3){
   float lat=clamp((st.y-.5)*pi,-1.4844,1.4844);
   v=.5-log(tan(pi*.25+lat*.5))/(2.*pi);
  }
  tile=vec2(mod(st.x*cols-origin.x,cols),v*cols-origin.y)/4.;
 }
 vec2 tc=vec2(tile.x,1.-tile.y);
 vec4 data=texture2D(imagery,tc);
 float edge=max(abs(tile.x-.5),abs(tile.y-.5));
 float weight=1.-smoothstep(.35,.5,edge);
 // A coarse mip softens the boundary of sparse or missing tiles.
 float coverage=textureLod(imagery,tc,6.).a;
 weight*=smoothstep(.5,1.,coverage);
 if(layer==3){
  base.aerial=weight*data.a;
  base.land=mix(base.land,data.rgb,base.aerial);
  if(hasMask){
   // This inset is one quarter of the atlas width. Both resolutions
   // share camera-relative coordinates, including during a crossfade.
   vec2 inset=(tc-insetCenter)*4.;
   float fade=1.-smoothstep(.39,.5,max(abs(inset.x),abs(inset.y)));
   base.land=mix(base.land,texture2D(mask,inset+.5).rgb,fade);
   base.aerial=mix(base.aerial,1.,fade);
  }
  base.water*=1.-base.aerial;
  return base;
 }
 float sea=hasMask?texture2D(mask,tc).a:base.water;
 if(layer==1){
  base.lights=mix(base.lights,data.rgb*vec3(1.,.84,.62),weight*data.a);
 }else{
  // Blue Marble and Landsat have different offshore colours and swath
  // boundaries. Keep the globe's ocean continuous across both atlases.
  // Where MODIS resolves water inside a coarse land pixel, fill the inlet.
  vec3 ocean=mix(vec3(.07,.21,.40),base.land,smoothstep(.0,.65,base.water));
  if(layer==2)weight*=mix(smoothstep(.02,.10,length(data.rgb)),1.,sea);
  base.land=mix(base.land,mix(data.rgb,ocean,sea),weight*data.a);
 }
 base.water=mix(base.water,sea,weight);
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
#ifndef FILTERED_CLOUDS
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
#endif
float shellRoot(float h,float altitude){
 return sqrt(max(0.,h+altitude*(12742.+altitude)));
}
// Triplanar mapping keeps blocks anchored to the surface across the date line.
vec3 streetBand(vec3 p,vec3 w){
 return texture2D(surfaceDetail,p.yz).rgb*w.x+
        texture2D(surfaceDetail,p.zx).rgb*w.y+
        texture2D(surfaceDetail,p.xy).rgb*w.z;
}
vec3 cityEmission(vec3 n,vec3 mask,float water,float pixel){
 vec3 p=n*6371.;
 vec3 w=pow(abs(n),vec3(8.));
 w/=dot(w,vec3(1.));
 float density=smoothstep(.015,.94,mask.r)*(1.-smoothstep(.12,.87,water));
 // Different scales represent individual lamps, blocks and whole districts.
 float blockScale=smoothstep(.022,.19,pixel);
 // At orbital distances the lamp band contributes exactly zero.
 vec3 lamps=blockScale<1. ? streetBand(p/24.,w) : vec3(0.);
 vec3 blocks=streetBand(p.zxy/103.,w.zxy);
 vec3 districts=streetBand(p.yzx/413.,w.yzx);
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

uniform int flashCount;
uniform vec4 flashes[16];
vec3 lightning(vec3 normal,float pixel,float density,float day,bool below){
 // Scatter inside each visible deck. Widen subpixel flashes while conserving
 // their energy so an orbital view doesn't turn them into sparkling pixels.
 vec3 surface=normal*6371.;
 float glow=0.;
 float footprint=pixel*pixel*.35;
 float radius=below?2.2:6.;
 float core=radius*radius, halo=core*8.;
 for(int i=0;i<flashCount;i++){
  vec3 delta=surface-flashes[i].xyz;
  float d2=dot(delta,delta);
  if(d2>8.*(halo+footprint))continue;
  delta+=radius*eddy(surface,.46*radius,pixel);
  d2=dot(delta,delta);
  glow+=flashes[i].w*(1.6*core/(core+footprint)*exp(-d2/(core+footprint))
                     +.54*halo/(halo+footprint)*exp(-d2/(halo+footprint)));
 }
 float intensity=glow*smoothstep(.08,.45,density)*mix(1.,.27,day);
 if(glow>0.)intensity*=.92+.65*lobe(surface,.37*radius,pixel)+.39*detail(surface,.07*radius,pixel);
 return vec3(.72,.81,1.)*(below?.32:1.)*intensity;
}
uniform vec4 strike;
const int boltSize=111;
uniform vec4 boltPoints[boltSize];
// Return the channel's radiance and its distance along this ray. All
// points are relative to the eye in km, in the same frame as the clouds.
vec4 groundChannel(vec3 ray){
 if(strike.w<=0.)return vec4(0.);
 vec3 center=strike.xyz+1.9*normalize(eye+strike.xyz);
 float forward=dot(center,ray);
 if(forward< -4. || length(center-forward*ray)>4.)return vec4(0.);
 float pixel=2.*inv[1][1]/viewportHeight;
 vec4 a=boltPoints[0];
 float best=0.,range=0.;
 for(int i=1;i<boltSize;i++){
  vec4 b=boltPoints[i];
  if(b.w>0.){
   vec3 edge=b.xyz-a.xyz;
   vec3 across=edge-ray*dot(edge,ray);
   float t=clamp(-dot(a.xyz,across)/max(1e-10,dot(across,across)),0.,1.);
   vec3 p=a.xyz+t*edge;
   float depth=dot(p,ray);
   if(depth>0.){
    float width=max(.0025,depth*pixel*.65);
    vec3 gap=p-depth*ray;
    if(dot(gap,gap)<1600.*width*width){
     float d=length(gap)/width;
     float value=b.w*(2.7*exp(-d*d)+.46*exp(-d*.38)+.075*exp(-d*.095));
     if(value>best){
      best=value;
      range=depth;
     }
    }
   }
  }
  a=b;
 }
 float energy=best*strike.w*(1.-smoothstep(2.6,3.8,length(eye+range*ray)-6371.));
 return vec4(vec3(.72,.81,1.)*energy,range);
}

#ifdef FILTERED_CLOUDS
uniform sampler2D cloudLight,cloudMask;
// The sky is empty on both sides of the geometric horizon until the
// upward cloud fade starts. Normalize only the ground samples at the limb.
float cloudShadow(vec3 n,float pixel){
 vec2 mask=texture2D(cloudMask,screen*.5+.5).rg;
 return mask.r/max(mask.g,.0001);
}
vec4 cloudLayer(vec3 ray,float b,float h,bool fromBelow,inout vec4 bolt){
 vec2 st=screen*.5+.5;
 vec4 deck=texture2D(cloudLight,st);
 float coverage=fromBelow?1.:texture2D(cloudMask,st).g;
 return vec4(deck.rgb/max(deck.a,.00001),min(1.,deck.a/max(coverage,.0001)));
}
#else
vec4 cloudLayer(vec3 ray,float b,float h,bool fromBelow,inout vec4 bolt){
 float trans=1.;
 vec3 scattering=vec3(0.);
 for(int j=0;j<3;j++){
  int layer=fromBelow?j:2-j;
  vec3 deck=decks[layer];
  float opacity=layerOpacity[layer];
  if(earthHeight>0. && !coastalLaunch){
   // Fade by vertical separation even for oblique rays. Hide the deck
   // throughout its thickness and restore it when looking up from below.
   float gap=earthHeight-deck.x;
   float fadeEnd=gap>0. ? 1.5*deck.y : min(deck.x,deck.y);
   opacity*=smoothstep(.5*deck.y,fadeEnd,abs(gap));
  }
  if(opacity<=0. || trans<.012)continue;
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
  float absorb=opacity*(1.-exp(-depth))*smoothstep(0.,deck.y,center);
  // Foreground cloud hides the higher channel while the lower path is exposed.
  if(bolt.w>0.)bolt.rgb*=1.-absorb*smoothstep(start,start+max(span,.001),bolt.w);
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
  if(flashCount>0)color+=lightning(normal,pixel,field.y,daylight,fromBelow);
  scattering+=trans*absorb*color;
  trans*=1.-absorb;
  if(trans<.012)break;
 }
 return vec4(scattering/max(.00001,1.-trans),1.-trans);
}
#endif
// Below the imagery resolution, model illustrative relief in a local
// tangent plane (kilometres). Keep the observation point at zero elevation.
float relief(vec2 p){
 vec2 q=p*vec2(3.2,5.4)+vec2(4.1,7.8);
 float hills=.5+.25*sin(q.x+sin(q.y))+.25*cos(q.y*1.6+cos(q.x));
 hills+=.08*sin(4.*q.x+q.y)*cos(3.*q.y)+.03*cos(11.*q.x-6.*q.y);
 float d=length(p);
 return max(0.,hills)*min(.12*d,.105)*smoothstep(.008,.16,d);
}
// Longitude, latitude and Mercator offsets from the point under the eye.
// Work in the local frame to avoid subtracting nearly equal global UVs.
vec3 groundDelta(vec3 displacement){
 vec3 up=normalize(eye);
 float c=length(up.xz);
 vec3 east=vec3(up.z,0.,-up.x)/c;
 float x=dot(displacement,east);
 float y=dot(displacement,cross(up,east));
 float radial=6371.+earthHeight+dot(displacement,up);
 float horizontal=radial*c-y*up.y;
 float lon=atan(x,horizontal);
 float bend=x*x/(length(vec2(horizontal,x))+horizontal);
 float lat=atan(y-up.y*bend,radial+c*bend);
 // Integrate sec(latitude) over the short arc for Web Mercator.
 float m=lat/c;
 float merc=m*(1.+.5*up.y*m+(1.+up.y*up.y)*m*m/6.);
 return vec3(lon,-lat,-merc)/(2.*pi);
}

float earthIntersection(float b){
 return earthHeight>0.?b*b-earthHeight*(12742.+earthHeight):6371.*6371.-dot(eye,eye)+b*b;
}
float earthRange(float b,float h){
 // Rationalized near root retains metre precision down to the surface.
 return earthHeight>0.?earthHeight*(12742.+earthHeight)/(-b+sqrt(h)):-b-sqrt(h);
}
vec3 planet(vec3 ray, float h, float b, vec4 bolt){
 float range=earthRange(b,h);
 vec3 n=normalize(eye+ray*range);
 vec2 st=uv(n);
 // Keep texture derivatives continuous across the date line.
 st.x+=round(uv(normalize(eye)).x-st.x);
 float light=dot(n,sun);
 float day=smoothstep(-.13,.16,light);
 Surface base=Surface(texture2D(dayMap,st).rgb,texture2D(nightMap,st).rgb,texture2D(waterMap,st).r,0.);
 bool localAtlas=earthHeight>0. && range<20. && length(eye.xz)>64.;
 vec3 delta=localAtlas ? groundDelta(ray*range) : vec3(0.);
 Surface surface=readSurface(base,st,currentMap,currentWater,currentOrigin,currentColumns,currentLayer,currentHasMask,currentEyeTile,currentInset,localAtlas,delta);
 if(tileMix<1.){
  Surface old=readSurface(base,st,previousMap,previousWater,previousOrigin,previousColumns,previousLayer,previousHasMask,previousEyeTile,previousInset,localAtlas,delta);
  float blend=smoothstep(0.,1.,tileMix);
  surface.land=mix(old.land,surface.land,blend);
  surface.lights=mix(old.lights,surface.lights,blend);
  surface.water=mix(old.water,surface.water,blend);
  surface.aerial=mix(old.aerial,surface.aerial,blend);
 }
 // Sentinel-2 true colour, including the photographed water. The
 // EPSG:4326 patch fades into the streamed atlas over its outer 3 km.
 if(baikonur && capeReady){
  // Use wrapped global UVs even if the tile coordinates crossed 180°.
  vec4 lake=historicAral(surfaceDetail,uv(n));
  surface.land=mix(surface.land,lake.rgb,lake.a);
  surface.water=max(surface.water,lake.a);
  surface.lights*=1.-lake.a;
 }
 if(coastalLaunch && capeReady && (!baikonur || earthHeight<100.)){
  // Keep the regional photos on the same camera-relative grid as the
  // high-resolution insets. Global UVs jump by metres near the pad.
  vec2 offset;
  if(localAtlas){
    offset=coastEye+2.*pi*vec2(delta.x,texas?-delta.z:-delta.y);
  }else{
    vec2 ll=(st-.5)*vec2(2.*pi,pi);
    if(texas){
      vec2 site=radians(vec2(-97.154444,25.996167));
      offset=vec2(ll.x-site.x,asinh(tan(ll.y))-asinh(tan(site.y)));
    }else if(baikonur) offset=ll-radians(vec2(63.46,46.16));
    else offset=ll-radians(vec2(-80.5774,28.5619));
  }
  // USGS Web Mercator export, 49.152 km across at Pad 2.
  vec2 patchUV=.5+(texas ? offset*(6378.137*cos(radians(25.996167))/49.152)
                         : offset/radians(vec2(.4096,.36864)));
  if(baikonur) patchUV=.5+offset/radians(vec2(1.3,.9));
  float edge=max(abs(patchUV.x-.5),abs(patchUV.y-.5));
  float weight=coastWeight*(1.-surface.aerial)*(1.-smoothstep(.415,.5,edge));
  if(texas){
    // The National Map has no data offshore or across the Mexican
    // border. Feather out inside the coverage bounds before sampling.
    float coast=1.-smoothstep(.524,.561,patchUV.x);
    float border=smoothstep(.372,.445,patchUV.y);
    weight*=coast*border*(1.-smoothstep(9.,44.,earthHeight));
  }
  vec2 photoUV=patchUV;
  if(baikonur) photoUV.y=(512.+2304.*patchUV.y)/2816.;
  vec3 patchColor=texture2D(surfaceDetail,photoUV).rgb;
  if(baikonur){
    if(soyuzWinter) patchColor=soyuzSteppe(patchColor,(st-.5)*vec2(360.,180.),
      surfaceDetail,photoUV,vec2(100.75,122.32));
    // The 100 km mosaic is centred ahead of the pad along the ascent
    // ground track. Blend radially so the tile edges never become visible.
    weight*=(1.-smoothstep(.31,.495,length(patchUV-.5)))*(1.-smoothstep(35.,100.,earthHeight));
  }
  surface.land=mix(surface.land,patchColor,weight);
  surface.water*=1.-weight;
 }
 // Blend the winter landing fields into the surrounding steppe. Preserve
 // the atlas relief, field boundaries and exposed water at regional scale.
 if(soyuzWinter){
  vec2 ll=(st-.5)*vec2(360.,180.);
  float d=length((ll-vec2(66.,51.7))/vec2(10.,3.3));
  float snow=(1.-smoothstep(1.,2.,d))*smoothstep(46.8,49.1,ll.y);
  float tone=dot(surface.land,vec3(.25,.6,.15));
  vec3 frost=vec3(.78,.84,.9)*(.4+.52*smoothstep(.04,.47,tone));
  surface.land=mix(surface.land,frost,snow*(1.-surface.water));
 }
 vec3 tex=surface.land, lights=surface.lights;
 float water=surface.water;
 vec4 deck=cloudLayer(ray,b,h,false,bolt);
 float pixel=range*2.*inv[1][1]/viewportHeight;
 float shadow=deck.a>.999?0.:cloudShadow(n,pixel);
 // Keep diffuse skylight in shadow, with a slightly cooler tint.
 vec3 land=tex*vec3(.88,1.04,1.2)*(.56+.55*sqrt(max(0.,light)));
 land*=1.-vec3(.49,.44,.36)*shadow;
 vec3 cities=vec3(0.);
 // On launch night the steppe photo occupies the street-pattern slot.
 // Suppress modern street grids and reduce present-day city lights.
 if(day<1.) cities=baikonur ? lights*vec3(.16,.087,.041) : cityEmission(n,lights,water,pixel);
 vec3 night=cities+vec3(.003,.005,.009);
 if(baikonur) night+=tex*vec3(.104,.167,.271);
 vec3 color=mix(night,land,day);
 vec2 km=6371.*vec2(n.x+.7*n.z,n.y-.6*n.z);
 vec2 wind=mat2(.86,.51,-.51,.86)*km;
 float swell=waves(wind*vec2(.08,.27))+.6*waves(wind*vec2(.22,1.1));
 float ripple=exp(.76*swell+.8*waves(wind*vec2(1.,4.)));
 color+=reflection(ray,n,.127+.025*swell,ripple)*smoothstep(.1,.9,water)*(1.-shadow);
 if(!coastalLaunch && earthHeight>0. && range<20.){
  // The eye and ray endpoint share an Earth-fixed, repeating 3D lattice.
  // Mip filtering removes detail smaller than the projected pixel.
  vec3 p=groundOrigin+ray*range;
  float grain=.16*detail(p,1./32.,pixel)+.14*detail(p,1./128.,pixel)
             +.15*detail(p,1./672.,pixel)+.19*detail(p,1./3296.,pixel)
             +.23*detail(p,1./16000.,pixel)+.19*detail(p,1./78016.,pixel);
  color*=1.+(1.-surface.aerial)*grain*(1.-smoothstep(1.,20.,range));
 }
 color=mix(color,deck.rgb,deck.a);
 if(bolt.w<range)color+=bolt.rgb;
 color+=cities*(1.-day)*deck.a*(.13+.25*(1.-deck.a));
 // Increase exposure for Orion’s long-exposure night photograph. Keep
 // the dark hemisphere, cloud deck and city lights in geographic register.
 if(nightExposure>0.){
  vec3 moonlit=tex*vec3(.23,.33,.48)*(1.-deck.a)+vec3(.17,.23,.32)*deck.a;
  color+=(moonlit+5.*color)*(1.-day)*nightExposure;
 }
 if(earthHeight>0.){
  float fog=(1.-exp(-range*.06))*exp(-earthHeight*.24);
  vec3 horizon=baikonur ? mix(vec3(.066,.098,.154),vec3(.67,.81,.94),day) : vec3(.67,.81,.94)*day;
  color=mix(color,horizon,fog);
 }
 float edge=pow(max(0.,1.-max(0.,-dot(n,ray))),5.);
 if(earthHeight>0.)edge*=smoothstep(0.,8.,earthHeight);
 vec3 haze=mix(vec3(.06,.36,.82),vec3(.35,.71,1.),day);
 color=mix(color,haze,.84*edge*mix(.045,1.,day));
 return color+vec3(.28,.44,.5)*pow(edge,5.)*mix(.045,1.,day);
}
vec3 viewRay(){
 return normalize(mat3(cam)*(inv*vec4(screen,1.,1.)).xyz);
}
#ifdef CLOUD_PREPASS
layout(location=1) out vec4 shadowMask;
void main(){
 vec3 ray=viewRay();
 float b=dot(eye,ray), h=earthIntersection(b);
 bool hit=b<0. && h>=0.;
 vec4 deck=vec4(0.), bolt=vec4(0.);
 float shadow=0.;
 if(hit){
  deck=cloudLayer(ray,b,h,false,bolt);
  if(deck.a<=.999){
   float range=earthRange(b,h);
   shadow=cloudShadow(normalize(eye+ray*range),range*2.*inv[1][1]/viewportHeight);
  }
 }else if(earthHeight>0. && earthHeight<60. && dot(ray,normalize(eye))>.01){
  deck=cloudLayer(ray,b,h,true,bolt);
 }
 // Premultiply before interpolation so clear texels don't darken thin clouds.
 gl_FragColor=vec4(deck.rgb*deck.a,deck.a);
 shadowMask=vec4(shadow,float(hit),0.,1.);
}
#else
#include <aurora>
void main(){
 vec3 ray=viewRay();
 vec3 color=sky(ray);
 // Alpha controls how much of the stellar background this ray obscures.
 float opacity=length(ray-moon)<moonRadius || length(ray-sun)<.0049 ? 1. : 0.;
 if(length(lunarEye)>0.){
  opacity=length(ray-sun)<.0049?1.:0.;
  if(solarDisc.y>0.){
   // The lunar disc is much larger than the Sun from Integrity.
   // Show the outer corona only in the unobstructed sky near the limb.
   float separation=length(ray-sun);
   vec3 east=normalize(cross(sun,vec3(0.,1.,0.)));
   float a=atan(dot(ray,cross(east,sun)),dot(ray,east));
   float rays=.75+.15*sin(a*9.+sin(a*6.))+.07*sin(a*33.)+.03*cos(a*91.);
   float corona=solarDisc.y*rays*exp(-max(0.,separation-solarDisc.x)*52.);
   color+=vec3(.8,.89,1.)*corona;
   opacity=max(opacity,min(1.,corona*5.));
  }
  // True sphere intersection keeps the Moon solid near the surface.
  float b=dot(lunarEye,ray);
  float c=(length(lunarEye)-1737.4)*(length(lunarEye)+1737.4);
  float h=b*b-c;
  if(!nearMoon && b<0. && h>=0.){
   float d=c/(-b+sqrt(h));
   vec3 n=normalize(lunarEye+ray*d);
   vec3 east=normalize(cross(lunarPole,lunarFace));
   vec3 pole=cross(lunarFace,east);
   vec3 local=vec3(dot(n,lunarFace),dot(n,pole),-dot(n,east));
   vec3 rock=texture2D(moonMap,uv(local)).rgb;
   vec2 q=local.zy*1737.4;
   float rough=.32*waves(q*2.)+.26*waves(q*22.)+.22*waves(q*160.)+.17*waves(q*800.);
   color=rock*(.12+1.55*sqrt(max(0.,dot(n,sun))))*(1.+rough)*eclipseLight(n,sun);
   opacity=1.;
   if(length(eye)>400000. || dot(eye,ray)>=0. || d<length(eye)-6371.){
     gl_FragColor=vec4(color,1.);return;
   }
  }
 }
 if(clearSky){gl_FragColor=vec4(color,opacity);return;}
 vec3 up=normalize(eye);
 // The Moon and Sun are drawn here, in front of the other sky objects.
 if(airColumn>0. && opacity>0.)color*=transmission(airColumn*extraAirMass(dot(ray,up)));
 // At the 12 m press station, rays this far below horizontal hit the
 // opaque part of the bank or water. Skip the terrain and cloud sampling.
 if(pressForeground && dot(ray,up)<-.004) discard;
 vec4 background=vec4(color,opacity);
 vec4 bolt=groundChannel(ray);
 vec3 lights=auroraEnabled ? polarLights(ray) : vec3(0.);
 float panorama=ground?1.:launchSky;
 vec4 localSky=vec4(0.);
 if(panorama>0.){
  float a=dot(ray,up);
  float day=smoothstep(-.2,.1,dot(sun,up));
  vec3 blue=mix(vec3(.69,.84,.96),vec3(.07,.36,.75),sqrt(max(0.,a)));
  // At night the wavelength-dependent attenuation replaces most of
  // the grey horizon veil, leaving the colours of low targets visible.
  float veil=1.-.88*airColumn*(1.-day);
  if(airColumn>0.)blue=daySky(blue,a,dot(sun,up),dot(ray,sun),airColumn);
  color=mix(color,blue+color*.3,day)+vec3(.07,.14,.24)*exp(-abs(a)*6.)*veil;
  vec3 east=normalize(cross(vec3(0.,1.,0.),up)+vec3(0.,0.,.000001));
  float x=atan(dot(ray,east),dot(ray,cross(up,east)));
  float hills=.015*sin(12.*x)+.008*cos(39.*x)+.004*sin(134.*x)+.002*cos(356.*x)+.001*sin(830.*x);
  float ridge=.022+.013*cos(18.*x)+.006*sin(57.*x)+.5*hills;
  // During booster recovery the open horizon dips as the camera climbs.
  float waterline=coastalLaunch ? -sqrt(max(0.,1.-6371.*6371./dot(eye,eye))) : -.019;
  if(coastalLaunch)ridge=waterline;
  float skyline=coastalLaunch ? waterline : max(ridge,hills+.009);
  float haze=a>=skyline ? veil*(1.-smoothstep(skyline,.12,a)) : 1.;
  opacity=max(opacity,max(day,haze));
  if(a>=ridge){
   color+=lights*smoothstep(.015,.15,a)*(1.-day);
   float b=dot(eye,ray);
   vec4 localBolt=bolt;
   vec4 deck=auroraLesson ? vec4(0.) : cloudLayer(ray,b,6371.*6371.-dot(eye,eye)+b*b,true,localBolt);
   float alpha=deck.a*smoothstep(.01,.15,a);
   color=mix(color,deck.rgb,alpha)+localBolt.rgb;
   opacity+=alpha*(1.-opacity);
  }
  // The ground panorama uses illustrative distances for hills and water.
  float shadow=0.;
  if(a<ridge){
   float range=a<waterline ? .002/(-a) : (a<hills+.009 ? 3. : 10.);
   vec3 terrain=normalize(eye+ray*range);
   shadow=cloudShadow(terrain,range*2.*inv[1][1]/viewportHeight);
  }
  if(!coastalLaunch){
   if(a<ridge)color=vec3(.033,.062,.102)+day*vec3(.26,.33,.38);
   if(a<hills+.009)color=vec3(.021,.042,.066)+day*vec3(.12,.22,.27);
   if(a<hills*.45-.008)color=vec3(.014,.032,.051)+day*vec3(.06,.13,.15);
  }
  if(a<waterline){
   float water=sin(a*780.+sin(x*65.)+sin(x*335.))*.014;
   color=vec3(.015,.04,.075)+day*(vec3(.09,.21,.3)+water+vec3(.22,.24,.26)*exp(8.*a));
   color+=reflection(ray,up,.16,clamp(.45+water*38.,.04,1.))*(1.-shadow);
  }
  color*=1.-vec3(.49,.44,.36)*shadow;
  if(pacific){
   // Morning light scattered over the open Pacific. The distant ocean
   // meets the same haze as the metre-scale water around the capsule.
   float elevation=a-waterline;
   float eastGlow=pow(max(0.,dot(ray,sun)),5.);
   vec3 haze=mix(vec3(.78,.86,.92),vec3(1.,.82,.64),eastGlow);
   if(elevation>=0.){
    float height=max(0.,elevation);
    vec3 air=mix(haze,vec3(.18,.47,.79),1.-exp(-height*3.9));
    color=air+vec3(1.,.62,.28)*eastGlow*.13*exp(-height*9.)
           +.28*(color-vec3(.18,.21,.26))*smoothstep(.01,.18,height);
   }else{
    vec3 distant=mix(vec3(.25,.48,.64),vec3(.66,.76,.83),exp(elevation*14.));
    // Wind streaks pick up the sky between the near wave mesh and the
    // horizon. Anchor their positions to the Pacific, even on rewind.
    float b=dot(eye,ray);
    float range=earthRange(b,max(0.,earthIntersection(b)));
    vec2 seaPoint=(eye+range*ray).yz;
    float swell=waves(seaPoint*vec2(1.3,4.))+ .55*waves(seaPoint*vec2(6.,26.));
    distant+=.095*swell*smoothstep(.02,.24,-elevation);
    color=mix(distant,haze,.32*exp(elevation*80.));
   }
   // Scattered twilight reaches the sky and sea before direct sunlight.
   color*=mix(vec3(.18,.24,.38),vec3(1.),day);
   opacity=1.;
  }
  localSky=vec4(color,opacity);
  if(panorama>=1.){gl_FragColor=localSky;return;}
  color=background.rgb;
  opacity=background.a;
 }
 {
  float b=dot(eye,ray);
  float h=earthIntersection(b);
  if(b<0.&&h>=0.){
   color=planet(ray,h,b,bolt);
   opacity=1.;
  }
  else if(b<0.){
   float alt=-h/12742.;
   float fade=baikonur?smoothstep(0.,.12,-b/6371.):1.;
   opacity=max(opacity,fade*exp(-alt/65.));
   float lit=smoothstep(-.14,.14,dot(normalize(eye-ray*b),sun));
   // Fade the orbital limb out inside the low-altitude sky.
   float limb=earthHeight>0.?smoothstep(5.,60.,earthHeight):1.;
   if(texas || baikonur) limb*=smoothstep(0.,.12,-b/6371.);
   color+=limb*mix(.045,1.,lit)*(vec3(.05,.32,.94)*exp(-alt/52.)+vec3(.38,.65,.8)*exp(-alt/13.)+vec3(.024,.085,.23)*exp(-alt/160.));
  }
 }
 color+=lights;
 if(earthHeight>0. && earthHeight<60. && dot(ray,up)>-sqrt(earthHeight*(12742.+earthHeight))/(6371.+earthHeight)){
  float a=dot(ray,up);
  float day=smoothstep(-.2,.1,dot(sun,up));
  float air=exp(-earthHeight*.12*sqrt(max(0.,a)))*(1.-smoothstep(5.,60.,earthHeight))*day;
  vec3 blue=mix(vec3(.67,.81,.94),vec3(.06,.33,.78),sqrt(max(0.,a)));
  if(airColumn>0.)blue=daySky(blue,a,dot(sun,up),dot(ray,sun),airColumn);
  // Softer haze over the Gulf in the Flight 16 ground cameras.
  if(texas && coastalLaunch) blue=mix(vec3(.71,.83,.94),vec3(.24,.49,.7),sqrt(max(0.,a)));
  if(baikonur){
   float low=exp(-earthHeight*.18)*(1.-day);
   color+=low*mix(vec3(.079,.116,.189),vec3(.009,.021,.051),sqrt(clamp(a*1.8,0.,1.)));
   opacity=max(opacity,low*(.52+.38*exp(-max(0.,a)*6.)));
  }
  color=mix(color,blue+color*.35,air);
  opacity+=air*(1.-opacity);
  vec4 cloudsBelow=cloudLayer(ray,dot(eye,ray),pow(dot(eye,ray),2.)-earthHeight*(12742.+earthHeight),true,bolt);
  float alpha=cloudsBelow.a*smoothstep(.01,.14,a);
  color=mix(color,cloudsBelow.rgb,alpha)+bolt.rgb;
  opacity+=alpha*(1.-opacity);
 }
 // March only near the horizon and below the local relief ceiling.
 if(!coastalLaunch && earthHeight>0. && earthHeight<.4 && dot(ray,up)<.18){
  vec2 st=uv(up);
  float land=1.-smoothstep(.1,.8,textureLod(waterMap,st,0.).r);
  if(land>0.){
   vec3 east=normalize(cross(vec3(0.,1.,0.),up));
   vec3 north=cross(up,east);
   vec2 direction=vec2(dot(ray,east),dot(ray,north));
   float slope=dot(ray,up);
   float t=earthHeight/(.15+max(0.,-slope));
   float previous=0.;
   for(int j=0;j<56;j++){
    vec2 p=t*direction;
    float gap=earthHeight+t*slope-relief(p);
    if(gap<=0.){
     for(int k=0;k<7;k++){
      float mid=.5*(previous+t);
      if(earthHeight+mid*slope>relief(mid*direction))previous=mid;
      else t=mid;
     }
     p=t*direction;
     float e=max(.0001,t*.0007);
     vec2 dx=vec2(e,0.);
     vec3 normal=normalize(2.*e*up+east*(relief(p-dx)-relief(p+dx))+north*(relief(p-dx.yx)-relief(p+dx.yx)));
     float light=max(0.,dot(normal,sun));
     vec3 base=textureLod(dayMap,st,0.).rgb;
     base*=.92+.065*(hash(floor(p*320.))-.5)*(1.-smoothstep(.4,1.,t));
     vec3 terrain=base*(.36+.75*light)*smoothstep(-.14,.16,dot(up,sun));
     terrain=mix(terrain,vec3(.59,.71,.85)*smoothstep(-.2,.1,dot(up,sun)),1.-exp(-t*.46));
     float blend=land*(1.-smoothstep(.005,.075,-slope))*(1.-smoothstep(.15,.4,earthHeight))*(1.-smoothstep(3.,6.,t));
     color=mix(color,terrain,blend);
     opacity+=blend*(1.-opacity);
     break;
    }
    previous=t;
    t=t*1.11+.002;
    if(t>6.)break;
   }
  }
 }
 gl_FragColor=mix(vec4(color,opacity),localSky,panorama);
}
#endif
