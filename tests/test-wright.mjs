// Run against the production bundle. WRIGHT_AUDIT=1 records the session and
// plays the full highlights sequence and saves each cut and manual view.
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { preview } from "vite";
import { events as e, trials } from "../src/spacecraft/wright-events.mjs";
import { wrightChapters as chapters } from "../src/spacecraft/wright-guide.mjs";
import { cuts, wrightCameras, wrightCamera, wrightAvailable } from "../src/camera/wright-broadcast.mjs";
import { elapsedClock } from "../src/ui/replay-timeline.mjs";

const audit = process.env.WRIGHT_AUDIT === "1";
const dir = "screenshots/wright-audit";
const viewport = { width: 1280, height: 720 };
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
    viewport, deviceScaleFactor: 1,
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
    }, [t, reverse], { timeout: audit ? 300000 : 30000 });
    // A slow frame at touchdown can carry the clock to the replay boundary.
    if (await page.getAttribute("#playReplay", "aria-label") === "Pause") await turnPlayback(false);
  };

  await launch("wrightFlyer", true);
  // A busy GPU can let the four-second opener elapse before Playwright
  // pauses the replay. Check the actual shot, then inspect the first frame.
  const pausedAt = +await page.inputValue("#missionScrub");
  assert.ok(pausedAt >= e.pad && pausedAt < e.lift);
  await camera(cuts.findLast(([start]) => start <= pausedAt)[1], true);
  await seek(e.pad);
  await camera("dunes", true);
  assert.equal(await page.locator("#guideChapters option").count(), chapters.length);
  assert(await page.isHidden("#guideCC") && await page.isHidden("#starlinkPayload"));
  assert(await page.isChecked("#guideHighlights"));
  assert(await page.isVisible("#wrightTrack") && await page.isHidden("#engineStatus"));
  const plot = () => page.locator("#wrightTrack").textContent();
  assert.match(await plot(), /966 rpm.*336 rpm/);
  if (audit) {
    mark("1× highlights");
    await playTo(e.end);
    await snap("end");
  }

  await page.uncheck("#guideHighlights");
  await seek(e.repair - .5);
  await playTo(e.repair + .5);
  assert(await page.isVisible("#guideGap"));
  assert.equal(await page.innerText("#flightStage"), "Interval");
  await page.check("#guideHighlights");
  await playTo(e.ready2);
  assert.equal(await page.innerText("#guideTitle"), chapters[6].title);

  const state = t => {
    const { trial, lift } = trials.findLast(r => t >= r.start);
    return { t, wright: { trial, airborneTime: t - lift } };
  };
  for (const [key, t] of Object.entries(e)) {
    await jump(key);
    await camera(wrightCamera("auto", state(t)), true);
    const f = state(t).wright;
    if (key.startsWith("lift")) {
      assert.equal(await page.innerText("#flightStage"), f.trial + " · In flight");
      assert.equal(await page.innerText("#flightSpeed"), "7.8 mph");
    } else if (key.startsWith("touch")) {
      const { feet } = trials[f.trial - 1];
      assert.equal(await page.innerText("#flightStage"), f.trial + " · Contact");
      assert.ok((await plot()).includes(feet + " / " + feet + " ft"));
    }
    if (["plate", "lift3", "after"].includes(key))
      await page.waitForFunction(() => {
        const image = document.querySelector("#guidePhoto");
        return image.checkVisibility() && image.naturalWidth > 0;
      });
  }
  assert.match(await page.innerText("#guideProgress"), /complete/);
  assert.match(await plot(), /Engine stopped/);
  assert.equal(await page.innerText("#flightHeight"), "0.00 m");
  await page.waitForSelector("#navball");
  // The panel becomes visible synchronously. Its first data arrives in
  // the next animation frame, even when the mission is paused.
  await page.waitForFunction(() => document.querySelector("#navBody").textContent !== "");
  assert.equal(await page.innerText("#navBody"), "Earth");
  assert.match(await page.innerText("#navTravel"), /Stationary/);
  await jump("lift4");
  assert.match(await page.innerText("#navTravel"), /000°/);
  assert.match(await page.innerText("#navTop"), /90°/);
  await page.waitForFunction(() => document.querySelector("#clock").textContent === "17:00:00");
  assert.match(await page.innerText("#date"), /17 Dec 1903/);
  await page.click('[data-shortcut="panel:#navball"]');
  for (const [t, id] of cuts) {
    await seek(t);
    await camera(id, true);
    await snap("auto-" + id + "-" + t);
  }
  for (const t of [e.repair + 400, e.return2 + 150, e.return3 + 60, e.plate, 3.001, e.lift4]) {
    await seek(t);
    for (const id of Object.keys(wrightCameras)) {
      const option = page.locator('#broadcastCamera option[value="' + id + '"]');
      assert.equal(await option.isDisabled(), !wrightAvailable(state(t), id), id + " at " + t);
    }
  }
  for (const ms of [-1, 0, 1, -1, 0]) {
    await seek(e.touch3 + ms / 1000);
    assert.equal(await page.innerText("#flightStage"), ms < 0 ? "3 · In flight" : "3 · Contact");
  }
  await jump("plate");
  await page.mouse.move(viewport.width / 2, viewport.height / 2);
  await page.mouse.down();
  await page.mouse.move(viewport.width / 2 + 40, viewport.height / 2 + 20, { steps: 3 });
  await page.mouse.up();
  await camera("", false);
  await page.click("#resumeCamera");
  await camera("negative", true);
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
  await launch("wrightFlyer", false);
  assert(await page.isHidden("#guide"));
  for (const mode of ["bird", "horizon", "free", "third"]) {
    await page.click('[data-mode="' + mode + '"]');
    await page.waitForSelector('[data-mode="' + mode + '"][aria-pressed="true"]');
    await snap(mode);
  }
  for (const r of trials) {
    await page.click("#wrightTrack button:nth-child(" + r.trial + ")");
    await clock(r.start);
    assert.equal(await page.innerText("#flightStage"), r.trial + " · Ready");
  }
  for (const id of Object.keys(wrightCameras)) {
    const times = audit ? [...new Set([...Object.values(e), ...trials.flatMap(r => [r.lift + 2.5, r.lift + 3.5, r.lift - 3]), 3, 5])] : [e.plate];
    for (const t of times.sort((a,b) => a-b)) {
      if (!wrightAvailable(state(t), id)) continue;
      await seek(t);
      await page.selectOption("#broadcastCamera", id);
      await camera(id, false);
      await snap("manual-" + id + "-" + t);
      if (audit && t < e.end && wrightAvailable(state(t + 1.5), id)) await playTo(t + 1);
    }
  }
  await page.selectOption("#phaseJump", "lift4");
  await clock(e.lift4);
  for (const rate of [10, -10]) {
    await seek(e.steady);
    await page.selectOption("#missionRate", String(rate));
    assert.equal(await page.inputValue("#quickRate"), String(rate));
    await playTo(e.steady + rate, rate < 0);
  }
  await page.click("#restartReplay");
  await page.waitForSelector('#playReplay[aria-label="Pause"]');
  await turnPlayback(false);
  assert.equal(await page.inputValue("#missionRate"), "1");
  const restarted = +await page.inputValue("#missionScrub");
  assert(restarted >= e.countdown && restarted < e.lift);
  assert.match(await plot(), /Flight 1 \/ 4/);
  await launch("apollo11", true);
  assert(await page.isVisible("#guideCC") && await page.isHidden("#wrightTrack"));
  assert(!await page.locator("body").evaluate(body => body.classList.contains("wright")));
  await launch("wrightFlyer", false);
  assert(await page.isHidden("#guide") && await page.isHidden("#apolloTrack"));
  await page.click("#live");
  await page.waitForSelector('#replayNotice[data-edge="after"]');
  assert(await page.isHidden("#map") && await page.isHidden("#telemetry"));
  await page.click("#guideStart");
  await page.waitForSelector("#guideStory");
  await camera("dunes", true);
  assert.deepEqual(errors, []);
  console.log("Wright Flyer guided and standard replay, cameras, controls and mission changes passed");
} finally {
  await page?.context().close();
  await browser?.close();
  await server?.close();
  if (audit && page) await writeFile(dir + "/cues.json", JSON.stringify(marks, null, 2));
}
