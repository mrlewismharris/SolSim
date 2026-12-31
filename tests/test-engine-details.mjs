import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({
  args: process.platform === "darwin"
    ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 860 }, hasTouch: true });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("https://**/*", r => r.abort());
  await page.goto(process.env.ORBIT_URL || "http://127.0.0.1:8080");
  await page.waitForSelector("#loading", { state: "detached" });
  await page.click("#menuBtn");
  await page.click("#exploreMissions");
  await page.click('#missionList button[value="apollo11"]');
  await page.click("#standardLaunch");
  await page.click("#playReplay");
  const panel = page.locator("#engineStatus");
  const group = key => panel.locator('[data-stage="' + key + '"]');
  const tip = panel.getByRole("tooltip");
  const check = async name => {
    await tip.waitFor();
    const text = await tip.innerText();
    assert.ok(text.includes(name), text);
    assert.match(text, /\d+ of \d+ firing/);
    assert.match(text, /Throttle\s+[\d.]+%/);
    assert.match(text, /Fuel remaining\s+[\d.]+%/);
    const rect = await tip.boundingBox();
    assert.ok(rect.y >= 0 && rect.y + rect.height < (await panel.boundingBox()).y);
    assert.ok(rect.x >= 0 && rect.x + rect.width <= page.viewportSize().width);
  };
  const sps = "Service Propulsion System";
  const csm = "Command and Service Module Reaction Control System";
  const lm = "Lunar Module Reaction Control System";
  // Advance without moving focus, as playback would. S-II survives the
  // staging change and should stay pinned in either direction.
  const advance = t => page.locator("#missionScrub").evaluate((input, seconds) => {
    input.value = seconds;
    input.dispatchEvent(new Event("input"));
  }, t);
  await group("second").focus();
  for (const [t, stage] of [[180, "third"], [150, "first"]]) {
    await advance(t);
    await group(stage).waitFor();
    await check("Saturn V second stage");
    assert.equal(await page.evaluate(() => document.activeElement.dataset.stage), "second");
  }
  await page.keyboard.press("Escape");
  await page.selectOption("#phaseJump", "pdi");
  await group("descent").waitFor();
  assert.equal(await panel.getByRole("button").count(), 4);
  await group("service").locator(".engineName").hover();
  assert.equal(await tip.innerText(), sps);
  await group("service").locator(".engineGauge.throttle").hover();
  assert.match(await tip.innerText(), /^Throttle\s+[\d.]+%$/);
  await page.mouse.move(0, 0);
  await tip.waitFor({ state: "hidden" });
  await group("service").focus();
  await check(sps);
  await page.keyboard.press("Tab");
  await check(csm);
  await page.keyboard.press("Escape");
  assert.equal(await tip.count(), 0);
  assert.ok(await page.isVisible("#mission"));
  const before = await page.getAttribute("#quickPlayback", "aria-label");
  await page.keyboard.press("Space");
  assert.notEqual(await page.getAttribute("#quickPlayback", "aria-label"), before);
  assert.equal(await tip.count(), 0);
  await page.keyboard.press("Enter");
  await check(csm);
  await page.keyboard.press("Enter");
  assert.equal(await tip.count(), 0);

  await page.setViewportSize({ width: 390, height: 844 });
  await group("eagle").tap();
  await check(lm);
  await group("service").tap();
  await check(sps);
  await group("service").tap();
  assert.equal(await tip.count(), 0);
  await group("descent").tap();
  await check("Lunar Module Descent Propulsion System");
  const initial = await tip.innerText();
  await page.locator("#phaseJump").evaluate(el => {
    el.value = "touch";
    el.dispatchEvent(new Event("change"));
  });
  await page.waitForFunction(before =>
    document.querySelector("#engineDetail")?.innerText !== before, initial);
  await check("Lunar Module Descent Propulsion System");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
