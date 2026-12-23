import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { dispose, prepare } from "./fleet.js";
import { updateModelShadow } from "../rendering/model-shadows.js";

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

// Source models use different axes. Present the arrays and instruments
// broadside in the initial camera view, retaining the deployed geometry.
const mounting = {
  mro: [0, 90, 0],
  odyssey: [-12, 18, 0],
  mex: [75, 0, 0],
  maven: [54, 0, 0],
  tgo: [-170, 0, 0],
  vex: [-60, 0, 0],
  juno: [76, 0, 0],
  cassini: [31, 0, 0],
  lro: [-74, 0, 0],
};

// The solar scene lights each planet independently. Give textured orbiters
// their own pass so direct sunlight and shadows only affect the vehicle.
async function loadDetailed(craft, asset) {
  const { scene: model } = await loader.loadAsync("/spacecraft/" + asset + ".glb");
  const frame = prepare(model);
  // prepare() fits a 108-unit diagonal. Solar models use a unit radius.
  frame.scale.multiplyScalar(1 / 54);
  if (mounting[asset]) frame.rotation.set(...mounting[asset].map(T.MathUtils.degToRad));
  frame.traverse((part) => {
    const map = part.material?.map;
    if (map) map.anisotropy = 8;
  });
  const scene = new T.Scene();
  const sun = new T.DirectionalLight(0xfff7ed, 3.8);
  const bounce = new T.HemisphereLight(0xe3efff, 0xffc59e, 0.95);
  sun.castShadow = true;
  // Reuse the same outer group so zoom anchors and picking survive load.
  dispose(craft);
  craft.clear().add(frame);
  scene.add(sun, bounce, craft);
  craft.userData.detail = { scene, sun, bounce, attitude: new T.Quaternion() };
}

const localCamera = new T.PerspectiveCamera();
const centre = new T.Vector3();
export function drawDetailedOrbiter(renderer, camera, craft) {
  const detail = craft?.userData.detail;
  if (!detail) return;
  const { scene, sun, bounce, attitude } = detail;
  // Centre the shadow volume on the spacecraft while preserving the
  // exact projection used by the planets, including off-axis pans.
  centre.copy(craft.position);
  localCamera.copy(camera);
  localCamera.position.sub(centre);
  craft.position.set(0, 0, 0);
  // Orbiting the camera around a paused vehicle needs no new shadow pass.
  if (!attitude.equals(craft.quaternion) || detail.scale !== craft.scale.x ||
      sun.position.dot(craft.userData.sunlight) < 99.999999) {
    sun.position.copy(craft.userData.sunlight).multiplyScalar(100);
    attitude.copy(craft.quaternion);
    detail.scale = craft.scale.x;
    sun.shadow.needsUpdate = true;
  }
  bounce.position.set(0, 1, 0).applyQuaternion(craft.quaternion);
  updateModelShadow(renderer, sun, craft, 40);
  renderer.render(scene, localCamera);
  craft.position.copy(centre);
  craft.updateMatrixWorld();
}

// Representative spacecraft in unit-radius coordinates. The solar scene
// compresses depth, so each vehicle needs its own parallel Sun direction.
export function orbiterModel({ name, asset }) {
  const craft = new T.Group();
  const sunlight = craft.userData.sunlight = new T.Vector3();
  if (asset) loadDetailed(craft, asset).catch((error) =>
    console.warn("Using generic spacecraft for " + name, error));
  function finish(color) {
    const material = new T.MeshLambertMaterial({ color });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.sunlight = { value: sunlight };
      shader.fragmentShader = "uniform vec3 sunlight;\n" +
        shader.fragmentShader.replace("#include <opaque_fragment>", `
          vec3 L = mat3(viewMatrix) * sunlight;
          float lit = max(0., dot(normal, L));
          float glint = pow(max(0., dot(normal, normalize(L + normalize(vViewPosition)))), 32.);
          outgoingLight += diffuseColor.rgb * (0.12 + lit) + vec3(0.4 * glint * lit);
          #include <opaque_fragment>`);
    };
    return material;
  }
  const metal = finish(0xbac3cd), foil = finish(0xdba541);
  const cells = finish(0x263f88), dark = finish(0x252935);
  function part(parent, geometry, material, x, y, z) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  const box = (parent, material, x, y, z, w, h, d) =>
    part(parent, new T.BoxGeometry(w, h, d), material, x, y, z);
  const cassini = name === "Cassini";
  const bus = new T.Group();
  craft.add(bus);
  bus.rotation.x = 0.45;
  if (cassini) bus.scale.setScalar(2.6);
  part(bus, new T.CylinderGeometry(.17, .17, .34, 8), foil, 0, 0, 0);
  for (const y of [-.17, .17])
    part(bus, new T.CylinderGeometry(.18, .18, .025, 8), metal, 0, y, 0);
  part(bus, new T.CylinderGeometry(.06, .09, .1, 24), dark, 0, -.23, 0);
  box(bus, dark, 0, 0, .17, .14, .12, .06);
  const dish = new T.LatheGeometry([new T.Vector2(0, 0), new T.Vector2(.1, .012),
    new T.Vector2(.18, .04), new T.Vector2(.24, .08), new T.Vector2(.24, .09),
    new T.Vector2(.18, .05), new T.Vector2(.1, .022), new T.Vector2(0, .01)], 48);
  part(bus, dish, metal, 0, .19, 0);
  part(bus, new T.CylinderGeometry(.009, .009, .13), dark, 0, .26, 0);
  part(bus, new T.SphereGeometry(.025), foil, 0, .33, 0);
  if (cassini) {
    for (const x of [-.2, .2])
      part(bus, new T.CylinderGeometry(.05, .05, .23, 12), dark, x, -.12, 0);
    box(bus, metal, 0, 0, -.25, .01, .01, .32);
    return craft;
  }
  const wings = name === "Juno" ? 3 : name === "Lunar Reconnaissance Orbiter" ? 1 : 2;
  for (let i = 0; i < wings; i++) {
    const arm = new T.Group();
    arm.rotation.z = i * 2 * Math.PI / wings;
    craft.add(arm);
    box(arm, metal, .22, 0, 0, .2, .025, .025);
    box(arm, metal, .63, 0, 0, .71, .216, .012);
    for (let j = 0; j < 10; j++)
      for (const y of [-.052, .052])
        box(arm, cells, .315 + j * .07, y, 0, .067, .1, .015);
  }
  return craft;
}
