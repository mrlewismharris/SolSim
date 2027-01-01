import * as T from "three";
import clouds from "../shaders/spirit-clouds.glsl?raw";
import { events as e } from "./spirit-events.mjs";
import { fieldLight } from "./wright-daylight.js";

const { smoothstep, lerp } = T.MathUtils;

// Reconstructed weather windows, in seconds from takeoff. The showers,
// obscured horizon and ice follow the clock even when scrubbing backwards.
export function spiritWeather(scene) {
  const key = fieldLight(scene);
  const fill = scene.children.find(node => node.isHemisphereLight);
  const haze = scene.fog = new T.FogExp2();
  const lamps = new T.PointLight(0xffc17c,0,95,1.5);
  scene.add(lamps);
  const data = new Uint8Array(256*256);
  let seed = 1927;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i=0; i<data.length; i++) data[i] = random()*256;
  const grain = new T.DataTexture(data,256,256,T.RedFormat);
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.generateMipmaps = true;
  grain.magFilter = T.LinearFilter;
  grain.minFilter = T.LinearMipmapLinearFilter;
  grain.needsUpdate = true;
  const uniforms = {
    grain: { value:grain }, drift: { value:new T.Vector2() },
    sun: { value:new T.Vector3() }, moon: { value:new T.Vector3() },
    horizon: { value:haze.color }, height: { value:0 },
    day: { value:0 }, twilight: { value:0 }, cover: { value:0 },
    bank: { value:0 }, mist: { value:0 },
  };
  const vertexShader = `
    varying vec3 ray;
    void main() {
      ray = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      #ifndef STRATUS
        gl_Position.z = gl_Position.w;
      #endif
    }`;
  const sky = new T.Mesh(new T.SphereGeometry(100000,48,24),new T.ShaderMaterial({
    uniforms, vertexShader, fragmentShader:clouds,
    side:T.BackSide, depthTest:false, depthWrite:false,
  }));
  sky.renderOrder = -100;
  const layer = new T.Mesh(new T.PlaneGeometry(48000,48000).rotateX(-Math.PI/2),new T.ShaderMaterial({
    uniforms, vertexShader, fragmentShader:clouds, defines:{ STRATUS:1 },
    transparent:true, depthWrite:false,
  }));
  layer.renderOrder = -10;
  // Precipitation moves past the aircraft on the inbound leg. Express
  // its offset in the local storm frame, independent of camera and fps.
  const drops = new T.BufferGeometry();
  const origins = new Float32Array(3*1700);
  const points = new T.BufferAttribute(new Float32Array(origins.length*2),3);
  for (let i=0;i<origins.length;i++) origins[i] = 30*random();
  drops.setAttribute("position",points);
  const sleet = new T.LineSegments(drops,new T.LineBasicMaterial({
    color:0xc6def7, transparent:true, depthWrite:false,
  }));
  sleet.frustumCulled = false;
  scene.add(sky,layer,sleet);

  const flood = new T.Vector3(.3,.7,-.45);
  const blue = new T.Color(), rim = new T.Color(), amber = new T.Color();
  return (f, camera, sun, moon) => {
    const { t } = f;
    const ramp = (a,b) => smoothstep(t,a,b);
    const interval = (a,b,c,d) => ramp(a,b)*(1-ramp(c,d));
    const storm = interval(e.ice-26,e.ice-10,e.ice+15,e.ice+47);
    const blind = interval(69200,70300,78800,81300);
    const showers = interval(17400,20400,23800,27400);
    const mist = Math.max(storm,blind);
    const cover = .29+.56*(1-ramp(150,4700))+.63*showers+.7*mist;
    const bank = interval(41700,e.fog,67300,69500);
    const day = smoothstep(sun.y,-.075,.135);
    const twilight = smoothstep(sun.y,-.226,-.018);
    const paris = ramp(118000,119320);
    const landing = smoothstep(f.runwayX,-680,-238)*interval(e.touch-36,e.touch-8,e.end,e.end+5);
    sky.position.copy(camera.position);
    layer.visible = bank > 0;
    layer.position.y = -Math.max(25,f.altitude*1000*.61);
    uniforms.bank.value = bank;
    uniforms.height.value = f.altitude*1000;
    uniforms.day.value = day;
    uniforms.twilight.value = twilight;
    uniforms.sun.value.copy(sun);
    uniforms.moon.value.copy(moon);
    uniforms.mist.value = mist;
    uniforms.cover.value = cover;
    uniforms.drift.value.set(4400000*f.longitude-8*t,-6371000*f.latitude);
    haze.color.setRGB(.018+.084*paris,.032+.028*paris,.072)
      .lerp(rim.setRGB(.55,.248,.167),twilight)
      .lerp(blue.setRGB(.67,.778,.89),day)
      .lerp(blue.setRGB(.065,.103,.154),storm);
    // A high survey lens looks through less dense air. At flight height,
    // recover some contrast as the guided lens picks out a distant shore.
    const survey = smoothstep(camera.position.y, 500, 10000);
    const coast = f.landmark?.pin ? 1-smoothstep(camera.fov, 5, 24) : 0;
    haze.density = 1.75/(36500-17500*cover)*(1-Math.max(.78*survey, .46*coast))+mist*.012;
    // The ambient night exposure keeps the airframe readable over water.
    // At the airfield the warm spill comes from the hangar side.
    key.position.copy(sun).lerp(flood,landing).normalize().multiplyScalar(26);
    key.color.setRGB(1,.52,.27).lerp(amber.setRGB(1,.9,.785),smoothstep(sun.y,.025,.39));
    key.intensity = 2.84*smoothstep(sun.y,-.012,.17)*(1-.58*cover) + .87*landing;
    fill.intensity = .5+.23*day+.39*cover;
    fill.color.setRGB(.35,.576,1).lerp(blue.setRGB(.68,.814,1),day);
    fill.groundColor.setRGB(.127,.153,.215).lerp(amber.setRGB(1,.79,.52),day+landing);
    scene.environmentIntensity = lerp(.259,.52,day);
    scene.environmentRotation.y = -Math.atan2(sun.z,sun.x);
    lamps.position.set(0,8,-19);
    lamps.intensity = 135*landing;

    sleet.visible = storm > 0;
    if (!sleet.visible) return;
    sleet.material.opacity = storm*.33;
    const dt = t-e.ice;
    for (let i=0;i<origins.length;i+=3) {
      const wrap = (j,d) => T.MathUtils.euclideanModulo(origins[i+j]-d,30)-15;
      const x=wrap(0,42*dt), y=wrap(1,8*dt), z=wrap(2,-13*dt);
      points.setXYZ(i*2/3,x,y,z);
      points.setXYZ(i*2/3+1,x-.24,y-.046,z+.074);
    }
    points.needsUpdate = true;
  };
}
