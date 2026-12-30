// Run against the production bundle. VOSTOK_AUDIT=1 records the session and
// saves matched Apollo views, automatic cuts and all manual camera windows.
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { preview } from "vite";
import { events as apollo } from "../src/spacecraft/apollo-events.mjs";
import { events as e } from "../src/spacecraft/vostok-events.mjs";
import { vostokChapters as chapters } from "../src/spacecraft/vostok-guide.mjs";
import { cuts, windows } from "../src/camera/vostok-broadcast.mjs";
import { elapsedClock } from "../src/ui/replay-timeline.mjs";

const audit = process.env.VOSTOK_AUDIT === "1";
const dir = "screenshots/vostok-audit";
const viewport = { width: 1360, height: 850 };
const marks = [];
const server = process.env.ORBIT_URL ? null : await preview({
  preview: { host: "127.0.0.1", port: 0, open: false },
});
let browser, page;
try {
  browser = await chromium.launch({
    channel: process.platform === "win32" ? "msedge" : undefined,
    args: process.platform === "darwin"
      ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
      : ["--enable-unsafe-swiftshader"],
  });
  page = await browser.newPage({
    viewport, deviceScaleFactor: .6,
    recordVideo: audit ? { dir, size: viewport } : undefined,
  });
  const began = performance.now();
  const mark = name => {
    if (audit) marks.push({ seconds: (performance.now() - began) / 1000, name });
  };
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on("pageerror", err => errors.push(err.message));
  page.on("console", msg => {
    if (/Shader Error|GL_INVALID|WebGL: INVALID|THREE.WebGLTextures: Trying to use/.test(msg.text()))
      errors.push(msg.text());
  });
  const url = process.env.ORBIT_URL || server.resolvedUrls.local[0];
  await page.route("**/api/tle", route => route.fulfill({ path: "data/fallback.txt" }));
  await page.route(u => u.origin !== new URL(url).origin, route => route.abort());
  await page.goto(url);
  await page.waitForSelector("#loading", { state: "detached" });

  const turnPlayback = async on => {
    await page.click("#playReplay");
    await page.waitForSelector(on ? '#playReplay[aria-label="Pause"]' : '#playReplay[aria-label="Play"]');
  };
  const launch = async (id, guided) => {
    await page.click("#menuBtn");
    await page.click("#exploreMissions");
    await page.click('#missionList button[value="' + id + '"]');
    await page.waitForFunction(() => document.querySelector("#missionPicture").naturalWidth > 0);
    await page.click(guided ? "#guidedLaunch" : "#standardLaunch");
    await page.waitForSelector('#playReplay[aria-label="Pause"]');
    await turnPlayback(false);
    assert.equal(await page.inputValue("#subject"), id);
    assert.equal(await page.isChecked("#autoBroadcast"), guided);
  };
  const clock = t => page.waitForFunction(text => document.querySelector("#missionTime").textContent === text,
    elapsedClock(t));
  const seek = async t => {
    await page.locator("#missionScrub").fill(String(t));
    await clock(t);
  };
  const jump = async key => {
    await page.locator('[data-event="' + key + '"]').dispatchEvent("click");
    await clock(e[key]);
  };
  const camera = (id, auto) => page.waitForFunction(([id, auto]) =>
    document.querySelector("#autoBroadcast").checked === auto &&
    document.querySelector("#broadcastCamera").value === id, [id, auto]);
  const snap = async name => {
    if (audit) {
      await page.screenshot({ path: dir + "/" + name + ".png" });
      mark(name);
    }
  };
  const playTo = async (t, reverse = false) => {
    await turnPlayback(true);
    await page.waitForFunction(([t, reverse]) => {
      const current = +document.querySelector("#missionScrub").value;
      return reverse ? current <= t : current >= t;
    }, [t, reverse], { timeout: audit ? 150000 : 30000 });
    // A slow frame at touchdown can carry the clock to the replay boundary.
    if (await page.getAttribute("#playReplay", "aria-label") === "Pause") await turnPlayback(false);
  };

  await launch("vostok1", true);
  await camera("site", true);
  const telemetryFrames = await page.locator("#telemetry").evaluate(async panel => {
    const visible = [];
    for (let i = 0; i < 4; i++) {
      await new Promise(requestAnimationFrame);
      visible.push(panel.checkVisibility());
    }
    return visible;
  });
  assert.deepEqual(telemetryFrames, [true, true, true, true], "Telemetry stays visible across frames");
  assert.equal(await page.locator("#guideChapters option").count(), chapters.length);
  assert(await page.isHidden("#guideCC") && await page.isHidden("#starlinkPayload"));
  assert(await page.isChecked("#guideHighlights"));
  await page.uncheck("#guideHighlights");
  await seek(chapters[0].end - .5);
  await playTo(chapters[0].end + .5);
  assert(await page.isVisible("#guideGap"));
  await page.check("#guideHighlights");
  await playTo(chapters[1].start);
  assert.equal(await page.innerText("#guideTitle"), chapters[1].title);

  const brakeGauge = () => page.getAttribute('#engineStatus [data-stage="tdu"]', "aria-label");
  for (const [key, id, stage, lit] of [
    ["lift", "pad", "Vostok-K", 20], ["split", "cross", "Vostok-K", 20],
    ["fairing", "shroud", "Block A", 4], ["core", "lattice", "Block E", 1],
    ["deploy", "release", "Vostok 1", 0], ["nominal", "brake", "Retrofire", 1],
    ["retroCut", "tumble", "Combined flight", 0],
    ["separate", "tumble", "Descent module", 0], ["entry", "wake", "Descent module", 0],
    ["eject", "seat", "Ejection seat", 0], ["main", "canopy", "Gagarin", 0],
  ]) {
    await jump(key);
    await camera(id, true);
    assert.equal(await page.innerText("#flightStage"), stage, key);
    assert.equal(await page.locator("#engineStatus .lit").count(), lit, key);
    if (key === "deploy") assert.match(await brakeGauge(), /, 100% of planned fuel/);
    if (key === "retroCut") assert.match(await brakeGauge(), /, 0% of planned fuel/);
  }
  await jump("capsuleLand");
  await camera("capsule", true);
  assert.equal(await page.innerText("#flightStage"), "Capsule landed");
  assert.equal(await page.innerText("#flightHeight"), "0.0 m");
  const plot = () => page.locator("#vostokTrack").textContent();
  assert.match(await plot(), /Following capsule/);
  assert.match(await plot(), /Harness · [1-9]\d+ m/);
  assert.match(await plot(), /Capsule · 0 m/);
  await page.selectOption("#broadcastCamera", "canopy");
  await camera("canopy", false);
  assert.equal(await page.innerText("#flightStage"), "Gagarin");
  assert.match(await plot(), /Following harness/);
  await page.click("#showEventSubject");
  await camera("capsule", false);
  await clock(e.capsuleLand);
  await page.check("#autoBroadcast");
  await camera("capsule", true);
  await page.mouse.move(viewport.width / 2, viewport.height / 2);
  await page.mouse.down();
  await page.mouse.move(viewport.width / 2 + 40, viewport.height / 2 + 20, { steps: 3 });
  await page.mouse.up();
  await camera("", false);
  assert.match(await plot(), /Following capsule/);
  await page.click("#resumeCamera");
  await camera("capsule", true);
  assert.match(await plot(), /Following capsule/);
  await jump("land");
  await camera("canopy", true);
  assert.equal(await page.innerText("#flightStage"), "Landed");
  assert.equal(await page.innerText("#flightHeight"), "0.0 m");
  assert.match(await plot(), /Following harness/);
  assert.match(await plot(), /Harness · 0 m/);
  await jump("end");
  assert.match(await page.innerText("#guideProgress"), /complete/);

  // The last two measured upper contacts are only 20 ms apart. Rewind
  // across them and require the same stage and clock on the second pass.
  for (const ms of [-1, 0, 1, -1, 0]) {
    await seek((Math.round(e.free * 1000) + ms) / 1000);
    assert.equal(await page.innerText("#flightStage"), ms < 0 ? "Vostok-K" : "Block A");
  }
  await jump("deploy");
  for (const [width, height] of [[390, 844], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(() => {
      const guide = document.querySelector("#guide");
      if (guide.scrollWidth > guide.clientWidth + 1) return false;
      return ["guideChapters", "guideNext", "guideClose", "playReplay", "missionScrub"].every(id => {
        const el = document.getElementById(id);
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      });
    });
    await snap("guide-" + width);
  }
  await page.setViewportSize(viewport);
  // Relaunch the same mission from the menu. The old guide and automatic
  // camera should close. Standard event jumps still pick the right vehicle.
  await launch("vostok1", false);
  assert(await page.isHidden("#guide"));
  await jump("capsuleLand");
  await camera("capsule", false);
  await jump("land");
  await camera("", false);
  assert.equal(await page.innerText("#flightStage"), "Landed");
  await launch("apollo11", true);
  assert(await page.isVisible("#guideCC"));
  assert(await page.isHidden("#vostokTrack"));

  const pairs = [
    ["pad", -10, -10], ["engines", -6.4, -6.4], ["lift", 1, 1],
    ["staging", 166, 122.2], ["orbit", 810, 810],
    ["release", apollo.detach + 70, 689], ["entry", apollo.entry + 90, 5730],
    ["return", apollo.splash - 10, 6350],
  ];
  const compare = async id => {
    await launch(id, false);
    for (const [phase, a, v] of pairs) {
      const t = id === "apollo11" ? a : v;
      await seek(t);
      if (phase === "pad" && id === "vostok1") {
        await page.selectOption("#broadcastCamera", "site");
        await camera("site", false);
      } else await page.check("#autoBroadcast");
      await page.waitForTimeout(600);
      await snap(phase + "-" + id + "-" + t);
      await playTo(t + 2);
    }
  };
  if (audit) await compare("apollo11");
  await launch("vostok1", false);
  assert(await page.isHidden("#guide") && await page.isHidden("#apolloTrack"));
  await page.selectOption("#phaseJump", "apogee");
  await clock(e.apogee);
  for (const rate of [10, -10]) {
    await seek(e.apogee);
    await page.selectOption("#missionRate", String(rate));
    assert.equal(await page.inputValue("#quickRate"), String(rate));
    await playTo(e.apogee + rate, rate < 0);
  }
  await page.click("#restartReplay");
  await page.waitForSelector('#playReplay[aria-label="Pause"]');
  await turnPlayback(false);
  assert.equal(await page.inputValue("#missionRate"), "1");
  const restarted = +await page.inputValue("#missionScrub");
  assert(restarted >= e.countdown && restarted < e.pitch);
  assert.equal(await page.innerText("#flightStage"), "Vostok-K");

  if (audit) {
    await compare("vostok1");
    // Run through moving hardware at normal speed without scrubbing through
    // a contact, separation, ignition or the switch between landing subjects.
    assert.equal(await page.inputValue("#missionRate"), "1");
    for (const [start, end] of [
      [e.erector - 2, e.erectorClear + 2], [e.towers - 2, e.towers + 48],
      [e.mast - 2, 33], [e.throttle - 2, e.free + 10], [e.fairingCommand - 2, e.fairing + 9],
      [e.backup - 2, e.core + 10], [e.thirdCut - 2, e.deploy + 10],
      [e.pressurise - 2, e.delay + 14], [e.separate - 7, e.separate + 14],
      [e.peak - 15, e.peak + 8], [e.hatch - 5, e.capsuleMain + 12],
      [e.capsuleLand - 12, e.reserveOpen + 6], [e.land - 15, e.land + 12],
    ]) {
      await seek(start);
      mark("1× auto " + start + " to " + end);
      await playTo(end);
    }
    for (const [t, id] of cuts) {
      const from = Math.max(t - 1, e.pad);
      await seek(from);
      await playTo(t + 1);
      await seek(t);
      await camera(id, true);
      await snap("auto-" + (id || "chase") + "-" + t);
    }
    for (const [id, [start, end]] of Object.entries(windows)) {
      const samples = new Set([start, Math.round(500 * (start + end)) / 1000, end - 2]);
      for (const { start: t } of chapters) if (t > start && t < end - 2) samples.add(t);
      for (const t of [...samples].sort((a, b) => a - b)) {
        await seek(t);
        await page.selectOption("#broadcastCamera", id);
        await camera(id, false);
        await snap("manual-" + id + "-" + t);
        await playTo(id === "climb" && t === start ? end : t + 1);
      }
      await seek(end);
      await camera(id, false);
      await snap("manual-" + id + "-" + end);
    }
  }
  await page.click("#live");
  await page.waitForSelector('#replayNotice[data-edge="after"]');
  assert(await page.isHidden("#map") && await page.isHidden("#telemetry"));
  await page.click("#guideStart");
  await page.waitForSelector("#guideStory");
  await camera("site", true);
  assert.deepEqual(errors, []);
  console.log("Vostok 1 guided and standard replay, automatic and manual cameras, landings and mission changes passed");
} finally {
  await page?.context().close();
  await browser?.close();
  await server?.close();
  if (audit && page) await writeFile(dir + "/cues.json", JSON.stringify(marks, null, 2));
}
