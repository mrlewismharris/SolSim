// Production replay. ARTEMIS_AUDIT=1 saves the guide and camera frames.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { preview } from "vite";
import { chromium } from "playwright";
import { artemis1, events as firstEvents } from "../src/spacecraft/artemis-events.mjs";
import * as firstCameras from "../src/camera/artemis-broadcast.mjs";
import * as firstGuide from "../src/spacecraft/artemis-guide.mjs";
import { artemisVideo as firstVideo } from "../src/spacecraft/artemis-archive.mjs";
import { elapsedClock } from "../src/ui/replay-timeline.mjs";

import { artemis2, events as crewEvents } from "../src/spacecraft/artemis2-events.mjs";
import * as secondCameras from "../src/camera/artemis2-broadcast.mjs";
import * as secondGuide from "../src/spacecraft/artemis2-guide.mjs";
import { artemis2Video } from "../src/spacecraft/artemis2-archive.mjs";

const crew = process.argv[2] === "artemis2";
const mission = crew ? artemis2 : artemis1;
const e = crew ? crewEvents : firstEvents;
const artemisCamera = crew ? secondCameras.artemis2Camera : firstCameras.artemisCamera;
const artemisWindows = crew ? secondCameras.artemis2Windows : firstCameras.artemisWindows;
const artemisCuts = crew ? secondCameras.artemis2Cuts : firstCameras.artemisCuts;
const artemisChapters = crew ? secondGuide.artemis2Chapters : firstGuide.artemisChapters;
const artemisIssues = crew ? secondGuide.artemis2Issues : firstGuide.artemisIssues;
const artemisVideo = crew ? artemis2Video : firstVideo;
const folder = crew ? ".tools/a2/replay" : ".tools/artemis/replay";
const audit = process.env.ARTEMIS_AUDIT === "1";
const tv = process.env.ARTEMIS_TV === "1";
const desktop = { width: 1280, height: 800 };
const server = process.env.ORBIT_URL ? null : await preview({ preview: { port: 0, open: false } });
const url = process.env.ORBIT_URL || server.resolvedUrls.local[0];
let browser;
try {
  browser = await chromium.launch({
    args: process.platform === "darwin" ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
      : ["--enable-unsafe-swiftshader"],
  });
  const p = await browser.newPage({ viewport: desktop, deviceScaleFactor: audit ? 1 : .66 });
  const errors = [];
  p.setDefaultTimeout(60000);
  p.on("pageerror", err => { errors.push(err.message); console.error(err); });
  p.on("console", m => {
    if (/Shader Error|GL_INVALID|WebGL: INVALID/.test(m.text())) errors.push(m.text());
  });
  await p.route("**/api/tle", route => route.fulfill({ path: "data/fallback.txt" }));
  await p.route(u => u.origin !== new URL(url).origin &&
    !(tv && u.origin === "https://images-assets.nasa.gov"), route => route.abort());
  await p.goto(url);
  await p.waitForSelector("#loading", { state: "detached" });
  const frame = () => p.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const slider = p.locator("#missionScrub");
  const scrub = async () => Number(await slider.inputValue());
  const play = async on => {
    const label = on ? "Pause" : "Play";
    if (await p.getAttribute("#playReplay", "aria-label") !== label) await p.click("#playReplay");
    await p.waitForSelector('#playReplay[aria-label="' + label + '"]');
  };
  const seek = async t => {
    await slider.evaluate((s, t) => {
      s.value = t;
      s.dispatchEvent(new Event("input", { bubbles: true }));
    }, t);
    await frame();
    assert.equal(await p.textContent("#missionTime"), elapsedClock(t));
  };
  async function launch(guided, id = mission.id) {
    await p.click("#menuBtn");
    await p.click("#exploreMissions");
    await p.click('#missionList button[value="' + id + '"]');
    await p.waitForFunction(() => document.querySelector("#missionPicture").naturalWidth);
    await p.click(guided ? "#guidedLaunch" : "#standardLaunch");
    await p.waitForSelector('#playReplay[aria-label="Pause"]');
    await play(false);
    assert.equal(await p.inputValue("#subject"), id);
    assert.equal(await p.isChecked("#autoBroadcast"), guided);
  }
  if (audit) mkdirSync(folder, { recursive: true });
  const shot = name => audit && p.screenshot({ path: folder + "/" + name + ".jpg", quality: 90 });
  const warning = p.locator("#guideIssue");
  await launch(false);
  const film = p.locator("#artemisFilm");
  assert.equal(await film.getAttribute("src"), null);
  assert.equal(await p.locator("#events button").count(), mission.events.length);
  assert(await p.isVisible("#navball"));
  await seek(-3);
  await shot("standard");
  await p.check("#autoBroadcast");
  for (const key of mission.phases) {
    await p.selectOption("#phaseJump", key);
    await frame();
    assert.equal(await scrub(), e[key], key);
    assert.equal(await p.inputValue("#broadcastCamera"), artemisCamera("auto", { t: e[key] }), key);
    assert(await warning.isHidden());
    if (["lift", "maxq", "far", "entry", "mains"].includes(key)) await shot(key);
  }
  const firing = crew ? [["lift", 6], ["split", 0], ["apogee", 1], ["manual", 4], ["uss", 1],
    ["disposal", 1], ["tli", 1], ["otc3", 8], ["rtc1", 4], ["cmRaise", 4], ["entry", 0]] : [["lift", 6], ["split", 0], ["raise", 1], ["opf", 1], ["om3", 8], ["rtc4", 4], ["sm", 0]];
  for (const [key, count] of firing) {
    await seek(e[key] + .5);
    assert.equal(await p.locator("#engineStatus .lit").count(), count, key);
  }
  // Check what the player reads on both legs, including a reverse
  // seek across the boundary and the long middle arc outside it.
  const crossings = crew ? [["soi", true], ["exit", false]]
    : [["soi", true], ["leave", false], ["reenter", true], ["exit", false]];
  for (const [key, entering] of crossings) {
    for (const dt of [-1, 0, 1, -1]) {
      await seek(Math.round((e[key] + dt) * 1000) / 1000);
      const moon = dt < 0 ? !entering : entering;
      assert.equal(await p.textContent("#navBody"), moon ? "Moon" : "Earth", key);
      assert.equal(await p.getAttribute("#flightSpeed", "title"), moon ? "Lunar velocity" : "Inertial speed", key);
      assert.equal(await p.isVisible("#lunarStats"), moon, key);
      assert(await p.isVisible("#artemisTrack"));
    }
  }
  for (const key of Object.keys(artemisIssues)) {
    await seek(e[key] - .15);
    await play(true);
    await p.waitForFunction(t => +document.querySelector("#missionScrub").value > t, e[key]);
    await play(false);
    assert(await warning.isHidden());
  }
  if (crew) {
    // Low evening Sun. As the horizon widens, the Cape photograph gives
    // up its texture slot to city lights between these two frames. Sample
    // only the top of the downward view, clear of the flickering jets.
    await seek(75.2);
    await p.selectOption("#broadcastCamera", "down");
    await frame();
    const terrain = () => p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => {
      const space = document.getElementById("space");
      const strip = document.createElement("canvas");
      const ctx = strip.getContext("2d");
      ctx.drawImage(space, 0, 0, space.width, space.height * .3, 0, 0, 96, 18);
      resolve(Array.from(ctx.getImageData(0, 0, 96, 18).data).filter((_, i) => i % 4 !== 3));
    })));
    const before = await terrain();
    await seek(75.3);
    const after = await terrain();
    const difference = after.reduce((sum, x, i) => sum + Math.abs(x - before[i]), 0) / after.length;
    assert(Math.max(...before) > 16 && difference < 6, "Cape terrain change " + difference);

    // The separate 3DEP mesh disappears at +75. It formerly left a
    // bright disc just above the plume, below the strip sampled above.
    await p.keyboard.press("h");
    const padPixels = () => p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => {
      const frame = document.createElement("canvas");
      frame.width = 640;
      frame.height = 400;
      const ctx = frame.getContext("2d");
      ctx.drawImage(document.getElementById("space"), 0, 0, 640, 400);
      resolve(Array.from(ctx.getImageData(307, 128, 28, 28).data).filter((_, i) => i % 4 !== 3));
    })));
    await seek(74.999);
    const inset = await padPixels();
    await seek(75);
    const globe = await padPixels();
    const jump = globe.reduce((sum, x, i) => sum + Math.abs(x - inset[i]), 0) / globe.length;
    assert(Math.max(...inset) > 16 && jump < 3, "LC-39B terrain change " + jump);
    await p.keyboard.press("h");
    await p.check("#autoBroadcast");
  }
  if (audit) {
    await p.keyboard.press("h");
    for (const [id, [, start, end]] of Object.entries(artemisWindows)) {
      for (const t of [start, Math.min(e.end - .8, end - .8)]) {
        await seek(t);
        await p.locator("#broadcastCamera").evaluate((s, id) => {
          s.value = id;
          s.dispatchEvent(new Event("change", { bubbles: true }));
        }, id);
        await frame();
        assert.equal(await p.inputValue("#broadcastCamera"), id);
        // The interface is hidden during the motion check. Advance the
        // actual player across the opening or towards the final frame.
        await shot(id + (t === start ? "First" : "Closing"));
        await p.locator("#playReplay").evaluate(button => button.click());
        await p.waitForFunction(t => +document.querySelector("#missionScrub").value >= t + .45, t);
        await p.locator("#playReplay").evaluate(button => {
          if (button.getAttribute("aria-label") === "Pause") button.click();
        });
        await frame();
        if (t === start) await shot(id + "Running");
        else {
          await seek(Math.min(e.end, end - .01));
          await shot(id + "Last");
        }
      }
    }
    await p.keyboard.press("h");
    await p.check("#autoBroadcast");
    for (const [i, [t]] of artemisCuts.entries()) {
      await seek(Math.max(e.pad, t - .4));
      await play(true);
      await p.waitForFunction(t => +document.querySelector("#missionScrub").value > t + .4, t);
      await play(false);
      await shot("cut" + i);
    }
  }
  await p.click("#restartReplay");
  await p.waitForSelector('#playReplay[aria-label="Pause"]');
  await play(false);
  assert(await scrub() < e.maxq);
  await launch(true);
  assert.equal(await p.locator("#guideChapters option").count(), artemisChapters.length);
  assert(await p.isVisible("#artemisBroadcast"));
  assert.match(await p.getAttribute("#artemisSource", "href"), /images\.nasa\.gov\/details\/KSC-/);
  const checkFilm = async t => {
    await seek(t);
    const clip = artemisVideo(t);
    assert.equal(await film.evaluate(v => v.src.split("#")[0]), clip.src);
    await p.waitForFunction(({ seconds, rate }) => {
      const v = document.querySelector("#artemisFilm");
      return v.paused && !v.seeking && v.readyState >= 2 && Math.abs(v.currentTime - seconds) < .04 &&
        Math.abs(v.playbackRate - rate) < .001;
    }, clip);
  };
  if (tv) {
    await checkFilm(-3);
    await p.click("#artemisSound");
    assert.equal(await film.evaluate(v => v.muted), false);
    await play(true);
    await p.waitForFunction(min => {
      const v = document.querySelector("#artemisFilm");
      return !v.paused && v.readyState >= 2 && v.currentTime > min;
    }, artemisVideo(-3).seconds + .2);
    await play(false);
    await p.click("#artemisSound");
    await checkFilm(-6);
    await p.click("#artemisToggle");
    await frame();
    assert.equal(await film.getAttribute("src"), null);
    await p.click("#artemisToggle");
    const samples = crew ? [e.apogee, e.approach, e.tli, e.hidden, e.total, e.sunrise, e.splash - 100] : [e.opf, e.dri, e.drd];
    for (const t of [2, 6, 193, e.detach + 6, ...samples, e.sm, e.mains, e.splash]) await checkFilm(t);
    await seek(-1);
  } else {
    await p.waitForFunction(() => document.querySelector("#artemisToggle").textContent === "Retry video");
    assert(await film.isHidden());
    assert(await p.isVisible("#guideCaption"));
    await p.click("#artemisToggle");
    await p.waitForFunction(() => document.querySelector("#artemisFilm").error);
  }
  await p.selectOption("#missionRate", "5");
  await play(true);
  await frame();
  assert.equal(await film.getAttribute("src"), null);
  await play(false);
  await p.selectOption("#missionRate", "1");
  await seek(e.boosters);
  await p.selectOption("#broadcastCamera", "down");
  await frame();
  assert.equal(await p.inputValue("#broadcastCamera"), "down");
  assert(!await p.isChecked("#autoBroadcast"));
  await p.check("#autoBroadcast");
  await frame();
  await p.mouse.move(690, 401);
  await p.mouse.down();
  await p.mouse.move(749, 432, { steps: 4 });
  await p.mouse.up();
  await p.click("#resumeCamera");
  await frame();
  assert(await p.isChecked("#autoBroadcast"));
  await seek(crew ? e.flyby : e.outbound);
  assert(await p.isVisible("#artemisTrack"));
  assert(await p.isVisible("#lunarStats"));
  await shot("outbound");
  await seek(e.far);
  assert(await p.isHidden("#artemisBroadcast"));
  assert.equal(await film.getAttribute("src"), null);
  await shot("guide");
  assert(await p.evaluate(() => document.querySelector("#engineStatus").getBoundingClientRect().bottom <
    document.querySelector("#map").getBoundingClientRect().top));
  for (const [key, issue] of Object.entries(artemisIssues)) {
    for (const highlights of [true, false]) for (const speed of ["1", "20"]) {
      await p.emulateMedia({ reducedMotion: speed === "20" ? "reduce" : "no-preference" });
      await p.locator("#guideHighlights").setChecked(highlights);
      await seek(e[key] - .25);
      await p.selectOption("#missionRate", speed);
      // At 20× the stop can happen on the very first frame.
      await p.click("#playReplay");
      await warning.waitFor();
      if (key === "power") assert.match(await p.innerText("#flightStage"), /4 trips/);
      assert.equal(await scrub(), e[key]);
      assert.equal(await p.getAttribute("#playReplay", "aria-label"), "Play");
      assert.equal(await p.innerText("#guideIssueTitle"), issue.title);
      assert.equal(await p.innerText("#guideIssueMark"), "!");
      assert.equal(await p.locator("#guideIssueMark").evaluate(el => getComputedStyle(el).color), "rgb(255, 153, 63)");
      const reading = await p.innerText("#flightData");
      if (highlights && speed === "1") {
        await p.waitForTimeout(1850);
        await shot(key);
        for (const size of [{ width: 390, height: 844 }, { width: 844, height: 390 }, desktop]) {
          await p.setViewportSize(size);
          await p.waitForFunction(() => ["guideIssueMark", "guideIssueTitle", "guideIssueContinue", "guideIssueText"].every(id => {
            const el = document.getElementById(id), r = el.getBoundingClientRect();
            return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
          }));
          assert.equal(await scrub(), e[key]);
          await shot(key + size.width);
        }
      }
      assert.equal(await p.innerText("#flightData"), reading);
      await p.click("#guideIssueContinue");
      await p.waitForFunction(t => +document.querySelector("#missionScrub").value > t, e[key]);
      assert.equal(await p.inputValue("#missionRate"), speed);
      assert(await warning.isHidden());
      await play(false);
      await p.selectOption("#missionRate", "-1");
      await seek(e[key] + .25);
      await play(true);
      await p.waitForFunction(t => +document.querySelector("#missionScrub").value < t, e[key]);
      await play(false);
      assert(await warning.isHidden());
    }
  }
  await p.selectOption("#missionRate", "1");
  await p.check("#guideHighlights");
  await seek(artemisChapters[0].end - .2);
  await play(true);
  await p.waitForFunction(t => +document.querySelector("#missionScrub").value >= t, artemisChapters[1].start);
  await play(false);
  await p.selectOption("#guideChapters", String(artemisChapters.length - 1));
  await p.waitForFunction(t => +document.querySelector("#missionScrub").value >= t, artemisChapters.at(-1).start);
  await play(false);
  assert(await scrub() >= artemisChapters.at(-1).start);
  await shot("recovery");
  await seek(e.end);
  assert.equal(await p.innerText("#flightStage"), "Afloat");
  if (crew) {
    await launch(true, "artemis1");
    assert.match(await p.getAttribute("#artemisSource", "href"), /KSC-20221116/);
    assert.equal(await p.locator("#broadcastCamera option[value=dock]").count(), 0);
    assert.equal(await p.locator("#guideChapters option").count(), firstGuide.artemisChapters.length);
  }
  await launch(false, "apollo11");
  assert.equal(await film.getAttribute("src"), null);
  assert(await p.isHidden("#artemisTrack"));
  assert(await warning.isHidden());
  assert.equal(await p.locator("#broadcastCamera option[value=wing]").count(), 0);
  assert.deepEqual(errors, []);
  console.log(mission.title + " replay, automatic and manual views, instruments, issue stops and mission changes passed");
} finally {
  await browser?.close();
  await server?.close();
}
