import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";

const server = await preview({ preview: { host: "127.0.0.1", port: 4175 } });
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 720 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.text().includes("INVALID_OPERATION")) errors.push(m.text());
  });
  await page.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  await page.goto(server.resolvedUrls.local[0]);
  const fps = page.getByLabel("FPS counter");
  const profiler = page.getByLabel("Frame profiler");
  await page.locator("#globalSearch").press("h");
  assert.ok(await page.isVisible("#globalSearch"));
  await page.locator("#globalSearch").press("f");
  assert.equal(await page.isVisible("#fps"), false);
  await page.keyboard.press("Escape");
  await page.locator("#globalSearch").blur();
  await page.keyboard.press("f");
  assert.ok(await page.isVisible("#fps"));
  assert.equal(await page.isVisible("#viewMenu"), false);
  await page.keyboard.press("v");
  assert.ok(await fps.isChecked());
  await page.keyboard.press("f");
  assert.equal(await page.isVisible("#fps"), false);
  assert.equal(await fps.isChecked(), false);
  assert.equal(await profiler.isChecked(), false);
  await fps.check();
  await page.waitForFunction(() =>
    /[0-9]/.test(document.querySelector("#fps").textContent),
  );
  assert.equal(await page.isVisible("#profiler"), false);
  await profiler.check();
  await page.keyboard.press("v");
  await page.waitForFunction(() => window.solSimProfile?.frames > 0);
  await page.keyboard.press("h");
  assert.ok(await page.isVisible("#space"));
  for (const selector of ["#fps", "#profiler", "#zoom", "nav", ".shade", "#globalSearch"])
    assert.ok(await page.isHidden(selector));
  await page.mouse.move(480, 360);
  await page.mouse.wheel(0, -300);
  await page.waitForFunction(() => parseFloat(document.querySelector("#factor").value) > 1);
  await page.keyboard.press("h");
  assert.ok(await page.isVisible("#fps"));
  assert.ok(await page.isVisible("#profiler"));
  await page.click("#reset");
  const { result, first } = await page.evaluate(() => ({
    result: window.solSimProfile,
    first: document.querySelector("#frameRows td").textContent,
  }));
  assert.ok(result.stages.some((s) => s.name === "Earth & clouds"));
  assert.equal(await page.locator("#frameRows tr").count(), 8);
  assert.equal(first, result.stages[0].name);
  const box = await page.locator("#profiler").boundingBox();
  assert.ok(box.x + box.width <= (await page.locator("#zoom").boundingBox()).x);
  await page.screenshot({ path: "screenshots/profiler.png" });
  await page.addInitScript(() => {
    const proto = WebGL2RenderingContext.prototype;
    const getExtension = proto.getExtension;
    proto.getExtension = function (name) {
      return name === "EXT_disjoint_timer_query_webgl2"
        ? null
        : getExtension.call(this, name);
    };
  });
  await page.reload();
  await page.waitForSelector("#profiler");
  assert.ok(await page.isVisible("#fps"));
  await page.keyboard.press("v");
  await fps.uncheck();
  await page.waitForFunction(() => window.solSimProfile?.frames > 0);
  assert.match(await page.innerText("#frameNote"), /unavailable/);
  assert.ok(
    await page.evaluate(() =>
      window.solSimProfile.stages.every((s) => s.gpuMs === null),
    ),
  );
  assert.equal(await page.isVisible("#fps"), false);
  await page.click("#restore");
  assert.equal(await page.isVisible("#profiler"), false);
  assert.equal(await page.evaluate(() => window.solSimProfile), undefined);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.httpServer.close();
}
