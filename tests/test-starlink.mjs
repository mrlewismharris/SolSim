import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

mkdirSync("screenshots", { recursive: true });
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: process.platform === "darwin"
    ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1080, height: 700 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  await p.route("**/api/satellites", (r) =>
    r.fulfill({ body: gunzipSync(readFileSync("data/satellites.tle.gz")) }),
  );
  await p.route("https://**/*", (r) => r.abort());
  await p.goto(process.env.ORBIT_URL || "http://127.0.0.1:8081");
  await p.waitForSelector("#loading", { state: "detached" });

  p.setDefaultTimeout(12000);
  p.on("pageerror", e => console.log(e.message));
  const search = async name => {
    await p.click("#globalSearch");
    await p.fill("#globalSearch", name);
  };
  assert.ok(await p.isHidden("#starlinkOption"));
  await search("30106");
  await p.getByRole("button", { name: "Replay launch of STARLINK-30106" }).first().click();
  await p.click("#playReplay");
  assert.equal(await p.inputValue("#starlinkPayload"), "56288");
  assert.equal(await p.locator("#starlinkPayload option").count(), 21);
  await p.click("#skyBtn");
  await p.check("#starlinkLinks");
  await p.click("#closeSky");
  assert.ok(await p.isHidden("#starlinkWeb"));
  for (const t of [3952, 3983]) {
    await p.fill("#missionScrub", String(t));
    await p.waitForSelector("#starlinkWeb");
    await p.waitForTimeout(400);
    await p.screenshot({ path: "screenshots/starlink-" + t + ".jpg" });
    assert.equal(await p.innerText("#flightStage"), "STARLINK-30106");
  }
  await p.selectOption("#starlinkPayload", "56286");
  await p.waitForFunction(() => document.querySelector("#flightStage").textContent === "STARLINK-30096");
  await p.selectOption("#starlinkPayload", "56287");
  await p.click("#playReplay");
  await p.waitForFunction(() => document.querySelector("#flightStage").textContent === "In orbit");
  assert.match(await p.innerText("#flightHeight"), / mi \([\d,.]+ km\)$/);
  assert.match(await p.innerText("#flightSpeed"), / mph \([\d,]+ km\/h\)$/);
  await p.screenshot({ path: "screenshots/starlink-coast.jpg" });
  await p.click("#playReplay");
  await p.click('[data-event="raising"]');
  await p.waitForFunction(() => document.querySelector("#missionTime").textContent === "T+07:05:13");
  await p.screenshot({ path: "screenshots/starlink-raising.jpg" });
  await p.click('[data-event="catalogue"]');
  await p.waitForFunction(() => document.querySelector("#missionTime").textContent === "T+25:05:13");
  await p.waitForSelector("#starlinkWeb");
  await p.fill("#missionScrub", "3900");
  await p.waitForSelector("#starlinkWeb", { state: "hidden" });
  await p.click("#exitReplay");
  await p.click("#live");
  await p.waitForSelector("#starlinkWeb");
  await p.screenshot({ path: "screenshots/starlink-live.jpg" });
  await p.click("#skyBtn");
  await p.uncheck("#starlinkLinks");
  await p.waitForSelector("#starlinkWeb", { state: "hidden" });
  await p.selectOption("#subject", "ISS");
  assert.ok(await p.isHidden("#starlinkOption"));
  await search("30097");
  await p.getByRole("button", { name: "Go to STARLINK-30097", exact: true }).first().click();
  assert.equal(await p.inputValue("#starlinkPayload"), "56303");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
