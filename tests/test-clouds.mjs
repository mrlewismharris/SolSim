import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("screenshots", { recursive: true });
const b = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 800, height: 520 } });
  p.setDefaultTimeout(15000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (/GL_INVALID|GLSL|SHADER|WebGL:/.test(m.text())) {
      console.log(m.text().slice(0, 650));
      errors.push(m.text());
    }
  });
  await p.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  await p.goto(process.env.ORBIT_URL || "http://127.0.0.1:8081");
  await p.waitForSelector("#loading", { state: "detached" });
  await p.click("[data-mode=bird]");
  await p.waitForTimeout(1800);
  console.log(await p.textContent("#cloudSource"));
  async function snap(name) {
    await p.waitForTimeout(450);
    if (name === "flat") {
      const ms = await p.evaluate(async () => {
        const frame = () =>
          new Promise((resolve) => requestAnimationFrame(resolve));
        const start = await frame();
        for (let i = 0; i < 9; i++) await frame();
        return ((await frame()) - start) / 10;
      });
      console.log(name, ms.toFixed(1), "ms/frame");
    }
    await p.screenshot({
      path: "screenshots/cloud-" + name + ".jpg",
      quality: 95,
    });
  }
  await snap("live");
  await p.click("#dateBtn");
  await p.fill("#when", "2026-12-17T13:16:00");
  await p.click("#timeForm button");
  await p.waitForTimeout(1700);
  await snap("flat");
  await p.keyboard.press("s");
  assert.equal(await p.locator("#cloudLevels input:checked").count(), 3);
  const sliders = p.locator("#cloudLevels input[type=range]");
  const values = () =>
    sliders.evaluateAll((els) => els.map((el) => el.valueAsNumber));
  await sliders.first().scrollIntoViewIfNeeded();
  const track = await sliders.first().boundingBox();
  await p.mouse.move(track.x + track.width - 8, track.y + track.height / 2);
  await p.mouse.down();
  await p.mouse.move(track.x + track.width / 2, track.y + track.height / 2);
  const mid = await sliders.first().inputValue();
  assert.ok(Math.abs(Number(mid) - 50) <= 1);
  assert.equal(await p.textContent("output[for=lowOpacity]"), mid + "%");
  await p.mouse.up();
  await sliders.nth(1).fill("0");
  await sliders.nth(2).fill("72");
  assert.deepEqual(await values(), [Number(mid), 0, 72]);
  await p.locator("#highCloud").uncheck();
  assert.ok(await sliders.nth(2).isDisabled());
  await p.keyboard.press("s");
  await snap("low-middle");
  assert.match(await p.textContent("#cloudSource"), /time shifted/);
  await p.mouse.move(400, 260);
  await p.mouse.wheel(0, -1050);
  await p.waitForTimeout(1000);
  await snap("zoom");
  await p.click("[data-mode=ground]");
  await snap("ground");
  await p.route("**/clouds.jpg", (r) => r.abort());
  await p.reload();
  await p.keyboard.press("s");
  assert.equal(await p.locator("#highCloud").isChecked(), false);
  assert.match(await p.textContent("#cloudSource"), /local/);
  assert.deepEqual(await values(), [Number(mid), 0, 72]);
  await p.locator("#highCloud").check();
  assert.equal(await sliders.nth(2).inputValue(), "72");
  await p.click("#restore");
  assert.deepEqual(await values(), [100, 100, 100]);
  assert.ok(await p.locator("#highCloud").isChecked());
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
