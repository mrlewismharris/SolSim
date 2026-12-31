import * as T from "three";
import { captureFrame, frameCopy } from "./frame-copy.js";

export function supportsAccumulation(renderer) {
  return renderer.extensions.has("EXT_color_buffer_float") ||
    renderer.extensions.has("EXT_color_buffer_half_float");
}

// Summing hundreds of contributions directly in FP16 can darken midtones.
// For longer exposures use FP32, or reduce blocks of 32 into a second FP16
// buffer. Both paths need at most 16 bytes per pixel for accumulation.
const blockSize = 32;
export function createVideoAccumulator(renderer, samples) {
  if (!supportsAccumulation(renderer))
    throw new Error("This GPU can’t combine samples. Turn off supersampling and motion blur.");

  const gl = renderer.getContext();
  const wide = samples > blockSize && renderer.extensions.has("EXT_color_buffer_float") &&
    renderer.extensions.has("EXT_float_blend");
  const sum = new T.WebGLRenderTarget(gl.drawingBufferWidth, gl.drawingBufferHeight, {
    type: wide ? T.FloatType : T.HalfFloatType,
    depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter,
  });
  const block = samples > blockSize && !wide ? sum.clone() : null;
  try {
    for (const target of block ? [block, sum] : [sum]) {
      renderer.setRenderTarget(target);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
        throw new Error("Couldn’t allocate the sample buffer. Try a smaller resolution.");
    }
  } catch (error) {
    block?.dispose();
    sum.dispose();
    throw error;
  } finally {
    renderer.setRenderTarget(null);
  }

  const camera = new T.Camera();
  const plane = new T.PlaneGeometry(2, 2);
  function pass(uniforms, fragmentShader) {
    const mesh = new T.Mesh(plane, new T.ShaderMaterial({
      uniforms, fragmentShader, depthTest: false, depthWrite: false,
      vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
    }));
    mesh.frustumCulled = false;
    return mesh;
  }
  // frameCopy holds display-referred sRGB bytes. Integrate in linear light
  // so a bright object traversing a dark background retains its energy.
  const sample = pass({ source: frameCopy }, `
    uniform sampler2D source;
    void main() {
      vec3 color = texelFetch(source, ivec2(gl_FragCoord.xy), 0).rgb;
      gl_FragColor = sRGBTransferEOTF(vec4(color, 1.));
    }
  `);
  const combine = block && pass({ source: { value: block.texture } }, `
    uniform highp sampler2D source;
    void main() {
      gl_FragColor = vec4(texelFetch(source, ivec2(gl_FragCoord.xy), 0).rgb, 1.);
    }
  `);
  const weight = { value: 1 };
  const output = pass({ source: { value: sum.texture }, weight }, `
    uniform highp sampler2D source;
    uniform float weight;
    void main() {
      vec3 color = texelFetch(source, ivec2(gl_FragCoord.xy), 0).rgb;
      gl_FragColor = sRGBTransferOETF(vec4(color * weight, 1.));
    }
  `);

  function write(mesh, target, add) {
    // Overwrite on the first sample, including after a camera cut.
    mesh.material.blending = add ? T.AdditiveBlending : T.NoBlending;
    const autoClear = renderer.autoClear;
    try {
      renderer.autoClear = false;
      renderer.setRenderTarget(target);
      renderer.render(mesh, camera);
    } finally {
      renderer.setRenderTarget(null);
      renderer.autoClear = autoClear;
    }
  }
  // WebGL draws are queued. Limit outstanding work to a small batch so a
  // long shutter does not stall input until hundreds of draws finish.
  const batchSize = Math.min(16, Math.ceil(8_000_000 / (sum.width * sum.height)));
  let count = 0;
  return {
    batchSize,
    async waitForGpu(signal) {
      const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!fence) throw new Error("Couldn’t synchronise the video render.");
      try {
        gl.flush();
        let status;
        do {
          await new Promise(resolve => setTimeout(resolve, 4));
          signal.throwIfAborted();
          status = gl.clientWaitSync(fence, 0, 0);
        } while (status === gl.TIMEOUT_EXPIRED);
        if (status === gl.WAIT_FAILED) throw new Error("The GPU couldn’t finish the video sample.");
      } finally {
        gl.deleteSync(fence);
      }
    },
    add(reset = false) {
      captureFrame(renderer);
      if (reset) count = 0;
      write(sample, block ?? sum, block ? count % blockSize !== 0 : count > 0);
      count++;
      if (block && count % blockSize === 0) write(combine, sum, count > blockSize);
    },
    resolve() {
      if (!count) throw new Error("No samples to combine.");
      if (block && count % blockSize) write(combine, sum, count > blockSize);
      weight.value = 1 / count;
      renderer.render(output, camera);
      count = 0;
    },
    dispose() {
      sum.dispose();
      block?.dispose();
      combine?.material.dispose();
      sample.material.dispose();
      output.material.dispose();
      plane.dispose();
    },
  };
}
