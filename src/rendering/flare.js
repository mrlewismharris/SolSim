import * as T from "three";
import fragmentShader from "../shaders/flare.glsl?raw";
import { solarClearance, uneclipsedSun, visibleSun } from "./sunlight.js";

// Average the unobstructed part of the disc on the GPU. A circular mask keeps
// the corners of the square render target from shining around an obstruction.
const solarRadius = 0.00465;
const solarCamera = new T.PerspectiveCamera();
const target = new T.WebGLRenderTarget(32, 32, {
  generateMipmaps: true,
  minFilter: T.LinearMipmapLinearFilter,
});
const black = new T.MeshBasicMaterial({ color: 0, side: T.DoubleSide });
const disc = new T.Mesh(new T.CircleGeometry(1, 64), new T.ShaderMaterial({
  vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
  fragmentShader: "void main(){gl_FragColor=vec4(1.);}",
  depthTest: false,
  depthWrite: false,
}));
disc.frustumCulled = false;
const uniforms = {
  source: { value: new T.Vector2() },
  aspect: { value: 1 },
  strength: { value: 0 },
  radius: { value: 0 },
  obstruction: { value: target.texture },
  masked: { value: false },
  warmth: { value: 0 },
};
const overlay = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    uniforms,
    fragmentShader,
    vertexShader:
      "varying vec2 screen; void main(){screen=position.xy;gl_Position=vec4(screen,0.,1.);}",
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
  }),
);
overlay.frustumCulled = false;
const dir = new T.Vector3();
const east = new T.Vector3();
const north = new T.Vector3();
const clear = new T.Color();

function horizon(up, sun) {
  // Match the silhouette of the ground shader.
  east.set(0, 1, 0).cross(up);
  east.z += 0.000001;
  east.normalize();
  north.crossVectors(up, east);
  const x = Math.atan2(sun.dot(east), sun.dot(north));
  const hills =
    0.015 * Math.sin(12 * x) +
    0.008 * Math.cos(39 * x) +
    0.004 * Math.sin(134 * x) +
    0.002 * Math.cos(356 * x) +
    0.001 * Math.sin(830 * x);
  return Math.max(
    -0.019,
    hills + 0.009,
    0.022 + 0.013 * Math.cos(18 * x) + 0.006 * Math.sin(57 * x) + 0.5 * hills,
  );
}

const skipped = [];
const cutMasks = new Map();
const clipped = [];
function silhouette(renderer, scene, bodies) {
  const material = scene.overrideMaterial;
  try {
    // Overriding transparent effects with black would turn entire smoke
    // sprites and exhaust cones solid and sample firing engines twice.
    scene.traverseVisible(part => {
      const body = bodies?.[part.name];
      if (part.material?.depthWrite === false || part.isSprite || part.isPoints ||
          (body && body.distance >= bodies.Sun.distance)) {
        skipped.push(part);
        part.visible = false;
      } else if (part.userData.stageBounds) {
        // Saturn V and Eagle share meshes between stages. Reuse the shadow
        // cut so discarded geometry cannot eclipse the Sun in this pass.
        const depth = part.customDepthMaterial;
        const key = depth.customProgramCacheKey();
        if (!cutMasks.has(key)) {
          const mask = black.clone();
          mask.allowOverride = false;
          mask.onBeforeCompile = depth.onBeforeCompile;
          mask.customProgramCacheKey = depth.customProgramCacheKey;
          cutMasks.set(key, mask);
        }
        clipped.push([part, part.material]);
        part.material = cutMasks.get(key);
      }
    });
    scene.overrideMaterial = black;
    renderer.render(scene, solarCamera);
  } finally {
    for (const [part, original] of clipped) part.material = original;
    clipped.length = 0;
    for (const part of skipped) part.visible = true;
    skipped.length = 0;
    scene.overrideMaterial = material;
  }
}

function maskSun(renderer, camera, sun, angle, scene, planetary) {
  solarCamera.position.copy(camera.position);
  solarCamera.up.copy(camera.up);
  solarCamera.lookAt(dir.copy(camera.position).add(sun));
  solarCamera.near = camera.near;
  solarCamera.far = camera.far;
  solarCamera.fov = 2 * T.MathUtils.radToDeg(angle);
  solarCamera.updateProjectionMatrix();
  const previous = renderer.getRenderTarget();
  const alpha = renderer.getClearAlpha();
  renderer.getClearColor(clear);
  const shadows = renderer.shadowMap.enabled;
  try {
    renderer.shadowMap.enabled = false;
    renderer.setRenderTarget(target);
    renderer.setClearColor(0);
    renderer.clear();
    renderer.render(disc, solarCamera);
    silhouette(renderer, scene, planetary?.bodies);
    if (planetary?.orbiter) silhouette(renderer, planetary.orbiter);
  } finally {
    renderer.shadowMap.enabled = shadows;
    renderer.setRenderTarget(previous);
    renderer.setClearColor(clear, alpha);
  }
}

export function renderFlare(renderer, camera, sky, scene, planetary) {
  if (document.getElementById("lowQuality").checked) return;
  const {
    eye: { value: eye },
    sun: { value: sun },
    moon: { value: moon },
    ground: { value: ground },
  } = sky;
  dir.copy(sun).transformDirection(camera.matrixWorldInverse);
  if (dir.z >= 0) return;
  const focal = camera.projectionMatrix.elements[5];
  const source = uniforms.source.value
    .set(dir.x, dir.y)
    .multiplyScalar(-focal / dir.z);
  source.x -= camera.projectionMatrix.elements[8] * camera.aspect;
  source.y -= camera.projectionMatrix.elements[9];
  const edge = Math.max(Math.abs(source.x) / camera.aspect, Math.abs(source.y));
  if (edge > 1.12) return;
  let altitude = 1, visible = 1, angle = sky.solarDisc.value.x;
  if (planetary) {
    // Planet meshes cast their own silhouettes. Scale glare by apparent
    // size so a distant, subpixel Sun still produces a faint highlight.
    angle = Math.asin(Math.min(1, planetary.bodies.Sun.radius));
    visible = Math.min(1, Math.sqrt(angle / solarRadius));
    if (ground && !sky.clearSky.value) {
      altitude = sky.surfaceUp.dot(sun);
      visible *= T.MathUtils.smoothstep(altitude, -angle, 0.07);
    }
  } else {
    // Earth and the Moon are drawn in the sky shader, outside the scene.
    const up = dir.copy(eye).normalize();
    if (!sky.clearSky.value) {
      altitude = ground
        ? up.dot(sun) - horizon(up, sun)
        : solarClearance(Math.max(0, eye.length() - 6371), up.dot(sun));
    }
    const lunarRange = sky.lunarEye.value.length();
    const moonRadius = lunarRange ? 1737.4 / lunarRange : sky.moonRadius.value;
    visible = visibleSun(altitude, angle) *
      uneclipsedSun(sun.angleTo(moon), Math.asin(Math.min(1, moonRadius)), angle);
  }
  if (!visible) return;
  const radius = angle * focal;
  uniforms.aspect.value = camera.aspect;
  uniforms.radius.value = radius;
  uniforms.warmth.value =
    1 - T.MathUtils.smoothstep(altitude, 0, ground ? 0.27 : 0.065);
  uniforms.strength.value =
    visible *
    (1 - T.MathUtils.smoothstep(edge, 1, 1.12)) *
    (1 - T.MathUtils.smoothstep(radius, 0.24, 1.3));
  if (!uniforms.strength.value) return;
  uniforms.masked.value = !!scene;
  if (scene) maskSun(renderer, camera, sun, angle, scene, planetary);
  renderer.render(overlay, camera);
}
