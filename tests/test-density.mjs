import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({
  args: process.platform === "darwin"
    ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
});
const errors = [];
async function open(hasTouch = false) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 }, hasTouch,
    deviceScaleFactor: 0.65, reducedMotion: "reduce",
  });
  page.on("pageerror", error => errors.push(error.message));
  await page.route(/^https:/, route => route.abort());
  await page.goto(process.env.ORBIT_URL || "http://127.0.0.1:8080");
  await page.waitForSelector("#loading", { state: "detached" });
  return page;
}
try {
  const page = await open();
  const density = page.getByRole("combobox", { name: "UI density", exact: true });
  const scale = page.locator("#uiScale");
  const current = () => page.getAttribute("html", "data-density");
  const settings = async () => {
    if (await page.isHidden("#viewMenu")) await page.click("#viewBtn");
  };
  const metrics = () => page.evaluate(() => {
    const style = id => getComputedStyle(document.getElementById(id));
    return [document.getElementById("uiDensity").offsetHeight, parseFloat(style("viewMenu").paddingLeft),
      parseFloat(style("timeForm").gap), style("uiDensity").fontSize, style("ui").zoom];
  });
  await settings();
  assert.equal(await current(), "compact");
  assert.equal(await density.inputValue(), "compact");
  assert.equal(await scale.inputValue(), "90");
  const options = [
    ["ultra-compact", 22, 6, 4], ["compact", 28, 10, 6],
    ["standard", 34, 14, 10], ["comfortable", 42, 20, 14],
  ];
  for (const [value, height, pad, gap] of options) {
    await density.selectOption(value);
    assert.equal(await current(), value);
    assert.deepEqual(await metrics(), [height, pad, gap, "13px", "0.9"]);
    assert.equal(await scale.inputValue(), "90");
  }
  await page.click("#undo");
  assert.equal(await current(), "standard");
  await page.click("#redo");
  assert.equal(await current(), "comfortable");
  await settings();
  await scale.fill("125");
  assert.equal(await current(), "comfortable");
  await page.reload();
  await page.waitForSelector("#loading", { state: "detached" });
  await settings();
  assert.equal(await current(), "comfortable");
  assert.equal(await scale.inputValue(), "125");
  await page.getByRole("button", { name: "Reset UI density to default" }).click();
  assert.equal(await current(), "compact");
  assert.equal(await scale.inputValue(), "125");
  await density.selectOption("standard");
  await page.click("#restore");
  assert.equal(await current(), "compact");
  assert.equal(await scale.inputValue(), "90");
  await page.keyboard.press("Escape");

  const tip = page.locator("#uiTooltip");
  await page.hover("#plus");
  await tip.waitFor({ state: "visible" });
  assert.match(await tip.innerText(), /Zoom in/);
  const r = await tip.boundingBox();
  assert.ok(r.x >= 0 && r.x + r.width <= 1440);
  await page.mouse.move(5, 5);
  await tip.waitFor({ state: "hidden" });
  assert.match(await page.getAttribute("#plus", "title"), /Zoom in/);
  await page.focus("#minus");
  await page.keyboard.press("Tab");
  await tip.waitFor({ state: "visible" });
  await page.keyboard.press("Escape");
  await tip.waitFor({ state: "hidden" });

  await settings();
  await page.setViewportSize({ width: 320, height: 568 });
  await scale.fill("150");
  for (const [value] of options) {
    await density.selectOption(value);
    assert.ok(await page.locator("#viewMenu").evaluate(el => el.scrollWidth <= el.clientWidth + 1),
      "Settings overflow at " + value);
    assert.ok(await density.evaluate(el => {
      const rect = el.getBoundingClientRect();
      return el.offsetWidth >= 122 && rect.bottom <= innerHeight && rect.top >= 0;
    }), "Keep the full option visible at " + value);
  }
  await page.evaluate(() => localStorage.setItem("orbit-panels", JSON.stringify({ density: "unknown", scale: 115 })));
  await page.reload();
  await page.waitForSelector("#loading", { state: "detached" });
  assert.equal(await current(), "compact");
  assert.equal(await scale.inputValue(), "115");
  await page.close();

  const touch = await open(true);
  assert.ok(await touch.locator("#windowRibbon button").first().evaluate(el => el.offsetHeight >= 32));
  await touch.tap("#viewBtn");
  await touch.selectOption("#uiDensity", "ultra-compact");
  assert.ok(await touch.locator("#uiDensity").evaluate(el => el.offsetHeight >= 36));
  assert.ok(await touch.locator("#closeView").evaluate(el => el.offsetHeight >= 36));
  assert.ok(await touch.isHidden("#uiTooltip"));
  await touch.selectOption("#uiDensity", "comfortable");
  await touch.locator("#uiScale").fill("100");
  await touch.tap("#closeView");
  await touch.setViewportSize({ width: 1366, height: 768 });
  const stats = await touch.locator("#telemetry").boundingBox();
  const track = await touch.locator("#map").boundingBox();
  assert.ok(stats.y + stats.height <= track.y, "Telemetry should clear the ground track");

  await touch.tap("#viewBtn");
  await touch.locator("#uiScale").fill("150");
  await touch.setViewportSize({ width: 568, height: 320 });
  await touch.tap("#closeView");
  for (const selector of ["#plus", "#minus", "#systemButton", "#reset", "nav button:last-child"])
    await touch.locator(selector).tap({ trial: true });
  assert.deepEqual(errors, []);
  console.log("UI density presets, scale, history, persistence, resets, tooltips and touch sizes verified");
} finally {
  await browser.close();
}
