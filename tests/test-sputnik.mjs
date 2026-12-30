import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { chromium } from "playwright";
import { PNG } from "pngjs";
import { preview } from "vite";
import { sputnik1, events as e } from "../src/spacecraft/sputnik-events.mjs";
import { sputnikOrbit } from "../src/spacecraft/sputnik-orbit.js";
import { crossing, southbound } from "../src/spacecraft/sputnik-tracking.mjs";
import { sputnikPower } from "../src/spacecraft/sputnik-power.mjs";
import { beaconCue, sputnikChapters as chapters } from "../src/spacecraft/sputnik-guide.mjs";
import { fuelBudget } from "../src/spacecraft/engine-levels.js";
import { sputnikAvailable, sputnikCameras, sputnikCamera, sputnikFrame,
  sputnikPose } from "../src/camera/sputnik-broadcast.mjs";
import { elapsedClock } from "../src/ui/replay-timeline.mjs";

const at = t => sputnikOrbit(new Date(sputnik1.start + Math.round(t*1000))).pos.flight;
const release = at(e.deploy);
const remaining = fuelBudget({ engines: sputnikPower(0), e });
for (const [stage, cut] of [["rd107", e.joints], ["rd108", e.cutoff]]) {
  assert.equal(remaining(stage, e.pad), 1);
  assert(remaining(stage, cut/2) < .6 && remaining(stage, cut/2) > .4);
  assert.equal(remaining(stage, cut), 0);
}
assert.equal(chapters.length, 20);
assert.equal(chapters.at(-1).end, e.end);
for (const [i, chapter] of chapters.entries()) {
  const { start, end, key, media } = chapter;
  assert(key in e && start < end && (!i || start >= chapters[i - 1].end), key);
  if (media) assert(existsSync("public/sputnik/" + media));
}
assert.equal(beaconCue(e.silent - 4), null, "no repeating early beeps at radio silence");
for (const t of [e.deploy, e.return, e.tracking]) {
  assert.equal(beaconCue(t - .001), null);
  assert.equal(beaconCue(t), 0);
  assert.equal(beaconCue(t + 4.392), null);
}
const seen = new Set();
for (const t of [...Object.values(e), ...chapters.map(c => c.start), 5, 12, 34, 118,
  e.split + 11, 315, 319, 327, 335, 758, 1750, e.end - 2]) {
  const flight = at(t);
  flight.pose = sputnikPose(flight, release);
  const id = sputnikCamera("auto", flight);
  if (id) seen.add(id);
  for (const camera of Object.keys(sputnikCameras)) {
    const enabled = sputnikAvailable(flight, camera);
    assert.equal(sputnikCamera(camera, flight), enabled ? camera : "");
    if (!enabled) continue;
    for (const aspect of [.46, 1.78]) {
      const { target, position, up, tangent, range, eye } = sputnikFrame(camera, flight, aspect);
      assert(eye.length() > 6371 && Number.isFinite(range) && range > .5);
      assert(tangent > 0 && tangent < 2);
      assert(position.sub(target).normalize().cross(up).length() > .1, camera);
    }
  }
}
assert.deepEqual(seen, new Set(Object.keys(sputnikCameras)));
assert.equal(sputnikCamera("auto", at(e.pad - 1)), "");
assert.equal(sputnikCamera("auto", at(e.end + 1)), "");
assert.equal(sputnikCamera("auto", at(e.split)), "cross");
assert.equal(sputnikCamera("auto", at(e.reflector)), "reflector");
assert.equal(sputnikCamera("auto", at(e.entry)), "wake");

const server = await preview({ preview: { host: "127.0.0.1", port: 0, open: false } });
let browser;
try {
  browser = await chromium.launch({
    channel: process.platform === "win32" ? "msedge" : undefined,
    args: process.platform === "darwin"
      ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
      : ["--enable-unsafe-swiftshader"],
  });
  const p = await browser.newPage({ viewport: { width: 1360, height: 850 }, deviceScaleFactor: .7 });
  p.setDefaultTimeout(30000);
  const errors = [];
  p.on("pageerror", err => {
    console.error(err);
    errors.push(err.message);
  });
  p.on("console", msg => {
    if (/Shader Error|GL_INVALID|WebGL: INVALID|THREE.WebGLTextures: Trying to use/.test(msg.text())) errors.push(msg.text());
  });
  await p.route("**/api/tle", route => route.fulfill({ path: "data/fallback.txt" }));
  await p.route(url => url.hostname !== "127.0.0.1", route => route.abort());
  await p.addInitScript(() => {
    const Audio = window.Audio;
    window.tracks = [];
    window.Audio = function (...args) {
      const track = new Audio(...args);
      window.tracks.push(track);
      return track;
    };
  });
  await p.goto(server.resolvedUrls.local[0]);
  await p.waitForSelector("#loading", { state: "detached" });
  const launch = async (name, guided = true) => {
    await p.click("#menuBtn");
    await p.click("#exploreMissions");
    await p.click('#missionList button[value="' + name + '"]');
    await p.waitForFunction(() => document.querySelector("#missionPicture").naturalWidth > 0);
    await p.click(guided ? "#guidedLaunch" : "#standardLaunch");
    await p.waitForSelector('#playReplay[aria-label="Pause"]');
    await p.click("#playReplay");
    await p.waitForSelector('#playReplay[aria-label="Play"]');
  };
  const jump = async key => {
    await p.locator('[data-event="' + key + '"]').dispatchEvent("click");
    await p.waitForFunction(clock => document.querySelector("#missionTime").textContent === clock,
      elapsedClock(e[key]));
  };
  const mosaic = p.waitForResponse(r => r.url().endsWith("/sputnik/site/downrange.webp"));
  await launch("sputnik1");
  assert((await mosaic).ok(), "downrange imagery available");
  assert.equal(await p.inputValue("#subject"), "sputnik1");
  assert(await p.isChecked("#autoBroadcast"));
  assert.equal(await p.inputValue("#broadcastCamera"), "aerial");
  assert.equal(await p.locator("#guideChapters option").count(), chapters.length);
  assert(await p.isHidden("#starlinkPayload") && await p.isHidden("#guideCC"));
  await p.waitForFunction(() => document.querySelector("#guidePhoto").naturalWidth > 0);
  await jump("lift");
  assert.equal(await p.locator("#engineStatus .lit").count(), 20);
  await p.click("#sputnikLogOpen");
  assert.equal(await p.inputValue("#sputnikDirection"), "height");
  assert.equal(await p.locator("#sputnikLog tbody tr").count(), 17);
  assert.match(await p.locator("#sputnikLog tbody tr").nth(5).innerText(), /57\.953/);
  await p.selectOption("#sputnikDirection", "speed");
  assert.equal(await p.locator("#sputnikLog tbody tr").count(), 16);
  assert.match(await p.locator("#sputnikLog tbody tr").nth(5).innerText(), /2189/);
  await p.locator("#sputnikLog tbody button").nth(5).click();
  await p.waitForFunction(clock => document.querySelector("#missionTime").textContent === clock, elapsedClock(e.split));
  assert.equal(await p.innerText("#flightStage"), "R-7");
  assert.equal(await p.inputValue("#broadcastCamera"), "cross");
  assert.equal(await p.innerText("#guideTitle"), "The Korolev cross");
  await jump("sideCut");
  assert.equal(await p.locator("#engineStatus .lit").count(), 20);
  await jump("joints");
  assert.equal(await p.innerText("#flightStage"), "Block A");
  assert.equal(await p.locator("#engineStatus .lit").count(), 4);
  await jump("cutoff");
  await p.waitForFunction(() => document.querySelector("#sputnikInertial").textContent.includes("7.97"));
  await p.waitForFunction(() => document.querySelector("#stats").textContent.includes("7.77"));
  assert.equal(await p.locator("#engineStatus .lit").count(), 0);
  await jump("deploy");
  assert.equal(await p.innerText("#flightStage"), "PS-1");
  assert.match(await p.innerText("#sputnikTrack"), /96\.17 min/);
  assert(await p.isVisible("#sputnikBeacon"));
  await p.click("#playReplay");
  await p.waitForFunction(() => window.tracks.some(t =>
    t.src.endsWith("/sputnik/beacon.mp3") && t.currentTime > 0 && !t.paused && !t.muted));
  await p.click("#playReplay");
  await p.waitForFunction(() => window.tracks.every(t => t.paused));
  await p.click("#guideSound");
  assert(await p.locator("#guideSound").evaluate(b => b.classList.contains("muted")));
  await jump("reflector");
  assert.equal(await p.inputValue("#broadcastCamera"), "reflector");
  assert(await p.isHidden("#sputnikBeacon"));
  await p.click("#guideSound");
  await p.click("#sputnikLogOpen");
  assert.equal(await p.locator("#sputnikLog tbody tr").count(), 27);
  assert.match(await p.innerText("#sputnikLog p"), /RMS error 0\.29 s · Largest error 0\.85 s/);
  await p.selectOption("#sputnikDirection", "south");
  assert.equal(await p.locator("#sputnikLog tbody tr").count(), 25);
  assert.match(await p.innerText("#sputnikLog p"), /RMS error 0\.77 s · Largest error 2\.40 s/);
  const first = crossing(southbound[0], false);
  assert.equal(await p.locator("#sputnikLog tbody tr").first().locator("td").last().innerText(),
    Math.abs(first.difference).toFixed(2) + (first.difference < 0 ? " s early" : " s late"));
  await p.selectOption("#sputnikDirection", "north");
  await p.locator("#sputnikLog tbody button").first().click();
  await p.waitForFunction(clock => document.querySelector("#missionTime").textContent === clock,
    elapsedClock(e.tracking));
  assert(await p.isHidden("#sputnikLog"));
  assert.match(await p.innerText("#guideTitle"), /Listening/);
  await jump("silent");
  assert.match(await p.innerText("#guideVoice"), /Radio silent/);
  await jump("late");
  assert.match(await p.innerText("#sputnikTrack"), /91\.00 min/);
  await jump("entry");
  assert.equal(await p.inputValue("#broadcastCamera"), "wake");
  // In the close-up, the upper shell reflects space and the lower shell
  // reflects Earth. Sample broad areas clear of the bright outer shock.
  await p.selectOption("#broadcastCamera", "shell");
  const shellSample = async gap => {
    const t = e.end - gap;
    await p.locator("#missionScrub").fill(String(t));
    await p.waitForFunction(clock => document.querySelector("#missionTime").textContent === clock, elapsedClock(t));
    const { data, width, height } = PNG.sync.read(await p.screenshot({
      clip: { x: 675, y: 325, width: 130, height: 210 },
    }));
    const count = width * Math.floor(height / 3);
    let warmth = 0, blue = 0;
    for (let i = 0; i < 4 * count; i += 4) {
      warmth += data[i] - data[i + 2];
      blue += data[data.length - 4 * count + i + 2];
    }
    return { warmth: warmth / count, blue: blue / count };
  };
  const cold = await shellSample(120);
  const lit = await shellSample(60);
  const dull = await shellSample(15);
  assert(lit.warmth > cold.warmth + 40, "the polished shell reflects the plasma");
  assert(dull.blue < cold.blue * .7, "the Earth reflection fades as the shell roughens");
  const rewind = await shellSample(120);
  assert(Math.abs(rewind.warmth - cold.warmth) < 3 && Math.abs(rewind.blue - cold.blue) < 3,
    "rewinding restores the polished shell");
  await p.check("#autoBroadcast");
  await jump("end");
  assert.equal(await p.innerText("#flightStage"), "Burn-up");
  assert.match(await p.innerText("#guideProgress"), /complete/);
  await jump("deploy");
  await p.selectOption("#broadcastCamera", "horizon");
  // The camera picker and automatic-mode checkbox reconcile in the next frame.
  await p.waitForFunction(() => !document.querySelector("#autoBroadcast").checked);
  assert.equal(await p.inputValue("#broadcastCamera"), "horizon");
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForSelector("#ui[data-shared-guide]");
  for (const id of ["guideChapters", "guideNext", "guideSound", "guideStart"]) {
    const rect = await p.locator("#" + id).boundingBox();
    assert(rect && rect.x >= -1 && rect.x + rect.width <= 391 && rect.y + rect.height <= 845, id);
  }
  await p.click("#guideClose");
  await p.selectOption("#phaseJump", "range");
  assert.equal(await p.inputValue("#sputnikDirection"), "height");
  assert(await p.locator("#sputnikLog table").evaluate(el => el.scrollWidth <= el.parentElement.clientWidth));
  await p.keyboard.press("Escape");
  await p.selectOption("#phaseJump", "log");
  assert.equal(await p.inputValue("#sputnikDirection"), "north");
  assert(await p.locator("#sputnikLog").evaluate(el => el.scrollWidth <= el.clientWidth));
  await p.keyboard.press("Escape");
  await p.waitForSelector("#sputnikLog", { state: "hidden" });
  await p.setViewportSize({ width: 1360, height: 850 });
  await launch("apollo11");
  assert(await p.isVisible("#guideCC"));
  assert(await p.isHidden("#sputnikTrack") && await p.isHidden("#sputnikBeacon"));
  assert(!await p.evaluate(() => document.body.classList.contains("sputnik")));
  await launch("sputnik1", false);
  assert(await p.isHidden("#guide"));
  assert(!await p.isChecked("#autoBroadcast"));
  await p.click("#live");
  await p.waitForSelector('#replayNotice[data-edge="after"]');
  assert(await p.isHidden("#map") && await p.isHidden("#telemetry"));
  await p.click("#guideStart");
  await p.waitForSelector("#guideStory");
  assert.equal(await p.inputValue("#broadcastCamera"), "aerial");
  assert(await p.isVisible("#telemetry"));
  assert.deepEqual(errors, []);
  console.log("Sputnik 1 cameras, launch, radio playback, orbital profile, mobile layout and mission changes passed");
} finally {
  await browser?.close();
  await server.close();
}
