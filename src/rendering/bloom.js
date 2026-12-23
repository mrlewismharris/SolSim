import * as T from "three";
import { resolveEmitter } from "./emitters.js";
import scatter from "../shaders/bloom.glsl?raw";

// Work on the resolved canvas. That keeps existing antialiasing, colour
// conversion and depth passes intact, and excludes all DOM controls.
const highlights = new T.WebGLRenderTarget(1, 1, {
  depthBuffer: false,
  generateMipmaps: true,
  minFilter: T.LinearMipmapLinearFilter,
});
const glare = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
const size = new T.Vector2();
const source = { value: null };
const amount = document.getElementById("bloomAmount");
const uniforms = {
  source,
  strength: { value: 1 },
  flamePower: { value: 0 },
  lights: { value: highlights.texture },
  glare: { value: glare.texture },
  stepUV: { value: new T.Vector2() },
  solar: { value: false },
  emitter: { value: new T.Vector3() },
};

const plane = new T.PlaneGeometry(2, 2);
function pass(fragmentShader, additive = false) {
  const mesh = new T.Mesh(
    plane,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec2 st;
      void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      transparent: additive,
      blending: additive ? T.AdditiveBlending : T.NoBlending,
    }),
  );
  mesh.frustumCulled = false;
  return mesh;
}

const extract = pass(`
  varying vec2 st;
  uniform sampler2D source;
  uniform vec2 stepUV;
  uniform bool solar;

  vec3 radiance(vec3 c) {
    // The canvas is display-referred. Give saturated gold and blue-white
    // cores more weight than diffuse whites like clouds and painted tanks.
    float hot = smoothstep(.932,1.,c.r)*smoothstep(.44,.84,c.g)
              * smoothstep(.025,.16,c.r-c.b);
    float glint = smoothstep(.932,1.,dot(c,vec3(.3,.58,.12)));
    float cool = smoothstep(.96,1.,c.b)*smoothstep(.86,1.,c.g)
               * smoothstep(.04,.18,c.b-c.r);
    float energy = max(hot,max(.35*cool,.23*glint));
    if(solar) energy=max(energy,.58*smoothstep(.71,1.,c.r)*smoothstep(.22,.53,c.g));
    return c*c*energy;
  }

  void main(){
    vec2 q=stepUV*.25;
    vec3 a=radiance(texture2D(source,st-q).rgb);
    vec3 b=radiance(texture2D(source,st+q).rgb);
    vec3 c=radiance(texture2D(source,st+vec2(q.x,-q.y)).rgb);
    vec3 d=radiance(texture2D(source,st+vec2(-q.x,q.y)).rgb);
    gl_FragColor=vec4((a+b+c+d)*.25,1.);
  }
`);
const blur = pass(scatter);
const composite = pass(
  `
  varying vec2 st;
  uniform sampler2D glare, source;
  uniform float strength;
  void main(){
    vec3 c=texture2D(source,st).rgb;
    // A bright blue sky still has room for warm scattered light.
    float gain=1.-.82*smoothstep(.78,1.,max(c.r,min(c.g,c.b)));
    vec3 glow=texture2D(glare,st).rgb*gain*strength;
    // Roll off each channel near white to keep the plume visible at high gain.
    vec3 room=max(1.-c,vec3(.001));
    gl_FragColor=vec4(room*(1.-exp(-glow/room)),1.);
  }
`,
  true,
);

export function renderBloom(renderer, camera, solar, sun) {
  // Drain this frame's engine samples even with the effect switched off.
  uniforms.flamePower.value = resolveEmitter(camera, sun, uniforms.emitter.value);
  uniforms.strength.value = amount.valueAsNumber / 100;
  if (!uniforms.strength.value) return;
  const { x, y } = renderer.getDrawingBufferSize(size);
  if (!x || !y) return;
  if (source.value?.image.width !== x || source.value.image.height !== y) {
    source.value?.dispose();
    source.value = new T.FramebufferTexture(x, y);
    source.value.minFilter = source.value.magFilter = T.LinearFilter;
    const w = Math.ceil(x / 4),
      h = Math.ceil(y / 4);
    highlights.setSize(w, h);
    glare.setSize(w, h);
    uniforms.stepUV.value.set(1 / w, 1 / h);
  }
  uniforms.solar.value = solar;
  renderer.copyFramebufferToTexture(source.value);
  renderer.setRenderTarget(highlights);
  renderer.render(extract, camera);
  renderer.setRenderTarget(glare);
  renderer.render(blur, camera);
  renderer.setRenderTarget(null);
  renderer.render(composite, camera);
}
