import * as T from "three";
import { bake, group, part, plate, rod, v } from "./griffin-hardware.js";
import { events as e } from "./vostok-events.mjs";

// Local metres on the landing chart. +X heads 40° east of north, +Z
// heads across the track. The two contact points are 1.5 km apart.
// Field boundaries and relief are reconstructed, see docs/vostok-site.md.
const across = -1500;
const { smoothstep: smooth } = T.MathUtils;
const gully = z => -147 + 28 * Math.sin(.021 * z) + 9 * Math.sin(.06 * z);
const road = x => 248 - .35 * x;
const shore = (x, z) => {
  const north = .766 * x - .643 * z;
  return .643 * x + .766 * z + 2310 - .17 * north - 95 * Math.sin(north / 338) - 38 * Math.sin(north / 68);
};

function relief(x, z) {
  const r = Math.hypot(x, z), near = Math.min(r, Math.hypot(x, z - across));
  const bank = smooth(shore(x, z), -30, 270);
  const valley = 5.6 * Math.exp(-(((x - gully(z)) / 29) ** 2));
  const roll = 3.2 * Math.sin(.008 * x) * Math.cos(.006 * z) + 6 * Math.sin(.0018 * z);
  const hill = (roll - valley) * smooth(near, 55, 360);
  // Both field centres use the same landing datum as the flight model.
  const ridges = .033 * Math.sin(10 * z + .18 * Math.sin(3 * x)) * (1 - smooth(near, 6, 13));
  return (hill - r * r / 12742000) * bank * smooth(near, 20, 50)
    + ridges * smooth(near, 1.5, 3) - 21 * (1 - bank);
}

// Two short, dense strips resolve plough ridges around both touchdowns.
// Coarser rows fill the intervening plain and curve away toward the horizon.
function grid() {
  const x = [0], z = [0, across];
  for (const sign of [-1, 1]) {
    for (let i = 1; i <= 46; i++) {
      const u = i / 46;
      const d = 3 * u + 14 * u ** 3;
      x.push(sign * d);
      z.push(sign * d, across + sign * d);
    }
    for (let i = 1; i <= 48; i++) {
      const u = i / 48;
      const d = 17 + 230 * u + 9600 * u ** 4;
      x.push(sign * d);
      z.push(sign * d + (sign < 0 ? across : 0));
    }
    for (let i = 1; i <= 30; i++) {
      const u = i / 30;
      if (i < 30 || sign > 0) z.push((sign > 0 ? across : 0) + sign * (17 + 115 * u + 618 * u ** 2));
    }
  }
  const order = (a, b) => a - b;
  x.sort(order);
  z.sort(order);
  const geometry = new T.PlaneGeometry(1, 1, x.length - 1, z.length - 1);
  const { position, uv } = geometry.attributes;
  for (let k = 0; k < position.count; k++) {
    const a = x[k % x.length], b = z[Math.floor(k / x.length)];
    position.setXYZ(k, a, relief(a, b), b);
    uv.setXY(k, a, b);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// Seeded texture with mipmaps for glancing views. Furrows have their own
// pixel-footprint test, so detail drops away before aliasing on long shots.
function farmland(random) {
  const data = new Uint8Array(256 * 256);
  for (let i = 0; i < data.length; i++) data[i] = random() * 256;
  const map = new T.DataTexture(data, 256, 256, T.RedFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = 4;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  const soil = new T.MeshLambertMaterial({ map, transparent: true, alphaTest: .002 });
  soil.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", `
      vec2 p = vMapUv;
      float grit = texture2D(map,p / 4.).r - .5;
      float clod = texture2D(map,p / 32.).r - .5;
      float coarse = texture2D(map,p / 427.).r - .5;
      float cloud = texture2D(map,p / 6181.).r - .5;
      float footprint = max(.001, length(fwidth(p)));
      vec2 plot = vec2((p.x + 485.) / 910., (p.y + 331.) / 520.);
      float seed = fract(dot(floor(plot),vec2(.424,.652)));
      vec3 field = mix(vec3(.112,.064,.037), vec3(.19,.125,.077),seed);
      field = mix(field, vec3(.173,.192,.089),smoothstep(.68,.71,seed));
      vec2 edge = abs(fract(plot + .5) - .5) * vec2(910.,520.);
      field *= .62 + .38 * smoothstep(0.,max(6.,footprint),min(edge.x,edge.y));
      float furrow = sin(10.*p.y + .18*sin(3.*p.x) + .7*clod);
      field *= 1. + .42*grit + .27*clod + .2*coarse + .24*cloud
        + .19*furrow*(1.-smoothstep(.06,.34,footprint))
        + .05*sin(.48*p.y)*(1.-smoothstep(.8,5.,footprint));
      float ditch = abs(p.x + 147. - 28.*sin(.021*p.y) - 9.*sin(.06*p.y));
      field = mix(field, vec3(.088,.096,.036)*(1.+.6*coarse),1.-smoothstep(5.,24.,ditch));
      float highway = abs(p.y - 248. + .35*p.x);
      field = mix(field, vec3(.265,.217,.151), 1.-smoothstep(2.,4.+.35*footprint,highway));
      float north = .766*p.x - .643*p.y;
      float bank = .643*p.x + .766*p.y + 2310. - .17*north
        - 95.*sin(north/338.) - 38.*sin(north/68.) + 18.*cloud;
      vec3 river = vec3(.072,.141,.18)*(1.+.15*cloud+.11*coarse);
      field = mix(field,river,1.-smoothstep(-12.,16.,bank));
      diffuseColor.rgb *= field;
      diffuseColor.a *= 1.-smoothstep(5400.,9400.,length(p));
    `);
  };
  return soil;
}

// Bare branches, a small field station and a farmhouse across the gully.
// Keep this distant geometry out of the close shadow frustum.
function fieldEdge(parent, random) {
  const grove = group(parent);
  const paint = color => new T.MeshLambertMaterial({ color });
  const trunk = paint(0x453329), twigs = paint(0x6d5740);
  const walls = paint(0xe6cfab), roof = paint(0x645453), glass = paint(0x354047);
  for (let i = -42; i <= 42; i++) {
    const z = i * 6 + random() * 4;
    const x = gully(z) - 16 - random() * 13;
    const tree = group(grove, x, relief(x, z) - .8, z);
    const h = 4 + random() * 7;
    rod(tree, v(), v(0, h, 0), .22, trunk, .032, 6);
    for (let j = 0; j < 6; j++) {
      const a = random() * 6.28, start = v(0, h * (.36 + random() * .3), 0);
      const end = v(Math.cos(a) * 1.68, h * (.7 + random() * .28), Math.sin(a) * 1.68);
      rod(tree, start, end, .074, trunk, .014, 5);
      rod(tree, start.clone().lerp(end, .47), end.add(v(.41, .56, .55)), .047, twigs, .01, 4);
    }
  }
  for (const [x, z] of [[-223, -64], [126, road(126) - 24], [146, road(146) - 19]]) {
    const cottage = group(grove, x, relief(x, z), z);
    plate(cottage, 0, 1.25, 0, 11, 4.24, 6.5, walls);
    for (const side of sides) {
      plate(cottage, 0, 4.03, side * 1.76, 11.86, .24, 4.04, roof).rotation.x = side * .42;
      for (const dx of [-3.6, 0, 3.6]) plate(cottage, dx, 1.9, side * 3.26, 1.29, 1.36, .12, glass);
    }
  }
  bake(grove);
  for (const mesh of grove.children) mesh.castShadow = mesh.receiveShadow = false;
}

const sides = [-1, 1];
function build(parent) {
  let seed = 19610412;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const soil = farmland(random);
  const field = part(parent, grid(), soil);
  field.name = "Smelovka · Volga fields";
  field.renderOrder = -5;
  field.receiveShadow = true;
  fieldEdge(parent, random);
  const clods = new T.InstancedMesh(new T.IcosahedronGeometry(1), new T.MeshLambertMaterial(), 3800);
  const stone = new T.Object3D(), tint = new T.Color();
  for (let i = 0; i < clods.count; i++) {
    const angle = 2 * Math.PI * random(), distance = 1 + 20 * random();
    const x = distance * Math.cos(angle), z = distance * Math.sin(angle) + (i % 2 ? across : 0);
    stone.position.set(x, relief(x, z), z);
    stone.rotation.set(random() * .4, random() * .8, random() * .4);
    const scale = .025 + random() * .09;
    stone.scale.set(scale, .42 * scale, .54 * scale);
    stone.updateMatrix();
    clods.setMatrixAt(i, stone.matrix);
    clods.setColorAt(i, tint.setRGB(.14, .079, .036).multiplyScalar(.28 + random() * 1.23));
  }
  clods.receiveShadow = true;
  parent.add(clods);
  return soil;
}

export function createRecoverySite(world) {
  const ground = group(world);
  ground.visible = false;
  let soil;
  return {
    update({ t, pose, point, landingOffset, capsuleOffset, followCapsule }) {
      ground.visible = t > e.eject && !!landingOffset;
      if (!ground.visible) return;
      soil ??= build(ground);
      soil.opacity = smooth(t, e.eject, e.eject + 13);
      // Keep the same centimetre-level contact through the camera cut.
      // Both offsets are from the harness even when following the capsule.
      ground.quaternion.copy(pose.rotation);
      ground.position.copy(landingOffset);
      if (followCapsule) ground.position.sub(capsuleOffset);
      ground.position.applyQuaternion(pose.rotation)
        .addScaledVector(point, 1000).addScaledVector(pose.centre, -1000);
    },
  };
}
