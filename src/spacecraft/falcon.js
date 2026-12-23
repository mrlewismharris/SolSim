import { recoveryOcean, moveDeck } from "./ocean.js";
import { flameFlare } from "../rendering/emitters.js";
import { updateModelShadow } from "../rendering/model-shadows.js";
import { padLights } from "./pad-lights.js";
import * as T from "three";
import { miniModel } from "./starlink-model.js";
import { separation } from "./starlink.js";

const white = 0xe9ecea,
  black = 0x1a2029,
  steel = 0x637181,
  orange = 0xf1ae46;
const rad = Math.PI / 180;
const deployedAngle = 2.03;
// Lowest corner of the 40 cm foot pad measured from the stage joint.
const deckHeight =
  40.7 -
  9.2 * Math.cos(deployedAngle) +
  0.2 * (Math.sin(deployedAngle) - Math.cos(deployedAngle));
const smooth = T.MathUtils.smoothstep;
const v = (...a) => new T.Vector3(...a);
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
const materials = new Map();
function mesh(parent, geo, color, x, y, z) {
  if (!materials.has(color))
    materials.set(
      color,
      new T.MeshStandardMaterial({
        color,
        roughness: 0.68,
        side: T.DoubleSide,
        shadowSide: T.BackSide,
      }),
    );
  const m = new T.Mesh(geo, materials.get(color));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
const box = (g, x, y, z, w, h, d, c) =>
  mesh(g, new T.BoxGeometry(w, h, d), c, x, y, z);
const tube = (g, y, h, r, c, top = r, x = 0, z = 0) =>
  mesh(g, new T.CylinderGeometry(top, r, h, 48), c, x, y, z);
function strut(g, a, b, r, c) {
  const mid = a.clone().lerp(b, 0.5);
  const m = tube(g, mid.y, a.distanceTo(b), r, c, r, mid.x, mid.z);
  m.quaternion.setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}
function tower(g, x, z, h, w) {
  const t = group(g, x, 0, z);
  for (const s of [-1, 1])
    for (const j of [-1, 1]) {
      box(t, (s * w) / 2, h / 2, (j * w) / 2, 0.21, h, 0.21, steel);
      for (let i = 0; i < 10; i++) {
        const a = (i * h) / 10,
          b = ((i + 1) * h) / 10;
        strut(
          t,
          v((s * w) / 2, a, (j * w) / 2),
          v((-s * w) / 2, b, (j * w) / 2),
          0.09,
          steel,
        );
        strut(
          t,
          v((s * w) / 2, a, (j * w) / 2),
          v((s * w) / 2, b, (-j * w) / 2),
          0.09,
          steel,
        );
      }
    }
  for (let i = 1; i <= 10; i++)
    box(t, 0, (i * h) / 10, 0, w + 0.25, 0.24, w + 0.25, steel);
  return t;
}
function platform(landing) {
  const g = new T.Group();
  if (landing) {
    const ocean = recoveryOcean();
    ocean.position.y = -4.1;
    g.add(ocean);
    g.userData.ocean = ocean.material.uniforms;
    const deck = group(g);
    g.userData.deck = deck;
    box(deck, 0, -2, 0, 52, 4, 89, black);
    for (const r of [5, 16, 20]) {
      const ring = mesh(
        deck,
        new T.RingGeometry(r - 0.45, r, 96),
        r === 16 ? orange : white,
        0,
        0.025,
        0,
      );
      ring.rotation.x = -Math.PI / 2;
    }
    for (const s of [-1, 1])
      for (const j of [-1, 1]) {
        box(deck, s * 21, 1, j * 40, 6, 2, 6, steel);
        box(deck, s * 24, 2, j * 39, 0.2, 6, 0.2, orange);
      }
  } else {
    box(g, 0, 0.01, 0, 180, 0.2, 160, 0x929590);
    for (let i = -8; i <= 8; i++) {
      box(g, i * 10, 0.112, 0, 0.055, 0.002, 160, steel);
      box(g, 0, 0.112, i * 10, 180, 0.002, 0.055, steel);
    }
    for (const side of [-1, 1])
      box(g, side * 7, 0.27, 0, 0.2, 0.03, 458, orange);
    box(g, 0, 0.13, 0, 16, 0.25, 458, steel);
    for (const s of [-1, 1]) {
      box(g, 0, 3, s * 6, 20, 6, 6, steel);
      box(g, 0, 6.5, s * 4.6, 20, 1, 6, black);
      for (const j of [-1, 1]) {
        const mast = tower(g, s * 46, j * 52, 65, 2.3);
        tube(mast, 71, 12, 0.32, white, 0.19);
        box(g, s * 57, 5, j * 90, 60, 10, 27, 0xbac4c9);
        box(g, s * 57, 10, j * 90, 61, 0.5, 28, steel);
        for (let k = -2; k <= 2; k++) {
          box(g, s * 57 + k * 11, 4, j * 76.4, 9, 8, 0.3, steel);
          box(g, s * 57 + k * 11, 7, j * 76.2, 8, 0.8, 0.3, black);
        }
      }
      for (let i = 0; i < 5; i++) {
        tube(g, 9, 18, 4, white, 4, 90 * s, 17 * i - 38);
        for (const h of [1, 15, 18])
          tube(g, h, 0.22, 4.09, steel, 4.09, 90 * s, 17 * i - 38);
        strut(
          g,
          v(86 * s, 7, 17 * i - 38),
          v(81 * s, 7, 17 * i - 38),
          0.35,
          steel,
        );
        strut(
          g,
          v(81 * s, 7, 17 * i - 38),
          v(81 * s, 0, 17 * i - 38),
          0.35,
          steel,
        );
        mesh(
          g,
          new T.SphereGeometry(4, 24, 12),
          white,
          90 * s,
          18,
          17 * i - 38,
        );
      }
    }
  }
  return g;
}
// Engine exhaust is rendered in nested translucent shells with axial falloff.
function plume(parent, x, y, z, r) {
  const g = group(parent, x, y, z);
  for (let i = 0; i < 3; i++) {
    const m = new T.Mesh(
      new T.CylinderGeometry(
        r * (0.64 + i * 0.29),
        r * (1.5 + i * 1.3),
        1,
        32,
        1,
        true,
      ),
      new T.ShaderMaterial({
        uniforms: { layer: { value: i }, time: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader:
          "varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec2 st;uniform float time,layer;
 // Space the pulses farther apart so faster flow stays readable at 30 fps.
 void main(){float t=st.y;float pulse=.85+.15*sin(45.*t+time*52.6+3.*sin(st.x*31.4));
 vec3 flame=mix(vec3(.98,.22,.025),vec3(1.,.95,.7),t*t);
 gl_FragColor=vec4(flame,pow(t,1.3+layer)*pulse*(1.-.39*layer));}`,
      }),
    );
    m.position.y = -0.5;
    if (i === 0) flameFlare(m, 0.34, r < 0.25 ? 0.35 : 0.73);
    g.add(m);
  }
  return g;
}
function burn(g, t, length) {
  g.visible = length > 0.01;
  g.scale.y = Math.max(0.01, length * (1 + 0.045 * Math.sin(t * 54)));
  for (const m of g.children) m.material.uniforms.time.value = t;
}
function smoke() {
  const g = new T.Group();
  const data = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 4096; i++) {
    const d = Math.hypot((i % 64) - 31.5, Math.floor(i / 64) - 31.5) / 32;
    data.set(
      [255, 255, 255, Math.round(255 * Math.pow(Math.max(0, 1 - d * d), 2))],
      i * 4,
    );
  }
  const tex = new T.DataTexture(data, 64, 64);
  tex.needsUpdate = true;
  for (let i = 0; i < 180; i++)
    g.add(
      new T.Sprite(
        new T.SpriteMaterial({
          map: tex,
          depthWrite: false,
          color: i % 3 ? 0xe6e5df : 0xb3ada6,
        }),
      ),
    );
  return g;
}
// Unlit sprites otherwise stay daylight white at night. Trap the engine
// light in the fresh plume, cooling it as it spreads away from the trench.
const mist = new T.Color(0x474b54), reflected = new T.Color(0xffbd72);
export function lightVapor(particle, index, age, night, burn) {
  const { material } = particle;
  material.color.setHex(index % 3 ? 0xe6e5df : 0xb3ada6);
  if (night > 0) {
    material.color.lerp(mist, night).multiplyScalar(1 - night * (index % 5) * .08);
    material.color.lerp(reflected, night * burn * (1 - smooth(age, .25, 6)) * .9);
    material.opacity *= 1 - .65 * night;
  }
}
export { group, mesh, box, tube, strut, tower, platform, plume, burn, rocket, smoke };
function rocket(m) {
  const root = new T.Group(),
    booster = group(root),
    upper = group(root),
    engines = [],
    legs = [],
    fins = [],
    shells = [],
    stack = [];
  // Origin at the separation joint. Lower and upper stages use metres.
  tube(booster, -23.5, 34, 1.83, 0xd1d0c9);
  // The vacuum nozzle nests inside this open interstage until separation.
  mesh(booster, new T.CylinderGeometry(1.83, 1.83, 6.5, 48, 1, true), black, 0, -3.25, 0);
  mesh(booster, new T.CylinderGeometry(1.85, 1.85, .1, 48, 1, true), steel, 0, -.3, 0);
  mesh(booster, new T.RingGeometry(1.75, 1.83, 48), steel, 0, 0, 0).rotation.x = Math.PI / 2;
  tube(booster, -41, 1.1, 1.82, black, 1.83);
  for (const y of [-40, -38, -33, -26, -16, -8, -6.5])
    tube(booster, y, 0.1, 1.85, steel);
  for (const x of [-1, 1])
    box(booster, x * 1.83, -23, 0, 0.13, 34, 0.21, steel);
  for (let i = 0; i < 9; i++) {
    const x = i ? 1.17 * Math.cos((i * Math.PI) / 4) : 0,
      z = i ? 1.17 * Math.sin((i * Math.PI) / 4) : 0;
    tube(booster, -42.2, 1.45, 0.44, black, 0.25, x, z);
    tube(booster, -42.86, 0.1, 0.46, steel, 0.46, x, z);
    engines.push(plume(booster, x, -42.94, z, 0.45));
  }
  for (let i = 0; i < 4; i++) {
    const hinge = group(booster);
    hinge.rotation.y = ((i + 0.5) * Math.PI) / 2;
    const leg = group(hinge, 1.85, -40.7);
    legs.push(leg);
    for (const s of [-1, 1])
      strut(leg, v(0, 0, s * 0.64), v(0.1, 9.2, 0), 0.15, black);
    box(leg, 0, 4.6, 0, 0.12, 9, 0.38, black);
    box(leg, 0, 9.2, 0, 0.4, 0.4, 0.8, steel);
    const fin = group(hinge, 1.88, -4.6);
    fins.push(fin);
    for (let j = 0; j <= 7; j++) {
      box(fin, 0, 0.95, j * 0.2 - 0.7, 0.13, 1.9, 0.045, steel);
      box(fin, 0, j * 0.27, 0, 0.13, 0.045, 1.45, steel);
    }
  }
  // Aft and reverse cameras see the inside of the bell as well as its ribs.
  mesh(upper, new T.CylinderGeometry(.55, 1.44, 2.85, 48, 1, true), steel, 0, -1.45, 0);
  mesh(upper, new T.CylinderGeometry(.53, 1.42, 2.85, 48, 1, true), black, 0, -1.45, 0);
  tube(upper, -.045, .08, .57, 0x08090c);
  mesh(upper, new T.RingGeometry(1.41, 1.46, 48), white, 0, -2.875, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 11; i++) {
    const rib = new T.TorusGeometry(1.43 - i * .066, .024, 6, 48);
    mesh(upper, rib, black, 0, -2.82 + i * .21, 0).rotation.x = Math.PI / 2;
  }
  const vacuum = plume(upper, 0, -2.9, 0, 1.42);
  tube(upper, 7, 14, 1.83, white);
  tube(upper, 13.8, 0.42, 1.9, black);
  tube(upper, 14.3, 0.7, 1.82, steel, 1.5);
  for (const y of [0.22, 4, 9, 13.35]) tube(upper, y, 0.1, 1.84, steel);
  // US flag and service lines.
  for (let i = 0; i < 13; i++)
    box(
      upper,
      0,
      10 + i * 0.065,
      1.832,
      1.52,
      0.066,
      0.025,
      i % 2 ? white : 0xad2633,
    );
  box(upper, -0.43, 10.6, 1.85, 0.65, 0.45, 0.03, 0x204374);
  box(upper, -1.82, 7, 0, 0.14, 13, 0.16, steel);
  for (const s of [-1, 1]) {
    const half = group(upper, 0, 14, 0);
    // The lathe starts at +Z and sweeps through +X for the positive half.
    shells.push({ half, side: s });
    const profile = [
      [1.84, 0],
      [2.6, 1.7],
      [2.6, 8.1],
      [2.52, 9.3],
      [2.28, 10.6],
      [1.8, 11.85],
      [1.2, 12.9],
      [0.5, 13.75],
      [0, 13.98],
    ].map((p) => new T.Vector2(...p));
    // Give the exposed lining its own inward normals. On a single two-sided
    // sheet the shadow bias pointed out of the shell and stippled the inside.
    const lining = profile.map(({ x, y }) =>
      new T.Vector2(Math.max(0, x - .06), y - .06 * smooth(y, 8.1, 13.98)),
    ).reverse();
    const start = s === 1 ? 0 : Math.PI;
    for (const [points, color] of [[profile, white], [lining, 0xbeb9ac]]) {
      const face = mesh(half, new T.LatheGeometry(points, 40, start, Math.PI), color, 0, 0, 0);
      face.material = face.material.clone();
      face.material.side = T.FrontSide;
    }
    const edge = new T.ShapeGeometry(new T.Shape([...profile, ...lining]));
    for (const side of [-1, 1])
      mesh(half, edge, steel, 0, 0, 0).rotation.y = side * Math.PI / 2;
    const lip = new T.RingGeometry(1.78, 1.84, 40, 1, start, Math.PI);
    mesh(half, lip, steel, 0, 0, 0).rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
  }
  const prototype = miniModel();
  for (let i = 0; i < m.count; i++) {
    const sat = group(upper);
    const model = prototype.clone();
    model.scale.setScalar(0.86);
    sat.add(model);
    stack.push(sat);
  }
  return { root, booster, upper, engines, legs, fins, shells, vacuum, stack };
}


export function createFalcon(m) {
  const scene = new T.Scene(),
    local = group(scene);
  const craft = rocket(m),
    pad = platform(false),
    ship = platform(true),
    vapor = smoke();
  const strongback = tower(pad, -4, 0, 58, 2.6);
  for (let i = 0; i < 5; i++)
    box(strongback, 1.6, 16 + i * 10, 0, 2.8, 0.43, 2, 0x434a50);
  // Separate the pad materials from the rocket so only the site fades.
  const siteMaterials = new Map();
  pad.traverse((part) => {
    if (!part.isMesh || part.material.isShaderMaterial) return;
    const source = part.material;
    if (!siteMaterials.has(source)) {
      const material = source.clone();
      material.transparent = true;
      siteMaterials.set(source, material);
    }
    part.material = siteMaterials.get(source);
  });
  const sun = new T.DirectionalLight(0xfff3df, 3.1);
  const illuminate = padLights(pad, craft.root, strongback);
  const fill = new T.HemisphereLight(0xd5e6ff, 0xd5b99d, 1.35);
  const engineGlow = new T.PointLight(0xff7722, 0, 55);
  craft.booster.add(engineGlow);
  engineGlow.position.y = -45;
  local.add(craft.root, pad, ship, vapor);
  scene.add(sun, fill);
  sun.castShadow = true;
  scene.traverse((o) => {
    if (o.isMesh && o.material.isMeshStandardMaterial) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  const wings = craft.stack.map(sat => sat.children[0].children.filter(o => o.isGroup));
  return function draw(renderer, camera, state, orientation, light) {
    const { t, e, altitude, km, pitch, booster } = state;
    const phase = t - e.split,
      release = Math.max(t - e.deploy, 0);
    const landing = booster && t >= e.entryEnd;
    scene.quaternion.copy(orientation);
    sun.position.copy(light).applyQuaternion(orientation.clone().invert());
    pad.visible = !booster && altitude < 4;
    const night = illuminate(renderer, t, sun.position.y, altitude);
    const day = smooth(sun.position.y, -0.4, 0.25) * (1 - night);
    sun.position.multiplyScalar(180);
    fill.intensity = 1.25 + 0.25 * day - 1.21 * night;
    sun.intensity = day * 3.5;
    craft.root.position.set(0, 0, 0);
    craft.root.rotation.set(0, 0, -pitch * rad);
    craft.booster.visible = phase < 13 || booster;
    craft.upper.visible = !booster;
    craft.booster.position.y = booster
      ? 0
      : -Math.max(0, phase) * 1.65 - 1.55 * Math.pow(Math.max(0, t - e.ses), 2);
    craft.booster.rotation.z = booster ? 0 : Math.max(0, phase) * 0.016;
    const ignition = smooth(t, e.ignite, e.lift);
    const ascent = ignition * (1 - smooth(t, e.meco - 0.5, e.meco));
    const entry =
      smooth(t, e.entry, e.entry + 1) *
      (1 - smooth(t, e.entryEnd - 1, e.entryEnd));
    const braking =
      smooth(t, e.landing, e.landing + 1) *
      (1 - smooth(t, e.touch - 0.5, e.touch));
    engineGlow.intensity = 650 * (ascent + braking + entry);
    craft.engines.forEach((g, i) =>
      burn(
        g,
        t,
        ascent * (24 + altitude * 0.38) +
          entry * ([0, 2, 6].includes(i) ? 30 : 0) +
          braking * (i === 0 ? 17 : 0),
      ),
    );
    burn(
      craft.vacuum,
      t,
      38 *
        (smooth(t, e.ses, e.ses + 0.5) * (1 - smooth(t, e.seco - 0.5, e.seco)) +
          smooth(t, e.restart, e.restart + 0.25) *
            (1 - smooth(t, e.cutoff - 0.25, e.cutoff))),
    );
    const legAngle = deployedAngle * smooth(t, e.touch - 9, e.touch - 1);
    craft.legs.forEach((g) => (g.rotation.z = -legAngle));
    craft.fins.forEach(
      (g) => (g.rotation.z = -1.56 * smooth(t, e.split + 6, e.split + 13)),
    );
    craft.shells.forEach(({ half: g, side: sign }) => {
      const age = Math.max(0, t - e.fairing);
      g.visible = age < 11;
      g.rotation.z = -sign * age * 0.39;
      g.position.set(sign * age * 2.4, 14 - age * age * 0.45, 0);
    });
    const selected = craft.stack[state.payload.index];
    const settle = smooth(release, 10, 68);
    craft.stack.forEach((g, i) => {
      const [along, radial, cross] = separation(i, release);
      g.position.set(-radial, 18.4 + release * 1.2 + along, cross);
      const offset = state.offsets?.get(i);
      if (offset) {
        const [x, y, z] = separation(state.payload.index, release);
        g.position.lerp(v(-y - offset.y, 18.4 + release * 1.2 + x + offset.x,
          z + offset.z), smooth(release, 5, 65));
      }
      // The launcher lies along +X at deployment. Settle into the same
      // attitude as the orbit model before the camera hands over.
      const tumble = Math.sin(release * 0.06) * (1 - settle);
      g.rotation.set(Math.sin(i * 7) * tumble * .28, Math.cos(i) * tumble * .19, settle * Math.PI / 2);
      for (const wing of wings[i])
        wing.scale.x = .001 + .999 * smooth(t, e.arrays + (i % 7), e.end - 5);
    });
    if (pad.visible) {
      const opacity = 1 - smooth(altitude, 1.5, 4);
      for (const mat of siteMaterials.values()) mat.opacity = opacity;
    }
    ship.visible = booster && altitude < 6;
    if (ship.visible) {
      const ocean = ship.userData.ocean;
      ocean.seconds.value = t - e.touch;
      ocean.sunDir.value.copy(sun.position).normalize();
      const deck = ship.userData.deck;
      moveDeck(deck, ocean.seconds.value);
      // Match the landing plane over the final metres, pivoting about
      // the feet. At contact the entire vehicle is rigid with the deck.
      const contact = smooth(t, e.touch - 1.5, e.touch);
      if (contact > 0) {
        craft.root.quaternion.slerp(deck.quaternion, contact);
        craft.root.position
          .set(0, deckHeight, 0)
          .applyQuaternion(craft.root.quaternion);
        craft.root.position.y += deck.position.y * contact - deckHeight;
      }
    }
    const base = altitude * 1000;
    pad.position.set(-km * 1000, -50 - base, 0);
    strongback.rotation.z = 0.035 + 0.15 * smooth(t, -3, 6);
    ship.position.set(
      Math.max(0, e.touch - t) ** 2 * 0.36,
      -deckHeight - base,
      0,
    );
    vapor.visible = (t >= -3 && t < 22) || (landing && t > e.touch - 5);
    if (vapor.visible) {
      const age = landing ? t - e.touch + 5 : t + 3;
      vapor.position.copy(landing ? ship.position : pad.position);
      const glow = ascent * (1 - smooth(altitude, 0, .12));
      vapor.children.forEach((p, i) => {
        const a = age - i * 0.042,
          angle = i * 2.4;
        p.visible = a > 0;
        const width =
          (1 + Math.max(0, a) * (5 + (i % 4))) * (landing ? 0.42 : 1.32);
        p.position.set(
          Math.cos(angle) * a * (2 + (i % 6)),
          2 + a * (0.4 + (i % 5) * 0.56),
          Math.sin(angle) * a * (3 + (i % 4)),
        );
        p.scale.setScalar(width);
        p.material.opacity = (landing ? 0.4 : 0.86) * (1 - smooth(a, 5, 15));
        lightVapor(p, i, a, night, glow);
      });
    }
    const focus = v(0, -7 + 16 * smooth(t, e.split, e.split + 12), 0);
    if (booster) focus.y = -22;
    else focus.lerp(selected.position, smooth(release, 0, 25));
    // Keep the horizon stable so the ship's movement is visible.
    if (!booster || t < e.touch - 1.5)
      focus.applyQuaternion(craft.root.quaternion);
    local.position.copy(focus).negate();
    updateModelShadow(renderer, sun, local, 77, t);
    renderer.render(scene, camera);
    return scene;
  };
}
