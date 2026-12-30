import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

mkdirSync("screenshots", { recursive: true });
const browser = await chromium.launch({
  args: process.platform === "darwin"
    ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
});

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 820 } });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const url = process.env.ORBIT_URL || "http://127.0.0.1:8080";
  const context = page.context();
  const name = "solsim-whats-new-seen";
  const cookie = async () => (await context.cookies(url)).find(c => c.name === name);
  const dialog = page.getByRole("dialog", { name: "What's New" });
  const dot = page.locator("#whatsNewDot");
  const list = page.locator("#whatsNewList");
  const openMenu = async unread => {
    await page.goto(url);
    await page.waitForSelector("#loading", { state: "detached" });
    assert.ok(await page.isHidden("#whatsNewDialog"));
    await page.click("#menuBtn");
    await page.waitForSelector("#openWhatsNew");
    assert.equal(await dot.isVisible(), unread);
  };

  await openMenu(true);
  assert.equal(await cookie(), undefined);
  await page.locator("#mainMenu").screenshot({ path: "screenshots/whats-new-menu.png" });
  await page.click("#openWhatsNew");
  await dialog.waitFor();
  assert.ok(await page.isHidden("#mainMenu"));
  const dates = await list.locator("time").evaluateAll(nodes => nodes.map(t => t.dateTime));
  assert.ok(dates.length > 0 && dates.every(date => Number.isFinite(Date.parse(date))));
  assert.deepEqual(dates, [...dates].sort().reverse());
  for (const title of ["Features", "Missions", "Fixes"]) {
    assert.ok(await dialog.getByRole("heading", { name: title }).count());
  }
  const saved = await cookie();
  assert.equal(saved.value, dates[0]);
  assert.ok(saved.expires > Date.now() / 1000);
  await dialog.screenshot({ path: "screenshots/whats-new.png" });
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.equal(await page.evaluate(() => document.activeElement.id), "menuBtn");
  await page.click("#menuBtn");
  assert.ok(await dot.isHidden());

  await openMenu(false);
  // Even an update seconds later on the same day should restore the dot.
  const earlier = new Date(Date.parse(saved.value) - 1000).toISOString().replace(".000Z", "Z");
  await context.addCookies([{ url, name, value: earlier }]);
  await page.setViewportSize({ width: 360, height: 640 });
  await openMenu(true);
  assert.equal((await cookie()).value, earlier);
  await page.click("#openWhatsNew");
  await dialog.waitFor();
  assert.equal((await cookie()).value, dates[0]);
  assert.ok(await list.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight > el.clientHeight));
  await page.screenshot({ path: "screenshots/whats-new-mobile.png" });
  await list.evaluate(el => el.scrollTop = el.scrollHeight);
  await page.click("#closeWhatsNew");
  await page.click("#menuBtn");
  await page.click("#openWhatsNew");
  assert.equal(await list.evaluate(el => el.scrollTop), 0);

  await page.addInitScript(() => Object.defineProperty(document, "cookie", {
    get() { throw new DOMException("Cookies blocked", "SecurityError"); },
    set() { throw new DOMException("Cookies blocked", "SecurityError"); },
  }));
  await openMenu(true);
  await page.click("#openWhatsNew");
  await dialog.waitFor();
  await page.click("#closeWhatsNew");
  await page.click("#menuBtn");
  assert.ok(await dot.isHidden());
  assert.deepEqual(errors, []);
  console.log("What's New menu, dates, cookie persistence and mobile layout passed");
} finally {
  await browser.close();
}
