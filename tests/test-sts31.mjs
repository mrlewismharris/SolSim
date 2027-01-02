// STS31_AUDIT=1 records built replay footage, including both ends of
// every manual shot, automatic transitions and equipment inspections.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";
import { events as e, sts31 } from "../src/spacecraft/sts31-events.mjs";
import { sts31Issues, sts31Chapters } from "../src/spacecraft/sts31-guide.mjs";
import { sts31Camera, sts31Windows } from "../src/camera/sts31-broadcast.mjs";
import { elapsedClock } from "../src/ui/replay-timeline.mjs";

const audit = process.env.STS31_AUDIT === "1";
const dir = "screenshots/sts31";
const server = process.env.ORBIT_URL ? null : await preview({ preview: { host: "127.0.0.1", port: 0, open: false } });
const url = process.env.ORBIT_URL || server.resolvedUrls.local[0];
const viewport = { width: 1360, height: 850 };
let browser;
try {
  browser = await chromium.launch({ args: process.platform === "darwin"
    ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"] });
  const page = await browser.newPage({ viewport, deviceScaleFactor: audit ? .75 : .6,
    recordVideo: audit ? { dir, size: { width: 1020, height: 638 } } : undefined });
  const errors = [];
  page.on("pageerror", error => { errors.push(error.message); console.error(error); });
  page.on("console", message => {
    if (/Shader Error|WebGL: INVALID|GL_INVALID/.test(message.text())) errors.push(message.text());
  });
  await page.route("**/api/tle", r => r.fulfill({ path: "data/fallback.txt" }));
  await page.route(u => u.origin !== new URL(url).origin, r => r.abort());
  await page.goto(url);
  await page.waitForSelector("#loading", { state: "detached" });
  const field = id => page.locator("#" + id);
  const value = id => field(id).inputValue();
  const frame = () => page.evaluate(() => new Promise(done =>
    requestAnimationFrame(() => requestAnimationFrame(() => done()))));
  const play = field("playReplay");
  const issue = field("guideIssue");
  const paused = () => page.waitForSelector('#playReplay[aria-label="Play"]');
  const launch = async (guided, id = sts31.id) => {
    await page.click("#menuBtn");
    await page.click("#exploreMissions");
    await page.click('#missionList button[value="' + id + '"]');
    await page.waitForFunction(() => document.querySelector("#missionPicture").naturalWidth > 0);
    await page.click(guided ? "#guidedLaunch" : "#standardLaunch");
    await page.waitForSelector('#playReplay[aria-label="Pause"]');
    await play.click();
    await paused();
    assert.equal(await value("subject"), id);
    assert.equal(await field("guide").isVisible(), guided);
    assert.equal(await field("autoBroadcast").isChecked(), guided);
  };
  const clock = async t => {
    await frame();
    assert.equal(await field("missionTime").textContent(), elapsedClock(t));
    assert.equal(+await value("missionScrub"), t);
  };
  const seek = async t => {
    t = Math.round(t * 1000) / 1000;
    await field("missionScrub").fill(String(t));
    await clock(t);
  };
  const camera = async (id, auto = true) => {
    await frame();
    assert.equal(await value("broadcastCamera"), id);
    assert.equal(await field("autoBroadcast").isChecked(), auto);
  };
  const until = async (target, reverse = false) => {
    await play.click();
    await page.waitForFunction(([time, reverse]) => {
      const t = +document.querySelector("#missionScrub").value;
      return reverse ? t <= time : t >= time;
    }, [target, reverse], { timeout: audit ? 180000 : 30000 });
    if (await play.getAttribute("aria-label") === "Pause") await play.click();
    await paused();
  };
  const capture = async key => page.screenshot({ path: dir + "/" + key + ".jpg", quality: 91 });
  const stop = async (key, speed, record = false) => {
    await seek(e[key] - .2);
    await page.selectOption("#missionRate", speed);
    assert(await issue.isHidden());
    await play.click();
    await issue.waitFor({ state: "visible", timeout: 10000 });
    await clock(e[key]);
    assert.equal(await play.getAttribute("aria-label"), "Play");
    assert.equal(await field("guideIssueMark").innerText(), "!");
    const [r,g,b] = (await field("guideIssueMark").evaluate(el => getComputedStyle(el).color)).match(/\d+/g).map(Number);
    assert(r > 190 && r > g && g > b + 30);
    assert.equal(await field("guideIssueTitle").innerText(), sts31Issues[key].title);
    assert.equal(await field("guideIssueText").innerText(), sts31Issues[key].text);
    const usable = await page.evaluate(() => ["guideIssueMark", "guideIssueTitle", "guideIssueText",
      "guideIssueContinue"].every(id => {
      const el = document.getElementById(id), box = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
    }));
    assert(usable, "unobstructed warning at " + key);
    if (record) {
      await page.waitForTimeout(1900);
      await clock(e[key]);
      await capture(key);
    }
    await page.click("#guideIssueContinue");
    const resumed = await page.waitForFunction(t => {
      if (+document.querySelector("#missionScrub").value <= t) return false;
      const rate = document.querySelector("#missionRate").value;
      if (!document.querySelector("#guideIssue").hidden) return false;
      document.querySelector("#playReplay").click();
      return rate;
    }, e[key]);
    assert.equal(await resumed.jsonValue(), speed);
    await paused();
  };

  await launch(true);
  assert.equal(await field("guideChapters").locator("option").count(), sts31Chapters.length);
  assert.equal(await field("motionType").textContent(), sts31.motion);
  assert(await field("guideHighlights").isChecked());
  await seek(sts31Chapters[0].end - .2);
  await until(sts31Chapters[1].start);
  assert.equal(await field("guideTitle").innerText(), sts31Chapters[1].title);
  for (const highlights of [true, false]) {
    await field("guideHighlights").setChecked(highlights);
    for (const key of Object.keys(sts31Issues)) {
      await stop(key, "1", highlights);
      await stop(key, "20");
    }
  }
  await page.selectOption("#missionRate", "-1");
  await seek(e.snag + .2);
  await until(e.snag - .1, true);
  assert(await issue.isHidden());
  await stop("snag", "5");
  await page.selectOption("#missionRate", "1");
  await page.selectOption("#phaseJump", "latch");
  await clock(e.latch);
  assert(await issue.isVisible());
  await page.selectOption("#phaseJump", "deploy");
  await clock(e.deploy);
  assert(await issue.isHidden());
  await camera("arm");
  await page.mouse.move(710, 435);
  await page.mouse.down();
  await page.mouse.move(740, 403);
  await page.mouse.up();
  // Resume auto is offered for six seconds after the drag. Check
  // and activate it in one frame even during a slow video capture.
  await page.waitForFunction(() => {
    const resume = document.getElementById("resumeCamera");
    if (resume.hidden || document.getElementById("broadcastCamera").value ||
        document.getElementById("autoBroadcast").checked) return false;
    resume.click();
    return true;
  });
  await camera("arm");
  for (const [t, stage, count] of [
    [1, "Boosters + SSME", 5], [e.split, "Main engines", 3], [e.oms + 1, "OMS-2", 2],
    [e.trim + 1, "Discovery + Hubble", 4], [e.deploy - .001, "Hubble on arm", 0],
    [e.deploy, "Discovery", 0], [e.retro + 2, "Deorbit burn", 2], [e.touch, "Rollout", 0],
    [e.stop, "Edwards", 0],
  ]) {
    await seek(t);
    await camera(sts31Camera("auto", { t }));
    assert.equal(await field("flightStage").innerText(), stage);
    assert.equal(await page.locator("#engineStatus .lit").count(), count, stage);
  }
  assert(await field("navball").isVisible());
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, height] of [[390,844],[844,390]]) {
    await page.setViewportSize({ width, height });
    await stop("snag", "1");
    await seek(e.deploy);
    await capture("deploy-" + width);
    assert(await field("guide").evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  }
  await page.setViewportSize(viewport);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await launch(false);
  for (const key of Object.keys(sts31Issues)) {
    await seek(e[key] - .1);
    await until(e[key] + .1);
    assert(await issue.isHidden());
  }
  for (const [id, [, start, end]] of Object.entries(sts31Windows)) {
    await seek(start);
    await page.selectOption("#broadcastCamera", id);
    await camera(id, false);
    if (audit) await until(start + .45);
    const last = Math.round(1000 * Math.min(e.end, end - .001)) / 1000;
    if (audit) {
      await seek(last - .55);
      await until(last - .15);
    }
    await seek(last);
    await camera(id, false);
  }
  await page.check("#autoBroadcast");
  if (audit) {
    const cuts = new Set([e.vent, 24.12, 59.46, e.split, e.tank, e.grapple, e.unberth,
      e.snag, e.deploy, e.separate, e.touch - 23.45, e.touch - 17.84, e.touch, e.nose, e.stop,
      40000, 150000, 240000, 330000, 417000]);
    let previous = "";
    for (let t = e.pad; t <= e.end; t += .25) {
      const id = sts31Camera("auto", { t });
      if (previous !== id && previous) cuts.add(t);
      previous = id;
    }
    for (const t of [...cuts].sort((a,b) => a-b)) {
      await seek(t - .55);
      await until(t + .45);
      const id = sts31Camera("auto", { t: +await value("missionScrub") });
      await camera(id);
      await capture("cut-" + t);
    }
    await seek(-7);
    await page.selectOption("#broadcastCamera", "down");
    await until(83);
  }
  await page.click("#restartReplay");
  await page.waitForSelector('#playReplay[aria-label="Pause"]');
  assert(+await value("missionScrub") < 0);
  await launch(false, "apollo11");
  assert.equal(await page.locator('#broadcastCamera option[value="hubble"]').count(), 0);
  assert(await issue.isHidden());
  await page.click("#exitReplay");
  assert(await field("mission").isHidden());
  assert.deepEqual(errors, []);
  await page.close();
  console.log("STS-31 launch, guide, warnings, playback, cameras, instruments, mobile and exit passed");
} finally {
  await browser?.close();
  await server?.close();
}
