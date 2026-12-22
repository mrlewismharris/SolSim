import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  await page.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  const url = process.env.ORBIT_URL || "http://localhost:8080";
  await page.goto(url);
  const slider = page.locator("#uiScale");
  assert.equal(await slider.inputValue(), "90");
  const rect = (id) => page.locator(id).boundingBox();
  await page.keyboard.press("s");
  const waitForDrawer = () => page.waitForFunction(() => {
    const menu = document.querySelector("#viewMenu").getBoundingClientRect();
    const ui = document.querySelector("#ui").getBoundingClientRect();
    return Math.abs(menu.right - innerWidth) < 1 && Math.abs(ui.right - menu.left) < 1;
  });
  await waitForDrawer();
  // Docking can trigger the compact zoom control at the same viewport size.
  const zoomScale = () => page.locator("#zoom").evaluate(
    (el) => el.getBoundingClientRect().width / el.offsetWidth,
  );
  const before = await zoomScale();
  const track = await rect("#uiScale");
  await page.mouse.move(track.x + track.width / 3, track.y + track.height / 2);
  await page.mouse.down();
  await page.mouse.move(track.x + track.width - 2, track.y + track.height / 2, {
    steps: 5,
  });
  assert.equal(await page.innerText("#scaleValue"), "150%");
  assert.deepEqual(await rect("#uiScale"), track);
  assert.ok((await zoomScale()) > before * 1.45);
  assert.equal((await rect("#space")).width, 1280);
  await page.mouse.up();
  await page.reload();
  await page.keyboard.press("s");
  await waitForDrawer();
  assert.equal(await slider.inputValue(), "150");
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    for (const value of ["150", "75", "100"]) {
      await slider.fill(value);
      for (const selector of [
        "#globalSearch",
        "#skyBtn",
        "#viewBtn",
        "#viewMenu",
        "nav",
        "#zoom",
      ]) {
        const box = await rect(selector);
        assert.ok(
          box.x >= 0 &&
            box.x + box.width <= width + 1 &&
            box.y >= 0 &&
            box.y + box.height <= 801,
          selector + " " + width + " " + value,
        );
      }
    }
  }
  await page.click("#closeView");
  await page.waitForSelector("#viewMenu", {state: "hidden"});
  await page.keyboard.press("s");
  await slider.fill("125");
  await page.click("#restore");
  assert.equal(await slider.inputValue(), "90");
} finally {
  await browser.close();
}
