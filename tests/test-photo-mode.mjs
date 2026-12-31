import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import { PNG } from "pngjs";

const browser = await chromium.launch({
  args: process.platform === "darwin"
    ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (/GL_INVALID|INVALID_OPERATION|Shader Error|CONTEXT_LOST/.test(message.text())) errors.push(message.text());
  });
  await page.route("**/api/tle", route => route.fulfill({ path: "data/fallback.txt" }));
  await page.route(/^https:/, route => route.abort());
  await page.goto(process.env.ORBIT_URL || "http://127.0.0.1:8080");
  await page.waitForSelector("#loading", { state: "detached" });
  const dialog = page.locator("#photoMode");
  const draw = () => page.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const display = () => page.evaluate(() => {
    const { width, height } = document.getElementById("space");
    return [width, height, ...["resolution", "bloomAmount", "fov"].map(id => document.getElementById(id).value)];
  });
  await page.click("#menuBtn");
  await page.click("#openPhoto");
  await dialog.waitFor();
  assert.ok(await page.isHidden("#mainMenu"));
  assert.equal(await page.getAttribute("#live", "data-status"), "PAUSED");
  await page.click("#closePhoto");
  await page.waitForSelector('#live[data-status="LIVE"]');
  assert.ok(await page.isDisabled("#undo"), "Photo mode leaves navigation history intact");

  // The plume provides a bright, repeatable subject even during night on the ISS.
  await page.click("#menuBtn");
  await page.click("#exploreMissions");
  await page.click('#missionList button[value="apollo11"]');
  await page.click("#standardLaunch");
  await page.click("#playReplay");
  await page.fill("#missionScrub", "23");
  await page.waitForFunction(() => document.getElementById("missionTime").textContent === "T+00:00:23");
  const original = await display();
  await page.keyboard.press("p");
  await dialog.waitFor();
  const crop = async () => {
    await draw();
    return PNG.sync.read(await page.screenshot({ clip: { x: 480, y: 180, width: 320, height: 360 } }));
  };
  function changed(a, b) {
    let count = 0;
    for (let i = 0; i < a.data.length; i += 4) {
      if (Math.abs(a.data[i + 1] - b.data[i + 1]) > 20) count++;
    }
    return count;
  }
  const before = await crop();
  const fov = await page.inputValue("#photoFov");
  await page.mouse.move(600, 370);
  await page.mouse.down();
  await page.mouse.move(720, 350, { steps: 4 });
  await page.mouse.up();
  assert.ok(changed(before, await crop()) > 1000, "drag reframes the subject");
  await page.mouse.wheel(0, -180);
  await page.waitForFunction(value => +document.getElementById("photoFov").value < +value, fov);
  await page.click("#resetPhoto");
  assert.equal(await page.inputValue("#photoFov"), fov);
  await page.fill("#photoExposure", "-2");
  assert.ok(changed(before, await crop()) > 1000, "exposure changes the preview");
  await page.fill("#photoExposure", "0");
  await page.fill("#photoBloom", "0");
  const noGlow = await crop();
  await page.fill("#photoBloom", "175");
  const sharp = await crop();
  assert.ok(changed(noGlow, sharp) > 500, "bloom changes the exhaust glow");
  await page.fill("#photoDof", "65");
  const focused = await crop();
  assert.ok(changed(sharp, focused) > 500, "depth of field softens the background");
  await page.tap("#photoFrame", { position: { x: 590, y: 350 } });
  await page.waitForSelector("#photoFocus");
  assert.ok(changed(focused, await crop()) > 500, "tapping beside the rocket moves the focal plane");

  const capture = async (dimensions, preview) => {
    const event = page.waitForEvent("download");
    await page.click("#capturePhoto");
    const file = await event;
    assert.match(file.suggestedFilename(), /\.png$/i);
    const png = PNG.sync.read(readFileSync(await file.path()));
    assert.deepEqual([png.width, png.height], dimensions);
    await draw();
    assert.deepEqual(await display(), preview, "capture restores display buffers and settings");
    return png;
  };
  await page.selectOption("#photoSize", "1920");
  await page.uncheck("#photoSubject");
  await page.uncheck("#photoTime");
  const clean = await capture([1920, 1080], original);
  assert.ok(clean.data.some((v, i) => i % 4 === 1 && v > 100), "rendered scene in PNG");
  await page.check("#photoSubject");
  await page.check("#photoTime");
  const labeled = await capture([1920, 1080], original);
  assert.ok(changed(clean, labeled) > 500, "overlays are included in the PNG");
  await page.keyboard.press("Escape");
  await page.waitForSelector('#playReplay[aria-label="Play"]');
  assert.equal(await page.inputValue("#missionScrub"), "23");
  assert.deepEqual(await display(), original);

  await page.selectOption("#missionRate", "5");
  await page.click("#playReplay");
  await page.waitForSelector('#playReplay[aria-label="Pause"]');
  await page.keyboard.press("p");
  await dialog.waitFor();
  await draw();
  const frozen = await page.inputValue("#missionScrub");
  await page.check("#photoGrid");
  await draw();
  assert.equal(await page.inputValue("#missionScrub"), frozen);
  await page.keyboard.press("Escape");
  await page.waitForSelector('#playReplay[aria-label="Pause"]');
  await page.waitForFunction(t => +document.getElementById("missionScrub").value > +t, frozen);
  assert.equal(await page.inputValue("#missionRate"), "5");

  // The solar system has its own orthographic camera. Exercise a portrait
  // export with a reduced preview resolution and the interface already off.
  await page.click("#menuBtn");
  await page.click('#mainMenu [data-open="systemButton"]');
  await page.click("#viewBtn");
  await page.check("#lowQuality");
  await page.click("#closeView");
  await page.setViewportSize({ width: 360, height: 640 });
  await page.keyboard.press("h");
  await page.keyboard.press("p");
  await dialog.waitFor();
  await draw();
  const reduced = await display();
  assert.deepEqual(reduced.slice(0, 2), [270, 480]);
  await page.fill("#photoFov", "30");
  await page.fill("#photoDof", "50");
  await page.selectOption("#photoSize", "1920");
  await page.click("#togglePhoto");
  await capture([1080, 1920], reduced);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await draw();
  assert.ok(await page.isHidden("#menuBtn"));
  await page.keyboard.press("h");
  assert.ok(await page.isVisible("#systemPanel"));
  assert.deepEqual(errors, []);
  console.log("Photo mode framing, live and replay clocks, PNG export and restoration passed");
} finally {
  await browser.close();
}
