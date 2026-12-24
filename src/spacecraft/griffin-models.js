import { missionLighting } from "../rendering/mission-lighting.js";
import { hardwareDetail } from "./hardware-detail.js";
import * as T from "three";
import { updateModelShadow } from "../rendering/model-shadows.js";
import { padLights } from "./pad-lights.js";
import { falconPad } from "./lc39a.js";
import { padHeight } from "./griffin-events.mjs";
import { falconExhaust } from "./falcon-exhaust.js";
import {
  group,
  box,
  tube,
  rocket,
  falconSeparation,
} from "./falcon.js";
import { finishes } from "./griffin-hardware.js";
import { griffinAdapter, landerBody } from "./griffin-lander.js";
import { rovers } from "./griffin-surface.js";

const pi = Math.PI,
  smooth = T.MathUtils.smoothstep;
const white = 0xe4e6e3,
  steel = 0x81898f;

function createLander(root, materials, jet) {
  const engines = [];
  landerBody(root, materials);
  for (let i = 0; i < 7; i++) {
    const x = i ? 0.72 * Math.cos((pi * i) / 3) : 0,
      z = i ? 0.72 * Math.sin((pi * i) / 3) : 0;
    engines.push(jet(root, x, 0.43, z, 0.17, i, {
      fringe: [1, .55, .32], brightness: 1.48, flare: .35,
    }));
  }
  const updateRovers = rovers(root, materials);
  return (state) => {
    const { e, t, altitude } = state;
    const pulse = (start, end) =>
      smooth(t, start, start + 0.4) - smooth(t, end - 0.4, end);
    const thrust =
      pulse(e.mcc, e.mcc + 8) +
      pulse(e.trim, e.trim + 4) +
      pulse(e.loi, e.capture) +
      pulse(e.circ, e.polar) +
      pulse(e.doi, e.doi + 15) +
      pulse(e.pdi, e.touch);
    engines.forEach((fire, i) =>
      fire(thrust, i ? 2.6 : 3.6, .31, .43 + Math.max(0, altitude) * 1000),
    );
    updateRovers(state);
  };
}

function create(renderer, camera) {
  const scene = new T.Scene(),
    world = group(scene);
  const heavy = rocket({ count: 0 });
  const { root, booster } = heavy;
  world.add(root);
  const { pad, mast, lights } = falconPad();
  world.add(pad);
  const sides = [-1, 1].map((sign) => {
    const core = booster.clone();
    root.add(core);
    tube(core, 2.8, 5.6, 1.83, white, 0.12);
    const engines = heavy.engines(core, sign < 0 ? 9 : 18);
    for (const y of [-39, -7])
      box(core, 0, y, -sign * 2, 0.72, 0.56, 0.69, steel);
    return { core, sign, engines };
  });
  for (const part of [...heavy.legs, ...heavy.fins]) part.visible = false;
  const centre = heavy.engines(booster);
  const separationLight = falconSeparation(heavy);
  const materials = finishes();
  const mount = griffinAdapter(heavy.upper, materials);
  const lander = group(mount),
    updateLander = createLander(lander, materials, heavy.jet);
  lander.name = "Griffin-1";
  const light = new T.DirectionalLight(0xfff8ee, 3.7);
  const fill = new T.HemisphereLight(0xdde7ff, 0xc2b29c, 1.04);
  const illuminate = padLights(pad, root, mast, false, lights);
  const exhaust = falconExhaust(pad, booster, heavy.turbulence, true);
  scene.add(light, fill);
  const lighting = missionLighting(light, fill);
  const detail = hardwareDetail(heavy.turbulence);
  light.castShadow = true;
  scene.traverse((o) => {
    detail(o);
    if (o.material?.isMeshStandardMaterial && !o.userData.receiverOnly)
      o.castShadow = o.receiveShadow = true;
  });
  // Prefilter the reflection probe before drawing the shadowed scene.
  // Otherwise its first use can inherit the sky pass's texture units.
  renderer.compile(lander.getObjectByProperty("material", materials.alloy), camera, scene);
  return (renderer, camera, state, orientation, sun) => {
    const { e, t, altitude, pitch, surface, local, stack } = state;
    heavy.setTime(t, altitude);
    world.quaternion.copy(orientation);
    light.position.copy(sun).multiplyScalar(200);
    const daylight = state.up.dot(sun);
    pad.visible = !!stack.pad;
    const night = illuminate(renderer, t, daylight, altitude);
    fill.position.copy(state.up);
    const reflection = lighting(altitude, local, daylight, night);
    const span = t < e.split ? 84 : t < e.detach ? 40 : surface.range * 1.1;
    root.visible = t < e.detach + 70;
    root.rotation.z = (-pitch * pi) / 180;
    root.position
      .set(0, stack.joint, 0)
      .applyQuaternion(root.quaternion);
    if (root.visible) {
      const cut = (start, end) =>
        smooth(t, start, start + 1) - smooth(t, end - 0.6, end);
      const clearance = padHeight + altitude * 1000;
      for (const { core, sign, engines } of sides) {
        const dt = Math.max(0, t - e.sideSep);
        core.visible = dt < 20;
        core.position.set(0, -dt * dt * 0.55, sign * (4.24 + dt * 2));
        core.rotation.x = sign * dt * 0.035;
        engines(cut(e.ignite, e.sideCut), altitude, clearance);
      }
      booster.visible = t < e.split + 18;
      booster.position.y = stack.core;
      booster.rotation.z = stack.tilt;
      const corePower = cut(e.ignite, e.meco);
      centre(corePower, altitude, clearance);
      // The launch pad has its own exhaust lighting. As the side cores
      // separate, the centre engine cluster is still firing between them.
      separationLight(corePower * smooth(t, e.sideCut - 1, e.sideSep),
        cut(e.ses, e.park) + cut(e.tli, e.cutoff), 36);
      for (const { half, side } of heavy.shells) {
        const dt = Math.max(0, t - e.fairing);
        half.visible = dt < 15;
        half.position.set(side * 2.45 * dt, 14 - 0.39 * dt * dt, 0);
        half.rotation.z = -side * dt * 0.33;
      }
    }
    if (stack.pad) pad.position.copy(stack.pad).applyQuaternion(orientation.clone().invert());
    mast.rotation.z = 0.03 + 0.18 * smooth(t, -3, 6);
    exhaust(camera, sun, t, altitude, night, e.ignite);
    // Fairing release only exposes the payload. Keep the launcher's exact
    // pitch and position until separation, including after a backwards seek.
    mount.visible = lander.visible = t >= e.fairing || state.cameraId === "payload";
    const attached = t < e.detach;
    const parent = attached ? mount : world;
    if (lander.parent !== parent) parent.add(lander);
    if (attached) {
      lander.position.set(0, 0, 0);
      lander.quaternion.identity();
    }
    if (lander.visible) {
      // The reflection probe follows the local horizon, even as the
      // spacecraft rolls. Reduce indirect light in eclipse and deep space.
      for (const mat of Object.values(materials)) {
        mat.envMapRotation.setFromQuaternion(orientation);
        mat.envMapIntensity = reflection * (mat === materials.cells ? 0.38 : 1);
      }
      if (!attached) {
        // Start at the mount while the spent stage recedes. Roll towards
        // the Sun after acquisition, then turn retrograde for capture.
        const turn = smooth(t, e.acquire, e.acquire + 90);
        const localSun = sun.clone().applyQuaternion(orientation.clone().invert());
        const solarRoll = Math.atan2(localSun.x, localSun.z);
        const brake = smooth(t, e.loi - 150, e.loi - 10);
        lander.rotation.set(
          0, solarRoll * turn * (1 - brake),
          root.rotation.z * (1 - turn) + (pi / 2) * (brake - smooth(t, e.pdi, e.vertical)),
          "ZYX",
        );
        lander.position
          .set(-surface.focus.x, stack.feet, -surface.focus.z)
          .applyQuaternion(lander.quaternion);
      }
      updateLander(state);
    }
    updateModelShadow(renderer, light, world, span, t);
    renderer.render(scene, camera);
    return scene;
  };
}

let draw;
export function drawGriffin(...args) {
  draw ??= create(...args);
  return draw(...args);
}
