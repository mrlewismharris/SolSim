import { falconPose, falconPower, merlinMounts, placePayload } from "./falcon-flight.js";
import { bake, group } from "./griffin-hardware.js";
import { hardwareDetail } from "./hardware-detail.js";
import { interstageInterior } from "./interstage.js";
import { missionLighting } from "../rendering/mission-lighting.js";
import { recoveryOcean, moveDeck } from "./ocean.js";
import { createJets } from "./engine-jets.js";
import { falconExhaust } from "./falcon-exhaust.js";
import { launchNoise } from "./launch-clouds.js";
import { updateModelShadow } from "../rendering/model-shadows.js";
import { padLights } from "./pad-lights.js";
import * as T from "three";
import { miniModel } from "./starlink-model.js";

const white = 0xe9ecea,
  black = 0x1a2029,
  steel = 0x637181,
  orange = 0xf1ae46;
const vacuumExit = -2.9;
const deployedAngle = 2.03;
// Lowest corner of the 40 cm foot pad measured from the stage joint.
const deckHeight =
  40.7 -
  9.2 * Math.cos(deployedAngle) +
  0.2 * (Math.sin(deployedAngle) - Math.cos(deployedAngle));
const smooth = T.MathUtils.smoothstep;
const v = (...a) => new T.Vector3(...a);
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
  const m = mesh(g, new T.CylinderGeometry(r, r, a.distanceTo(b), 10), c, mid.x, mid.y, mid.z);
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
          j > 0 ? .09 : .078,
          steel,
        );
      }
    }
  for (let i = 1; i <= 10; i++)
    box(t, 0, (i * h) / 10, 0, w + 0.25, 0.24, w + 0.25, steel);
  return t;
}
// The same USGS SLC-40 tile used by the globe, draped under the launch
// hardware so the tower camera retains ground detail during tile changes.
function capeGround(pad, mission) {
  if (!globalThis.document?.createElementNS) return;
  const width = 2560 * Math.cos(T.MathUtils.degToRad(mission.lat));
  const geometry = new T.PlaneGeometry(width, width, 48, 48);
  geometry.rotateX(-Math.PI / 2);
  const { position } = geometry.attributes;
  const colors = [];
  for (let i = 0; i < position.count; i++) {
    const r = Math.hypot(position.getX(i), position.getZ(i));
    position.setY(i, -.3 - r * r / 12742000);
    colors.push(1, 1, 1, 1 - smooth(r, width * .34, width * .5));
  }
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 4));
  const map = new T.TextureLoader().load("/cape/slc40-2560.jpg", () => ground.visible = true);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const ground = new T.Mesh(geometry, new T.MeshBasicMaterial({
    map, vertexColors: true, transparent: true, depthWrite: false,
  }));
  ground.visible = false;
  ground.rotation.y = T.MathUtils.degToRad(mission.heading - 90);
  ground.renderOrder = -1;
  pad.add(ground);
}

function serviceHardware(pad, mast) {
  const rail = 0xe5a838, pipe = 0xb7bec1;
  for (const s of [-1, 1]) {
    // Propellant lines and hydraulic braces retract with the strongback.
    for (const z of [.44, .94, 1.38])
      strut(mast, v(-1, 2, z * s), v(-1, 56, z * s), .15, pipe);
    for (let k = 1; k <= 10; k++) {
      const h = k * 5.8;
      box(mast, 0, h + .85, s * 1.39, 2.9, .065, .06, rail);
      for (const x of [-1.35, 0, 1.35]) box(mast, x, h + .5, s * 1.39, .06, .86, .05, rail);
    }
    strut(mast, v(-1.4, 5, s), v(-4.4, 1, s), .28, black);
    for (let k = 0; k < 5; k++) {
      const h = 16 + k * 10;
      strut(mast, v(1, h - 2, s), v(2.8, h, s), .12, steel);
      box(mast, 2.84, h, s * .95, .4, .94, .36, black);
    }
    // Service galleries and painted safety rails on either side of the trench.
    box(pad, 0, 5.8, s * 10, 23, .35, 2.4, steel);
    for (const h of [6.45, 6.96]) box(pad, 0, h, s * 11, 23, .08, .08, rail);
    for (let k = -11; k <= 11; k += 2) {
      box(pad, k, 6.38, s * 11, .08, 1.16, .065, rail);
      box(pad, k, 3, s * 10, .28, 6, .28, steel);
    }
    for (const x of [78, 79, 80]) {
      const bend = -42 - (x - 78);
      strut(pad, v(s * x, .82, bend), v(s * x, .82, 34), .33, pipe);
      strut(pad, v(s * x, .82, bend), v(s * 8, .82, bend), .33, pipe);
    }
    for (const z of [-1, 1]) {
      for (let i = 0; i < 9; i++)
        box(pad, s * (18 + 6 * i), .14, z * 18, 3, .015, .26, white);
      strut(pad, v(s * 46, 65, z * 52), v(s * 76, 0, z * 65), .046, steel);
    }
  }
}

// Paint flush markings into the surface itself. Mip filtering keeps thin
// lines stable at a distance without a second surface competing for depth.
function paintSurface(part, w, h, colorAt) {
  const pixels = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const color = colorAt(x, y), i = 4 * (x + y * w);
    pixels[i] = color >> 16;
    pixels[i + 1] = color >> 8;
    pixels[i + 2] = color;
    pixels[i + 3] = 255;
  }
  const map = new T.DataTexture(pixels, w, h);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = 8;
  map.needsUpdate = true;
  part.material = part.material.clone();
  part.material.color.setHex(0xffffff);
  part.material.map = map;
  return map;
}

function paintTop(part, w, h, colorAt) {
  const { normal, uv } = part.geometry.attributes;
  for (let i = 0; i < uv.count; i++) if (normal.getY(i) < 1) uv.setXY(i, .2, .2);
  return paintSurface(part, w, h, colorAt);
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
    const barge = box(deck, 0, -2, 0, 52, 4, 89, black);
    paintTop(barge, 520, 890, (x, y) => {
      const d = Math.hypot(x + .5 - 260, y + .5 - 445) / 10;
      if (d > 15.55 && d < 16) return orange;
      if ((d > 4.55 && d < 5) || (d > 19.55 && d < 20)) return white;
      return black;
    });
    for (const s of [-1, 1])
      for (const j of [-1, 1]) {
        box(deck, s * 21, 1, j * 40, 6, 2, 6, steel);
        box(deck, s * 24, 2, j * 39, 0.2, 6, 0.2, orange);
      }
  } else {
    const apron = box(g, 0, 0.01, 0, 180, 0.2, 160, 0x929590);
    const seams = paintTop(apron, 180, 180, (x, y) => !x || !y ? steel : 0x929590);
    seams.wrapS = seams.wrapT = T.RepeatWrapping;
    seams.repeat.set(18, 16);
    seams.offset.setScalar(.5 / 180);
    const track = box(g, 0, 0.13, 0, 16, 0.25, 458, steel);
    paintTop(track, 320, 1, x => Math.abs(Math.abs(x + .5 - 160) - 140) < 2 ? orange : steel);
    for (const s of [-1, 1]) {
      box(g, 0, 3, s * 6, 20, 6, 6, steel);
      box(g, 0, 6.5, s * 4.6, 20, 1, 6, black);
      for (const j of [-1, 1]) {
        const mast = tower(g, s * 46, j * 52, 65, 2.3);
        tube(mast, 71, 12, 0.32, white, 0.19);
        box(g, s * 57, 5, j * 90, 60, 10, 27, 0xbac4c9);
        box(g, s * 57, 10, j * 90, 61, 0.5, 28, steel);
        for (let k = -2; k <= 2; k++) {
          box(g, s * 57 + k * 11, 4.05, j * 76.4, 9, 7.9, 0.3, steel);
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
// Install after cloning the Heavy cores. Each bell needs its own uniforms
// and flare callback, even when the hardware shares geometry and materials.
function merlins(parent, jet, heat, falcon9, offset = 0) {
  const shimmer = heat(parent, -42.94, 1.85);
  const engines = merlinMounts.map(([x, z], i) =>
    jet(parent, x, -42.94, z, 0.45, offset + i, falcon9 ? { merlin: true } : null));
  // In dense air the nine separate streams merge into one bright column.
  const wake = falcon9 && jet(parent, 0, -42.94, 0, 1.79, 9, { merlin: true, merged: true });
  return (power, altitude, clearance) => {
    const expansion = smooth(altitude, 0, 48);
    const ascent = power[1];
    const entry = !ascent && power[2];
    const landing = !entry && !ascent;
    shimmer(power[0], clearance);
    const length = landing ? 32 : entry ? 47 : falcon9 ? 21 + 63 * expansion : 46 + 50 * expansion;
    engines.forEach((fire, i) => {
      fire(power[i], length, (falcon9 ? .082 : .125) + .21 * expansion, clearance,
        i ? .018 + .075 * expansion : 0);
    });
    if (wake) wake(ascent * (1 - smooth(altitude, 15, 48)), 93 + 48 * expansion,
      .065 + .16 * expansion, clearance);
  };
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
export { group, mesh, box, tube, strut, tower, platform, rocket, smoke };
// Vary the thermal glow along the nozzle extension. The throat is cooled,
// and vertical streaks remain visible through the circumferential ribs.
function nozzleHeat() {
  const w = 128, h = 64;
  const pixels = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const u = y / (h - 1);
    const hot = (.58 + .42 * smooth(u, 0, .23)) * (1 - smooth(u, .42, .94));
    for (let x = 0; x < w; x++) {
      const variation = .82 + .1 * Math.cos(x * 2.16) + .06 * Math.sin(x * .74 + 3 * u);
      const index = 4 * (y * w + x);
      pixels.fill(255 * hot * variation, index, index + 3);
      pixels[index + 3] = 255;
    }
  }
  const texture = new T.DataTexture(pixels, w, h);
  texture.magFilter = texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function shell(parent, profile, color, x = 0, z = 0, segments = 48) {
  return mesh(parent, new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), segments), color, x, 0, z);
}

// Reserve each weld band its own strip of the barrel. A capped solid
// cylinder over the wall also filled the interior at every weld.
function tankWall(parent, bottom, top, stations, finish, rim) {
  const heights = [bottom, ...stations.flatMap(y => [y - .05, y + .05])];
  if (heights.at(-1) < top) heights.push(top);
  const wall = shell(parent, heights.map(y => [1.83, y]), finish);
  const { index, attributes: { uv, position } } = wall.geometry;
  const indices = [];
  for (let i = 0; i < index.count; i += 6) {
    const row = index.getX(i) % heights.length;
    if (row % 2 === 0) indices.push(...index.array.subarray(i, i + 6));
  }
  wall.geometry.setIndex(indices);
  for (let i = 0; i < uv.count; i++) uv.setY(i, (position.getY(i) - bottom) / (top - bottom));
  for (const y of stations)
    shell(parent, [[1.83, y - .05], [rim, y - .04], [rim, y + .04], [1.83, y + .05]], steel);
  return wall;
}

function rocket(m) {
  const falcon9 = m.id === "56287";
  const root = new T.Group(),
    booster = group(root),
    upper = group(root),
    legs = [],
    fins = [],
    shells = [],
    stack = [];
  // Origin at the separation joint. Lower and upper stages use metres.
  tankWall(booster, -40.5, -6.45, [-40, -38, -33, -26, -16, -8, -6.5], 0xd1d0c9, 1.85);
  // The vacuum nozzle nests inside this open interstage until separation.
  tankWall(booster, -6.45, 0, [-.3], black, 1.85);
  shell(booster, [[0, -41.55], [1.82, -41.55], [1.83, -40.5]], black);
  for (const x of [-1, 1])
    box(booster, x * 1.83, -23, 0, 0.13, 34, 0.21, steel);
  for (const [x, z] of merlinMounts) {
    // Adjacent octaweb centres are 895 mm apart. Keep the rolled
    // lips clear of one another, with an open throat behind each lip.
    shell(booster, [[.435, -42.81], [.25, -41.55], [.222, -41.535], [.407, -42.81]], black, x, z);
    shell(booster, [[.407, -42.81], [.412, -42.94], [.445, -42.94],
      [.445, -42.84], [.435, -42.81]], steel, x, z);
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
      // Inset the crossbars so the lattice has a single face at each joint.
      box(fin, 0, j * 0.27, 0, 0.11, 0.045, 1.45, steel);
    }
  }
  // Aft and reverse cameras see the inside of the bell as well as its ribs.
  // Radiative heating of the thin Merlin Vacuum nozzle extension.
  const extension = mesh(upper, new T.CylinderGeometry(.55, 1.44, 2.85, 48, 1, true), steel, 0, -1.45, 0);
  extension.material = extension.material.clone();
  extension.material.emissive.setHex(0xff5c1a);
  extension.material.emissiveMap = nozzleHeat();
  extension.material.emissiveIntensity = 0;
  mesh(upper, new T.CylinderGeometry(.53, 1.42, 2.85, 48, 1, true), black, 0, -1.45, 0);
  tube(upper, -.045, .08, .57, 0x08090c);
  mesh(upper, new T.RingGeometry(1.41, 1.46, 48), white, 0, -2.875, 0).rotation.x = Math.PI / 2;
  extension.userData.bands = [];
  for (let i = 0; i < 11; i++) {
    const y = -2.82 + i * .21;
    const radius = T.MathUtils.lerp(1.44, .55, (y + 2.875) / 2.85);
    const rib = new T.TorusGeometry(radius + .012, .024, 6, 48);
    const band = mesh(upper, rib, black, 0, y, 0);
    band.rotation.x = Math.PI / 2;
    band.material = band.material.clone();
    band.material.emissive.copy(extension.material.emissive).multiplyScalar(.51 * (1 - smooth(i, 6, 11)));
    extension.userData.bands.push(band.material);
  }
  const turbulence = { value: launchNoise() };
  const { jet, heat, setTime } = createJets(turbulence);
  const vacuum = jet(upper, 0, vacuumExit, 0, 1.42, 0, {
    fringe: [1, .44, .19], brightness: falcon9 ? .18 : 1.62, flare: .62,
  });
  // Place the flag on the curved tank wall. Start the UV seam on the back
  // of the stage and keep the end caps clear of the painted region.
  const tank = tankWall(upper, 0, 13.59, [.22, 4, 9, 13.35], white, 1.84);
  tank.rotation.y = Math.PI;
  // Seat the lower face just inside the interstage lining's 1.75 m lip.
  shell(upper, [[0, 0], [1.72, 0], [1.79, .022], [1.83, 0]], white);
  paintSurface(tank, 672, 840, (x, y) => {
    y = Math.floor(y * 13.59 / 14);
    if (x < 292 || x >= 380 || y < 598 || y >= 650) return white;
    if (x < 330 && y >= 622) return 0x204374;
    return Math.floor((y - 598) / 4) % 2 ? white : 0xad2633;
  });
  tank.material.side = T.FrontSide;
  // Match both 40-segment fairing lips to the recessed seat. The
  // shoulder stays with the stage after the two halves pull away.
  shell(upper, [[1.83, 13.59], [1.9, 13.59], [1.9, 14], [1.84, 14],
    [1.84, 13.97], [1.78, 13.97], [1.78, 14]], black, 0, 0, 80);
  shell(upper, [[1.78, 14], [1.5, 14.65], [0, 14.65]], steel, 0, 0, 80);
  box(upper, -1.82, 7, 0, 0.14, 13, 0.16, steel);
  for (const s of [-1, 1]) {
    const half = group(upper, 0, 14, 0);
    // The lathe starts at +Z and sweeps through +X for the positive half.
    // The two cut faces share a plane until the fairing opens.
    const seam = group(half);
    seam.visible = false;
    shells.push({ half, side: s, seam });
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
      mesh(seam, edge, steel, 0, 0, 0).rotation.y = side * Math.PI / 2;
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
  return { root, booster, upper, legs, fins, shells, vacuum, extension, stack,
    jet, turbulence, setTime, engines: (core, offset) => merlins(core, jet, heat, falcon9, offset) };
}

// Install after Heavy's capped side boosters have been cloned. Only the
// centre core has an open interstage facing the vacuum engine.
export function falconSeparation({ root, booster, upper, vacuum, extension }) {
  // The lining already includes the top lip, extending to the shell radius.
  interstageInterior(booster, 0, 1.75, -6.1, 1.74, 0.5);
  const light = new T.PointLight(0xff7722, 0, 55);
  light.name = "Falcon engine spill";
  root.add(light);
  return (corePower, vacuumPower, length) => {
    vacuum(vacuumPower, length, .48);
    extension.material.emissiveIntensity = .68 * vacuumPower;
    for (const band of extension.userData.bands) band.emissiveIntensity = .68 * vacuumPower;
    if (upper.visible && vacuumPower > 0) {
      // Follow the luminous part of the jet as the gap opens. Once the
      // core falls clear, retain just the small light at the bell.
      const gap = -booster.position.y;
      const near = booster.visible ? 1 - smooth(gap, 55, 85) : 0;
      const spread = near * smooth(gap, 0, 30);
      light.position.set(0, vacuumExit - 1 - 10 * spread, 0);
      light.color.setHex(0xffc28a);
      light.distance = 9 + 90 * near;
      light.intensity = vacuumPower * (24 + 2800 * spread * spread);
    } else {
      light.position.set(0, -45, 0).applyQuaternion(booster.quaternion).add(booster.position);
      light.color.setHex(0xff7722);
      light.distance = 55;
      light.intensity = booster.visible ? 650 * corePower : 0;
    }
  };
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
  serviceHardware(pad, strongback);
  // Batch the fixed structures separately so the strongback can still pivot.
  pad.remove(strongback);
  bake(pad);
  pad.add(bake(strongback));
  capeGround(pad, m);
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
  const sun = new T.DirectionalLight(0xfff3df, 3.5);
  const illuminate = padLights(pad, craft.root, strongback);
  const fill = new T.HemisphereLight(0xd5e6ff, 0xd5b99d, 1.35);
  const engines = craft.engines(craft.booster);
  const separationLight = falconSeparation(craft);
  const exhaust = falconExhaust(pad, craft.booster, craft.turbulence, false);
  local.add(craft.root, pad, ship, vapor);
  // A soft fill keeps the payload stack legible in Earth shadow.
  const payloadLight = new T.HemisphereLight(0xcadfff, 0x879ac6, 0);
  scene.add(sun, fill, payloadLight);
  const lighting = missionLighting(sun, fill);
  const detail = hardwareDetail(craft.turbulence);
  sun.castShadow = true;
  scene.traverse((o) => {
    detail(o);
    if (o.isMesh && o.material.isMeshStandardMaterial) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  // At launch the 12 folded panels share one package. Compressing
  // every panel's edge into that space left micron-scale gaps. Use a
  // single cover of the same dimensions until the wing starts opening.
  const folded = new Map();
  const wings = craft.stack.map(sat => sat.children[0].children.filter(o => o.isGroup).map(wing => {
    const panel = wing.children[0], open = panel.geometry;
    if (!folded.has(open)) {
      open.computeBoundingBox();
      const size = open.boundingBox.getSize(v()), centre = open.boundingBox.getCenter(v());
      const cover = new T.BoxGeometry(...size.toArray()).translate(...centre.toArray());
      const color = new T.Color(0xb6bdc5);
      const colors = new Float32Array(cover.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
      cover.setAttribute("color", new T.BufferAttribute(colors, 3));
      folded.set(open, cover);
    }
    return amount => {
      panel.geometry = amount ? open : folded.get(open);
      wing.scale.x = .005 + .995 * amount;
    };
  }));
  return function draw(renderer, camera, state, orientation, light, profile, subject) {
    const { t, e, altitude, booster } = state;
    const pose = falconPose(state);
    const phase = t - e.split;
    const landing = booster && t >= e.entryEnd;
    scene.quaternion.copy(orientation);
    sun.position.copy(light).applyQuaternion(orientation.clone().invert());
    pad.visible = !booster && altitude < 4;
    const night = illuminate(renderer, t, sun.position.y, altitude);
    lighting(altitude, false, sun.position.y, night);
    payloadLight.intensity = 1.28 * smooth(t, e.split - 15, e.split + 1) *
      (1 - smooth(t, e.end - 14, e.end));
    sun.position.multiplyScalar(180);
    craft.root.position.set(0, 0, 0);
    craft.root.rotation.set(0, 0, pose.angle);
    craft.booster.visible = phase < 13 || booster;
    craft.upper.visible = !booster;
    craft.booster.position.y = pose.core;
    craft.booster.rotation.z = pose.tilt;
    const power = state.engines ?? falconPower(state);
    craft.setTime(t, altitude);
    const clearance = (booster ? deckHeight : 50) - 42.94 + altitude * 1000;
    engines(power.core, altitude, clearance);
    separationLight(power.core[0], power.upper[0], 38);
    const legAngle = deployedAngle * smooth(t, e.touch - 9, e.touch - 1);
    craft.legs.forEach((g) => (g.rotation.z = -legAngle));
    craft.fins.forEach(
      (g) => (g.rotation.z = -1.56 * smooth(t, e.split + 6, e.split + 13)),
    );
    craft.shells.forEach(({ half: g, side: sign, seam }) => {
      const age = Math.max(0, t - e.fairing);
      g.visible = age < 11;
      seam.visible = age > 0;
      g.rotation.z = -sign * age * 0.39;
      g.position.set(sign * age * 2.4, 14 - age * age * 0.45, 0);
    });
    craft.stack.forEach((g, i) => {
      placePayload(g, i, state);
      for (const extend of wings[i]) extend(smooth(t, e.arrays + (i % 7), e.end - 5));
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
    pad.position.copy(pose.pad);
    strongback.rotation.z = 0.035 + 0.15 * smooth(t, -3, 6);
    ship.position.set(
      Math.max(0, e.touch - t) ** 2 * 0.36,
      -deckHeight - base,
      0,
    );
    vapor.visible = landing && t > e.touch - 5;
    if (vapor.visible) {
      const age = t - e.touch + 5;
      vapor.position.copy(ship.position);
      const glow = power.core[0] * (1 - smooth(altitude, 0, .12));
      vapor.children.forEach((p, i) => {
        const a = age - i * 0.042,
          angle = i * 2.4;
        p.visible = a > 0;
        const width =
          (1 + Math.max(0, a) * (5 + (i % 4))) * 0.42;
        p.position.set(
          Math.cos(angle) * a * (2 + (i % 6)),
          2 + a * (0.4 + (i % 5) * 0.56),
          Math.sin(angle) * a * (3 + (i % 4)),
        );
        p.scale.setScalar(width);
        p.material.opacity = 0.4 * (1 - smooth(a, 5, 15));
        lightVapor(p, i, a, night, glow);
      });
    }
    local.position.copy(pose.focus).negate();
    exhaust(camera, light, t, altitude, night, e.ignite);
    profile?.phase("Shadow setup");
    updateModelShadow(renderer, sun, local, 77, t);
    profile?.phase("Launch", true);
    renderer.render(scene, camera);
    const tracked = booster ? craft.booster : t >= e.deploy ? craft.stack[state.payload.index] : craft.root;
    state.top = v(0, 1, 0).transformDirection(tracked.matrixWorld);
    if (subject) subject.model = tracked;
    return scene;
  };
}
