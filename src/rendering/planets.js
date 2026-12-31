import * as T from "three";
import {
  GeoVector,
  RotationAxis,
  RotateVector,
  Illumination,
} from "astronomy-engine";
import { auroraUniforms } from "./planet-aurora.js";
import emission from "../shaders/planet-aurora.glsl?raw";
import fragmentShader from "../shaders/planet.glsl?raw";

const AU = 149597871;
const Y = new T.Vector3(0, 1, 0);
export const radii = {
  Mercury: 2439.7,
  Venus: 6051.8,
  Mars: 3389.5,
  Jupiter: 71492,
  Saturn: 60268,
  Uranus: 25559,
  Neptune: 24764,
};
const polar = { Jupiter: 66854, Saturn: 54364, Uranus: 24973, Neptune: 24341 };
const loader = new T.TextureLoader();
const plane = new T.PlaneGeometry(2, 2);
let rings;
function vector(rotation, vec, out) {
  const v = RotateVector(rotation, vec);
  return out.set(v.x, v.z, -v.y);
}
function disk(name) {
  const uniforms = {
    center: { value: new T.Vector3() },
    east: { value: new T.Vector3() },
    up: { value: new T.Vector3() },
    pole: { value: new T.Vector3() },
    light: { value: new T.Vector3() },
    radius: { value: 0 },
    phase: { value: 0 },
    pixels: { value: 0 },
    brightness: { value: 0 },
    saturn: { value: name === "Saturn" },
    shape: { value: (radii[name] / (polar[name] ?? radii[name])) ** 2 - 1 },
    surface: { value: null },
    rings: { value: null },
  };
  const mesh = new T.Mesh(
    plane,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: `
 uniform vec3 center,east,up;
 uniform float radius;
 varying vec2 local;
 void main(){
  local=position.xy*2.52;
  vec3 v=center+radius*(local.x*east+local.y*up);
  gl_Position=projectionMatrix*vec4(v,1.);
  gl_Position.z=0.;
 }`,
      fragmentShader: emission + fragmentShader,
    }),
  );
  mesh.frustumCulled = false;
  return {
    name,
    mesh,
    uniforms,
    position: new T.Vector3(),
    axis: new T.Vector3(),
    dir: new T.Vector3(),
    pole: new T.Vector3(),
    light: new T.Vector3(),
  };
}
export const planets = Object.fromEntries(
  Object.keys(radii).map((name) => [name, disk(name)]),
);
let last = -Infinity;
export function updatePlanets(date, rotation, sidereal, observer, sun, exact) {
  const update = exact ? +date !== last : Math.abs(+date - last) > 1000;
  if (update) last = +date;
  for (const p of Object.values(planets)) {
    if (update) {
      vector(
        rotation,
        GeoVector(p.name, date, true),
        p.position,
      ).multiplyScalar(AU);
      const axis = RotationAxis(p.name, date);
      vector(rotation, axis.north, p.axis);
      p.uniforms.phase.value = (axis.spin % 360) / 360;
      p.uniforms.brightness.value = T.MathUtils.clamp(
        1.1 - Illumination(p.name, date).mag * 0.13,
        0.16,
        1.5,
      );
    }
    p.dir.copy(p.position).applyAxisAngle(Y, -sidereal).sub(observer);
    p.distance = p.dir.length();
    p.radius = radii[p.name] / p.distance;
    p.light.copy(sun).sub(p.position).applyAxisAngle(Y, -sidereal).normalize();
    p.pole.copy(p.axis).applyAxisAngle(Y, -sidereal);
    p.dir.normalize();
  }
}
const rotation = new T.Matrix3(),
  right = new T.Vector3(),
  vertical = new T.Vector3(),
  toward = new T.Vector3();
export function renderPlanets(renderer, camera, sky, viewport) {
  const width = viewport?.width ?? innerWidth, height = viewport?.height ?? innerHeight;
  rotation.setFromMatrix4(camera.matrixWorldInverse);
  const focal = (height * camera.projectionMatrix.elements[5]) / 2;
  for (const p of Object.values(planets).sort(
    (a, b) => b.distance - a.distance,
  )) {
    const u = p.uniforms;
    const center = u.center.value.copy(p.dir).applyMatrix3(rotation);
    if (center.z >= 0) continue;
    const pixelRadius = (p.radius * focal) / -center.z;
    const margin = (3 * Math.max(2, pixelRadius)) / -center.z;
    const x =
      ((1 - camera.projectionMatrix.elements[8]) * width) / 2 -
      (focal * center.x) / center.z;
    const y =
      ((1 + camera.projectionMatrix.elements[9]) * height) / 2 +
      (focal * center.y) / center.z;
    if (
      x < -margin ||
      y < -margin ||
      x > width + margin ||
      y > height + margin
    )
      continue;
    if (pixelRadius > 1 && !u.surface.value) {
      u.surface.value = loader.load(
        "/planets/" + p.name.toLowerCase() + ".webp",
      );
      u.surface.value.wrapS = T.RepeatWrapping;
      if (p.name === "Saturn")
        u.rings.value = rings ??= loader.load("/planets/ring.png");
    }
    if (!u.aurora) Object.assign(u, auroraUniforms(p.name, sky));
    u.pixels.value = pixelRadius;
    u.radius.value = Math.max(p.radius, (1.35 * -center.z) / focal);
    toward.copy(p.dir).negate();
    right.setFromMatrixColumn(camera.matrixWorld, 1).cross(toward).normalize();
    vertical.crossVectors(toward, right);
    u.east.value.copy(right).applyMatrix3(rotation);
    u.up.value.copy(vertical).applyMatrix3(rotation);
    for (const key of ["pole", "light"]) {
      const v = p[key];
      u[key].value.set(v.dot(right), v.dot(vertical), v.dot(toward));
    }
    renderer.render(p.mesh, camera);
  }
}
