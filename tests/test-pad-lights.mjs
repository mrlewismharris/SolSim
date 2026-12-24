import { chromium } from "playwright";
import { createServer } from "vite";
import assert from "node:assert/strict";
import { PNG } from "pngjs";
import { mkdirSync } from "node:fs";

mkdirSync("screenshots", { recursive: true });
const server = await createServer({ server: { host: "127.0.0.1", watch: null } });
await server.listen();
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 760 } });
  const errors = [];
  page.on("pageerror", e => { errors.push(e.message); console.log(e.message); });
  page.on("console", m => {
    if (/GL_INVALID|Shader Error|VALIDATE_STATUS/.test(m.text())) {
      errors.push(m.text());
      console.log(m.text().slice(0, 500));
    }
  });
  await page.route("https://**", r => r.abort());
  await page.route("**/api/tle", r => r.fulfill({ path: "data/fallback.txt" }));
  await page.route("**/api/satellites", r => r.fulfill({ path: "data/fallback.txt" }));
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForSelector("#loading", { state: "detached" });
  await page.evaluate(async () => {
    window.sim = await import("/src/rendering/scene.js");
    document.querySelector("#viewDuration").value = 500;
  });
  async function launch(name) {
    await page.keyboard.press("/");
    await page.fill("#globalSearch", name);
    await page.getByRole("button", { name: "Go to " + name, exact: true }).click();
    await page.click("#playReplay");
    await page.waitForFunction(() => !sim.view.departure);
    await page.keyboard.press("h");
  }
  async function shot(name, t, pitch = 12, yaw = 32) {
    await page.evaluate(async ({t, pitch, yaw}) => {
      const slider = document.querySelector("#missionScrub");
      slider.value = t;
      slider.dispatchEvent(new Event("input", { bubbles: true }));
      Object.assign(sim.view, { yaw, pitch });
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    }, {t, pitch, yaw});
    return PNG.sync.read(await page.screenshot({ path: "screenshots/pad-" + name + ".png" }));
  }
  function count({data, width}, x1, y1, x2, y2, match) {
    let total = 0;
    for (let y = y1; y < y2; y++) for (let x = x1; x < x2; x++) {
      const i = 4 * (width * y + x);
      if (match(data[i], data[i + 1], data[i + 2])) total++;
    }
    return total;
  }
  const beacons = image => count(image, 0, 0, 1100, 250, (r, g, b) => r > 165 && g < 70 && b < 70);
  const bright = image => count(image, 480, 90, 620, 435, (r, g, b) => r > 180 && g > 165 && b > 150);
  const dark = image => count(image, 0, 0, 400, 760, (r, g, b) => Math.max(r, g, b) < 45);
  await launch("Griffin-1");
  await shot("griffin", -5, 26, 32);
  const lit = await shot("tower", -30, 2, 65);
  const dim = await shot("dim", -29, 2, 65);
  assert.ok(bright(lit) > 2500 && dark(lit) > 220000, "bright stack on dark pad");
  assert.ok(beacons(lit) > beacons(dim) + 10, "pulsing tower lights");
  const wide = await shot("wide", -4, 28, 83);
  const flash = await shot("wide-lit", 1, 28, 83);
  const warm = image => count(image, 760, 45, 1090, 380,
    (r, g, b) => r > 110 && r > b * 1.3 && g > 65);
  assert(warm(flash) > warm(wide) + 1000, "light reaches the distant water tower and buildings");
  await shot("ignition", -1);
  const climb = await shot("climb", 4, 8);
  assert.ok(count(climb, 450, 475, 655, 760, (r, g, b) => r > 160 && g > 65 && b < 156) > 500,
    "engine glow visible through smoke");
  assert.ok(bright(await shot("ascent", 20)) < 1000, "rocket leaves the beams");
  assert.ok(beacons(await shot("rewind", -30, 2, 65)) > beacons(dim) + 10, "rewind restores beacons");
  await page.keyboard.press("h");
  await launch("Apollo 11");
  await page.evaluate(() => document.querySelector('[data-event="hold2"]').click());
  await page.waitForFunction(() => +document.querySelector("#missionScrub").min < -30000);
  const night = await shot("apollo-night", -30000);
  assert.ok(bright(night) > 1500 && dark(night) > 220000, "Saturn V lit overnight");
  assert.ok(dark(await shot("apollo-day", -20)) < 110000, "daytime lighting restored");
  // Compare the S-IVB tank from opposite sides during Columbia separation.
  async function tank(t, side, name) {
    await shot("orbit", t);
    const [pitch, yaw] = await page.evaluate(sign => {
      const { sky, group } = sim.pickFrame();
      const ray = sky.sun.value.clone().applyQuaternion(group.quaternion.clone().invert());
      ray.multiplyScalar(sign);
      return [Math.asin(ray.y) * 180 / Math.PI + 15, Math.atan2(ray.z, ray.x) * 180 / Math.PI];
    }, side);
    return shot(name, t, pitch, yaw);
  }
  const sunlit = await tank(11765, 1, "apollo-sunlit");
  const shaded = await tank(11765, -1, "apollo-shaded");
  // The painted section projects above the black band in one view and below it in the other.
  const brightTank = (image, y) => count(image, 530, y, 570, y + 50, r => r > 100);
  assert.ok(brightTank(sunlit, 215) > 1500, "direct sunlight on the tank");
  assert.ok(brightTank(shaded, 285) < 100, "backlit tank stays in shadow");
  const eclipse = await tank(3200, 1, "apollo-eclipse");
  assert.ok(brightTank(eclipse, 285) < 100, "Earth blocks direct sunlight in eclipse");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
