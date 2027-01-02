import * as T from "three";
import { createBoosterTrail } from "./artemis2-trail.mjs";
import { launchClouds } from "./launch-clouds.js";

const { smoothstep: smooth, euclideanModulo: mod } = T.MathUtils;
const rand = (i) => mod(Math.sin(i * 32.867 + 11.79) * 41426.87, 1);

// Cool illumination from the tower and hydrogen exhaust, then strong
// amber light from the two solid motors. Folded edges scatter more light.
export const steam = `
  uniform highp sampler3D turbulence;
  uniform vec4 engine;
  uniform float solids, daylight;
  uniform vec3 sunlight;
  varying vec2 st;
  varying vec4 puff;
  varying vec3 fromJet;
  varying float clearance;
  void main(){
    float r=length(st);
    if(r>=1. || clearance<0.) discard;
    vec3 q=vec3(st*2.7,puff.x);
    vec4 a=texture(turbulence,q/32.)-.5;
    vec4 b=texture(turbulence,(q*2.4+a.xyz*2.)/32.)-.5;
    vec4 c=texture(turbulence,(q*6.1+b.wyx)/32.)-.5;
    vec4 d=texture(turbulence,(q*16.+c.yzw)/32.)-.5;
    float eddy=dot(vec4(a.x,b.w,c.y,d.z),vec4(.4,.26,.11,.06));
    float mass=.72-r+eddy;
    float alpha=smoothstep(-.16,.15+puff.w*.33,mass)*puff.y*
      smoothstep(0.,.21,clearance)*(1.-smoothstep(.76,1.,r));
    if(alpha<.003) discard;
    vec2 xy=st+.56*a.zw+.36*b.xy+.22*c.xz+.1*d.wy;
    vec3 n=normalize(vec3(xy,sqrt(max(.04,.9-dot(xy,xy)))));
    float dist=dot(fromJet,fromJet);
    float rim=1.-smoothstep(.06,.58,mass);
    float facing=.5-.5*dot(n,fromJet)*inversesqrt(dist+.01);
    float backlight=exp(-.001*dot(fromJet.xy,fromJet.xy)-.01*abs(fromJet.z));
    float brightness=puff.z+engine.w*(3350./(1870.+dist)+.78*backlight);
    float intensity=max(0.,.2+.95*facing+.5*rim+2.*eddy+.16*n.y)*brightness;
    vec3 hue=mix(vec3(.47,.69,1.),vec3(1.,.48,.22),solids);
    vec3 cold=vec3(.13,.15,.19)*(.85+1.6*puff.w)*(1.+n.y*.4+eddy);
    float lit=.5+.5*dot(sunlight,n);
    vec3 warm=mix(vec3(.62,.58,.54),vec3(.99,.97,.96),puff.w);
    cold=mix(cold,warm*(.42+lit*.65+eddy*.36),daylight);
    vec3 hot=hue*intensity+vec3(.11,.19,.28)*intensity*intensity;
    gl_FragColor=vec4(cold+hot,alpha);
  }`;

export function artemisBoosterSmoke(scene, turbulence) {
  const track = createBoosterTrail();
  const { begin, puff, draw } = launchClouds(124, turbulence, steam, 2000,
    { solids: { value: 1 }, daylight: { value: 1 } });
  return (flight, camera, sun) => {
    const active = flight.t > 0 && flight.t < flight.e.boosters + 2;
    if (!begin(scene, camera, sun, flight.mount.origin, 1, active)) return;
    track(flight, puff);
    draw(camera);
  };
}

// Render the moving spark and water streaks as two batches. Each particle
// follows a ballistic path evaluated from its emission time on every seek.
export function streaks(pad, count, sparks) {
  const geometry = new T.BufferGeometry();
  const position = new T.Float32BufferAttribute(new Float32Array(count * 6), 3);
  geometry.setAttribute("position", position);
  const material = new T.LineBasicMaterial({
    color: sparks ? 0xffb155 : 0x94bce7,
    blending: sparks ? T.AdditiveBlending : T.NormalBlending,
    transparent: true,
    depthWrite: false,
  });
  const lines = new T.LineSegments(geometry, material);
  lines.frustumCulled = false;
  lines.name = sparks ? "Hydrogen burn-off igniters" : "Sound suppression sprays";
  pad.add(lines);
  const seeds = Array.from({ length: count }, (_, i) => [rand(i + 3), rand(i + 600), rand(i + 1200)]);
  return (t, start, end) => {
    lines.visible = t > start && t < end;
    if (!lines.visible) return;
    material.opacity = (sparks ? 1.25 : 0.28) * smooth(t, start, start + 0.4) * (1 - smooth(t, end - 1, end));
    for (let i = 0; i < count; i++) {
      const [a, b, c] = seeds[i];
      const age = mod(t * (1 + a * 0.22) + b, sparks ? 0.37 : 0.62);
      const side = i % 2 ? 1 : -1,
        bank = i % 4 < 2 ? 1 : -1;
      for (let k = 0; k < 2; k++) {
        const u = Math.max(0, age - (sparks ? 0.012 : 0.035) * k);
        const x = side * (5.27 - u * (sparks ? 10 + 6 * a : 3.4 + 3 * a));
        const y = (sparks ? 0.51 : 1) + u * ((sparks ? 1.25 : 0) + 4 * c - 1) - 4.905 * u * u;
        const z = bank * (sparks ? 1.6 : 1.3 + 2.6 * ((i % 16) >> 2)) + u * (b - 0.5) * 3.4;
        position.setXYZ(2 * i + k, x, y, z);
      }
    }
    position.needsUpdate = true;
  };
}

export function artemisWater(pad, turbulence, crewed = false) {
  const solids = { value: 0 };
  const daylight = { value: Number(crewed) };
  const { begin, puff, draw } = launchClouds(268, turbulence, steam, 26.8, { solids, daylight });
  const sparks = streaks(pad, 500, true),
    spray = streaks(pad, 2120, false);
  const fire = new T.PointLight(0xffa753, 0, 245);
  fire.position.y = -6;
  pad.add(fire);
  const source = new T.Vector3();
  return (flight, camera, sun) => {
    const { t, e, engines } = flight;
    const core = engines.rs25.reduce((a, b) => a + b, 0) / 4;
    solids.value = engines.srb[0];
    const light = core * 0.22 + solids.value;
    const pulse = light * (1 + 0.038 * Math.sin(t * 33) + 0.042 * Math.cos(t * 14));
    const wash = 1 - smooth(t, e.lift + 3, e.lift + 9);
    fire.color.setHex(solids.value > 0 ? 0xffa352 : 0x80bcff);
    fire.intensity = 9500 * pulse * wash;
    sparks(t, e.sparks, e.ignite + 3);
    spray(t, e.deluge, e.lift + 13);
    if (flight.mount) source.copy(flight.mount.origin);
    else pad.localToWorld(source.set(0, 1000 * flight.altitude, 0));
    if (!begin(pad, camera, sun, source, pulse, t < 43)) return;

    // Cold gas at the intertank and ICPS connections spills downwind.
    for (let i = 0; i < 42; i++) {
      const u = mod(t / (3 + rand(i)) + rand(i + 128), 1);
      const upper = i % 3 === 0;
      const rate = 1 - smooth(t - u * 3, e.ignite - 1, e.lift + 0.4);
      puff(
        (upper ? -3 : -5) - u * 6,
        (upper ? 73 : 43) - 12 * u,
        u * (7 + rand(i + 32) * 7),
        1.1 + 4 * u,
        i * 1.79 + u,
        rate * 0.58 * smooth(u, 0, 0.11) * (1 - u),
        0,
        1,
      );
    }
    // Droplets and steam escape the throat before the solid motors light.
    for (let i = 0; i < 54; i++) {
      const age = mod(t + 0.139 * i, 3.4);
      const emitted = t - age;
      const water = smooth(emitted, e.deluge, e.deluge + 2) * (1 - smooth(emitted, 6, 13));
      const hot = smooth(emitted, e.ignite, e.ignite + 4) * (1 - smooth(emitted, 4, 7));
      const drift = age * (3 + rand(i) * 5);
      puff(
        (4 + drift) * Math.cos(i * 2.4),
        -0.6 + age * (1 + hot * rand(i + 51) * 5),
        (5 + drift) * Math.sin(i * 2.4),
        1.4 + age * (2 + hot * 3),
        i * 0.73 + age * 0.75,
        (0.11 * water + 0.45 * hot) * (1 - smooth(age, 0.5, 3.4)),
        0.1 * hot,
        0.92,
      );
    }
    // The asymmetric 39B deflector sends *both* types of exhaust north.
    // The fan widens after passing the lip at X = −68.58 m.
    for (let i = 0; i < 104; i++) {
      const emitted = e.ignite + 0.19 + i * 0.135;
      const age = t - emitted;
      if (age < 0 || age >= 28) continue;
      const k = i + 212;
      const force = smooth(emitted, e.ignite, e.ignite + 2.9) * (1 - smooth(emitted, 4.7, 7.8));
      const solid = smooth(emitted, e.lift, e.lift + 0.4);
      const along = (122 + 74 * rand(k) + solid * 78) * (1 - Math.exp(-age * 0.53));
      const fan = smooth(along, 48, 96);
      const side = (rand(k + 13) - 0.5) * (7 + fan * (64 + age * 4));
      const buoyant = Math.max(0, age - 0.8) * (1 + 3 * rand(k + 7));
      const radius = 6 + fan * (9 + 6 * solid) + Math.min(age, 11) * (1.4 + 1.9 * rand(k + 16));
      puff(
        -along,
        -20 + fan * 8 + buoyant,
        side + age * 1.4,
        radius,
        k * 0.39 + age * 0.45,
        0.94 * force * smooth(age, 0, 0.18) * (1 - smooth(age, 10, 28)),
        0.11 * wash,
        0.32,
      );
    }
    for (let i = 0; i < 68; i++) {
      const age = t - (e.lift + i * 0.112);
      if (age <= 0) continue;
      const k = i + 452;
      const radial = (1 - Math.exp(-age * 0.52)) * (30 + rand(k) * 36);
      const angle = i * 2.4;
      const y = -2 + (1.8 + 3.5 * rand(k + 12)) * age;
      const radius = 6 + Math.min(13, age) * (2.1 + 1.7 * rand(k + 3));
      puff(
        radial * Math.cos(angle),
        y,
        radial * Math.sin(angle) + age * 1.5,
        radius,
        k * 1.83 + age * 0.37,
        0.94 * smooth(age, 0, 0.47) * (1 - smooth(age, 12, 34)),
        0.12 * wash,
        0.23,
      );
    }
    draw(camera);
  };
}
