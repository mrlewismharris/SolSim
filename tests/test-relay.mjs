import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { PNG } from "pngjs";
mkdirSync("screenshots", { recursive: true });
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  await p.goto(process.env.ORBIT_URL || "http://localhost:8080");
  const map = p.locator("#map");
  const signal = p.locator("#stationLink");
  async function checkSignal() {
    await signal.waitFor({ state: "visible" });
    assert.ok(await p.isVisible("#stationKey"));
    assert.ok(await signal.evaluate((el) => el.offsetWidth > 40));
    // Check actual dash movement in both directions with the orbit paused.
    const offsets = await signal.evaluate((el) => {
      const lanes = [...el.children];
      const animations = lanes.map((lane) => lane.getAnimations()[0]);
      const sample = (fraction) => {
        for (const animation of animations) {
          animation.pause();
          animation.currentTime = animation.effect.getTiming().duration * fraction;
        }
        return lanes.map((lane) => parseFloat(getComputedStyle(lane).backgroundPositionX));
      };
      const a = sample(.25), b = sample(.75);
      for (const animation of animations) animation.play();
      return b.map((value, i) => value - a[i]);
    });
    assert.ok(offsets[0] > 0 && offsets[1] < 0, "Dash displacement " + offsets);
  }
  const details = (name, view) =>
    p.getByRole("button", { name: name + " details on " + view });
  async function inspectStation(name, view) {
    const target = details(name, view);
    await target.click();
    assert.equal(await p.innerText("#pickName"), name);
    assert.match(await p.innerText("#pickFacts"), /° N,/);
    assert.match(await p.innerText("#pickText"), /ISS via TDRS/);
    assert.match(await p.getAttribute("#wiki", "href"), /^https:\/\/www\.nasa\.gov\//);
    assert.ok(await p.isVisible("#teleport"));
    assert.equal(await p.inputValue("#subject"), "ISS");
    await checkSignal();
    await p.click("#dismissPick");
    await signal.waitFor({ state: "hidden" });
  }
  async function amber(selector = "#flatTrack") {
    const png = PNG.sync.read(await p.locator(selector).screenshot());
    const xs = [];
    for (let i = 0; i < png.data.length; i += 4) {
      const [r, g, b] = png.data.subarray(i, i + 3);
      if (r > 210 && g > 150 && b < 155) xs.push((i / 4) % png.width);
    }
    return xs;
  }
  for (const [time, link] of [
    ["13:10", "East → White Sands"],
    ["13:20", "Z → Guam"],
    ["13:40", "West → White Sands"],
  ]) {
    await p.click("#dateBtn");
    await p.fill("#when", "2026-12-17T" + time + ":00");
    await p.click("#timeForm button");
    await p.waitForFunction(
      (link) => document.querySelector("#relay").textContent.includes(link),
      link,
      { timeout: 8000 },
    );
    await p.hover("#live");
    assert.equal(
      await p.locator("#live").evaluate(el => getComputedStyle(el, "::after").content),
      '"Return to LIVE"',
    );
    await map.screenshot({
      path: "screenshots/link" + time.slice(-2) + ".png",
    });
    const xs = await amber();
    assert.ok(xs.length > 10);
    assert.ok((await amber("#trackGlobe")).length > 10);
    if (time === "13:40")
      assert.ok(
        Math.min(...xs) < 3 &&
          Math.max(...xs) > 185 &&
          !xs.some((x) => x > 50 && x < 160),
      );
    const name = time === "13:20" ? "Guam Remote Ground Terminal" : "White Sands Complex";
    const bounds = await p.locator("#flatTrack").boundingBox();
    const scale = Math.min(bounds.width / 360, bounds.height / 180);
    const [lon, lat] = time === "13:20" ? [144.86, 13.61] : [-106.61, 32.35];
    // Click the drawn square independently of its overlay's position.
    await p.mouse.click(bounds.x + bounds.width / 2 + scale * lon,
      bounds.y + bounds.height / 2 - scale * lat);
    assert.equal(await p.innerText("#pickName"), name);
    assert.ok(await p.isVisible("#inspect"));
    await checkSignal();
    assert.equal(await p.innerText("#stationBearing"), "Beyond horizon");
    if (time === "13:10")
      await p.screenshot({ path: "screenshots/ground-station.png" });
    await p.click("#dismissPick");
    assert.ok(await details(name, "globe").isHidden(), "far side is not clickable");
    await p.click("#relay");
    assert.equal(await p.innerText("#pickName"), name);
    await checkSignal();
    await p.click("#dismissPick");
    await details("TDRS " + link.split(" ")[0], "map").click();
    await signal.waitFor({ state: "hidden" });
    assert.ok(await p.isHidden("#stationKey"));
    assert.match(await p.innerText("#pickFacts"), /Relay region/);
    assert.ok(await p.isHidden("#teleport"));
    await p.click("#dismissPick");
    console.log(time, link);
  }
  await p.click("#dateBtn");
  await p.fill("#when", "2026-12-17T14:06:00");
  await p.click("#timeForm button");
  await inspectStation("White Sands Complex", "globe");
  await p.check("#followISS");
  await inspectStation("White Sands Complex", "map");
  const box = await map.boundingBox();
  await p.mouse.move(box.x + box.width - 6, box.y + box.height - 6);
  await p.mouse.down();
  await p.mouse.move(box.x + box.width + 150, box.y + box.height - 40);
  await p.mouse.up();
  await p.waitForTimeout(300);
  await inspectStation("White Sands Complex", "map");
  await inspectStation("White Sands Complex", "globe");
  await p.locator("#relay").press("Enter");
  assert.equal(await p.innerText("#pickName"), "White Sands Complex");
  assert.ok(await p.isHidden("#wikiLicense"));
  await p.click("#dismissPick");
  // A close pass over White Sands lets Focus frame both endpoints.
  await p.click("#dateBtn");
  await p.fill("#when", "2026-12-17T15:52:00");
  await p.click("#timeForm button");
  await p.waitForFunction(() => document.querySelector("#relay").textContent.includes("White Sands"));
  await p.click("#relay");
  await p.click("#pickLock");
  await p.waitForSelector("#stationLink:not(.continues)");
  await p.waitForFunction(() => document.querySelector("#stationBearing").textContent === "In view");
  await checkSignal();
  await p.screenshot({ path: "screenshots/station-in-view.png" });
  await p.click("#dismissPick");
  await signal.waitFor({ state: "hidden" });
  await p.click("#reset");
  await p.click("#skyBtn");
  await p.fill("#findTarget", "Mars");
  await p.click("#matches button");
  assert.equal(await p.innerText("#pickName"), "Mars");
  assert.ok(await p.isVisible("#wikiLicense"));
  await p.click("#dismissPick");
  await p.keyboard.press("s");
  await p.getByLabel("Estimated TDRS link").uncheck();
  await p.keyboard.press("s");
  await p.waitForTimeout(500);
  assert.equal(await p.isVisible("#relay"), false);
  assert.equal(await p.locator(".trackMarker:visible").count(), 0);
  assert.equal((await amber()).length, 0);
  assert.equal((await amber("#trackGlobe")).length, 0);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
