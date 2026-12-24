import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { spacecraft, constellation } from "./spacecraft.js";
import { detailV3 } from "./v3-model.js";
import { satelliteModel } from "./satellite-models.js";

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

// Frame every deployed model within the station camera and shadow volume.
// Keep the source transforms intact, including quantized mesh transforms.
export function prepare(model) {
  const bounds = new T.Box3().setFromObject(model, true);
  const diameter = bounds.getSize(new T.Vector3()).length();
  if (!Number.isFinite(diameter) || diameter <= 0)
    throw Error("Empty spacecraft");
  model.traverse((o) => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
    if (o.isLight || o.isCamera) o.visible = false;
  });
  const frame = new T.Group();
  frame.add(model);
  model.position.sub(bounds.getCenter(new T.Vector3()));
  frame.scale.setScalar(108 / diameter);
  return frame;
}

export function dispose(model) {
  const resources = new Set();
  model.traverse((o) => {
    if (!o.isMesh) return;
    resources.add(o.geometry);
    for (const m of [o.material].flat()) {
      resources.add(m);
      for (const t of Object.values(m)) if (t?.isTexture) resources.add(t);
    }
  });
  for (const resource of resources) resource.dispose();
}

export function fleet(group, shadow) {
  const fallback = spacecraft();
  group.add(fallback);
  let active,
    selected,
    generation = 0;
  return function update(item, station, asTarget = false) {
    if (station) station.visible = !item;
    fallback.visible = !item ? !station : !active;
    if (selected === item) return;
    selected = item;
    const request = ++generation;
    if (active) {
      group.remove(active);
      dispose(active);
      active = null;
    }
    shadow.needsUpdate = true;
    group.userData.needsBackground = false;
    fallback.visible = !!item || !station;
    if (!item) return;
    const { asset, design, label } = satelliteModel(item);
    if (!asset && !design) return;
    function show(model, description = label) {
      if (request !== generation) {
        dispose(model);
        return;
      }
      active = prepare(model);
      // Blended and transmissive materials must see the Earth behind them.
      active.traverse((part) => {
        if (!part.material) return;
        for (const material of [part.material].flat()) {
          if (material.transparent || material.transmission > 0 || !material.depthWrite)
            group.userData.needsBackground = true;
        }
      });
      group.add(active);
      fallback.visible = false;
      shadow.needsUpdate = true;
      item.modelLabel = description;
      if (!asTarget)
        document.getElementById("subjectNote").textContent =
          item.type + " · " + description;
    }
    if (!asset && design) {
      show(constellation(design));
      return;
    }
    if (!asTarget)
      document.getElementById("subjectNote").textContent =
        item.type + " · Loading model…";
    loader
      .loadAsync("/spacecraft/" + asset + ".glb")
      .then(({ scene }) => {
        if (asset === "starlink-v3") detailV3(scene);
        // The shared V2 Mini file omits the additional Direct to Cell array.
        if (design === "cell") {
          const antenna = new T.Mesh(
            new T.BoxGeometry(2.42, 1.45, .1),
            new T.MeshStandardMaterial({ color: 0xaab7c7, roughness: .54, metalness: .28 }),
          );
          antenna.position.set(0, .85, .61);
          scene.add(antenna);
        }
        show(scene);
      })
      .catch((error) => {
        if (request !== generation) return;
        console.warn("Using generic spacecraft for " + item.name, error);
        if (design) {
          show(constellation(design), "Simplified model · Download unavailable");
          return;
        }
        item.modelLabel = "Generic spacecraft · Model unavailable";
        if (!asTarget)
          document.getElementById("subjectNote").textContent =
            item.type + " · " + item.modelLabel;
      });
  };
}
