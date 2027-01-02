import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

export const v = (...a) => new T.Vector3(...a);
const pi = Math.PI;
const yAxis = v(0, 1, 0);

// Merge the attributes once and offset the original triangle indices.
// Mixed batches also contain unwelded parts, e.g. rounded boxes. Give
// those a sequential range without merging normals or UVs at seams.
function mergeParts(parts) {
  let vertices = 0, count = 0;
  for (const { attributes, index } of parts) {
    vertices += attributes.position.count;
    count += index?.count ?? attributes.position.count;
  }
  if (vertices >= count)
    return mergeGeometries(parts.map(g => g.index ? g.toNonIndexed() : g));

  // WebGL reserves index 65535 for primitive restart.
  const indices = vertices > 65535 ? new Uint32Array(count) : new Uint16Array(count);
  let offset = 0, cursor = 0;
  for (const part of parts) {
    const n = part.attributes.position.count;
    if (part.index) {
      const source = part.index.array;
      for (let i = 0; i < source.length; i++) indices[cursor++] = offset + source[i];
      part.setIndex(null);
    } else {
      for (let i = 0; i < n; i++) indices[cursor++] = offset + i;
    }
    offset += n;
  }
  return mergeGeometries(parts).setIndex(new T.BufferAttribute(indices, 1));
}

// Bake each rigid assembly once. Moving hubs, booms and the two rovers
// retain independent pivots. Small fittings share one draw per finish.
export function bake(root) {
  const batches = new Map();
  function collect(node, parent) {
    node.updateMatrix();
    const matrix = parent.clone().multiply(node.matrix);
    if (node.isMesh) {
      const geometry = node.geometry;
      if (!batches.has(node.material)) batches.set(node.material, []);
      // Mesh.clone() shares geometry. Bake each copy in its own frame so
      // moving one face cannot move every other copy onto the same plane.
      const copy = new T.BufferGeometry().copy(geometry);
      batches.get(node.material).push(copy.applyMatrix4(matrix));
    }
    for (const child of node.children) collect(child, matrix);
  }
  for (const child of root.children) collect(child, new T.Matrix4());
  root.clear();
  for (const [material, parts] of batches) {
    const mesh = new T.Mesh(mergeParts(parts), material);
    mesh.receiveShadow = !material.isMeshBasicMaterial;
    mesh.castShadow = mesh.receiveShadow && !material.userData.paintedDecal;
    root.add(mesh);
  }
  return root;
}

export function part(parent, geometry, finish, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geometry, finish);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
export function plate(parent, x, y, z, w, h, d, finish, edge = 0) {
  return part(
    parent,
    edge
      ? new RoundedBoxGeometry(w, h, d, 1, edge)
      : new T.BoxGeometry(w, h, d),
    finish,
    x,
    y,
    z,
  );
}
export function rod(parent, a, b, r, finish, top = r, segments = 10) {
  const dir = b.clone().sub(a);
  const mesh = part(
    parent,
    new T.CylinderGeometry(top, r, dir.length(), segments),
    finish,
  );
  mesh.position.lerpVectors(a, b, 0.5);
  mesh.quaternion.setFromUnitVectors(yAxis, dir.normalize());
  return mesh;
}
export function wire(parent, points, r, finish) {
  const path = new T.CatmullRomCurve3(points.map((p) => v(...p)));
  return part(
    parent,
    new T.TubeGeometry(path, points.length * 3, r, 6, false),
    finish,
  );
}
export function ring(parent, x, y, z, r, thickness, finish) {
  return part(
    parent,
    new T.TorusGeometry(r, thickness, 6, 36),
    finish,
    x,
    y,
    z,
  );
}

export function texture(w, h, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext("2d"));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// Height ridges on several scales approximate creased multilayer insulation.
// Use normals so that the bright edges move with the light and view.
export function blanketNormals() {
  const n = 256,
    heights = new Float32Array(n * n);
  let seed = 9821;
  const random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  for (const steps of [6, 14, 32, 78]) {
    const values = Float32Array.from({ length: steps ** 2 }, random);
    const at = (x, y) => values[(x % steps) + (y % steps) * steps];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = (i * steps) / n,
          y = (j * steps) / n,
          a = Math.floor(x),
          b = Math.floor(y);
        const f = T.MathUtils.lerp(at(a, b), at(a + 1, b), x - a);
        const g = T.MathUtils.lerp(at(a, b + 1), at(a + 1, b + 1), x - a);
        heights[i + j * n] +=
          (Math.abs(T.MathUtils.lerp(f, g, y - b) - 0.5) * n) / steps;
      }
  }
  const data = new Uint8Array(n * n * 4);
  const normal = v();
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = i + n * j;
      normal
        .set(
          heights[k] - heights[((i + 1) % n) + j * n],
          heights[k] - heights[(k + n) % heights.length],
          1.35,
        )
        .normalize();
      data.set(
        [128 + 127 * normal.x, 128 + 127 * normal.y, 128 + 127 * normal.z, 255],
        k * 4,
      );
    }
  const map = new T.DataTexture(data, n, n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// Low-resolution reflection probe for surrounding structure and ground
// bounce. Three prefilters the panorama for each roughness level.
export function reflectionProbe() {
  const probe = texture(512, 256, (ctx) => {
    ctx.fillStyle = "#111826";
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = "#827c72";
    ctx.fillRect(0, 128, 512, 128);
    for (const [x, y, w, h, color] of [
      [0, 111, 512, 14, "#424657"],
      [25, 60, 55, 110, "#b8c5d9"],
      [83, 78, 8, 88, "#fbfaff"],
      [105, 119, 97, 56, "#242634"],
      [168, 83, 68, 62, "#e3d5ba"],
      [208, 88, 6, 56, "#252535"],
      [284, 56, 36, 116, "#7c8592"],
      [326, 70, 17, 120, "#faf9f3"],
      [378, 100, 64, 92, "#242b35"],
      [462, 84, 14, 84, "#e2ecff"],
    ]) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    }
  });
  probe.mapping = T.EquirectangularReflectionMapping;
  return probe;
}

export function finishes() {
  const probe = reflectionProbe();
  const metal = (color, metalness, roughness, extra = {}) =>
    new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      envMap: probe,
      side: T.DoubleSide,
      ...extra,
    });
  const cells = texture(512, 256, (c) => {
    c.fillStyle = "#10151d";
    c.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 6; j++) {
        const x = (i * 512) / 12,
          y = (j * 256) / 6;
        c.fillStyle = ["#192e5d", "#253e70", "#142b55"][
          (i * 5 + j * 7 + i * j) % 3
        ];
        c.fillRect(x + 1, y + 1, 40.6, 40.6);
        c.fillStyle = "#92abd051";
        for (let k = 1; k < 16; k++) c.fillRect(x + 2, y + 2.56 * k, 39, 0.44);
        c.fillStyle = "#cfc4a9";
        c.fillRect(x + 9, y + 1, 0.85, 41);
        c.fillRect(x + 32, y + 1, 0.85, 41);
      }
  });
  const normalMap = blanketNormals();
  return {
    white: metal(0xe9e9e2, 0.14, 0.48),
    black: metal(0x202530, 0.35, 0.55),
    alloy: metal(0xb7bfc7, 0.77, 0.29),
    chrome: metal(0xe5ebf3, 0.94, 0.17),
    bronze: metal(0xd59946, 0.68, 0.33),
    copper: metal(0xb76430, 0.74, 0.35),
    foil: metal(0xffb338, 0.78, 0.31, { normalMap }),
    silver: metal(0xced3db, 0.8, 0.34, { normalMap }),
    lens: metal(0x14295b, 0.73, 0.085),
    cells: metal(0xffffff, 0.42, 0.21, { map: cells }),
    rubber: metal(0x383736, 0.08, 0.79),
  };
}

export function panel(parent, m, x, y, z, w, h, depth = 0.036) {
  const p = group(parent, x, y, z);
  plate(p, 0, 0, 0, w, h, depth, m.alloy, depth * 0.25);
  plate(p, 0, 0, depth * 0.52, w * 0.967, h * 0.95, depth * 0.16, m.cells);
  plate(p, 0, 0, -depth * 0.54, w * 0.97, h * 0.95, depth * 0.1, m.black);
  for (let i = -2; i <= 2; i++)
    plate(
      p,
      i * w * 0.23,
      0,
      -depth * 0.7,
      w * 0.014,
      h * 0.98,
      depth * 0.35,
      m.alloy,
    );
  for (const s of [-1, 1])
    plate(
      p,
      0,
      s * h * 0.41,
      -depth * 0.75,
      w,
      h * 0.024,
      depth * 0.42,
      m.alloy,
    );
  return p;
}

// A recessed optical stack with a retaining ring and convex front glass.
export function optic(parent, m, x, y, z, r) {
  const p = group(parent, x, y, z);
  const barrel = (a, b, size, mat) =>
    rod(p, v(0, 0, r * a), v(0, 0, r * b), size * r, mat, size * r, 24);
  barrel(0, 0.76, 1, m.black);
  barrel(0.12, 0.25, 1.04, m.alloy);
  barrel(0.76, 0.81, 0.89, m.chrome);
  barrel(0.81, 0.85, 0.81, m.black);
  part(
    p,
    new T.SphereGeometry(r * 0.68, 20, 10),
    m.lens,
    0,
    0,
    r * 0.84,
  ).scale.z = 0.28;
  ring(p, 0, 0, r * 0.88, r * 0.72, r * 0.042, m.bronze);
  return p;
}

export function nameplate(parent, name, x, y, z, w) {
  const map = texture(512, 112, (c) => {
    c.fillStyle = "#f0f0e9";
    c.fillRect(0, 0, 512, 112);
    c.fillStyle = "#1b2731";
    c.font = "bold 78px Arial";
    c.textAlign = "center";
    c.fillText(name, 311, 84, 362);
    for (let i = 0; i < 13; i++) {
      c.fillStyle = i % 2 ? "white" : "#b52f34";
      c.fillRect(12, 24 + i * 5, 104, 5);
    }
    c.fillStyle = "#152f59";
    c.fillRect(12, 24, 46, 35);
    c.fillStyle = "#f6f6ed";
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 6; i++) c.fillRect(15 + i * 7, 26 + j * 7, 2, 2);
  });
  return part(
    parent,
    new T.PlaneGeometry(w, (w * 112) / 512),
    new T.MeshStandardMaterial({ map, roughness: 0.52 }),
    x,
    y,
    z,
  );
}
