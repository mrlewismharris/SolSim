import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({
  args: process.platform === "darwin"
    ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/api/tle", route => route.fulfill({ path: "data/fallback.txt" }));
  await page.route(/^https:/, route => route.abort());
  await page.addInitScript(() => {
    window.showSaveFilePicker = undefined;
    localStorage.setItem("orbit-panels", JSON.stringify({ lowQuality: true }));
    // Read the same two corners on the transparent editor layer and the
    // final composited video. Saturated magenta stands out against the ISS.
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 360;
    const ctx = canvas.getContext("2d", { alpha: false, willReadFrequently: true });
    window.ink = source => {
      ctx.clearRect(0, 0, 640, 360);
      ctx.drawImage(source, 0, 0);
      const { data } = ctx.getImageData(0, 0, 640, 360);
      let left = 0, right = 0, xMin = 640, xMax = 0, yMin = 360, yMax = 0;
      for (let i = 0; i < data.length; i += 4) {
        const magenta = Math.min(data[i], data[i + 2]) - data[i + 1];
        if (magenta < 50) continue;
        const x = (i / 4) % 640, y = Math.floor(i / 4 / 640);
        if (x < 320 && y < 180) left += magenta;
        if (x >= 320 && y >= 180) right += magenta;
        xMin = Math.min(xMin, x);
        xMax = Math.max(xMax, x);
        yMin = Math.min(yMin, y);
        yMax = Math.max(yMax, y);
      }
      return { left, right, xMin, xMax, yMin, yMax };
    };
    window.framesSeen = [];
    const encode = VideoEncoder.prototype.encode;
    VideoEncoder.prototype.encode = function (frame, options) {
      window.framesSeen.push(window.ink(frame));
      return encode.call(this, frame, options);
    };
  });

  await page.goto(process.env.ORBIT_URL || "http://127.0.0.1:8080");
  await page.waitForSelector("#loading", { state: "detached" });
  await page.click("#menuBtn");
  await page.click("#openCinematic");
  await page.selectOption("#cinematicBehavior", "advanced");
  await page.selectOption("#cinematicSize", "custom");
  await page.fill("#cinematicWidth", "640");
  await page.fill("#cinematicHeight", "360");
  await page.fill("#cinematicFps", "4");
  await page.selectOption("#cinematicFormat", "webm");
  await page.click("#cinematicSampling summary");
  await page.selectOption("#cinematicTemporal", "2");

  // Freeze scene time. Captions still follow each shot's output seconds.
  await page.click("#addTime");
  await page.selectOption("#timeOperation", "pause");
  const selected = page.locator(".cameraSegment.selected");
  const field = name => selected.locator(`[data-overlay="${name}"]`);
  async function addShot(corner) {
    await page.click("#addShot");
    await page.fill("#shotDuration", corner ? "2" : "0.5");
    if (!corner) return;
    await selected.locator(".shotOverlay > summary").click();
    assert.ok(await field("size").isDisabled());
    if (corner === "top-left") {
      await field("text").pressSequentially("One shot");
      await page.keyboard.press("Enter");
      await field("text").pressSequentially("Two lines");
      assert.equal(await field("text").inputValue(), "One shot\nTwo lines");
    } else await field("text").fill("Next shot");
    await field("corner").selectOption(corner);
    await field("size").fill("36");
    await field("color").fill("#ff00ff");
    await field("x").fill("40");
    await field("y").fill("24");
  }
  await addShot("top-left");
  await field("font").selectOption("mono");
  await field("style").selectOption("bold-italic");
  await field("x").fill("600");
  assert.ok(await page.isDisabled("#previewShot"));
  assert.match(await page.textContent("#cinematicStatus"), /exceeds/);
  await field("x").fill("40");
  for (const [key, value] of Object.entries({ start: "0.25", duration: "1.5", fadeIn: "0.5", fadeOut: "0.5" }))
    await field(key).fill(value);
  await addShot("bottom-right");
  await field("fadeIn").fill("0");
  await field("fadeOut").fill("0");
  await addShot();
  await page.click("#cinematicPresets summary");
  await page.fill("#presetName", "Captions");
  await page.click("#saveScene");
  await page.locator("#presetInfo").filter({ hasText: "Saved" }).waitFor();
  await page.keyboard.press("Escape");
  await page.locator(".cameraSegment .segmentTitle").first().click();
  await field("text").fill("Changed");
  await page.click("#cinematicPresets summary");
  page.once("dialog", dialog => dialog.accept());
  await page.click("#loadPreset");
  assert.equal(await field("text").inputValue(), "One shot\nTwo lines");
  assert.equal(await field("font").inputValue(), "mono");
  assert.equal(await field("style").inputValue(), "bold-italic");

  async function seek(control, seconds, expected) {
    await page.fill(control, String(seconds));
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const ink = await page.locator("#cinematicOverlay").evaluate(canvas =>
      canvas.checkVisibility() && window.ink(canvas));
    assert.deepEqual([ink.left > 10000, ink.right > 10000], expected, control + " at " + seconds);
  }
  const first = [true, false], second = [false, true], blank = [false, false];
  await seek("#shotScrub", 1, first);
  assert.deepEqual(await page.locator("#cinematicOverlay").evaluate(c => [c.width, c.height]), [640, 360]);
  await seek("#shotScrub", 2, second);
  await page.click("#placeCamera");
  await page.waitForSelector("#cinematicOverlay", { state: "hidden" });
  await page.keyboard.press("Escape");
  await page.waitForSelector("#cinematicOverlay");
  await page.click("#previewShot");
  await page.click("#pausePreview");
  await seek("#previewScrub", 1, second);
  assert.equal(await page.textContent("#previewScope"), "Shot 2");
  await page.click("#stopPreview");
  await page.click("#previewCinematic");
  await page.click("#pausePreview");
  await seek("#previewScrub", 4, blank);
  await seek("#previewScrub", 2, second);
  await seek("#previewScrub", 1, first);
  await seek("#previewScrub", .5, first);
  assert.equal(await page.locator("#cinematicOverlay").evaluate(c => +getComputedStyle(c).opacity), .5);
  await seek("#previewScrub", 0, blank);
  await page.click("#stopPreview");
  assert.deepEqual(await page.evaluate(() => window.framesSeen), []);

  const download = page.waitForEvent("download");
  await page.click("#startCinematic");
  await download;
  const frames = await page.evaluate(() => window.framesSeen);
  assert.equal(frames.length, 18);
  const { left: full, xMin, yMin, yMax } = frames[4];
  assert.ok(full > 10000 && frames[8].right > 10000);
  assert.ok(Math.abs(xMin - 40) < 3 && Math.abs(yMin - 24) < 3 && yMax - yMin > 50);
  assert.ok(Math.abs(frames[8].xMax - 599) < 3 && Math.abs(frames[8].yMax - 335) < 3);
  for (const [i, { left, right }] of frames.entries()) {
    const opacity = [0, 0, .5, 1, 1, 1, .5, 0][i] ?? 0;
    assert.ok(Math.abs(left / full - opacity) < .1, "fade on frame " + i);
    assert.equal(right > 10000, i >= 8 && i < 16, "second caption on frame " + i);
  }
  assert.deepEqual(errors, []);
  console.log("Cinematic multiline text, presets, preview, fades and encoded cuts passed");
} finally {
  await browser.close();
}
