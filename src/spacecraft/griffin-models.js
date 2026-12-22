import * as T from "three";
import { updateModelShadow } from "../rendering/model-shadows.js";
import {
  group,
  box,
  tube,
  rocket,
  platform,
  tower,
  plume,
  burn,
  smoke,
} from "./falcon.js";
import { finishes } from "./griffin-hardware.js";
import { landerBody } from "./griffin-lander.js";
import { rovers } from "./griffin-surface.js";

const pi = Math.PI,
  smooth = T.MathUtils.smoothstep;
const white = 0xe4e6e3,
  steel = 0x81898f;

function createLander(root, materials) {
  const engines = [];
  landerBody(root, materials);
  for (let i = 0; i < 7; i++) {
    const x = i ? 0.72 * Math.cos((pi * i) / 3) : 0,
      z = i ? 0.72 * Math.sin((pi * i) / 3) : 0;
    engines.push(plume(root, x, 0.43, z, 0.17));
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
    engines.forEach((g, i) =>
      burn(g, t, thrust * (i ? 2 : 3) * Math.min(1, 0.1 + altitude * 4)),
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
  const pad = platform(false),
    mast = tower(pad, -4, 0, 58, 2.6),
    vapor = smoke();
  world.add(pad, vapor);
  for (let i = 0; i < 5; i++)
    box(mast, 1.6, 16 + i * 10, 0, 2.8, 0.43, 2, steel);
  const sides = [-1, 1].map((sign) => {
    const core = booster.clone();
    root.add(core);
    tube(core, 2.8, 5.6, 1.83, white, 0.12);
    const engines = heavy.engines.map(
      (g) => core.children[booster.children.indexOf(g)],
    );
    for (const y of [-39, -7])
      box(core, 0, y, -sign * 2, 0.72, 0.56, 0.69, steel);
    return { core, sign, engines };
  });
  for (const part of [...heavy.legs, ...heavy.fins]) part.visible = false;
  const materials = finishes();
  const lander = group(world),
    updateLander = createLander(lander, materials);
  const light = new T.DirectionalLight(0xfff8ee, 3.4);
  const fill = new T.HemisphereLight(0xdde7ff, 0xc2b29c, 1.04);
  scene.add(light, fill);
  light.castShadow = true;
  scene.traverse((o) => {
    if (o.material?.isMeshStandardMaterial && !o.userData.receiverOnly)
      o.castShadow = o.receiveShadow = true;
  });
  // Prefilter the reflection probe before drawing the shadowed scene.
  // Otherwise its first use can inherit the sky pass's texture units.
  renderer.compile(lander.getObjectByProperty("material", materials.alloy), camera, scene);
  return (renderer, camera, state, orientation, sun) => {
    const { e, t, altitude, pitch, surface, local } = state;
    world.quaternion.copy(orientation);
    light.position.copy(sun).multiplyScalar(200);
    const daylight = state.up.dot(sun);
    const limit = local ? 1737.4 : 6371;
    const horizon = -Math.sqrt(
      Math.max(0, 1 - (limit / (limit + altitude)) ** 2),
    );
    light.intensity = 3.7 * smooth(daylight - horizon, -0.01, 0.01);
    fill.intensity = local ? 0.81 : 1.45;
    const span = t < e.split ? 84 : t < e.detach ? 40 : surface.range * 1.1;
    const separation = Math.max(0, t - e.detach);
    const raise = 16 * smooth(t, e.split, e.split + 18);
    const center = T.MathUtils.lerp(
      -7 + raise,
      16.28,
      smooth(t, e.detach, e.detach + 22),
    );
    root.visible = separation < 70;
    root.rotation.z = (-pitch * pi) / 180;
    root.position
      .set(0, -center - separation * 0.85, 0)
      .applyQuaternion(root.quaternion);
    if (root.visible) {
      const cut = (start, end) =>
        smooth(t, start, start + 1) - smooth(t, end - 0.6, end);
      const length = 27 + Math.min(55, altitude * 0.44);
      for (const { core, sign, engines } of sides) {
        const dt = Math.max(0, t - e.sideSep);
        core.visible = dt < 20;
        core.position.set(0, -dt * dt * 0.55, sign * (4.24 + dt * 2));
        core.rotation.x = sign * dt * 0.035;
        for (const g of engines) burn(g, t, length * cut(e.ignite, e.sideCut));
      }
      const age = Math.max(0, t - e.split);
      booster.visible = age < 18;
      booster.position.y = -age * 1.7 - 1.4 * Math.max(0, t - e.ses) ** 2;
      for (const g of heavy.engines) burn(g, t, length * cut(e.ignite, e.meco));
      burn(heavy.vacuum, t, 36 * (cut(e.ses, e.park) + cut(e.tli, e.cutoff)));
      for (const { half, side } of heavy.shells) {
        const dt = Math.max(0, t - e.fairing);
        half.visible = dt < 15;
        half.position.set(side * 2.45 * dt, 14 - 0.39 * dt * dt, 0);
        half.rotation.z = -side * dt * 0.33;
      }
    }
    pad.visible = t < 50;
    pad.position.set(
      -0.018 * Math.max(0, t - 12) ** 2,
      -43.1 - center - altitude * 1000,
      0,
    );
    mast.rotation.z = 0.03 + 0.18 * smooth(t, -3, 6);
    vapor.visible = t > -3 && t < 22;
    if (vapor.visible) {
      vapor.position.copy(pad.position);
      vapor.children.forEach((p, i) => {
        const a = t + 3 - i * 0.042;
        p.visible = a > 0;
        p.position.set(
          Math.sin(i * 2.4) * a * ((i % 6) + 4),
          2 + a * ((i % 5) + 0.4),
          Math.cos(i * 2.4) * a * ((i % 5) + 4),
        );
        p.scale.setScalar(Math.max(0.01, 2 + a * (5 + (i % 4))));
        p.material.opacity = 0.85 * (1 - smooth(a, 4, 15));
      });
    }
    lander.visible = t >= e.fairing;
    if (lander.visible) {
      // The reflection probe follows the local horizon, even as the
      // spacecraft rolls. Reduce indirect light in eclipse and deep space.
      const reflection = 0.28 + 0.11 * light.intensity + (local ? 0.42 : 0);
      for (const mat of Object.values(materials)) {
        mat.envMapRotation.setFromQuaternion(orientation);
        mat.envMapIntensity = reflection * (mat === materials.cells ? 0.38 : 1);
      }
      // Orient thrust along the trajectory for departure, then retrograde
      // for capture and braking. Straighten for terminal descent.
      const turn = smooth(t, e.acquire, e.acquire + 90);
      // Roll the panel normal towards the Sun between acquisition and capture.
      const localSun = sun
        .clone()
        .applyQuaternion(orientation.clone().invert());
      const solarRoll = Math.atan2(localSun.x, localSun.z);
      const brake = smooth(t, e.loi - 150, e.loi - 10);
      lander.rotation.order = "ZYX";
      lander.rotation.y = solarRoll * turn * (1 - brake);
      lander.rotation.z =
        (pi / 2) * (-1 + turn + brake - smooth(t, e.pdi, e.vertical));
      lander.position.copy(surface.focus).negate();
      lander.position.y += 16.28 - center;
      lander.position.applyQuaternion(lander.quaternion);
      updateLander(state);
    }
    updateModelShadow(renderer, light, world, span, t);
    renderer.render(scene, camera);
  };
}

let draw;
export function drawGriffin(...args) {
  draw ??= create(...args);
  draw(...args);
}
