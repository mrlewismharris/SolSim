import { clock } from "../src/spacecraft/missions.js";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";
import { Vector3 } from "three";
import {
  GeoVector,
  Rotation_EQJ_EQD,
  RotateVector,
  SiderealTime,
} from "astronomy-engine";
import { griffin1, events as e } from "../src/spacecraft/griffin-events.mjs";
import { griffinOrbit } from "../src/spacecraft/griffin-orbit.js";

function at(t) {
  const d = new Date(griffin1.start + t * 1000);
  const v = RotateVector(Rotation_EQJ_EQD(d), GeoVector("Moon", d, true));
  const moon = new Vector3(v.x, v.z, -v.y)
    .multiplyScalar(149597871)
    .applyAxisAngle(new Vector3(0, 1, 0), (-SiderealTime(d) * Math.PI) / 12);
  return griffinOrbit(d, moon).pos.flight;
}
assert.equal(Object.keys(e).length, griffin1.events.length);
for (const [i, [key, t]] of griffin1.events.entries()) {
  if (i) assert(t > griffin1.events[i - 1][1], key);
  const state = at(t);
  assert(state.speed >= 0 && state.altitude >= 0, key);
  assert(Math.abs(state.right.length() - 1) < 1e-6, key);
  assert(at(t - 0.01).point.distanceTo(at(t + 0.01).point) < 1, key);
}
for (let t = e.pdi; t < e.touch; t += 1)
  assert(at(t).altitude >= at(t + 1).altitude);
assert.equal(at(e.touch).speed, 0);
assert(at(e.drive + 45).speed > 0);
assert(at(e.cube + 30).speed > 0);
assert(at(e.beacon + 45).speed > 0);
assert.equal(at(e.beacon + 100).speed, 0);
assert(Math.abs(at(e.end).lunarGeo.latitude + (85.5 * Math.PI) / 180) < 1e-8);
assert(Math.abs(at(e.end).lunarGeo.longitude + (32 * Math.PI) / 180) < 1e-8);
assert.equal(at(e.end).altitude, 0);
assert.equal(at(e.wheels).surface.flip.y, 0);
for (let t = e.flip; t < e.wheels; t += 0.05) {
  const { flip, tilt } = at(t).surface;
  assert(flip.y >= 0.75 * Math.sin(tilt) - 1e-6, "front wheels above ground");
  const rearZ = flip.z - 0.75 * Math.cos(tilt);
  const rearY = flip.y + 0.345 + 0.75 * Math.sin(tilt);
  assert(
    Math.hypot(Math.max(0, rearZ - 1.345), Math.max(0, rearY - 2.084)) >= 0.345,
    "rear wheels clear deck",
  );
}
assert.equal(at(e.free).surface.cube.y, 0);
assert(at(e.cube + 30).surface.cube.y > 0);
assert(at(e.end).surface.flip.z > 30);
assert(at(e.end).surface.cube.x > 7);
assert.deepEqual(at(e.touch).surface, at(e.pad).surface);
console.log("Validated", griffin1.events.length, "events");
const server = await preview({
  preview: { host: "127.0.0.1", port: 0, open: false },
});
let browser;
try {
  browser = await chromium.launch({
    channel: process.platform === "win32" ? "msedge" : undefined,
    args: ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({
    viewport: { width: 1360, height: 850 },
    deviceScaleFactor: process.env.GRIFFIN_SHOTS ? 1.25 : 0.65,
  });
  const errors = [];
  page.on("pageerror", (err) => {
    errors.push(err.message);
    console.error(err.message);
  });
  page.on("console", (msg) => {
    if (/Shader Error|WebGL.*INVALID|mergeGeometries.*failed/.test(msg.text()))
      errors.push(msg.text());
  });
  await page.route("**/api/tle", (r) =>
    r.fulfill({ path: "data/fallback.txt" }),
  );
  await page.goto(server.resolvedUrls.local[0]);
  await page.keyboard.press("/");
  await page.fill("#globalSearch", "Griffin-1");
  await page
    .getByRole("button", { name: "Go to Griffin-1", exact: true })
    .click();
  await page.click("#playReplay");
  assert.equal(await page.inputValue("#subject"), "griffin1");
  assert.equal(await page.innerText("#motionType"), "PREDICTED");
  assert.equal(
    await page.locator("#events [data-source=Predicted]").count(),
    griffin1.events.length,
  );
  for (const key of [
    "lift",
    "sideSep",
    "detach",
    "mcc",
    "loi",
    "pdi",
    "touch",
    "flip",
    "drive",
    "cube",
    "beacon",
    "lidar",
    "pull",
    "end",
    "touch",
  ]) {
    await page.selectOption("#phaseJump", key);
    await page.waitForSelector(
      '#events [aria-current=step][data-event="' + key + '"]',
    );
    if (process.env.GRIFFIN_SHOTS)
      await page.screenshot({ path: "screenshots/griffin-" + key + ".png" });
    console.log(key, await page.innerText("#flightData"));
  }
  for (const [name, time] of [
    ["egress", e.flip + 7],
    ["lowering", e.cube + 30],
    ["mapping", e.lidar + 70],
    ["traction", e.pull + 20],
  ]) {
    await page.locator("#missionScrub").fill(String(time));
    await page.waitForFunction(
      (seconds) =>
        document.querySelector("#missionTime").textContent === seconds,
      clock(time),
    );
    if (process.env.GRIFFIN_SHOTS) {
      await page.keyboard.press("h");
      await page.screenshot({ path: "screenshots/griffin-" + name + ".png" });
      await page.keyboard.press("h");
    }
  }
  await page.selectOption("#phaseJump", "cube");
  await page.selectOption("#missionRate", "-1");
  await page.waitForSelector("#events [aria-current=step][data-event=drive]");
  await page.click("#playReplay");
  await page.selectOption("#phaseJump", "end");
  await page.selectOption("#missionRate", "1");
  await page.waitForFunction(
    () => document.querySelector("#playReplay").title === "Play",
  );
  assert.equal(await page.innerText("#missionTime"), "T+456:00:00");
  await page.setViewportSize({ width: 390, height: 844 });
  assert(
    await page
      .locator("#mission")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  );
  await page.setViewportSize({ width: 1360, height: 850 });
  await page.click("#globalSearch");
  await page.click("#exploreMissions");
  await page.click('#missionList button[value="apollo11"]');
  await page.click("#standardLaunch");
  assert.equal(await page.innerText("#motionType"), "RECONSTRUCTED");
  assert.equal(
    await page.locator("[data-event=lift] small").getAttribute("data-source"),
    "Recorded",
  );
  assert.equal(
    await page.locator("[data-event=mains] small").getAttribute("data-source"),
    "Reconstructed",
  );
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server.close();
}
