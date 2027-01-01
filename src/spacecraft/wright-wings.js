import * as T from "three";
import { bake, group, part, rod, v } from "./griffin-hardware.js";

// Christman three-view, as dimensioned by Kelley, plates 1 and 2.
// Origin on the skid soles, two feet behind the leading edge.
export const inch = .0254;
export const front = 24 * inch;
export const rear = -24 * inch;
const chord = 78 * inch;
const gap = 74 * inch;
const span = side => (side < 0 ? 239.9375 : 244.0625) * inch;
const { smoothstep, lerp } = T.MathUtils;
const { PI, abs, sin, cos, sqrt, max, min } = Math;

function texture(data, width, height, format = T.RGBAFormat) {
  const map = new T.DataTexture(data, width, height, format);
  map.generateMipmaps = map.needsUpdate = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = 8;
  return map;
}

// Tileable value noise. The long axis of the grain runs up each post.
function swatch(kind) {
  const n = kind === "muslin" ? 512 : 256;
  const pixels = new Uint8ClampedArray(n * n * 4);
  let seed = 1903;
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296 - .5;
  const noise = new Float32Array(n * n).map(random);
  const at = (x, y, w, h) => noise[(x & (w - 1)) + n * (y & (h - 1))];
  for (let j = 0; j < n; ++j) {
    for (let i = 0; i < n; ++i) {
      const sample = (w, h, offset = 0) => {
        const x = (i + offset) * w / n, y = j * h / n;
        const a = Math.floor(x), b = Math.floor(y);
        return lerp(lerp(at(a, b, w, h), at(a + 1, b, w, h), x - a),
          lerp(at(a, b + 1, w, h), at(a + 1, b + 1, w, h), x - a), y - b);
      };
      const cloud = sample(8, 8);
      let tone, warmth = 0;
      if (kind === "wood") {
        const drift = 12 * sample(4, 4) + 3 * sample(16, 4);
        const ring = .5 + .5 * sin((i + drift) * 22 * PI / n);
        tone = 212 + 63 * sample(16, 2, drift) + 45 * sample(128, 16, drift)
          - 72 * ring ** 8 + 23 * random();
        warmth = (216 - tone) * .27;
      } else if (kind === "muslin") {
        // Folded cloth on the bias. Alternate warp and weft and leave
        // pinprick shadows on either side of the raised seam.
        const d = abs(i - n / 2 + .75 * sample(2, 32));
        const weave = cos(i * PI / 2) * cos(j * PI / 2);
        const seam = d < 3 ? -17 : d < 4 ? -68 : d < 6 ? 13 : 0;
        const stitch = abs(d - 2) < .6 ? (j % 4 ? 22 : -87) : 0;
        tone = 222 + 18 * cloud + 14 * sample(64, 64) + 24 * weave
          + 29 * random() + seam + stitch + 31 * sample(8, 64) * Math.exp(-d / 10);
        warmth = 7 * cloud;
      } else {
        tone = 212 + 60 * cloud + 51 * sample(64, 64) + 62 * random();
      }
      const p = 4 * (i + n * j);
      pixels[p] = tone + warmth;
      pixels[p + 1] = tone;
      pixels[p + 2] = tone - warmth;
      pixels[p + 3] = 255;
    }
  }
  const map = texture(new Uint8Array(pixels.buffer), n, n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}

// Preserve the coverage of the 5 mm stays as they recede below one
// pixel. Widen only in the colour pass and reduce opacity in proportion.
// The shadow cast and the deformed wire endpoints retain their true size.
function filterStays(material) {
  const resolution = new T.Vector2();
  material.transparent = true;
  material.depthWrite = false;
  material.onBeforeRender = renderer => renderer.getDrawingBufferSize(resolution);
  material.onBeforeCompile = shader => {
    shader.uniforms.flyerSize = { value: resolution };
    shader.vertexShader = 'uniform vec2 flyerSize; varying float coverage;\n' + shader.vertexShader
      .replace('#include <project_vertex>', `
        #include <project_vertex>
        float pixel = 2.0 * gl_Position.w / (flyerSize.y * projectionMatrix[1][1]);
        float extra = clamp(pixel * .68 - .0025, 0., .024);
        mvPosition.xyz += normalize(transformedNormal) * extra;
        gl_Position = projectionMatrix * mvPosition;
        coverage = .0025 / (.0025 + extra);
      `);
    shader.fragmentShader = 'varying float coverage;\n' + shader.fragmentShader
      .replace('#include <opaque_fragment>', 'diffuseColor.a *= coverage;\n#include <opaque_fragment>');
  };
  return material;
}

export function finishes() {
  const standard = (color, roughness, metalness = 0) =>
    new T.MeshStandardMaterial({ color, roughness, metalness });
  const map = swatch("muslin"), grain = swatch("wood"), patina = swatch("metal");
  const cloth = new T.MeshStandardMaterial({
    color: 0xfff6dd, roughness: .94, side: T.DoubleSide, vertexColors: true,
    map, bumpMap: map, bumpScale: .0014, emissive: 0x22190e,
  });
  const timber = color => new T.MeshStandardMaterial({
    color, roughness: .49, map: grain, roughnessMap: grain, bumpMap: grain, bumpScale: .00016,
  });
  const metal = (color, roughness, metalness) => new T.MeshStandardMaterial({
    color, roughness, metalness, map: patina, roughnessMap: patina,
    bumpMap: patina, bumpScale: .000055,
  });
  return {
    cloth, wood: timber(0xcd894f), ash: timber(0xe6b879),
    steel: metal(0x707278, .45, .72), iron: metal(0x393635, .69, .47),
    casting: metal(0x908e8b, .62, .57), bronze: metal(0xb78a51, .52, .67),
    alloy: metal(0xcac9c3, .35, .76), copper: metal(0xda794a, .42, .76),
    brass: metal(0xf0b75d, .36, .76), ivory: standard(0xffeacc, .7),
    wire: filterStays(standard(0x443934, .54, .38)), rubber: standard(0x302923, .8),
    propeller: new T.MeshStandardMaterial({
      color: 0xaaa59c, roughness: .44, metalness: .34,
      transparent: true, vertexColors: true,
    }),
  };
}

const stations = side => [0, 1.036, 2.454, 4.085, side > 0 ? 5.91 : 5.81];

// Contact occlusion on the top of the lower deck. Paint only the area
// near each bearing patch. The map follows the fabric through wing warp.
function contactMap() {
  const width = 384, height = 2048;
  const data = new Uint8Array(width * height).fill(255);
  const patch = (x, z, length, breadth, falloff, strength) => {
    const dx = length / 2, dz = breadth / 2;
    const u = a => width * (a + 1.4) / 2.1, w = b => height * (b + 6.3) / 12.6;
    for (let j = max(0, Math.floor(w(z - dz - falloff))); j < min(height, w(z + dz + falloff)); j++) {
      const b = max(0, abs((j + .5) / height * 12.6 - 6.3 - z) - dz) / falloff;
      for (let i = max(0, Math.floor(u(x - dx - falloff))); i < min(width, u(x + dx + falloff)); i++) {
        const a = max(0, abs((i + .5) / width * 2.1 - 1.4 - x) - dx) / falloff;
        data[i + j * width] *= 1 - strength * max(0, 1 - a * a - b * b) ** 3;
      }
    }
  };
  patch(.06, .365, .54, .3, .39, .58);
  patch(-.14, -.454, .86, .22, .29, .77);
  patch(-.835, -.454, .21, .398, .077, .75);
  for (const z of [.135, .593, -.236, -.672]) patch(-.01, z, 1.12, .03, .078, .74);
  for (const side of [-1, 1]) {
    for (const distance of stations(side)) {
      if (!distance && side < 0) continue;
      for (const x of [.58, rear]) patch(x, distance * side, .062, .024, .15, .85);
    }
  }
  const map = texture(data, width, height, T.RedFormat);
  map.channel = 1;
  return map;
}

// Rows run along a rib. Adjacent rows share normals, except at a folded
// edge where the two surfaces have independent vertices.
export function surface(parent, material, rows, columns, sample) {
  const xyz = [], colors = [], uv = [], indices = [];
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < columns; j++) {
      const [x, y, z, tone, u, w] = sample(i, j);
      xyz.push(x, y, z);
      colors.push(tone, tone ** 1.17, tone ** 1.45);
      uv.push(u, w);
      if (!i || !j) continue;
      const n = i * columns + j;
      indices.push(n - columns - 1, n - columns, n, n - columns - 1, n, n - 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = part(parent, geo, material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// Twist aft of the front spar. Apply the same shear to both wings, rear
// posts and wire ends. Precompute a relative GPU morph including normals
// so shadow passes, ray casts, rewinds and paused frames all agree.
function twist(mesh) {
  const g = mesh.geometry;
  const { position, normal } = g.attributes;
  const bent = position.clone(), bentNormal = normal.clone();
  for (let i = 0; i < bent.count; ++i) {
    const x = bent.getX(i), z = bent.getZ(i);
    const ratio = smoothstep(abs(z), 2.45, 5.65);
    const dy = (front - x) * Math.sign(z) * ratio * .1;
    bent.setY(i, position.getY(i) + dy);
  }
  g.setAttribute("position", bent);
  g.setAttribute("normal", bentNormal);
  g.computeVertexNormals();
  for (let i = 0; i < bent.array.length; i++) {
    bent.array[i] -= position.array[i];
    bentNormal.array[i] -= normal.array[i];
  }
  g.setAttribute("position", position);
  g.setAttribute("normal", normal);
  g.morphTargetsRelative = true;
  g.morphAttributes = { position: [bent], normal: [bentNormal] };
  mesh.updateMorphTargets();
}

// Interpolate the asymmetric profile. Maximum ordinate is forward of
// mid-chord. Back of the section tapers to the wire trailing edge.
function height(u, z, upper) {
  const droop = 10 * inch * (abs(z) / span(z)) ** 1.55;
  const loss = chord * Math.tan((3 + 25 / 60) * PI / 180) * u;
  const peak = 27 / 78;
  const d = (u - peak) / (u < peak ? peak : 1 - peak);
  return .489 - loss + chord / 20 * (1 - d * d) - droop + upper * gap;
}

// A 2 cm rib tape occupies a fraction of a pixel at grazing angles.
// Integrate across the pixel footprint so receding ribs keep a continuous
// tone. Interpolate in rib number to follow the unequal tip spacing.
function ribbedCloth(base) {
  const material = base.clone();
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float station; varying float rib;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nrib = station;');
    shader.fragmentShader = 'varying float rib;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        float distanceToRib = abs(fract(rib + .5) - .5);
        float footprint = min(.5, .62 * fwidth(rib));
        float width = .029 + footprint;
        float band = .029 / width * (1. - smoothstep(0., width, distanceToRib));
        diffuseColor.rgb *= 1. - band * vec3(.31, .36, .412);
      `);
  };
  return material;
}

function fabric(parent, m, upper) {
  const ribs = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 19; i++) {
      const offset = i < 8 ? 0 : 1.25 + max(0, i - 16) * 1.25;
      ribs.push(side * ((i + .5) * 11.75 + offset) * inch);
    }
    ribs.push(side * span(side));
  }
  ribs.sort((a, b) => a - b);
  const strips = [];
  for (let i = 1; i < ribs.length; i++) {
    for (const t of [0, .036, .21, .5, .79, .964]) {
      const z = lerp(ribs[i - 1], ribs[i], t);
      strips.push([z, sin(PI * t), i - 1 + t]);
    }
  }
  strips.push([ribs.at(-1), 0, ribs.length - 1]);

  const n = 22;
  const ribStations = [];
  const wing = surface(parent, ribbedCloth(m.cloth), strips.length, n * 2 + 1, (i, j) => {
    const [z, sag, station] = strips[i];
    ribStations.push(station);
    const inset = span(z) - abs(z);
    const nose = .266 * (1 - sqrt(1 - max(0, 1 - inset / .266) ** 2));
    const tail = .94 * max(0, 1 - inset / 1.09) ** 2.05 + sag * .013;
    const t = .5 - .5 * cos(PI * (j - n) / n);
    const u = (nose + t * (chord - tail - nose)) / chord;
    const x = front - chord * u;
    const depth = (.031 - .017 * u) * sqrt(1 - u ** 3)
      * min(1, sqrt(t * 45), sqrt((1 - t) * 20), sqrt(inset * 6));
    const y = height(u, z, upper) + Math.sign(j - n) * depth
      * (1 - .23 * sag) - sag * .003 * sin(PI * u);
    const spar = Math.exp(-(((x - rear) / .044) ** 2));
    const hem = t < .014 || t > .99 || inset < .013;
    const tone = (.88 + .115 * sag) * (hem ? .67 : 1) * (1 - .22 * spar);
    return [x, y, z, tone, (abs(z) + (upper ? x : -x)) / 1.28, z / 1.28];
  });
  wing.name = upper ? "Upper wing" : "Lower wing";
  wing.geometry.setAttribute("station", new T.Float32BufferAttribute(ribStations, 1));
  if (!upper) {
    wing.material.aoMap = contactMap();
    const { position, uv } = wing.geometry.attributes;
    const uv1 = uv.clone();
    for (let i = 0; i < uv.count; ++i) {
      if (i % (n * 2 + 1) < n) uv1.setXY(i, 1, 1);
      else uv1.setXY(i, (position.getX(i) + 1.4) / 2.1, (position.getZ(i) + 6.3) / 12.6);
    }
    wing.geometry.setAttribute("uv1", uv1);
  }
  twist(wing);
  return wing;
}

function rigging(parent, m) {
  const truss = group(parent);
  const cable = (a, b, r = .0025) => {
    rod(truss, a, b, r, m.wire, r, 8);
    // Thimbles, seized ends and short metal collars move with the stays.
    const direction = b.clone().sub(a).normalize();
    for (const p of [a, b]) {
      const along = length => p.clone().addScaledVector(direction, p === a ? length : -length);
      rod(truss, along(.019), along(.059), .0062, m.steel, .0054, 6);
      rod(truss, along(.05), along(.058), .0065, m.alloy, .0065, 6);
    }
  };
  const point = (x, z, top) => v(x, height((front - x) / chord, z, top) + (top ? -.03 : .03), z);
  for (const x of [.58, rear]) {
    for (const side of [-1, 1]) {
      let prev = 0;
      for (const [i, distance] of stations(side).entries()) {
        const z = side * distance;
        if (!i && side < 0) continue;
        const lo = point(x, z, 0), hi = point(x, z, 1);
        // Streamlined uprights with individually ferruled and pinned ends.
        const post = rod(truss, lo, hi, .016, m.wood, .015, 10);
        post.scale.x = 1.75;
        for (const [a, b] of [[lo, hi], [hi, lo]]) {
          const along = t => a.clone().lerp(b, t);
          rod(truss, along(-.009), along(.022), .021, m.iron).scale.x = 1.55;
          rod(truss, along(.022), along(.025), .019, m.brass).scale.x = 1.55;
          rod(truss, along(-.006), along(.002), .028, m.steel).scale.x = 1.52;
          const hub = along(.009);
          for (const sign of [-1, 1]) {
            const seat = d => hub.clone().add(v(0, 0, sign * d));
            rod(truss, seat(.019), seat(.023), .011, m.steel, .011, 8);
            rod(truss, seat(.023), seat(.029), .0075, m.brass, .0075, 6);
          }
          rod(truss, hub.clone().add(v(0, 0, -.026)), hub.clone().add(v(0, 0, .026)), .006, m.alloy);
        }
        if (!i) continue;
        const base = point(x, prev, 0), cap = point(x, prev, 1);
        // The rear truss must remain flexible outside station 2.
        if (x > 0 || i <= 2) {
          // Attach the crossed stays either side of the horizontal
          // tie. All three terminate within the same post ferrules.
          const fore = p => p.clone().setX(x + .007);
          const aft = p => p.clone().setX(x - .007);
          cable(fore(lo), fore(cap));
          cable(aft(hi), aft(base));
          cable(lo.clone().lerp(hi, .5), base.clone().lerp(cap, .5));
        } else if (i === 4) {
          for (const deck of [0, 1]) {
            const pulley = point(x, side * 2.34, deck);
            cable(pulley, deck ? lo : hi, .0035);
            const cheek = d => pulley.clone().add(v(d));
            rod(truss, cheek(-.012), cheek(.012), .035, m.brass);
            rod(truss, cheek(-.023), cheek(.023), .009, m.alloy, .009, 6);
            for (const sign of [-1, 1])
              rod(truss, cheek(sign * .01), cheek(sign * .014), .039, m.steel, .039, 18);
          }
        }
        if (x < 0 && i <= 3) {
          cable(lo, point(.58, z, 1));
          if (i > 1) cable(hi, point(.58, z, 0));
        }
        prev = z;
      }
    }
  }
  bake(truss);
  truss.name = "Warping stays and interplane posts";
  for (const mesh of truss.children) twist(mesh);
  return truss.children;
}

export function wings(parent, m) {
  const moving = [fabric(parent, m, 0), fabric(parent, m, 1), ...rigging(parent, m)];
  return warp => {
    for (const mesh of moving) mesh.morphTargetInfluences[0] = Math.tan(warp) / .1;
  };
}
