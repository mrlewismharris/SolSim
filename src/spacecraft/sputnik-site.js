import * as T from "three";
import { bake, group, part, plate, rod, texture, v, wire } from "./griffin-hardware.js";
import { grade, trenchFloor } from "./sputnik-events.mjs";
import { steppe, steppeVisibility } from "./sputnik-ground.js";
import { sitePart, tableYaw, tulip } from "./sputnik-tulip.js";

const pi = Math.PI;
const sides = [-1, 1];

// The civil works use a 6 m deck datum. Translate the assembly together
// to hang the R-7 engine exits 6.3 m below the turntable.
// +X runs from the railway towards the open end of the flame duct, east.
const deckOffset = grade - 6;
const soil = 5.85;
const floor = trenchFloor - deckOffset;
const opening = [
  [-19, -19],
  [19, -19],
  [19, -73],
  [186, -19],
  [205, 0],
  [186, 19],
  [19, 73],
  [19, 19],
  [-19, 19],
];

function finishes() {
  const paint = (color, metalness = 0.26) =>
    new T.MeshStandardMaterial({
      color,
      metalness,
      roughness: 0.62,
    });
  // A continuous pour pattern, cast seams, grit and rust stains. The panel
  // UVs use metres, including the raked side walls and curved flame bucket.
  let seed = 19571004;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const map = texture(512, 512, (c) => {
    c.fillStyle = "#bfb9ac";
    c.fillRect(0, 0, 512, 512);
    for (const size of [40, 13, 3, 1]) {
      for (let i = 0; i < 16000 / size; i++) {
        c.fillStyle = random() < 0.5 ? "#30282015" : "#fffcdf22";
        c.fillRect(512 * random(), 512 * random(), size * random(), size * random());
      }
    }
    for (let i = 0; i < 512; i += 128) {
      c.fillStyle = "#413731a0";
      c.fillRect(0, i, 512, 1.6);
      c.fillRect(i, 0, 1.8, 512);
      c.fillStyle = "#ffedd690";
      c.fillRect(i + 2, 0, 1.1, 512);
      c.fillRect(0, i + 2, 512, 1.2);
      c.fillStyle = "#5329001a";
      for (let j = 0; j < 24; j++) c.fillRect(i + 4, 512 * random(), random() * 38, 1 + random() * 5);
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  const grit = texture(512, 512, (c) => {
    c.fillStyle = "#a19787";
    c.fillRect(0, 0, 512, 512);
    for (const size of [32, 8, 2]) {
      for (let i = 0; i < 64000 / size; i++) {
        c.fillStyle = random() < 0.5 ? "#170d0761" : "#fffce459";
        c.fillRect(512 * random(), 512 * random(), size * random() + 1, size * random() + 1);
      }
    }
  });
  grit.wrapS = grit.wrapT = T.RepeatWrapping;
  const slab = (color, finish = map) =>
    new T.MeshStandardMaterial({
      map: finish,
      color,
      side: T.DoubleSide,
      roughness: 0.91,
      bumpMap: finish,
      bumpScale: finish === map ? 0.035 : 0.068,
    });
  return {
    grit,
    paint: paint(0x608177),
    iron: paint(0x3d4748),
    steel: paint(0xb5bfc2, 0.46),
    ochre: paint(0xdd9735),
    rubber: paint(0x222429, 0),
    concrete: slab(0xc1bbb1),
    burnt: slab(0x68605b),
    liner: slab(0x92867b),
    road: slab(0x353536),
    shed: slab(0x494e4f),
    bank: slab(0x696869, grit),
    ballast: slab(0x484441, grit),
    black: paint(0x181b1c),
    zinc: paint(0x4e555b),
    lamp: new T.MeshBasicMaterial({ color: 0xffeed2 }),
    window: new T.MeshBasicMaterial({ color: 0xc58a4c }),
    red: new T.MeshBasicMaterial({ color: 0xff3120 }),
  };
}

// Flat shapes lie in the XZ plane. Retain the hole in each surface instead
// of masking it with a texture, so cameras can see out from below the pad.
function surface(parent, shape, cutout, y, finish) {
  if (cutout) shape.holes.push(cutout);
  const geo = new T.ShapeGeometry(shape, 48).rotateX(-pi / 2);
  const { uv } = geo.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 10, uv.getY(i) / 10);
  part(parent, geo, finish, 0, y, 0);
}

function rectangle(w) {
  return new T.Shape(
    [
      [-w, -w],
      [w, -w],
      [w, w],
      [-w, w],
    ].map(([x, z]) => new T.Vector2(x, z)),
  );
}
const circle = (r) => new T.Path().absarc(0, 0, r, 0, 2 * pi);
function handrail(node, a, b, m, first = 0) {
  const n = Math.ceil(a.distanceTo(b) / 2.2);
  for (let i = first; i <= n; i++) {
    const p = a.clone().lerp(b, i / n);
    rod(node, p, p.clone().add(v(0, 1.03, 0)), 0.038, m.iron, 0.038, 6);
  }
  for (const h of [0.52, 1.03]) {
    const step = v(0, h, 0);
    rod(node, a.clone().add(step), b.clone().add(step), 0.029, m.steel);
  }
}

// The bucket rolls from a vertical tangent behind the vehicle into the
// channel. Retain the apron outline at grade and make all three strips
// share an identical edge, from the shadow of the bridge to the exit.
function channel(pit, m) {
  // X, bed elevation, half-width. Sample along the bucket more densely
  // than the nearly straight run up to the eastern end of the dig.
  const profile = [
    [-10, -10, 10],
    [-9, -17, 10],
    [-7, -23, 10],
    [-4, -27, 10],
    [0, -30.5, 10],
    [5, -33, 10],
    [11, floor, 10],
    [19, floor, 10],
    [44, -32, 11],
    [88, -24, 12],
    [138, -10, 11],
    [186, 3, 8],
    [205, soil, 0],
  ];
  const sections = [];
  let distance = 0;
  for (let i = 1; i < profile.length; i++) {
    const [x, y, w] = profile[i - 1],
      [u, h, r] = profile[i];
    const span = Math.hypot(u - x, h - y);
    const count = Math.ceil(span / (x >= 19 ? 1.65 : 2.8));
    for (let k = 0; k < count; k++) {
      const t = k / count;
      sections.push([x + (u - x) * t, y + (h - y) * t, w + (r - w) * t, distance + t * span]);
    }
    distance += span;
  }
  sections.push([205, soil, 0, distance]);

  // Use the extra rows for a shallow toe, a steeper middle bank, and a
  // rounded shoulder. Fade the erosion to zero at the concrete joints.
  const smooth = T.MathUtils.smoothstep;
  function strip(s, outer, subdivisions) {
    const pos = [],
      uv = [],
      colors = [],
      triangles = [];
    for (const [x, y, w, length] of sections) {
      if (s && x < 19) continue;
      const rim = x < 186 ? 73 - ((x - 19) * 54) / 167 : 205 - x;
      const depth = soil - y;
      const width = rim - w;
      const base = pos.length / 3;
      const fade = smooth(x, 19, 42) * (1 - smooth(x, 138, 205));
      for (let k = 0; k <= subdivisions; k++) {
        const t = k / subdivisions;
        const u = outer ? 0.17 + 0.83 * t : 0.17 * t;
        const z = s ? s * (w + u * width) : (2 * t - 1) * w;
        let h = s ? y + u * depth : y;
        const edge = Math.abs(z) / Math.max(1, rim);
        let shade = (0.56 + 0.35 * smooth(x, 10, 140)) * (0.6 + 0.4 * edge);
        if (outer) {
          // Cut shallow benches along the excavation and run erosion
          // grooves down the face. Keep the toe and lip on the original
          // profile so both banks join the concrete without open seams.
          const rough = Math.sin(x * 0.82 + 2.1 * t + s) + 0.64 * Math.sin(x * 1.61 - 3.6 * t);
          const bench = pi * 8 * t + 0.31 * Math.sin(x * 0.13 + s);
          const erosion = Math.sin(x * 0.23 + 2.45 * t + s * 2) + 0.66 * rough;
          const relief = 0.032 * depth * Math.sin(bench) + 0.66 * erosion;
          h += fade * Math.sin(pi * t) * (relief - 0.026 * depth * Math.sin(2 * pi * t));
          shade = 0.28 + 0.45 * smooth(t, 0, 0.83) + 0.08 * rough;
          shade *= (1 - 0.45 * smooth(x, 40, 205)) * (1 + 0.36 * Math.cos(bench) + 0.14 * erosion);
        } else {
          // Soot collects along the narrow centre of the deflector.
          const wash = z + 0.8 * Math.sin(length * 0.15);
          shade *= 1 - 0.61 * Math.exp((-wash * wash) / 44) * (1 - smooth(x, 32, 170));
        }
        pos.push(x, h, z);
        uv.push(length / 10, (s ? u * Math.hypot(depth, width) : z) / 10);
        colors.push(shade, shade, shade);
        if (!base || !k) continue;
        const n = base + k,
          prev = n - subdivisions - 1;
        triangles.push(prev - 1, prev, n - 1);
        if (x < 205) triangles.push(n - 1, prev, n);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setIndex(triangles);
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    part(pit, geo, outer ? m.bank : m.liner);
  }
  m.liner.vertexColors = m.bank.vertexColors = true;
  strip(0, false, 10);
  for (const s of sides) {
    strip(s, false, 2);
    strip(s, true, 32);
    // Break up the long rim with posts on the level side of the cut.
    const lip = v(19, soil, 73.35 * s);
    const exit = v(186, soil, 19.35 * s);
    handrail(pit, lip, exit, m);
    for (let j = 1; j < 12; j++) {
      const post = lip.clone().lerp(exit, (j + .18) / 12);
      rod(pit, post, post.clone().add(v(0, 1.18, 0)), 0.066, m.iron, 0.066, 6);
      plate(pit, post.x, soil + 1.18, post.z, 0.29, 0.12, 0.17, m.lamp);
    }
    const toe = ([x, y, w]) => v(x, y + (soil - y) * 0.17, s * (w + (73 - ((x - 19) * 54) / 167 - w) * 0.17));
    for (let i = 8; i < profile.length - 1; i++) {
      rod(pit, toe(profile[i - 1]), toe(profile[i]), 0.23, m.zinc);
    }
  }
}

// The luminaire layout is fixed. Bake each row of lights onto the vertical
// concrete with a second UV set instead of adding dozens of point lights.
function retainingWall(pit, m, front) {
  const width = front ? 63 : 29;
  const top = front ? soil : 4.12;
  const height = top - floor;
  const lamps = [];
  if (front) {
    for (let z = 22; z < 63; z += 10) lamps.push([z - 10, 4.5]);
  } else {
    for (const y of [-2, -6, -10]) for (let x = -8; x <= 14; x += 5) lamps.push([x + 10, y - 0.3]);
  }
  const spill = texture(512, 512, (c) => {
    c.fillStyle = "#000";
    c.fillRect(0, 0, 512, 512);
    for (const [d, y] of lamps) {
      const x = (512 * d) / width,
        row = (512 * (top - y + (front ? 1 : 0.45))) / height;
      const light = c.createRadialGradient(x, row, 0, x, row, front ? 64 : 37);
      light.addColorStop(0, "#ba8647");
      light.addColorStop(0.26, "#7d5531");
      light.addColorStop(1, "#0000");
      c.fillStyle = light;
      c.fillRect(0, 0, 512, 512);
    }
  });
  spill.channel = 1;
  const mat = m.concrete.clone();
  mat.emissiveMap = spill;
  mat.emissive.set(0xfff6df);
  mat.color.set(front ? 0x918e88 : 0x75726d);
  for (const s of sides) {
    const points = front
      ? [
          [0, 0],
          [width, 0],
          [0, height],
        ]
      : [
          [0, 0],
          [width, 0],
          [width, height],
          [0, height],
        ];
    const wall = new T.BufferGeometry();
    const attr = (name, n, f) =>
      wall.setAttribute(
        name,
        new T.Float32BufferAttribute(
          points.flatMap(([u, d]) => f(u, d)),
          n,
        ),
      );
    attr("position", 3, (u, d) => (front ? [19, top - d, s * (10 + u)] : [u - 10, top - d, s * 10]));
    attr("uv", 2, (u, d) => [u / 10, -d / 10]);
    attr("uv1", 2, (u, d) => [u / width, 1 - d / height]);
    wall.setIndex(front ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]);
    wall.computeVertexNormals();
    part(pit, wall, mat);
    for (const [d, y] of lamps) {
      if (front) {
        plate(pit, 19.39, y + 0.2, (d + 10) * s, 0.86, 0.36, 1.65, m.iron);
        plate(pit, 19.52, y, (d + 10) * s, 0.62, 0.18, 1.41, m.lamp);
      } else {
        plate(pit, d - 10, y, 9.36 * s, 1.5, 0.18, 0.25, m.window);
      }
    }
  }
}

// Bridge trusses span the opening above the stowed service cabin. Keep
// the outer galleries on either side of the clear 20 m exhaust path.
function bridge(pit, m) {
  const beam = (x, bottom, top, a, b) => {
    const dz = b - a,
      dy = top - bottom;
    plate(pit, x, (top + bottom) / 2, (a + b) / 2, 0.19, 0.22, Math.hypot(dy, dz) - 0.28, m.paint).rotation.x = -Math.atan2(
      dy,
      dz,
    );
  };
  plate(pit, 19.46, 5.85, 0, 1.04, 0.29, 39.8, m.zinc);
  plate(pit, 19.4, 4.14, 0, 1.02, 0.25, 40, m.iron);
  // A cantilevered apron over the mouth of the channel, visible in
  // the 1957 installation and ignition photographs.
  plate(pit, 21.25, 5.88, 0, 2.5, 0.24, 40, m.zinc);
  plate(pit, 22.42, 5.69, 0, 0.19, 0.39, 39.94, m.iron);
  handrail(pit, v(22.39, 6, -20), v(22.39, 6, 20), m);
  for (const side of sides) handrail(pit, v(22.39, 6, 20 * side), v(18.85, 6, 20 * side), m, 1);
  for (let i = 0; i < 16; i++) {
    const z = i * 2.5 - 20;
    rod(pit, v(19.4, 4.18, z), v(22.4, 5.68, z), 0.118, m.iron, 0.118, 6);
    plate(pit, 21.17, 5.65, z, 2.64, 0.27, 0.17, m.paint);
    beam(19.63, 4.14, 5.85, z + (i % 2) * 2.5, z + (1 - (i % 2)) * 2.5);
    plate(pit, 19.69, 5, z, 0.32, 1.85, 0.22, m.zinc);
    plate(pit, 19.71, 4.16, z, 0.41, 0.37, 0.51, m.paint);
    plate(pit, 19.37, 4.78, z + 1.25, 0.27, 0.11, 2.43, m.steel);
  }
  for (const s of sides) {
    for (const y of [-8, -4, 0]) {
      plate(pit, 19.72, y, s * 15, 1.56, 0.3, 9.9, m.zinc);
      handrail(pit, v(20.43, y + 0.15, 10 * s), v(20.43, y + 0.15, 20 * s), m);
      for (let k = 0; k < 3; k++) {
        const a = (10 + (10 * k) / 3) * s,
          b = a + (10 / 3) * s;
        beam(20.06, y, y + 4, a, b);
        plate(pit, 19.94, y + 2, a, 0.37, 3.7, 0.24, m.paint);
        plate(pit, 19.16, y + 2, (a + b) / 2, 0.28, 2.4, 2.7, m.iron);
        for (let i = -2; i <= 2; i++) {
          plate(pit, 19.32, y + 2.18 + i * 0.21, (a + b) / 2, 0.18, 0.09, 2.39, m.zinc);
        }
        if (k === 1) {
          plate(pit, 19.49, y + 3.2, (a + b) / 2, 0.42, 0.31, 1.62, m.iron);
          plate(pit, 19.63, y + 3.05, (a + b) / 2, 0.25, 0.17, 1.37, m.window);
        }
      }
    }
    plate(pit, 19.94, -2, 19.84 * s, 0.37, 12, 0.26, m.paint);
    for (const z of [10.31, 14.94, 19.65]) plate(pit, 19.42, -9.03, s * z, 0.78, 2, 0.86, m.iron);
  }
}

function trench(parent, m) {
  const pit = sitePart(
    group(parent),
    "Flame trench",
    "Construction crews nicknamed the excavation the stadium. Under the hanging rocket a curved deflector directed the exhaust into an open channel about 200 metres long.",
  );
  channel(pit, m);
  bridge(pit, m);
  retainingWall(pit, m, true);
  retainingWall(pit, m, false);
  plate(pit, -14.5, -14, 0, 9, 39.8, 38, m.iron);
  // Recess for the mobile service cabin. Keep the space under the
  // engines open when the cabin is stowed for launch.
  for (const s of sides) {
    for (const y of [-10, -6, -2]) {
      plate(pit, 3.6, y, s * 9.55, 27, 0.38, 1.28, m.iron);
      handrail(pit, v(-9, y + 0.19, s * 9), v(15, y + 0.19, s * 9), m);
      for (let x = -9; x < 17; x += 2.5) {
        plate(pit, x, y - 0.66, s * 9.46, 0.12, 0.17, 1.37, m.paint).rotation.x = s * 0.73;
        plate(pit, x, y - 0.7, s * 9.96, 0.33, 1.43, 0.15, m.zinc);
      }
    }
    for (let z = 24.5; z < 66; z += 5) {
      const end = floor + ((soil - floor) * (z - 10)) / 63 + 0.33;
      rod(pit, v(19.22, soil, z * s), v(19.22, end, z * s), 0.22, m.zinc);
      for (let y = 3.4; y > end; y -= 3.25) plate(pit, 19.24, y, s * z, 0.58, 0.21, 0.67, m.iron);
      plate(pit, 19.14, (end + soil) / 2, (z - 0.65) * s, 0.43, soil - end, 0.56, m.iron);
    }
    for (const d of [0, 1, 2]) {
      wire(
        pit,
        [
          [-9, -11.5 - d, 9.3 * s],
          [13, -11.5 - d, 9.3 * s],
          [16, -11.5 - d, 9.3 * s],
          [17, -10.6 - d, 9.3 * s],
          [17, 4, 9.3 * s],
        ],
        0.22,
        m.steel,
      );
    }
    plate(pit, 18.87, soil, s * 46.5, 0.34, 0.26, 52.8, m.zinc);
    handrail(pit, v(18.85, 5.97, s * 20), v(18.85, 5.97, s * 73), m, 1);
    for (const z of [2.82, 8.45]) {
      plate(pit, -9.31, -3, s * z, 0.22, 14.22, 0.29, m.zinc);
      for (let y = -9.8; y < 4; y += 1.7) {
        plate(pit, -9.18, y, s * z, 0.1, 0.49, 0.51, m.paint);
      }
    }
  }
  for (const h of [-10.1, -8.4, -6.7, -5, -3.3]) {
    plate(pit, -9.65, h, 0, 0.7, 0.3, 18, m.zinc);
    for (let z = -8.5; z < 9; z += 1) {
      plate(pit, -9.6, h + 0.71, z, 0.38, 1.07, 0.95, m.iron);
    }
  }
  for (let y = -0.8; y < 3.8; y += 1.7) {
    rod(pit, v(-9.7, y, -9.96), v(-9.7, y, 9.96), 0.25, m.zinc);
    for (let z = -8; z < 9; z += 2) plate(pit, -9.51, y, z, 0.23, 0.57, 0.19, m.iron);
  }
  bake(pit);
  // The shadow frustum follows the rocket and would cut a moving dark
  // rectangle across the distant earthworks. The banks use baked shading.
  for (const mesh of pit.children) {
    if (mesh.material === m.bank || mesh.material === m.liner) mesh.castShadow = mesh.receiveShadow = false;
  }
}

function turntable(parent, m, yaw) {
  const pad = group(parent);
  surface(pad, rectangle(20), circle(10.9), 6, m.concrete);
  // Vertical flashing covers the step without capping the concrete.
  for (const s of sides)
    part(pad, new T.PlaneGeometry(40, 0.16), m.zinc, 0, 5.92, s * 20).rotation.y = s > 0 ? 0 : pi;
  part(pad, new T.PlaneGeometry(40, 0.16), m.zinc, -20, 5.92, 0).rotation.y = -pi / 2;
  const rim = (r, top, height, mat) => {
    part(pad, new T.CylinderGeometry(r, r, height, 96, 1, true), mat, 0, top - height / 2, 0);
  };
  const disc = (inner, outer, y, mat) => part(pad, new T.RingGeometry(inner, outer, 96).rotateX(-pi / 2), mat, 0, y, 0);
  // The rings replace the underlying surface along their whole width.
  disc(6.13, 6.35, 6.02, m.iron);
  disc(9.85, 10.46, 6.02, m.iron);
  disc(10.68, 10.9, 6.02, m.iron);
  disc(5.9, 6.13, 6.06, m.steel);
  disc(6.35, 9.85, 6.04, m.paint);
  disc(10.46, 10.68, 6.05, m.steel);
  rim(5.9, 6.06, 1.94, m.burnt);
  rim(6.13, 6.06, 0.04, m.steel);
  rim(6.35, 6.04, 0.02, m.paint);
  rim(9.85, 6.04, 0.02, m.paint);
  rim(10.46, 6.05, 0.03, m.steel);
  rim(10.68, 6.05, 0.03, m.steel);
  rim(10.9, 6.02, 0.02, m.iron);
  surface(pad, rectangle(19), circle(5.9), 4.12, m.burnt);
  // Keeper rings and utility ducts are visible from below through the pit.
  for (const r of [6.25, 6.61, 7.89]) {
    part(pad, new T.TorusGeometry(r, 0.123, 7, 72), r > 7 ? m.paint : m.zinc, 0, 3.96, 0).rotation.x = pi / 2;
  }
  for (let i = 0; i < 64; i++) {
    const sector = group(pad);
    sector.rotation.y = yaw + (i * pi) / 32;
    plate(sector, 8.1, 6.05, 0, 3.55, 0.02, 0.025, m.iron);
    plate(sector, 6.19, 6.08, 0, 0.14, 0.08, 0.115, m.steel);
    if (!(i % 4)) {
      plate(sector, 7.11, 3.8, 0, 2.12, 0.15, 0.21, m.iron);
      for (const r of [6.25, 7.89]) plate(sector, r, 3.948, 0, 0.33, 0.33, 0.14, m.steel);
    }
    if (i % 2) continue;
    plate(sector, 10.18, 6.08, 0, 0.56, 0.08, 1.1, m.iron);
    plate(sector, 10.18, 6.13, 0, 0.13, 0.03, 0.25, m.ochre);
    plate(sector, 6.1, 4.53, 0, 0.79, 0.74, 0.16, m.iron);
    rod(sector, v(5.73, 4.8, 0), v(5.52, 4.48, 0), 0.085, m.steel);
  }
  plate(pad, 18.9, 5.04, 0, 0.2, 1.84, 19.98, m.iron);
  for (const s of sides) {
    for (const z of [2.7, 3, 3.3, 3.6]) {
      wire(
        pad,
        [
          [15, 6.11, z * s],
          [13, 6.13, z * s],
          [11, 6.22, z * s],
          [9.5, 6.38, 5 * s],
          [8.34, 6.47, 6.87 * s],
        ],
        0.098,
        m.iron,
      );
    }
    plate(pad, 15.35, 6.85, 3.15 * s, 0.92, 1.7, 1.43, m.paint);
    plate(pad, 15.89, 6.85, 3.15 * s, 0.18, 1.48, 1.2, m.iron);
    for (let k = 0; k < 7; k++) {
      plate(pad, 16, 6.45 + 0.085 * k, 3.15 * s, 0.08, 0.04, 0.93, m.steel);
    }
    for (const x of [11.63, 14.2]) {
      const p = group(pad, x, 6, 7.12 * s);
      rod(p, v(-1.13, 0.76, 0), v(1.13, 0.76, 0), 0.38, m.steel, 0.38, 18);
      for (const d of sides) {
        plate(p, d * 0.76, 0.4, 0, 0.14, 0.8, 0.76, m.iron);
        rod(p, v(d * 0.7, 0.76, 0), v(d * 0.82, 0.76, 0), 0.417, m.paint);
      }
      rod(p, v(0, 1.1, 0), v(0, 1.4, 0), 0.083, m.iron);
      part(p, new T.TorusGeometry(0.19, 0.026, 6, 16), m.ochre, 0, 1.4, 0).rotation.x = pi / 2;
    }
  }
  for (let z = -17; z <= 17; z += 2) {
    plate(pad, 22.31, 6.52, z, 0.18, 0.18, 0.18, m.window);
  }
  for (const s of sides) {
    // Pipe runs descend into the galleries just short of the west edge.
    plate(pad, -17.8, 6.38, 13.1 * s, 0.92, 0.73, 2.12, m.paint);
    plate(pad, -17.8, 6.77, 13.1 * s, 1.04, 0.08, 2.21, m.iron);
    for (let i = 0; i < 5; i++) {
      plate(pad, -18.28, 6.37, (12.4 + 0.35 * i) * s, 0.08, 0.33, 0.19, m.steel);
    }
    for (const x of [-14.2, -11.6, 11.6, 14.2]) {
      plate(pad, x, 6.52, s * 9.7, 2.26, 1.05, 1.48, m.paint);
      plate(pad, x, 7.07, s * 9.7, 2.36, 0.08, 1.58, m.steel);
      for (let i = -3; i <= 3; i++) plate(pad, x, 6.63 + i * 0.071, s * 10.45, 1.52, 0.038, 0.038, m.iron);
      plate(pad, x, 6.52, s * 8.95, 2, 0.86, 0.07, m.iron);
      for (const d of sides) {
        plate(pad, x + d * 0.49, 6.52, s * 8.91, 0.95, 0.81, 0.052, m.paint);
        plate(pad, x + d * 0.09, 6.57, s * 8.86, 0.038, 0.21, 0.055, m.steel);
        plate(pad, x + d * 1.14, 6.68, s * 9.7, 0.09, 0.2, 0.48, m.ochre);
      }
    }
    for (let i = 0; i < 5; i++) {
      const z = (12.4 + i * 0.35) * s;
      wire(
        pad,
        [
          [-18, 6.26, z],
          [-9, 6.26, z],
          [-5, 6.26, z],
          [-3, 6.43, 11 * s],
          [-2, 6.77, 9.6 * s],
        ],
        0.136,
        i === 2 ? m.ochre : m.steel,
      );
    }
    // Single central transporter track between the propellant sidings.
    const gauge = 0.762;
    plate(pad, -65, 6.052, gauge * s, 108, 0.1, 0.13, m.zinc);
    plate(pad, -65, 6.024, gauge * s, 107.95, 0.06, 0.25, m.black);
    for (let i = 0; i < 38; i++) {
      plate(pad, -11 - i * 0.85, 6.045, (gauge - 0.14) * s, 0.16, 0.075, 0.088, m.iron);
    }
    for (let x = -13; x > -80; x -= 4.5) {
      const y = x < -20 ? 5.949 : 6;
      plate(pad, x, y + 0.008, s * 3.73, 2.48, 0.016, 0.103, m.ochre);
      plate(pad, x, y + 0.15, s * 3.91, 0.235, 0.3, 0.22, m.iron);
      plate(pad, x, y + 0.34, s * 3.91, 0.18, 0.08, 0.17, m.window);
    }
    for (const z of [6.8, 16.3]) {
      // Countersunk service hatches and their recessed lifting bars.
      for (const x of [-16.1, 16.1]) {
        plate(pad, x, 6.023, s * z, 1.76, 0.046, 1.43, m.iron);
        for (let i = -5; i <= 5; i++) plate(pad, x, 6.052, s * z + 0.12 * i, 1.64, 0.021, 0.061, m.zinc);
      }
    }
    plate(pad, 0, 6.012, 18.72 * s, 37.2, 0.024, 0.087, m.ochre);
    for (const x of [-18.63, 18.63]) {
      plate(pad, x, 6.012, 11.5 * s, 0.087, 0.024, 14.35, m.ochre);
    }
  }
  for (let x = -11; x >= -119; x -= 0.85) plate(pad, x, 5.985, 0, 0.19, 0.094, 2.68, m.black);
  bake(pad);
}

// A cluster of reflector lamps on the lightning masts. The optical
// halo remains depth-tested, including when the vehicle eclipses a bank.
function lights(parent, m, daylight) {
  const glow = texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#fffdec");
    g.addColorStop(0.08, "#fff5cf75");
    g.addColorStop(0.3, "#fff0bf24");
    g.addColorStop(1, "#fff0bf00");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  // Poroshkov's 1957 photographs show narrow lattice towers with a
  // lightning rod, a fenced upper platform and a second light station.
  const towers = sitePart(
    group(parent),
    "Lighting and lightning protection",
    "Projectors lit the R-7 for night work. Lightning rods rose above the open platforms.",
  );
  const height = 38;
  for (const [x, z, tint] of [
    [-13, 39, 0xffe9c8],
    [12, -39, 0xddeeff],
  ]) {
    for (const y of [height, 20]) {
      const upper = y === height;
      const at = v(x, y, z);
      const aim = v(0, upper ? 22 : 11, 0);
      // Three real spotlights cover the four banks of reflectors.
      if (!daylight && (upper || z > 0)) {
        const spot = new T.SpotLight(tint, upper ? 4360 : 3160, 92, 0.59, 0.72);
        spot.position.copy(at);
        spot.target.position.copy(aim);
        parent.add(spot, spot.target);
      }
      const landing = group(towers, x, y, z);
      landing.rotation.y = Math.atan2(-x, -z);
      plate(landing, 0, -0.92, 0, 4.18, 0.15, 2.89, m.paint);
      handrail(landing, v(-2, -0.85, -1.36), v(2, -0.85, -1.36), m);
      for (const s of sides) handrail(landing, v(s * 2, -0.85, -1.36), v(s * 2, -0.85, 1.37), m, 1);
      plate(landing, 0, -0.49, 0.96, 3.98, 0.085, 0.15, m.iron);
      const bank = group(towers, x, y, z);
      bank.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(aim, at, v(0, 1, 0)));
      for (const dx of [-1.41, -0.47, 0.47, 1.41]) {
        plate(landing, dx, -0.46, 0.96, 0.088, 0.87, 0.122, m.zinc);
        rod(bank, v(dx, 0, 0.75), v(dx, 0, 1.14), 0.21, m.iron, 0.349, 16);
        rod(bank, v(dx, 0, 1.14), v(dx, 0, 1.17), 0.313, m.lamp, 0.313, 16);
      }
      if (daylight) continue;
      const halo = new T.Sprite(
        new T.SpriteMaterial({
          map: glow,
          blending: T.AdditiveBlending,
          depthWrite: false,
          color: tint,
        }),
      );
      halo.renderOrder = -3;
      halo.raycast = () => {};
      halo.position.set(0, 0, 1.3).applyQuaternion(bank.quaternion).add(at);
      halo.scale.set(10, 8, 1);
      parent.add(halo);
    }
    rod(towers, v(x, height - 1, z), v(x, height + 0.96, z), 0.25, m.iron, 0.14);
    rod(towers, v(x, height + 0.96, z), v(x, height + 7.7, z), 0.091, m.steel, 0.035);
    plate(towers, x, height + 1.19, z, 0.19, 0.23, 0.19, m.red);
    plate(towers, x, soil + 0.17, z, 2.82, 0.38, 2.82, m.shed);
    for (const d of sides) {
      plate(towers, x + d * 0.31, (height + soil) / 2, z - 0.22, 0.064, height - soil, 0.085, m.zinc);
    }
    for (let y = soil + 0.44; y < height - 1; y += 0.37) plate(towers, x, y, z - 0.22, 0.66, 0.052, 0.07, m.zinc);
    for (let y = soil + 1.1; y < height - 1; y += 3.9)
      plate(towers, x, y, z, 2.08 - (y - soil) / (height - soil), 0.13, 1.5, m.iron);
    for (const s of sides)
      for (const d of sides) {
        const foot = v(x + 1.04 * s, soil, z + 1.04 * d),
          top = v(x + 0.44 * s, height - 1, z + 0.44 * d);
        rod(towers, foot, top, 0.107, m.iron, 0.066);
        for (let i = 0; i < 17; i++) {
          const a = foot.clone().lerp(top, i / 17),
            b = foot.clone().lerp(top, (i + 1) / 17);
          if (s === d) b.x = 2 * x - b.x;
          else b.z = 2 * z - b.z;
          rod(towers, a, b, 0.042, m.steel, 0.042, 6);
        }
      }
  }
  bake(towers);
}

function range(parent, m, yaw, daylight, tankWagons) {
  const yard = group(parent);
  const cradles = group(yard);
  cradles.rotation.y = yaw;
  const lights = group(parent);
  lights.visible = !daylight;
  const pool = new T.MeshBasicMaterial({
    map: texture(128, 128, (c) => {
      const gradient = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      gradient.addColorStop(0, "#bf813d45");
      gradient.addColorStop(0.37, "#bb874434");
      gradient.addColorStop(1, "#57301200");
      c.fillStyle = gradient;
      c.fillRect(0, 0, 128, 128);
    }),
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const spill = (x, z, w, d) => part(lights, new T.PlaneGeometry(w, d).rotateX(-pi / 2), pool, x, 6.13, z);
  const post = (x, z, s) => {
    rod(yard, v(x, soil, z), v(x, 12, z), 0.15, m.zinc, 0.075);
    plate(yard, x, 6.11, z, 0.52, 0.54, 0.52, m.iron);
    rod(yard, v(x, 11.3, z), v(x, 12.18, z + s * 1.2), 0.031, m.zinc, 0.031, 6);
    rod(yard, v(x, 11.85, z), v(x, 12.25, z + s * 1.35), 0.054, m.zinc);
    plate(yard, x, 12.2, z + s * 1.35, 0.45, 0.24, 0.76, m.black);
    plate(yard, x, 12.029, z + s * 1.35, 0.39, 0.15, 0.6, m.lamp);
    for (const d of sides) plate(yard, x, 12, z + s * 1.35 + 0.14 * d, 0.41, 0.11, 0.026, m.zinc);
    spill(x, z + s * 3, 13, 15);
  };
  // Run each slab to the edge of its crossing so intersections have one road surface.
  const slab = (x, z, w, d, mat = m.road) => {
    const block = plate(yard, x, 5.899, z, w, 0.1, d, mat);
    const { position, uv } = block.geometry.attributes;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (position.getX(i) + x) / 8, (position.getZ(i) + z) / 8);
    }
  };
  slab(-69.5, 0, 99, 11);
  slab(-184.5, 0, 131, 4.65, m.ballast);

  slab(-40, 66, 80, 6.5);
  slab(-99, 66, 38, 6.5);
  slab(-51, 50.875, 6, 23.75);
  slab(-39.5, -61, 86, 6.5);
  slab(-62, -146, 5.75, 163);
  slab(-115, 78.125, 5.75, 17.75);
  for (const z of [-86, -155, -192]) post(-65.5, z, -1);
  for (const x of [-72, -96]) post(x, 70, 1);
  for (const s of sides) {
    slab(-.05, 29.5 * s, 37.9, 19);
    slab(-51, 23.25 * s, 64, 6.5);
    slab(-76, s > 0 ? 42.25 : -42.125, 6, s > 0 ? 31.5 : 31.25);
    slab(0, s > 0 ? 50.875 : -48.375, 7, s > 0 ? 23.75 : 18.75);
    slab(-51, 12.75 * s, 62, 14.5, m.ballast);
    for (const x of [-75, -53, -31]) {
      plate(yard, x, 6.02, s * 5.42, 20.9, 0.14, 0.21, m.zinc);
    }
    // Drain grates along the two landing areas for the lowered towers.
    for (const d of sides) {
      plate(yard, 8.3 * d, 5.974, s * 29.5, 0.59, 0.05, 18.9, m.black);
      for (let z = 20.3; z < 39; z += 0.42) plate(yard, 8.3 * d, 6.008, s * z, 0.55, 0.025, 0.062, m.zinc);
    }
    for (const x of [-111, -89, -66, -45, -32]) post(x, s * 6.14, -s);
    post(-16.2, s * 32, -s);
    post(12.7, s * 32, -s);
    // The folded service towers come to rest on cradles.
    for (const z of [16.5, 26.9]) {
      const y = z === 16.5 ? 7.49 : 8.72;
      for (const d of sides) {
        plate(cradles, d * 1.21, (y + 5.92) / 2, z * s, 0.37, y - 5.92, 1.09, m.zinc);
        rod(cradles, v(d * 1.21, y, z * s), v(-d * 1.21, 6.02, z * s), 0.072, m.iron);
      }
      plate(cradles, 0, y, z * s, 3, 0.22, 0.87, m.paint);
    }
    plate(yard, -184, 5.99, s * 0.762, 130, 0.08, 0.15, m.zinc);
    slab(-165, s * 9, 166, 3.48, m.ballast);
    for (const hand of sides) {
      plate(yard, -137, 5.99, s * 9 + hand * 0.762, 222, 0.08, 0.12, m.zinc);
      rod(yard, v(-26, 6.03, s * 9 + hand * 0.762), v(-25, 6.93, s * 9 + hand * 0.762), 0.08, m.iron);
    }
    plate(yard, -25, 6.94, s * 9, 0.22, 0.29, 2.48, m.iron);
    // White concrete bollards along the rail embankment in the 1957 photos.
    for (let x = -25; x > -135; x -= 3.4) plate(yard, x, 6.27, s * 18.2, 0.29, 0.82, 0.31, m.concrete);
    for (let x = -26; x > -248; x -= 1.1) {
      plate(yard, x, 5.964, s * 9, 0.21, 0.064, 2.43, m.iron);
      if (s < 0 && x < -119) plate(yard, x, 5.964, 0, 0.21, 0.064, 2.43, m.iron);
    }
  }
  // Low workshop sheds on the north side. Recess loading bays and
  // place work lights over the apron, with piping along the service road.
  for (const [x, z, w, d] of [
    [-82, -102, 14, 23],
    [-37, -97, 12, 14],
    [-37, -72, 11, 12],
    [-35, -210, 14, 51],
    [-82, -221, 17, 37],
    [-129, 94, 34, 10],
  ]) {
    // Trim the apron where its edge meets a service road.
    const trim = z === -221 ? .875 : 0;
    slab(x + 3 - trim / 2, z, w + 13 - trim, d + (z === -72 ? 3.5 : 4));
    plate(yard, x, 8.2, z, w, 4.8, d, m.shed);
    plate(yard, x, 10.67, z, w + 0.6, 0.29, d + 0.75, m.black);
    for (let dx = -w / 2; dx < w / 2; dx += 2.2) plate(yard, x + dx, 10.84, z, 0.12, 0.12, d, m.iron);
    for (const s of sides) {
      rod(yard, v(x + s * w * 0.27, 10.7, z), v(x + s * w * 0.27, 11.82, z), 0.46, m.iron);
      plate(yard, x + s * w * 0.27, 11.84, z, 1.11, 0.14, 1.11, m.zinc);
      const bz = z + (s * d) / 2;
      plate(yard, x, 7.91, bz, 4.64, 3.95, 0.32, m.black);
      for (const dx of [-1.07, 1.07]) plate(yard, x + dx, 7.91, bz + 0.17 * s, 2.09, 3.68, 0.22, m.iron);
      for (const dx of [-3.6, 3.6]) plate(yard, x + dx, 9.1, bz, 1.22, 0.21, 0.56, m.lamp);
      spill(x, bz + 1.54 * s, 18, 11);
    }
    for (const s of sides)
      for (let i = 1; i < d / 2; i++) {
        const x1 = x + (s * w) / 2,
          z1 = z - d / 2 + i * 2;
        plate(yard, x1, 8.52, z1, 0.24, 1.63, 1.77, m.black);
        if ((i + s) % 3)
          for (const a of sides) plate(yard, x1 + 0.13 * s, 8.53, z1 + a * 0.35, 0.1, 1.24, 0.63, m.window);
      }
    post(x + w / 2 + 5, z, 1);
  }
  for (let i = 0; i < 5; i++) {
    const z = -15.6 + i * 0.41;
    rod(yard, v(-95, 6.56, z), v(-19, 6.56, z), 0.147, i === 0 ? m.zinc : m.iron);
  }
  for (let x = -21; x > -95; x -= 3) plate(yard, x, 6.14, -14.8, 0.32, 0.63, 2.59, m.black);
  // Period photographs show tank wagons on both sides of the transporter.
  if (tankWagons) for (const track of sides)
    for (let i = 0; i < 4; i++) {
      const x = -55 - i * 12,
        z = 9 * track;
      plate(yard, x, 7.2, z, 11.65, 0.64, 2.8, m.black);
      rod(yard, v(x - 4.82, 8.82, z), v(x + 4.82, 8.82, z), 1.34, m.zinc, 1.34, 20);
      rod(yard, v(x, 10, z), v(x, 10.35, z), 0.49, m.iron);
      for (const s of sides) {
        part(yard, new T.SphereGeometry(1.34, 12, 7), m.zinc, x + 4.82 * s, 8.82, z).scale.x = 0.44;
        rod(yard, v(x + s * 3.54, 8.82, z), v(x + s * 3.77, 8.82, z), 1.38, m.black, 1.38, 18);
        for (const wheel of [2.7, 3.9]) {
          rod(yard, v(x + s * wheel, 6.52, z - 1.1), v(x + s * wheel, 6.52, z + 1.1), 0.49, m.rubber);
        }
      }
    }
  bake(yard);
  bake(lights);
  for (const obj of lights.children) obj.renderOrder = -3;
  for (const obj of yard.children) obj.castShadow = false;
}

// The turntable, supports and landing cradles turn as one unit. The
// flame channel and the railway remain fixed in geographic coordinates.
export function createTyuratamSite(parent, { yaw = tableYaw, daylight = false, install, tankWagons = true } = {}) {
  const site = sitePart(
    group(parent, 0, deckOffset, 0),
    "Tyuratam · Site 1/5",
    "Sputnik 1 and Yuri Gagarin both left Earth from this pad. The R-7 arrived by rail from the assembly building to the west.",
  );
  const apron = rectangle(250);
  apron.holes.push(new T.Path(opening.map(([x, z]) => new T.Vector2(x, -z))));
  const m = finishes();
  const { land, yard, infill } = steppe(site, apron, soil, m.grit, daylight);
  const hardware = group(site);
  range(hardware, m, yaw, daylight, tankWagons);
  trench(hardware, m);
  turntable(hardware, m, yaw);
  lights(hardware, m, daylight);
  const move = install ? install(hardware, m, yaw) : tulip(hardware, m);
  return {
    update(t, altitude) {
      land.material.opacity = steppeVisibility(altitude);
      site.visible = land.material.opacity > 0;
      const photo = T.MathUtils.smoothstep(altitude, 1500, 2300);
      hardware.visible = yard.visible = photo < 1;
      infill.visible = photo > 0;
      infill.material.opacity = photo * land.material.opacity;
      if (hardware.visible) move(t);
    },
  };
}

export function createSputnikSite(parent) {
  return createTyuratamSite(parent);
}
