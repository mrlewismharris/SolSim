import { chromium } from "playwright";
import { PNG } from "pngjs";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("screenshots", { recursive: true });
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text());
  });
  await p.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  await p.goto(process.env.ORBIT_URL || "http://localhost:8080");
  async function time(t) {
    await p.click("#dateBtn");
    await p.fill("#when", "2026-12-17T" + t + ":00");
    await p.click("#timeForm button");
  }
  async function snap(n) {
    await p.waitForTimeout(1700);
    await p.screenshot({ path: "screenshots/" + n + ".jpg", quality: 92 });
    console.log(
      n,
      await p.locator("#labels span:visible").allTextContents(),
      await p.innerText("#traces"),
    );
  }
  await time("13:10");
  await p.keyboard.press("s");
  await p.getByLabel("Place labels").check();
  assert.ok(await p.isVisible("#viewMenu"));
  await p.getByRole("checkbox", { name: "Network activity" }).check();
  await snap("menu");
  await p.keyboard.press("s");
  await snap("panels");
  await p.click("[data-mode=bird]");
  await snap("cities");
  assert.ok(
    (await p.locator("#labels span:visible").allTextContents()).includes(
      "Malanje",
    ),
  );
  assert.ok(
    (await p.locator(".trace output").allTextContents()).every(
      (n) => Number(n) > 0,
    ),
  );
  await p.click("#viewBtn");
  await p.getByRole("checkbox", { name: "Telemetry" }).uncheck();
  await p.keyboard.press("Escape");
  assert.ok(await p.isHidden("#telemetry"));
  await time("00:14");
  await snap("dark");
  await p.setViewportSize({ width: 390, height: 844 });
  await snap("small");
  const traffic = await p.locator("#traffic").boundingBox();
  const zoom = await p.locator("#zoom").boundingBox();
  assert.ok(traffic.x + traffic.width <= zoom.x);
  await p.reload();
  await p.waitForSelector("#loading", { state: "detached" });
  assert.ok(
    (await p.isVisible("#traffic")) && (await p.isHidden("#telemetry")),
  );
  await p.click("#viewBtn");
  await p.click("#restore");
  await p.keyboard.press("s");
  assert.ok(
    (await p.isHidden("#traffic")) &&
      (await p.isHidden("#labels")) &&
      (await p.isVisible("#telemetry")),
  );
  await p.setViewportSize({ width: 1280, height: 800 });
  // With the bundled ISS orbit, the central crop covers Cairo at night.
  // At 00:14 it covers rural Kazakhstan and can contain no bright lights.
  await time("01:41");
  await p.click("[data-mode=bird]");
  await p.waitForTimeout(2100);
  const { data } = PNG.sync.read(
    await p.screenshot({ clip: { x: 250, y: 140, width: 800, height: 490 } }),
  );
  let bright = 0,
    dark = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] > 120) bright++;
    if (Math.max(data[i], data[i + 1], data[i + 2]) < 20) dark++;
  }
  console.log("Dark pixels", dark, "city lights", bright);
  assert.ok(dark > 800 * 490 * 0.85 && bright > 10);
  await p.click("[data-mode=third]");
  await snap("night-orbit");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
