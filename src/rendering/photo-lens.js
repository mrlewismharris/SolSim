import * as T from "three";
import { captureFrame, frameCopy, setFrameDepth } from "./frame-copy.js";
import fragmentShader from "../shaders/photo-lens.glsl?raw";

// Match the depth/stencil format of the canvas for WebGL2's multisample resolve.
const depth = new T.DepthTexture(1, 1, T.UnsignedInt248Type);
depth.format = T.DepthStencilFormat;
const pyramid = new T.WebGLRenderTarget(1, 1, {
  depthBuffer: false,
  generateMipmaps: true,
  minFilter: T.LinearMipmapLinearFilter,
});
const size = new T.Vector2();
const uniforms = {
  source: frameCopy,
  depthMap: { value: null },
  blurred: { value: null },
  focus: { value: new T.Vector2() },
  focusPower: { value: -1 },
  clip: { value: new T.Vector2() },
  orthographic: { value: false },
  rayMatrix: { value: new T.Matrix4() },
  earth: { value: new T.Vector4() },
  pixel: { value: new T.Vector2() },
  radius: { value: 0 },
  gain: { value: 1 },
};

const plane = new T.PlaneGeometry(2, 2);
function pass(defines) {
  const mesh = new T.Mesh(plane, new T.ShaderMaterial({
    defines, uniforms, fragmentShader,
    vertexShader: `varying vec2 st;
      void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}`,
    depthTest: false,
    depthWrite: false,
  }));
  mesh.frustumCulled = false;
  return mesh;
}
const prefilter = pass({ PREFILTER: 1 });
const composite = pass({});

export function renderPhotoLens(renderer, camera, { photo, eye, profile }) {
  const blur = !!photo?.dof;
  if (blur !== !!depth.renderTarget) {
    uniforms.depthMap.value = blur ? depth : null;
    uniforms.blurred.value = blur ? pyramid.texture : null;
    setFrameDepth(uniforms.depthMap.value);
    if (!blur) pyramid.dispose();
  }
  if (!blur && !photo?.exposure) return;
  profile?.phase("Photo lens", true);
  const { x, y } = renderer.getDrawingBufferSize(size);
  if (!x || !y) return;
  captureFrame(renderer, blur);
  uniforms.gain.value = 2 ** photo.exposure;
  uniforms.radius.value = 0;
  if (blur) {
    uniforms.focus.value.set(photo.focusX ?? .5, 1 - (photo.focusY ?? .5));
    uniforms.focusPower.value = photo.focusTarget ? photo.focusPower ?? -1 : -1;
    uniforms.orthographic.value = !!camera.isOrthographicCamera;
    uniforms.clip.value.set(camera.near, camera.far);
    uniforms.earth.value.set(0, 0, 0, 0);
    if (eye) {
      uniforms.rayMatrix.value.extractRotation(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
      uniforms.earth.value.set(eye.x, eye.y, eye.z, eye.lengthSq() - 6371 ** 2);
    }
    uniforms.pixel.value.set(1 / x, 1 / y);
    uniforms.radius.value = .018 * Math.min(x, y) * photo.dof / 100;
    pyramid.setSize(Math.ceil(x / 2), Math.ceil(y / 2));
    renderer.setRenderTarget(pyramid);
    renderer.render(prefilter, camera);
    renderer.setRenderTarget(null);
  }
  renderer.render(composite, camera);
}
