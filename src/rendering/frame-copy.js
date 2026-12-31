import * as T from "three";
import { heat } from "../shaders/engine-exhaust.js";

// Refraction and post-processing sample the same display-referred pixels at
// different points in the frame. Keep one allocation at canvas resolution.
const copy = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
export const frameCopy = { value: copy.texture };
const size = new T.Vector2();
const origin = new T.Vector2();
const projection = new T.Matrix4();
const corner = new T.Vector4();
const bounds = new T.Box2();
let heatFrame = -1;

// Match the two end caps in jetVertex. A projected cone is contained by the
// convex hull of the eight corners as long as all are in front of the eye.
function expandHeatBounds(mesh, camera) {
  const { extent, nozzle, spread, strength } = mesh.material.uniforms;
  projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    .multiply(mesh.matrixWorld);
  let left = Infinity, bottom = Infinity, right = -Infinity, top = -Infinity;
  let nearest = Infinity, farthest = -Infinity;
  for (let i = 0; i < 8; i++) {
    const h = i & 4 ? extent.value : 0;
    const r = nozzle.value * 1.55 + h * spread.value;
    corner.set(i & 1 ? r : -r, -h, i & 2 ? r : -r, 1).applyMatrix4(projection);
    nearest = Math.min(nearest, corner.w);
    farthest = Math.max(farthest, corner.w);
    if (corner.w <= 0) continue;
    const x = (.5 + .5 * corner.x / corner.w) * size.x;
    const y = (.5 + .5 * corner.y / corner.w) * size.y;
    left = Math.min(left, x);
    bottom = Math.min(bottom, y);
    right = Math.max(right, x);
    top = Math.max(top, y);
  }
  if (farthest <= 0) return;
  if (nearest <= 0) {
    bounds.min.set(0, 0);
    bounds.max.copy(size);
    return;
  }
  if (left >= size.x || bottom >= size.y || right <= 0 || top <= 0) return;
  // Use the closest corner for the maximum possible refraction. Leave a
  // small margin for differences between CPU and shader precision.
  const angularSize = 1.01 * nozzle.value * camera.projectionMatrix.elements[5] / nearest;
  if (angularSize <= heat.cutoff) return;
  const amplitude = heat.amplitude * size.y * T.MathUtils.smoothstep(angularSize, heat.cutoff, heat.full);
  // Each turbulence channel lies in [-.5,.5]. Include both octaves and
  // guard the bilinear footprint and multisample coverage at the edges.
  const pad = 2 + amplitude * .5 * (1 + heat.fine) * strength.value;
  bounds.min.x = Math.min(bounds.min.x, left - pad);
  bounds.min.y = Math.min(bounds.min.y, bottom - pad);
  bounds.max.x = Math.max(bounds.max.x, right + pad);
  bounds.max.y = Math.max(bounds.max.y, top + pad);
}

// The source and destination rectangles match, including on MSAA canvases.
// Keep canvas coordinates in the shader and avoid reallocating on every zoom.
function blit(renderer, x, y, right, top, depth = false) {
  copy.setSize(size.x, size.y);
  const gl = renderer.getContext();
  renderer.setRenderTarget(copy);
  try {
    // Three binds both sides. Read from the canvas while writing to copy.
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    const mask = gl.COLOR_BUFFER_BIT | (depth ? gl.DEPTH_BUFFER_BIT : 0);
    gl.blitFramebuffer(x, y, right, top, x, y, right, top, mask, gl.NEAREST);
  } finally {
    renderer.setRenderTarget(null);
  }
}

// Only Photo mode needs the depth attachment. Keep the same colour texture
// and skip copying depth for the intermediate heat and bloom snapshots.
export function setFrameDepth(texture) {
  if (copy.depthTexture === texture) return;
  copy.dispose();
  copy.depthTexture = texture;
  copy.depthBuffer = copy.stencilBuffer = !!texture;
}

export function captureFrame(renderer, depth = false) {
  renderer.getDrawingBufferSize(size);
  blit(renderer, 0, 0, size.x, size.y, depth);
}

// Capture every live cluster before drawing the first one. Overlapping
// Falcon Heavy plumes must all refract the same undistorted background.
export function captureForHeat(renderer, camera, volumes) {
  if (heatFrame === renderer.info.render.frame) return;
  heatFrame = renderer.info.render.frame;
  renderer.getDrawingBufferSize(size);
  bounds.makeEmpty();
  for (const mesh of volumes) {
    if (mesh.visible) expandHeatBounds(mesh, camera);
  }
  if (bounds.isEmpty()) return;
  bounds.min.floor().max(origin);
  bounds.max.ceil().min(size);
  blit(renderer, bounds.min.x, bounds.min.y, bounds.max.x, bounds.max.y);
}
