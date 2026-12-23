import assert from "node:assert/strict";
import { chromium } from "playwright";
import { PNG } from "pngjs";
import { stormCells, flashesAt, flashLight, boltPath } from "../src/earth/lightning-model.mjs";

// Deep overcast across a tropical strip, half sea, half land.
const layers = [0, 1, 2].map(() => ({ cover: new Float32Array(360 * 181) }));
const clouds = new Uint8Array(720 * 360 * 4);
const water = new Uint8Array(clouds.length);
for (let y = 170; y < 190; y++) {
  clouds.fill(255, y * 720 * 4, (y + 1) * 720 * 4);
  water.fill(255, y * 720 * 4, (y * 720 + 360) * 4);
}
layers[0].cover.fill(100);
assert.equal(stormCells(layers, clouds, water).length, 0, "low stratus");
layers[1].cover.fill(100);
layers[2].cover.fill(100);
const cells = stormCells(layers, clouds, water);
assert.ok(cells.every((c) => Math.abs(c.lat) < 5));
assert.deepEqual(flashesAt(cells, 1234), flashesAt(cells, 1234));
let land = 0, ocean = 0, strikes = 0;
for (let second = 0; second < 3600; second++) {
  for (const event of flashesAt(cells, second)) {
    if (event.ground) strikes++;
    if (event.lon > 0) land++;
    else ocean++;
  }
}
assert.ok(Math.abs((land + ocean) / 3600 - 44) < 1);
assert.ok(Math.abs(land / (land + ocean) - .9) < .015);
assert.ok(Math.abs(strikes / (land + ocean) - .22) < .01);
const path = boltPath(1234);
assert.deepEqual(path, boltPath(1234));
assert.notDeepEqual(path, boltPath(5678));
assert.equal(path.length, 111);
assert.ok(path.every((p) => p.z >= 0));
assert.deepEqual(path[64], { x: 0, y: 0, z: 0, power: 1 });
const pulse = { start: 0, strokes: 2, interval: .08, power: 1 };
assert.equal(flashLight(pulse, -.1), 0);
assert.ok(flashLight(pulse, .09) > flashLight(pulse, .07));
assert.equal(flashLight(pulse, .25), 0);

const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 880, height: 540 },
    reducedMotion: "no-preference",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (/GL_INVALID|Shader Error/.test(m.text())) errors.push(m.text());
  });
  await page.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  await page.route("**/clouds.jpg", (r) => r.abort());
  await page.route("https://noaa-gfs-bdp-pds.s3.amazonaws.com/**", (r) => r.abort());
  await page.goto(process.env.ORBIT_URL || "http://127.0.0.1:8081");
  await page.waitForSelector("#loading", { state: "detached" });
  // Face a known storm in the bundled weather over southeast Brazil.
  await page.click("[data-mode=ground]");
  await page.click("#location");
  await page.fill("#lat", "-19.388");
  await page.fill("#lon", "-43.22");
  await page.press("#lon", "Enter");
  await page.click("#dateBtn");
  await page.fill("#when", "2026-12-21T23:21:01");
  await page.click("#timeForm button");
  const toggle = page.getByLabel("Lightning flashes");
  async function capture(on) {
    await page.keyboard.press("s");
    await toggle.setChecked(on);
    await page.keyboard.press("s");
    await page.waitForTimeout(500);
    return PNG.sync.read(await page.screenshot({
      clip: { x: 170, y: 110, width: 540, height: 210 },
    })).data;
  }
  const on = await capture(true);
  const off = await capture(false);
  let lit = 0;
  const brightRows = new Set();
  for (let i = 2; i < on.length; i += 4) {
    if (on[i] > off[i] + 10) lit++;
    if (on[i] > off[i] + 150) brightRows.add(Math.floor(i / (540 * 4)));
  }
  assert.ok(lit > 1000, "clouds light up during a flash");
  assert.ok(brightRows.size > 30, "bright channel extends beneath the cloud");
  await page.reload();
  await page.keyboard.press("s");
  assert.equal(await toggle.isChecked(), false);
  await page.click("#restore");
  assert.equal(await toggle.isChecked(), true);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
