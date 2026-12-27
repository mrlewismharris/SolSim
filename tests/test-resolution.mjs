import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";

const server = await createServer({ server: { port: 0 } });
await server.listen();
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({
    viewport: { width: 480, height: 270 },
    deviceScaleFactor: 1.5,
  });
  const errors = [];
  page.on("pageerror", e => { console.error(e.stack); errors.push(e.message); });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "hardwareConcurrency", { value: 8 });
    Object.defineProperty(navigator, "deviceMemory", { value: 4 });
  });
  await page.goto(server.resolvedUrls.local[0]);
  const sizes = () => page.evaluate(() =>
    ["space", "scaledSpace"].map(id => {
      const c = document.getElementById(id);
      return [c.width, c.height, c.clientWidth, c.clientHeight];
    }));
  await page.waitForFunction(() => document.querySelector("#renderInfo").textContent);
  const low = page.locator("#lowQuality");
  const checkLow = async () => {
    assert.equal(await low.isChecked(), true);
    assert.equal(await page.locator("#resolution").inputValue(), "75");
    assert.equal(await page.locator("#stretchFilter").inputValue(), "low");
    assert.equal(await page.locator("#bloomAmount").inputValue(), "0");
    assert.equal(await page.evaluate(() =>
      ["lowCloud", "midCloud", "highCloud", "aurora", "rayleigh", "cloudShadows", "lightning", "windDrift", "fxaa",
        "resolution", "stretchFilter", "bloomAmount", "lowOpacity", "midOpacity", "highOpacity"]
        .every(id => {
          const c = document.getElementById(id);
          return c.disabled && !c.checked && (c.labels[0] ?? c).closest(".settingRow").querySelector(".resetSetting").disabled;
        }) && !document.querySelector("#resolutionPresets button:enabled")), true);
  };
  const rayleigh = page.locator("#rayleigh");
  await checkLow();
  assert.deepEqual((await sizes())[0], [540, 304, 480, 270]);
  await low.evaluate(el => el.click());
  assert.deepEqual((await sizes())[0], [720, 405, 480, 270]);
  assert.ok(await rayleigh.isChecked());
  await rayleigh.evaluate(el => el.click());
  await page.evaluate(() => document.querySelector("#viewBtn").click());
  const filter = page.locator("#stretchFilter");
  assert.equal(await filter.isDisabled(), true);
  // Exercise large buffers in one task to avoid rendering every size in software.
  const report = await page.evaluate(() => {
    const select = (id, value) => {
      const input = document.getElementById(id);
      input.value = value;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    };
    const source = document.querySelector("#space");
    const output = document.querySelector("#scaledSpace");
    const slider = document.querySelector("#resolution");
    const stops = Array.from(slider.list.options, o => {
      slider.value = o.value;
      slider.dispatchEvent(new Event("input"));
      return document.querySelector("#renderInfo").textContent.split(" · ")[0];
    });
    const sizes = [3840, 2560, 1920, 1280].map(width => {
      document.querySelector(`#resolutionPresets [data-width="${width}"]`).click();
      return [source.width, source.height];
    });
    select("resolution", 80);
    sizes.push([source.width, source.height]);
    select("resolution", 120);
    const modes = ["low", "medium", "high", "nearest"].map(mode => {
      select("stretchFilter", mode);
      const ctx = output.getContext("2d");
      return ctx.imageSmoothingEnabled ? ctx.imageSmoothingQuality : "nearest";
    });
    return { sizes, modes, stops };
  });
  assert.deepEqual(report.stops, ["1280 × 720", "1920 × 1080", "2560 × 1440", "3840 × 2160", "7680 × 4320", "720 × 405"]);
  assert.deepEqual(report.sizes, [[3840, 2160], [2560, 1440], [1920, 1080], [1280, 720], [576, 324]]);
  assert.deepEqual(report.modes, ["low", "medium", "high", "nearest"]);
  assert.deepEqual(await sizes(), [[864, 486, 480, 270], [720, 405, 480, 270]]);
  await page.waitForFunction(() => {
    const c = document.querySelector("#scaledSpace");
    return c.getContext("2d").getImageData(0, 0, c.width, c.height).data
      .some((v, i) => i % 4 !== 3 && v > 30);
  });
  await page.setViewportSize({ width: 400, height: 300 });
  await page.waitForFunction(() => document.querySelector("#space").height === 540);
  assert.deepEqual(await sizes(), [[720, 540, 400, 300], [600, 450, 400, 300]]);
  await low.evaluate(el => el.click());
  await checkLow();
  assert.deepEqual((await sizes())[0], [450, 338, 400, 300]);
  await low.evaluate(el => el.click());
  assert.equal(await filter.inputValue(), "nearest");
  assert.equal(await page.locator("#aurora").isChecked(), true);
  assert.equal(await rayleigh.isChecked(), false);
  assert.equal(await page.locator("#lowOpacity").isEnabled(), true);
  assert.deepEqual((await sizes())[0], [720, 540, 400, 300]);
  await page.reload();
  await page.waitForFunction(() => document.querySelector("#space").width === 720);
  assert.equal(await filter.inputValue(), "nearest");
  await page.evaluate(() => document.querySelector("#viewBtn").click());
  assert.equal(await rayleigh.isChecked(), false);
  await page.evaluate(() => document.querySelector('#viewMenu [title="Reset Rayleigh scattering to default"]').click());
  assert.ok(await rayleigh.isChecked());
  await page.evaluate(() => document.querySelector('#viewMenu [title="Reset 3D resolution to default"]').click());
  assert.deepEqual((await sizes())[0], [600, 450, 400, 300]);
  assert.equal(await page.locator("#scaledSpace").isHidden(), true);
  assert.deepEqual(errors, []);
  console.log("Low quality detection, overrides, resolution, filters, resize, persistence and reset passed");
} finally {
  await browser.close();
  await server.close();
}
