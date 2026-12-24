import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
import { PNG } from "pngjs";
import { uneclipsedSun } from "../src/rendering/sunlight.js";

assert.equal(uneclipsedSun(0, 0.0048), 0);
assert.equal(uneclipsedSun(0, 0.002, 0.004), 0.75);
assert.equal(uneclipsedSun(0.01, 0.0048), 1);
assert.ok(Math.abs(uneclipsedSun(0.00465, 0.00465) - 0.609) < 0.001);

const server = await createServer({ server: { host: "127.0.0.1", watch: null } });
await server.listen();
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 } });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => {
    if (/GL_INVALID|Shader Error/.test(m.text())) errors.push(m.text());
  });
  await page.route("https://**", r => r.abort());
  await page.route("**/api/tle", r => r.fulfill({ path: "data/fallback.txt" }));
  await page.route("**/api/satellites", r => r.fulfill({ path: "data/fallback.txt" }));
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForSelector("#loading", { state: "detached" });
  await page.keyboard.press("/");
  await page.fill("#globalSearch", "Griffin-1");
  await page.getByRole("button", { name: "Go to Griffin-1", exact: true }).click();
  await page.click("#playReplay");
  await page.locator("#missionScrub").fill("252");
  await page.keyboard.press("h");
  await page.evaluate(async () => {
    window.sim = await import("/src/rendering/scene.js");
  });
  await page.waitForFunction(() => !sim.view.departure && sim.pickFrame().camera.position.length() > 0);
  // Aim through the vehicle or planet, then move the Sun off either side.
  // Measure a ring outside the photosphere so a bare disc cannot pass.
  async function sample(yawOffset, name, along = 0) {
    const { x, y } = await page.evaluate(async ([offset, along]) => {
      const { camera, group, sky } = sim.pickFrame();
      const direction = sky.sun.value.clone().negate();
      if (sim.view.body) {
        sim.view.pitch = Math.asin(direction.dot(camera.up)) * 180 / Math.PI;
        sim.view.yaw = 180 + offset;
      } else {
        direction.applyQuaternion(group.quaternion.clone().invert());
        direction.x += along / camera.position.length();
        direction.normalize();
        sim.view.pitch = Math.asin(direction.y) * 180 / Math.PI;
        sim.view.yaw = Math.atan2(direction.z, direction.x) * 180 / Math.PI + offset;
      }
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      const p = sky.sun.value.clone().transformDirection(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
      return { x: Math.round((1 + p.x) * innerWidth / 2), y: Math.round((1 - p.y) * innerHeight / 2) };
    }, [yawOffset, along]);
    const img = PNG.sync.read(await page.screenshot(name ? { path: "screenshots/flare-" + name + ".png" } : {}));
    assert.ok(x > 22 && x < img.width-22 && y > 22 && y < img.height-22);
    let sum = 0, count = 0;
    for (let j = -22; j <= 22; j++) for (let i = -22; i <= 22; i++) {
      const r = Math.hypot(i,j);
      if (r < 10 || r > 22) continue;
      sum += img.data[4 * ((y+j)*img.width+x+i)];
      count++;
    }
    return sum / count;
  }
  const clear = [await sample(16), await sample(8), await sample(-8), await sample(-16, "griffin")];
  assert.ok(Math.min(...clear) > 145, "flare visible on both sides during fairing release");
  assert.ok(Math.max(...clear) - Math.min(...clear) < 30, "consistent brightness");
  assert.ok(await sample(0) < 155, "upper stage blocks the Sun");

  await page.keyboard.press("h");
  await page.keyboard.press("/");
  await page.fill("#globalSearch", "Apollo 11");
  await page.getByRole("button", { name: "Go to Apollo 11", exact: true }).click();
  await page.click("#playReplay");
  await page.locator("#missionScrub").fill("1100");
  await page.keyboard.press("h");
  await page.waitForFunction(() => {
    const { orbitModel } = sim.pickFrame();
    let clipped = false;
    orbitModel?.traverseVisible(o => { if (o.userData.stageBounds) clipped = true; });
    return clipped && !sim.view.departure;
  });
  // In parking orbit these sightlines cross discarded parts of the source mesh.
  assert.ok(await sample(0, "apollo-aft", -24) > 145, "clear beyond the S-IVB engine");
  assert.ok(await sample(0, "apollo-forward", 19) > 145, "clear beyond the capsule");
  assert.ok(await sample(0) < 155, "remaining Saturn V stage blocks the Sun");

  await page.keyboard.press("h");
  await page.keyboard.press("/");
  await page.fill("#globalSearch", "Mars");
  await page.getByRole("button", { name: "Go to Mars", exact: true }).first().click();
  await page.waitForFunction(() => sim.view.body === "Mars" && !sim.view.departure);
  await page.keyboard.press("h");
  assert.ok(await sample(24, "mars") > 90, "Sun visible beyond Mars");
  assert.ok(await sample(0, "eclipse") < 50, "Mars blocks the Sun");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
