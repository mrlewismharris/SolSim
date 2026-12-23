import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

mkdirSync("screenshots", { recursive: true });
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1080, height: 700 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  await p.route("**/api/satellites", (r) =>
    r.fulfill({ body: gunzipSync(readFileSync("data/satellites.tle.gz")) }),
  );
  await p.route("https://**/*", (r) => r.abort());
  await p.goto(process.env.ORBIT_URL || "http://127.0.0.1:8081");
  await p.waitForSelector("#loading", { state: "detached" });
  const lines = p.getByLabel("Satellite orbit lines");
  await p.click("#viewBtn");
  assert.ok(await lines.isChecked());
  await p.uncheck("#animateView");
  await p.keyboard.press("Escape");
  async function search(action, name) {
    await p.keyboard.press("/");
    await p.fill("#globalSearch", name);
    await p.getByRole("button", { name: action + " " + name, exact: true }).first().click();
  }
  async function time(minute) {
    await p.click("#dateBtn");
    await p.fill("#when", "2026-12-17T13:" + minute + ":00");
    await p.click("#timeForm button");
    await p.waitForTimeout(350);
  }
  async function marker(body) {
    await p.waitForSelector("#orbitTrajectory");
    assert.equal(await p.inputValue("#subject"), body);
    assert.ok(await p.isVisible("#aimPoint.satelliteTarget"));
    // The route should cross the actual marker in screen space.
    return p.evaluate(() => {
      const line = document.querySelector("#orbitTrajectory");
      const pin = document.querySelector("#aimPoint").getBoundingClientRect();
      const x = (pin.x + pin.width / 2) * line.width / innerWidth;
      const y = (pin.y + pin.height / 2) * line.height / innerHeight;
      const pixels = line.getContext("2d").getImageData(x - 4, y - 4, 9, 9).data;
      if (!pixels.some((v, i) => i % 4 === 3 && v > 100))
        throw Error("Orbit misses satellite marker");
      return [x, y];
    });
  }
  await time("02");
  for (const [body, name] of [
    ["Earth", "ISS"],
    ["Mars", "Mars Reconnaissance Orbiter"],
    ["Jupiter", "Juno"],
    ["Moon", "Lunar Reconnaissance Orbiter"],
  ]) {
    await search("Go to", body);
    await search("Focus", name);
    const start = await marker(body);
    await p.screenshot({ path: "screenshots/focus-" + body + ".png" });
    if (body === "Earth") {
      await time("17");
      const next = await marker(body);
      assert.ok(Math.hypot(next[0] - start[0], next[1] - start[1]) > 5);
      await p.click("#viewBtn");
      await lines.uncheck();
      await p.waitForSelector("#orbitTrajectory", { state: "hidden" });
      assert.ok(await p.isVisible("#aimPoint"));
      await lines.check();
      await p.keyboard.press("Escape");
      await marker(body);
      await search("Focus", "Hubble Space Telescope (HST)");
      await marker(body);
      await p.mouse.move(500, 320);
      await p.mouse.wheel(0, -120);
    } else {
      await p.mouse.move(500, 320);
      await p.mouse.down();
      await p.mouse.move(514, 325);
      await p.mouse.up();
    }
    await p.waitForSelector("#orbitTrajectory", { state: "hidden" });
    assert.ok(await p.isHidden("#aimPoint"));
  }
  await p.click("#viewBtn");
  await lines.uncheck();
  await p.reload();
  await p.click("#viewBtn");
  assert.equal(await lines.isChecked(), false);
  await p.click("#restore");
  assert.ok(await lines.isChecked());
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
