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
    const thumb = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    localStorage.setItem("orbit-panels", JSON.stringify({ lowQuality: true, bloomAmount: 35 }));
    const encode = VideoEncoder.prototype.encode;
    VideoEncoder.prototype.encode = function (frame, options) {
      if (document.getElementById("lowQuality").checked) window.lowQualityFrames++;
      window.cuts.push(document.getElementById("broadcastCamera").value);
      if (window.thumbnails) {
        thumb.drawImage(frame, 0, 0, 32, 18);
        window.thumbnails.push(thumb.getImageData(0, 0, 32, 18).data);
      }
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
    if (await page.isVisible("#cinematicDuration"))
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
  const autoMode = page.locator('#cinematicBehavior option[value="auto"]');
  assert.ok(await autoMode.isDisabled());
  assert.match(await page.innerText("#cinematicAutoHint"), /mission replay/);
  const instrument = id => page.locator('input[data-instrument="' + id + '"]');
  assert.ok(await instrument("mission").isDisabled());
  assert.ok(await instrument("telemetry").isEnabled());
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
  assert.equal(await page.inputValue("#cinematicBehavior"), "simple", "Simple inherits an existing live broadcast");
  assert.ok(await autoMode.isEnabled());
  assert.ok(await page.isHidden("#cinematicAutoHint"));
  const preview = await display();
  // Paused scrubbing must redraw a real frame, including earlier broadcasts.
  await page.fill("#cinematicRate", "1");
  await page.click("#previewCinematic");
  await page.click("#pausePreview");
  for (const [seconds, camera] of [[6, "cape"], [1, "tower"], [0, "pad"]]) {
    await page.fill("#previewScrub", String(seconds));
    await page.waitForFunction(id => document.getElementById("broadcastCamera").value === id, camera);
    assert.equal(await page.inputValue("#missionScrub"), "5");
  }
  await page.keyboard.press("Escape");
  await page.waitForSelector("#cinematicDrawer:not([inert])");
  assert.deepEqual(await display(), preview);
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

  // A separate Auto clip starts from a manual live camera. Seek in both
  // directions through real broadcast cuts, then render with a shutter.
  await page.click("#closeCinematic");
  await page.selectOption("#broadcastCamera", "cape");
  await page.waitForFunction(() => !document.getElementById("autoBroadcast").checked);
  await open();
  assert.equal(await page.inputValue("#cinematicBehavior"), "simple");
  assert.equal(await page.inputValue("#broadcastCamera"), "cape");
  await page.fill("#cinematicDuration", "12");
  await page.selectOption("#cinematicBehavior", "auto");
  assert.equal(await page.inputValue("#cinematicDuration"), "12");
  assert.equal(await page.textContent("#cinematicCamera"), "Auto-switch cameras");
  assert.ok(await page.isHidden("#previewShot"));
  const expectCamera = id => page.waitForFunction(id => document.getElementById("broadcastCamera").value === id, id);
  await expectCamera("pad");
  for (const [elapsed, id] of [["5.5", "tower"], ["10", "cape"], ["5", "pad"]]) {
    await page.fill("#cinematicElapsed", elapsed);
    await page.press("#cinematicElapsed", "Enter");
    await expectCamera(id);
  }
  await page.fill("#cinematicRate", "1");
  await page.click("#previewCinematic");
  await page.click("#pausePreview");
  for (const [seconds, id] of [[7, "cape"], [1, "tower"], [0, "pad"]]) {
    await page.fill("#previewScrub", String(seconds));
    await expectCamera(id);
    assert.equal(await page.inputValue("#missionScrub"), "5");
  }
  await page.click("#stopPreview");
  await page.waitForSelector("#cinematicDrawer:not([inert])");
  await page.selectOption("#cinematicBehavior", "simple");
  await expectCamera("cape");
  await page.selectOption("#cinematicBehavior", "auto");
  await page.fill("#cinematicRate", "30");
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

  // Render three custom shots through the same shutter and encoder.
  await page.selectOption("#cinematicBehavior", "advanced");
  await page.fill("#cinematicRate", "1");
  for (const type of ["static", "fixed", "orbit"]) {
    await page.click("#addShot");
    await page.selectOption("#shotType", type);
    await page.fill("#shotDuration", "0.05");
    if (type === "fixed") await page.selectOption("#shotAim", "focused");
    if (type === "orbit") await page.fill('.segment.selected [data-field="distance"]', "175");
  }
  await page.selectOption("#cinematicFocus", "subject");
  await page.evaluate(() => { window.thumbnails = []; });
  await exportClip(640, 360, 9);
  const pixels = await page.evaluate(() => window.thumbnails.map(data => Array.from(data)));
  assert.equal(pixels.length, 9);
  assert.ok(pixels[0].some((v, i) => i % 4 !== 3 && Math.abs(v - pixels[6][i]) > 30),
    "custom shots change camera framing");
  await page.evaluate(() => { window.thumbnails = null; });

  // Set the opening frame without touching the underlying replay.
  const segments = page.locator("#shotTimeline .segment");
  for (let i = 0; i < 3; i++) await segments.last().locator('[data-command="remove"]').click();
  await page.click("#studioClock");
  const setClock = async (selector, value) => {
    await page.fill(selector, value);
    await page.press(selector, "Enter");
  };
  const utc = () => page.inputValue("#cinematicUtc");
  await setClock("#cinematicUtc", "13:32:00");
  assert.equal(await page.inputValue("#cinematicElapsed"), "T+00:00:00");
  for (const step of [30, 60, 300, 600]) {
    await page.selectOption("#cinematicStep", String(step));
    await page.click("#cinematicForward");
    assert.equal(Date.parse((await utc()) + " UTC") - Date.UTC(1969, 6, 16, 13, 32), 1000 * step);
    await page.click("#cinematicBack");
    assert.equal(await utc(), "1969-07-16 13:32:00.000");
  }
  await page.click("#cinematicNextStage");
  assert.equal(await utc(), "1969-07-16 13:32:00.300");
  await page.click("#cinematicPrevStage");
  assert.equal(await utc(), "1969-07-16 13:32:00.000");
  for (const id of ["cinematicFastForward", "cinematicRewind"]) {
    const before = await utc();
    await page.click("#" + id);
    await page.waitForFunction(t => document.getElementById("cinematicUtc").value !== t, before);
    await page.click("#cinematicClockPlay");
    assert.equal((await utc()) > before, id === "cinematicFastForward");
  }
  await setClock("#cinematicElapsed", "T-00:00:10");
  assert.equal(await utc(), "1969-07-16 13:31:50.000");
  assert.equal(await page.inputValue("#missionScrub"), "5");
  const addTime = async (operation, value) => {
    await page.click("#addTime");
    await page.selectOption("#timeOperation", operation);
    if (value) await page.fill("#timeValue", value);
    assert.ok(await page.isDisabled("#previewCinematic"), "a time action needs a following camera");
  };
  await page.click("#addShot");
  await page.fill("#shotDuration", "20");
  await addTime("mission", "T+00:20:00");
  await addTime("pause");
  await page.click("#addShot");
  await page.selectOption("#shotType", "orbit");
  await page.fill("#shotDuration", "3");
  await addTime("utc", "14:20:30");
  await addTime("speed", "-2");
  await page.click("#addShot");
  await page.fill("#shotDuration", "3");
  assert.equal(await page.getAttribute("#shotScrub", "max"), "26");
  assert.deepEqual(await page.locator(".cameraSegment .segmentStamp").allTextContents(),
    ["T−00:00:10 · 1×", "T+00:20:00 · Paused", "T+00:48:30 · -2×"]);
  await page.click("#cinematicPresets summary");
  await page.fill("#presetName", "Time cuts");
  await page.click("#saveScene");
  await page.locator("#presetInfo").filter({ hasText: "Saved" }).waitFor();
  await page.keyboard.press("Escape");
  await page.click("#cinematicForward");
  await page.click("#cinematicPresets summary");
  page.once("dialog", dialog => dialog.accept());
  await page.click("#loadPreset");
  assert.equal(await utc(), "1969-07-16 13:31:50.000");
  assert.equal(await segments.count(), 7);
  await page.click("#previewCinematic");
  await page.click("#pausePreview");
  for (const [seconds, shot, stamp] of [
    [19.999, 1, "13:32:09.999"], [20, 2, "13:52:00.000"], [22.99, 2, "13:52:00.000"],
    [23, 3, "14:20:30.000"], [24, 3, "14:20:28.000"], [20, 2, "13:52:00.000"],
  ]) {
    await page.fill("#previewScrub", String(seconds));
    await page.waitForFunction(t => document.getElementById("previewUtc").textContent === t,
      "1969-07-16 " + stamp + " UTC");
    assert.equal(await page.textContent("#previewScope"), "Timeline · Shot " + shot + " of 3");
  }
  await page.click("#stopPreview");
  await page.waitForSelector("#cinematicDrawer:not([inert])");
  await page.fill("#shotScrub", "21");
  await page.click("#previewShot");
  await page.click("#pausePreview");
  await page.fill("#previewScrub", "1");
  assert.equal(await page.textContent("#previewUtc"), "1969-07-16 13:52:00.000 UTC");
  await page.click("#stopPreview");
  await page.waitForSelector("#cinematicDrawer:not([inert])");
  await page.selectOption("#cinematicBehavior", "simple");
  await page.fill("#cinematicRate", "");
  assert.ok(await page.isDisabled("#previewCinematic"));
  await page.fill("#cinematicRate", "1");
  await page.click("#cinematicClockPlay");
  await page.selectOption("#cinematicBehavior", "auto");
  assert.ok(await page.isVisible("#cinematicDuration"));
  await page.selectOption("#cinematicBehavior", "advanced");
  assert.equal(await segments.count(), 7);
  assert.match(await page.getAttribute("#cinematicClockPlay", "aria-label"), /Play/);
  assert.ok(await page.isEnabled("#previewCinematic"));
  // Encode the same jumps, freeze and reversal through a multi-sample
  // shutter. Only the three cameras contribute frames to the video.
  for (const duration of await segments.locator('[data-field="duration"]').all())
    await duration.fill("0.05");
  await exportClip(640, 360, 9);
  await page.click("#studioClock");
  await setClock("#cinematicElapsed", "5");
  await page.selectOption("#cinematicBehavior", "simple");
  assert.equal(await page.inputValue("#missionScrub"), "5");
  await expectCamera("cape");
  await page.selectOption("#cinematicBehavior", "auto");
  await expectCamera("pad");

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
  await expectCamera("pad");
  await page.click("#closeCinematic");
  await page.waitForFunction(() => document.getElementById("lowQuality").checked);
  await expectCamera("cape");
  assert.equal(await page.isChecked("#autoBroadcast"), false);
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

  // The Falcon switcher changes vehicle as well as angle, even when
  // the live viewer has been tracking a sky object instead.
  await page.click("#menuBtn");
  await page.click("#exploreMissions");
  await page.click('#missionList button[value="56287"]');
  await page.click("#standardLaunch");
  await page.click("#playReplay");
  await page.fill("#missionScrub", "220");
  await page.click("#skyBtn");
  await page.selectOption("#object", "Moon");
  await page.click("#track");
  await page.click("#closeSky");
  assert.equal(await page.getAttribute("#track", "aria-pressed"), "true");
  await open();
  await page.selectOption("#cinematicBehavior", "auto");
  await expectCamera("fins");
  assert.ok(await page.isChecked("#followBooster"));
  await setClock("#cinematicElapsed", "246");
  await expectCamera("vacuum");
  assert.equal(await page.isChecked("#followBooster"), false);
  await setClock("#cinematicElapsed", "215");
  await expectCamera("fins");
  await page.click("#closeCinematic");
  await expectCamera("");
  assert.equal(await page.isChecked("#followBooster"), false);
  assert.equal(await page.inputValue("#missionScrub"), "220");
  assert.equal(await page.inputValue("#object"), "Moon");
  assert.equal(await page.getAttribute("#track", "aria-pressed"), "true");

  await page.click("#menuBtn");
  await page.click('#mainMenu [data-open="systemButton"]');
  await page.setViewportSize({ width: 390, height: 760 });
  await open();
  assert.ok(await autoMode.isDisabled());
  await page.click("#cinematicInstruments summary");
  for (const id of ["telemetry", "map", "gimbal", "mission"]) assert.ok(await instrument(id).isDisabled());
  await instrument("clock").check();
  await page.waitForSelector('#cinematicInstrumentsLayer canvas[data-instrument="clock"]');
  await page.fill("#cinematicRate", "-1000");
  await page.selectOption("#cinematicSpatial", "4");
  await page.selectOption("#cinematicTemporal", "2");
  await exportClip(240, 400, 6);
  await page.keyboard.press("Escape");
  await page.waitForSelector("#systemPanel");
  assert.deepEqual((await display()).slice(0, 2), [390, 760]);
  const previousPlayback = await page.getAttribute("#quickPlayback", "aria-label");
  await page.evaluate(() => { window.VideoEncoder = undefined; });
  await open();
  assert.ok(await page.isDisabled("#startCinematic"));
  assert.match(await page.innerText("#cinematicStatus"), /WebCodecs/);
  await page.focus("#closeCinematic");
  await page.keyboard.press("Space");
  assert.ok(await page.isVisible("#closeCinematic"));
  assert.match(await page.getAttribute("#cinematicClockPlay", "aria-label"), /Pause/);
  assert.match(await page.getAttribute("#quickPlayback", "aria-label"), /Play at/);
  await page.keyboard.press("Space");
  await page.keyboard.press("Escape");
  await page.waitForSelector("#systemPanel");
  assert.equal(await page.getAttribute("#quickPlayback", "aria-label"), previousPlayback);
  assert.deepEqual(errors, []);
  console.log("Cinematic export, camera cuts, cancellation, restoration and portrait system view passed");
} finally {
  await browser.close();
}
