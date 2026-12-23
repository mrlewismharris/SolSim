import * as T from "three";
import { flameFlare } from "../rendering/emitters.js";
import exhaustShader from "../shaders/apollo-exhaust.glsl?raw";
import smokeShader from "../shaders/apollo-smoke.glsl?raw";
import { events as e } from "./apollo-events.mjs";
import { bells, trenchDepth } from "./apollo-launch.mjs";
import { spacecraftBurns } from "./apollo-burns.js";
import { frostLines, tankRadius } from "./apollo-ice.js";

const smooth = T.MathUtils.smoothstep;
const random = (i) =>
  T.MathUtils.euclideanModulo(Math.sin(i * 125.61 + 37.78) * 43758.54, 1);

// A small seamless volume shared by the hot gas, steam and vapour.
export function launchNoise() {
  const data = new Uint8Array(4 * 32 ** 3);
  let seed = 506;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = seed >>> 24;
  }
  const map = new T.Data3DTexture(data, 32, 32, 32);
  map.wrapS = map.wrapT = map.wrapR = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

const jetVertex = `
uniform float nozzle, spread, extent;
varying vec3 entry, sight;
void main(){
  float h = (.5-position.y)*extent;
  entry = vec3(position.x,h,position.z);
  entry.xz *= nozzle*1.55 + h*spread;
  vec4 view = modelViewMatrix * vec4(entry.x,-h,entry.z,1.);
  sight = transpose(mat3(modelViewMatrix))*view.xyz;
  sight.y *= -1.;
  gl_Position = projectionMatrix*view;
}`;

export function apolloExhaust(mounts, turbulence) {
  const { first } = mounts;
  // Keep late-mission shader time precise. All noise advection repeats at 32 s.
  const clock = { value: 0 };
  const down = new T.Vector3(0, -1, 0);
  const seconds = { value: 0 };
  const volume = new T.CylinderGeometry(1, 1, 1, 32);
  function jet(parent, x, y, z, radius, index, profile, direction) {
    const u = {
      seconds: profile ? clock : seconds,
      turbulence,
      nozzle: { value: radius },
      seed: { value: index * 7.53 },
      spread: { value: 0 },
      reach: { value: 0 },
      extent: { value: 0 },
      power: { value: 0 },
    };
    if (profile?.fringe) {
      u.fringe = { value: profile.fringe };
      u.brightness = { value: profile.brightness };
    }
    const mesh = new T.Mesh(
      volume,
      new T.ShaderMaterial({
        uniforms: u,
        defines: profile?.plasma ? { PLASMA: 1 } : profile ? { VACUUM: 1 } : {},
        blending: profile ? T.AdditiveBlending : T.NormalBlending,
        transparent: true,
        depthWrite: false,
        vertexShader: jetVertex,
        fragmentShader: exhaustShader,
      }),
    );
    mesh.position.set(x, y, z);
    if (direction) mesh.quaternion.setFromUnitVectors(down, direction);
    const shine = { value: 0 };
    if (!profile || profile.flare)
      flameFlare(
        mesh,
        -radius * (profile ? 1.35 : 3),
        profile?.flare ?? 1,
        shine,
      );
    mesh.frustumCulled = false; // the vertex shader expands the unit cylinder
    parent.add(mesh);
    const axis = new T.Vector3(-z, 0, x).normalize();
    return (power, length, expansion, limit = Infinity, cant = 0) => {
      mesh.visible = power > 0.001 && limit > 0.001;
      if (!mesh.visible) return;
      if (!profile && index) mesh.quaternion.setFromAxisAngle(axis, cant);
      u.power.value = power;
      u.spread.value = expansion;
      u.reach.value = length * (0.24 + 0.76 * power);
      u.extent.value = Math.min(limit, u.reach.value);
      shine.value = power * Math.min(1, u.extent.value / (radius * 1.5));
    };
  }

  const f1 = bells.map(([x, z], i) => jet(first, x, 0.1, z, 1.88, i));
  const glow = new T.PointLight(0xff832c, 0, 52, 2);
  function illuminate(parent, y, color, intensity, range) {
    if (glow.parent !== parent) parent.add(glow);
    glow.position.y = y;
    glow.color.setHex(color);
    glow.distance = range;
    glow.intensity =
      intensity *
      (1 +
        0.09 * Math.sin(39 * seconds.value) +
        0.06 * Math.sin(23 * seconds.value));
  }
  const burns = spacecraftBurns(mounts, jet, illuminate);
  const clouds = launchClouds(turbulence, first);
  return (state, site, camera, sun) => {
    const { t, altitude } = state;
    seconds.value = t;
    const vacuum = smooth(altitude, 0, 36);
    const height = altitude * 1000;
    for (let i = 0; i < 5; i++) {
      const ignition = e.ignite + Math.ceil(i / 2) * 0.28;
      const cutoff = i ? e.meco : e.centre;
      const power =
        smooth(t, ignition, ignition + 2.6) *
        (1 - smooth(t, cutoff - 0.24, cutoff));
      // The trench deflects the jets until the rocket clears the pad.
      f1[i](
        power,
        119 + vacuum * 127,
        0.16 + 0.13 * vacuum,
        height + 13,
        0.021 + 0.15 * vacuum,
      );
    }
    clock.value = t % 32;
    glow.intensity = 0;
    if (t <= e.meco)
      illuminate(
        first,
        -4,
        0xff832c,
        610 *
          smooth(t, e.ignite, e.ignite + 2) *
          (1 - smooth(t, e.meco - 0.3, e.meco)),
        52,
      );
    burns(t, height);
    clouds(t, site, camera, sun, height);
  };
}

// Derive parcel age from mission time, never from frame deltas. Scrubbing,
// reverse playback and jumping into the middle of ignition give the same field.
function launchClouds(turbulence, first) {
  const vents = 48,
    mist = 152,
    trench = 144,
    deck = 24;
  const banks = [
    // Trench exit (east, south), delay, rise rate and steam content.
    [-25, 88, 0, 13.2, 0.49],
    [-46, -66, 0.35, 11.9, 0.29],
    [74, 32, 1.1, 8.3, 0.38],
  ];
  const perBank = 42;
  const count = vents + mist + trench + deck + banks.length * perBank;
  const geometry = new T.InstancedBufferGeometry().copy(
    new T.PlaneGeometry(2, 2),
  );
  const centres = new T.InstancedBufferAttribute(
    new Float32Array(count * 4),
    4,
  );
  const params = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4);
  geometry.setAttribute("centre", centres);
  geometry.setAttribute("parameters", params);
  const sunlight = { value: new T.Vector3() };
  const engine = { value: new T.Vector4() };
  const cloud = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { turbulence, sunlight, engine },
      vertexShader: `
    attribute vec4 centre, parameters;
    varying vec2 st;
    varying vec4 puff;
    varying float clearance;
    varying vec3 fromJet;
    uniform vec4 engine;
    void main() {
      vec4 eye = modelViewMatrix*vec4(centre.xyz,1.);
      vec2 offset = position.xy*centre.w;
      eye.xy += offset;
      fromJet = eye.xyz - engine.xyz + 12. * modelViewMatrix[1].xyz;
      clearance = (centre.y + ${trenchDepth} + dot(modelViewMatrix[1].xy,offset))/centre.w;
      st = position.xy;
      puff = parameters;
      gl_Position = projectionMatrix*eye;
    }`,
      fragmentShader: smokeShader,
    }),
  );
  cloud.frustumCulled = false;
  // Transparent jets don't write depth. Draw smoke behind the engine
  // plane first so distant steam can't mask an F-1 in a tower close-up.
  const rear = cloud.clone();
  rear.geometry = geometry.clone();
  rear.renderOrder = -1;
  cloud.renderOrder = 1;
  const layers = [rear, cloud];
  const nozzle = new T.Vector3();
  const parcels = Array.from({ length: count }, () => ({ p: new T.Vector3() }));
  const view = new T.Matrix4();
  let used = 0;
  function puff(x, y, z, r, phase, opacity, heat, steam) {
    if (opacity < 0.002) return;
    const item = parcels[used++];
    item.p.set(x, y, z);
    item.depth = item.p.dot(viewDepth);
    Object.assign(item, { r, phase, opacity, heat, steam });
  }
  const viewDepth = new T.Vector3();
  return (t, site, camera, sun, height) => {
    if (!cloud.parent) site.add(rear, cloud);
    rear.visible = cloud.visible = t > -180 && t < 63;
    if (!cloud.visible) return;
    site.updateWorldMatrix(true, false);
    view.multiplyMatrices(camera.matrixWorldInverse, site.matrixWorld);
    viewDepth.set(view.elements[2], view.elements[6], view.elements[10]);
    first.getWorldPosition(nozzle).applyMatrix4(camera.matrixWorldInverse);
    engine.value.set(nozzle.x, nozzle.y, nozzle.z, smooth(t, e.ignite, -2));
    const engineDepth = nozzle.z - view.elements[14];
    sunlight.value.copy(sun).transformDirection(camera.matrixWorldInverse);
    used = 0;

    // Condensation drifting from the cryogenic stages and service lines.
    for (let i = 0; i < vents; i++) {
      const age = T.MathUtils.euclideanModulo(t * 0.19 + random(i), 1);
      const release = t - age / 0.19;
      const opacity =
        smooth(release, -180, -140) * (1 - smooth(release, -2, 1));
      const vent = i % 3;
      puff(
        -2 + age * (17 + 7 * random(i + 1)),
        [37, 63, 79][vent] - age * (4 + 8 * random(i + 6)),
        5 + age * (12 * random(i + 3) + 2),
        1.8 + age * 7,
        i * 2 + age,
        opacity * 0.65 * smooth(age, 0, 0.06) * (1 - age),
        0,
        1,
      );
    }

    // Cold condensate spills down the walls, then lags behind the moving
    // stack. In site coordinates the rocket is displaced by the pad offset.
    if (t < 16) {
      const base = first.getWorldPosition(nozzle);
      site.worldToLocal(base);
      for (let i = 0; i < mist; i++) {
        const k = i + 1200;
        const life = 2.4 + random(k) * 2;
        const age = T.MathUtils.euclideanModulo(t / life + random(k + 2), 1);
        const seconds = age * life, release = t - seconds;
        const strength = smooth(release, -180, -150) *
          (.38 + .62 * smooth(release, e.ignite, 1)) * (1 - smooth(release, 4, 11));
        const y = frostLines[i % frostLines.length];
        const angle = Math.floor(i / 4) * 2.4 + .23 * Math.sin(release + i);
        const r = tankRadius(y) + .32 + age * (1 + random(k + 4) * 3);
        const drop = seconds * (1.8 + random(k + 5) * 2) +
          Math.min(height, seconds * seconds * (1 + .16 * Math.max(0, release)));
        puff(base.x + r * Math.sin(angle) + age ** 2 * 6,
          base.y + y - drop, base.z + r * Math.cos(angle) + age ** 2 * 3,
          .78 + age * 3.7, i * 1.7 + age * 2,
          strength * .71 * smooth(age, 0, .09) * (1 - smooth(age, .24, 1)), 0, 1);
      }
    }

    // Two fans of steam and entrained soot rushing out of the flame trench.
    for (let i = 0; i < trench; i++) {
      const life = 11 + 9 * random(i + 9);
      const age = T.MathUtils.euclideanModulo(t + life * random(i + 10), life);
      const release = t - age;
      const flow =
        smooth(release, e.ignite + 0.1, -3.5) * (1 - smooth(release, 8, 18));
      if (!flow) continue;
      const side = i % 2 ? 1 : -1;
      const along = (60 + 90 * random(i + 22)) * (1 - Math.exp(-age * 0.54));
      const rise = smooth(along, 14, 65);
      const radius = 6 + rise * 10 + age * 2.35;
      puff(
        (random(i + 7) - 0.5) * along * 0.88 + age * 2.4,
        -16 +
          rise * (6 + age * (0.87 + random(i + 5) * 2.1) + random(i + 17) * 9),
        side * (8 + along),
        radius,
        i * 2.37 + age * 0.45,
        0.84 *
          flow *
          smooth(age, 0, 0.22) *
          (1 - smooth(age, life * 0.44, life)),
        Math.exp(-age * 0.72) * flow * (1 - smooth(t, 4, 11)),
        0.13 + random(i + 31) * 0.62,
      );
    }
    // Exhaust recirculates around the deck before the vehicle climbs clear.
    for (let i = 0; i < deck; i++) {
      const age = T.MathUtils.euclideanModulo(t + random(i) * 5, 5);
      const release = t - age;
      const flow = smooth(release, e.ignite, -3) * (1 - smooth(release, 4, 12));
      const angle = i * 2.4;
      const r = 5 + age * (4 + random(i + 6) * 5);
      puff(
        Math.cos(angle) * r,
        age * (1 + 5 * random(i + 3)),
        Math.sin(angle) * r,
        5 + age * 5,
        i + age * 0.6,
        flow * 0.88 * smooth(age, 0, 0.16) * (1 - age / 5),
        flow * Math.exp(-age * 0.45) * (1 - smooth(t, 3, 9)),
        0.34,
      );
    }
    // Hot gas turns upwards beyond the trench. The first surge rolls over
    // into a broad crown, fed from below by progressively younger billows.
    // The tip clears the southern crown around T+17 in the Cape shot.
    for (const [index, [x, z, delay, lift, steam]] of banks.entries()) {
      const elapsed = t + 4.65 - delay;
      if (elapsed <= 0) continue;
      for (let j = 0; j < perBank; j++) {
        const k = 1000 + index * 500 + j * 9;
        const head = j < 12;
        const lag = head ? random(k) * 1.25 : (j - 11) * 0.7;
        const age = elapsed - lag;
        if (age <= 0) continue;
        const fade =
          smooth(age, 0, 1.4) *
          (1 - smooth(age, 23, 40)) *
          (1 - smooth(lag, 14, 21));
        // The cooling column loses buoyancy as the stack clears the cloud.
        const rise =
          Math.min(age, 20) + 2 * Math.log1p(Math.max(0, age - 20) / 2);
        // The initial curl slows as it expands. Avoid spinning the whole
        // column and repeatedly swapping the depth order of large lobes.
        const roll =
          2.32 * (1 - Math.exp(-age / 6)) + random(k + 1) * Math.PI * 2;
        const radius = (17 + 3.25 * rise) * (0.78 + 0.39 * random(k + 2));
        const spread = (head ? 0.74 : 0.55) * radius;
        const height =
          -8 + rise * lift + radius * (random(k + 3) - 0.55) * 0.48;
        const heat = (1 - smooth(t, 3, 12)) * Math.exp(-age * 0.39);
        puff(
          x + 1.25 * age + spread * Math.cos(roll),
          height,
          z + spread * Math.sin(roll),
          radius,
          random(k + 4) * 32 + 0.22 * age,
          fade * 0.97,
          heat * (index === 1 ? 0.15 : 0.68),
          steam + random(k + 5) * 0.12 - (head ? 0 : 0.14),
        );
      }
    }
    const sorted = parcels.slice(0, used).sort((a, b) => a.depth - b.depth);
    for (const layer of layers) {
      const { centre, parameters } = layer.geometry.attributes;
      let n = 0;
      for (const { p, r, depth, phase, opacity, heat, steam } of sorted) {
        // Cross-fade straddling parcels as the rocket or camera moves.
        const front = smooth(depth - engineDepth, -r, r);
        // Ease out close parcels before the near plane clips the entire
        // billboard on a fly-through or at the tower camera.
        const near = -view.elements[14] - depth - camera.near;
        const alpha =
          opacity *
          smooth(near, 0, r * 0.4) *
          (layer === rear ? 1 - front : front);
        if (alpha < 0.002) continue;
        centre.setXYZW(n, p.x, p.y, p.z, r);
        parameters.setXYZW(n++, phase, alpha, heat, steam);
      }
      layer.geometry.instanceCount = n;
      centre.needsUpdate = parameters.needsUpdate = true;
    }
  };
}
