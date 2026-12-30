import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: process.platform === "darwin"
    ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  p.on("pageerror", console.error);

  p.setDefaultTimeout(6500);
  await p.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  await p.goto(process.env.ORBIT_URL || "http://localhost:8080");
  await p.click("#dateBtn");
  await p.fill("#when", "2026-12-17T13:10:00");
  await p.click("#timeForm button");
  for (const name of ["Earth", "Moon", "Jupiter", "Sirius"]) {
    await p.click("#reset");
    if (name === "Earth") await p.click("[data-mode=bird]");
    else {
      await p.click("#skyBtn");
      await p.selectOption("#object", name);
      await p.click("#track");
      await p.waitForTimeout(300);
      if (await p.isVisible("#clearLabel")) await p.check("#clearEarth");
      await p.click("#closeSky");
    }
    await p.waitForTimeout(350);
    await p.mouse.click(640, 400);
    await p.waitForSelector("#wiki");
    console.log(
      await p.innerText("#pickName"),
      (await p.innerText("#pickText")).slice(0, 90),
    );
    if (name !== "Earth") assert.equal(await p.innerText("#pickName"), name);
    await p.click("#pickGoto");
    await p.waitForSelector("#pickStatus:text('Flying to')");
    await p.waitForSelector("#pickStatus:text('Flying to')", {state:"hidden"});
    assert.ok(parseFloat(await p.innerText("#factor")) > 1);
    assert.equal(await p.innerText("#pickLock"), "Unlock");
    assert.ok(await p.innerText("#pickStatus"));
    assert.equal(await p.getAttribute("#track", "aria-pressed"), "true");
    if (name === "Earth") {
      await p.click("#dateBtn");
      await p.fill("#when", "2026-12-17T13:11:00");
      await p.click("#timeForm button");
      await p.waitForTimeout(350);
      await p.mouse.click(640, 400);
      await p.waitForSelector("#pickName:text-is('-9.907°, 16.804°')");
      await p.click("#pickLock");
    }
    await p.click("#pickLock");
    await p.click("#dismissPick");
  }
} finally {
  await b.close();
}
