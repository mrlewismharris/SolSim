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
  assert.equal(await p.locator("#missionList button").count(), 13);
  await p.waitForFunction(() => document.querySelector("#missionPicture").naturalWidth);
  await snap("desktop");
  const view = mode => p.getByRole("combobox", { name: "View", exact: true }).selectOption(mode);
  const ids = () => p.locator("#missionList button").evaluateAll(buttons => buttons.map(b => b.value));
  const picks = ["griffin1", "apollo11", "starlink313", "artemis2", "artemis1", "sputnik1"];
  assert.equal(await p.inputValue("#missionView"), "split");
  assert.equal(await p.inputValue("#missionOrder"), "recommended");
  assert.deepEqual((await ids()).slice(0, 6), picks);
  assert.equal(await p.innerText("#selectedMission"), "Griffin-1");
  assert.ok(await p.isHidden("#missionPages"));
  const recent = ["sts31", "artemis2", "artemis1", "spirit", "sr71", "soyuz5", "vostok1", "wrightFlyer",
    "sputnik1", "starlink313", "griffin1", "apollo11", "56287"];
  await p.selectOption("#missionOrder", { label: "Recently Added" });
  assert.deepEqual(await ids(), recent);
  assert.equal(await p.innerText("#selectedMission"), "STS-31");
  await view("gallery");
  assert.deepEqual(await ids(), recent.slice(0, 6));
  await p.click("#nextMissionPage");
  assert.deepEqual(await ids(), recent.slice(6, 12));
  await p.click("#nextMissionPage");
  assert.deepEqual(await ids(), recent.slice(12));
  await view("timeline");
  assert.deepEqual(await ids(), recent);
  await p.fill("#missionQuery", "Moon");
  assert.deepEqual(await ids(), ["artemis2", "artemis1", "griffin1", "apollo11"]);
  await p.click("#clearMissionFilters");
  await view("split");
  await p.selectOption("#missionOrder", "recommended");
  await choose("soyuz5");
  await p.fill("#missionQuery", "Apollo 11");
  await p.click("#closeMissions");
  await open();
  assert.equal(await p.innerText("#selectedMission"), "Soyuz 5");
  await view("gallery");
  assert.equal(await p.inputValue("#missionPage"), "1");
  await choose("sr71");
  await p.selectOption("#missionOrder", "newest");
  await p.reload();
  await p.waitForSelector("#loading", { state: "detached" });
  await open();
  assert.equal(await p.inputValue("#missionView"), "gallery");
  assert.equal(await p.inputValue("#missionOrder"), "newest");
  assert.equal(await p.inputValue("#missionPage"), "1");
  assert.deepEqual((await ids()).slice(0, 3), ["sr71", "apollo11", "soyuz5"]);
  assert.equal(await p.locator("#missionList [aria-pressed=true]").getAttribute("value"), "sr71");
  await view("split");
  assert.equal(await p.innerText("#selectedMission"), "SR-71 Blackbird");
  await p.selectOption("#missionOrder", "oldest");
  const badges = () => p.locator("#missionList button").evaluateAll(buttons =>
    buttons.map(button => [button.value, button.querySelector(".missionType").innerText]));
  const catalogue = await badges();
  assert.deepEqual(catalogue, [
    ["wrightFlyer", "Aviation"], ["spirit", "Aviation"], ["sputnik1", "Satellite"],
    ["vostok1", "Earth orbit"], ["soyuz5", "Earth orbit"], ["apollo11", "Lunar landing"],
    ["sr71", "Aviation"], ["sts31", "Earth orbit"], ["artemis1", "Lunar orbit"], ["56287", "Satellite"],
    ["artemis2", "Lunar flyby"], ["starlink313", "Satellite"], ["griffin1", "Lunar landing"],
  ]);
  const size = () => p.locator("#missionBrowser").evaluate(el => [el.clientHeight, el.scrollHeight]);
  const full = await size();
  assert.equal(full[0], full[1]);
  assert.ok(await p.locator("#missionList").evaluate(el => el.scrollHeight > el.clientHeight));
  const toggle = async (key, ...values) => {
    const filter = p.locator("#mission" + key);
    await filter.locator("summary").click();
    for (const value of values) await filter.getByLabel(value, { exact: true }).click();
    await p.keyboard.press("Escape");
    assert.ok(await p.isVisible("#missionBrowser"));
    assert.ok(!await filter.evaluate(el => el.open));
  };
  await toggle("Program", "Starlink", "Apollo");
  await toggle("Era", "1960s", "2020s");
  await toggle("Type", "Satellite", "Lunar landing");
  assert.deepEqual(await ids(), ["apollo11", "56287", "starlink313"]);
  await p.selectOption("#missionOrder", "recommended");
  assert.deepEqual(await ids(), ["apollo11", "starlink313", "56287"]);
  await p.fill("#missionQuery", "Starship");
  for (const mode of ["gallery", "timeline", "split"]) {
    await view(mode);
    assert.deepEqual(await badges(), [["starlink313", "Satellite"]]);
    assert.equal(await p.locator(".missionFilters input:checked").count(), 6);
    assert.equal(await p.inputValue("#missionQuery"), "Starship");
    assert.deepEqual(await size(), full);
  }
  await toggle("Era", "2020s");
  assert.ok(await p.isVisible("#missionEmpty"));
  await p.click("#showAllMissions");
  assert.equal(await p.locator(".missionFilters input:checked").count(), 0);
  assert.deepEqual((await ids()).slice(0, 6), picks);
  await p.selectOption("#missionOrder", "oldest");
  assert.deepEqual(await badges(), catalogue);
  await choose("soyuz5");
  await p.selectOption("#launchScenario", "soyuz5-planned");
  await view("gallery");
  assert.deepEqual(await badges(), catalogue.slice(0, 6));
  assert.ok(await p.isHidden("#missionDetail"));
  await snap("gallery");
  await choose("soyuz5");
  assert.equal(await p.inputValue("#launchScenario"), "soyuz5-planned");
  assert.match(await p.innerText("#missionMeta"), /Predicted/);
  await p.click("#backToGallery");
  await p.click("#nextMissionPage");
  assert.deepEqual(await badges(), catalogue.slice(6, 12));
  await p.click("#nextMissionPage");
  assert.deepEqual(await badges(), catalogue.slice(12));
  assert.ok(await p.isDisabled("#nextMissionPage"));
  await choose("griffin1");
  assert.equal(await p.innerText("#missionBadge"), "Lunar landing");
  await p.click("#backToGallery");
  assert.equal(await p.inputValue("#missionPage"), "2");
  assert.equal(await p.evaluate(() => document.activeElement.value), "griffin1");
  await p.keyboard.press("Home");
  await p.keyboard.press("ArrowDown");
  assert.equal(await p.evaluate(() => document.activeElement.value), "vostok1");
  await p.keyboard.press("Enter");
  await view("timeline");
  assert.deepEqual(await badges(), catalogue);
  assert.equal(await p.innerText("#selectedMission"), "Vostok 1");
  await p.click("#nextMission");
  assert.equal(await p.inputValue("#launchScenario"), "soyuz5");
  await choose("apollo11");
  await snap("timeline");
  await p.keyboard.press("ArrowRight");
  assert.equal(await p.innerText("#selectedMission"), "SR-71 Blackbird");
  await p.keyboard.press("End");
  assert.ok(await p.isDisabled("#nextMission"));
  await p.selectOption("#missionOrder", "newest");
  assert.ok(await p.isDisabled("#prevMission"));
  assert.deepEqual(await badges(), [...catalogue].reverse());
  await p.selectOption("#missionOrder", "oldest");
  await toggle("Type", "Lunar landing");
  assert.deepEqual(await badges(), [catalogue[5], catalogue[12]]);
  await p.click("#missionType summary");
  await p.locator("#missionType").getByRole("button", { name: "Clear selection" }).click();
  assert.deepEqual(await badges(), catalogue);
  await toggle("Era", "1960s");
  await p.click("#clearMissionFilters");
  await p.click("#closeMissions");
  await open();
  assert.equal(await p.inputValue("#missionView"), "timeline");
  await view("split");
  for (const text of ["Astrobotic", "Starlink 6-2", "Starlink Group 31-3", "Vostok"]) {
    await p.fill("#missionQuery", text);
    assert.equal(await p.locator("#missionList button").count(), 1);
  }
  for (const [query, expected] of [
    ["1920s", ["spirit"]], ["Lindbergh", ["spirit"]], ["NX211", ["spirit"]], ["Spirit of St Louis", ["spirit"]],
    ["1970s", ["sr71"]], ["SR-71", ["sr71"]], ["Joersz", ["sr71"]],
    ["1900s", ["wrightFlyer"]], ["Kitty Hawk", ["wrightFlyer"]], ["Wilbur Wright", ["wrightFlyer"]],
    ["1960s", ["vostok1", "soyuz5", "apollo11"]], ["Soyuz-5", ["soyuz5"]], ["wire recorder", ["soyuz5"]], ["Vostok-1", ["vostok1"]], ["Gagarin", ["vostok1"]],
    ["8K72K", ["vostok1"]], ["Восток", ["vostok1"]],
    ["Sputnik-1", ["sputnik1"]], ["1950s", ["sputnik1"]], ["PS-1", ["sputnik1"]],
    ["8K71PS", ["sputnik1"]], ["Спутник", ["sputnik1"]], ["Moon", ["apollo11", "artemis1", "artemis2", "griffin1"]], ["lunar landing", ["apollo11", "griffin1"]],
    ["Artemis 1", ["artemis1"]], ["Artemis 2", ["artemis2"]], ["Integrity", ["artemis2"]],
    ["SLS", ["artemis1", "artemis2"]], ["Orion", ["artemis1", "artemis2"]],
    ["1990s", ["sts31"]], ["Hubble", ["sts31"]], ["STS-31", ["sts31"]], ["Discovery", ["sts31"]],
    ["NASA", ["apollo11", "sts31", "artemis1", "artemis2"]], ["Armstrong", ["apollo11"]], ["apOLLo11", ["apollo11"]],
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
  assert.equal(await p.evaluate(() => document.activeElement.value), "artemis1");
  await p.keyboard.press("ArrowDown");
  assert.equal(await p.evaluate(() => document.activeElement.value), "artemis2");
  await p.keyboard.press("ArrowDown");
  assert.equal(await p.evaluate(() => document.activeElement.value), "griffin1");
  assert.equal(await p.innerText("#selectedMission"), "Griffin-1");
  await p.keyboard.press("Tab");
  assert.equal(await p.evaluate(() => document.activeElement.id), "standardLaunch");
  await p.fill("#missionQuery", "unknown");
  assert.ok(await p.isHidden("#missionDetail"));
  await p.getByRole("button", { name: "Show all missions" }).click();
  assert.equal(await p.inputValue("#missionQuery"), "");
  assert.equal(await p.locator("#missionList button").count(), 13);
  for (const [id, preview] of [["sts31", /solar array/], ["spirit", /wing icing/], ["sr71", /inlet unstart/], ["soyuz5", /wire recorder/], ["wrightFlyer", /all four flights/], ["vostok1", /two separate landings/], ["sputnik1", /radio signal/], ["apollo11", /footage, radio and captions/],
    ["artemis1", /both lunar flybys/], ["artemis2", /NASA video/], ["griffin1", /Written highlights.*rover/], ["56287", /Written highlights.*deployment/],
    ["starlink313", /optional Flight 16 webcast/]]) {
    await choose(id);
    assert.ok(await p.isVisible("#guidePreview"));
    assert.match(await p.innerText("#guidePreview"), preview);
    assert.match(await p.innerText("#guidePreview"), /Automatic cameras/);
  }
  await view("timeline");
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
  assert.equal(await p.innerText("#selectedMission"), "Apollo 11");
  await view("split");
  await choose("griffin1");
  await p.setViewportSize({ width: 390, height: 844 });
  await snap("mobile");
  for (const mode of ["split", "timeline", "gallery"]) {
    await view(mode);
    assert.ok(await p.locator("#missionBrowser").evaluate(el => el.scrollWidth <= el.clientWidth));
    assert.equal(await p.locator("#missionList [aria-pressed=true]").getAttribute("value"), "griffin1");
  }
  await choose("griffin1");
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
  assert.equal(await p.textContent("#followLabel"), "Centre selected object");
  assert.equal(await p.getAttribute("#trackGlobe", "aria-label"), "Earth and ground track centred on the selected object");
  await snap("griffin-guide");
  await highlights.uncheck();
  await p.click("#guideClose");
  await p.click("#guideStart");
  assert.ok(await highlights.isVisible() && !await highlights.isChecked());
  await p.click("#eventForward");
  await p.waitForFunction(() => document.querySelector("#guidedEvents").selectedIndex === 3);
  await open();
  await view("split");
  await choose("56287");
  await p.click("#guidedLaunch");
  await p.waitForSelector("#eventGuide");
  assert.equal(await p.inputValue("#subject"), "56287");
  assert.equal(await p.textContent("#followLabel"), "Centre selected object");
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
