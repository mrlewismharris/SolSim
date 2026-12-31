import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("screenshots", { recursive: true });
const browser = await chromium.launch({
  args: process.platform === "darwin"
    ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 820 } });
  const errors = [];
  p.on("pageerror", (error) => { errors.push(error.message); console.error(error); });
  p.setDefaultTimeout(90000);
  await p.goto(process.env.ORBIT_URL || "http://127.0.0.1:8080");
  await p.waitForSelector("#loading", { state: "detached" });
  const open = async () => {
    await p.click("#menuBtn");
    await p.click("#exploreMissions");
    await p.waitForSelector("#missionBrowser");
  };
  const choose = (name) => p.click('#missionList button[value="' + name + '"]');
  const snap = (name) => p.screenshot({ path: "screenshots/missions-" + name + ".jpg" });
  const trigger = p.getByRole("button", { name: "Main menu", exact: true });
  const userGuide = p.getByRole("button", { name: "User Guide", exact: true });
  for (const width of [390, 1280]) {
    await p.setViewportSize({ width, height: 820 });
    const menu = await trigger.boundingBox();
    const undo = await p.locator("#undo").boundingBox();
    assert.ok(menu.x >= 0 && menu.x + menu.width <= undo.x && Math.abs(menu.y - undo.y) < 2);
    await trigger.click();
    await p.waitForFunction(() => Math.abs(document.querySelector("#mainMenu").getBoundingClientRect().left) < 1);
    assert.equal(await p.getAttribute("#menuBtn", "aria-expanded"), "true");
    assert.ok(await p.locator("#mainMenu").evaluate(el => el.scrollWidth <= el.clientWidth));
    assert.ok(await userGuide.isVisible());
    assert.ok(await p.locator("#exploreMissions").evaluate(tile => {
      const style = getComputedStyle(tile);
      return style.backgroundOrigin.split(", ").every(x => x === "border-box") &&
        style.backgroundRepeat.split(", ").every(x => x === "no-repeat");
    }));
    await p.keyboard.press("Escape");
    await p.waitForSelector("#mainMenu", { state: "hidden" });
    assert.equal(await p.evaluate(() => document.activeElement.id), "menuBtn");
  }
  const guideURL = "https://mrlewismharris.github.io/SolSim/";
  const simURL = p.url();
  await p.context().route(guideURL, route => route.fulfill({ contentType: "text/html", body: "User Guide" }));
  await trigger.click();
  const [guideTab] = await Promise.all([p.waitForEvent("popup"), userGuide.click()]);
  await guideTab.waitForURL(guideURL);
  assert.equal(await guideTab.evaluate(() => window.opener), null);
  await guideTab.close();
  assert.equal(p.url(), simURL);
  assert.ok(await p.isHidden("#mainMenu"));
  await p.click("#globalSearch");
  await p.locator("#searchFilters").getByLabel("All", { exact: true }).uncheck();
  await p.fill("#globalSearch", "unknown");
  assert.equal(await p.locator("#globalResults #exploreMissions").count(), 0);
  await open();
  assert.ok(await p.isHidden("#globalResults"));
  assert.ok(await p.isHidden("#mainMenu"));
  assert.equal(await p.locator("#missionList button").count(), 10);
  await p.waitForFunction(() => document.querySelector("#missionPicture").naturalWidth);
  await snap("desktop");
  for (const text of ["Astrobotic", "Starlink 6-2", "Starlink Group 31-3", "Vostok"]) {
    await p.locator("#missionSuggestions").getByText(text, { exact: true }).click();
    assert.equal(await p.inputValue("#missionQuery"), text);
    assert.equal(await p.locator("#missionList button").count(), 1);
  }
  for (const [query, expected] of [
    ["1920s", ["spirit"]], ["Lindbergh", ["spirit"]], ["NX211", ["spirit"]], ["Spirit of St Louis", ["spirit"]],
    ["1970s", ["sr71"]], ["SR-71", ["sr71"]], ["Joersz", ["sr71"]],
    ["1900s", ["wrightFlyer"]], ["Kitty Hawk", ["wrightFlyer"]], ["Wilbur Wright", ["wrightFlyer"]],
    ["1960s", ["vostok1", "soyuz5", "apollo11"]], ["Soyuz-5", ["soyuz5"]], ["wire recorder", ["soyuz5"]], ["Vostok-1", ["vostok1"]], ["Gagarin", ["vostok1"]],
    ["8K72K", ["vostok1"]], ["Восток", ["vostok1"]],
    ["Sputnik-1", ["sputnik1"]], ["1950s", ["sputnik1"]], ["PS-1", ["sputnik1"]],
    ["8K71PS", ["sputnik1"]], ["Спутник", ["sputnik1"]], ["Moon", ["apollo11", "griffin1"]], ["lunar landing", ["apollo11", "griffin1"]],
    ["NASA", ["apollo11"]], ["Armstrong", ["apollo11"]], ["apOLLo11", ["apollo11"]],
    ["Griffin1", ["griffin1"]], ["Starlink62", ["56287"]],
    ["SpaceX", ["56287", "starlink313", "griffin1"]], ["SpaceX 2023", ["56287"]],
    ["Tranquility", ["apollo11"]], ["Starlink 31-3", ["starlink313"]],
    ["Falcon 9", ["56287"]], ["Lunar Module", ["apollo11"]],
    ["flight16", ["starlink313"]], ["Starlink 31‑3", ["starlink313"]],
    ["CSM", ["apollo11"]], ["NASA Apollo 11", ["apollo11"]],
  ]) {
    await p.fill("#missionQuery", query);
    assert.deepEqual(await p.locator("#missionList button[value]").evaluateAll(
      buttons => buttons.map(b => b.value)), expected, query);
  }
  await p.fill("#missionQuery", "Moon");
  await p.keyboard.press("ArrowDown");
  await p.keyboard.press("Home");
  assert.equal(await p.evaluate(() => document.activeElement.value), "apollo11");
  await p.keyboard.press("ArrowDown");
  assert.equal(await p.evaluate(() => document.activeElement.value), "griffin1");
  assert.equal(await p.innerText("#selectedMission"), "Griffin-1");
  await p.keyboard.press("Tab");
  assert.equal(await p.evaluate(() => document.activeElement.id), "standardLaunch");
  await p.fill("#missionQuery", "unknown");
  assert.ok(await p.isHidden("#missionDetail"));
  await p.getByRole("button", { name: "Show all missions" }).click();
  assert.equal(await p.inputValue("#missionQuery"), "");
  assert.equal(await p.locator("#missionList button").count(), 10);
  for (const [id, preview] of [["spirit", /wing icing/], ["sr71", /inlet unstart/], ["soyuz5", /wire recorder/], ["wrightFlyer", /all four flights/], ["vostok1", /two separate landings/], ["sputnik1", /radio signal/], ["apollo11", /footage, radio and captions/],
    ["griffin1", /Written highlights.*rover/], ["56287", /Written highlights.*deployment/],
    ["starlink313", /optional Flight 16 webcast/]]) {
    await choose(id);
    assert.ok(await p.isVisible("#guidePreview"));
    assert.match(await p.innerText("#guidePreview"), preview);
    assert.match(await p.innerText("#guidePreview"), /Automatic cameras/);
  }
  await p.fill("#missionQuery", "apollo 1969");
  await p.hover("#guidedLaunch");
  assert.match(await p.getAttribute("#guidedLaunch", "title"), /footage/);
  await p.click("#guidedLaunch");
  await p.waitForSelector("#guide");
  assert.equal(await p.inputValue("#subject"), "apollo11");
  await p.waitForFunction(() => document.querySelector("#autoBroadcast").checked);
  await p.uncheck("#autoBroadcast");
  assert.ok(!(await p.isChecked("#autoBroadcast")));
  await open();
  await choose("griffin1");
  await p.setViewportSize({ width: 390, height: 844 });
  await snap("mobile");
  assert.ok(await p.locator("#missionBrowser").evaluate(el => el.scrollWidth <= el.clientWidth));
  await p.click("#guidedLaunch");
  await p.waitForSelector("#eventGuide");
  await p.waitForFunction(() => document.querySelector("#autoBroadcast").checked);
  // Exercise the bottom timeline layout on a narrow screen.
  await p.selectOption("#missionDock", "bottom");
  const highlights = p.getByRole("checkbox", { name: "Highlights" });
  assert.ok(await highlights.isVisible() && await highlights.isChecked());
  assert.ok(await p.isHidden("#guideVoice"));
  const timeline = await p.locator("#mission").boundingBox();
  const cameras = await p.locator("nav").boundingBox();
  assert.ok(cameras.y + cameras.height <= timeline.y, "Timeline obscures camera controls");
  assert.ok(await p.locator("#mission").evaluate(el => el.scrollWidth <= el.clientWidth));
  await snap("griffin-guide-mobile");
  await highlights.uncheck();
  await p.selectOption("#guidedEvents", "1");
  await p.waitForFunction(() => document.querySelector("#guidedEvents").selectedIndex === 1);
  await p.setViewportSize({ width: 1280, height: 820 });
  // Liftoff normally skips from T+20 to the lead-in for Max Q at T+68.
  await p.locator("#missionScrub").evaluate(slider => {
    slider.value = "19";
    slider.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await p.waitForFunction(() => +document.querySelector("#missionScrub").value >= 21);
  assert.equal(await p.inputValue("#guidedEvents"), "1");
  await p.click("#playReplay");
  await highlights.check();
  await p.waitForTimeout(200);
  assert.equal(await p.inputValue("#guidedEvents"), "1");
  await p.click("#playReplay");
  await p.waitForFunction(() => document.querySelector("#guidedEvents").selectedIndex === 2);
  assert.equal(await p.inputValue("#subject"), "griffin1");
  await snap("griffin-guide");
  await highlights.uncheck();
  await p.click("#guideClose");
  await p.click("#guideStart");
  assert.ok(await highlights.isVisible() && !await highlights.isChecked());
  await p.click("#eventForward");
  await p.waitForFunction(() => document.querySelector("#guidedEvents").selectedIndex === 3);
  await open();
  await choose("56287");
  await p.click("#guidedLaunch");
  await p.waitForSelector("#eventGuide");
  assert.equal(await p.inputValue("#subject"), "56287");
  assert.ok(await p.isVisible("#broadcastControls"));
  await p.waitForFunction(() => document.querySelector("#autoBroadcast").checked);
  assert.ok(await p.isVisible("#engineStatus"));
  assert.ok(await highlights.isChecked());
  await open();
  await choose("apollo11");
  await p.click("#standardLaunch");
  await p.waitForFunction(() => !document.querySelector("#autoBroadcast").checked);
  assert.ok(await p.isHidden("#guide"));
  assert.ok(await p.isVisible("#mission"));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
