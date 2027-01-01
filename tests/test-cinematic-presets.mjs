import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({
  args: process.platform === "darwin"
    ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/api/tle", route => route.fulfill({ path: "data/fallback.txt" }));
  await page.route(/^https:/, route => route.abort());
  await page.goto(process.env.ORBIT_URL || "http://127.0.0.1:8080");

  async function open() {
    await page.waitForSelector("#loading", { state: "detached" });
    await page.click("#menuBtn");
    await page.click("#openCinematic");
    await page.selectOption("#cinematicBehavior", "advanced");
  }
  async function output() {
    await page.click("#outputPresets summary");
    await page.waitForSelector("#newOutputPreset");
  }
  const settings = () => Promise.all(["Size", "Width", "Height", "Fps"].map(k => page.inputValue("#cinematic" + k)));
  const aspect = () => page.locator("#space").evaluate(canvas => canvas.width / canvas.height);
  const editor = page.locator("#outputEditor");

  await open();
  await page.click("#addShot");
  const before = await settings();
  const original = await aspect();
  await output();
  await page.click("#newOutputPreset");
  await page.fill("#outputName", "Lunar ultrawide");
  await page.fill("#outputWidth", "3441");
  await page.fill("#outputHeight", "1440");
  await page.fill("#outputFps", "48");
  await page.click("#saveOutputPreset");
  assert.ok(await editor.isVisible(), "Reject odd dimensions");
  await page.fill("#outputWidth", "3440");
  await page.fill("#outputFps", "48.5");
  await page.click("#saveOutputPreset");
  assert.ok(await editor.isVisible(), "Reject fractional frame rates");
  assert.deepEqual(await settings(), before);
  assert.ok(Math.abs(await aspect() - 3440 / 1440) < .01, "Show draft framing");
  await page.fill("#outputFps", "48");
  await page.click("#outputLock");
  await page.fill("#outputWidth", "1720");
  assert.equal(await page.inputValue("#outputHeight"), "720");
  await page.fill("#outputHeight", "1440");
  assert.equal(await page.inputValue("#outputWidth"), "3440");
  await page.click("#saveOutputPreset");
  await editor.waitFor({ state: "hidden" });
  const lunar = ["custom", "3440", "1440", "48"];
  assert.deepEqual(await settings(), lunar);
  assert.match(await page.textContent("#outputPresets summary"), /3440 × 1440 · 48 fps/);

  await page.click("#cinematicPresets summary");
  await page.fill("#presetName", "Arrival");
  await page.click("#saveScene");
  await page.locator("#presetInfo").filter({ hasText: "Saved" }).waitFor();
  await page.keyboard.press("Escape");
  assert.ok(await page.isVisible("#cinematicMode"));
  await page.reload();
  await open();
  await output();
  await page.locator("#defaultOutputs button", { hasText: "Full HD" }).click();
  assert.equal(await page.inputValue("#cinematicSize"), "1920x1080");
  assert.equal(await page.inputValue("#cinematicFps"), "30");
  await page.click("#cinematicPresets summary");
  await page.click("#presetScenes");
  await page.click("#loadPreset");
  assert.equal(await page.inputValue("#cinematicFps"), "30", "Scene load preserves output settings");
  const duration = await page.getAttribute("#shotScrub", "max");
  await output();
  await page.locator("#savedOutputs button", { hasText: "Lunar ultrawide" }).click();
  assert.deepEqual(await settings(), lunar);
  assert.equal(await page.getAttribute("#shotScrub", "max"), duration);

  await output();
  await page.click("#customOutput");
  await page.fill("#outputWidth", "1080");
  await page.fill("#outputHeight", "1920");
  await page.keyboard.press("Escape");
  await editor.waitFor({ state: "hidden" });
  await page.waitForFunction(() => {
    const canvas = document.getElementById("space");
    return Math.abs(canvas.width / canvas.height - 3440 / 1440) < .01;
  });
  assert.deepEqual(await settings(), lunar, "Cancelling restores both framing and settings");

  await page.setViewportSize({ width: 390, height: 760 });
  await output();
  await page.click("#manageOutputs");
  await page.getByRole("button", { name: "Edit Lunar ultrawide" }).click();
  await page.fill("#outputName", "Wide");
  await page.fill("#outputFps", "60");
  await page.click("#saveOutputPreset");
  assert.equal(await page.inputValue("#cinematicFps"), "60");
  await output();
  assert.equal(await page.locator("#savedOutputs .outputRow").count(), 1);
  await page.click("#manageOutputs");
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Delete Wide" }).click();
  assert.equal(await page.locator("#savedOutputs .outputRow").count(), 0);
  await page.locator("#defaultOutputs button", { hasText: "Full HD" }).click();
  assert.ok(Math.abs(await aspect() - original) < .01);
  assert.deepEqual(errors, []);
  console.log("Output preset validation, framing, editing, persistence and scene independence passed");
} finally {
  await browser.close();
}
