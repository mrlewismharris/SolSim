import assert from "node:assert/strict";
import { BufferSource, EncodedPacketSink, Input, MP4, WEBM } from "mediabunny";
import { chromium } from "playwright";
import { build } from "vite";

// Exercise the real WebCodecs implementation without needing SolSim's server.
const [bundle] = await build({
  logLevel: "error",
  build: {
    write: false,
    lib: { entry: "src/rendering/video-export.js", name: "video", formats: ["iife"] },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const browser = await chromium.launch({
  args: process.platform === "darwin"
    ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
});
try {
  for (const direct of [true, false]) {
    const page = await browser.newPage();
    await page.route("http://localhost/", route => route.fulfill({
      contentType: "text/html", body: '<canvas width="320" height="180"></canvas>',
    }));
    await page.goto("http://localhost/");
    await page.evaluate(async direct => {
      // Substitute a real private sandbox file for the interactive save picker.
      const dir = await navigator.storage.getDirectory();
      const file = await dir.getFileHandle("video", { create: true });
      window.showSaveFilePicker = direct ? async () => file : undefined;
      let blob;
      HTMLAnchorElement.prototype.click = function () { blob = fetch(this.href).then(r => r.blob()); };
      window.readVideo = async () => {
        const data = direct ? await file.getFile() : await blob;
        return Array.from(new Uint8Array(await data.arrayBuffer()));
      };
      const canvas = document.querySelector("canvas");
      const gl = canvas.getContext("webgl2");
      window.render = async index => {
        // One deliberately slow frame takes longer than the entire output clip.
        if (index === 1) await new Promise(resolve => setTimeout(resolve, 250));
        gl.clearColor(index % 2, 1 - index % 2, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        return canvas;
      };
    }, direct);
    await page.addScriptTag({ content: bundle.output[0].code });
    const settings = { width: 320, height: 180, bitrate: 2000000, frames: 12, fps: 60 };
    for (const format of ["webm", "mp4"]) {
      const options = { ...settings, format, filename: "SolSim." + format };
      const supported = await page.evaluate(settings => video.supportsVideo(settings), options);
      if (!supported && format === "mp4") continue; // Some Chromium builds omit H.264.
      assert.ok(supported);
      const { result, progress, data } = await page.evaluate(async settings => {
        const progress = [];
        const result = await video.exportVideo({
          ...settings, signal: new AbortController().signal,
          renderFrame: render, onProgress: n => progress.push(n),
        });
        return { result, progress, data: await readVideo() };
      }, options);
      assert.equal(result, direct ? "saved" : "downloaded");
      assert.deepEqual(progress, Array.from({ length: options.frames }, (_, i) => i + 1));
      const input = new Input({ formats: [MP4, WEBM], source: new BufferSource(Uint8Array.from(data)) });
      const track = await input.getPrimaryVideoTrack();
      assert.equal(await track.getCodec(), format === "mp4" ? "avc" : "vp9");
      assert.equal(await track.getDisplayWidth(), settings.width);
      assert.equal(await track.getDisplayHeight(), settings.height);
      const times = [];
      for await (const packet of new EncodedPacketSink(track).packets()) times.push(packet.timestamp);
      assert.equal(times.length, settings.frames);
      // WebM timestamps use millisecond ticks. H.264 may reorder frames.
      times.sort((a, b) => a - b).forEach((time, i) => assert.ok(Math.abs(time - i / settings.fps) <= .001));
      assert.ok(Math.abs(await input.computeDuration() - settings.frames / settings.fps) <= .001);
      input.dispose();

      if (direct) {
        for (const cancel of [true, false]) {
          const failed = await page.evaluate(async ({ settings, cancel }) => {
            const controller = new AbortController();
            try {
              await video.exportVideo({
                ...settings, signal: controller.signal,
                renderFrame: index => {
                  if (!index) return render(index);
                  if (cancel) controller.abort();
                  else throw new Error("Lost WebGL context");
                  return document.querySelector("canvas");
                },
              });
            } catch (error) {
              return { name: error.name, data: await readVideo() };
            }
          }, { settings: options, cancel });
          assert.equal(failed.name, cancel ? "AbortError" : "Error");
          assert.deepEqual(failed.data, data, "incomplete exports must not replace the selected file");
        }
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
}
