import * as T from "three";

// Shared metre-scale deep-water dispersion. The mesh carries the long
// swells, while the fragment stage resolves shorter chop down to pixel size.
// A long incoming swell gives the hull a slow, coherent heave.
const swell = new T.Vector4(0.044, 0.023, 0.54, 0.698);
const spectrum = `
uniform vec4 swell;
uniform float seconds;
vec3 waves(vec2 p, float pixel, int count) {
  float a = dot(p,swell.xy)-seconds*swell.w;
  vec3 result = swell.z*vec3(sin(a),swell.xy*cos(a));
  float k = .105;
  vec2 dir = vec2(.94,.342);
  for(int i=0; i<count; i++){
    float strength = (1.-smoothstep(.75,2.8,k*pixel)) * .061 * pow(k,.135);
    float phase = k*dot(dir,p) - sqrt(9.81*k)*seconds + float(i)*4.13;
    phase += 1.25*sin(.28*k*dot(vec2(dir.y,-dir.x),p)+float(i)*3.9-.35*sqrt(k)*seconds);
    float crest = sin(phase);
    result.x += strength*(crest+.11*crest*crest)/k;
    result.yz += strength*dir*cos(phase)*(1.+.22*crest);
    // Cross seas with a prevailing wind, breaking up parallel wave trains.
    float angle = .98*sin(float(i)*2.39)+.36*cos(float(i)*4.39);
    dir = vec2(cos(angle),sin(angle));
    k *= 1.37;
  }
  return result;
}
`;

export function recoveryOcean(ship = true) {
  const geometry = new T.PlaneGeometry(2, 2, 240, 240).rotateX(-Math.PI / 2);
  const positions = geometry.attributes.position;
  // Concentrate vertices near the deck and extend the perimeter to the horizon.
  const spread = (x) => x * (112 + 7388 * x ** 6);
  for (let i = 0; i < positions.count; i++) {
    positions.setXYZ(
      i,
      spread(positions.getX(i)),
      0,
      spread(positions.getZ(i)),
    );
  }
  const material = new T.ShaderMaterial({
    defines: ship ? {} : { SPLASHDOWN: 1 },
    transparent: true,
    uniforms: {
      swell: { value: swell },
      seconds: { value: 0 },
      sunDir: { value: new T.Vector3() },
    },
    vertexShader:
      spectrum +
      `
      varying vec3 local, eye;
      void main(){
        local=position;
        local.y=waves(position.xz,0.,7).x*(1.-smoothstep(140.,550.,length(position.xz)));
        #ifdef SPLASHDOWN
        if(seconds>0. && seconds<16.){
          float r=length(position.xz);
          float d=r-1.8-3.3*seconds;
          local.y+=.55*smoothstep(0.,.3,seconds)*exp(-seconds*.32)
                   *sin(d*2.2+1.57)*exp(-.32*d*d)*smoothstep(1.4,2.6,r);
        }
        #endif
        vec4 view=modelViewMatrix*vec4(local,1.);
        eye=-transpose(mat3(modelViewMatrix))*view.xyz;
        gl_Position=projectionMatrix*view;
      }
    `,
    fragmentShader:
      spectrum +
      `
      varying vec3 local, eye;
      uniform vec3 sunDir;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*.1031);
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p, float footprint){
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        float v=mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
        return mix(v,.5,smoothstep(.35,1.2,footprint));
      }
      void main(){
        vec2 p=local.xz;
        float pixel=max(length(dFdx(p)),length(dFdy(p)));
        vec2 drift=vec2(.42,.16)*seconds;
        vec2 warp=vec2(noise(p*.13-drift*.1,pixel*.13),noise(p*.19+drift*.08,pixel*.19));
        vec3 sea=waves(p+warp*1.25,pixel,23);
        vec3 n=normalize(vec3(-sea.y,1.,-sea.z));
        vec3 view=normalize(eye), reflected=reflect(-view,n);
        float fresnel=.025+.975*pow(1.-clamp(dot(n,view),0.,1.),5.);
        float sun=max(0.,dot(reflected,sunDir));
        #ifdef SPLASHDOWN
        if(sunDir.y<0.)sun=0.;
        #endif
        float sky=smoothstep(-.18,.75,reflected.y);
        vec3 skyColor=mix(vec3(.76,.88,.96),vec3(.19,.49,.79),sky);
        float ripple=noise((p-drift)*1.9,pixel*1.9);
        float diffuse=max(0.,dot(n,sunDir));
        vec3 water=mix(vec3(.014,.115,.18),vec3(.025,.34,.41),clamp(.38+.22*sea.x+.56*(diffuse-sunDir.y),0.,1.));
        vec3 color=mix(water,skyColor,sqrt(fresnel));
        // Broaden the reflected disc where the reflection direction varies
        // across a pixel, conserving its energy instead of flashing white.
        vec3 dx=dFdx(reflected), dy=dFdy(reflected);
        float width=1.+490.*(dot(dx,dx)+dot(dy,dy))/12.;
        color+=vec3(1.,.95,.83)*(1.6*pow(sun,490./width)/width+.19*pow(sun,36.));
        // Broken foam around the hull and wind-blown whitecaps.
        vec2 q=abs(p)-vec2(26.,44.5);
        float hull=${ship ? "length(max(q,0.))+min(max(q.x,q.y),0.)" : "100."};
        color*=.6+.4*smoothstep(0.,5.,hull);
        float wash=1.-smoothstep(0.,.7+3.2*warp.x,hull);
        float crest=smoothstep(.65,1.25,sea.x+.28*warp.y)*smoothstep(.18,.72,warp.x);
        crest*=.5+.5*noise(p*.72-drift,pixel*.72);
        float foam=smoothstep(.83,1.28,ripple+.52*crest+.83*wash);
        #ifdef SPLASHDOWN
        float radius=length(p);
        if(seconds>0. && seconds<22.){
          float r=radius+.95*(warp.x+warp.y-1.)+.32*(ripple-.5);
          float front=1.85+3.3*seconds;
          float wave=abs(r-front)/(.68+.16*seconds);
          float rim=(1.-smoothstep(.35,1.7,wave))*(1.-smoothstep(1.,9.,seconds));
          float churn=(1.-smoothstep(1.8,min(front+1.,8.+.42*seconds),r))
                     *(1.-smoothstep(1.,21.,seconds));
          float bubbles=.6*ripple+.4*noise(p*.78-drift*.7,pixel*.78);
          foam=max(foam,smoothstep(0.,.14,seconds)*smoothstep(.63,1.14,bubbles+max(churn,rim)*.74));
        }
        color*=.72+.28*smoothstep(1.6,3.5,radius+max(-seconds,0.)*5.);
        #endif
        color=mix(color,vec3(.85,.96,.98),foam);
        float dist=length(eye);
        color=mix(color,vec3(.72,.84,.94),1.-exp(-dist*.00052));
        #ifdef SPLASHDOWN
        // Match the distant Pacific in earth.glsl through sunrise.
        color*=mix(vec3(.18,.24,.38),vec3(1.),smoothstep(-.2,.1,sunDir.y));
        #endif
        gl_FragColor=vec4(color,1.-smoothstep(700.,3950.,dist));
      }
    `,
  });
  return new T.Mesh(geometry, material);
}

// Match the seven displacement bands used by the vertex shader. Sampling
// absolute time keeps buoyancy deterministic across seeks and reverse play.
export function surfaceHeight(x, z, t) {
  let height = swell.z * Math.sin(x * swell.x + z * swell.y - t * swell.w);
  let k = 0.105,
    dx = 0.94,
    dz = 0.342;
  for (let i = 0; i < 7; i++) {
    let phase = k * (dx * x + dz * z) - Math.sqrt(9.81 * k) * t + i * 4.13;
    phase +=
      1.25 *
      Math.sin(
        0.28 * k * (dz * x - dx * z) + i * 3.9 - 0.35 * Math.sqrt(k) * t,
      );
    const crest = Math.sin(phase);
    height += (0.061 * k ** 0.135 * (crest + 0.11 * crest * crest)) / k;
    const angle = 0.98 * Math.sin(i * 2.39) + 0.36 * Math.cos(i * 4.39);
    dx = Math.cos(angle);
    dz = Math.sin(angle);
    k *= 1.37;
  }
  return height;
}

// Fit a plane across the waterline, averaging out short chop.
export function moveDeck(deck, seconds) {
  let h = 0,
    xh = 0,
    zh = 0,
    xx = 0,
    zz = 0;
  for (let i = -3; i <= 3; i++)
    for (let j = -5; j <= 5; j++) {
      const x = i * 7.5,
        z = j * 8;
      const y = surfaceHeight(x, z, seconds);
      h += y;
      xh += x * y;
      zh += z * y;
      xx += x * x;
      zz += z * z;
    }
  deck.position.y = h / 77;
  deck.rotation.set(-Math.atan(zh / zz), 0, Math.atan(xh / xx));
}
