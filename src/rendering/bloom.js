import * as T from "three";
import { FXAAPass } from "three/addons/postprocessing/FXAAPass.js";
import { resolveEmitter } from "./emitters.js";
import { captureFrame, frameCopy as source } from "./frame-copy.js";
import { renderPhotoLens } from "./photo-lens.js";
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
const effectsSize = new T.Vector2();
const antialias = document.getElementById("fxaa");
const fxaa = new FXAAPass();
fxaa.renderToScreen = true;
fxaa.material.depthTest = fxaa.material.depthWrite = false;
const amount = document.getElementById("bloomAmount");
const uniforms = {
  source,
  strength: { value: 1 },
  launchPower: { value: 0 },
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
const bloomShader = `
  uniform sampler2D glare;
  uniform float strength;
  vec3 bloomGlow(vec2 uv, vec3 c){
    // A bright blue sky still has room for warm scattered light.
    float gain=1.-.82*smoothstep(.78,1.,max(c.r,min(c.g,c.b)));
    vec3 glow=texture2D(glare,uv).rgb*gain*strength;
    // Roll off each channel near white to keep the plume visible at high gain.
    vec3 room=max(1.-c,vec3(.001));
    return room*(1.-exp(-glow/room));
  }
`;
const composite = pass(
  bloomShader + `
  varying vec2 st;
  uniform sampler2D source;
  void main(){
    gl_FragColor=vec4(bloomGlow(st,texture2D(source,st).rgb),1.);
  }
`,
  true,
);

// Keep the Three.js filter intact. Add glare to its output in the same draw,
// using the unfiltered frame for highlight extraction and gain as before.
const combined = new FXAAPass();
combined.renderToScreen = true;
combined.material.depthTest = combined.material.depthWrite = false;
combined.uniforms.glare = uniforms.glare;
combined.uniforms.strength = uniforms.strength;
combined.material.fragmentShader = `
  #define main filterEdges
  ${combined.material.fragmentShader}
  #undef main
  ${bloomShader}
  void main(){
    filterEdges();
    gl_FragColor.rgb+=bloomGlow(vUv,texture2D(tDiffuse,vUv).rgb);
  }
`;

export function renderEffects(renderer, camera, options) {
  renderGlow(renderer, camera, options);
  renderPhotoLens(renderer, camera, options);
}

function renderGlow(renderer, camera, { profile, solar = false, system = false, photo }) {
  // Drain this frame's engine samples even with the effect switched off.
  uniforms.launchPower.value = resolveEmitter(uniforms.emitter.value);
  uniforms.strength.value = (photo?.bloom ?? (system ? 0 : amount.valueAsNumber)) / 100;
  if (!antialias.checked && !uniforms.strength.value) return;
  profile?.phase("Frame copy", true);
  const { x, y } = renderer.getDrawingBufferSize(size);
  if (!x || !y) return;
  if (!effectsSize.equals(size)) {
    effectsSize.copy(size);
    fxaa.setSize(x, y);
    combined.setSize(x, y);
    const w = Math.ceil(x / 4),
      h = Math.ceil(y / 4);
    highlights.setSize(w, h);
    glare.setSize(w, h);
    uniforms.stepUV.value.set(1 / w, 1 / h);
  }
  // Smooth the image before adding diffuse glare. Both passes sample the
  // same original pixels so FXAA cannot dim the highlights feeding bloom.
  captureFrame(renderer);
  if (!uniforms.strength.value) {
    profile?.phase("FXAA", true);
    fxaa.render(renderer, null, { texture: source.value });
    return;
  }
  profile?.phase("Bloom extract", true);
  uniforms.solar.value = solar;
  renderer.setRenderTarget(highlights);
  renderer.render(extract, camera);
  profile?.phase("Bloom blur", true);
  renderer.setRenderTarget(glare);
  renderer.render(blur, camera);
  profile?.phase(antialias.checked ? "FXAA + bloom" : "Bloom composite", true);
  if (antialias.checked) combined.render(renderer, null, { texture: source.value });
  else {
    renderer.setRenderTarget(null);
    renderer.render(composite, camera);
  }
}
