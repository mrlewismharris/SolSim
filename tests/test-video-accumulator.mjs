import assert from "node:assert/strict";
import { chromium } from "playwright";
import { build } from "vite";

// Bundle the renderer and accumulator together without loading the simulator.
const entry = "src/rendering/video-accumulator.js";
const [bundle] = await build({
  logLevel: "error",
  plugins: [{
    name: "export-test-renderer",
    transform(code, id) {
      if (id.endsWith(entry)) return code + '\nexport { WebGLRenderer } from "three";';
    },
  }],
  build: { write: false, lib: { entry, name: "video", formats: ["iife"] } },
});

const browser = await chromium.launch({
  args: process.platform === "darwin"
    ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("console", message => {
    if (message.type() === "error" || /GL_INVALID/.test(message.text())) errors.push(message.text());
  });
  await page.addScriptTag({ content: bundle.output[0].code });
  const result = await page.evaluate(async () => {
    const renderer = new video.WebGLRenderer({ antialias: true, stencil: true });
    renderer.autoClear = false;
    renderer.setSize(32, 16);
    const gl = renderer.getContext();
    const accumulator = video.createVideoAccumulator(renderer, 16);
    function read(x) {
      const rgba = new Uint8Array(4);
      gl.readPixels(x, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
      return Array.from(rgba);
    }
    function clear(r, g, b) {
      gl.clearColor(r, g, b, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    // A moving edge covers each side for a different fraction of exposure.
    for (let i = 0; i < 4; i++) {
      clear(0, 0, 0);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, 0, i * 8, 16);
      clear(1, 1, 1);
      gl.disable(gl.SCISSOR_TEST);
      accumulator.add(i === 0);
      // A task break can discard the default backbuffer between samples.
      await new Promise(requestAnimationFrame);
    }
    accumulator.resolve();
    const edge = [4, 12, 20, 28].map(x => read(x)[0]);
    clear(1, 0, 0);
    accumulator.add();
    clear(0, 0, 1);
    accumulator.add(true);
    clear(0, 1, 0);
    accumulator.add();
    accumulator.resolve();
    const cut = read(8);
    // Check that a static midtone survives a new exposure unchanged.
    for (let i = 0; i < 16; i++) {
      clear(.25, .5, .75);
      accumulator.add();
    }
    accumulator.resolve();
    const still = read(8);
    accumulator.dispose();
    // Exercise the bounded FP16 reduction even on a desktop with FP32 blending.
    const extended = [];
    const has = renderer.extensions.has;
    for (const fallback of [false, true]) {
      if (fallback) renderer.extensions.has = name => name !== "EXT_float_blend" && has(name);
      for (const n of [64, 128, 1024]) {
        const high = video.createVideoAccumulator(renderer, n);
        clear(24 / 255, 68 / 255, 128 / 255);
        for (let i = 0; i < n; i++) high.add();
        high.resolve();
        extended.push(read(8));
        // An interrupted block and all completed blocks before a cut
        // must be discarded, even if the next shot is only partly exposed.
        clear(1, 0, 0);
        for (let i = 0; i < 35; i++) high.add();
        clear(24 / 255, 68 / 255, 128 / 255);
        for (let i = 0; i < 37; i++) high.add(i === 0);
        high.resolve();
        extended.push(read(8));
        high.dispose();
      }
    }
    renderer.extensions.has = has;
    const unsupported = { extensions: { has: () => false } };
    let message;
    try { video.createVideoAccumulator(unsupported); } catch (error) { message = error.message; }
    return {
      edge, cut, still, extended, message, textures: renderer.info.memory.textures,
      restored: !renderer.autoClear && renderer.getRenderTarget() === null, error: gl.getError(),
    };
  });
  assert.deepEqual(errors, []);
  assert.equal(result.error, 0);
  // Linear coverage 75%, 50%, 25%, 0% converted to sRGB.
  function matches(actual, expected) {
    assert.ok(expected.every((v, i) => Math.abs(v - actual[i]) <= 1), actual + " vs " + expected);
  }
  matches(result.edge, [225, 188, 137, 0]);
  matches(result.cut, [0, 188, 188, 255]);
  matches(result.still, [64, 128, 191, 255]);
  for (const color of result.extended) matches(color, [24, 68, 128, 255]);
  assert.equal(result.textures, 1, "only the shared frame copy remains");
  assert.ok(result.restored);
  assert.match(result.message, /supersampling and motion blur/);
  console.log("Linear-light accumulation, cut reset and resource cleanup passed");
} finally {
  await browser.close();
}
