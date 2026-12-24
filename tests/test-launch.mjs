import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("screenshots", { recursive: true });
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await b.newPage({
    viewport: { width: 1280, height: 840 },
    deviceScaleFactor: 0.35,
  });
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e);
  });
  p.on("console", (m) => {
    if (m.text().includes("Shader Error")) {
      errors.push(m.text());
      console.log(m.text());
    }
  });
  await p.goto(process.env.ORBIT_URL || "http://localhost:8080");
  await p.click("#globalSearch");
  await p.click("#exploreMissions");
  await p.click('#missionList button[value="56287"]');
  await p.click("#standardLaunch");
  await p.click("#playReplay");
  await p.check("#followBooster");
  const dock = p.locator("#missionDock");
  assert.equal(await dock.inputValue(), "left");
  for (const position of ["left", "bottom", "right"]) {
    await dock.selectOption(position);
    const { x, y, width, height } = await p.locator("#mission").boundingBox();
    assert.ok(Math.abs(y + height - 840) < 1);
    if (position === "bottom") {
      assert.equal(x, 0);
      assert.ok(Math.abs(width - 1280) < 1);
    } else {
      assert.equal(y, 0);
      assert.ok(Math.abs(position === "left" ? x : x + width - 1280) < 1);
    }
    assert.equal(
      await p.locator("#events").evaluate((el) => getComputedStyle(el).flexDirection),
      position === "bottom" ? "row" : "column",
    );
    assert.ok(await p.isChecked("#followBooster"));
  }
  await dock.selectOption("left");
  for (const t of [-3600, -5, 4, 72, 151, 189, 380, 505, 516, 3920, 3983]) {
    await p.locator("#missionScrub").fill(String(t));
    await p.waitForFunction(
      (t) =>
        document.querySelector("#clock").textContent ===
        new Date(Date.parse("2023-04-19T14:31:00Z") + 1000 * t)
          .toISOString()
          .slice(11, 19),
      t,
    );
    assert.equal(
      await p.innerText("#flightStage"),
      t < 148
        ? "Falcon 9"
        : t >= 3913
          ? "STARLINK-30107"
          : t >= 363 && t < 511
            ? "Booster recovery"
            : "Upper stage",
    );
    console.log(
      t,
      await p.innerText("#missionTime"),
      await p.innerText("#flightStage"),
    );
    await p.screenshot({ path: "screenshots/view-t" + t + ".jpg" });
  }
  await p.click('[data-event="split"]');
  await p.waitForFunction(
    () => document.querySelector("#missionTime").textContent === "T+00:02:28",
  );
  await p.click("#exitReplay");
  assert.ok(await p.isVisible("#skyBtn"));
  assert.equal(await p.inputValue("#subject"), "56287");
  assert.equal(await p.innerText("#clock"), "14:33:28");
  await p.waitForSelector("#launchSelected");
  await p.click("#dateBtn");
  await p.fill("#when", "2023-04-19T14:37:20");
  await p.click("#timeForm button");
  await p.click("#launchSelected");
  await p.waitForFunction(
    () =>
      document.querySelector("#flightStage").textContent === "Booster recovery",
  );
  await p.selectOption("#missionRate", "-100");
  await p.waitForFunction(
    () => document.querySelector("#flightStage").textContent === "Upper stage",
  );
  assert.equal(await p.inputValue("#rate"), "-100");
  await p.click("#playReplay");
  await p.setViewportSize({ width: 390, height: 844 });
  await p.click("#playReplay");
  assert.ok(await p.isVisible("#exitReplay"));
  assert.ok(
    await p
      .locator("#mission")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  );
  await p.screenshot({ path: "screenshots/view-mobile-launch.jpg" });
  await p.keyboard.press("Escape");
  assert.equal(await p.inputValue("#subject"), "56287");
  assert.ok(await p.isHidden("#mission"));
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
