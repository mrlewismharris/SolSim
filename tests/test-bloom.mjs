import assert from "node:assert/strict";
import { chromium } from "playwright";
import { PNG } from "pngjs";

const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 850 },
    deviceScaleFactor: 0.8,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (/GL_INVALID|Shader Error/.test(m.text())) errors.push(m.text());
  });
  await page.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  await page.route("https://**/*", (r) => r.abort());
  await page.goto(process.env.ORBIT_URL || "http://127.0.0.1:8081");
  await page.waitForSelector("#loading", { state: "detached" });
  await page.keyboard.press("/");
  await page.fill("#globalSearch", "Apollo 11");
  await page.getByRole("button", { name: "Go to Apollo 11", exact: true }).click();
  await page.click("#playReplay");
  // Keep the exhaust in the capture region regardless of the default dock.
  await page.selectOption("#missionDock", "bottom");
  await page.locator("#missionScrub").fill("23");
  await page.waitForFunction(
    () => document.querySelector("#missionTime").textContent === "T+00:00:23",
  );
  await page.click("#viewBtn");
  const amount = page.getByRole("slider", { name: /Bloom amount/ });
  const fxaa = page.locator("#fxaa");
  assert.ok(await fxaa.isChecked());
  assert.equal(await amount.inputValue(), "100");
  await page.waitForTimeout(2000);

  // Compare the same paused plume with the drawer open throughout.
  async function capture(value) {
    await amount.fill(String(value));
    assert.equal(await amount.getAttribute("aria-valuetext"), value + "%");
    await page.evaluate(() => new Promise((done) =>
      requestAnimationFrame(() => requestAnimationFrame(() => done())),
    ));
    return PNG.sync.read(await page.screenshot({
      clip: { x: 520, y: 360, width: 300, height: 210 },
    })).data;
  }
  function brighter(a, b) {
    let count = 0;
    for (let i = 0; i < a.length; i += 4) if (a[i] > b[i] + 8) count++;
    return count;
  }
  const off = await capture(0);
  await fxaa.uncheck();
  const unfiltered = await capture(0);
  assert.ok(brighter(off, unfiltered) + brighter(unfiltered, off) > 20,
    "FXAA changes edges with bloom disabled");
  await fxaa.check();
  const normal = await capture(100);
  const high = await capture(250);
  assert.ok(brighter(normal, off) > 1000, "default glow around exhaust");
  assert.ok(brighter(high, normal) > 1000, "stronger glow at maximum");

  await fxaa.uncheck();
  await page.reload();
  await page.waitForSelector("#loading", { state: "detached" });
  await page.click("#viewBtn");
  assert.ok(!(await fxaa.isChecked()));
  await page.getByTitle("Reset FXAA to default").click();
  assert.ok(await fxaa.isChecked());
  assert.equal(await amount.inputValue(), "250");
  await page.getByTitle("Reset Bloom amount to default").click();
  assert.equal(await amount.inputValue(), "100");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
