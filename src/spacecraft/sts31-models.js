import * as T from "three";
import { missionLighting } from "../rendering/mission-lighting.js";
import { updateModelShadow } from "../rendering/model-shadows.js";
import { group, reflectionProbe, v } from "./griffin-hardware.js";
import { hardwareDetail } from "./hardware-detail.js";
import { createJets, prepareBoosterPlume } from "./engine-jets.js";
import { launchClouds, launchNoise } from "./launch-clouds.js";
import { finishes } from "./artemis-hardware.js";
import { steam, streaks } from "./artemis-water.js";
import { createBoosterTrail } from "./artemis2-trail.mjs";
import { buildOrbiter, ssme, ssmeAxes, oms, rcs } from "./sts31-orbiter.js";
import { sts31, events } from "./sts31-events.mjs";
import { sts31Orbit } from "./sts31-orbit.js";
import { padRotation, sill } from "./sts31-pose.mjs";
import { createStack, identify } from "./sts31-stack.js";
import { createShuttlePad } from "./sts31-pad.js";
import { edwards } from "./sts31-edwards.js";

const ramp = T.MathUtils.smoothstep;
const rand = i => T.MathUtils.euclideanModulo(Math.sin(i * 7.321 + 1.23) * 23309.1, 1);

// Analytic, translucent shock layer, swept back from the nose cap and
// both RCC wing edges. Soften both sides and advect the glow downstream.
function entryGlow(vehicle) {
  const energy = { value: 0 }, time = { value: 0 };
  const section = new T.CatmullRomCurve3([
    v(19.15,-2.72,0), v(18,-3.58,1.28), v(14,-4.07,2.29), v(10.5,-4.11,2.93),
    v(1.1,-4.16,4.52), v(-2.33,-4.16,5.73), v(-8.4,-3.98,11.72), v(-11.2,-3.81,12.64),
  ]);
  const geometry = new T.PlaneGeometry(1, 1, 112, 36);
  const { uv, position } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    const span = 2 * uv.getX(i) - 1;
    const edge = section.getPointAt(Math.abs(span));
    const d = (uv.getY(i) - .25) * 4;
    const flow = 2.8 * d * Math.abs(d);
    const wrap = Math.max(0, flow - 1.2);
    position.setXYZ(i, edge.x - flow, edge.y + .63 * wrap - .63 * d,
      Math.sign(span) * (edge.z + Math.abs(span) * wrap * .34));
  }
  const material = new T.ShaderMaterial({
    uniforms: { energy, time }, side: T.DoubleSide, transparent: true,
    blending: T.AdditiveBlending, depthWrite: false, forceSinglePass: true,
    vertexShader: `
      varying vec2 surface;
      void main(){
        surface = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 surface;
      uniform float energy, time;
      void main(){
        float span = abs(surface.x * 2. - 1.);
        float d = (surface.y - .25) * 4.;
        float wave = cos(85. * span + 4. * d - time * 9.);
        float wake = (.84 + .16 * wave) * exp(-1.25 * abs(d));
        float edge = exp(-12. * d * d) * (1. - .53 * span);
        vec3 light = vec3(1.,.14,.024) * wake + vec3(1.,.76,.5) * edge;
        light *= smoothstep(-1.,-.18,d) * (1. - smoothstep(1.45,3.,d));
        gl_FragColor = vec4(light, energy * (1. - smoothstep(.91,1.,span)));
        #include <colorspace_fragment>
      }`,
  });
  const layer = new T.Mesh(geometry, material);
  vehicle.add(layer);
  return (heat, t) => {
    layer.visible = heat > .001;
    energy.value = heat;
    time.value = t % (2 * Math.PI);
  };
}

function exhaust(vehicle, stack, jets) {
  const hydrogen = { fringe: [.22, .46, 1], brightness: 1.08, flare: .16 };
  const hot = { fringe: [1, .49, .24], brightness: 1.2 };
  const main = ssme.map((p,i) => jets.jet(vehicle, ...p.toArray(), 1.19, i, hydrogen, ssmeAxes[i]));
  const orbital = oms.map((p,i) => jets.jet(vehicle, ...p.toArray(), .59, i, hot, v(-1,0,0)));
  const attitude = rcs.map((p,i) => jets.jet(vehicle, ...p.toArray(), .118, i, hot, v(Math.sign(p.x),0,0)));
  const solids = stack.boosters.map(({ unit }, i) => jets.jet(unit, 0, 0, 0, 1.51, i));
  const separation = stack.boosters.flatMap(({ unit, motors }) => motors.map(({ tip, direction }, i) =>
    jets.jet(unit, ...tip.toArray(), .11, i, hot, direction)));
  const glow = new T.PointLight(0xffab72, 0, 98);
  vehicle.add(glow);
  const shock = entryGlow(vehicle);
  return ({ engines, altitude, t, e }) => {
    jets.setTime(t, altitude);
    const space = ramp(altitude, 4, 50);
    const limit = altitude * 1000 + 18;
    main.forEach((fire, i) => fire(engines.ssme[i], 35 + 62 * space, .085 + space * .25, limit + 3));
    solids.forEach((fire, i) => fire(engines.srb[i], 95 + 73 * space, .14 + space * .25, limit));
    const dt = t - e.split;
    for (const fire of separation) fire(ramp(dt, 0, .047) * (1 - ramp(dt, .78, 1.02)), 5.4, .22);
    orbital.forEach((fire, i) => fire(engines.oms[i], 12, .29));
    attitude.forEach((fire, i) => fire(engines.rcs[i], 4.13, .31));
    const heat = ramp(t, e.entry + 95, e.peak) * (1 - ramp(t, e.peak, e.taem - 100));
    shock(heat, t);
    glow.color.setHex(heat ? 0xff4516 : engines.srb[0] ? 0xffa34a : 0x9ebeff);
    glow.position.set(heat ? 10 : -19, heat ? -7 : -3, 0);
    glow.intensity = (heat * 326 + engines.ssme[0] * 275 + engines.srb[0] * 2630 +
      engines.oms[0] * 26) * (1 + .04 * Math.cos(59 * t));
  };
}

function clouds(world, pad, noise) {
  const solids = { value: 0 }, daylight = { value: 1 };
  const vapour = launchClouds(240, noise, steam, 26.8, { solids, daylight });
  const smoke = launchClouds(124, noise, steam, 2000, { solids: {value: 1}, daylight });
  const trail = createBoosterTrail(
    t => sts31Orbit(new Date(sts31.start + t * 1000)).pos.flight.point, events.leftCut, events.split);
  const spray = streaks(pad, 1380, false);
  const mast = group(pad, sill, 2.5, 0);
  mast.rotation.y = Math.PI / 2;
  const sparks = streaks(mast, 530, true);
  return (f, camera, sun) => {
    const { t, e, pose, engines } = f;
    if (smoke.begin(world, camera, sun, pose.base, 1, t > 0 && t < e.split + 2)) {
      trail({ ...f, mount: { origin: pose.base } }, smoke.puff);
      smoke.draw(camera);
    }
    if (!pad.visible) return;
    sparks(t, e.sparks, e.ignite + 3);
    spray(t, e.deluge, 12);
    solids.value = engines.srb[0];
    const power = (solids.value + .14 * engines.ssme[0]) * (1 - ramp(t, 3, 10));
    if (!vapour.begin(pad, camera, sun, pose.base, power, t < 39)) return;
    for (let i = 0; i < 26; i++) {
      const age = T.MathUtils.euclideanModulo(t + i * .161, 4);
      vapour.puff(-3.6, 39 - age * 3, 1.3 + age * 3, 1.1 + age, i + age, .34 *
        ramp(age,0,.3) * (1 - ramp(age,1,4)) * (1 - ramp(t - age,-3,0)), 0, 1);
    }
    // Steam from the three main engines reaches the south outlet before
    // the boosters send a broader cloud out of the north end of the trench.
    for (let i = 0; i < 134; i++) {
      const s = i % 2 ? -1 : 1, h = Math.floor(i / 2);
      const age = t - (s > 0 ? e.ignite + .24 + h * .21 : .11 + h * .136);
      if (age < 0 || age > 25) continue;
      const d = (s > 0 ? 130 : 174) * (1 + .53 * rand(i)) * (1 - Math.exp(-age * .73));
      const fan = ramp(d, 43, 100);
      vapour.puff(s*d, -20 + fan * 6 + age * (1.21 + rand(i+9)*1.45),
        fan * (rand(i+66) - .5) * (42 + age * 3.4), 6 + fan * 6 + age * 1.23,
        i * .37 + age * .43, (s > 0 ? .38 : 1) * ramp(age,0,.18) * (1 - ramp(age,9,25)) * (1 - ramp(h,42,67)), .08, .74);
    }
    for (let i = 0; i < 74; i++) {
      const age = t - i * .1;
      if (age < 0 || age > 29) continue;
      const r = (1 - Math.exp(-age * .44)) * (20 + rand(i)*33);
      vapour.puff(r * Math.cos(i * 7), -3 + age * (2.85 + 2 * rand(i + 6)), r * Math.sin(i*7),
        5 + age*2.8, i + age / 2, ramp(age,0,.32) * (1 - ramp(age,7,28)), .045, .61);
    }
    vapour.draw(camera);
  };
}

export function createDiscovery() {
  const world = new T.Group(), launcher = group(world), pad = group(world), field = group(world);
  const stack = createStack(launcher, finishes());
  const orbiter = buildOrbiter();
  const vehicle = identify(orbiter.group, "Discovery", "OV-103 · Tenth flight",
    "Three main engines take propellant from the external tank. The two smaller engines in the tail pods manoeuvre Discovery in orbit.");
  identify(orbiter.hst, "Hubble Space Telescope", "HST · 1990 configuration",
    "Hubble’s first solar blankets roll out from two cassettes. Its two dishes send observations through relay satellites.");
  world.add(vehicle);
  pad.quaternion.copy(padRotation);
  const animate = createShuttlePad(pad);
  const noise = { value: launchNoise() };
  world.traverse(hardwareDetail(noise));
  edwards(field);
  const jets = exhaust(vehicle, stack, createJets(noise, .24));
  const steam = clouds(world, pad, noise);
  function update(f) {
    const { t, pose } = f;
    vehicle.position.copy(pose.offset);
    vehicle.quaternion.copy(pose.rotation);
    orbiter.update(t);
    launcher.visible = t < f.e.tank + 135;
    launcher.position.copy(pose.base);
    launcher.quaternion.copy(pose.stack);
    stack.update(f);
    pad.visible = t < 83;
    pad.position.copy(pose.pad);
    if (pad.visible) animate(f);
    field.visible = !!pose.field && pose.field.length() < 39000;
    if (field.visible) {
      field.position.copy(pose.field);
      field.quaternion.copy(pose.runway);
    }
    jets(f);
  }
  return { world, vehicle, launcher, field, pad, stack, steam, update };
}

function create() {
  const scene = new T.Scene();
  const rig = createDiscovery();
  const sun = new T.DirectionalLight(0xfff5e5, 3.62);
  const fill = new T.HemisphereLight(0xc7e1ff, 0xd1b896, 1.23);
  const rim = new T.DirectionalLight(0xb3cfff);
  const lighting = missionLighting(sun, fill);
  scene.add(rig.world, sun, fill, rim);
  scene.environment = reflectionProbe();
  scene.fog = new T.FogExp2(0xbacde4, 0);
  let prepared = false;
  return (renderer, camera, f, sky, profile) => {
    const { t, up, altitude, pose } = f;
    rig.update(f);
    const sunlight = sky.sun.value;
    sun.position.copy(sunlight).multiplyScalar(210);
    fill.position.copy(up);
    const light = lighting(altitude, false, up.dot(sunlight), 0);
    const space = ramp(altitude, 2, 49);
    // Simulate the exposure adjustment for the orbiter in eclipse.
    camera.getWorldDirection(rim.position).multiplyScalar(-130);
    rim.intensity = .21 + space * (1.52 - .29 * sun.intensity);
    scene.environmentRotation.setFromQuaternion(pose.rotation);
    scene.environmentIntensity = .24 + light * .34;
    scene.fog.density = rig.field.visible ? .000078
      : f.cameraId === "track" ? .000006 * (1 - ramp(altitude, 6, 30))
      : .000068 * (1 - ramp(altitude, 1, 8));
    rig.steam(f, camera, sunlight);
    profile?.phase("Shadow setup");
    updateModelShadow(renderer, sun, rig.world, t < 15 ? 79 : 48, t);
    profile?.phase("Discovery · STS-31", true);
    if (!prepared && t <= 0) {
      prepareBoosterPlume(renderer, camera, scene);
      prepared = true;
    }
    renderer.render(scene, camera);
    return { ...rig, scene };
  };
}

let draw;
export function drawSTS31(...args) {
  return (draw ??= create())(...args);
}
