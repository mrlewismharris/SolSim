import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("screenshots", { recursive: true });
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    deviceScaleFactor: 0.45,
    viewport: { width: 1180, height: 800 },
  });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e);
  });
  p.setDefaultTimeout(60000);
  await p.goto(process.env.ORBIT_URL || "http://localhost:8080");
  await p.waitForSelector('#object option[value="20580"]', {
    state: "attached",
  });
  await p.click('[data-mode="ground"]');
  const site = await p.innerText("#location");
  await p.click("#skyBtn");
  const ids = (sel) =>
    p.locator(sel).evaluateAll((nodes) => nodes.map((n) => n.value));
  assert.deepEqual(
    await ids("#object [data-fleet] option"),
    await ids('#subject optgroup[label^="Satellites"] option'),
  );
  await p.selectOption("#object", "20580");
  await p.click("#goto");
  await p.waitForFunction(() =>
    document
      .querySelector("#visibility")
      .textContent.startsWith("Tracking Hubble"),
  );
  assert.equal(await p.innerText("#location"), site);
  console.log(await p.innerText("#visibility"));
  await p.check("#clearEarth");
  await p.click("#closeSky");
  await p.screenshot({ path: "screenshots/target-hubble.jpg" });
  await p.click("#skyBtn");
  await p.selectOption("#subject", "20580");
  await p.click("#skyBtn");
  assert.ok(await p.locator('#object option[value="20580"]').isDisabled());
  const starlink = await p
    .locator("#object [data-fleet] option")
    .filter({ hasText: "Starlink V2" })
    .getAttribute("value");
  for (const id of [starlink, "ISS"]) {
    await p.selectOption("#object", id);
    await p.click("#track");
    await p.waitForFunction(() =>
      document.querySelector("#visibility").textContent.startsWith("Tracking"),
    );
    console.log(await p.innerText("#visibility"));
    assert.equal(await p.inputValue("#subject"), "20580");
    assert.ok(await p.locator('[data-mode="third"].active').count());
    await p.click("#track");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
