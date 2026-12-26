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
  assert.deepEqual(directory.sort(),files.filter(f => !["index.html","guides.html"].includes(f)).sort());

  for (const file of files) {
    await go(file);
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
  assert.deepEqual(errors,[]);
  console.log("Checked " + files.length + " pages at three widths, navigation, search and image viewer.");
} finally {
  await browser.close();
}
