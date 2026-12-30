// Run against the production bundle. SOYUZ_AUDIT=1 saves a film strip
// around each automatic transition and both ends of every manual window.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";
import { mkdir, writeFile } from "node:fs/promises";
import { events, plannedEvents, soyuz5, soyuz5Planned } from "../src/spacecraft/soyuz-events.mjs";
import { soyuzChapters, plannedChapters, soyuzIssues } from "../src/spacecraft/soyuz-guide.mjs";
import { compareTime } from "../src/spacecraft/soyuz-scenarios.mjs";
import { historicalViews, plannedViews } from "../src/camera/soyuz-broadcast.mjs";
import { elapsedClock } from "../src/ui/replay-timeline.mjs";

const audit = process.env.SOYUZ_AUDIT === "1";
const dir = "screenshots/soyuz-audit";
const viewport = { width: 1360, height: 850 };
const server = process.env.ORBIT_URL ? null : await preview({
  preview: { host: "127.0.0.1", port: 0, open: false },
});
let browser;
try {
  browser = await chromium.launch({
    channel: process.platform === "win32" ? "msedge" : undefined,
    args: process.platform === "darwin"
      ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
      : ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({ viewport, deviceScaleFactor: audit ? 1 : .6 });
  const errors = [];
  page.on("pageerror", err => errors.push(err.message));
  page.on("console", msg => {
    if (/Shader Error|GL_INVALID|WebGL: INVALID|THREE.WebGLTextures: Trying to use/.test(msg.text()))
      errors.push(msg.text());
  });
  const url = process.env.ORBIT_URL || server.resolvedUrls.local[0];
  await page.route("**/api/tle", route => route.fulfill({ path: "data/fallback.txt" }));
  await page.route(u => u.origin !== new URL(url).origin, route => route.abort());
  // Three.js exposes the production renderer to its DevTools observer.
  await page.addInitScript(() => {
    window.__THREE_DEVTOOLS__ = new EventTarget();
    window.__THREE_DEVTOOLS__.addEventListener("observe", ({ detail }) => {
      if (detail.domElement?.id === "space") window.missionRenderer = detail;
    });
  });
  await page.goto(url);
  await page.waitForSelector("#loading", { state: "detached" });
  const field = id => page.locator("#" + id);
  const value = id => field(id).inputValue();
  const frame = () => page.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const play = async on => {
    const button = field("playReplay");
    if (await button.getAttribute("aria-label") !== (on ? "Pause" : "Play")) await button.click();
    await page.waitForSelector(on ? '#playReplay[aria-label="Pause"]' : '#playReplay[aria-label="Play"]');
  };
  const launch = async (id, guided) => {
    await page.click("#menuBtn");
    await page.click("#exploreMissions");
    const isSoyuz = id.startsWith("soyuz5");
    await page.click('#missionList button[value="' + (isSoyuz ? "soyuz5" : id) + '"]');
    await page.waitForFunction(() => document.querySelector("#missionPicture").naturalWidth > 0);
    assert.equal(await field("launchScenario").isVisible(), isSoyuz);
    if (isSoyuz) {
      await page.selectOption("#launchScenario", id);
      await page.waitForFunction(id => {
        const image = document.querySelector("#missionPicture");
        return image.src.endsWith(id + ".jpg") && image.naturalWidth > 0;
      }, id);
    }
    await page.click(guided ? "#guidedLaunch" : "#standardLaunch");
    await page.waitForSelector('#playReplay[aria-label="Pause"]');
    await play(false);
    assert.equal(await value("subject"), id);
    assert.equal(await field("autoBroadcast").isChecked(), guided);
    assert.equal(await field("guide").isVisible(), guided);
  };
  const clock = async t => {
    await frame();
    assert.equal(await field("missionTime").textContent(), elapsedClock(t), "clock at " + t);
  };
  const seek = async t => {
    await field("missionScrub").fill(String(t));
    await clock(t);
  };
  const jump = async (e, key) => {
    await page.locator('[data-event="' + key + '"]').dispatchEvent("click");
    await clock(e[key]);
  };
  const camera = async (id, auto = true) => {
    await frame();
    assert.equal(await value("broadcastCamera"), id);
    assert.equal(await field("autoBroadcast").isChecked(), auto);
  };
  const compare = async (from, t) => {
    const other = from === soyuz5 ? soyuz5Planned : soyuz5;
    await page.selectOption("#replayScenario", other.id);
    await clock(Math.round(compareTime(t, from) * 1000) / 1000);
    assert.equal(await value("subject"), other.id);
    assert.equal(await field("motionType").textContent(), other.motion);
    assert.equal(await field("playReplay").getAttribute("aria-label"), "Play");
  };
  const playTo = async (t, reverse = false) => {
    await play(true);
    await page.waitForFunction(([t, reverse]) => {
      const time = +document.querySelector("#missionScrub").value;
      return reverse ? time <= t : time >= t;
    }, [t, reverse]);
    await play(false);
  };

  const e = events, p = plannedEvents;
  const issue = page.locator("#guide #guideIssue");
  const visibleWarning = () => page.evaluate(() => {
    const issue = document.querySelector("#guideIssue").getBoundingClientRect();
    const area = document.querySelector("#guideBody").getBoundingClientRect();
    if (issue.top < area.top - 1 || issue.bottom > area.bottom + 1) return false;
    return ["guideIssueMark", "guideIssueTitle", "guideIssueText", "guideIssueContinue"].every(id => {
      const element = document.getElementById(id);
      const r = element.getBoundingClientRect();
      return element.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    });
  });
  const pauseAtIssue = async key => {
    // At high rates the first frame may already be paused at the event.
    await field("playReplay").click();
    await issue.waitFor({ state: "visible", timeout: 8000 });
    await clock(e[key]);
    assert.equal(+await value("missionScrub"), e[key], key);
    assert.equal(await field("playReplay").getAttribute("aria-label"), "Play");
    assert.equal(await field("guideIssueMark").innerText(), "!");
    assert(await field("guideIssueMark").isVisible());
    assert(await visibleWarning(), "unobstructed alert and Continue at " + key);
    assert.equal(await field("guideIssueTitle").innerText(), soyuzIssues[key].title);
    assert.equal(await field("guideIssueText").innerText(), soyuzIssues[key].text);
  };
  const resumeIssue = async (key, speed, button = "guideIssueContinue") => {
    await field(button).click();
    // Inspect the first advancing frame and pause in the same browser
    // task. At high speed a second click can race the next guided stop.
    const resumed = await page.waitForFunction(t => {
      if (+document.querySelector("#missionScrub").value <= t) return false;
      const play = document.querySelector("#playReplay");
      const state = {
        hidden: document.querySelector("#guideIssue").hidden,
        action: play.getAttribute("aria-label"),
        rate: document.querySelector("#missionRate").value,
      };
      if (state.action === "Pause") play.click();
      return state;
    }, e[key]);
    assert.deepEqual(await resumed.jsonValue(), { hidden: true, action: "Pause", rate: speed }, key);
    await page.waitForSelector('#playReplay[aria-label="Play"]');
  };
  const uninterrupted = async t => {
    await seek(t - .25);
    await playTo(t + .1);
    assert(await issue.isHidden());
  };
  await launch(soyuz5.id, true);
  await camera("site");
  assert.equal(await field("guideChapters").locator("option").count(), soyuzChapters.length);
  assert(await field("guideHighlights").isChecked());
  await page.uncheck("#guideHighlights");
  await seek(soyuzChapters[0].end - .5);
  await playTo(soyuzChapters[0].end + .25);
  assert(await field("guideGap").isVisible());
  await page.check("#guideHighlights");
  await playTo(soyuzChapters[1].start);
  assert.equal(await field("guideTitle").innerText(), soyuzChapters[1].title);
  // Exercise every warning at both speeds in each guide mode, including
  // rewinding through the same issue. Keep the short slow/fast cases too.
  const checkStop = async (key, speed, measureZoom = false) => {
    await seek(e[key] - .15);
    await page.selectOption("#missionRate", speed);
    assert(await issue.isHidden());
    if (measureZoom) await page.evaluate(() => {
      // Sample the first paused frame, then track that same camera's
      // projected size per metre at the spacecraft's local origin.
      const renderer = window.missionRenderer, draw = renderer.render;
      const panel = document.querySelector("#guideIssue");
      renderer.render = function (scene, camera) {
        if (camera.isPerspectiveCamera && camera.position.length() && panel.getClientRects().length) {
          renderer.render = draw;
          const scale = () => camera.projectionMatrix.elements[5] / camera.position.length();
          window.issueZoom = { first: scale(), scale };
        }
        return draw.call(this, scene, camera);
      };
    });
    await pauseAtIssue(key);
    if (key === "fault") {
      const color = await field("guideIssueMark").evaluate(el => getComputedStyle(el).color);
      const [r, g, b] = color.match(/\d+/g).map(Number);
      assert(r > 190 && r > g && g > b + 30, "orange warning marker");
    }
    if (measureZoom) {
      await page.waitForFunction(() => window.issueZoom?.scale() > 2 * window.issueZoom?.first,
        null, { timeout: 8000 });
      await clock(e.separate);
      assert(await issue.isVisible());
    }
    await resumeIssue(key, speed);
  };
  for (const highlights of [true, false]) {
    await field("guideHighlights").setChecked(highlights);
    for (const key of Object.keys(soyuzIssues)) {
      await checkStop(key, "1", highlights && key === "separate");
      await checkStop(key, "20");
    }
  }
  await checkStop("fan", "1000");
  await checkStop("seal", "0.25");
  // At a rate that spans the entire flight in a frame, the first
  // outstanding issue must win over every later issue and the replay end.
  await seek(e.pad);
  await page.selectOption("#missionRate", "1000000000");
  for (const key of Object.keys(soyuzIssues)) {
    await field(key === "fault" ? "playReplay" : "guideIssueContinue").click();
    await page.waitForFunction(t => +document.querySelector("#missionScrub").value === t, e[key]);
    assert.equal(await field("guideIssueTitle").innerText(), soyuzIssues[key].title);
    assert.equal(await field("playReplay").getAttribute("aria-label"), "Play");
  }
  await page.selectOption("#missionRate", "1");
  // An explicit forward jump across the failed separation keeps playing.
  await seek(e.separate - 10);
  await play(true);
  await page.locator('[data-event="recorder"]').dispatchEvent("click");
  await frame();
  assert(+await value("missionScrub") >= e.recorder && await issue.isHidden());
  assert.equal(await field("playReplay").getAttribute("aria-label"), "Pause");
  await play(false);
  for (const [key, id, stage, lit] of [
    ["lift", "pad", "11A511", 20], ["split", "cross", "11A511", 20],
    ["core", "lattice", "Block I", 4], ["deploy", "deploy", "Soyuz 5", 0],
    ["dock", "port", "Soyuz 5 + 4", 0], ["khrunov", "transfer", "Soyuz 5 + 4", 0],
    ["swingIn", "transfer", "Soyuz 5 + 4", 0], ["lookBack", "transfer", "Soyuz 5 + 4", 0],
    ["yeliseyev", "transfer", "Soyuz 5 + 4", 0], ["floatIn", "transfer", "Soyuz 5 + 4", 0],
    ["missed", "limb", "Soyuz 5", 0], ["separate", "separate", "Service module attached", 0],
    ["nose", "hatch", "Hatch first", 0], ["peak", "entry", "Ballistic entry", 0],
    ["drogue", "canopy", "Drogue", 0], ["rockets", "landing", "Main parachute", 0],
    ["land", "landing", "Crash landing", 0],
  ]) {
    await jump(e, key);
    await camera(id);
    assert.equal(await field("flightStage").innerText(), stage);
    assert.equal(await page.locator("#engineStatus .lit").count(), lit, key);
  }
  assert.equal(await field("flightHeight").innerText(), "0.0 m");
  assert(await field("navball").isVisible() && await page.isVisible("#soyuzTrack canvas"));
  for (const burn of ["early", "trim", "correction", "adjust", "retro"]) {
    await seek(e[burn] + .5);
    await camera("brake");
    assert.equal(await page.locator("#engineStatus .lit").count(), 1);
  }
  const track = field("soyuzTrack");
  for (const [t, text, state] of [
    [e.dock, "220 mm", "Captured"], [(e.dock + e.latch) / 2, "110 mm", "Captured"],
    [e.latch, "0 mm", "Docked"], [e.undock + 1, "160 mm", "Solo"],
  ]) {
    await seek(t);
    const info = await track.textContent();
    assert(info.includes(text) && info.includes(state), info);
  }
  await page.selectOption("#phaseJump", "recorder");
  await clock(e.recorder);
  const reel = page.locator("#wireRecorder .spool").first();
  const rotation = () => reel.getAttribute("transform");
  assert(await reel.isVisible());
  const origin = await rotation();
  await page.click("#nextEvent");
  await clock(e.seal);
  assert(await issue.isVisible(), "selecting a critical event opens its close-up");
  assert.notEqual(await rotation(), origin);
  assert.match(await field("wireRecorder").innerText(), /Burning hatch seal/);
  await page.click("#previousEvent");
  await clock(e.recorder);
  assert.equal(await rotation(), origin);
  await compare(soyuz5, e.recorder);
  await camera("entry");
  assert.equal(await page.locator('#broadcastCamera option[value="hatch"]').count(), 0);
  assert(await field("guide").isVisible() && !await field("guideHighlights").isChecked());
  assert.equal(await field("guideChapters").locator("option").count(), plannedChapters.length);
  assert.equal(await field("guideTitle").innerText(), "A protected hatch");
  assert(await field("wireRecorder").isHidden());
  assert.equal(await page.locator('[data-event="missed"], [data-event="recorder"]').count(), 0);
  await jump(p, "rockets");
  assert.equal(await page.locator('#engineStatus [data-stage="soft"] .lit').count(), 4);
  await jump(p, "land");
  assert.equal(await field("flightStage").innerText(), "Soft landing");
  await page.selectOption("#missionRate", "-1");
  await compare(soyuz5Planned, p.land);
  assert.equal(await value("missionRate"), "-1");
  // Reverse crosses the same instant without interruption. Forward
  // playback must stop again, and ordinary Play must also dismiss it.
  await playTo(e.rockets - .1, true);
  assert(await issue.isHidden());
  await page.selectOption("#missionRate", "5");
  await pauseAtIssue("rockets");
  await resumeIssue("rockets", "5", "playReplay");
  await playTo(e.land + .2);
  await page.selectOption("#missionRate", "1");
  await jump(e, "recorder");
  await page.selectOption("#broadcastCamera", "entry");
  await camera("entry", false);
  await compare(soyuz5, e.recorder);
  await camera("entry", false);
  await jump(p, "entry");
  await compare(soyuz5Planned, p.entry);
  await page.check("#autoBroadcast");
  await jump(e, "recorder");
  await page.mouse.move(710, 435);
  await page.mouse.down();
  await page.mouse.move(750, 465, { steps: 4 });
  await page.mouse.up();
  await camera("", false);
  await page.click("#resumeCamera");
  await camera("hatch");
  for (const [width, height] of [[390, 844], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(() => {
      const guide = document.querySelector("#guide");
      if (guide.scrollWidth > guide.clientWidth + 1) return false;
      return ["guideChapters", "guideClose", "playReplay", "missionScrub", "wireRecorder"].every(id => {
        const el = document.getElementById(id), r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      });
    });
    await page.click("#guideStart");
    await field("replayScenario").waitFor({ state: "visible" });
    // A stop should reveal the guide, even from a folded, shared pane.
    await page.click("#guideStart");
    await page.click("#guideFold");
    await page.click("#guideStart");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await seek(e.seal - .15);
    await pauseAtIssue("seal");
    assert(await field("wireRecorder").isVisible());
    assert.equal(await field("guideFold").getAttribute("aria-expanded"), "true");
    await seek(e.recorder);
    assert(await issue.isHidden());
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await field("guideChapters").waitFor({ state: "visible" });
  }
  await page.setViewportSize(viewport);
  await jump(e, "separate");
  assert(await issue.isVisible());
  await compare(soyuz5, e.separate);
  assert(await issue.isHidden());
  await compare(soyuz5Planned, p.separate);
  // Whole-millisecond scenario clocks must return to the first
  // frame of recovery, not the last frame of the landing camera.
  await jump(e, "open");
  await compare(soyuz5, e.open);
  await page.selectOption("#replayScenario", soyuz5.id);
  await clock(e.open);
  await camera("egress");
  await jump(e, "end");
  assert.match(await field("guideProgress").innerText(), /complete/);
  assert.equal(await field("launchScenario").locator("option").count(), 2);
  assert.equal(await field("replayScenario").locator("option").count(), 2);
  for (const key of ["airliner", "reportPosition", "rescue", "rescueLand", "approachCrew", "found", "end"]) {
    await jump(e, key);
    await camera("egress");
    assert.equal(await field("guideTitle").innerText(), soyuzChapters.findLast(c => c.start <= e[key]).title);
    assert.equal(await field("motionType").textContent(), "Reconstructed");
    assert(await issue.isHidden());
  }
  await jump(e, "rescue");
  await page.selectOption("#broadcastCamera", "landing");
  await camera("landing", false);
  await page.check("#autoBroadcast");
  await jump(e, "found");
  await camera("egress");
  await compare(soyuz5, e.found);
  assert.equal(await field("broadcastCamera").locator('option[value="egress"]').count(), 0);
  await launch(soyuz5.id, false);
  for (const key of ["egress", "rescueLand", "found", "airliner"]) {
    await jump(e, key);
    await camera("egress", false);
  }
  await launch(soyuz5Planned.id, true);
  await uninterrupted(p.separate);
  await jump(p, "separate");
  await camera("separate");
  assert.equal(await field("flightStage").innerText(), "Descent module");
  await launch(soyuz5Planned.id, false);
  await jump(p, "peak");
  assert.equal(await field("flightStage").innerText(), "Guided entry");
  await launch(soyuz5.id, false);
  await uninterrupted(e.separate);
  await jump(e, "recorder");
  assert(await page.isVisible("#mission #wireRecorder"));
  await page.click("#restartReplay");
  await page.waitForSelector('#playReplay[aria-label="Pause"]');
  await play(false);
  await frame();
  assert(+await value("missionScrub") < 0 && await field("wireRecorder").isHidden());
  // Compare at speed as well as on a paused clock. The two timelines
  // are identical at docking and should keep playing through the change.
  await jump(e, "dock");
  await page.selectOption("#missionRate", "5");
  await play(true);
  await page.selectOption("#replayScenario", soyuz5Planned.id);
  await frame();
  assert.equal(await field("playReplay").getAttribute("aria-label"), "Pause");
  assert.equal(await value("missionRate"), "5");
  assert.equal(await value("subject"), soyuz5Planned.id);
  assert(+await value("missionScrub") > e.dock);
  await play(false);
  await compare(soyuz5Planned, +await value("missionScrub"));
  await jump(e, "seal");
  await launch("vostok1", true);
  assert(await field("soyuzTrack").isHidden() && await field("wireRecorder").isHidden());
  assert(await field("replayScenario").isHidden());

  if (audit) {
    await mkdir(dir, { recursive: true });
    // Let the guide reserve its own screen space in both orientations.
    // Include every chapter, even those omitted from the alternate tour.
    for (const [mission, chapters] of [[soyuz5, soyuzChapters], [soyuz5Planned, plannedChapters]]) {
      await launch(mission.id, true);
      await page.uncheck("#guideHighlights");
      for (const [width, height] of [[390, 844], [844, 390]]) {
        await page.setViewportSize({ width, height });
        await frame();
        for (const [i, chapter] of chapters.entries()) {
          await seek(chapter.start + Math.min(6, (chapter.end - chapter.start) / 2));
          assert.equal(await field("guideTitle").innerText(), chapter.title);
          assert(await field("guide").evaluate(el => el.scrollWidth <= el.clientWidth + 1));
          await page.screenshot({ path: dir + "/" + mission.id + "-" + width + "-" + i + ".jpg", quality: 80 });
        }
      }
      await page.setViewportSize(viewport);
    }
    const log = [];
    for (const [m, times, { cuts, windows }] of [[soyuz5, e, historicalViews], [soyuz5Planned, p, plannedViews]]) {
      await launch(m.id, false);
      await page.check("#autoBroadcast");
      const record = async (t, duration, manual) => {
        await seek(Math.round(t * 1000) / 1000);
        if (manual !== undefined) await page.selectOption("#broadcastCamera", manual);
        await frame();
        if (manual !== undefined) await camera(manual, false);
        await field("playReplay").evaluate(button => button.click());
        do {
          const at = +await value("missionScrub");
          const name = String(log.length).padStart(5, "0");
          const id = await value("broadcastCamera");
          await page.screenshot({ path: dir + "/" + name + ".jpg", quality: 75 });
          log.push([name, m.id, manual ?? "auto", id, at]);
          if (at >= t + duration || at >= times.end) break;
          // The final frame can stop playback during screenshot capture.
          if (await field("playReplay").getAttribute("aria-label") === "Play") {
            assert(+await value("missionScrub") >= times.end, "Unexpected pause at " + at);
            break;
          }
        } while (true);
        if (await field("playReplay").getAttribute("aria-label") === "Pause")
          await field("playReplay").evaluate(button => button.click());
        await frame();
      };
      for (const [t, id] of cuts) {
        await record(Math.max(times.pad, t - .45), .9);
        assert.equal(log.at(-1)[3], id, m.title + " auto cut at " + t);
      }
      for (const [id, [a, b]] of Object.entries(windows)) {
        await record(a, .65, id);
        await record((a + b) / 2, .55, id);
        await record(b - .75, .72, id);
      }
      for (const t of [0, 118, 535, 7200, 90000, 130000, 205000, times.entry, times.land - 1])
        await record(t, .6, "");
      await writeFile(dir + "/frames.json", JSON.stringify(log));
    }
  }
  assert.deepEqual(errors, []);
  console.log("Soyuz 5 standard and guided launch, scenario changes, recorder, controls and recovery verified");
} finally {
  await browser?.close();
  await server?.close();
}
