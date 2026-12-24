import * as T from "three";
import { missionLighting } from "../rendering/mission-lighting.js";
import { updateModelShadow } from "../rendering/model-shadows.js";
import { hardwareDetail } from "./hardware-detail.js";
import { createJets } from "./engine-jets.js";
import { padClouds } from "./apollo-exhaust.js";
import { launchIce } from "./apollo-ice.js";
import { launchNoise } from "./launch-clouds.js";
import { buildPad, buildStack } from "./starship-hardware.js";
import { coastalFlats } from "./starbase-terrain.js";
import { dispenserOffset, release313, starlink313, starshipPose } from "./starship-flight.js";
import { deployedV3, loadV3 } from "./v3-model.js";

const { smoothstep: smooth } = T.MathUtils;
const burn = (t, start, stop) => smooth(t, start, start + 0.65) * (1 - smooth(t, stop - 0.4, stop));

// Like LC-39A, emit in the nozzle frame, with the trench floor below it.
// The Starbase deluge turns out along the two open ends of the mount.
const tanks = {
  ignite: -3,
  releaseTime: 0,
  lines: [8, 14.6, 21, 34.2, 45.6, 56.8, 61.5],
  radius: () => 4.5,
  skinHeight: 67.4,
  tankLimits: [8, 58],
};

export function createStarship() {
  loadV3();
  const scene = new T.Scene();
  const local = new T.Group(),
    pad = new T.Group(),
    satellites = new T.Group();
  const sun = new T.DirectionalLight(0xfff4e3, 3.6);
  const fill = new T.HemisphereLight(0xdbedff, 0xe2c9af, 1.8);
  const rim = new T.DirectionalLight(0xbad9ff, 1.25);
  rim.position.set(1, 0.7, 1);
  const flame = new T.PointLight(0xffb271, 0, 130);
  scene.add(local, sun, fill, rim, flame);
  local.add(pad, satellites);
  const { booster, ship, heavy, upper, flaps, boosterSkin, dispenser } = buildStack(local);
  const glow = entryGlow(ship);
  const moveTower = buildPad(pad);
  const fade = coastalFlats(pad);
  const lighting = missionLighting(sun, fill);
  const noise = { value: launchNoise() };
  const exhaust = createJets(noise);
  const ice = launchIce(booster, noise, tanks);
  ice.frost(boosterSkin);
  local.traverse(hardwareDetail(noise));
  const vapour = new T.Group();
  vapour.position.y = 20;
  pad.add(vapour);
  const cloud = padClouds(noise, booster, {
    ...tanks,
    deluge: true,
    radiusAt: tanks.radius,
    depth: 20,
    ventLevels: [24, 55, 83],
    rampEnd: -1.15,
    deckEnd: -0.8,
    surge: -2.25,
    banks: [
      [4, 93, 0, 10, 0.88],
      [-15, -84, 0.1, 13, 0.85],
      [35, -52, 0.8, 8, 0.82],
      [-5, 52, 0.1, 6, 0.88],
      [3, -145, 0.4, 10, 0.81],
      [10, -43, 0.22, 5, 0.92],
    ],
  });
  const plumes = heavy.map(({ x, z, r }, i) => exhaust.jet(booster, x, 0, z, r, i));
  const vacuum = upper.map(({ x, z, r }, i) =>
    exhaust.jet(ship, x, 0, z, r, i, {
      fringe: [0.4, 0.59, 1],
      brightness: 1.26,
      flare: 0.6,
    }),
  );
  const heat = exhaust.heat(booster, 0, 5);
  const landingHaze = exhaust.heat(ship, 0, 3);
  return (renderer, camera, state, orientation, light) => {
    const { t, e, booster: tracking, altitude, returning } = state;
    scene.quaternion.copy(orientation);
    sun.position.copy(light).applyQuaternion(orientation.clone().invert());
    lighting(altitude, false, sun.position.y, 0);
    // Keep the dark side legible during the first releases in Earth shadow.
    rim.intensity = 1.25 + 1.65 * smooth(altitude, 60, 120);
    const wide =
      altitude < 0.85 &&
      (state.cameraId === "coast" || state.cameraId === "aerial" || state.cameraId === "chase");
    sun.position.multiplyScalar(wide ? 860 : 220);
    const sinceSplit = Math.max(0, t - e.split);
    const pose = starshipPose(state);
    const { entry, base } = pose;
    booster.visible = tracking || sinceSplit < 14;
    ship.visible = !tracking || sinceSplit < 6;
    booster.position.copy(pose.heavy.position);
    booster.rotation.copy(pose.heavy.rotation);
    ship.position.copy(pose.ship.position);
    ship.rotation.copy(pose.ship.rotation);
    ice.update(state);
    glow(altitude, entry, t);
    for (const { joint, side, front } of flaps)
      joint.rotation.y = side * (0.17 + entry * (front ? 0.44 : 0.65));
    pad.visible = altitude < 5 && (tracking || returning || t < e.split);
    fade.value = 1 - smooth(altitude, 2, 5);
    pad.position.copy(pose.pad);
    if (pad.visible) moveTower(state);
    exhaust.setTime(t, altitude);
    const ascent = burn(t, e.ignite, e.meco);
    const reverse = burn(t, e.boostback, e.boostEnd);
    const landing = burn(t, e.landing, e.touch);
    plumes.forEach((jet, i) => {
      const power =
        i < 3
          ? Math.max(burn(t, e.ignite, e.boostEnd), landing)
          : Math.max(
              ascent,
              i < 13 ? Math.max(reverse, landing * (1 - smooth(t, e.landing + 5, e.landing + 10))) : 0,
            );
      jet(
        power,
        46 + 10 * Math.sin(i * 8),
        0.09 + smooth(altitude, 3, 50) * 0.17,
        base + altitude * 1000 - (tracking ? 35 : 62),
      );
    });
    heat(ascent + landing, base + altitude * 1000 - (tracking ? 35 : 62));
    landingHaze(returning ? burn(t, e.flip, e.shipCatch) : 0, base + altitude * 1000 - 26.5);
    vacuum.forEach((jet, i) => {
      const braking = returning && i < 3 ? burn(t, e.flip, e.shipCatch - (i === 0 ? 0 : i === 1 ? 1 : 8)) : 0;
      const trim =
        i === 0 ? burn(t, e.restart, e.cutoff) + (returning ? burn(t, e.deorbit, e.deorbit + 10) : 0) : 0;
      jet(
        Math.max(burn(t, e.split - 0.5, e.seco), trim, braking),
        i < 3 ? 28 : 44,
        altitude < 5 ? 0.12 : 0.36,
      );
    });
    flame.intensity =
      4600 *
      (1 + 0.09 * Math.sin(39 * t) + 0.06 * Math.sin(23 * t)) *
      (ascent +
        reverse +
        landing +
        burn(t, e.split, e.split + 6) +
        (returning ? burn(t, e.flip, e.shipCatch) : 0));
    const active = t >= e.split && !tracking ? ship : booster;
    flame.position.set(0, -4, 0).applyEuler(active.rotation).add(active.position);

    // Follow the selected spacecraft out of the bay, or remain aboard to
    // watch the rest of the manifest pass through the same slot.
    local.position.copy(pose.offset);
    let count = 0;
    let closest = -Infinity;
    if (t >= e.deploy - 6 && t <= e.end && !returning) {
      for (const payload of starlink313.payloads) {
        const elapsed = t - release313(payload.index);
        if (Math.abs(elapsed) < Math.abs(closest)) closest = elapsed;
        if (elapsed < -4) break;
        const sat = deployedV3(satellites, count, elapsed);
        if (!sat) break;
        sat.position.copy(dispenserOffset(elapsed));
        count++;
      }
    }
    dispenser(closest);
    if (Math.abs(closest) < 7) {
      // Reuse the idle engine light to illuminate the release mechanism.
      flame.position.set(0, 35.94, -3.45).applyEuler(ship.rotation).add(ship.position).add(pose.offset);
      flame.intensity = 15 * (1 - smooth(Math.abs(closest), 5, 7));
    }
    for (let i = count; i < satellites.children.length; i++) satellites.children[i].visible = false;
    if (pad.visible) {
      // Reuse the trench and deck banks for the final landing wash.
      const catchTime = tracking ? e.touch : e.shipCatch;
      const wash = t - catchTime;
      vapour.scale.setScalar(tracking ? 0.61 : returning ? 0.33 : 1);
      vapour.position.y = 20 * vapour.scale.y;
      cloud(
        tracking || returning ? wash + 1.5 : t,
        vapour,
        camera,
        light,
        altitude * 1000,
        tracking || returning ? active : null,
      );
    }
    updateModelShadow(renderer, sun, local, wide ? 530 : pad.visible ? 180 : 95, t);
    renderer.render(scene, camera);
    return scene;
  };
}

// Thin, windward shock layer. Its apparent brightness increases at grazing
// angles. Derive the moving streaks from mission time for reversible playback.
function entryGlow(ship) {
  const heat = { value: 0 },
    seconds = { value: 0 };
  const profile = [
    [9, -13],
    [6.5, 3],
    [5.6, 35],
    [5, 42],
    [3, 50],
    [1, 54],
    [0, 54.5],
  ];
  const layer = new T.Mesh(
    new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      80,
    ),
    new T.ShaderMaterial({
      uniforms: { heat, seconds },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
        varying vec3 p;
        varying float edge;
        void main() {
          vec4 eye = modelViewMatrix * vec4(position,1.);
          edge = 1.-abs(dot(normalize(normalMatrix*normal),normalize(eye.xyz)));
          p = position;
          gl_Position = projectionMatrix * eye;
        }`,
      fragmentShader: `
        varying vec3 p;
        varying float edge;
        uniform float seconds,heat;
        void main() {
          float wind = smoothstep(-.6,.95,-normalize(p.xz).y);
          float streaks = .9 + .1*sin(p.y*.7+seconds*5.+cos(p.x*4.));
          float strength = heat*smoothstep(-13.,7.,p.y)*streaks*(.1+.9*wind);
          vec3 color = mix(vec3(1.,.06,.12),vec3(1.,.43,.32),wind*edge);
          gl_FragColor = vec4(color,strength*(.32+.67*edge*edge));
        }`,
    }),
  );
  ship.add(layer);
  return (height, entry, t) => {
    heat.value = entry * smooth(height, 54, 69) * (1 - smooth(height, 91, 110));
    seconds.value = t % 128;
    layer.visible = heat.value > 0.001;
  };
}
