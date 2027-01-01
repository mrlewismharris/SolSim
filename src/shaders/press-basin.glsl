varying vec2 screen;
uniform mat4 inv,cam;
uniform vec3 eye,sun,pressRight;
uniform float earthHeight,seconds;

// Press-site view across the turn basin. At this grazing angle a single
// pixel can span tens of metres of the satellite image. Project onto an
// approximate far bank first, then intersect the water in front of it.
void main(){
 vec3 ray=normalize(mat3(cam)*(inv*vec4(screen,1.,1.)).xyz);
 vec3 up=normalize(eye);
 vec3 right=pressRight;
 float scale=1300./max(.01,dot(ray,cross(up,right)));
 float x=dot(ray,right)*scale;
 float eyeM=earthHeight*1000.;
 float y=eyeM+dot(ray,up)*scale;
 float aa=max(.03,fwidth(y)*.65);
 // Looking across 4.8 km of air, the hardstand projects just above the
 // scrub. Fade the low haze with elevation, independent of camera zoom.
 if(y>60.) discard;
 float day=smoothstep(-.12,.24,dot(up,sun));
 float air=day*(.09+.17*exp(-max(0.,y-9.)*.30))*(1.-smoothstep(26.,60.,y));
 vec4 haze=vec4(vec3(.58,.70,.81)*air,air);
 float ridge=9.5+.85*waves(vec2(x*.055,5.))+.57*waves(vec2(x*.31,8.))
             +.32*waves(vec2(x*1.3,3.))+.17*waves(vec2(x*3.8,2.));
 // Allow a little light through the upper foliage even at high zoom.
 float edge=aa+.14;
 if(y>ridge+edge){gl_FragColor=haze;return;}
 float t=seconds;
 float spit=1.-smoothstep(-40.,-13.,x);
 float shore=.9-1.5*spit+.35*waves(vec2(x*.08,7.))+.16*waves(vec2(x*.56,4.));
 float height=y-shore;
 vec2 bank=vec2(x,y);
 float brush=.56*waves(bank*vec2(.09,.55))+.35*waves(bank*vec2(.46,.97))+.23*waves(bank*1.74);
 vec3 scrub=mix(vec3(.095,.105,.14),vec3(.32,.29,.215),clamp(.5+brush*1.7,0.,1.));
 // A second lower line of shrubs in front of the hazier far shore.
 float thicket=3.6+1.6*waves(vec2(.076*x,4.))+brush*1.5;
 scrub*=.78+.22*smoothstep(thicket-.35,thicket+.35,height);
 scrub+=.04*waves(bank*3.);
 scrub=mix(scrub,vec3(.065,.085,.089),1.-smoothstep(.0,1.3,height+brush));
 scrub=mix(scrub,vec3(.38,.51,.61),.08+.31*smoothstep(2.,9.,y+brush*5.));

 vec2 p=vec2(x,1300.)*(eyeM/max(1.,eyeM-y));
 // Wind lanes move more slowly than the short cross ripples. The waves
 // helper filters each scale against the projected pixel footprint.
 float lane=waves(p*vec2(.022,.012)+vec2(.018,-.007)*t);
 float chop=waves(p*vec2(.091,.045)+vec2(-.06,.02)*t);
 float ripples=waves(p*vec2(.38,.15)+vec2(-.2,.12)*t);
 vec2 slope=vec2(x,height+lane*.48);
 float fine=waves(slope*vec2(.74,1.6)+vec2(.26,.65)*t)
           +.52*waves(slope*vec2(1.5,3.1)-vec2(.18,.87)*t);
 float sky=exp(min(0.,height)*.085);
 vec3 water=mix(vec3(.235,.196,.275),vec3(.31,.525,.73),sky);
 water+=vec3(.055,.069,.083)*(lane+chop*.73+ripples*.6+fine*.54);
 float reflectionDepth=max(0.,-height+fine*.65+ripples*.36);
 water=mix(water,scrub,.64*exp(-reflectionDepth*1.45));
 vec3 color=mix(water,scrub,smoothstep(-aa,aa,height));
 // Two narrow pilings off the bank and their broken reflections.
 float reflectionMix=smoothstep(0.,.6,-y);
 float post=abs(abs(x+.36*reflectionMix*(fine+ripples))-.74);
 float mask=1.-smoothstep(.12-aa,.12+aa,post);
 mask*=smoothstep(-4.,-.3,y)*(1.-smoothstep(6.6-aa,6.6+aa,y));
 color=mix(color,vec3(.05,.06,.08),mask*(.86-.3*reflectionMix));
 // Premultiplied coverage puts the irregular shoreline in front of the
 // launcher, the tank farm and the plume, leaving the sky visible above.
 vec3 bankColor=color*mix(vec3(.05,.07,.11),vec3(1.),day);
 // Broken reflection below the launch axis in the night lagoon shot.
 if(day<1. && t>0.){
   float offset=x+fine*2.7+lane*1.3;
   float shine=exp(-abs(offset)*.22)*smoothstep(.0,.9,-height);
   float ignition=smoothstep(.0,2.,t)*(1.-smoothstep(11.,19.,t));
   bankColor+=vec3(1.,.57,.32)*shine*ignition*(1.-day)*(.39+.36*sin(fine*7.+chop*5.));
 }
 gl_FragColor=mix(vec4(bankColor,1.),haze,smoothstep(ridge-edge,ridge+edge,y));
}
