import { chromium } from "playwright";
import assert from "node:assert/strict";
import { PNG } from "pngjs";
import { mkdirSync } from "node:fs";
mkdirSync("screenshots", { recursive: true });
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 960, height: 600 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (/GL_INVALID|GLSL|SHADER|WebGL:/.test(m.text())) errors.push(m.text());
  });
  await p.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  // Keep texture and weather updates out of the shadow comparison.
  await p.route("**/clouds.jpg", (r) => r.abort());
  await p.route("https://gibs.earthdata.nasa.gov/**", (r) => r.abort());
  await p.goto(process.env.ORBIT_URL || "http://127.0.0.1:8081");
  await p.waitForSelector("#loading", { state: "detached" });
  await p.click("[data-mode=bird]");
  for (const minute of ["04", "26", "44"]) {
    await p.click("#dateBtn");
    await p.fill("#when", "2026-12-17T13:" + minute + ":00");
    await p.click("#timeForm button");
    await p.waitForTimeout(500);
    const capture = async (enabled) => {
      await p.keyboard.press("v");
      await p.getByLabel("Cloud shadows").setChecked(enabled);
      await p.keyboard.press("v");
      await p.waitForTimeout(450);
      return PNG.sync.read(
        await p.screenshot({
          clip: { x: 130, y: 80, width: 720, height: 380 },
          path: "screenshots/shadow-" + minute + "-" + enabled + ".png",
        }),
      ).data;
    };
    const off = await capture(false),
      on = await capture(true);
    let darkened = 0,
      lightened = 0;
    for (let i = 0; i < on.length; i += 4) {
      if (off[i + 1] - on[i + 1] > 4) darkened++;
      if (on[i + 1] - off[i + 1] > 4) lightened++;
    }
    console.log({ minute, darkened, lightened });
    assert.deepEqual(errors, []);
    assert.ok(minute === "44" ? darkened === 0 : darkened > 1000);
    assert.equal(lightened, 0);
  }
  await p.keyboard.press("v");
  await p.getByLabel("Cloud shadows").uncheck();
  await p.reload();
  await p.keyboard.press("v");
  assert.equal(await p.getByLabel("Cloud shadows").isChecked(), false);
  await p.click("#restore");
  assert.equal(await p.getByLabel("Cloud shadows").isChecked(), true);
} finally {
  await browser.close();
}
