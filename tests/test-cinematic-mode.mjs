import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { BufferSource, EncodedPacketSink, Input, WEBM } from "mediabunny";
import { chromium } from "playwright";

const browser = await chromium.launch({
  args: process.platform === "darwin"
    ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (/GL_INVALID|INVALID_OPERATION|Shader Error|CONTEXT_LOST/.test(message.text())) errors.push(message.text());
  });
  await page.route("**/api/tle", route => route.fulfill({ path: "data/fallback.txt" }));
  await page.route(/^https:/, route => route.abort());
  await page.addInitScript(() => {
    window.showSaveFilePicker = undefined;
    window.cuts = [];
    window.lowQualityFrames = 0;
    localStorage.setItem("orbit-panels", JSON.stringify({ lowQuality: true, bloomAmount: 35 }));
    const encode = VideoEncoder.prototype.encode;
    VideoEncoder.prototype.encode = function (frame, options) {
      if (document.getElementById("lowQuality").checked) window.lowQualityFrames++;
      window.cuts.push(document.getElementById("broadcastCamera").value);
      return encode.call(this, frame, options);
    };
  });
  await page.goto(process.env.ORBIT_URL || "http://127.0.0.1:8080");
  await page.waitForSelector("#loading", { state: "detached" });
  const open = async () => {
    await page.click("#menuBtn");
    await page.click("#openCinematic");
    await page.waitForSelector("#cinematicMode");
    assert.equal(await page.getAttribute("#live", "data-status"), "PAUSED");
  };
  const display = () => page.evaluate(() => {
    const { width, height } = document.getElementById("space");
    return [width, height, document.getElementById("fov").value];
  });
  async function exportClip(width, height, frames) {
    await page.selectOption("#cinematicSize", "custom");
    await page.fill("#cinematicWidth", String(width));
    await page.fill("#cinematicHeight", String(height));
    await page.fill("#cinematicDuration", String(frames / 60));
    await page.selectOption("#cinematicFormat", "webm");
    const download = page.waitForEvent("download");
    await page.click("#startCinematic");
    const file = await download;
    assert.match(file.suggestedFilename(), /\.webm$/i);
    const input = new Input({ formats: [WEBM], source: new BufferSource(await readFile(await file.path())) });
    const track = await input.getPrimaryVideoTrack();
    assert.equal(await track.getDisplayWidth(), width);
    assert.equal(await track.getDisplayHeight(), height);
    assert.equal(await input.getPrimaryAudioTrack(), null);
    const times = [];
    for await (const packet of new EncodedPacketSink(track).packets()) times.push(packet.timestamp);
    assert.equal(times.length, frames);
    times.forEach((t, i) => assert.ok(Math.abs(t - i / 60) <= .001));
    input.dispose();
    await page.waitForSelector("#startCinematic:enabled");
  }

  const savedQuality = () => page.evaluate(() => JSON.parse(localStorage.getItem("orbit-panels")).lowQuality);
  assert.ok(await page.isChecked("#lowQuality"));
  await open();
  assert.equal(await page.isChecked("#lowQuality"), false);
  assert.equal(await savedQuality(), true);
  assert.equal(await page.inputValue("#cinematicBloom"), "35");
  await page.selectOption("#cinematicSize", "1080x1920");
  assert.deepEqual((await display()).slice(0, 2), [405, 720], "preview matches portrait export");
  await page.selectOption("#cinematicSize", "1920x1080");
  await page.fill("#cinematicFps", "0");
  assert.ok(await page.isDisabled("#startCinematic"));
  await page.fill("#cinematicFps", "60");
  await page.keyboard.press("Escape");
  await page.waitForSelector('#live[data-status="LIVE"]');
  assert.ok(await page.isChecked("#lowQuality"));
  assert.equal(await page.inputValue("#resolution"), "75");
  assert.ok(await page.isDisabled("#undo"));

  await page.click("#menuBtn");
  await page.click("#exploreMissions");
  await page.click('#missionList button[value="apollo11"]');
  await page.click("#standardLaunch");
  await page.click("#playReplay");
  await page.fill("#missionScrub", "5");
  await page.check("#autoBroadcast");
  await page.waitForFunction(() => document.getElementById("broadcastCamera").value === "pad");
  const original = await display();
  await open();
  const preview = await display();
  await page.fill("#cinematicRate", "100000000");
  assert.ok(await page.isDisabled("#startCinematic"), "clip must fit within the mission");
  await page.fill("#cinematicRate", "30");
  await page.click("#cinematicLens summary");
  await page.fill("#cinematicDof", "30");
  await page.fill("#cinematicExposure", "-0.5");
  // 30× speed at 60 fps advances half a mission second per frame. The cuts
  // at T+5.5 and T+10 must land at frames 1 and 10, even on a slow GPU.
  await exportClip(640, 360, 12);
  assert.deepEqual(await page.evaluate(() => window.cuts), ["pad", ...Array(9).fill("tower"), "cape", "cape"]);
  assert.deepEqual(await display(), preview);
  assert.equal(await page.inputValue("#missionScrub"), "5");

  await page.click("#cinematicSampling summary");
  assert.ok(await page.isDisabled("#cinematicShutter"));
  await page.selectOption("#cinematicSpatial", "2");
  await page.selectOption("#cinematicTemporal", "4");
  assert.equal(await page.innerText("#cinematicExposureTime"), "8.33 ms");
  await page.fill("#cinematicShutter", "361");
  assert.ok(await page.isDisabled("#startCinematic"));
  await page.fill("#cinematicShutter", "0");
  assert.match(await page.innerText("#cinematicWork"), /2 renders per frame/);
  await page.fill("#cinematicShutter", "180");
  assert.match(await page.innerText("#cinematicWork"), /8 renders per frame/);
  await page.evaluate(() => { window.cuts = []; });
  await exportClip(640, 360, 12);
  assert.deepEqual(await page.evaluate(() => window.cuts), ["pad", ...Array(9).fill("tower"), "cape", "cape"]);
  assert.deepEqual(await display(), preview);

  // Cancel a long exposure while it still has subframes to render.
  await page.selectOption("#cinematicSpatial", "16");
  await page.selectOption("#cinematicTemporal", "64");
  await page.fill("#cinematicDuration", "20");
  await page.click("#startCinematic");
  await page.waitForFunction(() => document.getElementById("cinematicFrames").textContent.includes("samples"));
  assert.ok(await page.evaluate(() => document.getElementById("cinematicBar").value < 1));
  await page.click("#cancelCinematic");
  await page.waitForSelector("#startCinematic:enabled");
  assert.match(await page.innerText("#cinematicStatus"), /cancelled/i);
  await page.click("#closeCinematic");
  await page.waitForFunction(() => document.getElementById("lowQuality").checked);
  await page.waitForFunction(() => document.getElementById("broadcastCamera").value === "pad");
  assert.equal(await page.inputValue("#missionScrub"), "5");
  assert.ok(await page.isChecked("#lowQuality"));
  assert.equal(await savedQuality(), true);
  assert.equal(await page.evaluate(() => window.lowQualityFrames), 0);
  assert.deepEqual(await display(), original);

  await page.evaluate(() => document.getElementById("lowQuality").click());
  await page.selectOption("#missionRate", "5");
  await page.click("#playReplay");
  await page.waitForSelector('#playReplay[aria-label="Pause"]');
  await open();
  const paused = await page.inputValue("#missionScrub");
  assert.equal(await page.inputValue("#cinematicRate"), "5");
  await page.fill("#cinematicRate", "-1");
  await page.keyboard.press("Escape");
  await page.waitForFunction(t => +document.getElementById("missionScrub").value > +t, paused);
  assert.equal(await page.inputValue("#missionRate"), "5");

  await page.click("#menuBtn");
  await page.click('#mainMenu [data-open="systemButton"]');
  await page.setViewportSize({ width: 390, height: 760 });
  await open();
  await page.fill("#cinematicRate", "-1000");
  await page.selectOption("#cinematicSpatial", "4");
  await page.selectOption("#cinematicTemporal", "2");
  await exportClip(240, 400, 6);
  await page.keyboard.press("Escape");
  await page.waitForSelector("#systemPanel");
  assert.deepEqual((await display()).slice(0, 2), [390, 760]);
  await page.evaluate(() => { window.VideoEncoder = undefined; });
  await open();
  assert.ok(await page.isDisabled("#startCinematic"));
  assert.match(await page.innerText("#cinematicStatus"), /WebCodecs/);
  await page.focus("#closeCinematic");
  await page.keyboard.press("Space");
  assert.ok(await page.isVisible("#closeCinematic"));
  assert.match(await page.getAttribute("#quickPlayback", "aria-label"), /Pause/);
  await page.keyboard.press("Space");
  await page.keyboard.press("Escape");
  await page.waitForSelector("#systemPanel");
  assert.match(await page.getAttribute("#quickPlayback", "aria-label"), /Play at/);
  assert.deepEqual(errors, []);
  console.log("Cinematic export, camera cuts, cancellation, restoration and portrait system view passed");
} finally {
  await browser.close();
}
