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
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  p.on("console", (m) => {
    if (m.type() === "error") {
      errors.push(m.text());
      console.log(m.text().slice(0, 500));
    }
  });
  p.setDefaultTimeout(5000);
  await p.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  await p.goto(process.env.ORBIT_URL || "http://localhost:8080");
  await p.click("#dateBtn");
  await p.fill("#when", "2026-12-17T13:10:00");
  await p.click("#timeForm button");
  await p.click("#skyBtn");
  for (const name of [
    "Saturn",
    "Jupiter",
    "Moon",
    "Sun",
    "Mars",
    "Neptune",
    "Mercury",
    "Venus",
    "Uranus",
    "Sirius",
  ]) {
    await p.selectOption("#object", name);
    await p.click("#goto");
    await p.waitForTimeout(450);
    assert.match(await p.innerText("#visibility"), /Flying to/);
    if (await p.isVisible("#clearLabel")) await p.check("#clearEarth");
    await p.waitForTimeout(1900);
    assert.match(await p.innerText("#visibility"), /Tracking/);
    assert.equal(await p.getAttribute("#track", "aria-pressed"), "true");
    console.log(await p.innerText("#visibility"), await p.innerText("#factor"));
    await p.screenshot({ path: "screenshots/" + name + ".jpg", quality: 94 });
    // A crescent's centre can be dark. Check for an illuminated region
    // within the projected disc, or a bright point for a named star.
    const size = name === "Sirius" ? 12 : 400;
    const center = PNG.sync.read(
      await p.screenshot({
        clip: {
          x: 640 - size / 2,
          y: 400 - size / 2,
          width: size,
          height: size,
        },
      }),
    );
    let lit = 0;
    for (let i = 0; i < center.data.length; i += 4)
      if (Math.max(center.data[i], center.data[i + 1], center.data[i + 2]) > 45)
        lit++;
    assert.ok(
      lit > (name === "Sirius" ? 0 : 2000),
      name + " should be visible in the centre",
    );
  }
  await p.check("#patterns");
  await p.click("#cultures summary");
  await p.getByLabel("Chinese", { exact: true }).check();
  await p.getByLabel("Hawaiian starlines").check();
  await p.locator("#fov").fill("7.8");
  await p.waitForTimeout(500);
  await p.screenshot({ path: "screenshots/sky.jpg", quality: 94 });
  assert.equal(await p.locator("#cultureList input:checked").count(), 3);
  await p.click("#track");
  assert.equal(await p.getAttribute("#track", "aria-pressed"), "false");
  await p.selectOption("#object", "Polaris");
  await p.click("#track");
  await p.click("#live");
  await p.waitForTimeout(600);
  assert.match(await p.innerText("#visibility"), /Tracking Polaris/);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: "screenshots/sky-mobile.jpg" });
  await p.click("#closeSky");
  await p.mouse.move(160, 320);
  await p.mouse.down();
  await p.mouse.move(115, 380);
  await p.mouse.up();
  assert.equal(await p.getAttribute("#track", "aria-pressed"), "false");
  await p.setViewportSize({ width: 1280, height: 800 });
  await p.click("#skyBtn");
  await p.selectOption("#object", "ISS");
  await p.click("#track");
  assert.ok(await p.isChecked("#lock"));
  assert.ok(await p.isVisible("#observer"));
  await p.uncheck("#lock");
  assert.equal(await p.getAttribute("#track", "aria-pressed"), "false");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
