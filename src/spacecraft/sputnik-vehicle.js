import * as T from "three";
import {
  bake,
  group,
  part,
  plate,
  rod,
  ring,
  v,
  wire,
  texture,
  reflectionProbe,
} from "./griffin-hardware.js";
import { launchNoise } from "./launch-clouds.js";
import { hardwareDetail } from "./hardware-detail.js";
import { events as e } from "./sputnik-events.mjs";
import { coreDrift } from "./sputnik-power.mjs";
import { createPayload, inspect } from "./sputnik-payload.js";
import { createEngines, ventAge } from "./sputnik-engines.js";

const pi = Math.PI;
const { smoothstep, lerp } = T.MathUtils;
const pin = v(0, 19.516, 1.585);
const designation = "8К71ПС  N М1-ПС";
const boosterCentre = v(0, 10, 2.34);
const skirtRadius = 0.535;
const slot = 0.068;

// 8K71PS outline reconstructed from 1957 vehicle elevations. Sections give
// height from the thrust plane, radius and radial offset in metres. Each
// strap-on is an oblique cone with a nearly cylindrical engine skirt.
const blockA = [
  [0.5, 1.145, 0],
  [2.97, 1.12, 0],
  [7.52, 1.06, 0],
  [15.62, 1.03, 0],
  [19.6, 1.475, 0],
  [20.14, 1.475, 0],
  [25.93, 1.29, 0],
  [26.02, 1.29, 0],
];
const sideBlock = [
  [0.5, 1.3, 2.8],
  [2.97, 1.34, 2.78],
  [7.52, 1.14, 2.51],
  [15.62, 0.645, 1.97],
  [17.95, 0.314, 1.755],
  [19.42, 0.079, 1.59],
  [19.47, 0.047, pin.z],
];

function section(table, y) {
  const i = Math.max(
    1,
    table.findIndex((row) => row[0] >= y),
  );
  const [bottom, r, z] = table[i - 1];
  const [top, R, Z] = table[i];
  const u = (y - bottom) / (top - bottom);
  return [lerp(r, R, u), lerp(z, Z, u)];
}

// One continuous mipmapped wrap per tank, including welds, rivets, service
// markings and a rough rime boundary at the base of the oxygen tank.
function tankFinish(table, serial) {
  const height = table.at(-1)[0];
  const width = 1024,
    rows = Math.ceil(116 * height);
  const row = (y) => Math.round(rows * (1 - y / height));
  const map = texture(width, rows, (ctx) => {
    const fill = (color, ...args) => {
      ctx.fillStyle = color;
      ctx.fillRect(...args);
    };
    const frost = row(7.52);
    fill("#828b8c", 0, 0, width, rows);
    fill("#e7edef", 0, 0, width, frost);
    let seed = 71;
    const random = () => (seed = (48271 * seed) % 2147483647) / 2147483647;
    for (let x = 0; x < width; x++) {
      const length = 2 + 6 * random() + 3 * Math.sin(x * 0.3) + 3 * Math.sin(x * 0.088);
      fill("#e1e8eab0", x, frost, 1, length);
      fill("#dce5e831", x, frost, 1, 9 + random() ** 5 * 45);
    }
    for (let x = 0; x < width; x += 64) {
      fill(x % 128 ? "#0f20300a" : "#ffffff09", x, 0, 64, rows);
      fill("#11242a40", x, 0, 1, rows);
      fill("#fbfbf756", x + 1, 0, 1, rows);
      for (let y = frost + 8; y < rows; y += 14) fill("#24303988", x + 4, y, 2, 2);
      for (let y = 0; y < frost; y += 5)
        fill("#49646d09", x + random() * 54, y, 1 + random() * 8, random() * 64);
    }
    for (const level of [
      0.68, 1.36, 2.37, 2.96, 3.14, 4.44, 5.87, 6.49, 6.69, 7.32, 7.48, 8.9, 10.38, 11.86, 13.34, 14.82,
      15.62, 16.45, 17.25, 18.13, 19.49, 20.14, 21.62, 23.1, 24.58, 25.75,
    ]) {
      const y = row(level);
      const frosted = level > 7.5;
      fill(frosted ? "#8b9da471" : "#202b31b8", 0, y, width, 2);
      fill(frosted ? "#fafaf9cd" : "#e1e6e7a1", 0, y + 2, width, 2);
      if (!frosted) for (let i = 0; i < width; i += 8) fill("#263338be", i, y + 4, 2, 2);
    }
    for (let i = 0; i < 4; i++) {
      const x = 128 + 256 * i;
      for (const h of [1.76, 6.4]) {
        const y = row(h);
        fill("#344247", x - 22, y - 26, 44, 52);
        fill("#909999", x - 20, y - 24, 40, 48);
        for (let j = 0; j < 6; j++) {
          fill("#435054", x - 13, y - 15 + j * 6, 26, 3);
          fill("#bbc3c4", x - 13, y - 15 + j * 6, 26, 1);
        }
      }
      if (table === blockA && i % 2 === 0) {
        ctx.textAlign = "center";
        ctx.fillStyle = "#152328";
        ctx.font = "bold 15px sans-serif";
        ctx.fillText(serial + " А", x, row(5.27));
      }
      for (const sign of [-1, 1]) fill("#17242b", x + 86 * sign, row(4.3), 4, 42);
    }
  });
  map.wrapS = T.RepeatWrapping;
  return new T.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.58,
    metalness: 0.11,
    map,
    bumpMap: map,
    bumpScale: 0.0028,
  });
}

// A shared stencil atlas keeps the block names and plane numerals distinct
// while all four tank shells can still share a mesh and full-size wrap.
function markings(serial) {
  const map = texture(512, 1024, (ctx) => {
    ctx.textAlign = "center";
    ctx.fillStyle = "#152328";
    for (const [i, label] of [..."БВГД"].entries()) {
      ctx.font = "bold 34px sans-serif";
      ctx.fillText(serial + " " + label, 256, 256 * i + 64);
      ctx.font = "bold 75px sans-serif";
      ctx.fillText(i + 1, 256, 256 * i + 206);
    }
  });
  const stencil = new T.MeshStandardMaterial({
    map,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetUnits: -1,
  });
  return (parent, index) => {
    // Project both strips onto the same inclined sections as the skin.
    for (const [j, h] of [5.27, 3.84].entries()) {
      const [r, z] = section(sideBlock, h - 0.19);
      const [R, Z] = section(sideBlock, h + 0.19);
      const g = new T.CylinderGeometry(R + 0.003, r + 0.003, 0.38, 18, 1, true, -0.53, 1.06);
      const { position, uv } = g.attributes;
      for (let k = 0; k < position.count; k++) {
        const t = uv.getY(k);
        position.setZ(k, position.getZ(k) + lerp(z, Z, t));
        uv.setY(k, 1 - (2 * index + j + 1 - t) / 8);
      }
      part(parent, g, stencil, 0, h);
    }
  };
}

function finishes() {
  const probe = reflectionProbe();
  const metal = (color, metalness, roughness) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, envMap: probe, envMapIntensity: 0.52 });
  const steel = metal(0xd3dadc, 0.82, 0.26);
  const graphite = metal(0x30383d, 0.34, 0.56);
  const alloy = metal(0x929ca0, 0.64, 0.39);
  const ivory = metal(0xf3f1e8, 0.1, 0.53);
  const copper = metal(0xb76a44, 0.62, 0.45);
  const frost = metal(0xd5dfe2, 0.09, 0.74);
  const enamel = metal(0x788586, 0.29, 0.5);
  return { steel, graphite, alloy, ivory, copper, frost, enamel };
}

function shell(parent, table, serial) {
  const finish = tankFinish(table, serial);
  for (let i = 1; i < table.length; i++) {
    const [a, r, offset] = table[i - 1],
      [b, R, top] = table[i];
    const g = new T.CylinderGeometry(R, r, b - a, 64, 1, true, -pi);
    const { position, uv } = g.attributes;
    for (let j = 0; j < position.count; j++) {
      const u = uv.getY(j);
      position.setZ(j, position.getZ(j) + lerp(offset, top, u));
      uv.setY(j, lerp(a, b, u) / table.at(-1)[0]);
    }
    g.computeVertexNormals();
    const normals = g.attributes.normal;
    // Weld the two coincident rim normals without joining their UVs.
    for (const j of [0, 65]) {
      const n = v()
        .fromBufferAttribute(normals, j)
        .add(v().fromBufferAttribute(normals, j + 64))
        .normalize();
      normals.setXYZ(j, n.x, n.y, n.z);
      normals.setXYZ(j + 64, n.x, n.y, n.z);
    }
    part(parent, g, finish, 0, (a + b) / 2);
  }
}

function skin(parent, table, m, serial) {
  shell(parent, table, serial);
  const side = table !== blockA;
  for (const h of [
    0.58,
    0.78,
    2.89,
    2.98,
    3.13,
    4.42,
    6.56,
    6.71,
    7.42,
    7.54,
    15.63,
    ...(side ? [17.89] : [19.54, 20.14, 25.79, 25.96]),
  ]) {
    const [r, z] = section(table, h);
    ring(parent, 0, h, z, r, 0.018, h > 7.5 ? m.frost : m.steel).rotation.x = pi / 2;
  }
  const radius = table[0][1],
    centre = table[0][2];
  rod(parent, v(0, 0.518, centre), v(0, 0.722, centre), radius + 0.005, m.steel, radius + 0.012, 64);
  const [r, z] = section(table, 2.83);
  for (let i = 0; i < 12; i++) {
    const post = group(parent, 0, 0, z);
    post.rotation.y = (i * pi) / 6;
    plate(post, 0, 2.83, r + 0.018, 0.128, 0.36, 0.052, m.alloy, 0.012);
    plate(post, 0, 2.84, r + 0.05, 0.076, 0.14, 0.023, m.graphite);
    for (const y of [2.71, 2.96]) rod(post, v(0, y, r + 0.042), v(0, y, r + 0.071), 0.027, m.steel, 0.027, 6);
    if (i % 3 === 0) continue;
    const foot = group(parent, 0, 0, centre);
    foot.rotation.y = post.rotation.y;
    plate(foot, 0, 0.81, radius + 0.013, 0.047, 0.39, 0.04, m.alloy);
  }
  // Conduits follow the oblique sections rather than running through the skin.
  const rail = (h, angle, inset) => {
    const [r, z] = section(table, h);
    return v(Math.sin(angle) * (r + inset), h, z + Math.cos(angle) * (r + inset));
  };
  for (const angle of side ? [-1.37, 1.37] : [-0.78, 0.78, 2.36, -2.36]) {
    const levels = [1.53, 2.97, 7.52, 15.62, ...(side ? [17.85] : [19.6, 20.14, 25.65])];
    for (let i = 1; i < levels.length; i++) {
      const a = levels[i - 1],
        b = levels[i];
      rod(parent, rail(a, angle, 0.018), rail(b, angle, 0.018), 0.047, m.alloy);
      for (let h = a + 0.15; h < b; h += 1.05)
        rod(parent, rail(h, angle, 0.018), rail(h + 0.06, angle, 0.018), 0.059, m.steel);
    }
    rod(parent, rail(1.53, angle, -0.12), rail(1.53, angle, 0.018), 0.051, m.steel);
  }
}

// A forked lower strut on either side of each block breaks at its socket.
function lowerStruts(parent, m, collar) {
  for (const x of [-0.5, 0.5]) {
    for (const y of [2.714, 3.14]) {
      const root = v(0.54 * x, y, 1.045);
      const end = v(x, 2.82, 1.57);
      const socket = root.clone().lerp(end, 0.23);
      if (collar) {
        rod(parent, root, socket, 0.066, m.graphite, 0.058);
        rod(collar, root.clone().lerp(end, 0.148), root.clone().lerp(end, 0.226), 0.071, m.steel);
      } else rod(parent, socket.lerp(end, 0.0005), end, 0.046, y < 3 ? m.steel : m.alloy);
    }
  }
}

function strapOn(m, serial, joint, span) {
  const body = new T.Group();
  // Later R-7 derivatives have a slightly longer shoulder. Preserve the
  // position of the support shoes and stretch only the upper cone.
  const side = sideBlock.map(([h, r, z]) => [h > 18 ? h + joint.y - pin.y : h, r, z]);
  skin(body, side, m, serial);
  // Stabiliser, hinge barrel and reinforcing plates.
  const shape = new T.Shape();
  shape.moveTo(4.042, 0.94);
  shape.lineTo(span / 2, 1.04);
  shape.lineTo(span / 2, 1.13);
  shape.lineTo(4.04, 1.81);
  shape.closePath();
  const fin = new T.ExtrudeGeometry(shape, { depth: 0.065, bevelEnabled: false });
  const rudder = new T.Group();
  rudder.position.y = 1.03;
  rudder.name = "Air rudder";
  part(rudder, fin, m.enamel, 0.0325, -1.03).rotation.y = -pi / 2;
  rod(body, v(0, 1.03, 4.055), v(0, 1.03, 5.12), 0.046, m.steel, 0.026);
  for (const x of [-0.055, 0.055]) plate(body, x, 1.36, 4.095, 0.032, 0.89, 0.099, m.alloy, 0.014);
  // A spherical upper joint seats against Block A. The tulip arms meet the
  // support shoes below that joint at radius 2.10 m and elevation 18.0 m.
  part(body, new T.SphereGeometry(0.084, 24, 16), m.steel, joint.x, joint.y, joint.z);
  plate(body, 0, 18.13, 2.032, 0.39, 0.26, 0.205, m.graphite, 0.025);
  for (const x of [-0.156, 0.156]) {
    plate(body, x, 18.122, 2.057, 0.071, 0.247, 0.21, m.alloy, 0.013);
    rod(body, v(x, 18, 2.065), v(x, 17.59, 2.119), 0.043, m.steel);
  }
  rod(body, v(0, 16.86, 1.493), v(0, 16.86, 1.353), 0.069, m.alloy, 0.09, 16);
  rod(body, v(0, 16.86, 1.354), v(0, 16.86, 1.351), 0.079, m.graphite, 0.079, 16);
  lowerStruts(body, m);
  bake(body);
  body.add(bake(rudder));
  return body;
}

function transferCone(parent, m) {
  // The four rods run along the cone under pairs of retaining clips.
  const radius = (y) => lerp(1.29, 0.445, (y - 26.02) / (28.366 - 26.02));
  rod(parent, v(0, 26.02, 0), v(0, 28.366, 0), 1.29, m.enamel, 0.445, 80);
  for (const y of [26.03, 26.16, 27.8, 28.31]) {
    ring(parent, 0, y, 0, radius(y), 0.014, m.alloy).rotation.x = pi / 2;
  }
  for (let i = 0; i < 4; i++) {
    const bracket = group(parent);
    bracket.rotation.y = (i * pi) / 2;
    // The supporting shoulder ends just under the cap's rolled rim. Keep
    // the four cutouts continuous across the break between the two parts.
    const shoulder = [
      [radius(28.19) - 0.003, 28.19],
      [skirtRadius - 0.009, 28.34],
      [skirtRadius, 28.35],
      [skirtRadius, 28.3658],
      [0.443, 28.3658],
    ];
    part(
      bracket,
      new T.LatheGeometry(
        shoulder.map(([r, h]) => new T.Vector2(r, h)),
        24,
        slot,
        pi / 2 - 2 * slot,
      ),
      m.alloy,
    );
    for (const y of [i % 2 ? 26.72 : 26.25, 27.93]) {
      const base = radius(y);
      const clip = 0.317 + Math.tan((23 * pi) / 180) * (28.763 - y);
      const cradle = group(bracket, 0, y, clip);
      cradle.rotation.x = (-23 * pi) / 180;
      const depth = clip - base;
      plate(cradle, 0, 0, -0.01 - depth / 2, 0.081, 0.067, depth, m.alloy, 0.006);
      for (const x of [-0.019, 0.019]) plate(cradle, x, 0, -0.001, 0.017, 0.047, 0.03, m.graphite);
    }
    const stiffener = group(bracket);
    stiffener.rotation.y = pi / 4;
    rod(stiffener, v(0, 26.024, 1.29), v(0, 28.328, radius(28.328)), 0.018, m.steel);
    for (const x of [-0.036, 0.036]) {
      for (let h = 26.22; h < 28.3; h += 0.177) {
        const r = radius(h);
        rod(stiffener, v(x, h, r - 0.005), v(x, h + 0.003, r + 0.007), 0.009, m.alloy, 0.007, 6);
      }
    }
  }
  // The rim surrounds the pressure vessel heel and central separation piston.
  rod(parent, v(0, 28.36, 0), v(0, 28.38, 0), 0.441, m.steel, 0.441, 80);
  rod(parent, v(0, 28.375, 0), v(0, 28.39, 0), 0.217, m.graphite, 0.217, 48);
  rod(parent, v(0, 28.389, 0), v(0, 28.3939, 0), 0.092, m.copper, 0.092, 32);
  ring(parent, 0, 28.379, 0, 0.354, 0.008, m.alloy).rotation.x = pi / 2;
  for (let i = 0; i < 16; i++) {
    const bolt = group(parent);
    bolt.rotation.y = ((i + 0.5) * pi) / 8;
    rod(bolt, v(0, 28.377, 0.394), v(0, 28.389, 0.394), 0.013, m.graphite, 0.013, 6);
    rod(bolt, v(0, 28.389, 0.394), v(0, 28.392, 0.394), 0.008, m.steel, 0.008, 6);
  }
  // Tral recorded a slow pressure drop after release. The single braking
  // nozzle above the oxygen tank probably failed to open.
  wire(
    parent,
    [
      [0.24, 26.1, 1.205],
      [0.32, 26.3, 1.18],
      [0.38, 26.4, 1.14],
      [0.43, 26.55, 1.08],
    ],
    0.032,
    m.steel,
  );
  rod(parent, v(0.43, 26.52, 1.08), v(0.43, 26.66, 1.08), 0.034, m.alloy, 0.068);
  rod(parent, v(0.43, 26.66, 1.08), v(0.43, 26.662, 1.08), 0.06, m.graphite);
}

function coreBody(core, m, serial, seat, adapter) {
  const body = group(core);
  const collars = [];
  skin(body, blockA, m, serial);
  adapter(body, m);
  for (let i = 0; i < 4; i++) {
    const joint = group(body);
    joint.rotation.y = (pi * i) / 2;
    const mount = group(core);
    mount.rotation.y = joint.rotation.y;
    const collar = group(mount);
    collar.name = "Lower link collars";
    lowerStruts(joint, m, collar);
    collars.push(bake(collar));
    plate(joint, 0, 19.79 + seat.y - pin.y, 1.474, 0.58, 0.36, 0.16, m.alloy, 0.021);
    plate(joint, 0, seat.y + .1202, seat.z, 0.242, 0.072, 0.178, m.graphite);
    for (const sign of [-1, 1])
      rod(joint, v(sign * 0.23, seat.y + .119, 1.512), v(sign * 0.452, 19.16, 1.376), 0.049, m.steel);
  }
  bake(body);

  return collars;
}

function reflectors(core, m, collars) {
  // A folding corner reflector. The upper and lower panels swing apart
  // before the third leaf can open into the space between them.
  const hinge = inspect(
    group(core),
    "Block A · Corner reflector",
    "Radar tracking",
    "Two radar reflectors flew on the core. Telemetry suggests that just one opened about eleven seconds after the satellite separated.",
  );
  hinge.rotation.y = -pi / 4;
  hinge.translateZ(1.6);
  hinge.position.y = 20.37;
  plate(hinge, 0, 0, -0.11, 0.76, 0.12, 0.16, m.graphite, 0.018);
  rod(hinge, v(-0.39, 0, 0), v(0.39, 0, 0), 0.038, m.alloy);
  for (const sign of [-1, 1]) {
    const x = sign * 0.358;
    plate(hinge, x, 0, -0.027, 0.043, 0.107, 0.16, m.enamel, 0.016);
    rod(hinge, v(x, 0, 0), v(0.414 * sign, 0, 0), 0.027, m.steel, 0.027, 6);
  }
  bake(hinge);
  const panel = group(hinge);
  plate(panel, 0, 0.346, 0, 0.66, 0.64, 0.01, m.steel);
  for (const x of [-0.313, 0, 0.313]) plate(panel, x, 0.341, -0.012, 0.021, 0.642, 0.018, m.alloy);
  rod(panel, v(-0.314, 0.041, 0.021), v(-0.314, 0.653, 0.021), 0.017, m.alloy);
  for (const x of [-0.25, 0.25]) {
    plate(panel, x, 0.014, 0.021, 0.024, 0.044, 0.05, m.alloy);
    rod(panel, v(x - 0.032, 0, 0.049), v(x + 0.032, 0, 0.049), 0.017, m.steel);
  }
  bake(panel);

  const lower = group(panel, 0, 0, 0.049);
  plate(lower, 0, 0.349, 0, 0.66, 0.634, 0.011, m.steel);
  for (const sign of [-1, 1]) {
    const x = 0.317 * sign;
    plate(lower, x, 0.349, 0.0095, 0.022, 0.63, 0.008, m.alloy);
    plate(lower, sign * 0.25, 0.025, 0, 0.034, 0.052, 0.028, m.graphite);
    for (const y of [0.077, 0.262, 0.447, 0.632])
      rod(lower, v(x, y, 0.013), v(x, y, 0.019), 0.007, m.steel, 0.007, 6);
  }
  for (const y of [0.05, 0.657]) plate(lower, 0, y, 0.0095, 0.612, 0.018, 0.008, m.alloy);
  bake(lower);

  const side = group(panel, -0.314, 0.066, 0.021);
  const shape = new T.Shape([new T.Vector2(), new T.Vector2(0.59, 0), new T.Vector2(0, 0.59)]);
  part(side, new T.ExtrudeGeometry(shape, { depth: 0.008, bevelEnabled: false }), m.steel, 0, 0, -0.004);
  rod(side, v(0, 0.59, 0), v(0.59, 0, 0), 0.01, m.alloy);
  for (const y of [0.005, 0.53]) {
    rod(side, v(0, y, 0), v(0, y + 0.05, 0), 0.019, m.graphite);
  }
  bake(side);
  // The flight report could not determine which reflector opened.
  const folded = hinge.clone();
  folded.position.negate().setY(hinge.position.y);
  folded.rotation.y += pi;
  core.add(folded);
  return (t) => {
    for (const collar of collars) collar.position.z = -0.044 * smoothstep(t, e.links, e.unlocked);
    const age = t - e.reflector;
    panel.rotation.x = (pi / 4) * smoothstep(age, 0, 0.66);
    lower.rotation.x = (pi / 2) * smoothstep(age, 0.05, 0.66);
    side.rotation.y = (-pi / 2) * smoothstep(age, 0.57, 1);
  };
}

function cap(parent, m) {
  const fairing = inspect(
    group(parent),
    "PS-1 · Nose cap",
    "Payload protection",
    "This white cap travelled into orbit with the rocket. At release it moved ahead of the satellite by about 64 centimetres each second.",
  );
  // A 48° included cone with a rounded tip tangent to both sides. Choose
  // the minimum practical skirt radius that clears the folded aerials.
  const halfAngle = T.MathUtils.degToRad(24);
  const base = skirtRadius;
  const height = 0.801;
  const r = (y) => base - y * Math.tan(halfAngle);
  const tip = r(height) / (1 / Math.cos(halfAngle) - Math.tan(halfAngle));
  const profile = [
    [base, 0],
    [r(0.425), 0.425],
  ];
  for (let i = 0; i <= 12; i++) {
    const a = lerp(halfAngle, pi / 2, i / 12);
    profile.push([tip * Math.cos(a), height - tip * (1 - Math.sin(a))]);
  }
  const finish = m.ivory.clone();
  finish.side = T.DoubleSide;
  const shell = (points) => points.map(([r, y]) => new T.Vector2(r, y));
  // Four slots in the skirt let the folded antenna rods through.
  for (let i = 0; i < 4; i++) {
    const a = (i * pi) / 2 + slot;
    part(fairing, new T.LatheGeometry(shell(profile.slice(0, 2)), 24, a, pi / 2 - 2 * slot), finish);
    for (const edge of [a, a + pi / 2 - 2 * slot]) {
      const lip = group(fairing);
      lip.rotation.y = edge;
      rod(lip, v(0, 0.023, r(0.023)), v(0, 0.425, r(0.425)), 0.004, m.alloy);
    }
    part(
      fairing,
      new T.LatheGeometry(
        shell([
          [0.444, 0],
          [base + 0.004, 0],
          [base + 0.004, 0.021],
          [r(0.025) - 0.002, 0.025],
        ]),
        24,
        a,
        pi / 2 - 2 * slot,
      ),
      m.steel,
    );
  }
  part(fairing, new T.LatheGeometry(shell(profile.slice(1)), 96), finish);
  ring(fairing, 0, 0.425, 0, r(0.425), 0.004, m.alloy).rotation.x = pi / 2;
  return bake(fairing);
}

// Shared R-7 hardware. Pass the flown upper adapter, markings and control
// history explicitly so a later launcher never inherits PS-1 anomalies.
export function r7Hardware(parent, turbulence, {
  serial, seat, span, adapter, makeBooster, core, engineOptions, unlock, jointTime, vent,
}) {
  const m = finishes();
  const collars = coreBody(core, m, serial, seat, adapter);
  const prototype = strapOn(m, serial, seat, span);
  const stencil = markings(serial);
  const boosters = ["B", "V", "G", "D"].map((name, i) => {
    const mount = group(parent);
    mount.rotation.y = (i * pi) / 2;
    const booster = makeBooster(mount, name, i);
    booster.add(prototype.clone());
    stencil(booster, i);
    return booster;
  });
  const fire = createEngines(parent, core, boosters, m, turbulence, engineOptions);
  const rudders = boosters.map((b) => b.getObjectByName("Air rudder"));
  core.traverse(hardwareDetail(turbulence));
  boosters[0].traverse(hardwareDetail(turbulence));

  const xAxis = v(1, 0, 0);
  const offset = v();
  const centre = v();
  function separate(t) {
    // Lower links release first. While the engines run down, the tanks
    // rotate about the upper ball joints. Carry the tangential velocity
    // of each centre of mass into the free flight after it unseats.
    for (const [i, booster] of boosters.entries()) {
      const held = jointTime(i) - unlock;
      const free = Math.max(0, t - jointTime(i));
      const rate = -0.235;
      const swing = (rate * T.MathUtils.clamp(t - unlock, 0, held) ** 2) / (2 * held);
      offset.subVectors(boosterCentre, seat).applyAxisAngle(xAxis, swing);
      centre.addVectors(seat, offset);
      // Express the free drift in the frame of the accelerating core.
      const vz = rate * offset.y;
      centre.y += -rate * offset.z * free - 6.65 * free ** 2;
      centre.z += vz * free;
      const age = Math.max(0, vent(t, i));
      const u = Math.min(1, age / 1.5);
      const impulse = 1.5 * u ** 2 * (1 - u / 3) + Math.max(0, age - 1.5);
      const tilt = swing + rate * free + (0.24 - rate) * impulse;
      offset.copy(boosterCentre).applyAxisAngle(xAxis, tilt);
      booster.rotation.x = tilt;
      booster.position.subVectors(centre, offset);
      booster.position.z += (5.8 - vz) * impulse;
    }
  }

  return { m, boosters, collars, fire, rudders, separate };
}

export function createSputnikVehicle(parent, turbulence = { value: launchNoise() }) {
  const core = inspect(
    group(parent),
    "Block A · R-7",
    "Central stage · 8K71PS",
    "The core burned from ignition on the pad until orbital insertion. The large object that observers could most easily see in the night sky was this spent stage.",
  );
  const { m, boosters, collars, fire, rudders, separate } = r7Hardware(parent, turbulence, {
    core, serial: designation, seat: pin, span: 10.3, adapter: transferCone,
    unlock: e.unlocked, jointTime: () => e.joints, vent: ventAge,
    makeBooster(mount, name, i) {
      return inspect(
        group(mount),
        "Block " + name + " · R-7",
        "Strap-on booster · 19.6 m",
        [
          "Block B and its opposite, Block G, lay in the pitch plane. The four boosters spread apart in the pattern called the Korolev cross.",
          "Tracking film showed Block V lagging behind. Tank pressure suggests its separation nozzle never opened.",
          "Block G reached full thrust late. It also moved away slowly at separation, possibly because its oxygen vent opened late.",
          "Block D and its opposite, Block V, helped correct a pitch error as the rocket rose from the pad.",
        ][i],
      );
    },
  });
  const moveCoreHardware = reflectors(core, m, collars);
  // Telemetry loop on Block B.
  wire(boosters[0], [
    [-0.28, 6.93, 3.59],
    [-0.25, 6.93, 3.86],
    [0, 6.93, 3.91],
    [0.25, 6.93, 3.86],
    [0.28, 6.93, 3.59],
  ], 0.015, m.steel);
  const fairing = cap(parent, m);
  core.pivot = v(0, 14, 0);
  fairing.pivot = v(0, 0.32, 0);
  const payload = createPayload(parent, m);
  function update(t, context = {}) {
    payload.update(t, context);
    const correction = (pi / 180) * smoothstep(t, 0, e.pitch) * (1 - smoothstep(t, e.pitch, 8));
    fire(t, context.altitude ?? 0, correction, context.engines);
    rudders[1].rotation.z = -10 * correction;
    rudders[3].rotation.z = 10 * correction;
    moveCoreHardware(t);

    const dt = Math.max(0, t - e.split);
    for (const booster of boosters) booster.visible = dt < 48;
    if (dt < 48) separate(t);
    // PS-1 leaves the saddle at 2.73 m/s. The spring-ejected cap travels
    // another 0.643 m/s relative to it. The core gradually tips away.
    const age = Math.max(0, t - e.deploy);
    core.visible = fairing.visible = age < 300;
    if (core.visible) {
      const { lateral, turn, coast } = coreDrift(t);
      core.rotation.z = turn;
      core.position.x = lateral;
      fairing.position.set(0.048 * coast, 28.366 + 3.373 * age, 0);
      fairing.rotation.z = -0.085 * coast;
    }
  }
  update(e.pad);
  return { update, core, fairing, boosters, satellite: payload.satellite };
}
