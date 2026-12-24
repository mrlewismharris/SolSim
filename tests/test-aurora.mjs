import { chromium } from "playwright";
import assert from "node:assert/strict";
import { PNG } from "pngjs";

const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 880, height: 540 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (/GL_INVALID|GLSL|SHADER|WebGL:/.test(m.text())) errors.push(m.text());
  });
  await p.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  await p.route("**/clouds.jpg", (r) => r.abort());
  await p.route("https://noaa-gfs-bdp-pds.s3.amazonaws.com/**", (r) =>
    r.abort(),
  );
  // Keep the three decks overcast for the foreground occlusion check.
  const grid = Buffer.alloc(360 * 181 * 6 * 3);
  for (let i = 4; i < grid.length; i += 6) grid.writeInt16LE(1000, i);
  await p.route("**/gfs-layers-*.bin", (r) => r.fulfill({ body: grid }));
  await p.goto(process.env.ORBIT_URL || "http://127.0.0.1:8081");
  await p.waitForSelector("#loading", { state: "detached" });
  await p.click("[data-mode=ground]");
  await p.click("#location");
  await p.fill("#lat", "64");
  await p.fill("#lon", "19");
  await p.press("#lon", "Enter");

  const toggle = p.getByLabel("Planetary auroras");
  await p.keyboard.press("s");
  assert.ok(await toggle.isChecked());
  const layers = await p.locator("#cloudLevels input[type=checkbox]").all();
  for (const layer of layers) await layer.uncheck();
  await p.keyboard.press("s");

  async function setTime(utc) {
    await p.click("#dateBtn");
    await p.fill("#when", utc);
    await p.click("#timeForm button");
  }
  async function sky(enabled) {
    if ((await toggle.isChecked()) !== enabled) {
      await p.keyboard.press("s");
      await toggle.setChecked(enabled);
      await p.keyboard.press("s");
    }
    await p.waitForTimeout(450);
    return PNG.sync.read(
      await p.screenshot({ clip: { x: 140, y: 95, width: 600, height: 255 } }),
    ).data;
  }
  function brighter(a, b) {
    let count = 0;
    for (let i = 1; i < a.length; i += 4)
      if (a[i] - b[i] > 12) count++;
    return count;
  }

  const winter = "2026-12-21T23:00:00";
  await setTime(winter);
  const clear = await sky(false);
  const lights = await sky(true);
  assert.ok(brighter(lights, clear) > 3000, "visible northern lights");
  assert.ok(brighter(await sky(true), lights) < 100, "steady when paused");
  await setTime("2026-12-21T23:00:15");
  assert.ok(brighter(await sky(true), lights) > 1000, "moving curtains");
  await setTime(winter);
  assert.ok(brighter(lights, await sky(true)) < 100, "repeatable on rewind");
  await p.keyboard.press("s");
  for (const layer of layers) await layer.check();
  await p.keyboard.press("s");
  const throughClouds = brighter(await sky(true), await sky(false));
  assert.ok(
    throughClouds < brighter(lights, clear) * 0.9,
    "clouds obscure lights",
  );
  await setTime("2026-06-21T11:00:00");
  assert.ok(brighter(await sky(true), await sky(false)) < 100, "daylight");

  await p.click("#location");
  await p.fill("#lat", "-74");
  await p.fill("#lon", "19");
  await p.press("#lon", "Enter");
  await p.keyboard.press("s");
  for (const layer of layers) await layer.uncheck();
  await p.keyboard.press("s");
  await setTime("2026-06-21T23:00:00");
  assert.ok(brighter(await sky(true), await sky(false)) > 1000, "visible southern lights");

  await p.reload();
  await p.waitForSelector("#loading", { state: "detached" });
  await p.keyboard.press("s");
  assert.equal(await toggle.isChecked(), false);
  await p.click("#restore");
  assert.equal(await toggle.isChecked(), true);
  await p.keyboard.press("s");

  // Orbit towards Jupiter's north pole and check the same saved switch.
  await setTime("2026-12-17T13:04:00");
  await p.keyboard.press("/");
  await p.fill("#globalSearch", "Jupiter");
  await p.getByRole("button", { name: "Go to Jupiter", exact: true }).first().click();
  await p.waitForTimeout(2500);
  await p.mouse.move(440, 108);
  await p.mouse.down();
  await p.mouse.move(440, 478, { steps: 5 });
  await p.mouse.up();
  assert.ok(brighter(await sky(true), await sky(false)) > 150, "Jupiter's polar oval");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
