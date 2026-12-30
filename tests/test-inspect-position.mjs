// Run directly against source, or set ORBIT_URL for a production server.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";

const server = process.env.ORBIT_URL ? null : await createServer({
  server: { host: "127.0.0.1", port: 0, hmr: false, watch: null },
});
let browser, release;
try {
  await server?.listen();
  const url = process.env.ORBIT_URL || server.resolvedUrls.local[0];
  browser = await chromium.launch({
    channel: process.platform === "win32" ? "msedge" : undefined,
    args: process.platform === "darwin"
      ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
      : ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({
    viewport: { width: 1280, height: 850 }, deviceScaleFactor: .65, reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", err => errors.push(err.message));
  // Keep the map and corner controls clear of the Earth pick locations.
  await page.addInitScript(() => localStorage.setItem("orbit-panels", JSON.stringify({
    "#map": false, "#telemetry": false, "#navball": false, "#zoom": false,
    lowQuality: true, scale: 90,
  })));
  await page.route(u => u.origin !== new URL(url).origin, route => route.abort());
  await page.route("**/api/tle", route => route.fulfill({ path: "data/fallback.txt" }));
  const pending = new Promise(resolve => { release = resolve; });
  await page.route("https://en.wikipedia.org/**", async route => {
    const geo = route.request().url().includes("/w/api.php");
    if (!geo) await pending;
    await route.fulfill({
      headers: { "Access-Control-Allow-Origin": "*" },
      json: geo ? { query: { geosearch: [] } } : {
        title: "Earth", extract: "A long description. ".repeat(100),
        content_urls: { desktop: { page: "https://en.wikipedia.org/wiki/Earth" } },
      },
    });
  });
  await page.goto(url);
  await page.waitForSelector("#loading", { state: "detached" });
  await page.click("[data-mode=bird]");
  const card = page.locator("#inspect");
  const close = async () => {
    await page.keyboard.press("Escape");
    await card.waitFor({ state: "hidden" });
  };
  async function pick(x, y) {
    assert.equal(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.id, [x, y]),
      "space", `Canvas pick at ${x}, ${y}`);
    await page.mouse.click(x, y);
    await page.mouse.move(920, 350);
    await card.waitFor();
    await page.waitForSelector("#pickFacts:text('Earth surface')");
  }
  function near(value, expected, label) {
    assert.ok(Math.abs(value - expected) < 1.5, `${label} expected ${expected}, got ${value}`);
  }
  async function bounds() {
    // Allow ResizeObserver to process content and UI changes before measuring.
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    const box = await card.boundingBox(), ui = await page.locator("#ui").boundingBox();
    assert.ok(box.x >= ui.x - 1 && box.y >= ui.y - 1 &&
      box.x + box.width <= ui.x + ui.width + 1 && box.y + box.height <= ui.y + ui.height + 1,
      JSON.stringify({ box, ui }));
    return box;
  }
  async function anchored(x, y, left = false, above = false) {
    const box = await bounds();
    near(left ? box.x + box.width : box.x, x + (left ? -12 : 12), "Horizontal anchor");
    near(above ? box.y + box.height : box.y, y + (above ? -12 : 12), "Vertical anchor");
    return box;
  }

  // Keep the original click through the double-click delay and the network response.
  await pick(32, 130);
  await page.waitForSelector("#pickText:text('Loading')");
  await anchored(32, 130);
  release();
  await page.waitForSelector("#pickText:text('A long description')");
  const initial = await anchored(32, 130);
  const title = await page.locator("#pickName").boundingBox();
  await page.mouse.move(title.x + 15, title.y + 5);
  await page.mouse.down();
  await page.mouse.move(title.x + 95, title.y + 45, { steps: 3 });
  await page.mouse.up();
  const moved = await bounds();
  near(moved.x, initial.x + 80, "Dragged left edge");
  near(moved.y, initial.y + 40, "Dragged top edge");
  await close();

  // A new pick must leave manual placement and flip each axis independently.
  for (const [x, y] of [[1252, 150], [32, 690], [1252, 690]]) {
    await pick(x, y);
    await page.waitForSelector("#wiki");
    await anchored(x, y, x > 1000, y > 500);
    if (x !== 1252 || y !== 690) await close();
  }
  const before = await bounds();
  await page.click("#pickLock");
  await page.waitForSelector("#pickStatus");
  const after = await anchored(1252, 690, true, true);
  assert.ok(after.height > before.height, "Tracking status should increase the card height");
  await page.click("#pickLock");
  await close();

  // Opening the settings drawer changes the available area at the same viewport size.
  await pick(600, 140);
  await anchored(600, 140);
  await page.keyboard.press("s");
  await page.fill("#uiScale", "150");
  const large = await anchored(600, 140, true);
  assert.ok(large.width > initial.width * 1.5);
  await page.click("#closeView");
  await anchored(600, 140);
  await page.setViewportSize({ width: 390, height: 720 });
  await bounds();
  await close();
  await pick(182, 390);
  const narrow = await bounds();
  assert.ok(narrow.width > 220 && narrow.height > 400, "Neither side has room at phone width");
  await page.click("#dismissPick");
  await card.waitFor({ state: "hidden" });
  assert.deepEqual(errors, []);
  console.log("Inspector click placement, drag, growth, UI scaling and viewport bounds passed.");
} finally {
  release?.();
  await browser?.close();
  await server?.close();
}
