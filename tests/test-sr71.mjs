// Run against the production bundle. SR71_AUDIT=1 also plays through
// every cut at 1× and saves frames for the camera review.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { preview } from "vite";
import { chromium } from "playwright";
import { events as e, sr71 } from "../src/spacecraft/sr71-events.mjs";
import { sr71Chapters } from "../src/spacecraft/sr71-guide.mjs";
import { sr71Cameras, sr71Camera, sr71Cuts } from "../src/camera/sr71-broadcast.mjs";
import { elapsedClock } from "../src/ui/replay-timeline.mjs";

const audit = process.env.SR71_AUDIT === "1";
const viewport = { width: 1280, height: 800 };
const server = process.env.ORBIT_URL ? null : await preview({ preview: { host:"127.0.0.1", port:0, open:false } });
const url = process.env.ORBIT_URL || server.resolvedUrls.local[0];
let browser;
try {
  browser = await chromium.launch({
    args: process.platform === "darwin" ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
      : ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({ viewport, deviceScaleFactor: audit ? 1 : .7 });
  const errors = [];
  page.on("pageerror", err => errors.push(err.message));
  page.on("console", msg => {
    if (/Shader Error|GL_INVALID|WebGL: INVALID|terrain unavailable/.test(msg.text())) errors.push(msg.text());
  });
  const assets = new Set();
  page.on("response", response => {
    if (response.ok() && response.url().includes("/sr71/")) assets.add(response.url().split("/").at(-1));
  });
  await page.route("**/api/tle", route => route.fulfill({ path: "data/fallback.txt" }));
  await page.route(u => u.origin !== new URL(url).origin, route => route.abort());
  await page.addInitScript(() => {
    window.__THREE_DEVTOOLS__ = new EventTarget();
    window.__THREE_DEVTOOLS__.addEventListener("observe", ({ detail }) => {
      if (detail.domElement?.id !== "space") return;
      const render = detail.render;
      detail.render = function(scene,camera) {
        if (scene.fog && camera.far === 850000) {
          window.shotRange = camera.position.length();
          if (!document.getElementById("guideIssue").hidden) window.stopRanges.push(window.shotRange);
        }
        return render.call(this,scene,camera);
      };
    });
    window.stopRanges = [];
  });
  await page.goto(url);
  await page.waitForSelector("#loading", { state:"detached" });
  const frame = () => page.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const play = async on => {
    if (await page.getAttribute("#playReplay","aria-label") !== (on ? "Pause" : "Play")) await page.click("#playReplay");
    await page.waitForSelector('#playReplay[aria-label="' + (on ? "Pause" : "Play") + '"]');
  };
  const seek = async t => {
    await page.locator("#missionScrub").fill(String(t));
    await frame();
    assert.equal(await page.textContent("#missionTime"),elapsedClock(t));
  };
  const launch = async (guided, id="sr71") => {
    await page.click("#menuBtn");
    await page.click("#exploreMissions");
    await page.click('#missionList button[value="'+id+'"]');
    await page.waitForFunction(id => {
      const image = document.querySelector("#missionPicture");
      return image.naturalWidth && (id!=="sr71" || image.src.endsWith("/sr71.jpg"));
    },id);
    await page.click(guided ? "#guidedLaunch" : "#standardLaunch");
    await page.waitForSelector('#playReplay[aria-label="Pause"]');
    await play(false);
    assert.equal(await page.inputValue("#subject"),id);
    assert.equal(await page.isChecked("#autoBroadcast"),guided);
  };
  const scrub = () => page.inputValue("#missionScrub").then(Number);
  await launch(false);
  assert.equal(await page.locator("#events button").count(),sr71.events.length);
  assert(await page.isVisible("#sr71Track canvas"));
  assert(await page.isVisible("#navball"));
  await page.check("#autoBroadcast");
  for (const [key,t] of sr71.events) {
    await page.selectOption("#phaseJump",key);
    await frame();
    assert.equal(await scrub(),t,key);
    assert.equal(await page.inputValue("#broadcastCamera"),sr71Camera("auto",{t}),key);
    assert.equal(await page.locator("#engineStatus .lit").count(),key==="unstart"?1:2,key);
    if (key==="first") {
      assert.equal(await page.textContent("#flightHeight"),"80,600 ft");
      assert.match(await page.innerText("#sr71Track"),/Mach 3.29/);
    }
    if (key==="record") assert.match(await page.innerText("#sr71Track"),/3,529.56 km\/h/);
    assert(await page.isHidden("#guideIssue"));
  }
  for (const asset of ["apron.webp","california.webp","local.webp","edwards.webp","relief.bin"]) assert(assets.has(asset),asset);
  await seek(e.unstart-.2);
  await play(true);
  await page.waitForFunction(t => +document.querySelector("#missionScrub").value > t,e.unstart);
  assert(await page.isHidden("#guideIssue"));
  await play(false);
  await page.click("#restartReplay");
  await page.waitForSelector('#playReplay[aria-label="Pause"]');
  await play(false);
  assert(Math.abs((await scrub())-e.countdown)<5);
  await launch(true);
  assert.equal(await page.locator("#guideChapters option").count(),sr71Chapters.length);
  await seek(e.tower);
  assert.equal(await page.innerText("#cameraSubject"), "Focus · Beale control tower");
  await seek(e.first-4);
  assert.equal(await page.getAttribute("#aimPoint", "data-landmark"), "Edwards AFB");
  await seek(e.first);
  assert(await page.isHidden("#aimPoint"));
  await page.mouse.move(710,435);
  await page.mouse.down();
  await page.mouse.move(760,475,{steps:4});
  await page.mouse.up();
  await page.click("#resumeCamera");
  await frame();
  assert(await page.isChecked("#autoBroadcast"));
  for (const id of Object.keys(sr71Cameras)) {
    await seek(sr71Cuts.find(row => row[1]===id)[0]);
    await page.selectOption("#broadcastCamera",id);
    await frame();
    assert.equal(await page.inputValue("#broadcastCamera"),id);
    assert(!await page.isChecked("#autoBroadcast"));
  }
  await page.check("#autoBroadcast");
  const warning = page.locator("#guideIssue");
  for (const highlights of [true,false]) for (const speed of ["1","20"]) {
    await page.locator("#guideHighlights").setChecked(highlights);
    await seek(e.unstart-.25);
    await page.selectOption("#missionRate",speed);
    assert(await warning.isHidden());
    await page.click("#playReplay");
    await warning.waitFor();
    assert.equal(await page.getAttribute("#playReplay","aria-label"),"Play");
    assert.equal(await scrub(),e.unstart);
    assert.equal(await page.innerText("#guideIssueMark"),"!");
    assert.equal(await page.innerText("#guideIssueTitle"),"Inlet unstart");
    assert.equal(await page.locator("#engineStatus .lit").count(),1);
    if (highlights && speed==="1") {
      await page.waitForFunction(() => window.shotRange<9);
      assert((await page.evaluate(() => window.stopRanges[0]))>40);
      for (const [width,height] of [[390,844],[844,390],[1280,800]]) {
        await page.setViewportSize({width,height});
        await page.waitForFunction(() => ["guideIssueMark","guideIssueContinue","guideIssueTitle","guideIssueText"].every(id => {
          const el=document.getElementById(id), r=el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }));
        assert.equal(await scrub(),e.unstart);
      }
    }
    await page.click("#guideIssueContinue");
    await page.waitForFunction(t => +document.querySelector("#missionScrub").value>t,e.unstart);
    assert.equal(await page.inputValue("#missionRate"),speed);
    assert(await warning.isHidden());
    await play(false);
    await page.selectOption("#missionRate","-1");
    await seek(e.unstart+.25);
    await play(true);
    await page.waitForFunction(t => +document.querySelector("#missionScrub").value<t,e.unstart);
    await play(false);
    assert(await warning.isHidden());
  }
  await page.selectOption("#missionRate","1");
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.evaluate(() => { window.stopRanges=[]; });
  await page.locator('[data-event="unstart"]').dispatchEvent("click");
  await warning.waitFor();
  await frame();
  assert((await page.evaluate(() => window.stopRanges[0]))<9);
  await page.selectOption("#guideChapters",String(sr71Chapters.findIndex(c=>c.key==="touch")));
  await play(false);
  assert(await warning.isHidden());
  if (audit) {
    const directory = "screenshots/sr71-audit";
    mkdirSync(directory,{recursive:true});
    await page.emulateMedia({reducedMotion:"no-preference"});
    for (const [i,[t,id]] of sr71Cuts.entries()) {
      await seek(Math.max(e.pad,Math.round(1000*t-400)/1000));
      await play(true);
      await page.waitForFunction(t=>+document.querySelector("#missionScrub").value>=t+.24,t);
      await play(false);
      assert.equal(await page.inputValue("#broadcastCamera"),id);
      await page.screenshot({path:directory+"/"+i+"-"+id+".jpg",quality:90});
    }
  }
  await launch(false,"wrightFlyer");
  assert(await page.isHidden("#sr71Track"));
  assert(await page.isHidden("#engineStatus"));
  assert(await warning.isHidden());
  assert.deepEqual(errors,[]);
  console.log("Blackbird standard, guided, camera overrides, stops, speed, rewind and mission switching passed");
} finally {
  await browser?.close();
  await server?.close();
}
