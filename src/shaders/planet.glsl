uniform sampler2D surface,rings;
uniform vec3 pole,light;
uniform float pixels,brightness,phase,shape;
uniform bool saturn;
varying vec2 local;

void main(){
 float d=length(local);
 vec4 dotColor=vec4(vec3(1.,.94,.82)*brightness,exp(-d*d*1.55));
 if(pixels<1.35){gl_FragColor=dotColor;return;}
 // Ray intersection with an oblate spheroid oriented along the rotation axis.
 float u=dot(local,pole.xy);
 float a=1.+shape*pole.z*pole.z;
 float b=shape*u*pole.z;
 float discriminant=b*b-a*(d*d+shape*u*u-1.);
 float z=(sqrt(max(0.,discriminant))-b)/a;
 vec4 color=vec4(0.);
 if(discriminant>=0.){
  vec3 pos=vec3(local,z);
  vec3 n=normalize(pos+pole*shape*dot(pole,pos));
  vec3 east=normalize(cross(pole,vec3(0.,0.,1.)));
  vec3 front=cross(east,pole);
  vec2 st=vec2(.5+atan(dot(n,east),dot(n,front))/6.2831853-phase,
               .5+asin(clamp(dot(n,pole),-1.,1.))/3.14159265);
  float diffuse=max(dot(n,light),0.);
  // Keep mip selection continuous where the longitude wraps around.
  vec2 dx=dFdx(st),dy=dFdy(st);
  dx.x-=round(dx.x);
  dy.x-=round(dy.x);
  vec3 tex=textureGrad(surface,st,dx,dy).rgb;
  if(saturn&&abs(dot(light,pole))>.00001){
    float t=-dot(pos,pole)/dot(light,pole);
    float r=length(pos+light*t);
    if(t>0.&&r>=1.12&&r<=2.4)diffuse*=1.-.88*texture2D(rings,vec2((r-1.12)/1.28,.5)).a;
  }
  color=vec4(tex*(.025+1.16*sqrt(diffuse)),1.);
  // Telescope view uses a single sample at the mapped longitude.
  if(auroraEnabled && pixels>4.){
    float angle=phase*6.2831853;
    float c=cos(angle), s=sin(angle);
    mat3 frame=transpose(mat3(c*front+s*east,pole,s*front-c*east));
    color.rgb+=smoothstep(4.,12.,pixels)*emissionAt(frame*n,frame*light);
  }
 }
 if(saturn&&abs(pole.z)>.0001){
  float h=-dot(local,pole.xy)/pole.z;
  vec3 pos=vec3(local,h);
  float r=length(pos);
  if(r>=1.12&&r<=2.40&&(discriminant<0.||h>z)){
   vec4 ring=texture2D(rings,vec2((r-1.12)/1.28,.5));
   float shadow=dot(pos,light)<0.&&length(cross(pos,light))<1.? .1:1.;
   ring.rgb*=vec3(1.65,1.56,1.44)*shadow;
   color=color.a>0.?vec4(mix(color.rgb,ring.rgb,ring.a),1.):ring;
  }
 }
 gl_FragColor=mix(dotColor,color,smoothstep(1.35,3.,pixels));
}
