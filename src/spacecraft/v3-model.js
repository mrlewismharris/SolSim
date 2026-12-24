import * as T from "three";
import { v3Rotation } from "./starship-flight.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// The V3 asset is in metres. Keep the antenna deck rigid while the four
// blankets on either side extend from their rolled-up positions.
let template, loading;
export let v3Scale = 108 / 45;
export function loadV3() {
  return (loading ??= new GLTFLoader()
    .loadAsync("/spacecraft/starlink-v3.glb")
    .then(({ scene }) => {
      detailV3(scene);
      const bounds = new T.Box3().setFromObject(scene, true);
      v3Scale = 108 / bounds.getSize(new T.Vector3()).length();
      scene.position.sub(bounds.getCenter(new T.Vector3()));
      scene.traverse((part) => {
        if (!part.isMesh) return;
        const geo = part.geometry;
        part.castShadow = part.receiveShadow = true;
        geo.computeBoundingBox();
        if (geo.boundingBox.max.x < 4) return;
        const folded = geo.attributes.position.clone();
        for (let i = 0; i < folded.count; i++) {
          const x = folded.getX(i);
          if (Math.abs(x) > 3.25) folded.setX(i, Math.sign(x) * (3.25 + (Math.abs(x) - 3.25) * 0.008));
        }
        geo.morphAttributes.position = [folded];
        part.updateMorphTargets();
      });
      template = new T.Group();
      template.add(scene);
    })
    .catch((error) => {
      loading = null;
      console.warn("V3 model unavailable", error);
    }));
}

export function deployedV3(group, index, age) {
  if (!template) {
    loadV3();
    return;
  }
  if (!group.children[index]) group.add(template.clone());
  const sat = group.children[index];
  sat.visible = true;
  const folded = 1 - T.MathUtils.smoothstep(age, 30, 70);
  sat.traverse((part) => {
    if (part.morphTargetInfluences) part.morphTargetInfluences[0] = folded;
  });
  sat.rotation.y = v3Rotation(age);
  return sat;
}

// Additional bus hardware in the GLB's metre frame. Mounting locations and
// clearances are illustrative. Batch the small parts into a single draw.
export function detailV3(scene) {
  const parts = [];
  function part(g, hex, x, y, z) {
    const geometry = g.toNonIndexed().translate(x, y, z);
    const count = geometry.attributes.position.count;
    const color = new T.Color(hex);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) color.toArray(colors, i * 3);
    geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
    parts.push(geometry);
  }
  const box = (hex, x, y, z, w, h, d) => part(new T.BoxGeometry(w, h, d), hex, x, y, z);
  const disc = (hex, x, y, z, r, h) =>
    part(new T.CylinderGeometry(r, r, h, 24).rotateX(Math.PI / 2), hex, x, y, z);
  for (const side of [-1, 1]) {
    // Feed trunks, blanket drive housings, cable harnesses and clamps.
    const x = 2.16 * side;
    box(0x727e8d, x, 0, 0.22, 0.09, 7.24, 0.14);
    for (let i = 0; i < 4; i++) {
      const y = (i - 1.5) * 1.3;
      part(new T.CylinderGeometry(0.102, 0.102, 1.18, 12), 0xe1e6ea, side * 2.94, y, 0.12);
      for (const k of [-1, 1]) {
        box(0xb78c4c, side * 2.66, y + k * 0.56, 0.14, 0.8, 0.065, 0.13);
        box(0x58616a, side * 2.95, y + k * 0.48, 0.12, 0.23, 0.072, 0.22);
      }
      const cable = new T.CatmullRomCurve3([
        new T.Vector3(x, y - 0.22, 0.27),
        new T.Vector3(side * 2.48, y - 0.12, 0.32),
        new T.Vector3(side * 2.6, y + 0.26, 0.25),
        new T.Vector3(side * 2.9, y + 0.32, 0.17),
      ]);
      part(new T.TubeGeometry(cable, 12, 0.032, 6), 0xdd9a4e, 0, 0, 0);
    }
    for (const sign of [-1, 1]) {
      const x = side * 1.95,
        y = sign * 3.31;
      disc(0x737f8d, x, y, 0.3, 0.177, 0.09);
      disc(0x232b32, x, y, 0.37, 0.136, 0.094);
      disc(0x397fa2, x, y, 0.421, 0.099, 0.018);
      part(new T.TorusGeometry(0.11, 0.012, 6, 28), 0xddae66, x, y, 0.432);
    }
    for (let i = 0; i < 11; i++) box(0xd3d8df, side * 2.15, (i - 5) * 0.67, 0.3, 0.15, 0.044, 0.043);
  }
  for (let i = 0; i < 6; i++) {
    const y = (i - 2.5) * 1.18;
    box(0x76879b, 0, y, -0.25, 4.28, 0.041, 0.05);
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * 1.065;
      box(0xa0acb5, x, y - 0.5, 0.271, 0.64, 0.018, 0.007);
      box(0x414c59, x + 0.38, y - 0.46, 0.279, 0.071, 0.075, 0.016);
    }
  }
  const detail = new T.Mesh(
    mergeGeometries(parts),
    new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.42,
      roughness: 0.4,
    }),
  );
  detail.name = "Array drives and antenna deck";
  scene.add(detail);
}
