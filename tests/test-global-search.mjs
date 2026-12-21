import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("screenshots", { recursive: true });
const b = await chromium.launch({
  args:
    process.platform === "darwin"
      ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
      : ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 1360, height: 850 },
    deviceScaleFactor: 0.65,
  });
  p.setDefaultTimeout(14000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e);
  });
  await p.goto(process.env.ORBIT_URL || "http://127.0.0.1:8080");
  const search = async (q) => {
    await p.keyboard.press("/");
    assert.ok(
      await p
        .locator("#globalSearch")
        .evaluate((el) => el === document.activeElement),
    );
    await p.fill("#globalSearch", q);
  };
  const action = async (label) => {
    await p.getByRole("button", { name: label, exact: true }).first().click();
    console.log(label);
  };
  const snap = async (n) =>
    p.screenshot({ path: "screenshots/search-" + n + ".jpg" });
  await p.click("#skyBtn");
  await p.fill("#findTarget", "Mars");
  await p.click("#matches button");
  await p.click("#pickLock");
  assert.equal(await p.inputValue("#subject"), "ISS");
  assert.equal(await p.inputValue("#object"), "Mars");
  assert.ok(await p.isVisible('[data-mode="third"].active'));
  await p.click("#viewBtn");
  assert(await p.isChecked("#animateView"));
  await p.fill("#viewDuration", "10000");
  assert.equal(await p.innerText("#durationLabel"), "10 s");
  await p.fill("#viewDuration", "50");
  await p.uncheck("#animateView");
  await p.reload();
  await p.click("#viewBtn");
  assert(await p.isDisabled("#viewDuration"));
  assert.equal(await p.inputValue("#viewDuration"), "50");
  await p.click("#restore");
  assert(await p.isChecked("#animateView"));
  assert.equal(await p.inputValue("#viewDuration"), "2000");
  await p.click("#viewBtn");
  await search("mars");
  assert.deepEqual(await p.locator("#globalResults .searchRow").first().locator("button").allTextContents(),
    ["Go to", "View from current location", "Zoom to"]);
  await p.keyboard.press("Enter");
  assert.equal(await p.inputValue("#subject"), "Mars");
  assert.equal(await p.getAttribute("#track", "aria-pressed"), "false");
  await search("Sirius");
  await action("Go to Sirius");
  assert.equal(await p.innerText("#pickName"), "Sirius");
  await p.click("#dismissPick");
  await search("starlink");
  await p.waitForSelector("#globalResults .sat");
  await snap("desktop");
  await action("Explore Starlink");
  await snap("program");
  await p.click("#programGroups");
  await p.fill("#filterProgram", "2023-056");
  await action("Explore Starlink 2023-056");
  await p.waitForSelector('#members [aria-label="Go to STARLINK-30107"]');
  await p.click("#programBack");
  await p.fill("#filterProgram", "30107");
  await action("Go to STARLINK-30107");
  assert.equal(await p.inputValue("#subject"), "56287");
  await search("Phobos");
  await action("Zoom to Phobos");
  await p.waitForFunction(() =>
    document
      .querySelector("#visibility")
      .textContent.startsWith("Tracking Phobos"),
  );
  await search("Apollo 12");
  await action("View from current location Apollo 12");
  await p.waitForFunction(() =>
    document
      .querySelector("#visibility")
      .textContent.startsWith("Tracking Apollo 12"),
  );
  await search("apollo");
  await action("Explore Apollo");
  await action("Go to Apollo 12");
  assert.equal(await p.inputValue("#subject"), "Moon");
  assert.ok(await p.isVisible('[data-mode="third"].active'));
  assert.equal(await p.innerText("#location span"), "Apollo 12");
  await search("Apollo 15");
  await action("View from current location Apollo 15");
  await search("London");
  await action("Go to London");
  assert.equal(await p.inputValue("#subject"), "Earth");
  assert.ok(await p.isVisible('[data-mode="third"].active'));
  await search("56288");
  await action("View from current location STARLINK-30106");
  await p.waitForFunction(() =>
    document
      .querySelector("#visibility")
      .textContent.startsWith("Tracking STARLINK-30106"),
  );
  await search("Starlink 6-2");
  await action("Go to Starlink 6-2");
  await p.waitForSelector("#mission");
  await p.setViewportSize({ width: 390, height: 844 });
  await search("mars");
  await snap("mobile");
  await action("View from current location Mars");
  assert.equal(await p.inputValue("#subject"), "56287");
  assert.equal(await p.inputValue("#object"), "Mars");
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
