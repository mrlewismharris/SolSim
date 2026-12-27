import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { GeoVector } from "astronomy-engine";
import { Vector3 } from "three";
import { marchEquinox } from "../src/ui/ages.mjs";

// Use real positions and proper motions from the catalogue behind the lines.
const records = readFileSync("public/hyg-v41.bin");
const { cultures } = JSON.parse(readFileSync("data/sky-data.json"));
const stars = ["Aries", "Pisces", "Aquarius"].map(name =>
  cultures.modern.find(([title]) => title === name)[1][0][0]);
function separation(index, ms) {
  const year = (ms - Date.UTC(2000, 0, 1, 12)) / 31557600000;
  const field = i => records.readFloatLE((8 * index + i) * 4);
  const star = new Vector3(...[0, 1, 2].map(i => field(i) + year * field(i + 3)));
  return star.angleTo(new Vector3().copy(GeoVector("Sun", new Date(ms), true)));
}

const server = await createServer({
  cacheDir: ".tools/.vite-equinox",
  server: { host: "127.0.0.1", port: 5186, watch: null },
});
await server.listen();
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: process.platform === "darwin"
    ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 1280, height: 820 },
    timezoneId: "America/Los_Angeles",
  });
  const errors = [];
  p.on("pageerror", error => errors.push(error.message));
  await p.clock.setFixedTime(new Date("2026-12-27T01:23:45Z"));
  await p.route("https://**", route => route.abort());
  await p.route("**/api/**", route => /\/(tle|satellites)$/.test(route.request().url())
    ? route.fulfill({ path: "data/fallback.txt" }) : route.fulfill({ status: 503 }));
  await p.goto(server.resolvedUrls.local[0]);
  await p.waitForSelector("#loading", { state: "detached" });
  await p.evaluate(async () => {
    window.scene = await import("/src/rendering/scene.js");
    window.stars = await import("/src/rendering/stars.js");
  });
  await p.waitForFunction(() => stars.starDirection(0, scene.pickFrame().sky.sun.value.clone()));

  async function check(age, sun, year, date, clock) {
    await p.waitForFunction(time => document.querySelector("#clock").textContent === time, clock);
    assert.equal(await p.textContent("#date"), date + " " + year);
    assert.equal(await p.textContent("#ageName"), "Age of " + age);
    assert.equal(await p.textContent("#ageSun"), "Sun in " + sun + " · " + year);
  }
  async function equinox(year, constellation) {
    const ms = marchEquinox(year), date = new Date(ms);
    const label = year <= 0 ? 1 - year + " BC" : String(year);
    await check(constellation, constellation, label, date.getUTCDate() + " Mar", date.toISOString().slice(-13, -5));
    assert.equal(await p.inputValue("#whenEra"), year <= 0 ? "BC" : "AD");
    assert.equal(await p.innerText("#live"), "PAUSED");
    assert.ok(await p.isChecked("#patterns"));
    assert.ok(await p.isVisible('[data-mode="ground"].active'));
    assert.equal(await p.inputValue("#object"), "Sun");
    // A label alone does not guarantee the rendered sky actually precesses.
    // The shared world rotation preserves Sun–star angles up to solar parallax.
    const angles = await p.evaluate(ids => {
      const { sky, camera } = scene.pickFrame();
      const sun = sky.sun.value;
      return [
        sun.angleTo(camera.getWorldDirection(sun.clone())),
        ...ids.map(i => sun.angleTo(stars.starDirection(i, sun.clone()))),
      ];
    }, stars);
    assert.ok(angles[0] < 1e-5, "Camera missed Sun in " + label);
    stars.forEach((id, i) => {
      assert.ok(Math.abs(angles[i + 1] - separation(id, ms)) < 5e-5, "Star " + id + " in " + label);
    });
  }
  async function enter(era, value, action = "#timeForm button") {
    await p.click("#dateBtn");
    await p.selectOption("#whenEra", era);
    await p.fill("#when", value);
    await p.click(action);
    await p.waitForSelector("#timePanel", { state: "hidden" });
  }

  assert.ok(await p.isHidden("#ageBar"));
  await p.click("#skyBtn");
  await p.check("#patterns");
  await p.waitForSelector("#ageBar");
  await p.click("#closeSky");
  await check("Pisces", "Sagittarius", "2026", "27 Dec", "01:23:45");
  await p.click("#systemButton");
  await p.waitForSelector("#ageBar", { state: "hidden" });
  await p.click("#exitSystem");
  await p.waitForSelector("#ageBar");
  await p.click("#ageEquinox");
  await equinox(2026, "Pisces");

  // First press restarts this age. At that instant Back skips one age further.
  await p.click("#previousAge");
  await equinox(-67, "Pisces");
  await p.click("#previousAge");
  await equinox(-1864, "Aries");
  await p.click("#undo");
  await equinox(-67, "Pisces");
  await p.click("#redo");
  await equinox(-1864, "Aries");
  await p.click("#nextAge");
  await equinox(-67, "Pisces");
  await p.click("#nextAge");
  await equinox(2598, "Aquarius");

  await enter("AD", "2326-05-01T09:08:07", "#showEquinox");
  await equinox(2326, "Pisces");
  await p.click("#nextAge");
  await equinox(2598, "Aquarius");
  await enter("BC", "0200-02-02 02:02:02");
  await check("Aries", "Aquarius", "200 BC", "02 Feb", "02:02:02");
  assert.equal(await p.inputValue("#when"), "0200-02-02 02:02:02");
  await p.click("#ageEquinox");
  await equinox(-199, "Aries");

  // Proleptic Gregorian year 0 (1 BC) is a leap year. Year -1 is not.
  await p.click("#dateBtn");
  await p.fill("#when", "0002-02-29 23:45:12");
  await p.click("#timeForm button");
  assert.ok(await p.isVisible("#timePanel"));
  assert.ok(await p.locator("#when").evaluate(input => !input.validity.valid));
  await p.fill("#when", "0001-02-29 23:45:12");
  await p.click("#timeForm button");
  await check("Pisces", "Pisces", "1 BC", "29 Feb", "23:45:12");
  await p.click("#ageEquinox");
  await equinox(0, "Pisces");
  await enter("BC", "0001-12-31 23:55:12");
  await p.click("#dateBtn");
  await p.click("#ahead");
  await check("Pisces", "Capricornus", "1", "01 Jan", "00:05:12");
  assert.equal(await p.inputValue("#whenEra"), "AD");
  assert.equal(await p.inputValue("#when"), "0001-01-01T00:05:12");
  await p.click("#back");
  assert.equal(await p.inputValue("#whenEra"), "BC");
  assert.equal(await p.inputValue("#when"), "0001-12-31 23:55:12");
  await p.keyboard.press("Escape");

  await p.setViewportSize({ width: 390, height: 844 });
  await enter("BC", "6001-05-01 22:00:00", "#showEquinox");
  await equinox(-6000, "Gemini");
  assert.ok(await p.isDisabled("#previousAge"));
  await p.click("#nextAge");
  await equinox(-4540, "Taurus");
  await enter("AD", "8000-06-01T12:34:56", "#showEquinox");
  await equinox(8000, "Sagittarius");
  assert.ok(await p.isDisabled("#nextAge"));
  await p.click("#previousAge");
  await equinox(6275, "Sagittarius");
  assert.ok(await p.locator("#ageBar").evaluate(bar => {
    const rect = bar.getBoundingClientRect();
    return rect.left >= 0 && rect.right <= innerWidth && bar.scrollWidth <= bar.clientWidth;
  }));
  await p.click("#skyBtn");
  await p.uncheck("#patterns");
  await p.waitForSelector("#ageBar", { state: "hidden" });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
