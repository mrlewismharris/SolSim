import * as T from "three";
import { launchClouds } from "./launch-clouds.js";
import { padHeight } from "./griffin-events.mjs";

const { smoothstep: smooth, euclideanModulo: mod } = T.MathUtils;
const rand = i => mod(Math.sin(i * 86.41 + 3.73) * 43168.25, 1);

// Each parcel has a boiling rim and a diffuse core. Evaluate the illumination
// per fragment so a bank can shadow its own base and glow at its upper edge.
const steamShader = `
uniform highp sampler3D turbulence;
uniform vec4 engine;
uniform float night;
uniform vec3 sunlight;
varying vec2 st;
varying vec3 fromJet;
varying vec4 puff;
varying float clearance;
void main() {
  float r = length(st);
  if (r >= 1. || clearance < 0.) discard;
  vec3 q = vec3(st * 2.3, puff.x);
  vec4 a = texture(turbulence, q / 32.) - .5;
  vec4 b = texture(turbulence, (q * 2.6 + a.xyz * 1.7) / 32.) - .5;
  vec4 c = texture(turbulence, (q * 6.7 + b.wyx) / 32.) - .5;
  vec4 d = texture(turbulence, (q * 17. + c.yzw) / 32.) - .5;
  float eddy = dot(vec4(a.x, b.w, c.y, d.z), vec4(.36,.22,.11,.06));
  float mass = .78 - r + eddy;
  float mist = puff.w;
  float alpha = smoothstep(-.11,.14+.26*mist,mass) * (1.-smoothstep(.8,1.,r));
  alpha *= puff.y * smoothstep(0.,.15,clearance);
  if(alpha < .003) discard;
  vec2 xy = st + .55*a.zw + .4*b.xy + .23*c.xz + .12*d.wy;
  vec3 n = normalize(vec3(xy, sqrt(max(.045,.9-dot(xy,xy)))));
  float sky = .5+.5*dot(n,sunlight);
  vec3 day = mix(vec3(.22,.24,.27),vec3(1.,1.,.99),sky*.7 + .25*mist + eddy);
  vec3 shadow = vec3(.075,.081,.093) * (1.+n.y*.4+eddy) * (1.+1.9*mist);
  vec3 color = mix(day,shadow,night);
  // The moving flame lights the face towards the vehicle. Light passing
  // through the plume warms the thin edges facing away from the source.
  float distance2 = dot(fromJet,fromJet);
  float incidence = .5 - .5*dot(n,fromJet)*inversesqrt(distance2 + .01);
  float rim = 1.-smoothstep(.05,.58,mass);
  float glow = engine.w * (puff.z + 3800./(700.+distance2));
  glow *= max(.1, .33 + incidence*.95 + rim*.27 + eddy*1.75 + n.y*.2);
  // Transmitted light softens the backlit cores facing the ground cameras.
  float opticalDepth = dot(fromJet.xy, fromJet.xy) + .19*fromJet.z*fromJet.z;
  glow += engine.w * 1.32 * exp(-.00074*opticalDepth) * (.85+eddy);
  glow *= mix(.56,1.,night);
  color += vec3(1.,.78,.58) * glow + vec3(.15,.29,.5)*glow*glow;
  gl_FragColor = vec4(color, alpha);
}`;

// Forward scattering in the moist air around the engine clusters.
// This veil follows the bells. Opaque foreground structures still occlude it.
function haze(booster) {
  const power = { value: 0 };
  const glow = new T.Mesh(new T.PlaneGeometry(2,2), new T.ShaderMaterial({
    uniforms: { power },
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `
      varying vec2 st;
      void main() {
        st = position.xy;
        vec4 eye = modelViewMatrix * vec4(0.,0.,0.,1.);
        eye.xy += 83. * st;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      uniform float power;
      varying vec2 st;
      void main() {
        float d = dot(st,st);
        vec3 color = vec3(1.,.61,.38) * (.41*exp(-5.*d) + .65*exp(-30.*d));
        color += vec3(1.,.94,.79) * 1.48*exp(-106.*d);
        gl_FragColor = vec4(color * power * (1.-smoothstep(.52,1.,d)),1.);
      }`,
  }));
  glow.position.y = -50;
  glow.frustumCulled = false;
  glow.renderOrder = .5;
  booster.add(glow);
  return strength => {
    power.value = strength;
    glow.visible = strength > .001;
  };
}

export function falconExhaust(pad, booster, turbulence, heavy) {
  const height = heavy ? padHeight : 50 - 42.94;
  const scale = heavy ? 1 : .65;
  const night = { value: 0 };
  const vents = 52, wash = 44, trench = 104, rolls = 68;
  const { begin, puff: emit, draw } = launchClouds(vents + wash + trench + rolls,
    turbulence, steamShader, 0, { night });
  function puff(x, y, z, radius, phase, opacity, heat, steam) {
    emit(x * scale, y * scale, z * scale, radius * scale, phase, opacity, heat, steam);
  }
  const scatter = haze(booster);
  const fire = new T.PointLight(0xffad69, 0, 460);
  const bounce = new T.PointLight(0xff934b, 0, 235);
  fire.name = "Merlin exhaust";
  bounce.name = "Flame trench spill";
  // Keep the light count stable. Only redraw the six faces while the
  // plume is actually throwing moving shadows over the complex.
  fire.castShadow = true;
  fire.shadow.mapSize.set(512, 512);
  fire.shadow.camera.near = 1;
  fire.shadow.normalBias = .14;
  fire.shadow.bias = -.00025;
  fire.shadow.autoUpdate = false;
  fire.shadow.needsUpdate = true;
  fire.position.y = -48;
  bounce.position.y = height + 13 * scale;
  booster.add(fire);
  pad.add(bounce);
  const source = new T.Vector3();
  let last;
  return (camera, sun, t, altitude, darkness, ignition) => {
    if (!pad.visible) {
      fire.intensity = bounce.intensity = 0;
      scatter(0);
      return;
    }
    const thrust = smooth(t, ignition, -1.35) * (1-smooth(altitude, .12, .44));
    const impact = 1 - smooth(altitude, .024, .16);
    const pulse = thrust * (1+.039*Math.sin(t*43)+.025*Math.sin(t*75));
    // The lower single-core mount brings the source much closer to the
    // concrete. Reduce the reflected light to keep the jet visible by day.
    const spill = pulse * (heavy ? 1 : .09 + .09 * darkness);
    fire.intensity = 43500 * spill;
    if (pulse && t !== last) fire.shadow.needsUpdate = true;
    last = t;
    bounce.intensity = 10800 * spill * impact;
    scatter(scale * pulse * (.24 + darkness*.83) * (.54+.46*smooth(t,-1,2)));
    night.value = darkness;
    // Keep the ground field fixed through liftoff, with a source tracking the jet.
    if (!begin(pad, camera, sun, booster.localToWorld(source.set(0,-37,0)),
      scale * scale * pulse * (.4+.6*smooth(t,-1.7,1)), t > -180 && t < 43)) return;

    // Cold vents spilling from the oxygen lines on each core.
    for (let i=0; i<vents; i++) {
      const life = 2.7 + 2*rand(i);
      const age = mod(t/life+rand(i+88),1), release = t-age*life;
      const level = i%4 ? 41 : 57;
      const wind = age*age;
      const strength = smooth(release,-180,-145)*(1-smooth(release,-1.8,2));
      emit(1.7+wind*(4+6*rand(i+73)), level+height-4-14*age + rand(i+23)*2,
        (heavy && i%4 ? 4.24*(i%3-1) : 0) + wind*(6*rand(i+53)-2),
        1+5*age, i*1.7+age, .54*strength*smooth(age,0,.09)*(1-age), 0,1);
    }

    // Steam forced back over the deck and around the hold-downs.
    for (let i=0; i<wash; i++) {
      const age = mod(t+i*.097, 3.8), emission = t-age;
      const force = smooth(emission,ignition,-1.5)*(1-smooth(emission,3,7));
      const angle = i*2.4, distance = 3 + age*(3+7*rand(i+7));
      puff(distance*Math.cos(angle),height/scale-2+age*(2+rand(i)*6),
        distance*Math.sin(angle), 3.2 + age*4.2, i*.71+age*.46,
        .74*force*(1-smooth(age,1.2,3.8)), .62*Math.exp(-age),.69);
    }

    // Two fast, low fans along the trench. Steam slows down, spreads sideways
    // and curls upwards after it clears the ends of the concrete channel.
    for (let i=0; i<trench; i++) {
      const k = i+250;
      const age = t - (ignition + .18 + i*.11);
      if (age <= 0 || age > 26) continue;
      const sign = i%2 ? -1 : 1;
      const along = (91 + 78*rand(k)) * (1 - Math.exp(-age*.53));
      const fan = smooth(along,24,97);
      const side = (rand(k+36)-.5)*(6 + 58*fan);
      const r = 5 + fan*10 + Math.min(age,8)*(1.6+rand(k+2));
      const y = 5 + fan*(2+rand(k+7)*6) + Math.max(0,age-1)*(1.1+rand(k+8)*2.7);
      const fade = smooth(age,0,.26)*(1-smooth(age,9,26))*(1-smooth(t-age,4,9));
      puff(side+age*1.8,y,sign*along,r,k*.83+age*.27,.93*fade,.12,.32+.33*rand(k+4));
    }

    // Delayed, buoyant banks over the two exits and the sides of the deck.
    for (let i=0; i<rolls; i++) {
      const k = i+620;
      const age = t - (-2.1 + i*.124);
      if (age <= 0) continue;
      const primary = i%4 < 2, sign = i%2 ? -1 : 1;
      const f = 1-Math.exp(-age*.48);
      const travel = f * (35 + rand(k)*54) + 1.7*age;
      const across = (rand(k+1)-.5)*travel*.79;
      const radius = 5+f*13+Math.min(13,age)*(1.1 + 1.4*rand(k+3));
      const y = 6 + (primary?0:5) + (1.7+rand(k+8)*4.1)*age + Math.max(0,age-6)*3;
      const fade = smooth(age,0,.65)*(1-smooth(age,10,34));
      puff((primary ? across : sign*travel*.72)+age*2.1, y,
        primary ? sign*(40+travel) : across, radius, k*1.34+age*.2,
        .91*fade, .05, .14+.47*rand(k+9));
    }
    draw(camera);
  };
}
