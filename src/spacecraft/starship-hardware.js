import * as T from "three";
import { boosterBells, shipBells } from "./raptors.js";
import { bake as batch } from "./griffin-hardware.js";

const tau = 2 * Math.PI;
const mat = (color, metalness = 0.32, roughness = 0.54) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
const steel = mat(0xbdc5c8, 0.46, 0.32),
  frame = mat(0x535d66),
  iron = mat(0x252d36);
const tile = mat(0x1b2026, 0.09, 0.77),
  silver = mat(0xe8ecec, 0.33, 0.24);
const copper = mat(0xbd783f),
  charcoal = mat(0x080b10),
  ochre = mat(0xe2a84e);
const concrete = mat(0xbeb5a6, 0.02, 0.91),
  light = new T.MeshBasicMaterial({ color: 0xff4831 });
function add(parent, obj, x = 0, y = 0, z = 0) {
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
const group = (parent, ...pos) => add(parent, new T.Group(), ...pos);
const mesh = (parent, geo, material, ...pos) => add(parent, new T.Mesh(geo, material), ...pos);
const box = (p, m, x, y, z, w, h, d) => mesh(p, new T.BoxGeometry(w, h, d), m, x, y, z);
const tube = (p, m, x, y, z, r, h, top = r, segments = 40) =>
  mesh(p, new T.CylinderGeometry(top, r, h, segments), m, x, y, z);
function beam(p, m, a, b, w) {
  const delta = new T.Vector3(...b).sub(new T.Vector3(...a));
  const center = new T.Vector3(...a).addScaledVector(delta, 0.5);
  box(p, m, ...center, w, delta.length(), w).quaternion.setFromUnitVectors(
    new T.Vector3(0, 1, 0),
    delta.normalize(),
  );
}

// Cylindrical UVs keep the welds and heat-shield courses aligned up the
// tapered nose. The variations in steel tone are deterministic per ring.
function skin(height, shield) {
  const canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = 3072;
  const ctx = canvas.getContext("2d");
  const w = canvas.width,
    h = canvas.height;
  const ring = (h * 1.82) / height;
  for (let y = 0, j = 0; y < h; y += ring, j++) {
    const shade = 172 + 13 * Math.sin(j * 19.5);
    ctx.fillStyle = `rgb(${shade} ${shade + 5} ${shade + 8})`;
    ctx.fillRect(0, y, w, ring + 1);
    ctx.fillStyle = "#666c73";
    ctx.fillRect(0, y, w, 2);
    ctx.fillRect((j * 413) % w, y, 2, ring);
    ctx.fillStyle = "#d6dddd";
    ctx.fillRect(0, y + 2, w, 2);
  }
  for (let i = 0; i < w; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.1 + 0.08 * Math.sin(i * 0.021) + 0.02 * Math.sin(i * 0.49)})`;
    ctx.fillRect(i, 0, 1, h);
  }
  if (shield) {
    // LatheGeometry starts at +Z. Leave the dispenser on the steel side.
    const r = 10;
    ctx.fillStyle = "#0b1016";
    ctx.fillRect(0.255 * w, 0, 0.49 * w, h);
    for (let row = 0; row < h / (1.5 * r) + 1; row++) {
      for (let col = 0; col < 43; col++) {
        const x = w * 0.26 + (col + 0.5 * (row % 2)) * r * Math.sqrt(3);
        const y = 1.5 * r * row;
        const c = 43 + Math.floor(5 * Math.cos(17 * col + 93 * row));
        ctx.fillStyle = `rgb(${c} ${c + 5} ${c + 9})`;
        ctx.beginPath();
        for (let k = 0; k < 6; k++)
          ctx.lineTo(x + 0.93 * r * Math.sin((k * tau) / 6), y + 0.93 * r * Math.cos((k * tau) / 6));
        ctx.fill();
      }
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.018,
    metalness: 0.44,
    roughness: 0.35,
  });
}

// Weld bands replace strips of steel. Run their edges and the exposed
// hull on the same 128 meridians, including on the tapered shoulders.
function courses(root, outline, bands, slot = false) {
  const radius = y => {
    const i = outline.findIndex(p => p[1] >= y);
    const [r0, lo] = outline[i - 1], [r1, hi] = outline[i];
    return r0 + (r1 - r0) * (y - lo) / (hi - lo);
  };
  let profile = [...outline];
  const skip = new Set();
  for (const [y, h, r, material] of bands) {
    const lo = y - h / 2, hi = y + h / 2;
    const a = [radius(lo), lo], b = [radius(hi), hi];
    profile = profile.filter(([, level]) => level < lo || level > hi);
    profile.push(a, b);
    skip.add(lo);
    const path = [a, [r, lo + .012], [r, hi - .012], b];
    mesh(root, new T.LatheGeometry(path.map(p => new T.Vector2(...p)), 128), material);
  }
  profile.sort((a, b) => a[1] - b[1]);
  const geo = new T.LatheGeometry(
    profile.map((p) => new T.Vector2(...p)),
    128,
  );
  // The payload door spans 44 of the 128 radial segments, facing +Z.
  const indices = [];
  for (let i = 0; i < geo.index.count; i += 6) {
    const a = geo.index.getX(i);
    const column = Math.floor(a / profile.length), y = profile[a % profile.length][1];
    if (skip.has(y) || (slot && y === 35.8 && (column < 22 || column >= 106))) continue;
    indices.push(...geo.index.array.subarray(i, i + 6));
  }
  geo.setIndex(indices);
  return geo;
}

function hull(root, profile, shield) {
  const height = profile.at(-1)[1];
  const bands = shield
    ? [2.7, 3.3, 14, 28, 35.5].map(y => [y, .11, 4.51, iron])
    : [2, 3.4, 5, 58, 62, 66.9].map(y => [y, y > 66 ? .48 : .13, 4.54, y > 66 ? iron : frame]);
  const geo = courses(root, profile, bands, shield);
  const { uv, position } = geo.attributes;
  for (let i = 0; i < uv.count; i++) uv.setY(i, position.getY(i) / height);
  const surface = mesh(root, geo, skin(height, shield));
  const [radius, base] = profile[0];
  mesh(root, new T.CircleGeometry(radius, 128), charcoal, 0, base, 0).rotation.x = Math.PI / 2;
  return surface.material;
}

function engines(root, mounts) {
  for (const { x, z, r } of mounts) {
    const bell = group(root, x, 0, z);
    const length = r > 1 ? 2.5 : 1.55;
    const path = [
      [r, 0],
      [r * 0.91, length * 0.24],
      [r * 0.66, length * 0.63],
      [r * 0.34, length],
      [r * 0.34, 2.85],
    ];
    mesh(
      bell,
      new T.LatheGeometry(
        path.map((p) => new T.Vector2(...p)),
        28,
      ),
      frame,
    );
    mesh(
      bell,
      new T.LatheGeometry(
        path.reverse().map(([x, y]) => new T.Vector2(x * 0.965, y)),
        28,
      ),
      charcoal,
    );
    tube(bell, iron, 0, length, 0, 0.36 * r, 0.2);
    for (const [fraction, radius] of [
      [0, 1],
      [0.24, 0.92],
      [0.63, 0.67],
      [1, 0.36],
    ])
      mesh(
        bell,
        new T.TorusGeometry(radius * r, 0.035, 5, 28),
        fraction ? copper : steel,
        0,
        length * fraction,
        0,
      ).rotation.x = Math.PI / 2;
  }
}

function gridFin(root, angle) {
  const fin = group(root, 0, 64, 0);
  fin.rotation.y = angle;
  box(fin, iron, 4.65, 0, 0, 1.2, 2, 1.8);
  for (let i = 0; i <= 10; i++) box(fin, frame, 5.1 + i * 0.42, 0, 0, i % 10 ? 0.07 : 0.21, 1.25, 5.35);
  for (let i = 0; i <= 12; i++) box(fin, iron, 7.2, 0, (i - 6) * 0.44, 4.4, 1.27, i % 12 ? 0.065 : 0.2);
  for (const sign of [-1, 1]) beam(fin, steel, [4.4, -2.2, sign * 0.55], [6.3, 0, sign * 2], 0.22);
}

function flap(ship, side, front) {
  const joint = group(ship, side * (front ? 3.3 : 4.32), front ? 39 : 2, front ? 0.8 : 0.32);
  const outline = front
    ? [
        [0, 0],
        [3, 1],
        [2.6, 5],
        [-1.7, 11],
        [-1.7, 4],
      ]
    : [
        [0, 0],
        [4.3, -0.45],
        [4.9, 1],
        [4, 6],
        [0.1, 14],
      ];
  const shape = new T.Shape(outline.map(([x, y]) => new T.Vector2(x * side, y)));
  const surface = mesh(
    joint,
    new T.ExtrudeGeometry(shape, {
      depth: 0.45,
      bevelSize: 0.12,
      bevelThickness: 0.1,
      bevelSegments: 3,
    }),
    tile,
    0,
    0,
    -0.28,
  );
  const panel = surface.clone();
  panel.material = steel;
  panel.scale.set(0.94, 0.97, 0.25);
  panel.position.z = 0.18;
  joint.add(panel);
  tube(joint, iron, 0, front ? 3 : 6, 0, 0.35, front ? 6 : 13);
  for (let i = 0; i < (front ? 3 : 6); i++) tube(joint, silver, 0, 0.6 + i * 2, 0, 0.4, 0.42);
  batch(joint);
  return { joint, side, front };
}

export function buildStack(root) {
  const booster = group(root),
    ship = group(root);
  booster.name = "Super Heavy · B23";
  ship.name = "Starship · S43";
  const b = group(booster),
    s = group(ship);
  const boosterSkin = hull(
    b,
    [
      [4.48, 1.9],
      [4.5, 2.5],
      [4.5, 66.9],
      [4.3, 67.4],
    ],
    false,
  );
  engines(b, boosterBells);
  // End the upper band at the 71 m joint, clear of the ship's skirt band.
  for (const y of [70.23, 70.76])
    mesh(b, new T.CylinderGeometry(4.54, 4.54, .48, 96, 1, true), iron, 0, y, 0);
  // Interior flanges on the open hot-stage adapter.
  for (const y of [67.1, 70.23, 70.76]) {
    mesh(b, new T.CylinderGeometry(4.26, 4.26, 0.48, 96, 1, true, 0, -tau), frame, 0, y, 0);
    for (const dy of [-0.24, 0.24])
      mesh(b, new T.TorusGeometry(4.33, 0.091, 8, 96), steel, 0, y + dy, 0).rotation.x = Math.PI / 2;
  }
  // Open hot-stage adapter with framed exhaust ports.
  for (let i = 0; i < 36; i++) {
    const rib = group(b);
    rib.rotation.y = (tau * i) / 36;
    box(rib, frame, 0, 68.7, 4.37, 0.23, 3.4, 0.31);
    for (const y of [67.5, 69.94]) {
      box(rib, iron, 0, y, 4.2, 0.27, 0.26, 0.07);
      tube(rib, silver, 0, y, 4.14, 0.068, 0.081, 0.068, 6).rotation.x = Math.PI / 2;
    }
    if (i % 2 === 0) beam(rib, steel, [0, 67, 4.37], [0.77, 70.3, 4.3], 0.1);
  }
  for (let i = 0; i < 3; i++) gridFin(b, (i * tau) / 3 + 0.22);
  for (let i = 0; i < 6; i++) {
    const chine = group(b);
    chine.rotation.y = (tau * i) / 6 + 0.25;
    box(chine, steel, 0, 10, 4.65, 1.1, 14, 0.55);
    box(chine, frame, 0, 3.1, 4.72, 1.12, 1, 0.6);
    box(chine, steel, 0, 18.35, 4.46, 1.06, 3, 0.52).rotation.x = -0.15;
    for (const x of [-0.24, 0.24]) tube(chine, i % 2 ? steel : frame, x, 39, 4.52, 0.095, 40, 0.095, 12);
    for (let j = 0; j < 11; j++) box(chine, iron, 0, 20 + j * 3.7, 4.55, 0.75, 0.085, 0.21);
  }
  hull(
    s,
    [
      [4.47, 2.6],
      [4.5, 3.1],
      [4.5, 35],
      [4.48, 35.8],
      [4.44, 37.2],
      [4.42, 38],
      [4.22, 41],
      [3.85, 44],
      [3.29, 47],
      [2.51, 49.6],
      [1.61, 51.6],
      [0.87, 52.72],
      [0.35, 53.26],
      [0.02, 53.43],
    ],
    true,
  );
  // Open skirt surrounding the upper stage engines seats on the adapter.
  const skirt = courses(s, [[4.5, 0], [4.5, 2.5], [4.47, 2.6]],
    [[.09, .13, 4.54, frame], [1.76, .13, 4.54, frame]]);
  mesh(s, skirt, steel);
  mesh(s, new T.CylinderGeometry(4.43, 4.43, 2.6, 96, 1, true, 0, -tau), iron, 0, 1.3, 0);
  engines(s, shipBells);
  for (const side of [-1, 1]) {
    box(b, iron, 0, 60, side * 4.7, 1.1, 1.3, 1.1);
    box(s, iron, 0, 34.8, side * 4.67, 0.86, 0.83, 0.96);
    tube(s, steel, side * 3, 19.25, 3.38, 0.11, 32.5, 0.11, 12);
  }
  for (let i = 0; i < 4; i++) {
    const panel = group(s);
    panel.rotation.y = -0.84 + i * 0.56;
    box(panel, frame, 0, 31, 4.48, 1.08, 1.54, 0.11);
    box(panel, silver, 0, 31, 4.55, 0.98, 1.44, 0.04);
  }
  // Narrow stiffeners, flanged propellant lines and skirt stringers.
  for (const vehicle of [s, b]) {
    for (let i = 0; i < 78; i++) {
      const frame = group(vehicle);
      frame.rotation.y = (tau * i) / 78;
      box(frame, steel, 0, 1.12 + (vehicle === b ? 1.92 : 0), 4.5, 0.062, 1.85, 0.063);
    }
    for (const side of [-1, 1]) {
      const feed = group(vehicle);
      feed.rotation.y = side * 1.44;
      const end = vehicle === b ? 60 : 37;
      box(feed, iron, 0, end / 2 + 1, 4.51, 0.58, end - 3, 0.16);
      for (let j = 0; j < 3; j++)
        tube(feed, j === 0 ? frame : steel, (j - 1) * 0.175, end / 2 + 1, 4.63, 0.078, end - 3.08, 0.078, 10);
      for (let j = 3; j < end; j += 1.82) box(feed, silver, 0, j, 4.64, 0.64, 0.085, 0.22);
    }
  }
  // Domed top of the booster inside the open interstage.
  mesh(b, new T.SphereGeometry(4.22, 48, 16, 0, tau, 0, Math.PI / 2), steel, 0, 67.4, 0).scale.y = 0.39;
  batch(b);
  batch(s);
  const flaps = [-1, 1].flatMap((side) => [flap(ship, side, true), flap(ship, side, false)]);
  const dispenser = buildDispenser(ship);
  return { booster, ship, flaps, boosterSkin, dispenser };
}

// Illustrative internal mechanism. All travel is driven by time relative
// to the nearest release, including when stepping backwards.
function buildDispenser(ship) {
  const bay = group(ship, 0, 36.5, 0);
  const shutter = group(bay);
  const fixed = group(bay);
  const lamp = new T.MeshBasicMaterial({ color: 0xc6f4ff });
  // Continuous arcs match the missing hull segments. Keep the raised
  // shutter inside the taper of the nose, behind the upper sill.
  const arc = (parent, material, radius, y, height, depth) => {
    const inner = radius - depth / 2,
      outer = radius + depth / 2;
    const profile = [
      [inner, 0],
      [outer, 0],
      [outer, height],
      [inner, height],
      [inner, 0],
    ];
    const geometry = new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      44,
      (-22 * tau) / 128,
      (44 * tau) / 128,
    );
    mesh(parent, geometry, material, 0, y - height / 2, 0);
  };
  arc(shutter, charcoal, 4.3, 0, 1.41, 0.08);
  for (const y of [-0.7, 0.7]) arc(fixed, silver, 4.48, y, 0.1, 0.21);
  for (let i = -20; i < 22; i += 4) {
    const angle = ((i + 0.5) * tau) / 128;
    const edge = group(fixed);
    edge.rotation.y = angle;
    for (const y of [-0.7, 0.7]) box(edge, iron, 0, y, 4.6, 0.05, 0.05, 0.04);
  }
  mesh(
    fixed,
    new T.CylinderGeometry(4.39, 4.43, 1.45, 84, 1, true, (-22 * tau) / 128, (-84 * tau) / 128),
    frame,
  );
  const clamps = [];
  for (const side of [-1, 1]) {
    tube(fixed, iron, 0, side * 0.77, 0, 4.4, 0.11, 4.4, 96);
    for (const x of [-2.7, -1.45, 0, 1.45, 2.7]) {
      const span = 2 * Math.sqrt(4.25 ** 2 - x * x);
      box(fixed, frame, x, side * 0.69, 0, 0.24, 0.07, span);
      box(fixed, steel, x, side * 0.64, 0, 0.11, 0.04, span - 0.06);
      for (let k = -3; k <= 3; k++) {
        box(fixed, ochre, x, side * 0.61, k * 0.89, 0.18, 0.024, 0.05);
        box(fixed, lamp, x + 0.17, side * 0.7, k * 0.89, 0.026, 0.05, 0.4);
      }
    }
    const x = side * 3.95;
    box(fixed, frame, x, 0, 0, 0.22, 1.4, 3.5);
    for (let i = -3; i <= 3; i++) {
      tube(fixed, silver, x - side * 0.1, 0, i * 0.46, 0.126, 1.12, 0.126, 16);
      for (const y of [-0.36, 0.36]) tube(fixed, iron, x - side * 0.1, y, i * 0.46, 0.14, 0.095, 0.14, 16);
    }
    const jaw = group(bay);
    clamps.push({ jaw, side });
    for (const x of [-1.45, 1.45]) {
      box(jaw, ochre, x, 0, -2.97, 0.49, 0.52, 0.28);
      box(jaw, frame, x, 0, -3.18, 0.32, 0.46, 0.19);
      tube(jaw, silver, x, 0, -3.31, 0.09, 0.5, 0.09, 12);
    }
    batch(jaw);
  }
  batch(fixed);
  batch(shutter);
  return (age) => {
    const open = T.MathUtils.smoothstep(age, -6, -4) * (1 - T.MathUtils.smoothstep(age, 2.5, 4.5));
    shutter.position.y = 1.53 * open;
    for (const { jaw, side } of clamps)
      jaw.position.y = side * (0.26 + 0.67 * T.MathUtils.smoothstep(age, -4, -3.25));
  };
}

// Build the tower, mount and tank farm from metre-scale assemblies.
// Weathered surfaces use a repeating, seeded grain in each part's UVs.
function paint(material, scale, contrast, pattern) {
  const data = new Uint8Array(256 * 256 * 4);
  let seed = 313;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const streak = Array.from({ length: 256 }, random);
  for (let i = 0; i < 256 * 256; i++) {
    const value =
      255 - contrast * (0.53 * random() + 0.25 * streak[i % 256] + 0.22 * Math.sin(i * 0.00038) ** 2);
    const tint = pattern?.(i % 256, i >> 8);
    data[i * 4] = value * (tint?.r ?? 1);
    data[i * 4 + 1] = value * (tint?.g ?? 1);
    data[i * 4 + 2] = value * (tint?.b ?? 1);
    data[i * 4 + 3] = 255;
  }
  const texture = new T.DataTexture(data, 256, 256);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.setScalar(scale);
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  material.map = texture;
  if (pattern) return;
  material.bumpMap = texture;
  material.bumpScale = 0.075;
}
const enamel = mat(0x495057, 0.37, 0.6);
const truss = mat(0x8c9398, 0.47, 0.5);
const cement = concrete;
const white = mat(0xe6e3d9, 0.13, 0.64);
const asphalt = mat(0x555559, 0.01, 0.93);
const apron = mat(0xffffff, 0.02, 0.91);
const road = mat(0xffffff, 0.01, 0.93);
const lamp = new T.MeshBasicMaterial({ color: 0xfff6d4 });

function rail(parent, x, y, z, length, angle = 0) {
  const r = group(parent, x, y, z);
  r.rotation.y = angle;
  for (const h of [0.5, 1.04]) box(r, steel, 0, h, 0, length, 0.065, 0.065);
  const n = Math.ceil(length / 2.6);
  for (let i = 0; i <= n; i++) box(r, steel, length * (i / n - 0.5), 0.53, 0, 0.064, 1.06, 0.064);
}

function tower(site) {
  const mast = group(site, -23, 0, 0);
  box(mast, cement, 0, 3.95, 0, 18, 8.1, 18);
  for (const x of [-6.4, 6.4])
    for (const z of [-6.4, 6.4]) {
      box(mast, enamel, x, 77, z, 1.95, 140, 1.95);
      box(mast, truss, x, 77, z * 1.154, 1.45, 139.8, 0.16);
      for (let i = 0; i < 9; i++) {
        const y = 8 + 15 * i;
        // Cross the two diagonals on different sides of each tower face.
        const dz = Math.sign(x) * 0.47,
          dx = Math.sign(z) * 0.47;
        beam(mast, enamel, [x, y, z + dz], [-x, y + 15, z + dz], 0.94);
        beam(mast, enamel, [x + dx, y, z], [x + dx, y + 15, -z], 0.94);
        box(mast, truss, x, y, z, 2.12, 1.02, 2.12);
        box(mast, iron, x, y + 0.52, z, 2.13, 0.14, 2.13);
      }
      tube(mast, light, x, 148.1, z, 0.2, 0.42);
      box(mast, lamp, x, 136, z * 1.16, 0.87, 0.43, 0.19);
    }
  // Lift core, segmented decks, exposed risers and cable trays.
  box(mast, enamel, -1, 77, -1, 5, 140, 6);
  for (let i = 0; i < 10; i++) {
    const y = 8 + i * 15;
    box(mast, iron, 0, y, 0, 13, 0.84, 13);
    box(mast, truss, 0, y + 0.38, 0, 14, 0.19, 14);
    box(mast, frame, -7.3, y + 0.41, 0, 2, 0.23, 11);
    rail(mast, -8.3, y + 0.52, 0, 11, Math.PI / 2);
    for (const sign of [-1, 1]) {
      box(mast, iron, 1, y + 1.6, 5 * sign, 6, 2.4, 1.2);
      for (let j = 0; j < 4; j++) box(mast, truss, j * 1.42 - 1.1, y + 1.6, 5.65 * sign, 1.25, 2.12, 0.09);
      if (i % 2) tube(mast, light, -7, y + 1.75, 7 * sign, 0.14, 0.32);
    }
  }
  for (let i = 0; i < 8; i++) {
    const x = -4.72 + 1.17 * i;
    const r = i % 3 === 0 ? 0.42 : 0.28;
    tube(mast, i % 3 === 0 ? white : steel, x, 75, 4.2, r, 134, r, 12);
    for (let j = 0; j < 13; j++) tube(mast, iron, x, 12 + 10 * j, 4.2, r + 0.062, 0.22, r + 0.062, 12);
  }
  for (const sign of [-1, 1]) {
    box(mast, steel, 7.55, 75, 6.4 * sign, 0.38, 137, 0.74);
    for (let j = 0; j < 4; j++) tube(mast, iron, 7.95 + j * 0.22, 74, 5.8 * sign, 0.086, 139, 0.086, 8);
    for (let i = 0; i < 4; i++) {
      const drum = tube(mast, enamel, 4.2 - i * 2.8, 145, sign * 6.7, 1.32, 1.2);
      drum.rotation.x = Math.PI / 2;
      tube(mast, steel, drum.position.x, 145, sign * 7.36, 0.55, 0.3).rotation.x = Math.PI / 2;
    }
  }
  box(mast, enamel, 0, 145, 0, 15, 3.5, 15);
  box(mast, iron, 0, 147, 0, 16, 0.4, 16);
  rail(mast, 0, 147.2, 7.9, 15.8);
  rail(mast, 0, 147.2, -7.9, 15.8);
  box(mast, truss, -3, 148.5, 0, 6, 2.6, 9);
  tube(mast, steel, -6, 153, 5, 0.19, 14, 0.065);
  tube(mast, light, -6, 160, 5, 0.16, 0.41);
}

function serviceArms(root) {
  const carriage = group(root, -15, 0, 0);
  box(carriage, iron, 0, -1, 0, 3.4, 12, 16.9);
  for (const side of [-1, 1]) {
    box(carriage, enamel, -5, -1, side * 8, 11, 11.9, 1.5);
    for (const y of [-6, 4]) {
      box(carriage, truss, -5, y, side * 8, 11.2, 0.45, 1.8);
      const z = side * (y < 0 ? 8.7 : 8.8);
      beam(carriage, truss, [-10, y, z], [0, -1, z], 0.55);
    }
    tube(carriage, steel, 1.9, -1, side * 6, 0.82, 13);
  }
  batch(carriage);
  const arms = [-1, 1].map((side) => {
    const arm = group(carriage, 1.5, 0, side * 5.42);
    for (const z of [-0.78, 0.78]) {
      for (const y of [-3.7, -0.7]) box(arm, enamel, 11, y, z, 24, 0.75, 0.58);
      for (let i = 0; i < 10; i++) {
        const x = i * 2.34;
        beam(arm, truss, [x + 0.18, i % 2 ? -3.47 : -0.93, z], [x + 2.16, i % 2 ? -0.93 : -3.47, z], 0.4);
      }
    }
    box(arm, iron, 11, -0.4, 0, 24.1, 0.34, 2.18);
    box(arm, ochre, 13.5, -0.1, -side * 0.4, 10, 0.27, 1.2);
    for (let i = 0; i < 14; i++) box(arm, frame, 8.8 + 0.72 * i, 0.08, -side * 0.39, 0.58, 0.13, 1.1);
    for (let i = 0; i < 3; i++) beam(arm, steel, [0, 4 - i * 0.8, 0], [12 - i * 2, -0.7, 0], 0.21);
    rail(arm, 4, -0.24, side * 0.91, 8);
    for (const x of [2, 7, 20, 22]) box(arm, lamp, x, -0.58, side * 1.05, 0.56, 0.18, 0.23);
    batch(arm);
    return { arm, side };
  });
  const quick = group(root, -16, 96, -5);
  box(quick, iron, 6, 0, 0, 13, 0.65, 3.5);
  for (const side of [-1, 1]) {
    tube(quick, white, 6, -1.05, side * 0.88, 0.38, 12).rotation.z = Math.PI / 2;
    rail(quick, 6, 0.3, side * 1.63, 12);
    for (let i = 0; i < 5; i++)
      beam(quick, truss, [i * 2.5, -1.55, side * 1.5], [i * 2.5 + 2.5, 0, side * 1.5], 0.18);
  }
  box(quick, truss, 12.3, 0, 1.5, 2.8, 3.8, 4.5);
  batch(quick);
  const smooth = T.MathUtils.smoothstep;
  return ({ booster, returning, t, e }) => {
    quick.rotation.y = -0.18 + 1.52 * smooth(t, -1.5, 3.5);
    const catching = booster || returning;
    const end = booster ? e.touch : e.shipCatch;
    // The rails settle directly below the pins on either side of each hull.
    carriage.position.y = booster ? 88.65 : returning ? 83.72 : 128;
    const close = catching ? smooth(t, end - 5, end - 0.65) : 0;
    for (const { arm, side } of arms) arm.rotation.y = -side * (0.74 - 0.77 * close);
  };
}

function mount(site) {
  // Raised parallel blast walls and the two sloping sides of the diverter.
  box(site, iron, 0, 0.22, 0, 18, 0.26, 84);
  for (const side of [-1, 1]) {
    const wall = group(site);
    wall.rotation.y = side === 1 ? 0 : Math.PI;
    box(wall, cement, 11, 7.9, 0, 7, 15.8, 31);
    box(wall, enamel, 7.27, 8.15, 0, 0.6, 16.1, 30.9);
    for (let i = -5; i <= 5; i++) {
      box(wall, frame, 6.94, 8, i * 2.8, 0.11, 15, 0.18);
      box(wall, truss, 14.54, 8, i * 2.8, 0.14, 15, 0.12);
    }
    for (const end of [-1, 1]) {
      // Buttressed, sloped flame trench exits.
      const slope = group(wall, 11, 0, end * 15.5);
      slope.rotation.y = end > 0 ? -Math.PI / 2 : Math.PI / 2;
      const shape = new T.Shape([new T.Vector2(0, 0), new T.Vector2(18, 0), new T.Vector2(0, 15.8)]);
      mesh(slope, new T.ExtrudeGeometry(shape, { depth: 7, bevelEnabled: false }), cement, 0, 0, -3.5);
      box(wall, truss, 11, 7.95, end * 24.5, 7.15, 0.25, 24).rotation.x = end * 0.72;
    }
    // Maintenance catwalks, pump connections and the outside stair.
    for (const y of [2.4, 8, 13.5]) {
      box(wall, truss, 15.32, y, 0, 1.44, 0.22, 27);
      rail(wall, 16.02, y + 0.1, 0, 27, Math.PI / 2);
      for (let j = -4; j <= 4; j++) beam(wall, frame, [14.56, y - 1.34, j * 3], [16, y, j * 3], 0.14);
    }
    for (let i = 0; i < 3; i++) {
      tube(wall, i ? white : steel, 14.95, 7.95, 8.1 + i * 0.84, 0.31, 15.9, 0.31, 12);
      for (const y of [5, 11, 15.7]) tube(wall, iron, 14.95, y, 8.1 + i * 0.84, 0.37, 0.16, 0.37, 12);
    }
    for (let j = 0; j < 2; j++) {
      const s = j ? 1 : -1;
      for (let i = 0; i < 23; i++)
        box(wall, frame, 16.58, 2.5 + j * 5.55 + i * 0.24, s * (i * 0.44 - 4.8), 1.22, 0.15, 0.48);
      const x = 17.2 + j * 0.08;
      beam(wall, ochre, [x, 3.5 + j * 5.55, -5 * s], [x, 9 + j * 5.55, 5 * s], 0.074);
      box(wall, frame, 15, 4.8 + j * 5.55, -9, 1.14, 3, 4);
      for (let i = 0; i < 12; i++) box(wall, steel, 15.6, 3.56 + j * 5.55 + i * 0.22, -9, 0.13, 0.12, 3.8);
    }
    box(wall, enamel, 10.8, 17, 0, 9.3, 2.55, 27);
    box(wall, iron, 10.8, 18.2, 0, 9.6, 0.51, 27.5);
    rail(wall, 15.4, 18.45, 0, 26, Math.PI / 2);
    for (let j = 0; j < 5; j++) {
      box(wall, truss, 8, 18.8, (j - 2) * 3, 5, 0.75, 2.5);
      box(wall, iron, 6, 19.6, (j - 2) * 3, 2.5, 1, 2);
      box(wall, ochre, 6, 20.1, (j - 2) * 3, 2.2, 0.14, 1.78);
    }
    box(wall, frame, 0, 3.95, 8, 14.3, 0.54, 17.2).rotation.x = 0.45;
    for (let j = 0; j < 5; j++) {
      tube(wall, j % 2 ? frame : steel, 0, 8 + j * 1.2, 12.6, 0.21, 14, 0.21, 12).rotation.z = Math.PI / 2;
      tube(wall, white, 12 + j * 0.69, 2, -43, 0.33, 39, 0.33, 12).rotation.x = Math.PI / 2;
    }
  }
  // The two mirrored diverters meet at a single row of caps.
  for (let j = 0; j < 17; j++) box(site, iron, (j - 8) * 0.8, 7.8, 0, 0.41, 0.27, 1.5);
}

function industrial(site) {
  // Abutting slabs and roads. Stop the cross streets at each intersection
  // so there is only one asphalt surface even in a long-lens shot.
  box(site, apron, -52, -0.54, -40, 246, 1, 198);
  box(site, cement, -244.75, -0.54, -82, 139.5, 1, 120);
  function lane(material, x0, x1, z0, z1) {
    box(site, material, (x0 + x1) / 2, 0.01, (z0 + z1) / 2, x1 - x0, 0.1, z1 - z0);
  }
  lane(road, -175, 71, -49.5, -38.5);
  lane(road, -175, 71, 37.5, 48.5);
  for (const x of [-159, -85, 55]) {
    lane(asphalt, x - 5.5, x + 5.5, x === -85 ? -100 : -112, -49.5);
    lane(asphalt, x - 5.5, x + 5.5, -38.5, 37.5);
  }
  for (let j = 0; j < 6; j++) {
    const x = -140 + 25 * j;
    tube(site, cement, x, 0.66, -111, 10.5, 1.4);
    tube(site, white, x, 11.7, -111, 9.5, 21);
    mesh(site, new T.SphereGeometry(9.47, 36, 12), white, x, 22.1, -111).scale.y = 0.26;
    for (let k = 0; k < 6; k++) tube(site, truss, x, 2.1 + k * 3.9, -111, 9.55, 0.12);
    tube(site, steel, x, 24.62, -111, 1.45, 0.34);
    for (const dx of [-0.46, 0.46]) tube(site, frame, x + dx, 12, -101.38, 0.07, 22, 0.07, 8);
    for (let k = 0; k < 29; k++) box(site, steel, x, 1 + k * 0.76, -101.28, 1, 0.085, 0.13);
    tube(site, white, x + 3, 3.5, -91, 0.54, 26, 0.54, 12).rotation.x = Math.PI / 2;
    box(site, frame, x, 1, -78, 2, 2, 12);
  }
  for (let i = 0; i < 8; i++) {
    tube(site, i % 3 ? steel : white, -72, 2.25, -82 + i * 1.1, 0.39, 168, 0.39, 12).rotation.z = Math.PI / 2;
    for (let j = 0; j < 11; j++)
      tube(site, frame, -150 + j * 15, 2.25, -82 + i * 1.1, 0.44, 0.18, 0.44, 10).rotation.z = Math.PI / 2;
  }
  for (let j = 0; j < 5; j++) {
    const x = -207 - j * 26;
    box(site, white, x, 4, -86, 24, 8, 65);
    box(site, steel, x, 8.19, -86, 24.55, 0.45, 65.5);
    for (let i = -3; i <= 3; i++) {
      box(site, truss, x + 3 * i, 8.6, -86, 0.15, 0.55, 65);
      box(site, enamel, x + 3 * i, 2.85, -53.4, 2.76, 5.66, 0.2);
    }
    box(site, truss, x, 9, -102, 7, 1.6, 9);
  }
  for (let j = 0; j < 18; j++) {
    const x = -140 + (j % 6) * 8,
      z = -16 + Math.floor(j / 6) * 12;
    box(site, cement, x, 0.6, z, 6, 1.2, 10);
    tube(site, white, x, 3.7, z, 2.55, 9.5, 2.55, 16).rotation.x = Math.PI / 2;
    for (const side of [-1, 1])
      tube(site, truss, x, 3.7, z + side * 3, 2.66, 0.28, 2.66, 16).rotation.x = Math.PI / 2;
  }
  for (const x of [-152, -65, 39])
    for (const z of [-58, 33]) {
      tube(site, frame, x, 9, z, 0.28, 18, 0.12, 12);
      box(site, truss, x, 18, z, 3.3, 1.1, 0.66);
      for (let i = -1; i <= 1; i++) box(site, lamp, x + i, 18, z + 0.35, 0.77, 0.69, 0.05);
      box(site, cement, x, 0.75, z, 2.2, 1.7, 2.2);
    }
  for (let i = 0; i < 24; i++) {
    const x = -133 + i * 5;
    box(site, i % 3 === 0 ? enamel : white, x, 1.39, -62, 3.7, 2.78, 7);
    box(site, frame, x, 1.4, -58.42, 3.36, 2.36, 0.08);
    box(site, truss, x, 2.87, -62, 4, 0.2, 7.1);
  }
  // Service yards and fenced perimeter. Keep the two trench exits clear.
  for (const [x, z, w] of [
    [-121, 56, 101],
    [34, 56, 66],
    [-49, -136, 232],
  ]) {
    for (const h of [0.25, 1.4, 2.1]) box(site, frame, x, h, z, w, 0.052, 0.052);
    for (let j = 0; j < w; j += 3.8) box(site, truss, x + j - w / 2, 1.07, z, 0.088, 2.14, 0.088);
  }
  for (let i = 0; i < 17; i++) {
    const unit = group(site, -141 + (i % 6) * 8, 0, 16 + Math.floor(i / 6) * 7);
    box(unit, i % 4 === 0 ? enamel : white, 0, 1.4, 0, 6.7, 2.8, 3.4);
    box(unit, frame, 0, 1.42, 1.71, 5.88, 2.35, 0.12);
    for (let j = -4; j <= 4; j++) box(unit, truss, j * 0.62, 1.44, 1.79, 0.12, 2.41, 0.16);
    box(unit, steel, 1, 3, 0, 2.7, 0.47, 2.8);
  }
  for (let j = 0; j < 9; j++) {
    const x = 25 + (j % 3) * 7,
      z = -25 + Math.floor(j / 3) * 8;
    box(site, enamel, x, 0.46, z, 5.6, 0.84, 7.26);
    for (let k = -1; k <= 1; k++) {
      tube(site, white, x + k * 1.61, 1.78, z, 0.76, 6.9, 0.76, 12).rotation.x = Math.PI / 2;
      for (const end of [-1, 1]) box(site, truss, x + k * 1.61, 1.62, z + 3.55 * end, 1.5, 1.85, 0.34);
    }
  }
  for (let j = 0; j < 18; j++) {
    const x = -145 + j * 11;
    box(site, cement, x, 0.42, -37, 6, 0.86, 0.64);
    for (let k = 0; k < 3; k++) box(site, ochre, x + (k - 1) * 1.84, 0.5, -36.65, 0.57, 0.74, 0.07);
  }
  // Curbed access lane and the connector into the tank farm.
  lane(asphalt, -220, 74, -135.25, -128.75);
  lane(asphalt, -190.5, -183.5, -128.75, -48);
  lane(asphalt, -190.5, -183.5, -40, -35);
  lane(road, -333, -175, -48, -40);
  // Second launch tower beyond the shared tank farm.
  const far = group(site, -349, 0, -65);
  tower(far);
  box(far, cement, -12, -0.54, 0, 93, 1, 103);
  box(far, enamel, -10, 117, 0, 17, 4, 16);
  for (const sign of [-1, 1]) box(far, frame, 2, 117, sign * 9, 25, 2.5, 2);
}

export function buildPad(root) {
  if (!enamel.map) {
    paint(enamel, 2, 120);
    paint(truss, 1, 100);
    paint(cement, 6, 105);
    paint(white, 2, 70);
    paint(asphalt, 7, 140);
    // Mipmap the expansion joints and lane paint with their substrate.
    paint(apron, 1, 105, (x, y) => (x === 0 || y === 0 ? truss : cement).color);
    apron.map.repeat.set(246 / 14, 198 / 11);
    apron.map.offset.x = -(apron.map.repeat.x % 1) / 2;
    paint(road, 1, 140, (x, y) => {
      if (Math.abs(Math.abs(y - 128) - 116) <= 1) return ochre.color;
      return (x < 100 && Math.abs(y - 128) <= 1 ? white : asphalt).color;
    });
    road.map.repeat.x = 32;
  }
  const site = group(root);
  tower(site);
  mount(site);
  industrial(site);
  batch(site);
  return serviceArms(root);
}
