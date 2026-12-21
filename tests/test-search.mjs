import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage();
  p.setDefaultTimeout(9000);
  await p.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  await p.goto(process.env.ORBIT_URL || "http://localhost:8080");
  for (const name of ["London", "Sirius", "Jupiter"]) {
    await p.click("#skyBtn");
    await p.fill("#findTarget", name);
    await p.waitForSelector("#matches button");
    if (name === "London")
      assert.ok((await p.locator("#matches button").count()) > 1);
    await p.keyboard.press("Enter");
    assert.equal(await p.innerText("#pickName"), name);
    await p.waitForSelector("#wiki");
    console.log((await p.innerText("#pickText")).slice(0, 80));
    await p.click(name === "London" ? "#pickLock" : "#pickGoto");
    await p.waitForFunction(() =>
      document.querySelector("#visibility").textContent.startsWith("Tracking"),
    );
    assert.ok((await p.innerText("#visibility")).includes(name));
    await p.click("#pickLock");
    await p.click("#dismissPick");
  }
} finally {
  await b.close();
}
