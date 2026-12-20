import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("screenshots", { recursive: true });
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({
    viewport: { width: 1150, height: 800 },
    deviceScaleFactor: 0.5,
  });
  p.setDefaultTimeout(65000);
  const errors = [];
  p.on("pageerror", (e) => {
    console.error(e);
    errors.push(e.message);
  });
  p.on("console", (m) => {
    if (m.text().includes("Shader Error")) {
      console.log(m.text());
      errors.push(m.text());
    }
  });
  await p.goto(process.env.ORBIT_URL || "http://localhost:8080");
  for (const [body, target] of [
    ["Mars", "Phobos"],
    ["Moon", "Earth"],
    ["Titan", "Saturn"],
    ["Jupiter", "Io"],
    ["Sun", "Earth"],
  ]) {
    await p.click("#skyBtn");
    await p.selectOption("#subject", body);
    await p.click('[data-mode="ground"]');
    await p.waitForTimeout(350);
    console.log(body, await p.innerText("#observer"));
    assert.equal(await p.inputValue("#subject"), body);
    await p.screenshot({ path: "screenshots/view-ground" + body + ".jpg" });
    await p.click("#skyBtn");
    await p.selectOption("#object", target);
    await p.click("#track");
    await p.waitForFunction(
      (t) =>
        document
          .querySelector("#visibility")
          .textContent.includes("Tracking " + t),
      target,
    );
    console.log(await p.innerText("#visibility"));
    if (body === "Mars") {
      await p.check("#clearEarth");
      assert.match(await p.innerText("#clearLabel"), /Mars/);
      await p.selectOption("#object", "Gale Crater");
      await p.click("#goto");
      await p.waitForFunction(() =>
        document
          .querySelector("#visibility")
          .textContent.includes("Tracking Gale Crater"),
      );
    }
    await p.click("#closeSky");
    assert.ok(await p.isVisible("#observer"));
    if (body === "Moon") {
      await p.click("#location");
      await p.selectOption("#landmarks", "1");
      await p.click("#coords button");
      assert.match(await p.innerText("#location"), /Apollo 12/);
      await p.click('[data-mode="third"]');
      await p.click('[data-mode="ground"]');
      assert.match(await p.innerText("#location"), /Apollo 12/);
      await p.click("#skyBtn");
      await p.fill("#findTarget", "Apollo 11");
      await p.locator("#matches button").first().click();
      await p.click("#pickLock");
      await p.waitForFunction(() =>
        document
          .querySelector("#visibility")
          .textContent.includes("Tracking Apollo 11"),
      );
      await p.click("#dismissPick");
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
