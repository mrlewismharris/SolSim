import assert from "node:assert/strict";
import { chromium } from "playwright";
import { PNG } from "pngjs";
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  await p.goto(process.env.ORBIT_URL || "http://localhost:8080");
  await p.waitForSelector("#loading", { state: "detached" });
  await p.click("#viewBtn");
  assert.equal(await p.inputValue("#scrollSpeed"), "100");
  assert.equal(await p.inputValue("#planetScrollSpeed"), "25");
  await p.fill("#planetScrollSpeed", "45");
  await p.fill("#scrollSpeed", "60");
  await p.reload();
  await p.waitForSelector("#loading", { state: "detached" });
  await p.click("#viewBtn");
  assert.equal(await p.innerText("#scrollValue"), "60%");
  assert.equal(await p.inputValue("#planetScrollSpeed"), "45");
  await p.getByRole("button", { name: "Reset Planetary scroll speed to default" }).click();
  assert.equal(await p.inputValue("#planetScrollSpeed"), "25");
  assert.equal(await p.inputValue("#scrollSpeed"), "60");
  await p.click("#restore");
  assert.equal(await p.inputValue("#scrollSpeed"), "100");
  await p.click("#closeView");
  await p.click("#dateBtn");
  await p.fill("#when", "2026-12-17T13:10:00");
  await p.click("#timeForm button");
  await p.waitForSelector("#loading", { state: "detached" });
  await p.waitForTimeout(800);
  const speed = await p.inputValue("#rate");
  await p.keyboard.press("Shift+Comma");
  await p.waitForFunction(() => document.querySelector("#factor").value === "0.8×");
  await p.keyboard.press("Shift+Period");
  await p.waitForFunction(() => document.querySelector("#factor").value === "1.0×");
  assert.equal(await p.inputValue("#rate"), speed);
  await p.keyboard.press(".");
  assert.notEqual(await p.inputValue("#rate"), speed);
  await p.keyboard.press(",");
  assert.equal(await p.inputValue("#rate"), speed);
  await p.click("#reset");
  const wheel = async (x, y, d) => {
    await p.mouse.move(x, y);
    await p.mouse.wheel(0, d);
    await p.waitForTimeout(800);
  };
  const capture = async () => PNG.sync.read(await p.screenshot());
  async function drag(button, dx, dy, shift = false) {
    await p.mouse.move(650, 350);
    if (shift) await p.keyboard.down("Shift");
    await p.mouse.down({ button });
    await p.mouse.move(650 + dx, 350 + dy, { steps: 6 });
    await p.mouse.up({ button });
    if (shift) await p.keyboard.up("Shift");
    await p.waitForTimeout(100);
  }
  // The station should expand about a point on its left solar array.
  const before = await capture();
  await wheel(390, 450, -Math.log(2) / 0.0015);
  const after = await capture();
  function difference(x, y) {
    let sum = 0;
    for (let j = -55; j < 55; j++)
      for (let i = -50; i < 50; i++) {
        const a = 4 * ((450 + j) * 1280 + 390 + i);
        const b = 4 * ((y + 2 * j) * 1280 + x + 2 * i);
        sum += Math.abs(before.data[a] - after.data[b]);
      }
    return sum / 11000;
  }
  const anchored = difference(390, 450),
    centred = difference(140, 500);
  console.log({ anchored, centred });
  assert.ok(anchored < centred * 0.7);
  await p.click("#reset");
  await drag("middle", -100, 90);
  const middle = await capture();
  await drag("middle", 100, 0);
  const returned = await capture();
  // A leftward camera turn moves the station to the right. Compare the
  // central patch against an equivalent screen-space pan.
  const shift =
    (400 * Math.tan(((65 / 8) * Math.PI) / 180)) /
    Math.tan((23 * Math.PI) / 180);
  await drag("left", Math.round(shift), 0, true);
  const panned = await capture();
  await p.click("#reset");
  await drag("left", -270, 90);
  const left = await capture();
  function patchDifference(a, b) {
    let sum = 0;
    for (let y = 375; y < 450; y++)
      for (let x = 540; x < 740; x++) {
        const i = (y * 1280 + x) * 4;
        sum += Math.abs(a.data[i] - b.data[i]);
      }
    return sum / 15000;
  }
  assert.ok(patchDifference(before, middle) > 15);
  assert.ok(patchDifference(left, middle) > 10);
  assert.ok(patchDifference(before, returned) < 4);
  assert.ok(
    patchDifference(panned, middle) < patchDifference(before, middle) * 0.6,
  );
  await p.click("[data-mode=bird]");
  await p.mouse.dblclick(560, 400);
  await p.waitForTimeout(800);
  assert.equal(await p.innerText("#factor"), "2.0×");
  assert.ok(await p.isHidden("#inspect"));
  await p.click("#reset");
  await p.keyboard.press("s");
  await p.getByLabel("Place labels").check();
  await p.keyboard.press("s");
  const city = p.getByText("Malanje", { exact: true });
  await city.waitFor({ state: "visible" });
  // The marker starts 2px below the label and has a 5px diameter.
  const markerOffset = 2 + 5 / 2;
  const box = await city.boundingBox();
  const x = Math.round(box.x + box.width / 2),
    y = Math.round(box.y + box.height + markerOffset);
  await p.mouse.move(x, y);
  await p.evaluate((markerOffset) => {
    window.samples = [];
    window.recordZoom = true;
    function sample() {
      if (!window.recordZoom) return;
      const item = [...document.querySelectorAll("#labels span")].find(
        (el) => el.textContent === "Malanje",
      );
      const r = item.getBoundingClientRect();
      samples.push([
        r.x + r.width / 2,
        r.y + r.height + markerOffset,
        Number(document.querySelector("#fov").value),
      ]);
      if (samples.length < 150) requestAnimationFrame(sample);
    }
    sample();
  }, markerOffset);
  await wheel(x, y, -600);
  const samples = await p.evaluate(() => {
    window.recordZoom = false;
    return window.samples;
  });
  const drift = Math.max(...samples.map(([a, b]) => Math.hypot(a - x, b - y)));
  const steps = new Set(samples.map((s) => s[2])).size;
  console.log({ x, y, drift, steps });
  assert.ok(Math.abs(x - 640) > 40 || Math.abs(y - 400) > 40);
  assert.ok(drift < 2 && steps > 4);
  const start = await city.boundingBox();
  await drag("left", 110, -70, true);
  const moved = await city.boundingBox();
  assert.ok(
    Math.abs(moved.x - start.x - 110) < 1 &&
      Math.abs(moved.y - start.y + 70) < 1,
  );
  await drag("left", -110, 70, true);
  await wheel(x, y, 600);
  assert.equal(await p.innerText("#factor"), "1.0×");
  // Arrow controls also work while paused. Track a label to measure motion.
  const initial = await city.boundingBox();
  await p.keyboard.down("ArrowRight");
  await p.waitForTimeout(200);
  await p.keyboard.up("ArrowRight");
  const turned = await city.boundingBox();
  assert.ok(Math.abs(turned.x - initial.x) > 6);
  await p.keyboard.press("Shift+ArrowUp");
  await p.waitForTimeout(100);
  const shifted = await city.boundingBox();
  assert.ok(shifted.y > turned.y + 8);
  await p.keyboard.press("/");
  await p.keyboard.press("ArrowLeft");
  await p.waitForTimeout(100);
  const typing = await city.boundingBox();
  assert.equal(typing.x, shifted.x);
  await p.keyboard.press("Escape");
  await p.click("#reset");
  await drag("middle", 200, 0);
  const rotated = await city.boundingBox();
  assert.ok(Math.abs(rotated.x - box.x) > 50);
  await p.click("[data-mode=ground]");
  await p.click("#location");
  await p.click("#under");
  await wheel(840, 250, -600);
  await drag("left", 100, 50, true);
  await drag("middle", -200, 60);
  const marker = await p.locator("#target").boundingBox();
  assert.ok(
    Math.abs(marker.x + marker.width / 2 - 640) < 1 &&
      Math.abs(marker.y + marker.height / 2 - 400) < 1,
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
