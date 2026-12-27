import * as T from "three";

// A thin, tapering train and a hotter head. Build the quad in pixel space so
// that the core stays narrow at different telescope zooms and render scales.
function streak() {
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({
    uniforms: {
      head: { value: new T.Vector2() }, tail: { value: new T.Vector2() },
      viewport: { value: new T.Vector2() }, brightness: { value: 1 },
    },
    transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: false,
    vertexShader: `
      uniform vec2 head, tail, viewport;
      varying vec2 p;
      varying float span;
      void main() {
        vec2 d = .5 * (head - tail) * viewport;
        float scale = max(.8, viewport.y / 900.);
        span = length(d) / scale;
        vec2 axis = normalize(d);
        p = vec2(mix(-span, 9., uv.x), (uv.y - .5) * 18.);
        vec2 delta = p.x * axis + p.y * vec2(-axis.y, axis.x);
        gl_Position = vec4(head + 2. * scale * delta / viewport, 0., 1.);
      }`,
    fragmentShader: `
      uniform float brightness;
      varying vec2 p;
      varying float span;
      void main() {
        float t = smoothstep(-span, 0., p.x);
        float r = dot(p, p);
        float y = p.y / (.5 + .5 * t);
        float train = t * (1. - smoothstep(-1., 1., p.x));
        vec3 tint = mix(vec3(1., .63, .35), vec3(.54, .86, 1.), t);
        vec3 trail = tint * train * (exp(-y*y) + .13 * exp(-.15*y*y));
        vec3 core = vec3(.85, .95, 1.) * (1.8 * exp(-.46*r) + .23 * exp(-.055*r));
        gl_FragColor = vec4((core + trail) * brightness, 1.);
      }`,
  }));
  mesh.frustumCulled = false;
  return mesh;
}

let mesh;
const pole = new T.Vector3(0, 1, 0), tangent = new T.Vector3(), ray = new T.Vector3();
const random = n => T.MathUtils.euclideanModulo(Math.sin(n * 78.233) * 43758.5453, 1);

export function renderMeteors(renderer, camera, radiant, up, sun, date) {
  const seconds = (date - radiant.peak) / 1000;
  const fade = (1 - T.MathUtils.smoothstep(Math.abs(seconds), 43200, 86400)) *
    (1 - T.MathUtils.smoothstep(up.dot(sun), -.22, -.08));
  if (!fade || up.dot(radiant.direction) <= 0) return;
  mesh ??= streak();
  const u = mesh.material.uniforms;
  renderer.getDrawingBufferSize(u.viewport.value);
  // Each apparent path is a great circle extending out of the radiant.
  function project(angle, result) {
    ray.copy(radiant.direction).multiplyScalar(Math.cos(angle))
      .addScaledVector(tangent, Math.sin(angle));
    if (up.dot(ray) < .02) return false;
    ray.transformDirection(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
    result.set(ray.x, ray.y);
    return true;
  }
  // Illustrative cadence, sampled by simulation time so pause, reverse and
  // replay reproduce the same streaks. Two are in flight at the event jump.
  for (let i = 0; i < 2; i++) {
    const interval = i ? 2.71 : 1.83;
    const slot = Math.floor((seconds + .38) / interval);
    const seed = slot * 13 + i * 7;
    const age = seconds + .38 - slot * interval - (slot ? .7 * random(seed) : 0);
    const phase = age / (.65 + .39 * random(seed + 1));
    if (phase <= 0 || phase >= 1) continue;
    tangent.crossVectors(pole, radiant.direction).normalize()
      .applyAxisAngle(radiant.direction, Math.PI * (i + 2 * random(seed + 2)));
    const start = .045 + .13 * random(seed + 3);
    const path = .15 + .12 * random(seed + 4);
    if (!project(start + path * phase, u.head.value) ||
        !project(start + path * Math.max(0, phase - .48), u.tail.value)) continue;
    u.brightness.value = fade * (.9 + .65 * random(seed + 5)) * Math.sin(Math.PI * phase);
    renderer.render(mesh, camera);
  }
}
