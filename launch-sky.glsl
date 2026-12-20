varying vec3 ray;
uniform sampler2D earth, clouds;
uniform mat3 basis;
uniform float height;
uniform vec3 light;
vec2 uv(vec3 n){return vec2(.5-atan(n.z,n.x)/6.2831853,.5+asin(clamp(n.y,-1.,1.))/3.14159265);}
void main(){
 vec3 d=normalize(ray);
 float r=6371.+height;
 float disc=6371.*6371.-r*r*(1.-d.y*d.y);
 float air=exp(-height/22.);
 float glow=pow(max(dot(light,d),0.),64.);
 vec3 haze=mix(vec3(.72,.84,.94),vec3(.055,.29,.6),sqrt(max(d.y,0.)))+vec3(1.,.85,.6)*glow*.45;
 vec3 col=mix(vec3(.003,.011,.025),haze,air);
 if(d.y<0.&&disc>=0.){
 float t=-r*d.y-sqrt(disc);
 vec3 n=normalize(vec3(0.,r,0.)+d*t);
 vec2 st=uv(basis*n);
 vec3 land=texture2D(earth,st).rgb;
 float cloud=texture2D(clouds,st).r;
 float lit=smoothstep(-.12,.6,dot(n,light));
 col=mix(land,vec3(.94),smoothstep(.1,.95,cloud)*.94)*(.24+.81*lit);
 col=mix(col,vec3(.26,.55,.85),(.14+.7*pow(1.-max(0.,dot(-d,n)),4.))*lit);
 col=mix(col,haze,air*smoothstep(0.,26.,t));
 }else if(d.y<0.){
 float limb=exp(-max(0.,-disc/12742.)/22.);
 col+=vec3(.24,.5,.85)*limb*(1.-air);
 }
 gl_FragColor=vec4(col,1.);
}
