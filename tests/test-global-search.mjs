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
  assert.equal(await p.textContent("#followLabel"), "Centre ISS");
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
  await p.click("#globalSearch");
  assert.ok(await p.isVisible("#globalResults h3"));
  await snap("suggestions");
  const categories = p.locator("#searchFilters");
  const all = categories.getByLabel("All", { exact: true });
  assert.equal(await categories.locator("input:checked").count(), 9);
  const playback = await p.getAttribute("#live", "data-status");
  for (const [query, title] of [["Starlink 62", "Starlink 6-2"], ["Starlink 313", "Starlink Group 31-3"]]) {
    await p.fill("#globalSearch", "");
    await p.locator("#globalSearch").pressSequentially(query);
    assert.equal(await p.inputValue("#globalSearch"), query);
    assert.equal(await p.getAttribute("#live", "data-status"), playback);
    assert.equal(await p.locator("#searchMatches strong").first().innerText(), title);
  }
  await p.fill("#globalSearch", "");
  await all.uncheck();
  assert.equal(await p.locator("#globalResults .searchRow").count(), 0);
  for (const [category, example] of Object.entries({
    Planets: "Saturn", Moons: "Europa", Stars: "Sirius", Satellites: "Juno",
    Constellations: "Orion", Missions: "Starlink 6-2", Programs: "Apollo",
    Places: "Kennedy Space Center",
  })) {
    const box = categories.getByLabel(category, { exact: true });
    await box.check();
    assert.ok((await p.locator("#searchMatches strong").allTextContents()).includes(example), category);
    await box.uncheck();
  }
  await categories.getByLabel("Missions").check();
  for (const [query, expected] of [["Orville", "Wright Flyer"], ["Kitty Hawk", "Wright Flyer"],
    ["Lindbergh", "Spirit of St. Louis"], ["NX211", "Spirit of St. Louis"],
    ["Blackbird", "SR-71 Blackbird"], ["SR71", "SR-71 Blackbird"], ["Joersz", "SR-71 Blackbird"],
    ["Volynov", "Soyuz 5"], ["Gagarin", "Vostok 1"], ["8K72K", "Vostok 1"], ["Sputnik-1", "Sputnik 1"], ["8K71PS", "Sputnik 1"],
    ["Artemis 2", "Artemis II"], ["Integrity", "Artemis II"], ["Armstrong", "Apollo 11"], ["Griffin1", "Griffin-1"],
    ["Starlink6-2", "Starlink 6-2"], ["Starlink 31‑3", "Starlink Group 31-3"],
    ["flight16", "Starlink Group 31-3"], ["NASA Apollo 11", "Apollo 11"],
    ["lunar landing", "Apollo 11"], ["SpaceX", "Starlink 6-2"]]) {
    await p.fill("#globalSearch", query);
    assert.ok((await p.locator("#searchMatches strong").allTextContents()).includes(expected), query);
  }
  await categories.getByLabel("Missions").uncheck();
  await categories.getByLabel("Planets").check();
  await p.fill("#globalSearch", "mars");
  assert.deepEqual(await p.locator("#searchMatches strong").allTextContents(), ["Mars"]);
  await categories.getByLabel("Satellites").check();
  await categories.getByLabel("Planets").uncheck();
  assert.ok(await p.isVisible('[aria-label="Go to Mars Reconnaissance Orbiter"]'));
  assert.equal(await p.locator("#searchMatches .planet").count(), 0);
  await all.check();
  await p.fill("#globalSearch", "");
  await action("Go to Mars Reconnaissance Orbiter");
  assert.equal(await p.inputValue("#subject"), "Mars Reconnaissance Orbiter");
  await p.waitForTimeout(2400);
  await snap("mro");
  await search("Mars satellites");
  assert.ok(await p.isVisible('[aria-label="Go to Mars Odyssey"]'));
  await search("MRO");
  assert.equal(await p.innerText("#globalResults .searchRow:first-child strong"), "Mars Reconnaissance Orbiter");
  await p.fill("#globalSearch", "");
  assert.ok(await p.isVisible("#globalResults h3"));
  await action("Go to Juno");
  assert.equal(await p.inputValue("#subject"), "Juno");
  assert.equal(await p.textContent("#followLabel"), "Centre Juno");
  assert.equal(await p.getAttribute("#trackGlobe", "aria-label"), "Jupiter and ground track centred on Juno");
  await p.waitForTimeout(2400);
  await snap("juno");
  await search("Cassini");
  await action("Go to Cassini");
  assert.equal(await p.inputValue("#subject"), "Cassini");
  await p.waitForTimeout(2400);
  await snap("cassini");
  await search("mars");
  assert.deepEqual(await p.locator("#globalResults .searchRow").first().locator("button").allTextContents(),
    ["Go to", "Focus", "Zoom to"]);
  await p.keyboard.press("Enter");
  assert.equal(await p.inputValue("#subject"), "Mars");
  assert.equal(await p.getAttribute("#track", "aria-pressed"), "false");
  await search("Sirius");
  await action("Go to Sirius");
  assert.equal(await p.innerText("#pickName"), "Sirius");
  await p.click("#dismissPick");
  const firstMatch = p.locator("#globalResults .searchRow").first();
  await search("orion");
  assert.equal(await firstMatch.locator("strong").innerText(), "Orion");
  assert.equal(await firstMatch.locator(".kind").innerText(), "Constellation");
  await p.keyboard.press("Enter");
  assert.equal(await p.innerText("#pickName"), "Orion");
  assert.ok(await p.isChecked("#patterns"));
  await p.waitForFunction(() => document.querySelector("#visibility").textContent.startsWith("Tracking Orion"));
  const orionZoom = parseFloat(await p.innerText("#factor"));
  await snap("orion");
  await p.click("#dismissPick");
  for (const query of ["Crux", "the southern cross", "southern cross"]) {
    await search(query);
    assert.equal(await firstMatch.locator("strong").innerText(), "Crux");
    assert.match(await firstMatch.innerText(), /Southern Cross/);
  }
  await action("Zoom to Crux");
  await p.waitForFunction(() => document.querySelector("#visibility").textContent.startsWith("Tracking Crux"));
  assert.ok(parseFloat(await p.innerText("#factor")) > orionZoom);
  await snap("crux");
  await search("Aurvandil's Toe");
  await action("Focus Aurvandil's Toe");
  assert.ok(await p.isChecked('#cultureList input[value="norse"]'));
  assert.ok(await p.isChecked('#cultureList input[value="modern"]'));
  await search("Sea and Mountain");
  await action("Go to Sea and Mountain");
  await p.waitForFunction(() => document.querySelector("#visibility").textContent.startsWith("Tracking Sea and Mountain"));
  assert.match(await p.innerText("#pickFacts"), /Chinese · 4 stars/);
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
  await action("Focus Apollo 12");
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
  await action("Focus Apollo 15");
  await search("London");
  await action("Go to London");
  assert.equal(await p.inputValue("#subject"), "Earth");
  assert.ok(await p.isVisible('[data-mode="third"].active'));
  await search("56288");
  await action("Focus STARLINK-30106");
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
  await categories.getByLabel("Satellites").uncheck();
  assert.equal(await p.locator("#searchMatches .sat").count(), 0);
  assert.ok(await categories.evaluate((el) => el.scrollWidth <= el.clientWidth));
  assert.ok(await p.locator("#globalResults").evaluate((el) => {
    const bounds = el.getBoundingClientRect();
    return bounds.left >= 0 && bounds.right <= innerWidth;
  }));
  await snap("mobile");
  await action("Focus Mars");
  assert.equal(await p.inputValue("#subject"), "56287");
  assert.equal(await p.inputValue("#object"), "Mars");
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
