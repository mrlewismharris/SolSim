import * as T from "three";
import { paintedDecal } from "./hardware-detail.js";
import { ConvexGeometry } from "three/addons/geometries/ConvexGeometry.js";
import { upperStageFinish } from "./apollo-sivb.js";
import {
  blanketNormals,
  reflectionProbe,
  texture,
} from "./griffin-hardware.js";

// Many of the NASA meshes have constant UVs or separate decal islands.
// Unwrap around the tank axis before staging, keeping triangles that
// cross the back seam on the same turn of the texture.
function wrapTank(mesh, saturn) {
  const g = (mesh.geometry = mesh.geometry.toNonIndexed());
  const { position: p, uv } = g.attributes;
  for (let i = 0; i < p.count; i++) {
    const x = saturn ? p.getX(i) + 0.01 : 0.23 - p.getY(i);
    const z = p.getZ(i) - (saturn ? 0.742 : -0.03);
    const h = saturn ? p.getY(i) / 13 : (p.getX(i) + 12.26) / 2.78;
    let u = Math.atan2(x, z) / (2 * Math.PI);
    if (i % 3) u += Math.round(uv.getX(i - (i % 3)) - u);
    uv.setXY(i, u, h);
  }
}

function flag(c, x, y) {
  c.fillStyle = "#fefdf6";
  c.fillRect(x, y, 88, 46);
  c.fillStyle = "#bb2232";
  for (let i = 0; i < 7; i++) c.fillRect(x, y + i * 7, 88, 3.6);
  c.fillStyle = "#1a315d";
  c.fillRect(x, y, 36, 25);
  c.fillStyle = "#fff";
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 6 - (i % 2); j++)
      c.fillRect(x + 2 + (i % 2) * 3 + j * 6, y + 1 + i * 2.7, 1.7, 1.7);
}

// The GLB carries the black roll pattern as geometry. One continuous
// paint map replaces the blue flag backing and aligns ribs across cuts.
function saturnPaint() {
  const map = texture(1024, 3328, (c) => {
    const row = (height) => Math.round((13 - height) * 256);
    c.fillStyle = "#faf9f5";
    c.fillRect(0, 0, 1024, 3328);
    for (const [lo, hi] of [
      [0.43, 0.84],
      [1.91, 2.75],
      [4.35, 5.72],
      [7.4, 8.75],
      [9.54, 10.2],
    ]) {
      const y = row(hi),
        h = row(lo) - y;
      for (let x = 0; x < 1024; x += hi > 8 ? 8 : 6.4) {
        c.fillStyle = "#959da4";
        c.fillRect(x, y, 1.8, h);
        c.fillStyle = "#d0d4d6";
        c.fillRect(x + 1.8, y, 1.6, h);
      }
    }
    for (let x = 0; x < 1024; x += 64) {
      c.fillStyle = "#64717d40";
      c.fillRect(x, 330, 1.5, 2900);
      for (let y = 330; y < 3200; y += 14) c.fillRect(x + 3, y, 2, 2);
    }
    for (const h of [
      0.43, 0.84, 1.91, 1.94, 2.73, 3.25, 3.8, 4.35, 4.84, 5.45, 5.72, 6.25,
      6.86, 7.4, 7.74, 8.45, 8.74, 9.54, 10.08, 10.2, 11.02, 11.38, 11.99,
    ]) {
      const y = row(h);
      c.fillStyle = "#8a9096";
      c.fillRect(0, y, 1024, 3);
      c.fillStyle = "#caccc9";
      c.fillRect(0, y + 3, 1024, 5);
      c.fillStyle = "#686f75";
      for (let i = 0; i < 1024; i += 8) c.fillRect(i, y + 4, 2, 2);
    }
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (let x = 0; x <= 1024; x += 256) {
      flag(c, x - 44, row(3.64));
      c.fillStyle = "#bd2423";
      c.font = "bold 54px Arial";
      for (const [i, ch] of [..."USA"].entries())
        c.fillText(ch, x - 51, row(1.66) + i * 62);
      c.font = "bold 31px Arial";
      for (const [i, ch] of [..."UNITED STATES"].entries())
        c.fillText(ch, x, row(7.26) + i * 30);
    }
  });
  map.wrapS = T.RepeatWrapping;
  return map;
}

function skins() {
  const map = texture(512, 512, (c) => {
    c.fillStyle = "#f6f5f2";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++) {
      const x = i * 128;
      c.fillStyle = ["#eaebec", "#f8f8f6", "#dcdee0", "#efeeed"][i];
      c.fillRect(x, 0, 128, 512);
      c.fillStyle = "#68727d";
      c.fillRect(x, 0, 3, 512);
      c.fillRect(x, 0, 128, 4);
      c.fillRect(x, 340, 128, 3);
      for (let y = 8; y < 512; y += 16) c.fillRect(x + 7, y, 3, 3);
      c.fillStyle = "#fff";
      c.fillRect(x + 3, 0, 2, 512);
    }
    c.strokeStyle = "#6b747c";
    c.lineWidth = 4;
    c.strokeRect(290, 160, 62, 100);
    c.fillStyle = "#475059";
    for (let y = 180; y < 245; y += 9) c.fillRect(303, y, 36, 4);
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}

// The flat blanket around Eagle's nozzle folds back through itself in
// the GLB. Its overlapping triangles have different normals and even
// different diagonals. Keep its outer rim and a single outward face
// across the bottom. The descent stage already closes the top.
function engineBlanket(mesh) {
  const p = mesh.geometry.attributes.position;
  const { min, max } = new T.Box3().setFromBufferAttribute(p);
  const hull = new ConvexGeometry(
    Array.from({ length: p.count }, (_, i) => {
      const point = new T.Vector3().fromBufferAttribute(p, i);
      // Seat the four slightly recessed corners flush against the stage.
      if (point.y > (min.y + max.y) / 2) point.y = max.y;
      return point;
    }),
  );
  const { normal } = hull.attributes;
  const exterior = [];
  for (let i = 0; i < normal.count; i += 3)
    if (normal.getY(i) < 0.5) exterior.push(i, i + 1, i + 2);
  hull.setIndex(exterior);
  mesh.geometry = hull;
}

// The two finishes on the aft cabin wall have separate GLB vertices.
// Join the matching seam points (up to 0.2 mm apart in the model).
function joinCabinSeam(model) {
  const cabin = model.getObjectByName("polySurfac002")?.geometry.attributes.position;
  const trim = model.getObjectByName("polySurfac002_1")?.geometry.attributes.position;
  if (!cabin || !trim) return;
  const rear = new T.Box3().setFromBufferAttribute(cabin).min.z;
  const edge = [];
  for (let i = 0; i < cabin.count; i++) {
    if (cabin.getZ(i) === rear) edge.push(new T.Vector3().fromBufferAttribute(cabin, i));
  }
  const point = new T.Vector3();
  for (let i = 0; i < trim.count; i++) {
    if (trim.getZ(i) !== rear) continue;
    point.fromBufferAttribute(trim, i);
    const match = edge.find(p => point.distanceTo(p) < 0.0002);
    if (match) trim.setXYZ(i, match.x, match.y, match.z);
  }
}

// Project onto the dominant plane of each face, including the ascent
// cabin panels that have no UV attribute in the lunar module asset.
function project(mesh) {
  const g = (mesh.geometry = mesh.geometry.toNonIndexed());
  const p = g.attributes.position;
  const uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2);
  const a = new T.Vector3(),
    b = new T.Vector3(),
    n = new T.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1).sub(a);
    n.fromBufferAttribute(p, i + 2)
      .sub(a)
      .cross(b);
    const top = Math.abs(n.y) > Math.max(Math.abs(n.x), Math.abs(n.z));
    const side = !top && Math.abs(n.x) > Math.abs(n.z);
    for (let j = i; j < i + 3; j++)
      uv.setXY(j, side ? p.getZ(j) : p.getX(j), top ? p.getZ(j) : p.getY(j));
  }
  g.setAttribute("uv", uv);
}

// The GLB puts a flat ochre border around each insignia. Remove only
// that backing so the crinkles of the blanket show through.
function insignia(map) {
  const decal = texture(512, 512, (c) => {
    c.drawImage(map.image, 0, 0, 512, 512);
    const pixels = c.getImageData(0, 0, 512, 512);
    const data = pixels.data;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] > 140 && data[i + 1] > 80 && data[i + 2] < 70)
        data[i + 3] = 0;
    }
    c.putImageData(pixels, 0, 0);
  });
  decal.flipY = map.flipY;
  decal.wrapS = map.wrapS;
  decal.wrapT = map.wrapT;
  return decal;
}

export function apolloFinishes() {
  const probe = reflectionProbe(),
    panels = skins(),
    foil = blanketNormals();
  const rotation = new T.Euler();
  const materials = new Set();
  function track(material) {
    material.envMapRotation = rotation;
    materials.add(material);
    return material;
  }
  function finish(color, metalness, roughness, extra = {}) {
    const m = new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      side: T.DoubleSide,
      shadowSide: T.BackSide,
      envMap: probe,
      ...extra,
    });
    return track(m);
  }
  const alloy = finish(0xabb5be, 0.68, 0.36);
  const graphite = finish(0x282931, 0.26, 0.63);
  const gold = finish(0xffb240, 0.72, 0.3, {
    normalMap: foil,
    normalScale: new T.Vector2(1.3, 1.3),
  });
  const panelDetail = { map: panels, bumpMap: panels, bumpScale: 0.006 };
  const cabin = finish(0xb6bcb5, 0.47, 0.44, panelDetail);
  const painted = finish(0xe3e4df, 0.19, 0.52, panelDetail);
  return {
    alloy,
    // One mipmapped cloth surface keeps the stars and stripes together
    // from either side, even when they project to fractions of a pixel.
    flag: new T.MeshStandardMaterial({
      side: T.DoubleSide,
      roughness: 0.7,
      map: texture(704, 368, (c) => {
        c.scale(8, 8);
        flag(c, 0, 0);
      }),
    }),
    saturn(model) {
      const map = saturnPaint();
      const surface = upperStageFinish(map.image);
      const paint = finish(0xeeeeec, 1, 1, {
        map,
        roughnessMap: surface,
        metalnessMap: surface,
        bumpMap: map,
        bumpScale: 0.009,
      });
      const black = finish(0x1c2027, 0.12, 0.875, {
        roughnessMap: surface,
        bumpMap: map,
        bumpScale: 0.009,
      });
      const bell = finish(0x625857, 0.74, 0.42);
      model.traverse((o) => {
        if (!o.isMesh) return;
        const name = o.material.name;
        if (name === "initialShadingGr") o.material = bell;
        else if (name === "blinn6SG") o.material = alloy;
        else {
          wrapTank(o, true);
          o.material = name.endsWith("blinn2SG") ? black : paint;
        }
      });
    },
    eagle(model) {
      // The GLB contains two copies of the landing gear struts, with
      // different foil assignments less than a millimetre apart. Keep
      // group31_15 for both the visible and shadow passes before staging.
      model.getObjectByName("group31_16")?.removeFromParent();
      const bronze = finish(0xe17b29, 0.7, 0.35, { normalMap: foil });
      const silver = finish(0xd5d3c9, 0.72, 0.34, { normalMap: foil });
      const byName = {
        blinn1SG: gold,
        blinn9SG: bronze,
        blinn6SG: graphite,
        blinn2SG: alloy,
        blinn4SG: silver,
        blinn3SG: painted,
        initialShadingGr: cabin,
        blinn7SG: painted,
      };
      model.traverse((o) => {
        if (!o.isMesh) return;
        const name = o.material.name.split(".")[0];
        if (name === "blinn8SG" || name === "blinn12SG") {
          o.material.map = insignia(o.material.map);
          o.material.alphaTest = 0.5;
          // The insignia sit only 2–4 mm above the foil. Break depth
          // ties without lifting their edges away from the body.
          paintedDecal(o.material);
          return;
        }
        const m = byName[name];
        if (!m) return;
        if (o.name === "group13_p2") engineBlanket(o);
        if (m.map || m.normalMap) project(o);
        o.material = m;
      });
      joinCabinSeam(model);
    },
    columbia(part) {
      const { name, map } = part.material;
      part.castShadow = part.receiveShadow = true;
      if (name === "blinn11SG" || name === "blinn14SG") {
        // Keep the service module markings and capsule windows on UV0.
        const capsule = name === "blinn14SG";
        const detail = panels.clone();
        detail.repeat.set(capsule ? 5 : 3, capsule ? 1 : 2);
        part.material = finish(
          0xffffff,
          capsule ? 0.88 : 0.47,
          capsule ? 0.2 : 0.42,
          {
            map,
            bumpMap: detail,
            bumpScale: 0.012,
            roughnessMap: detail,
          },
        );
      } else if (name === "blinn13SG") {
        wrapTank(part, false);
        const rings = texture(256, 512, (c) => {
          c.fillStyle = "#c2ac97";
          c.fillRect(0, 0, 256, 512);
          for (let y = 0; y < 512; y += 8) {
            c.fillStyle = y % 64 ? "#806f69" : "#433c3c";
            c.fillRect(0, y, 256, y % 64 ? 2 : 5);
          }
        });
        part.material = finish(0xb6bac2, 0.72, 0.4, {
          map: rings,
          bumpMap: rings,
          bumpScale: 0.012,
        });
      } else part.material = name === "apollohorns_blin" ? graphite : alloy;
    },
    track,
    orient(orientation, reflection) {
      rotation.setFromQuaternion(orientation);
      for (const material of materials) material.envMapIntensity = reflection;
    },
  };
}
