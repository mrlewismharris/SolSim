import assert from "node:assert/strict";
import { chromium } from "playwright";
import { defaultInstruments, hasInstruments, instrumentRect, validInstruments } from "../src/camera/cinematic-instruments.mjs";

const defaults = defaultInstruments();
assert.ok(!hasInstruments(defaults) && validInstruments(defaults) && validInstruments(undefined));
for (const invalid of [{ scale: .49 }, { scale: Infinity }, { x: -1 }, { y: 1.1 }, { enabled: 1 }])
  assert.ok(!validInstruments({ ...defaults, clock: { ...defaults.clock, ...invalid } }));
for (const [width, height] of [[3840, 2160], [720, 1280], [800, 800]]) {
  for (const id of Object.keys(defaults)) {
    const r = instrumentRect(id, { x: 1, y: 1, scale: 2 }, width, height);
    assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.width === width && r.y + r.height === height);
  }
}

const browser = await chromium.launch({
  args: process.platform === "darwin"
    ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/api/tle", route => route.fulfill({ path: "data/fallback.txt" }));
  await page.route(/^https:/, route => route.abort());
  await page.addInitScript(() => {
    window.showSaveFilePicker = undefined;
    localStorage.setItem("orbit-panels", JSON.stringify({ lowQuality: true }));
    // Compare the bright, opaque lettering in each editor panel with the
    // same output pixels in the first resolved frame sent to WebCodecs.
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 360;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    window.reference = () => {
      const layer = document.getElementById("cinematicInstrumentsLayer");
      const frame = layer.getBoundingClientRect();
      return [...layer.querySelectorAll("canvas")].map(panel => {
        const box = panel.getBoundingClientRect();
        const x = Math.round((box.x - frame.x) * 640 / frame.width);
        const y = Math.round((box.y - frame.y) * 360 / frame.height);
        const { width, height } = panel;
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(panel, 0, 0);
        const { data } = ctx.getImageData(0, 0, width, height);
        const pixels = [];
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] >= 250 && data[i + 2] > 175)
            pixels.push([4 * (x + i / 4 % width + 640 * (y + Math.floor(i / 4 / width))), data[i + 2]]);
        }
        return { name: panel.dataset.instrument, pixels };
      });
    };
    window.clocks = [];
    const text = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (value, ...args) {
      if (this.canvas.width === 640 && this.canvas.height === 360 && /^\d\d:\d\d:\d\d\.\d{3}$/.test(value))
        window.clocks.push(value);
      return text.call(this, value, ...args);
    };
    const encode = VideoEncoder.prototype.encode;
    VideoEncoder.prototype.encode = function (frame, options) {
      if (!frame.timestamp) {
        ctx.drawImage(frame, 0, 0);
        const { data } = ctx.getImageData(0, 0, 640, 360);
        window.matches = window.expected.map(({ name, pixels }) => {
          const same = pixels.filter(([i, blue]) => Math.abs(data[i + 2] - blue) < 16).length;
          return { name, total: pixels.length, ratio: same / pixels.length };
        });
      }
      return encode.call(this, frame, options);
    };
  });
  await page.goto(process.env.ORBIT_URL || "http://127.0.0.1:8080");
  await page.waitForSelector("#loading", { state: "detached" });
  await page.click("#menuBtn");
  await page.click("#exploreMissions");
  await page.click('#missionList button[value="apollo11"]');
  await page.click("#standardLaunch");
  await page.click("#playReplay");
  await page.fill("#missionScrub", "5");
  await page.click("#menuBtn");
  await page.click("#openCinematic");
  await page.selectOption("#cinematicSize", "custom");
  await page.fill("#cinematicWidth", "640");
  await page.fill("#cinematicHeight", "360");
  await page.fill("#cinematicFps", "4");
  await page.selectOption("#cinematicFormat", "webm");
  await page.click("#cinematicSampling summary");
  await page.selectOption("#cinematicTemporal", "2");
  const layer = page.locator("#cinematicInstrumentsLayer");
  const clock = layer.locator('canvas[data-instrument="clock"]');
  const tick = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.ok(await layer.isHidden());
  await page.click("#cinematicInstruments summary");
  for (const id of Object.keys(defaults)) await page.check('input[data-instrument="' + id + '"]');
  await page.fill('input[data-scale="clock"]', "125");
  await tick();
  const box = await layer.boundingBox();
  assert.deepEqual(box, { x: 0, y: 220, width: 640, height: 360 });
  const start = await clock.boundingBox();
  assert.equal(start.width, 165);
  await page.mouse.move(start.x + 45, start.y + 12);
  await page.mouse.down();
  await page.mouse.move(245, 790, { steps: 4 });
  await page.mouse.up();
  await page.keyboard.press("Shift+ArrowRight");
  const moved = await clock.boundingBox();
  assert.ok(Math.abs(moved.x - 210) < 1 && moved.y + moved.height === box.y + box.height);
  await page.fill("#cinematicWidth", "360");
  await page.fill("#cinematicHeight", "640");
  await tick();
  const portrait = await layer.boundingBox();
  const resized = await clock.boundingBox();
  assert.ok(resized.x >= portrait.x && Math.abs(resized.y + resized.height - portrait.y - portrait.height) < 1);
  await page.fill("#cinematicHeight", "360");
  await page.fill("#cinematicWidth", "640");
  await page.selectOption("#cinematicBehavior", "advanced");
  await page.click("#addShot");
  // A different monitor rectangle scales the panels while the editor is open.
  await tick();
  const advanced = await clock.boundingBox();
  const preview = await layer.boundingBox();
  assert.ok(Math.abs((advanced.x - preview.x) / preview.width - (moved.x - box.x) / box.width) < .001);
  assert.ok(Math.abs(advanced.y + advanced.height - preview.y - preview.height) < 1);
  await page.click("#cinematicPresets summary");
  await page.fill("#presetName", "With instruments");
  await page.click("#saveScene");
  await page.locator("#presetInfo").filter({ hasText: "Saved" }).waitFor();
  await page.keyboard.press("Escape");
  await page.click("#resetInstruments");
  await page.uncheck('input[data-instrument="map"]');
  await tick();
  assert.notDeepEqual(await clock.boundingBox(), advanced);
  await page.click("#cinematicPresets summary");
  page.once("dialog", dialog => dialog.accept());
  await page.click("#loadPreset");
  await tick();
  assert.deepEqual(await clock.boundingBox(), advanced);
  assert.ok(await page.isChecked('input[data-instrument="map"]'));
  await page.click("#placeCamera");
  await layer.waitFor({ state: "hidden" });
  await page.keyboard.press("Escape");
  await layer.waitFor();
  await page.selectOption("#cinematicBehavior", "auto");
  await page.fill("#cinematicRate", "1");
  await page.fill("#cinematicDuration", "1");
  await tick();
  await page.evaluate(() => { window.expected = window.reference(); });
  await page.click("#previewCinematic");
  await page.click("#pausePreview");
  assert.ok(await layer.evaluate(el => el.inert));
  const readClock = () => clock.evaluate(c => c.toDataURL());
  await page.fill("#previewScrub", "0");
  await tick();
  const first = await readClock();
  await page.fill("#previewScrub", "0.75");
  await tick();
  assert.notEqual(await readClock(), first);
  await page.fill("#previewScrub", "0");
  await tick();
  assert.equal(await readClock(), first);
  await page.click("#stopPreview");
  await page.waitForSelector("#cinematicDrawer:not([inert])");
  assert.deepEqual(await clock.boundingBox(), moved);
  const download = page.waitForEvent("download");
  await page.click("#startCinematic");
  await download;
  const { clocks, matches } = await page.evaluate(() => ({ clocks: window.clocks, matches: window.matches }));
  assert.deepEqual(clocks, ["13:32:05.000", "13:32:05.250", "13:32:05.500", "13:32:05.750"]);
  for (const { name, total, ratio } of matches)
    assert.ok(total > 10 && ratio > .9, name + " pixel match " + ratio + " of " + total);
  await page.click("#closeCinematic");
  assert.ok(await layer.isHidden());
  assert.equal(await page.inputValue("#missionScrub"), "5");
  assert.deepEqual(errors, []);
  console.log("Cinematic panel positioning, scene presets, playback and encoded instruments passed");
} finally {
  await browser.close();
}
