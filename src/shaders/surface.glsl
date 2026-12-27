varying vec3 ray;
uniform float eyeHeight,airColumn;
uniform mat3 planetFrame;
uniform vec3 up,north,east,sun,zenith,rim,soil,params;
float hash(vec2 p){
 vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
 a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
 vec2 i=floor(p), f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float rough(vec2 p){
 return noise(p)*.52+noise(p*2.12)*.27+noise(p*4.67)*.14+noise(p*9.41)*.07;
}
void main(){
 vec3 d=normalize(ray);
 float h=dot(d,up), s=dot(sun,up), align=max(dot(d,sun),0.);
 vec2 bearing=vec2(dot(d,east),dot(d,north));
 vec2 az=bearing/max(length(bearing),.00001);
 bool star=params.z>1.5, clouds=params.z>.5;
 float daylight=star?1.:smoothstep(-.16,.27,s);
 float air=params.x;
 float mist=exp(-max(h,0.)*5.);
 vec3 sky=mix(zenith,rim,mist)*(.09+.91*daylight);
 if(airColumn>0.){
   vec3 scatter=scatteredLight(h,s,dot(d,sun),airColumn);
   sky=mix(sky,scatter,.32*daylight*min(1.,airColumn));
 }
 sky+=air*daylight*pow(align,44.)*vec3(.28,.24,.21);
 float alpha=air*mix(.09,1.,daylight);
 if(air<.2)alpha*=mist;
 if(air>=.99)alpha=max(alpha,.95);
 if(auroraEnabled && h>0. && aurora.height>0.){
   float span=sqrt(h*h+aurora.height*(2.+aurora.height))-h;
   vec3 glow=curtain(planetFrame*up,planetFrame*d,span,planetFrame*sun);
   float opacity=max(alpha,max(glow.r,max(glow.g,glow.b)));
   sky=(sky*alpha+glow)/max(.001,opacity);
   alpha=opacity;
 }
 vec2 seed=vec2(params.y,-params.y*.31);
 if(clouds){
   vec2 uv=bearing/max(.013,abs(h));
   float curl=rough(uv*.45+seed);
   float billow=rough(uv*vec2(.7,2.3)+seed+curl*3.);
   vec3 deck=soil*(.19+.81*daylight)*(.55+billow*.72+curl*.3);
   if(star)deck+=vec3(.54,.32,.09)*billow;
   deck=mix(deck,sky,exp(-abs(h)*12.)*.9);
   float blend=smoothstep(-.012,.012,h-.025*(curl-.5));
   gl_FragColor=vec4(mix(deck,sky,blend),mix(1.,alpha,blend));
   return;
 }
 // Layer distant ridges in azimuth, with a continuous seam at north.
 float farHill=(rough(az*8.+seed)-.24)*.17;
 float nearHill=(rough(az*4.2-seed)-.38)*.13;
 float horizon=max(0.,max(farHill,nearHill));
 if(h>horizon){gl_FragColor=vec4(sky,alpha);return;}
 float light=.23+.77*daylight;
 vec3 ground=soil*light;
 if(h>0.){
   float face=rough(az*80.+h*130.+seed);
   ground*= (.54+.32*face+.14*align)*(h>nearHill?.8:1.);
   ground=mix(ground,sky,air*(h>nearHill?.65:.4));
 }else{
   // Use the camera height during descent and two metres at rest.
   vec2 p=bearing*eyeHeight/max(-h,.001);
   float dist=length(p);
   vec2 q=p*.47+seed;
   float height=rough(q);
   float grain=noise(q*62.)-.5;
   float slope=height-rough(q+.065*vec2(dot(sun,east),dot(sun,north)));
   float value=.52+.58*height+clamp(5.*slope,-.32,.32)+grain*.2;
   value+=.2*(rough(q*7.)-.5)+.14*(noise(q*214.)-.5);
   ground*=value;

   ground=mix(ground,sky,air*.47*smoothstep(8.,170.,dist));
 }
 gl_FragColor=vec4(ground,1.);
}
