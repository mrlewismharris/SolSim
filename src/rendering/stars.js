export function pickStar(ray, tolerance) {
  if (!records) return;
  const dir = new T.Vector3();
  let best = tolerance ** 2,
    hit;
  for (let i = 0; i < geometry.drawRange.count; i++) {
    const d = starDirection(i, dir).distanceToSquared(ray);
    if (d < best) {
      best = d;
      hit = { index: i, magnitude: records.array[i * 8 + 6] };
    }
  }
  return hit;
}
import * as T from "three";

// HYG 4.1, CC BY-SA 4.0. See scripts/stars.py for the binary layout.
const geometry = new T.BufferGeometry();
let records;
async function loadCatalogue() {
  const response = await fetch("/hyg-v41.bin");
  if (!response.ok) throw new Error("Star catalogue unavailable");
  records = new T.InterleavedBuffer(
    new Float32Array(await response.arrayBuffer()),
    8,
  );
  geometry.setAttribute(
    "position",
    new T.InterleavedBufferAttribute(records, 3, 0),
  );
  geometry.setAttribute(
    "velocity",
    new T.InterleavedBufferAttribute(records, 3, 3),
  );
  geometry.setAttribute(
    "photometry",
    new T.InterleavedBufferAttribute(records, 2, 6),
  );
}
loadCatalogue().catch(console.error);

const uniforms = {
  equatorialToView: { value: new T.Matrix3() },
  years: { value: 0 },
  gain: { value: 0 },
  pixelRatio: { value: 1 },
};
const points = new T.Points(
  geometry,
  new T.ShaderMaterial({
    uniforms,
    transparent: true,
    blending: T.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
    attribute vec3 velocity;
    attribute vec2 photometry;
    uniform mat3 equatorialToView;
    uniform float years, gain, pixelRatio;
    varying vec3 tint;
    varying float intensity;
    void main() {
      // J2000 position in parsecs, velocity in parsecs per Julian year.
      vec3 direction = equatorialToView * normalize(position + years * velocity);
      gl_Position = projectionMatrix * vec4(direction, 1.);
      gl_Position.z = 0.; // Directions at infinity are independent of camera depth.
      float mag = photometry.x - gain;
      float bv = photometry.y;
      vec3 white = vec3(1., .98, .95);
      tint = mix(vec3(.66,.79,1.), white, smoothstep(-.32,.48,bv));
      tint = mix(tint, vec3(1.,.63,.38), smoothstep(.48,1.95,bv));
      intensity = min(1.6, exp2((3.2-mag)*.7)) * (1.-smoothstep(7.,8.,mag));
      gl_PointSize = pixelRatio * (5. + 7. * (1. - smoothstep(-2., 5., mag)));
    }`,
    fragmentShader: `
    varying vec3 tint;
    varying float intensity;
    void main() {
      vec2 p = gl_PointCoord - .5;
      float r2 = dot(p,p);
      float light = exp(-68.*r2) + .1*exp(-18.*r2);
      gl_FragColor = vec4(tint * intensity * light, 1.);
    }`,
  }),
);
points.frustumCulled = false;
export const equatorialToWorld = new T.Matrix3();
const ofDate = new T.Matrix3();

export function updateStarFrame(date, rotation, sidereal) {
  // Equatorial X,Y,Z -> Three X,Z,-Y, with Earth rotating about Three Y.
  const c = Math.cos(sidereal),
    s = Math.sin(sidereal);
  equatorialToWorld.set(c, s, 0, 0, 0, 1, s, -c, 0);
  ofDate.fromArray(rotation.rot.flat());
  equatorialToWorld.multiply(ofDate);
  uniforms.years.value = (+date - Date.UTC(2000, 0, 1, 12)) / 31557600000;
}

export function starDirection(index, out) {
  if (!records || index == null) return null;
  const a = records.array,
    i = index * 8,
    t = uniforms.years.value;
  return out
    .set(a[i] + t * a[i + 3], a[i + 1] + t * a[i + 4], a[i + 2] + t * a[i + 5])
    .normalize()
    .applyMatrix3(equatorialToWorld);
}

export function renderStars(renderer, camera, zoom, width = innerWidth) {
  if (!records) return;
  uniforms.equatorialToView.value
    .setFromMatrix4(camera.matrixWorldInverse)
    .multiply(equatorialToWorld);
  uniforms.pixelRatio.value = renderer.domElement.width / Math.max(1, width);
  const gain = Math.min(5, 2.5 * Math.log10(Math.max(1, zoom)));
  uniforms.gain.value = gain;
  let low = 0,
    high = records.count;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (records.array[mid * 8 + 6] < 8 + gain) low = mid + 1;
    else high = mid;
  }
  geometry.setDrawRange(0, low);
  renderer.render(points, camera);
}
