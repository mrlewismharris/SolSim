import { directAircraft } from "../rendering/cinematic-frame.js";
import { aimAircraft } from "../camera/guide-focus.mjs";
import * as T from "three";
import { frameCapture } from "../camera/photo.js";
import { fieldLight } from "./wright-daylight.js";
import { wrightFrame } from "../camera/wright-broadcast.mjs";
import { addWrightCards } from "./wright-inspection.js";
import { attitude } from "./wright-flight.js";
import { createWrightAirframe } from "./wright-airframe.js";
import { createWrightPeople } from "./wright-people.js";
import { createWrightSite } from "./wright-site.js";

// Winter maritime haze with a broken high cloud layer advecting south.
// Sample from view direction so camera cuts and timeline seeks agree.
function atmosphere() {
  const bytes = new Uint8Array(256 * 256);
  let seed = 19031217;
  for (let i = 0; i < bytes.length; i++) {
    seed = Math.imul(1664525, seed) + 1013904223 | 0;
    bytes[i] = seed >>> 24;
  }
  const noise = new T.DataTexture(bytes,256,256,T.RedFormat);
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.minFilter = T.LinearMipMapLinearFilter;
  noise.magFilter = T.LinearFilter;
  noise.generateMipmaps = noise.needsUpdate = true;
  const material = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    uniforms: { sun: { value: new T.Vector3() }, clock: { value: 0 }, cloud: { value: noise } },
    vertexShader: `
      varying vec3 dir;
      void main(){
        dir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      uniform vec3 sun;
      uniform float clock;
      uniform sampler2D cloud;
      varying vec3 dir;
      float skyNoise(vec2 p) {
        float k=.0, weight=.503;
        for(int i=0;i<6;i++){
          k += weight*texture2D(cloud,p/256.).r;
          weight *= .505;
          p = mat2(1.73,1.12,-1.12,1.73)*p;
        }
        return k;
      }
      void main(){
        vec3 d=normalize(dir);
        float mu=max(0.,dot(d,sun));
        float alt=max(d.y,0.);
        // Two cloud heights give the distant banks and high wisps different
        // apparent speeds. Curve the bearing near the horizon so the layers
        // converge without stretching a single row of noise across the sky.
        float haze=exp(-6.7*alt);
        vec3 zenith=mix(vec3(.067,.207,.443),vec3(.20,.358,.534),sqrt(haze));
        vec3 sky=mix(zenith,vec3(.78,.767,.718),haze);
        vec2 p=d.xz*inversesqrt(alt*alt+.006);
        vec2 lower=p*vec2(2.4,3.35)+vec2(clock*.019,0.);
        float swell=skyNoise(lower*.49);
        float n=skyNoise(lower+vec2(swell*.84,0.));
        float wisps=skyNoise(p*vec2(1.6,5.7)+vec2(clock*.006,37.));
        float distanceFade=1.-exp(-10.*alt);
        float veil=smoothstep(.49,.82,wisps)*distanceFade;
        float bank=(n-.5)*.68+(swell-.5)*.32;
        float cover=smoothstep(.017,.19,bank)*distanceFade;
        float rim=pow(mu,8.);
        vec3 cloud=mix(vec3(.39,.487,.624),vec3(.982,.966,.93),
          smoothstep(.32,.74,n-.45*bank+.27*alt+.14*rim));
        sky=mix(sky,vec3(.87,.906,.945),.54*veil);
        sky=mix(sky,cloud,cover*.94);
        sky+=vec3(.32,.245,.15)*rim+vec3(.51,.415,.28)*pow(mu,64.);
        sky+=vec3(1.,.97,.889)*pow(mu,2600.);
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new T.Mesh(new T.SphereGeometry(3100,48,32),material);
  sky.renderOrder = -100;
  return sky;
}

function setup() {
  const scene = new T.Scene();
  scene.fog = new T.FogExp2(0xe4e3d8,.0019);
  const site = createWrightSite(), plane = createWrightAirframe(), people = createWrightPeople();
  const sky = atmosphere();
  const sun = fieldLight(scene);
  scene.add(site.root, plane.root, people.ground, sky);
  plane.root.add(people.pilot);
  addWrightCards(plane, site, people);
  return { scene, site, plane, people, sky, sun };
}

let model;
export function drawWright(renderer, camera, flight, view, layout, daylight) {
  model ??= setup();
  const { scene, site, plane, people, sky, sun } = model;
  const f = flight.wright;
  site.update(f, daylight);
  plane.update(f);
  people.update(f, daylight);
  plane.root.position.set(f.x,f.y,f.z);
  plane.root.rotation.copy(attitude(f));
  scene.environmentRotation.y = -Math.atan2(daylight.z,daylight.x);
  sun.target.position.set(f.x, 1, f.z);
  sun.position.copy(sun.target.position).addScaledVector(daylight,30);
  sky.material.uniforms.sun.value.copy(daylight);
  sky.material.uniforms.clock.value = f.time;
  const { left, right, bottom } = layout;
  const room = layout.room ?? {
    width: Math.max(.28,(innerWidth-left-right)/innerHeight),
    height: Math.max(.24,1-(bottom+135)/innerHeight),
  };
  const shot = wrightFrame(flight, view, room);
  const framing = aimAircraft(camera, shot, view, room, layout.landmark);
  const shift = (left-right)/(2*innerHeight);
  const lift = bottom/(2*innerHeight);
  camera.setViewOffset(camera.aspect,1,-view.offset.x*framing/2-shift,view.offset.y*framing/2+lift,camera.aspect,1);
  directAircraft(camera, view, plane.root, flight, 6);
  sky.position.copy(camera.position);
  frameCapture(camera, view);
  camera.updateMatrixWorld();
  renderer.clear();
  renderer.render(scene, camera);
  return { shift, lift, plane: plane.root, scene };
}
