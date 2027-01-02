import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { chromium } from "playwright";
import { preview } from "vite";
import { installYouTubeDouble } from "./guide-youtube.mjs";
import { events as apollo } from "../src/spacecraft/apollo-events.mjs";
import { apolloVideo, nextApolloVideo } from "../src/spacecraft/apollo-archive.mjs";
import { baikonurVideo, nextBaikonurVideo } from "../src/spacecraft/baikonur-archive.mjs";
import { vostok1 } from "../src/spacecraft/vostok-events.mjs";
import { soyuz5, soyuz5Planned } from "../src/spacecraft/soyuz-events.mjs";
import { events as shuttle } from "../src/spacecraft/sts31-events.mjs";
import { sts31Video, nextSts31Video } from "../src/spacecraft/sts31-archive.mjs";

const server = await preview({ preview: { host: "127.0.0.1", port: 0, open: false } });
let browser;
try {
  browser = await chromium.launch({
    args: process.platform === "darwin" ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
      : ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({ viewport: { width: 1380, height: 850 }, deviceScaleFactor: .65 });
  const errors = [], youtube = [];
  const $ = selector => page.locator(selector);
  const wait = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 15000 });
  const click = id => $(id).evaluate(button => button.click());
  const player = $("#flight16Player iframe");
  const time = async seconds => {
    await $("#missionScrub").evaluate((el, t) => {
      el.value = t;
      el.dispatchEvent(new Event("input"));
    }, seconds);
    await wait(t => Math.abs(document.querySelector("#missionScrub").value - t) < .002, seconds);
  };
  async function launch(id) {
    console.log("Checking guide for", id);
    await click("#menuBtn");
    await click("#exploreMissions");
    const planned = id === soyuz5Planned.id;
    await click('#missionList button[value="' + (planned ? soyuz5.id : id) + '"]');
    if (planned) await $("#launchScenario").selectOption(id);
    await wait(() => !document.getElementById("guidedLaunch").disabled);
    await $("#guidedLaunch").evaluate(button => {
      button.click();
      document.getElementById("playReplay").click();
    });
    await $("#guide").waitFor();
    assert.ok(await $("#autoBroadcast").isChecked());
    assert.equal(await player.count(), 0);
  }
  const checkPlayer = async (id, seconds) => {
    await wait(([id, seconds]) => {
      const data = document.querySelector("#flight16Player iframe")?.dataset;
      return data?.video === id && data.muted === "yes" && data.playing === "no" &&
        Math.abs(+data.seconds - seconds) < .002;
    }, [id, seconds]);
    assert.equal(await $("#flight16Link").getAttribute("href"),
      "https://www.youtube.com/watch?v=" + id + "&t=" + Math.floor(seconds) + "s");
  };
  const capture = async name => {
    if (process.env.GUIDE_SHOTS) await page.screenshot({ path: process.env.GUIDE_SHOTS + "/" + name + ".jpg" });
  };
  page.on("pageerror", error => { errors.push(error.message); console.error(error); });
  await page.route("**/api/**", route => route.fulfill({ status: 404 }));
  await page.route("**/api/tle", route => route.fulfill({ path: "data/fallback.txt" }));
  await page.route("**/api/satellites", route =>
    route.fulfill({ body: gunzipSync(readFileSync("data/satellites.tle.gz")) }));
  await page.route(url => url.hostname !== "127.0.0.1", route => {
    if (route.request().url().includes("youtube.com")) youtube.push(route.request().url());
    return route.abort();
  });
  await page.addInitScript(() => localStorage.setItem("orbit-panels", JSON.stringify({ lowQuality: true })));
  await page.goto(server.resolvedUrls.local[0]);
  await $("#loading").waitFor({ state: "detached", timeout: 60000 });

  await launch("56287");
  await $("#flight16Watch").waitFor();
  assert.match(await $("#flight16Link").innerText(), /SpaceX/);
  assert.deepEqual(youtube, []);
  await time(0);
  await click("#flight16Watch");
  await wait(() => document.querySelector("#flight16Status").textContent.includes("unavailable"));
  assert.equal(youtube.length, 1);
  await page.evaluate(installYouTubeDouble);
  await click("#flight16Watch");
  await checkPlayer("kpoMcjTvylk", 541);
  await time(145.25);
  await checkPlayer("kpoMcjTvylk", 686.25);
  await time(144.9);
  await checkPlayer("kpoMcjTvylk", 685.9);
  await click("#playReplay");
  await wait(() => document.querySelector("#flight16Player iframe").dataset.playing === "yes");
  await click("#playReplay");
  await time(506);
  await checkPlayer("kpoMcjTvylk", 1047);
  await capture("falcon");
  for (const [t, id] of [[516, "deck"], [535, "orbit"], [549, "deck"], [563, "orbit"]]) {
    await time(t);
    await checkPlayer("kpoMcjTvylk", t + 541);
    await wait(id => document.getElementById("broadcastCamera").value === id, id);
    assert.equal(await $("#followBooster").isChecked(), id === "deck");
  }
  await time(700);
  await $("#flight16Replay").waitFor({ state: "hidden" });
  assert.equal(await player.count(), 0);
  await time(0);
  await checkPlayer("kpoMcjTvylk", 541);
  await click("#guideClose");
  assert.equal(await player.count(), 0);

  for (const mission of [vostok1, soyuz5]) {
    await launch(mission.id);
    const start = nextBaikonurVideo(mission, 0);
    const clip = baikonurVideo(mission, start);
    assert.ok(clip.excerpt);
    await $("#guideNextTV").click();
    await $("#flight16Watch").waitFor();
    assert.match(await $("#flight16Watch").innerText(), /TV excerpt/);
    await click("#flight16Watch");
    await checkPlayer(clip.id, clip.seconds);
    await time(start + 4.1);
    await checkPlayer(clip.id, baikonurVideo(mission, start + 4.1).seconds);
    await capture(mission.id);
    if (mission === soyuz5) {
      const second = nextBaikonurVideo(mission, start);
      const suit = baikonurVideo(mission, second);
      await time(second);
      await checkPlayer(suit.id, suit.seconds);
      await time(start);
      await checkPlayer(clip.id, clip.seconds);
    }
    await page.setViewportSize({ width: 390, height: 740 });
    await wait(() => document.body.hasAttribute("data-mission-dock") &&
      document.getElementById("guide").scrollWidth <= document.getElementById("guide").clientWidth + 1);
    await capture(mission.id + "-mobile");
    await click("#guideFold");
    assert.ok(await $("#guideBody").isHidden());
    await click("#guideFold");
    await $("#guideBody").waitFor();
    await page.setViewportSize({ width: 1380, height: 850 });
    await time(start - .01);
    await $("#flight16Replay").waitFor({ state: "hidden" });
    assert.equal(await player.count(), 0);
    await click("#guideClose");
  }
  assert.ok(!nextBaikonurVideo(soyuz5Planned, 0));

  // STS-31 uses local NASA excerpts, so exercise real decoding offline.
  await launch("sts31");
  const checkShuttle = async (t, camera) => {
    await wait(({ src, seconds, camera }) => {
      const video = document.querySelector("#artemisFilm");
      return !video.hidden && !video.seeking && video.paused && video.readyState >= 2 &&
        new URL(video.src).pathname === src && Math.abs(video.currentTime - seconds) < .05 &&
        document.querySelector("#broadcastCamera").value === camera;
    }, { ...sts31Video(t), camera });
  };
  await time(shuttle.pad);
  await click("#guideNextTV");
  await checkShuttle(nextSts31Video(shuttle.pad), "hood");
  for (const [t, camera] of [
    [shuttle.hold, "pad"], [-4, "deck"], [shuttle.touch, "runway"], [shuttle.nose, "final"],
    [shuttle.deploy + 42, "hubble"], [shuttle.resume, "array"], [shuttle.snag, "array"],
    [shuttle.arrays, "array"], [shuttle.antenna, "hubble"], [shuttle.masts, "hubble"],
    [shuttle.unberth, "bay"], [0, "pad"],
  ]) {
    await time(t);
    await checkShuttle(t, camera);
  }
  await capture("sts31");
  await click("#playReplay");
  await wait(() => !document.querySelector("#artemisFilm").paused &&
    document.querySelector("#artemisFilm").currentTime > 34.2);
  await click("#playReplay");
  await time(100);
  await $("#artemisBroadcast").waitFor({ state: "hidden" });
  const failSplit = route => route.abort();
  await page.route("**/sts31/split.webm", failSplit);
  await click("#guideNextTV");
  await wait(() => document.querySelector("#artemisToggle").textContent === "Retry video");
  assert.equal(await $("#artemisSource").getAttribute("href"), "https://svs.gsfc.nasa.gov/13081/");
  await page.unroute("**/sts31/split.webm", failSplit);
  await click("#artemisToggle");
  await checkShuttle(nextSts31Video(100), "track");
  await time(shuttle.split);
  await checkShuttle(shuttle.split, "split");
  await time(shuttle.retry);
  await wait(() => {
    const image = document.querySelector("#guidePhoto");
    return !image.hidden && image.naturalWidth > 0 && image.src.endsWith("/sts31/s31-03-027.jpg");
  });
  await click("#guideClose");
  assert.equal(await $("#artemisFilm").getAttribute("src"), null);

  await launch("starlink313");
  await click("#flight16Watch");
  await time(-351);
  await $("#flight16Replay").waitFor({ state: "hidden" });
  await click("#guideNextTV");
  await checkPlayer("sZ1Q-9AcoAs", 2563);
  await time(-60.25);
  await checkPlayer("sZ1Q-9AcoAs", 2845.75);
  await time(-60);
  await checkPlayer("sZ1Q-9AcoAs", 3049);
  await time(430);
  await checkPlayer("sZ1Q-9AcoAs", 3541);
  // The launch slider covers deployment. Use the clock to seek beyond it.
  await $("#missionTime").click();
  await $("#seekTime").fill("39800");
  await $("#seekTime").press("Enter");
  await $("#flight16Replay").waitFor({ state: "hidden" });
  assert.equal(await player.count(), 0);
  await click("#guideNextTV");
  await checkPlayer("gF_CCoCEYy8", 0);
  await time(81085);
  await checkPlayer("gF_CCoCEYy8", 41089);
  await time(0);
  await checkPlayer("sZ1Q-9AcoAs", 3109);
  await click("#guideClose");

  await launch("apollo11");
  await $("#guideFilmSource").waitFor();
  assert.ok(await $("#artemisBroadcast").isHidden());
  assert.ok(await $("#guideFilm").isVisible());
  await time(24);
  await wait(() => document.querySelector("#artemisFilm").error);
  await $("#guideFilm").waitFor();
  assert.match(await $("#artemisSource").getAttribute("href"), /images.nasa.gov/);
  const tv = nextApolloVideo(24);
  const reel = apolloVideo(tv);
  await click("#guideNextTV");
  await wait(src => document.getElementById("artemisFilm").src.startsWith(src), reel.src);
  await wait(() => document.getElementById("broadcastCamera").value === "apolloTV");
  await capture("columbia");
  // A recording that falls in a chapter gap must survive Resume.
  await click("#playReplay");
  await wait(t => +document.querySelector("#missionScrub").value > t + .2, tv);
  await click("#playReplay");
  assert.ok(+await $("#missionScrub").inputValue() < tv + 15);
  await $("#broadcastCamera").selectOption("");
  await time(tv + 10);
  assert.equal(await $("#broadcastCamera").inputValue(), "");
  await $("#autoBroadcast").check();
  await wait(() => document.getElementById("broadcastCamera").value === "apolloTV");
  await time(apollo.splash - 310);
  await wait(() => document.getElementById("broadcastCamera").value === "hornet");
  assert.ok(await $("#artemisBroadcast").isHidden());
  assert.match(await $("#flight16Link").innerText(), /CBS News/);
  assert.equal(await player.count(), 0);
  await click("#flight16Watch");
  await checkPlayer("YR6Wg2FOYEI", 21);
  await capture("hornet");
  await time(apollo.splash + 2);
  await checkPlayer("YR6Wg2FOYEI", 333);
  await capture("hornet-wide");
  await time(apollo.splash + 20);
  await $("#flight16Replay").waitFor({ state: "hidden" });
  assert.equal(await player.count(), 0);
  await time(0);
  await $("#guideFilmSource").waitFor();
  assert.equal(await player.count(), 0);
  assert.equal(await $("#artemisFilm").getAttribute("src"), null);
  await click("#guideClose");
  for (const id of ["sputnik1", "wrightFlyer", "spirit", "sr71", "griffin1", soyuz5Planned.id]) {
    await launch(id);
    if (id === soyuz5Planned.id) await time(nextBaikonurVideo(soyuz5, 0) + 1);
    assert.ok(await $("#guideNextTV").isHidden());
    assert.ok(await $("#artemisBroadcast").isHidden());
    assert.ok(await $("#flight16Replay").isHidden());
    await click("#guideClose");
  }
  assert.deepEqual(errors, []);
  console.log("Mission recording players, cue points, rewinds and offline fallbacks passed");
} finally {
  await browser?.close();
  await server.close();
}
