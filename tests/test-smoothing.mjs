import assert from "node:assert/strict";
import { chromium } from "playwright";
import { cameraMotion } from "../src/camera/smoothing.js";

// The same gesture should end at the same place regardless of frame rate.
// Each orbit step must start where the preceding virtual pointer stopped.
function sample(interval, strength) {
  let x = 120, y = 250;
  const motion = cameraMotion((dx, dy, middle, pan, endX, endY) => {
    x += dx;
    y += dy;
    assert.ok(Math.abs(x - endX) < 1e-8 && Math.abs(y - endY) < 1e-8);
  });
  motion.queue(120, -70, false, false, 240, 180);
  for (let t = 0; t < 120; t += interval) motion.advance(interval, strength);
  const partial = x;
  for (let t = 0; t < 3000; t += interval) motion.advance(interval, strength);
  assert.ok(Math.abs(x - 240) < 1e-8 && Math.abs(y - 180) < 1e-8);
  motion.queue(-20, 60, false, false, 220, 240);
  motion.clear();
  motion.advance(50, strength);
  assert.ok(Math.abs(x - 240) < 1e-8);
  return partial;
}
assert.ok(Math.abs(sample(10, .5) - sample(30, .5)) < 1e-8);
assert.ok(sample(20, .2) > sample(20, 1));

const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1100, height: 760 } });
  const errors = [];
  p.on("pageerror", e => errors.push(e.message));
  await p.route("**/api/tle", r => r.fulfill({ path: "data/fallback.txt" }));
  await p.route("https://**/*", r => r.abort());
  await p.goto(process.env.ORBIT_URL || "http://localhost:8080");
  const ready = () => p.waitForSelector("#loading", { state: "detached" });
  await ready();
  const toggle = p.locator("#smoothCamera");
  const slider = p.locator("#cameraSmoothness");
  assert.ok(!await toggle.isChecked() && await slider.isDisabled());
  await p.keyboard.press("c");
  assert.ok(await toggle.isChecked());
  assert.equal(await p.innerText("#cameraStatus"), "Smooth camera on");
  await p.click("#viewBtn");
  await slider.fill("90");
  assert.equal(await slider.getAttribute("aria-valuetext"), "90%");
  await p.screenshot({ path: "screenshots/smooth-camera.png", animations: "disabled" });
  await p.reload();
  await ready();
  assert.ok(await toggle.isChecked());
  assert.equal(await slider.inputValue(), "90");
  await p.click("#quickPlayback");
  await p.click("#systemButton");
  const sun = '#systemLabels [data-body="Sun"]';
  await p.waitForSelector(sun);
  // Measure the system's projected centre during a single paused pan.
  const start = await p.locator(sun).boundingBox();
  await p.mouse.move(460, 315);
  await p.keyboard.down("Shift");
  await p.mouse.down();
  await p.mouse.move(580, 315);
  await p.mouse.up();
  await p.keyboard.up("Shift");
  const positions = await p.evaluate(async selector => {
    const label = document.querySelector(selector);
    const samples = [];
    for (let i = 0; i < 9; i++) {
      await new Promise(requestAnimationFrame);
      samples.push(label.getBoundingClientRect().x);
    }
    return samples;
  }, sun);
  assert.ok(positions[0] > start.x && positions[0] < start.x + 119);
  assert.ok(positions.at(-1) > positions[0]);
  await p.waitForFunction(({ sun, x }) =>
    Math.abs(document.querySelector(sun).getBoundingClientRect().x - x - 120) < 1,
    { sun, x: start.x });
  await p.keyboard.press("Control+ArrowUp");
  await p.waitForFunction(() => document.querySelector("#factor").value === "1.3×");
  await p.keyboard.press("Control+ArrowDown");
  await p.waitForFunction(() => document.querySelector("#factor").value === "1.0×");
  await p.keyboard.press("Shift+ArrowRight");
  await p.click("#reset");
  await p.waitForTimeout(350);
  assert.ok(Math.abs((await p.locator(sun).boundingBox()).x - start.x) < 1);
  // On a paused system, the planets should continue rotating for several
  // frames after a short key tap and the Sun should stay put.
  await p.keyboard.press("ArrowRight");
  const rotation = await p.evaluate(async () => {
    const label = document.querySelector('#systemLabels [data-body="Saturn"]');
    const frames = new Set();
    for (let i = 0; i < 6; i++) {
      await new Promise(requestAnimationFrame);
      frames.add(label.style.transform);
    }
    return frames.size;
  });
  assert.ok(rotation > 2);
  assert.ok(Math.abs((await p.locator(sun).boundingBox()).x - start.x) < 1);
  const zoom = p.locator("#fov");
  await zoom.fill("80");
  assert.equal(await zoom.inputValue(), "80");
  await p.waitForFunction(() => parseFloat(document.querySelector("#factor").value) > 7);
  await p.click("#reset");
  await p.click("#keybindingsBtn");
  await p.click('[data-action="smoothCamera"]');
  await p.keyboard.press("k");
  await p.click("#closeKeys");
  await p.keyboard.press("c");
  assert.ok(await toggle.isChecked());
  await p.keyboard.press("k");
  assert.ok(!await toggle.isChecked());
  assert.equal(await p.innerText("#smoothKey"), "K");
  await p.click("#viewBtn");
  await p.click("#restore");
  assert.ok(!await toggle.isChecked() && await slider.isDisabled());
  assert.equal(await slider.inputValue(), "50");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
