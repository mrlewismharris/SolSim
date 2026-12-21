import assert from "node:assert/strict";
import { chromium } from "playwright";
import { apollo11, events } from "../src/spacecraft/apollo-events.mjs";
import { descent } from "../src/spacecraft/apollo-descent.mjs";

// ALSJ, GET 102:45:08 and Mission Report contact velocities in ft/s.
const sixtyFeet = descent(102 * 3600 + 45 * 60 + 8);
const contact = descent(events.touch - 0.001);
const feet = (km) => km / 0.0003048;
assert.ok(Math.abs(feet(sixtyFeet.altitude) - 60) < 0.001);
assert.ok(Math.abs(feet(sixtyFeet.forward) - 2) < 0.001);
assert.ok(Math.abs(feet(contact.forward)) < 0.001);
assert.ok(Math.abs(feet(contact.right) + 2.1) < 0.001);
assert.ok(Math.abs(feet(contact.down) - 1.7) < 0.001);
assert.equal(descent(events.touch).speed, 0);
assert.equal(descent(events.touch).altitude, 0);
for (let t = events.pdi + 0.01; t < events.touch - 0.01; t += 0.125) {
  const sample = descent(t),
    before = descent(t - 0.005),
    after = descent(t + 0.005);
  assert.ok(sample.down >= 0 && sample.forward >= 0 && sample.altitude >= 0);
  const scale = 1 + sample.altitude / 1737.4;
  const speed =
    Math.hypot(
      before.altitude - after.altitude,
      (before.along - after.along) * scale,
      (before.across - after.across) * scale,
    ) / 0.01;
  assert.ok(Math.abs(sample.speed - speed) < 0.00001);
}

for (const [i, [key, time]] of apollo11.events.entries()) {
  if (i) assert.ok(time > apollo11.events[i - 1][1], key);
}
assert.equal(Object.keys(events).length, apollo11.events.length);
const browser = await chromium.launch({
  args:
    process.platform === "darwin"
      ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
      : ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 850 },
    deviceScaleFactor: 0.6,
  });
  const errors = [],
    models = new Set();
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (/Shader Error|THREE.GLTFLoader/.test(msg.text()))
      errors.push(msg.text());
  });
  page.on("response", (res) => {
    if (res.url().includes("/apollo/") && res.ok()) models.add(res.url());
  });
  await page.goto(process.env.ORBIT_URL || "http://127.0.0.1:8080");
  await page.keyboard.press("/");
  await page.fill("#globalSearch", "Apollo 11");
  await page
    .getByRole("button", { name: "Go to Apollo 11", exact: true })
    .click();
  await page.click("#playReplay");
  assert.equal(await page.inputValue("#subject"), "apollo11");
  assert.equal(
    await page.locator("#events button").count(),
    apollo11.events.length,
  );
  assert.ok(await page.isHidden("#followBooster"));
  for (const [key, expected] of Object.entries({
    pad: "1969-05-20T16:30:00",
    arrive: "1969-05-20T23:46:00",
    lift: "1969-07-16T13:32:00",
    park: "1969-07-16T13:43:49",
    tli: "1969-07-16T16:16:16",
    dock: "1969-07-16T16:56:03",
    loi: "1969-07-19T17:21:50",
    undock: "1969-07-20T17:44:00",
    touch: "1969-07-20T20:17:39",
    step: "1969-07-21T02:56:15",
    flag: "1969-07-21T03:41:43",
    ascent: "1969-07-21T17:54:00",
    redock: "1969-07-21T21:35:00",
    tei: "1969-07-22T04:55:42",
    entry: "1969-07-24T16:35:05",
    splash: "1969-07-24T16:50:35",
  })) {
    await page.selectOption("#phaseJump", key);
    await page.waitForFunction(
      (key) =>
        document.querySelector("#events [aria-current=step]")?.dataset.event ===
        key,
      key,
      { timeout: 7000 },
    );
    assert.equal(await page.innerText("#clock"), expected.slice(11));
    assert.equal(
      new Date((await page.inputValue("#when")) + "Z")
        .toISOString()
        .slice(0, 19),
      expected,
    );
    if (key === "flag") assert.match(await page.innerText("#stats"), /23.47/);
  }
  await page.selectOption("#phaseJump", "flag");
  await page.selectOption("#missionRate", "-10");
  await page.waitForFunction(
    () =>
      document.querySelector("#events [aria-current=step]")?.dataset.event ===
      "wind",
  );
  await page.click("#playReplay");
  await page.click("#exitReplay");
  await page.click("#launchSelected");
  await page.click("#restartReplay");
  await page.waitForFunction(() =>
    document.querySelector("#missionTime").textContent.startsWith("T−00:00:0"),
  );
  await page.click("#skyBtn");
  await page.selectOption("#subject", "ISS");
  assert.ok(await page.isHidden("#mission"));
  assert.equal(models.size, 4);
  assert.deepEqual(errors, []);
  console.log(
    apollo11.events.length,
    "ordered events, UTC anchors, models, reverse playback and exit verified",
  );
} finally {
  await browser.close();
}
