import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("screenshots", { recursive: true });
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 820 } });
  const errors = [];
  p.on("pageerror", (error) => { errors.push(error.message); console.error(error); });
  p.setDefaultTimeout(15000);
  await p.goto(process.env.ORBIT_URL || "http://127.0.0.1:8080");
  const open = async () => {
    await p.click("#globalSearch");
    await p.click("#exploreMissions");
    await p.waitForSelector("#missionBrowser");
  };
  const choose = (name) => p.click('#missionList button[value="' + name + '"]');
  const snap = (name) => p.screenshot({ path: "screenshots/missions-" + name + ".jpg" });
  await p.click("#globalSearch");
  await p.locator("#searchFilters").getByLabel("All", { exact: true }).uncheck();
  await p.fill("#globalSearch", "unknown");
  await p.click("#exploreMissions");
  assert.equal(await p.locator("#missionList button").count(), 3);
  await p.waitForFunction(() => document.querySelector("#missionPicture").naturalWidth);
  await snap("desktop");
  for (const text of ["Astrobotic", "Starlink 6-2", "1960s"]) {
    await p.locator("#missionSuggestions").getByText(text, { exact: true }).click();
    assert.equal(await p.inputValue("#missionQuery"), text);
    assert.equal(await p.locator("#missionList button").count(), 1);
  }
  await p.fill("#missionQuery", "unknown");
  assert.ok(await p.isHidden("#missionDetail"));
  await p.fill("#missionQuery", "apollo 1969");
  await p.hover("#guidedLaunch");
  assert.match(await p.getAttribute("#guidedLaunch", "title"), /footage/);
  await p.click("#guidedLaunch");
  await p.waitForSelector("#guide");
  assert.equal(await p.inputValue("#subject"), "apollo11");
  await open();
  await choose("griffin1");
  await p.setViewportSize({ width: 390, height: 844 });
  await snap("mobile");
  assert.ok(await p.locator("#missionBrowser").evaluate(el => el.scrollWidth <= el.clientWidth));
  await p.click("#guidedLaunch");
  await p.waitForSelector("#eventGuide");
  await p.click("#eventForward");
  await p.waitForFunction(() => document.querySelector("#guidedEvents").selectedIndex === 1);
  await p.setViewportSize({ width: 1280, height: 820 });
  await open();
  await choose("56287");
  await p.click("#guidedLaunch");
  await p.waitForSelector("#eventGuide");
  assert.equal(await p.inputValue("#subject"), "56287");
  await open();
  await choose("apollo11");
  await p.click("#standardLaunch");
  assert.ok(await p.isHidden("#guide"));
  assert.ok(await p.isVisible("#mission"));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
