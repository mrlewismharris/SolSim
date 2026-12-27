import assert from "node:assert/strict";
import { chromium } from "playwright";
import { MathUtils, Quaternion, Vector3 } from "three";
import { mkdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { systemOrientation, systemPosition } from "../src/rendering/system-frame.mjs";
import { playbackTime } from "../src/ui/playback.mjs";

const first = Date.UTC(-6000, 0, 1), end = Date.UTC(8001, 0, 1);
assert.deepEqual(playbackTime(end - 1, 1), { time: first, looped: true });
assert.deepEqual(playbackTime(first, -1), { time: end - 1, looped: true });
const apollo = Date.parse("1969-07-20T20:17:40.123Z");
assert.deepEqual(playbackTime(apollo), { time: apollo, looped: false });
// One second at 100t× already exceeds the range of a JavaScript Date.
assert.equal(playbackTime(apollo, 1e17).time, first + (apollo - first + 1e17 % (end - first)) % (end - first));

// Compare an hour of spin in each body's own frame, independent of orbital motion.
const noon = new Date("2026-03-20T12:00:00Z");
const later = new Date(+noon + 3600000);
const up = new Vector3(0, 1, 0);
const degreesPerHour = {
  Sun: 0.591, Mercury: 0.256, Venus: -0.062, Earth: 15.041, Mars: 14.620,
  Jupiter: 36.272, Saturn: 33.783, Uranus: -20.882, Neptune: 22.547, Pluto: 2.348,
};
for (const [name, rate] of Object.entries(degreesPerHour)) {
  const start = systemOrientation(name, noon, new Quaternion());
  const current = systemOrientation(name, later, new Quaternion());
  const spin = new Quaternion().setFromAxisAngle(up, MathUtils.degToRad(rate));
  assert.ok(current.angleTo(start.clone().multiply(spin)) < MathUtils.degToRad(0.002), name + " axial spin");
  systemOrientation(name, noon, current);
  assert.ok(current.equals(start), name + " rewinds exactly");
}

// At 12 UTC near the March equinox, the Sun is close to overhead at 0°N, 0°E.
const sun = systemPosition({ name: "Earth", scale: 1 }, noon).negate();
const earth = systemOrientation("Earth", noon, new Quaternion());
const tilt = up.angleTo(up.clone().applyQuaternion(earth));
assert.ok(sun.angleTo(new Vector3(1, 0, 0).applyQuaternion(earth)) < MathUtils.degToRad(3), "Greenwich longitude");
assert.ok(Math.abs(MathUtils.radToDeg(tilt) - 23.44) < 0.1, "Earth's axial tilt");

mkdirSync("screenshots", { recursive: true });
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: process.platform === "darwin" ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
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

  const panel = p.locator("#systemPanel");
  const button = p.locator("#systemButton");
  const lines = p.locator("#systemLines");
  await p.click("#quickPlayback");
  await button.click();
  await panel.waitFor();
  await p.waitForSelector("#systemLabels button:visible");
  assert.equal(await p.locator("#systemLabels button").count(), 10);
  assert.ok(await lines.isChecked());
  await p.waitForTimeout(900);
  const image = () => p.screenshot({clip:{x:250,y:100,width:560,height:420}});
  const withLines = await image();
  await lines.uncheck();
  await p.waitForTimeout(250);
  assert.ok(!withLines.equals(await image()));
  await lines.check();
  await p.selectOption("#quickRate", String(1e13));
  await p.keyboard.press(".");
  await p.keyboard.press(".");
  for (const menu of ["#rate", "#quickRate", "#missionRate"])
    assert.equal(await p.inputValue(menu), String(1e14));
  assert.equal(await p.getAttribute("#quickPlayback", "aria-label"), "Play at 100t×");
  await p.click("#quickPlayback");
  await p.waitForSelector('#live[data-status="LOOPING"]');
  const date = await p.innerText("#date");
  await p.waitForFunction(previous => document.querySelector("#date").textContent !== previous, date);
  await p.click("#quickPlayback");
  assert.equal(await p.innerText("#live"), "PAUSED");
  await p.click("#dateBtn");
  assert.ok(await p.locator("#when").evaluate(input => input.checkValidity()));
  await p.click("#now");
  assert.equal(await p.inputValue("#quickRate"), "1");
  await p.click("#quickPlayback");
  await p.mouse.move(600,410);
  await p.mouse.down();
  await p.mouse.move(780,440,{steps:4});
  await p.mouse.up();
  await p.click("#reset");
  await p.mouse.click(540,350);
  await panel.waitFor({state:"hidden", timeout:3000});
  assert.equal(await p.inputValue("#subject"), "Sun");
  await p.waitForTimeout(350);
  assert.ok(await p.isHidden("#inspect"));
  await button.click();
  await p.getByLabel("Visit Mars", {exact:true}).click();
  await panel.waitFor({state:"hidden"});
  assert.equal(await p.inputValue("#subject"),"Mars");
  const scroll = (deltaY) => p.locator("#space").dispatchEvent("wheel", {deltaY});
  for (const world of ["Mars","Earth"]) {
    if (world === "Earth") {
      await p.click("#skyBtn");
      await p.selectOption("#subject","Earth");
    }
    await scroll(6000);
    await p.waitForTimeout(650);
    assert.ok(await panel.isHidden());
    for (let i=0;i<3;i++) {
      await scroll(120);
      await p.waitForTimeout(310);
    }
    assert.ok(await panel.isHidden(), "slow scrolling should stay at the stop");
    await p.evaluate(() => {
      for (let i=0;i<4;i++)
        document.querySelector("#space").dispatchEvent(new WheelEvent("wheel",{deltaY:110}));
    });
    await panel.waitFor({timeout:3000});
    if (world === "Earth") {
      await p.waitForTimeout(300);
      await p.screenshot({path:"screenshots/solar-system.png"});
      await p.setViewportSize({width:390,height:800});
      await p.waitForTimeout(350);
      await p.screenshot({path:"screenshots/solar-system-mobile.png"});
    }
    await p.click("#exitSystem");
    assert.equal(await p.inputValue("#subject"),world);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
