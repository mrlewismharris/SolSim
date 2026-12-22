import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { PNG } from "pngjs";
mkdirSync("screenshots", { recursive: true });
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  await p.goto(process.env.ORBIT_URL || "http://localhost:8080");
  const map = p.locator("#map");
  async function amber(selector = "#flatTrack") {
    const png = PNG.sync.read(await p.locator(selector).screenshot());
    const xs = [];
    for (let i = 0; i < png.data.length; i += 4) {
      const [r, g, b] = png.data.subarray(i, i + 3);
      if (r > 210 && g > 150 && b < 155) xs.push((i / 4) % png.width);
    }
    return xs;
  }
  for (const [time, link] of [
    ["13:10", "East → White Sands"],
    ["13:20", "Z → Guam"],
    ["13:40", "West → White Sands"],
  ]) {
    await p.click("#dateBtn");
    await p.fill("#when", "2026-12-17T" + time + ":00");
    await p.click("#timeForm button");
    await p.waitForFunction(
      (link) => document.querySelector("#relay").textContent.includes(link),
      link,
      { timeout: 8000 },
    );
    await p.hover("#live");
    assert.equal(
      await p.locator("#live").evaluate(el => getComputedStyle(el, "::after").content),
      '"Return to LIVE"',
    );
    await map.screenshot({
      path: "screenshots/link" + time.slice(-2) + ".png",
    });
    const xs = await amber();
    assert.ok(xs.length > 10);
    assert.ok((await amber("#trackGlobe")).length > 10);
    if (time === "13:40")
      assert.ok(
        Math.min(...xs) < 3 &&
          Math.max(...xs) > 185 &&
          !xs.some((x) => x > 50 && x < 160),
      );
    console.log(time, link);
  }
  await p.keyboard.press("s");
  await p.getByLabel("Estimated TDRS link").uncheck();
  await p.keyboard.press("s");
  await p.waitForTimeout(500);
  assert.equal(await p.isVisible("#relay"), false);
  assert.equal((await amber()).length, 0);
  assert.equal((await amber("#trackGlobe")).length, 0);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
