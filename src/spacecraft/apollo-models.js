import { recoveryOcean } from "./ocean";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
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
function section(parent, source, min, max, scale, offset) {
  const model = source.clone();
  model.scale.setScalar(scale);
  model.position.set(0, offset, source.name === "saturn" ? -0.742 * scale : 0);
  model.traverse((o) => {
    if (!o.isMesh) return;

    o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox;
    if (b.min.y >= max || b.max.y < min) {
      o.visible = false;
      return;
    }
    if (b.min.y >= min && b.max.y < max) return;
    o.material = o.material.clone();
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
  });
  parent.add(model);
}
function plume(parent, length, radius) {
  const g = group(parent);
  for (let i = 0; i < 3; i++) {
    const l = length * (1 - i * 0.29);
    const cone = mesh(
      g,
      new T.CylinderGeometry(radius * (1 - i * 0.24), 0.01, l, 24),
      0xffffff,
      0,
      -l / 2,
    );
    cone.material = new T.MeshBasicMaterial({
      color: [0xff6020, 0xffc47a, 0xfff9da][i],
      transparent: true,
      opacity: [0.36, 0.72, 1][i],
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
  }
  return g;
}
function create() {
  const scene = new T.Scene(),
    world = group(scene),
    vehicle = group(world);
  const light = new T.DirectionalLight(0xfff6e7, 3.3);
  scene.add(light, new T.HemisphereLight(0xe9f4ff, 0x99918d, 1.18));
  const stages = Array.from({ length: 5 }, () => group(vehicle));
  const [first, second, third, fairing, tower] = stages;
  loader.load("/apollo/SaturnV.glb", ({ scene: model }) => {
    model.name = "saturn";
    const cuts = [-1, 4.84, 8.45, 10.2, 11.69, 14];
    stages.forEach((part, i) =>
      section(part, model, cuts[i], cuts[i + 1], 8.53, 1.2),
    );
  });
  const fire = Array.from({ length: 5 }, (_, i) => {
    const o = plume(first, 46, 2.1);
    o.position.set(
      i ? 3.4 * Math.cos((i * pi) / 2) : 0,
      0,
      i ? 3.4 * Math.sin((i * pi) / 2) : 0,
    );
    return o;
  });
  const f2 = plume(second, 22, 3),
    f3 = plume(third, 11, 1.35);
  f2.position.y = 42.5;
  f3.position.y = 73.3;
  for (const [stage, y, r] of [
    [second, 42.5, 4.9],
    [third, 73.3, 3.2],
  ])
    cylinder(stage, r, 0.23, y, dark);
  const mobile = group(world),
    crawler = group(mobile);
  box(mobile, 0, -0.6, 0, 42, 2, 49, steel);
  for (const x of [-15, 15])
    for (const z of [-14, 14]) box(crawler, x, -3, z, 8, 4, 12, dark);
  for (let i = 0; i < 16; i++) {
    box(mobile, -15, i * 7, 0, 10, 0.55, 10, 0x993b2b);
    for (const z of [-4, 4]) {
      for (const x of [-19, -11])
        box(mobile, x, 3.5 + i * 7, z, 0.52, 7, 0.52, 0xb54a36);
      box(mobile, -15, 3.5 + i * 7, z, 0.42, 10.4, 0.42, 0x993b2b).rotation.z =
        (i % 2 ? 1 : -1) * 0.86;
    }
  }
  const arms = [17, 40, 59, 77, 91, 98].map((y) => {
    const pivot = group(mobile);
    pivot.position.set(-11, y, 0);
    box(pivot, 4, 0, 0, 8, 1, 1.5, steel);
    return pivot;
  });
  const lm = group(vehicle),
    lower = group(lm),
    upper = group(lm);
  loader.load("/apollo/ApolloLunarModule.glb", ({ scene: model }) => {
    section(lower, model, -1, 2.22, 1.4, -3.65);
    section(upper, model, 2.22, 7, 1.4, -3.65);
  });
  // Docking tunnel bridges the hatch and Columbia’s probe.
  cylinder(upper, 0.48, 0.94, 3.05, steel);
  const engine = plume(lm, 6, 0.84);
  const csm = group(vehicle),
    service = group(csm),
    capsule = group(csm);
  loader.load("/apollo/ApolloSoyuz.glb", ({ scene: model }) => {
    model.updateMatrixWorld();
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.computeBoundingBox();
      const bounds = o.geometry.boundingBox;
      if (bounds.max.x > 0) return;
      const part = o.clone();
      part.rotation.z = pi / 2;
      part.scale.setScalar(0.935);
      part.position.set(0.215, 0.393, 0.024);
      (bounds.max.x > -1 ? capsule : service).add(part);
    });
  });
  cylinder(capsule, 1.94, 0.12, -3.1, 0x392923);
  const sps = plume(service, 9, 1.25);
  sps.position.y = -11;
  const sea = recoveryOcean(false);
  world.add(sea);
  const surface = group(world);
  const crew = [group(surface), group(surface)];
  loader.load("/apollo/Astronaut.glb", ({ scene: model }) => {
    const bounds = new T.Box3().setFromObject(model),
      scale = 1.8 / (bounds.max.y - bounds.min.y);
    const suit = group(crew[0]);
    suit.scale.setScalar(scale);
    suit.position.y = -bounds.min.y * scale;
    suit.add(model);
    crew[1].add(suit.clone());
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
  for (let j = 0; j < 3; j++) {
    const a = (j * tau) / 3,
      x = 14 * Math.cos(a),
      z = 14 * Math.sin(a);
    const canopy = group(chutes);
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
      chutes.add(
        new T.Line(
          new T.BufferGeometry().setFromPoints([new T.Vector3(), v]),
          new T.LineBasicMaterial({ color: 0xd6c8b0 }),
        ),
      );
    }
  }
  const heat = mesh(
    world,
    new T.SphereGeometry(2.2, 32, 16),
    0xff6611,
    0,
    -0.8,
  );
  heat.material = new T.MeshBasicMaterial({
    color: 0xff5925,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  return function draw(renderer, camera, state, orientation, sun) {
    const { t, altitude, crawl } = state;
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
    light.position.copy(sun);
    const lunar = between(e.undock, e.redock),
      returning = t >= e.sm;
    const raised =
      smooth(t, e.split, e.split + 15) * 42.5 +
      smooth(t, e.split2, e.split2 + 20) * 30.8;
    // Keep the combined centre in frame through both dockings.
    const offset =
      t < e.detach
        ? 56 + raised * 0.47
        : 3.5 *
          (smooth(t, e.rcs, e.dock) -
            smooth(t, e.undock, e.undock + 30) +
            smooth(t, e.redock - 180, e.redock) -
            smooth(t, e.jettison, e.jettison + 40));
    vehicle.rotation.z =
      t < e.detach
        ? (-pi / 2) * smooth(t, e.pitch, 460)
        : lunar
          ? (-pi / 2) *
            (1 - smooth(t, e.pdi, e.touch - 20) + smooth(t, e.ascent, e.insert))
          : returning
            ? pi * (1 - smooth(t, e.drogue, e.drogue + 12)) +
              pi *
                (smooth(t, e.splash, e.splash + 6) -
                  smooth(t, e.upright - 12, e.upright))
            : -pi / 2;
    vehicle.position.set(0, -offset, 0).applyQuaternion(vehicle.quaternion);
    if (t >= e.splash)
      vehicle.position.y += 0.45 * Math.sin(0.698 * (t - e.splash));
    if (t >= e.sm && t < e.sm + 45)
      vehicle.rotation.z = -pi / 2 - (pi / 2) * smooth(t, e.sm, e.sm + 45);
    mobile.visible = t < 66;
    mobile.position.set(
      -0.5 * Math.max(0, t - 13) ** 2,
      -56 - altitude * 1000,
      0,
    );
    crawler.visible = crawl < 1;
    arms.forEach(
      (a, i) => (a.rotation.y = 1.42 * smooth(t, -6 + i * 0.9, 2 + i * 0.7)),
    );
    first.visible = t < e.split + 15;
    first.position.y = -0.7 * Math.max(0, t - e.split) ** 2;
    second.visible = t < e.split2 + 20;
    second.position.y = -0.35 * Math.max(0, t - e.split2) ** 2;
    third.visible = t < e.extract + 45;
    third.position.y = t < e.detach ? 0 : -90 - 5 * Math.max(0, t - e.extract);
    tower.visible = t < e.escape + 6;
    tower.position.y = 4 * Math.max(0, t - e.escape) ** 2;
    fairing.visible = t < e.detach;
    fire.forEach((o, i) => {
      o.visible = between(e.ignite, i ? e.meco : e.centre);
      o.scale.y =
        (0.95 + 0.05 * Math.sin(36 * t + i)) * smooth(t, e.ignite, -2);
    });
    f2.visible = between(e.second, e.seco);
    f3.visible = between(e.third, e.parkCut) || between(e.tli, e.tliEnd);
    lm.visible = between(e.detach, e.jettison + 45);
    lower.visible = t < e.ascent + 16;
    lower.position.y = t < e.ascent ? 0 : -altitude * 1000;
    const followEagle =
      smooth(t, e.undock, e.undock + 15) - smooth(t, e.redock, e.redock + 15);
    lm.position.y = -3.5 * (1 - followEagle) - 2 * Math.max(0, t - e.jettison);
    engine.visible =
      between(e.doi, e.doiEnd) ||
      between(e.pdi, e.shutdown) ||
      between(e.ascent, e.insert) ||
      between(e.csi, e.csiEnd) ||
      between(e.cdh, e.cdhEnd) ||
      between(e.tpi, e.tpiEnd) ||
      between(e.tpf, e.tpfEnd);
    engine.position.y = t < e.ascent ? -3 : -0.55;
    // Stop the plume at the lunar surface.
    engine.scale.y = Math.min(1, (altitude * 1000 + 0.5) / 6);
    csm.visible =
      t >= e.detach && (!lunar || t < e.undock + 200 || t > e.redock - 420);
    csm.rotation.z =
      t < e.undock
        ? pi * smooth(t, e.rcs, e.dock - 150)
        : t < e.jettison + 45
          ? pi
          : pi * (1 - smooth(t, e.jettison + 45, e.jettison + 180));
    csm.position.y =
      t < e.dock
        ? 14 * (1 - smooth(t, e.detach, e.dock)) +
          15 * Math.sin(pi * smooth(t, e.detach, e.dock))
        : lunar
          ? 3.5 * followEagle + Math.min(t - e.undock, e.redock - t) * 0.18
          : returning
            ? 1.7 * smooth(t, e.sm, e.sm + 12)
            : 3.5 * followEagle;
    service.visible = t < e.sm + 30;
    service.position.y = -1.2 * Math.max(0, t - e.sm);
    sps.visible = [
      [e.evade, e.evadeEnd],
      [e.mcc, e.mccEnd],
      [e.loi, e.loiEnd],
      [e.circ, e.circEnd],
      [e.tei, e.teiEnd],
      [e.homeTrim, e.homeEnd],
    ].some(([a, b]) => between(a, b));
    surface.visible = between(e.touch - 80, e.ascent + 15);
    shadow.material.opacity = smooth(t, e.touch - 80, e.touch);
    surface.position.y = -3.5 - altitude * 1000;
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
    heat.visible = between(e.entry, e.drogue);
    heat.material.opacity = 0.64 * Math.sin(pi * smooth(t, e.entry, e.drogue));
    chutes.visible = between(e.drogue, e.splash + 4);
    chutes.scale.setScalar(
      (0.15 * smooth(t, e.drogue, e.drogue + 4) +
        0.85 * smooth(t, e.mains, e.mains + 7)) *
        (1 - smooth(t, e.splash, e.splash + 4)),
    );
    chutes.position.y = 1.7;
    collar.visible = t >= e.collar;
    collar.position.y = -0.75;
    for (const bag of bags) bag.visible = t >= e.upright;
    for (let i = 0; i < chutes.children.length; i++)
      chutes.children[i].visible = t >= e.mains || i < 26;
    renderer.clearDepth();
    renderer.render(scene, camera);
  };
}
const tau = 2 * pi;
let draw;
export function drawApollo(...args) {
  draw ??= create();
  draw(...args);
}
