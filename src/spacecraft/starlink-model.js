import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { deployedV3, v3Scale } from "./v3-model.js";
import { constellation } from "./spacecraft.js";
import { earthPoint } from "./starlink-links.js";

// Batch the static panels but keep the two hinges independent. Three draws
// per satellite instead of one per cell, sharing geometry across the train.
let prototype;
export function miniModel() {
  if (!prototype) {
    prototype = constellation("mini");
    const material = new T.MeshStandardMaterial({ vertexColors: true, metalness: .18, roughness: .52 });
    for (const group of [prototype, ...prototype.children.filter(o => o.isGroup)]) {
      const parts = group.children.filter(o => o.isMesh);
      const geometries = parts.map(part => {
        part.updateMatrix();
        const geometry = part.geometry.applyMatrix4(part.matrix);
        const colors = new T.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3);
        for (let i = 0; i < colors.count; i++) part.material.color.toArray(colors.array, i * 3);
        geometry.setAttribute("color", colors);
        return geometry;
      });
      group.remove(...parts);
      group.add(new T.Mesh(mergeGeometries(geometries), material));
    }
  }
  return prototype.clone();
}

// The fleet renderer normalises every subject to a 108-unit diagonal.
// Apply that same conversion to nearby satellites and their separations.
const bounds = new T.Box3().setFromObject(miniModel(), true);
export const miniScale = 108 / bounds.getSize(new T.Vector3()).length();
const center = bounds.getCenter(new T.Vector3());
export function updateTrain(group, peers, point, orientation) {
  group.visible = !!peers?.length;
  if (!group.visible) return;
  const v3 = peers[0].item.group === "31-3";
  if (group.userData.v3 !== v3) {
    group.clear();
    group.userData.v3 = v3;
  }
  let count = 0;
  for (const peer of peers) {
    const delta = earthPoint(peer.geo).sub(point);
    if (delta.lengthSq() > 15 ** 2) continue;
    if (v3) {
      const sat = deployedV3(group, count, peer.age);
      if (!sat) break;
      sat.quaternion.premultiply(orientation);
      sat.scale.setScalar(v3Scale);
      sat.position.copy(delta).multiplyScalar(1000 * v3Scale);
      count++;
      continue;
    }
    if (!group.children[count]) group.add(miniModel());
    const sat = group.children[count++];
    sat.visible = true;
    sat.quaternion.copy(orientation);
    sat.scale.setScalar(miniScale);
    sat.position.copy(delta).multiplyScalar(1000)
      .sub(center.clone().applyQuaternion(orientation)).multiplyScalar(miniScale);
  }
  for (let i = count; i < group.children.length; i++) group.children[i].visible = false;
  group.visible = count > 0;
}
