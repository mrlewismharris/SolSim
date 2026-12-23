// Surface-anchored patches of changing wave roughness. Fade before the
// wavelength drops below the pixel footprint to avoid glittering in motion.
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float waves(vec2 p){
 float weight=1.-smoothstep(.35,1.35,length(fwidth(p)));
 if(weight<=0.)return 0.;
 vec2 i=floor(p), f=fract(p);
 f=f*f*(3.-2.*f);
 float value=mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                 mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
 return (value-.5)*weight;
}
