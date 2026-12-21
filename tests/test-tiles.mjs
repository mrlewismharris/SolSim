import { chromium } from "playwright";
import { PNG } from "pngjs";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";

const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("503"))
      errors.push(m.text());
  });
  // Capture a small patch of the rendered surface before the WebGL buffer clears.
  await page.addInitScript(() => {
    // Measure the synthetic terrain colours without cloud cover or shadows
    // attenuating the red/green signal as the pixel footprint changes.
    localStorage.setItem("orbit-panels", JSON.stringify({
      lowCloud: false, midCloud: false, highCloud: false,
    }));
    window.samples = [];
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) =>
      request((t) => {
        cb(t);
        if (!window.record) return;
        const gl = document.querySelector("#space").getContext("webgl2");
        const pixels = new Uint8Array(16 * 16 * 4);
        gl.readPixels(
          472,
          window.sampleY ?? 292,
          16,
          16,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          pixels,
        );
        let total = 0;
        for (let i = 0; i < pixels.length; i += 4)
          total += pixels[i] - pixels[i + 1];
        window.samples.push(total / 256);
      });
  });
  const tile = (red, green) => {
    const img = new PNG({ width: 512, height: 512 });
    for (let i = 0; i < img.data.length; i += 4)
      img.data.set([red, green, 45, 255], i);
    return PNG.sync.write(img);
  };
  const low = tile(35, 180),
    high = tile(180, 35);
  // MODIS encodes water in alpha. Keep the synthetic terrain on land.
  const landMask = PNG.sync.write(new PNG({ width: 512, height: 512, fill: true }));
  let fail = false,
    requests = 0;
  await page.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  await page.route("https://gibs.earthdata.nasa.gov/**", async (r) => {
    requests++;
    await delay(160);
    const detailed = r.request().url().includes("Landsat");
    await r.fulfill({
      status: fail ? 503 : 200,
      contentType: "image/png",
      headers: { "Access-Control-Allow-Origin": "*" },
      body: r.request().url().includes("MODIS_Water_Mask")
        ? landMask
        : detailed ? high : low,
    });
  });
  await page.goto(process.env.ORBIT_URL || "http://127.0.0.1:8080");
  await page.click("#dateBtn");
  await page.fill("#when", "2026-12-17T13:10:00");
  await page.click("#timeForm button");
  await page.click("[data-mode=bird]");
  await delay(2600);
  const start = () =>
    page.evaluate(() => {
      window.samples = [];
      window.record = true;
    });
  const stop = () =>
    page.evaluate(() => {
      window.record = false;
      return window.samples;
    });
  await page.locator("#fov").fill("100");
  await start();
  await delay(2600);
  const values = await stop();
  const range = values.at(-1) - values[0];
  const maxStep = Math.max(
    ...values.slice(1).map((v, i) => Math.abs(v - values[i])),
  );
  console.log({
    frames: values.length,
    range,
    maxStep,
    largestStep: maxStep / range,
  });
  assert.ok(
    range > 90 && maxStep / range < 0.23,
    "Expected a gradual change between tile levels",
  );
  const zoom = (level) => page.locator("#fov").fill(String(level));
  // A failed intermediate zoom must not erase previously available detail.
  const before = requests;
  fail = true;
  await zoom(60);
  await start();
  await delay(1700);
  const failed = await stop();
  assert.ok(
    requests > before && Math.min(...failed) > 60,
    "Previous level should survive failed replacements",
  );
  fail = false;
  // Reverse during a transition, then settle at the original zoom level.
  await zoom(20);
  await delay(230);
  await zoom(100);
  await delay(230);
  await zoom(20);
  await start();
  await delay(2000);
  const reversed = await stop();
  assert.ok(
    reversed.at(-1) < -60,
    "Stale requests must not overwrite the final zoom",
  );
  await page.click("[data-mode=third]");
  await page.evaluate(() => (window.sampleY = 92));
  await delay(2200);
  const initial = requests;
  await page.mouse.move(780, 300);
  await page.mouse.down();
  await page.mouse.move(160, 300, { steps: 12 });
  await page.mouse.move(700, 300, { steps: 10 });
  await page.mouse.move(100, 300, { steps: 10 });
  await page.mouse.up();
  await start();
  await delay(2300);
  const orbit = await stop();
  const step = Math.max(
    ...orbit.slice(1).map((v, i) => Math.abs(v - orbit[i])),
  );
  console.log({
    orbitRequests: requests - initial,
    orbitStep: step,
    final: orbit.at(-1),
  });
  assert.ok(
    requests > initial && orbit.at(-1) < -40 && step < 40,
    "Drag should settle smoothly on the requested terrain",
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
