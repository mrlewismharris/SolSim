import * as T from "three";
import fragmentShader from "../shaders/flare.glsl?raw";

// A small camera looking along the solar axis measures how much of the disc
// the station covers. Its final mip level averages the visible light on the GPU.
const solarCamera = new T.PerspectiveCamera(0.533, 1);
const target = new T.WebGLRenderTarget(32, 32, {
  generateMipmaps: true,
  minFilter: T.LinearMipmapLinearFilter,
});
const black = new T.MeshBasicMaterial({ color: 0, side: T.DoubleSide });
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

function horizon(eye, up, sun, ground) {
  if (!ground) return -Math.sqrt(1 - (6371 / eye.length()) ** 2);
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

export function renderFlare(renderer, camera, scene, station, sky) {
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
  const up = dir.copy(eye).normalize();
  const altitude = sky.clearSky.value
    ? 1
    : up.dot(sun) - horizon(eye, up, sun, ground);
  const visible =
    T.MathUtils.smoothstep(altitude, -0.00465, 0.00465) *
    T.MathUtils.smoothstep(sun.distanceTo(moon), 0, 0.0092);
  if (!visible) return;
  const radius = 0.00465 * focal;
  uniforms.aspect.value = camera.aspect;
  uniforms.radius.value = radius;
  uniforms.warmth.value =
    1 - T.MathUtils.smoothstep(altitude, 0, ground ? 0.27 : 0.065);
  uniforms.strength.value =
    visible *
    (1 - T.MathUtils.smoothstep(edge, 0.94, 1.12)) *
    (1 - T.MathUtils.smoothstep(radius, 0.24, 1.3));
  if (!uniforms.strength.value) return;
  uniforms.masked.value = station.visible;
  if (station.visible) {
    solarCamera.position.copy(camera.position);
    solarCamera.lookAt(dir.copy(camera.position).add(sun));
    solarCamera.near = camera.near;
    solarCamera.far = camera.far;
    solarCamera.updateProjectionMatrix();
    renderer.getClearColor(clear);
    renderer.setRenderTarget(target);
    renderer.setClearColor(0xffffff);
    renderer.clear();
    scene.overrideMaterial = black;
    // This is only a silhouette pass. Don't allocate a second shadow map
    // for the inactive fleet while a mission owns the model shadow target.
    const shadows = renderer.shadowMap.enabled;
    renderer.shadowMap.enabled = false;
    renderer.render(scene, solarCamera);
    renderer.shadowMap.enabled = shadows;
    scene.overrideMaterial = null;
    renderer.setRenderTarget(null);
    renderer.setClearColor(clear);
  }
  renderer.render(overlay, camera);
}
