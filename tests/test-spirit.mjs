// Run against the production bundle. SPIRIT_AUDIT=1 also plays through
// every cut at 1× and saves frames for the camera review.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { preview } from "vite";
import { chromium } from "playwright";
import { events as e, spirit } from "../src/spacecraft/spirit-events.mjs";
import { spiritFlight } from "../src/spacecraft/spirit-flight.js";
import { spiritChapters } from "../src/spacecraft/spirit-guide.mjs";
import { spiritCameras, spiritCamera, spiritCuts } from "../src/camera/spirit-broadcast.mjs";
import { elapsedClock } from "../src/ui/replay-timeline.mjs";

const audit = process.env.SPIRIT_AUDIT === "1";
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
    if (response.ok() && response.url().includes("/spirit/")) assets.add(response.url().split("/").at(-1));
  });
  await page.route("**/api/tle", route => route.fulfill({ path: "data/fallback.txt" }));
  await page.route(u => u.origin !== new URL(url).origin, route => route.abort());
  await page.addInitScript(() => {
    window.__THREE_DEVTOOLS__ = new EventTarget();
    window.__THREE_DEVTOOLS__.addEventListener("observe", ({ detail }) => {
      if (detail.domElement?.id !== "space") return;
      const render = detail.render;
      detail.render = function(scene,camera) {
        if (scene.fog && camera.far === 180000) {
          window.shotRange = camera.position.length();
          window.shotFov = camera.fov;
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
  const launch = async (guided, id="spirit") => {
    await page.click("#menuBtn");
    await page.click("#exploreMissions");
    await page.click('#missionList button[value="'+id+'"]');
    await page.waitForFunction(id => {
      const image = document.querySelector("#missionPicture");
      return image.naturalWidth && (id!=="spirit" || image.src.endsWith("/spirit.jpg"));
    },id);
    await page.click(guided ? "#guidedLaunch" : "#standardLaunch");
    await page.waitForSelector('#playReplay[aria-label="Pause"]');
    await play(false);
    assert.equal(await page.inputValue("#subject"),id);
    assert.equal(await page.isChecked("#autoBroadcast"),guided);
  };
  const scrub = () => page.inputValue("#missionScrub").then(Number);
  await launch(false);
  assert.equal(await page.locator("#events button").count(),spirit.events.length);
  assert(await page.isVisible("#spiritTrack canvas"));
  assert(await page.isVisible("#navball"));
  await page.check("#autoBroadcast");
  for (const [key,t] of spirit.events) {
    await page.selectOption("#phaseJump",key);
    await frame();
    assert.equal(await scrub(),t,key);
    assert.equal(await page.inputValue("#broadcastCamera"),spiritCamera("auto",{t}),key);
    assert.equal(await page.locator("#engineStatus .lit").count(),t>e.start && t<e.cutoff ? 1 : 0,key);
    const state = spiritFlight(t);
    assert.equal(await page.textContent("#flightHeight"),Math.round(state.altitude/.0003048).toLocaleString("en-US")+" ft");
    assert.equal(await page.textContent("#flightSpeed"),(state.speed*3600).toFixed(1)+" km/h");
    const values = await page.innerText("#spiritTrack");
    const heading = Math.round((state.heading+state.yaw)*180/Math.PI+360)%360;
    assert(values.includes("Heading "+String(heading).padStart(3,"0")+"°"));
    assert(values.includes(Math.round(state.range/1609.344).toLocaleString("en-US")+" mi"));
    assert(values.includes(Math.round(state.rpm).toLocaleString("en-US")+" rpm"));
    assert(values.includes(Math.round(state.fuel*450)+" US gal"));
    if (key==="touch") assert.match(values,/33 h 30 min/);
    assert(await page.isHidden("#guideIssue"));
  }
  for (const name of ["cape","nova","johns","dingle","cornwall","plymouth","cherbourg",
    "long-island","paris","west","east","breton","kerry"]) assert(assets.has(name+".webp"),name);
  for (const name of ["west","east","breton","kerry"]) assert(assets.has(name+".png"),name);
  // Step across every event in both directions at one second per key.
  const slider = page.locator("#missionScrub");
  for (const [,t] of spirit.events.slice(1,-1)) {
    await seek(t-1);
    for (const [key,expected] of [["ArrowRight",t],["ArrowRight",t+1],["ArrowLeft",t]]) {
      await slider.press(key);
      await frame();
      assert.equal(await scrub(),expected);
    }
  }
  await seek(e.ice-.2);
  await play(true);
  await page.waitForFunction(t => +document.querySelector("#missionScrub").value > t,e.ice);
  assert(await page.isHidden("#guideIssue"));
  await play(false);
  await page.click("#restartReplay");
  await page.waitForSelector('#playReplay[aria-label="Pause"]');
  await play(false);
  assert(Math.abs((await scrub())-e.countdown)<5);
  await launch(true);
  assert.equal(await page.locator("#guideChapters option").count(),spiritChapters.length);
  const plymouthStart = spiritChapters.find(c => c.key === "plymouth").start;
  await seek(plymouthStart);
  const opening = await page.evaluate(() => ({ range: window.shotRange, fov: window.shotFov }));
  assert(opening.range > 7 && opening.range < 16);
  await seek(plymouthStart + 1);
  assert(await page.evaluate(open => Math.abs(window.shotRange - open.range) < .001 &&
    window.shotFov <= open.fov, opening));
  await seek(e.plymouth);
  const marker = page.locator("#aimPoint");
  assert(await marker.isVisible());
  assert.equal(await marker.getAttribute("data-landmark"), "Plymouth");
  assert(await page.evaluate(open => Math.abs(window.shotRange - open.range) < .001 &&
    window.shotFov < open.fov / 2, opening));
  await seek(e.paris);
  assert(await marker.isHidden());
  assert.equal(await page.innerText("#cameraSubject"), "Focus · Eiffel Tower");
  const towerRange = await page.evaluate(() => window.shotRange);
  assert(towerRange > 7 && towerRange < 16);
  await page.selectOption("#broadcastCamera", "profile");
  await frame();
  assert(await page.evaluate(() => window.shotRange > 19 && window.shotRange < 22));
  await page.check("#autoBroadcast");
  await frame();
  assert.equal(await page.evaluate(() => window.shotRange), towerRange);
  await seek(e.nova);
  await page.mouse.move(710,435);
  await page.mouse.down();
  await page.mouse.move(760,475,{steps:4});
  await page.mouse.up();
  await page.click("#resumeCamera");
  await frame();
  assert(await page.isChecked("#autoBroadcast"));
  for (const id of Object.keys(spiritCameras)) {
    await seek(spiritCuts.find(row => row[1]===id)[0]);
    await page.selectOption("#broadcastCamera",id);
    await frame();
    assert.equal(await page.inputValue("#broadcastCamera"),id);
    assert(!await page.isChecked("#autoBroadcast"));
  }
  await page.check("#autoBroadcast");
  const warning = page.locator("#guideIssue");
  for (const highlights of [true,false]) for (const speed of ["1","20"]) {
    await page.locator("#guideHighlights").setChecked(highlights);
    await seek(e.ice-.25);
    await page.selectOption("#missionRate",speed);
    assert(await warning.isHidden());
    await page.click("#playReplay");
    await warning.waitFor();
    assert.equal(await page.getAttribute("#playReplay","aria-label"),"Play");
    assert.equal(await scrub(),e.ice);
    assert.equal(await page.innerText("#guideIssueMark"),"!");
    assert.equal(await page.innerText("#guideIssueTitle"),"Airframe icing");
    assert.equal(await page.locator("#engineStatus .lit").count(),1);
    if (highlights && speed==="1") {
      const instruments = await page.innerText("#spiritTrack");
      await page.waitForFunction(() => window.shotRange<5.9);
      assert.equal(await page.innerText("#spiritTrack"),instruments);
      assert.equal(await page.textContent("#flightHeight"),"10,000 ft");
      assert((await page.evaluate(() => window.stopRanges[0]))>16);
      for (const [width,height] of [[390,844],[844,390],[1280,800]]) {
        await page.setViewportSize({width,height});
        await page.waitForFunction(() => ["guideIssueMark","guideIssueContinue","guideIssueTitle","guideIssueText"].every(id => {
          const el=document.getElementById(id), r=el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }));
        assert.equal(await scrub(),e.ice);
      }
    }
    await page.click("#guideIssueContinue");
    await page.waitForFunction(t => +document.querySelector("#missionScrub").value>t,e.ice);
    assert.equal(await page.inputValue("#missionRate"),speed);
    assert(await warning.isHidden());
    await play(false);
    await page.selectOption("#missionRate","-1");
    await seek(e.ice+.25);
    await play(true);
    await page.waitForFunction(t => +document.querySelector("#missionScrub").value<t,e.ice);
    await play(false);
    assert(await warning.isHidden());
  }
  await page.selectOption("#missionRate","1");
  await page.emulateMedia({reducedMotion:"reduce"});
  await seek(plymouthStart);
  assert(await page.evaluate(open => window.shotFov < open.fov / 2, opening));
  await page.evaluate(() => { window.stopRanges=[]; });
  await page.locator('[data-event="ice"]').dispatchEvent("click");
  await warning.waitFor();
  await frame();
  assert((await page.evaluate(() => window.stopRanges[0]))<5.9);
  await page.selectOption("#guideChapters",String(spiritChapters.findIndex(c=>c.key==="touch")));
  await play(false);
  assert(await warning.isHidden());
  if (audit) {
    const directory = "screenshots/spirit-audit";
    mkdirSync(directory,{recursive:true});
    await page.emulateMedia({reducedMotion:"no-preference"});
    await page.selectOption("#missionRate","1");
    await page.check("#autoBroadcast");
    // Run across each chapter boundary in Highlights, including skips of
    // several hours. A scrub alone would miss a broken automatic advance.
    await page.locator("#guideHighlights").check();
    for (const [i,chapter] of spiritChapters.entries()) {
      await seek(chapter.end-.3);
      assert.equal(await page.textContent("#guideTitle"),chapter.title);
      await play(true);
      const next = spiritChapters[i+1];
      await page.waitForFunction(t => +document.querySelector("#missionScrub").value>=t,
        next?.start ?? e.end,{timeout:5000});
      await play(false);
      assert(await warning.isHidden());
      if (next) {
        assert.equal(await page.textContent("#guideTitle"),next.title);
        assert((await scrub()) < next.end);
      } else {
        assert.match(await page.textContent("#guideProgress"),/Guide complete/);
      }
    }
    await page.locator("#guideHighlights").uncheck();
    for (const [i,[t,id]] of spiritCuts.entries()) {
      await seek(Math.max(e.pad,Math.round(1000*t-400)/1000));
      await play(true);
      await page.waitForFunction(t=>+document.querySelector("#missionScrub").value>=t+.24,t);
      await play(false);
      assert.equal(await page.inputValue("#broadcastCamera"),id,"Cut "+t);
      await page.screenshot({path:directory+"/"+i+"-"+id+".jpg",quality:90});
    }
  }
  await launch(false,"wrightFlyer");
  assert(await page.isHidden("#spiritTrack"));
  assert(await page.isHidden("#engineStatus"));
  assert(await warning.isHidden());
  assert.deepEqual(errors,[]);
  console.log("Spirit standard, guided, camera overrides, stops, speed, rewind and mission switching passed");
} finally {
  await browser?.close();
  await server?.close();
}
