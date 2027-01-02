// Run after node wiki/build.mjs with Playwright Chromium installed.
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { chromium } from "playwright";

const base = new URL("./dist/", import.meta.url);
const files = readdirSync(base).filter(file => file.endsWith(".html"));
const browser = await chromium.launch();
try {
  const tab = await browser.newPage();
  const errors = [];
  tab.on("pageerror", error => errors.push(error.message));
  tab.on("requestfailed", request => errors.push(request.url()));
  const go = file => tab.goto(new URL(file,base).href);
  await go("guides.html");
  const directory = await tab.locator(".directory a[href$='.html']").evaluateAll(
    links => links.map(a => a.getAttribute("href")));
  const standalone = ["index.html", "guides.html", "catalogue.html"];
  assert.deepEqual(directory.sort(),files.filter(f => !standalone.includes(f)).sort());
  assert.equal(await tab.evaluate(() => window.guides.some(([id]) => id === "catalogue")), false);

  for (const file of files) {
    await go(file);
    assert.equal(await tab.locator("header .catalogue-link").getAttribute("href"), "catalogue.html");
    const assets = await tab.locator("[src], a[href], link[href], [poster]").evaluateAll(elements =>
      elements.flatMap(el => [el.src,el.href,el.poster]).filter(url => typeof url === "string" && url.startsWith("file:")));
    for (const url of assets) assert(existsSync(new URL(url)), file + " references " + url);
    const problems = await tab.evaluate(async () => {
      const issues = [];
      const ids = [...document.querySelectorAll("[id]")].map(el => el.id);
      if (new Set(ids).size !== ids.length) issues.push("duplicate ID");
      if (document.querySelectorAll("h1").length !== 1) issues.push("heading");
      const article = document.querySelector("article");
      if (article && (!article.querySelector("li") || !article.querySelector(".shot")))
        issues.push("missing steps or illustration");
      if (article && /[[\]*`]/.test(article.textContent)) issues.push("unparsed mark-up");
      for (const item of document.querySelectorAll("img[src]")) {
        item.loading = "eager";
        try { await item.decode(); } catch { issues.push(item.src); }
      }
      for (const link of document.links) {
        const url = new URL(link.href);
        if (url.pathname.endsWith("/catalogue.html") && url.hash.split("?")[0] === "#milestones")
          issues.push(link.href);
        // The catalogue uses the fragment to identify a list and its filters.
        if (window.catalogue && Object.hasOwn(window.catalogue, url.hash.slice(1).split("?")[0])) continue;
        if (url.hash && url.pathname === location.pathname && !ids.includes(url.hash.slice(1)))
          issues.push(link.href);
      }
      return issues;
    });
    assert.deepEqual(problems,[],file);
    for (const width of [320, 880, 1440]) {
      await tab.setViewportSize({width,height:820});
      assert.equal(await tab.evaluate(() => document.documentElement.scrollWidth > innerWidth),false,
        file + " overflows at " + width);
    }
  }
  await go("guides.html");
  for (const [term,slug] of [["auto follow camera","auto"], ["guided missions","guided"],
    ["PNG","photo"], ["shutter angle","cinematic"], ["Blackbird","blackbird"], ["Lindbergh","spirit"],
    ["twisted parachute","soyuz"], ["Gagarin","vostok"], ["Kitty Hawk","wright"],
    ["Jezero","sites"], ["comms subtitles","subtitles"], ["starlink 6-2","falcon"]]) {
    await tab.keyboard.press("/");
    await tab.fill("#query",term);
    assert(await tab.locator(".matches a[href='" + slug + ".html']").count(),term);
    await tab.keyboard.press("Escape");
    if (await tab.isVisible("#search")) await tab.keyboard.press("Escape");
  }
  await tab.click("#find");
  await tab.fill("#query","Auto-Switch Cameras");
  await tab.press("#query","Enter");
  await tab.waitForURL("**/auto.html");
  await tab.click(".shot >> nth=0");
  assert(await tab.isVisible("#picture"));
  await tab.keyboard.press("Escape");
  assert(!await tab.isVisible("#picture"));
  await tab.click("header .catalogue-link");
  await tab.waitForSelector('table[aria-label="missions"]');
  const rows = tab.locator("tbody tr");
  const search = tab.getByRole("searchbox");
  const first = () => rows.first().locator("td").first().textContent();
  const column = name => tab.getByRole("button", { name, exact: true });
  const list = async name => {
    const nav = ["tests", "ideas"].includes(name) ? ".sections" : ".lists";
    await tab.click(nav + ' a[href="#' + name + '"]');
    await tab.waitForSelector('table[aria-label="' + name + '"]');
  };
  const counts = await tab.evaluate(() => Object.fromEntries(
    Object.entries(window.catalogue).map(([name, data]) => [name, data.length])));
  assert.equal(await rows.count(), counts.missions);
  assert.equal(counts.milestones, undefined);
  assert.equal(await column("Milestones").count(), 0);
  assert(counts.satellites > 15000);
  assert(counts.roadmap >= 210 && counts.tests >= 568);
  assert.equal(await tab.locator('.lists a[href="#roadmap"] span').textContent(),
    (counts.roadmap + counts.tests + counts.ideas).toLocaleString("en-US"));
  assert.equal(await first(), "Wright Flyer");
  const broadcast = "Guide Includes Broadcast";
  const guides = tab.getByRole("combobox", { name: broadcast });
  const recorded = ["Vostok 1", "Soyuz 5", "Apollo 11", "STS-31", "Artemis I", "Starlink 6-2", "Artemis II", "Starlink Group 31-3"];
  const titles = () => rows.locator("td:first-child").evaluateAll(cells =>
    cells.map(cell => cell.innerText.split("\n")[0]));
  const category = tab.locator(".playable a");
  assert.deepEqual(await category.locator("span").allTextContents(), ["13", "11", "2", "0"]);
  await category.nth(1).click();
  await tab.waitForSelector(".playable a:nth-child(2)[aria-current]");
  assert.equal(await rows.count(), 11);
  await search.fill("Spirit");
  await category.nth(2).click();
  await tab.waitForSelector(".playable a:nth-child(3)[aria-current]");
  assert.equal(await first(), "Spirit of St. Louis");
  await tab.reload();
  assert.equal(await search.inputValue(), "Spirit");
  await search.fill("");
  assert.equal(await rows.count(), 2);
  await category.nth(3).click();
  await tab.click('td[colspan] a[href="#ideas"]');
  await tab.waitForSelector(".roadmap a[href='#ideas'][aria-current]");
  assert.match(await tab.locator(".roadmap a[aria-current]").innerText(), /Concept Missions/);
  await list("missions");
  await guides.selectOption("Yes");
  assert.deepEqual(await titles(), recorded);
  await tab.reload();
  assert.equal(await guides.inputValue(), "Yes");
  assert.deepEqual(await rows.locator("td.broadcast").allTextContents(), recorded.map(() => "Yes"));
  await column("Reset").click();
  await column(broadcast).click();
  assert.equal(await rows.first().locator("td.broadcast").innerText(), "No");
  await column(broadcast).click();
  assert.equal(await rows.first().locator("td.broadcast").innerText(), "Yes");
  await column("Reset").click();
  await column("Launch date").click();
  assert.equal(await tab.locator("[aria-sort]").getAttribute("aria-sort"), "descending");
  await search.fill("Falcon 9");
  assert.equal(await rows.count(), 1);
  assert.equal(await first(), "Starlink 6-2");
  await list("roadmap");
  assert.equal(await rows.count(), 50);
  await guides.selectOption("Yes");
  assert.deepEqual(await titles(), recorded);
  await column("Reset").click();
  await tab.selectOption('select[name="program"]', "Apollo");
  await tab.selectOption('select[name="replay"]', "Playable");
  assert.equal(await first(), "Apollo 11");
  assert.match(await rows.first().innerText(), /Full mission · HQ models · Guided/);
  await tab.selectOption('select[name="replay"]', "Not available");
  await search.fill("emergency return");
  assert.equal(await rows.locator("a").innerText(), "Apollo 13");
  assert.equal(await rows.locator("td.broadcast").innerText(), "—");
  await list("tests");
  assert.equal(await tab.locator('.lists [aria-current]').getAttribute("href"), "#roadmap");
  await guides.selectOption("No");
  assert.deepEqual(await titles(), ["Spirit of St. Louis", "SR-71 Blackbird · speed record"]);
  assert.match(await rows.first().locator("td").last().innerText(), /First solo nonstop Atlantic flight/);
  await column("Reset").click();
  for (const type of ["Flight test", "Launch failure", "Scrub", "Cancelled mission"]) {
    await tab.selectOption('select[name="type"]', type);
    assert.equal(await rows.first().locator("td").nth(4).innerText(), type);
  }
  await search.fill("Apollo 18");
  assert.equal(await first(), "Apollo 18 and 19");
  await tab.reload();
  assert.equal(await tab.locator('select[name="type"]').inputValue(), "Cancelled mission");
  assert.equal(await first(), "Apollo 18 and 19");
  await list("satellites");
  assert.equal(await column(broadcast).count(), 0);
  assert.equal(await rows.count(), 50);
  await column("Next page").click();
  assert.match(await tab.locator(".pager span").innerText(), /^Page 2 of /);
  await column("Last page").click();
  assert(await column("Next page").isDisabled());
  await search.fill("NORAD 20580");
  assert.equal(await first(), "Hubble Space Telescope (HST)");
  await rows.getByRole("link", { name: "STS-31" }).click();
  await tab.waitForSelector('table[aria-label="missions"]');
  assert.deepEqual(await titles(), ["STS-31"]);
  await tab.goBack();
  await tab.waitForSelector('table[aria-label="satellites"]');
  await search.fill("NORAD 25544");
  assert.equal(await first(), "International Space Station (ISS)");
  await tab.selectOption('select[name="orbits"]', "Mars");
  assert.match(await first(), /No matches/);
  await column("Reset").click();
  await tab.selectOption('select[name="launch replay"]', "Starlink Group 31-3");
  assert.equal(await rows.count(), 24);
  assert(await tab.locator(".pager").isHidden());
  await rows.first().locator("a").click();
  await tab.waitForSelector('table[aria-label="missions"]');
  assert.equal(await first(), "Starlink Group 31-3");
  await tab.goBack();
  await tab.waitForSelector('table[aria-label="satellites"]');
  assert.equal(await rows.count(), 24);
  await go("catalogue.html#ideas");
  await tab.waitForSelector('table[aria-label="ideas"]');
  assert.equal(await column(broadcast).count(), 0);
  assert.equal(await rows.count(), counts.ideas);
  assert.equal(await rows.locator('td:first-child a[href^="https://"]').count(), counts.ideas);
  await tab.selectOption('select[name="destination"]', "Europa");
  await tab.selectOption('select[name="status"]', "Shelved");
  await column("Mission").click();
  assert.deepEqual(await rows.locator("a").allTextContents(), [
    "Europa Orbiter", "Jupiter Europa Orbiter (JEO)", "Jupiter Icy Moons Orbiter (JIMO)",
  ]);
  await column("Mission").click();
  assert.equal(await first(), "Jupiter Icy Moons Orbiter (JIMO)");
  await tab.selectOption('select[name="destination"]', "Callisto");
  assert.equal(await rows.count(), 1);
  assert.equal(await first(), "Jupiter Icy Moons Orbiter (JIMO)");
  await column("Reset").click();
  await search.fill("SpaceX launch rail");
  assert.equal(await rows.count(), 1);
  assert.equal(await first(), "SpaceX lunar mass driver");
  assert.equal(await rows.locator("td").nth(2).innerText(), "Proposal");
  await tab.reload();
  assert.equal(await search.inputValue(), "SpaceX launch rail");
  await column("Reset").click();
  await tab.selectOption('select[name="status"]', "Mission failure");
  assert.deepEqual(await rows.locator("a").allTextContents(), ["Lunar Flashlight", "Peregrine Mission One"]);
  await tab.setViewportSize({width:320,height:700});
  for (const name of ["missions", "satellites", "roadmap", "tests", "ideas"]) {
    await list(name);
    assert(await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await tab.locator(".sheet").evaluate(el => el.scrollTo(500, 300));
    const pinned = await tab.evaluate(() => {
      const sheet = document.querySelector(".sheet").getBoundingClientRect();
      const cell = document.querySelector("th").getBoundingClientRect();
      return Math.abs(sheet.top - cell.top) < 2 && Math.abs(sheet.left - cell.left) < 2;
    });
    assert(pinned, name + " headers should stay visible");
    if (name === "ideas" || name === "tests") {
      const mission = await tab.locator("th").first().boundingBox();
      const profile = await tab.locator("th").last().boundingBox();
      assert(profile.x >= mission.x + mission.width - 1, "Mission profiles must clear the pinned column");
    }
  }
  // Check links generated on later pages too, including every satellite launch replay.
  for (const name of Object.keys(counts)) {
    await go("catalogue.html#" + name);
    await tab.waitForSelector('table[aria-label="' + name + '"]');
    const invalid = await tab.evaluate(name => {
      const issues = [];
      const next = document.querySelector('button[aria-label="Next page"]');
      const missions = new Set(window.catalogue.missions.map(row => row[0]));
      while (true) {
        for (const link of document.links) {
          const [target, query] = link.hash.split("?");
          if (target === "#milestones") issues.push(link.href);
          if (name === "satellites" && link.closest("tbody") &&
              (target !== "#missions" || !missions.has(new URLSearchParams(query).get("q"))))
            issues.push(link.href);
        }
        if (next.disabled) break;
        next.click();
      }
      return issues;
    }, name);
    assert.deepEqual(invalid, [], name);
  }
  assert.deepEqual(errors,[]);
  console.log("Checked " + files.length + " pages, navigation, search, image viewer and catalogue.");
} finally {
  await browser.close();
}
