// Local scenery in metres around the pad and the recovery vessel.
varying vec3 local;
uniform bool ocean;
uniform mat4 modelMatrix;
float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*.1031);
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
 vec2 p=local.xz;
 float patchiness=noise(p*.009)*.55+noise(p*.035)*.3+noise(p*.33)*.15;
 float waves=noise(p*vec2(.18,1.3))*.7+noise(p*vec2(.04,.2))*.3;
 vec3 water=mix(vec3(.045,.21,.33),vec3(.22,.48,.59),waves)+pow(waves,9.)*.55;
 vec3 color=water;
 if(!ocean){
  float coast=p.x+.35*p.y+patchiness*130.;
  color=mix(vec3(.12,.23,.15),vec3(.61,.59,.35),patchiness);
  color=mix(color,vec3(.78,.73,.6),smoothstep(325.,333.,coast));
  color=mix(color,water,max(smoothstep(345.,355.,coast),smoothstep(.69,.72,patchiness)*smoothstep(125.,180.,length(p))));
  if(abs(p.x)<6.||abs(p.y+144.)<5.)color=mix(color,vec3(.38),1.-smoothstep(250.,330.,coast));
 }
 float dist=length(cameraPosition-(modelMatrix*vec4(local,1.)).xyz);
 gl_FragColor=vec4(mix(color,vec3(.72,.84,.94),1.-exp(-dist*.00052)),1.-smoothstep(700.,3950.,dist));
}
