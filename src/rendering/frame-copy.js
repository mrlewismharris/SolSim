import * as T from "three";

// Heat refraction and post-processing run in sequence on the same canvas.
// Reuse one full-resolution texture, refreshing it after the jets are drawn.
export const frameCopy = { value: null };
const size = new T.Vector2();
let heatFrame = -1;

export function captureFrame(renderer) {
  const { x, y } = renderer.getDrawingBufferSize(size);
  const image = frameCopy.value?.image;
  if (image?.width !== x || image.height !== y) {
    frameCopy.value?.dispose();
    const texture = new T.FramebufferTexture(x, y);
    texture.minFilter = texture.magFilter = T.LinearFilter;
    frameCopy.value = texture;
  }
  renderer.copyFramebufferToTexture(frameCopy.value);
}

// All three Falcon Heavy cores must refract the same undistorted image.
export function captureForHeat(renderer) {
  if (heatFrame === renderer.info.render.frame) return;
  heatFrame = renderer.info.render.frame;
  captureFrame(renderer);
}
