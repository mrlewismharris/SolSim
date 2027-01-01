import * as T from "three";
import { surfaceHeight } from "./ocean";

const smooth = T.MathUtils.smoothstep;

// A fixed distribution of jets around the heat shield keeps the splash
// identical on replay, even when stepping backwards through contact.
export function createSpray(world) {
  const geometry = new T.InstancedBufferGeometry().copy(
    new T.PlaneGeometry(2, 2),
  );
  const jets = [];
  const random = T.MathUtils.seededRandom;
  let seed = 1107;
  const rand = () => random(seed++);
  for (let i = 0; i < 1200; i++) {
    const a = 2 * Math.PI * rand();
    const lobe = 0.5 + 0.28 * Math.sin(7 * a) + 0.22 * Math.cos(13 * a);
    const speed = 2 + rand() * 4 + 2 * lobe;
    const rise = (4 + 5 * lobe) * (0.36 + 0.8 * rand());
    const mist = i < 240;
    jets.push(
      Math.cos(a),
      Math.sin(a),
      speed,
      rise,
      rand() ** 2 * 0.31,
      rand(),
      mist ? 1 : 0,
      rand(),
    );
  }
  const buffer = new T.InstancedInterleavedBuffer(new Float32Array(jets), 8);
  geometry.setAttribute("jet", new T.InterleavedBufferAttribute(buffer, 4, 0));
  geometry.setAttribute(
    "params",
    new T.InterleavedBufferAttribute(buffer, 4, 4),
  );
  geometry.instanceCount = jets.length / 8;
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { seconds: { value: 0 } },
    vertexShader: `
      attribute vec4 jet,params;
      uniform float seconds;
      varying vec2 local;
      varying float alpha,light;
      void main(){
        float t=max(0.,seconds-params.x);
        float mist=params.z;
        float radius=1.65+jet.z*t/(1.+.36*t);
        float h=t*(jet.w-4.905*t);
        // Fine spray hangs in the air after the heavier drops fall back.
        h=mix(h,jet.w*t*exp(-1.35*t)-.33*t*t,mist);
        vec3 centre=vec3(jet.x*radius,h,jet.y*radius);
        vec4 eye=modelViewMatrix*vec4(centre,1.);
        vec3 velocity=vec3(jet.x*jet.z,jet.w-9.81*t,jet.y*jet.z);
        vec2 axis=normalize((mat3(modelViewMatrix)*velocity).xy+vec2(.0001));
        float size=mix(.025+.09*params.y,.24+.52*params.y+.55*t,mist);
        vec2 stretch=mix(vec2(.62,1.+.18*length(velocity)),vec2(1.),mist);
        eye.xy+=mat2(axis.y,-axis.x,axis.x,axis.y)*(position.xy*stretch*size);
        gl_Position=projectionMatrix*eye;
        local=position.xy;
        light=clamp(.2+.21*h+.32*params.w,0.,1.);
        alpha=smoothstep(0.,.05,t)*mix(.96*(1.-smoothstep(-.1,.5,-h)),
          .45*(1.-smoothstep(.35,1.6+params.w,t)),mist);
      }`,
    fragmentShader: `
      varying vec2 local;
      varying float alpha,light;
      void main(){
        float edge=max(0.,1.-dot(local,local));
        gl_FragColor=vec4(mix(vec3(.55,.76,.86),vec3(1.),light),alpha*edge*edge);
      }`,
  });
  const spray = new T.Mesh(geometry, material);
  spray.frustumCulled = false;
  spray.renderOrder = 2;
  const contact = surfaceHeight(0, 0, 0);
  spray.position.y = contact - 1;
  world.add(spray);

  return function sprayAt(dt) {
    spray.visible = dt > 0 && dt < 3;
    material.uniforms.seconds.value = dt;
  };
}

export function createSplashdown(world) {
  const spray = createSpray(world);
  const contact = surfaceHeight(0, 0, 0);
  return function update(dt, vehicle, chutes, deployed, collar, bags) {
    spray(dt);
    const elapsed = T.MathUtils.clamp(dt, 0, 6);
    const heave = dt >= 0 ? surfaceHeight(0, 0, dt) : 0;
    // The shield is 1.46 m below the origin and mean sea level is -1 m.
    if (dt < 0) {
      vehicle.position.y += (contact + 0.46) * smooth(dt, -1, 0);
    } else {
      const damping = Math.exp(-2.1 * dt);
      vehicle.position.y +=
        heave -
        0.08 +
        damping * (0.54 * Math.cos(4 * dt) - 1.2 * Math.sin(4 * dt)) -
        0.2 * (1 - Math.cos(vehicle.rotation.z));
      const slope =
        (surfaceHeight(1.6, 0, dt) - surfaceHeight(-1.6, 0, dt)) / 3.2;
      vehicle.rotation.z +=
        0.17 * damping * Math.sin(5 * dt) + 0.65 * slope * smooth(dt, 0, 1);
    }
    collar.position.y = heave - 0.75;
    for (const bag of bags) bag.position.y = 1.4 + heave;

    // Released lines drop first. The canopies drift downwind and flatten.
    const release = smooth(dt, 0.28, 1.3);
    const drift = elapsed * release;
    chutes.position.set(
      4 * drift,
      1.7 +
        vehicle.position.y * (1 - release) -
        3 * release -
        6 * smooth(dt, 4.6, 6),
      -2 * drift,
    );
    chutes.scale.setScalar(deployed);
    for (const [i, chute] of chutes.children.entries()) {
      // Tilt each canopy with its lines, staggering the leeward edges.
      const fall = smooth(dt, 0.2, 4.25 + i * 0.38);
      chute.scale.set(1 - 0.32 * fall, 1 - 0.999 * fall, 1 - 0.48 * fall);
      chute.rotation.z = -(0.26 + 0.1 * i) * fall;
      chute.rotation.x = (i - 1) * 0.28 * fall;
    }
  };
}
