import { missionLighting } from "../rendering/mission-lighting.js";
import { interstageInterior } from "./interstage.js";
import { thirdStageHardware } from "./apollo-sivb.js";
import { apolloFinishes } from "./apollo-finishes.js";
import { hardwareDetail } from "./hardware-detail.js";
import { updateModelShadow } from "../rendering/model-shadows.js";
import { mobileLauncher } from "./apollo-launcher.js";
import { padLights } from "./pad-lights.js";
import { apolloExhaust, launchNoise } from "./apollo-exhaust.js";
import { lunarDust } from "./apollo-dust.js";
import { launchIce } from "./apollo-ice.js";
import { stackCentre, padDeparture } from "./apollo-launch.mjs";
import { apolloPart } from "./apollo-inspection.js";
import { tranquilityFloor } from "./tranquility.js";
import { regolith } from "./lunar-regolith.js";
import { recoveryOcean } from "./ocean";
import { createSplashdown } from "./apollo-splash";
import { moonBlocksColumbia } from "./apollo-columbia.mjs";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { columbiaPitch, eaglePitch } from "./apollo-descent.mjs";
import { events as e } from "./apollo-events.mjs";
const pi = Math.PI,
  smooth = T.MathUtils.smoothstep;
function group(parent) {
  const o = new T.Group();
  parent.add(o);
  return o;
}
function mesh(parent, geometry, color, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({ color, roughness: 0.7 }),
  );
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}
const box = (p, x, y, z, w, h, d, c) =>
  mesh(p, new T.BoxGeometry(w, h, d), c, x, y, z);
const cylinder = (p, r, h, y, c) =>
  mesh(p, new T.CylinderGeometry(r, r, h, 32), c, 0, y);
const steel = 0x939ba4,
  white = 0xf3f4ec,
  dark = 0x31373c;
const loader = new GLTFLoader();
// NASA's Saturn V and Eagle meshes span stage boundaries. Clip in
// original model coordinates so each stage can move independently.
function section(parent, source, min, max, scale, offset, finishes, frost) {
  const model = source.clone();
  model.scale.setScalar(scale);
  model.position.set(0, offset, source.name === "saturn" ? -0.742 * scale : 0);
  model.traverse((o) => {
    if (!o.isMesh) return;

    o.castShadow = o.receiveShadow = true;
    o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox;
    if (b.min.y >= max || b.max.y < min) {
      o.visible = false;
      return;
    }
    if (b.min.y >= min && b.max.y < max) return;
    const original = o.material;
    o.material = finishes.track(original.clone());
    o.material.customProgramCacheKey = () => min + "/" + max;
    o.material.onBeforeCompile = (s) => {
      s.vertexShader =
        "varying float level;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nlevel=position.y;",
        );
      s.fragmentShader =
        "varying float level;\n" +
        s.fragmentShader.replace(
          "#include <clipping_planes_fragment>",
          "#include <clipping_planes_fragment>\nif(level<" +
            min.toFixed(4) +
            "||level>=" +
            max.toFixed(4) +
            ") discard;",
        );
    };
    // The same source meshes span multiple stages. Clip the shadow pass too.
    o.userData.stageBounds = [min, max];
    o.customDepthMaterial = new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking,
    });
    o.customDepthMaterial.onBeforeCompile = o.material.onBeforeCompile;
    o.customDepthMaterial.customProgramCacheKey =
      o.material.customProgramCacheKey;
    if (frost && o.material.bumpMap) frost(o.material);
  });
  parent.add(model);
}
function create(renderer, camera) {
  const scene = new T.Scene(),
    world = group(scene),
    vehicle = group(world);
  const light = new T.DirectionalLight(0xfff6e7, 3.3);
  const fill = new T.HemisphereLight(0xe9f4ff, 0x99918d, 1.18);
  scene.add(light, fill);
  const lighting = missionLighting(light, fill);
  let illuminate;
  const finishes = apolloFinishes();
  const stages = Array.from({ length: 5 }, () => group(vehicle));
  const [first, second, third, fairing, tower] = stages;
  apolloPart(first, "sic");
  apolloPart(second, "sii");
  apolloPart(third, "sivb");
  apolloPart(fairing, "fairing");
  apolloPart(tower, "tower");
  const turbulence = { value: launchNoise() };
  const detail = hardwareDetail(turbulence);
  const ice = launchIce(first, turbulence);
  loader.load("/apollo/SaturnV.glb", ({ scene: model }) => {
    model.name = "saturn";
    finishes.saturn(model);
    const cuts = [-1, 4.84, 8.45, 10.2, 11.69, 14];
    light.shadow.needsUpdate = true;
    stages.forEach((part, i) => {
      section(part, model, cuts[i], cuts[i + 1], 8.53, 1.2, finishes, ice.frost);
      part.traverse(detail);
    });
  });
  cylinder(second, 4.9, 0.23, 42.5, dark);
  interstageInterior(first, 42.49, 5.04, 38.47, 5.04);
  interstageInterior(second, 73.28, 3.4, 67.24, 5.02);
  thirdStageHardware(third, finishes.alloy);
  const launcher = mobileLauncher(world, camera);
  const lm = group(vehicle),
    lower = group(lm),
    upper = group(lm);
  loader.load("/apollo/ApolloLunarModule.glb", ({ scene: model }) => {
    finishes.eagle(model);
    light.shadow.needsUpdate = true;
    section(lower, model, -1, 2.22, 1.4, -3.65, finishes);
    section(upper, model, 2.22, 7, 1.4, -3.65, finishes);
    lm.traverse(detail);
  });
  // Docking tunnel bridges the hatch and Columbia’s probe.
  const tunnel = cylinder(upper, 0.48, 0.94, 3.05, steel);
  tunnel.material = finishes.alloy;
  const csm = group(vehicle),
    service = group(csm),
    capsule = group(csm);
  csm.name = "Columbia";
  // At orbital distances even the full CSM projects to less than a pixel.
  const glint = new T.Sprite(new T.SpriteMaterial({
    color: 0xe5edff, transparent: true, depthWrite: false,
  }));
  csm.add(glint);
  const viewport = new T.Vector2();
  apolloPart(capsule, "capsule");
  apolloPart(service, "service");
  apolloPart(lower, "descent");
  apolloPart(upper, "ascent");
  loader.load("/apollo/ApolloSoyuz.glb", ({ scene: model }) => {
    light.shadow.needsUpdate = true;
    model.updateMatrixWorld();
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.computeBoundingBox();
      const bounds = o.geometry.boundingBox;
      if (bounds.max.x > 0) return;
      const part = o.clone();
      finishes.columbia(part);
      detail(part);
      part.rotation.z = pi / 2;
      part.scale.setScalar(0.935);
      part.position.set(0.215, 0.393, 0.024);
      (bounds.max.x > -1 ? capsule : service).add(part);
    });
  });
  cylinder(capsule, 1.94, 0.12, -3.1, 0x392923);
  const exhaust = apolloExhaust(
    { first, second, third, sm: service, lower, upper, capsule },
    turbulence,
  );
  const sea = recoveryOcean(false);
  world.add(sea);
  const splashdown = createSplashdown(world);
  const surface = group(world);
  const terrain = group(surface);
  const underEngine = group(world);
  const dust = lunarDust(underEngine, turbulence);
  let rocks;
  const siteMatrix = new T.Matrix4();
  const north = new T.Vector3();
  light.castShadow = true;
  // Prefilter the shared reflection probe before drawing Apollo. Doing
  // this inside the first draw inherits the sky pass's texture units.
  renderer.compile(tunnel, camera, scene);
  const crew = [group(surface), group(surface)];
  apolloPart(terrain, "terrain");
  apolloPart(crew[0], "armstrong");
  apolloPart(crew[1], "aldrin");
  loader.load("/apollo/Astronaut.glb", ({ scene: model }) => {
    const bounds = new T.Box3().setFromObject(model),
      scale = 1.8 / (bounds.max.y - bounds.min.y);
    const suit = group(crew[0]);
    suit.scale.setScalar(scale);
    suit.position.y = -bounds.min.y * scale;
    model.traverse((part) => {
      if (part.isMesh) part.castShadow = part.receiveShadow = true;
    });
    suit.add(model);
    crew[1].add(suit.clone());
    light.shadow.needsUpdate = true;
  });
  // Soft contact shadows are anchored to the landing point.
  const disc = document.createElement("canvas");
  disc.width = disc.height = 128;
  const ctx = disc.getContext("2d");
  const stops = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.addColorStop(0, "#000e");
  stops.addColorStop(1, "#0000");
  ctx.fillStyle = stops;
  ctx.fillRect(0, 0, 128, 128);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(11, 9).rotateX(-pi / 2),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(disc),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.position.y = 0.003;
  surface.add(shadow);
  const flag = group(surface);
  flag.position.set(-2, 0, 5.5);
  flag.rotation.y = 1.1;
  cylinder(flag, 0.023, 2.4, 1.2, steel);
  for (let i = 0; i < 13; i++)
    box(
      flag,
      0.76,
      2.34 - i * 0.062,
      0,
      1.52,
      0.063,
      0.018,
      i % 2 ? white : 0xbd1830,
    );
  box(flag, 0.31, 2.15, 0, 0.62, 0.436, 0.026, 0x17376e);
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < (i % 2 ? 5 : 6); j++)
      box(
        flag,
        0.05 + j * 0.101 + (i % 2) * 0.05,
        2.338 - i * 0.047,
        0,
        0.022,
        0.022,
        0.032,
        white,
      );
  const foil = group(surface);
  foil.position.set(5, 0, -2);
  cylinder(foil, 0.02, 1.85, 0.925, steel);
  box(foil, 0.18, 1.1, 0, 0.36, 1.35, 0.02, white);
  const instrument = box(surface, -4, 0.22, 3, 0.65, 0.44, 0.56, 0xc3aa70);
  const reflector = box(surface, -5, 0.17, -1, 0.65, 0.34, 0.64, steel);
  apolloPart(flag, "flag");
  apolloPart(foil, "solarWind");
  apolloPart(instrument, "seismometer");
  apolloPart(reflector, "reflector");
  const collar = mesh(world, new T.TorusGeometry(2.35, 0.34, 16, 60), 0xe99828);
  collar.rotation.x = pi / 2;
  const bags = Array.from({ length: 3 }, (_, i) =>
    mesh(
      world,
      new T.SphereGeometry(0.75, 18, 16),
      white,
      0.9 * Math.cos((tau * i) / 3),
      1.4,
      0.9 * Math.sin((tau * i) / 3),
    ),
  );
  const chutes = group(world);
  apolloPart(chutes, "chutes");
  for (const part of [collar, ...bags])
    apolloPart(part, "flotation");
  for (let j = 0; j < 3; j++) {
    const a = (j * tau) / 3,
      x = 14 * Math.cos(a),
      z = 14 * Math.sin(a);
    const parachute = group(chutes);
    const canopy = group(parachute);
    canopy.position.set(x, 43, z);
    for (let i = 0; i < 24; i++) {
      const panel = mesh(
        canopy,
        new T.SphereGeometry(12, 4, 12, (i * tau) / 24, tau / 24, 0, pi * 0.48),
        i % 4 < 2 ? 0xf25226 : white,
      );
      panel.material.side = T.DoubleSide;
      panel.scale.y = 0.68;
    }
    for (let i = 0; i < 12; i++) {
      const v = new T.Vector3(
        x + 12 * Math.cos((i * tau) / 12),
        43,
        z + 12 * Math.sin((i * tau) / 12),
      );
      parachute.add(
        new T.Line(
          new T.BufferGeometry().setFromPoints([new T.Vector3(), v]),
          new T.LineBasicMaterial({ color: 0xd6c8b0 }),
        ),
      );
    }
  }
  // Include the procedural hardware (docking tunnel, stage caps, canopies
  // and recovery gear) but keep exhaust and transparent effects out.
  world.traverse((part) => {
    detail(part);
    if (part.isMesh && !part.isInstancedMesh && part.material.isMeshStandardMaterial)
      part.castShadow = part.receiveShadow = true;
  });
  return function draw(renderer, camera, state, orientation, sun) {
    const { t, altitude } = state;
    sea.visible = t >= e.mains;
    if (sea.visible) {
      sea.position.y = -1 - altitude * 1000;
      sea.material.uniforms.seconds.value = t - e.splash;
      sea.material.uniforms.sunDir.value
        .copy(sun)
        .applyQuaternion(orientation.clone().invert());
    }
    const between = (a, b) => t >= a && t < b;
    world.quaternion.copy(orientation);
    light.position.copy(sun).multiplyScalar(120);
    const lunar = between(e.undock, e.redock),
      returning = t >= e.sm;
    const raised =
      smooth(t, e.split, e.split + 15) * 42.5 +
      smooth(t, e.split2, e.split2 + 20) * 30.8;
    // Keep the combined centre in frame through both dockings.
    const offset =
      t < e.detach
        ? stackCentre + raised * 0.47
        : 3.5 *
          (smooth(t, e.rcs, e.dock) -
            smooth(t, e.undock, e.undock + 30) +
            smooth(t, e.redock - 180, e.redock) -
            smooth(t, e.jettison, e.jettison + 40));
    vehicle.rotation.z =
      t < e.detach
        ? (-pi / 2) * smooth(t, e.pitch, 460)
        : lunar || between(e.ready, e.undock)
          ? eaglePitch(t)
          : returning
            ? pi * (1 - smooth(t, e.drogue, e.drogue + 12)) +
              pi *
                (smooth(t, e.splash, e.splash + 6) -
                  smooth(t, e.upright - 12, e.upright))
            : -pi / 2;
    vehicle.position.set(0, -offset, 0).applyQuaternion(vehicle.quaternion);
    if (t >= e.sm && t < e.sm + 45)
      vehicle.rotation.z = -pi / 2 - (pi / 2) * smooth(t, e.sm, e.sm + 45);
    const site = launcher(state);
    illuminate ??= padLights(site, vehicle, site, true);
    const night = illuminate(renderer, t, state.crawl < 1 ? 1 : state.up.dot(sun), altitude);
    fill.position.copy(state.up);
    const reflection = lighting(altitude, state.local, state.up.dot(sun), night);
    finishes.orient(orientation, reflection);
    first.visible = t < e.split + 15;
    first.position.y = -0.7 * Math.max(0, t - e.split) ** 2;
    second.visible = t < e.split2 + 20;
    second.position.y = -0.35 * Math.max(0, t - e.split2) ** 2;
    third.visible = t < e.extract + 45;
    third.position.y = t < e.detach ? 0 : -90 - 5 * Math.max(0, t - e.extract);
    tower.visible = t < e.escape + 6;
    tower.position.y = 4 * Math.max(0, t - e.escape) ** 2;
    fairing.visible = t < e.detach;
    ice.update(state);
    exhaust(state, site, camera, sun);
    lm.visible = between(e.detach, e.jettison + 45);
    // Leave the launch platform at Tranquility Base after staging.
    const base = t < e.ascent ? lm : surface;
    if (lower.parent !== base) base.add(lower);
    lower.position.y = t < e.ascent ? 0 : 3.5;
    const followEagle =
      smooth(t, e.undock, e.undock + 15) - smooth(t, e.redock, e.redock + 15);
    lm.position.set(0, -3.5 * (1 - followEagle) - 2 * Math.max(0, t - e.jettison), 0);
    csm.visible = t >= e.detach;
    glint.visible = false;
    csm.rotation.z =
      t < e.undock
        ? pi * smooth(t, e.rcs, e.dock - 150)
        : t < e.jettison + 45
          ? pi
          : pi * (1 - smooth(t, e.jettison + 45, e.jettison + 180));
    csm.position.set(0,
      t < e.dock
        ? 14 * (1 - smooth(t, e.detach, e.dock)) +
          15 * Math.sin(pi * smooth(t, e.detach, e.dock))
        : returning
          ? 1.7 * smooth(t, e.sm, e.sm + 12)
          : 3.5 * followEagle,
      0,
    );
    if (state.columbia) {
      const { rotation } = state.columbia;
      const { offset } = state.eagle ?? state.columbia;
      const eye = camera.position.clone().applyQuaternion(orientation.clone().invert());
      const other = state.eagle ? lm : csm;
      other.visible = !moonBlocksColumbia(eye, offset, altitude);
      if (state.eagle) {
        vehicle.rotation.z -= rotation;
        vehicle.position.set(0, 0, 0).addScaledVector(csm.position, -1).applyQuaternion(vehicle.quaternion);
      }
      // Undo Eagle's pitch before applying Columbia's own orbital attitude.
      other.position.add(offset.clone().applyQuaternion(vehicle.quaternion.clone().invert()));
      csm.rotation.z = columbiaPitch(t) + (state.eagle ? 0 : rotation) - vehicle.rotation.z;
      const metresPerPixel = 2 * eye.distanceTo(offset) /
        (renderer.getDrawingBufferSize(viewport).y * camera.projectionMatrix.elements[5]);
      glint.visible = !state.eagle && metresPerPixel > 2;
      glint.scale.setScalar(2 * metresPerPixel);
      glint.material.opacity = 0.8 * smooth(metresPerPixel, 2, 6);
    }
    service.visible = t < e.sm + 30;
    service.position.y = -1.2 * Math.max(0, t - e.sm);
    const landing = state.landingSite;
    const range = landing ? landing.offset.length() : Infinity;
    // Both the mesh edge and the camera fade end before the site is culled.
    // Build on approach, while the orbital layer still covers the whole view.
    if (!rocks && range < 14000)
      rocks = regolith(terrain, {
        seed: 19690720,
        clearRadius: 6.4,
        floor: tranquilityFloor,
      });
    surface.visible = range < 8500;
    if (surface.visible) {
      surface.position.copy(landing.offset);
      north.crossVectors(landing.west, landing.up);
      surface.quaternion.setFromRotationMatrix(
        siteMatrix.makeBasis(landing.west, landing.up, north),
      );
      // Keep stones in close-ups until even the largest is subpixel.
      // Beyond the mesh fade the globe already carries the smaller detail.
      const pixels = renderer.getDrawingBufferSize(viewport).y;
      const focalLength = 0.5 * pixels * camera.projectionMatrix.elements[5];
      rocks.visible = range < Math.min(3800, 120 + 1.4 * focalLength);
    }
    underEngine.visible = surface.visible;
    underEngine.position.y = -3.5 - altitude * 1000;
    // Fit self-shadowing to the launcher, the stack or the much smaller
    // spacecraft. Keep the original landing-site coverage during EVA.
    const span =
      t < padDeparture
        ? 100
        : t < e.split + 15
          ? 62
          : surface.visible
            ? 23
            : t >= e.drogue
              ? 65
              : 42;
    shadow.material.opacity = 0.58 * smooth(t, e.touch - 12, e.touch);
    crew.forEach((person, i) => {
      const first = i ? e.secondStep : e.step,
        last = i ? e.inside : e.inside2;
      const outside = i ? e.ladder2 : e.porch;
      person.visible = between(outside, last);
      const walk =
        smooth(t, first, first + 70) * (1 - smooth(t, last - 120, last - 40));
      const climbing =
        1 - smooth(t, outside, first) + smooth(t, last - 40, last);
      const stride = Math.sin(4 * t) * walk * (1 - walk);
      person.position.set(
        2.3 + walk * (i ? -2.6 : -5.6),
        2.4 * climbing + 0.22 * Math.abs(stride),
        1 + walk * (i ? 4 : 3.7),
      );
      person.rotation.y = i ? -1 : 2;
    });
    foil.visible = between(e.wind, e.windEnd);
    flag.visible = t >= e.flag - 12;
    flag.scale.x = Math.max(0.01, smooth(t, e.flag - 12, e.flag));
    instrument.visible = t >= e.seismic;
    reflector.visible = t >= e.laser;
    dust(t, altitude * 1000);
    chutes.visible = between(e.drogue, e.splash + 6);
    const deployed = 0.15 * smooth(t, e.drogue, e.drogue + 4) +
      0.85 * smooth(t, e.mains, e.mains + 7);
    splashdown(t - e.splash, vehicle, chutes, deployed, collar, bags);
    collar.visible = t >= e.collar;
    for (const bag of bags) bag.visible = t >= e.upright;
    for (let i = 0; i < chutes.children.length; i++)
      chutes.children[i].visible = t >= e.mains || i < 2;
    updateModelShadow(renderer, light, world, span, t);
    renderer.clearDepth();
    renderer.render(scene, camera);
    return { vehicle, world, scene };
  };
}
const tau = 2 * pi;
let draw;
export function drawApollo(...args) {
  draw ??= create(...args);
  return draw(...args);
}
