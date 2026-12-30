import { mkdirSync } from "node:fs";
mkdirSync("screenshots", { recursive: true });
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    deviceScaleFactor: 0.45,
    viewport: { width: 1050, height: 720 },
  });
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e);
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 180));
  });
  await p.goto(process.env.ORBIT_URL || "http://localhost:8080");
  await p.click("#skyBtn");
  assert.equal(await p.inputValue("#subject"), "ISS");
  for (const name of [
    "Saturn",
    "Io",
    "Phobos",
    "Titan",
    "Earth",
    "Sun",
    "Pluto",
    "Moon",
    "Mars",
  ]) {
    await p.selectOption("#subject", name);
    await p.waitForTimeout(400);
    await p.screenshot({ path: "screenshots/view-" + name + ".jpg" });
    console.log(name, await p.innerText("#hint"));
    if (name === "Earth") {
      const slider = p.locator("#fov");
      await slider.press("End");
      assert.equal(await p.innerText("#factor"), "2 m");
      await p.mouse.move(500, 320);
      await p.mouse.wheel(0, 500);
      await p.waitForFunction(
        () => document.querySelector("#factor").value !== "2 m",
      );
      await slider.press("Home");
      // Home stops at the 0.4× globe limit before solar system view.
      assert.equal(await p.innerText("#factor"), "257,695 mi (414,720 km)");
      await p.click("#reset");
      assert.equal(await p.innerText("#factor"), "6,597 mi (10,617 km)");
    }
    await p.click("#skyBtn");
  }
  await p.selectOption("#object", "Jupiter");
  await p.click("#track");
  await p.waitForFunction(() =>
    document
      .querySelector("#visibility")
      .textContent.includes("Tracking Jupiter"),
  );
  for (const name of [
    "Hubble Space Telescope",
    "HERMES-1",
    "Kennedy Space Center",
    "London",
  ]) {
    await p.fill("#findSubject", name);
    await p.locator("#subjectMatches button").first().click();
    console.log(await p.innerText("#subject option:checked"));
    await p.waitForTimeout(400);
    if (name === "HERMES-1") {
      assert.ok(await p.locator("body.satellite").count());
      await p.waitForFunction(() =>
        document.querySelector("#subjectNote").textContent.includes("HERMES Pathfinder · Family model"),
      );
    } else if (name.startsWith("Hubble"))
      assert.ok(await p.locator("body.satellite").count());
    else {
      assert.equal(await p.inputValue("#subject"), "Earth");
      assert.ok(await p.isVisible('[data-mode="third"].active'));
    }
    await p.click("#skyBtn");
  }
  await p.selectOption("#subject", "ISS");
  await p.click("#skyBtn");
  await p.fill("#findTarget", "Paris");
  await p.locator("#matches button").first().click();
  await p.click("#teleport");
  assert.ok(await p.isChecked("#lock"));
  assert.match(await p.innerText("#location"), /48\./);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
