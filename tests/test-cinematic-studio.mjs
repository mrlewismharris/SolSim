import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({
  args: process.platform === "darwin"
    ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.setDefaultTimeout(25000);
  const errors = [];
  page.on("pageerror", e => { errors.push(e.message); console.error(e.stack); });
  await page.route("**/api/tle", route => route.fulfill({ path: "data/fallback.txt" }));
  await page.route(/^https:/, route => route.abort());
  await page.addInitScript(() => {
    window.showSaveFilePicker = undefined;
    const encode = VideoEncoder.prototype.encode;
    const ctx = document.createElement("canvas").getContext("2d", {willReadFrequently: true});
    window.encoded = [];
    VideoEncoder.prototype.encode = function (frame, options) {
      ctx.drawImage(frame, 0, 0, 32, 18);
      window.encoded.push([...ctx.getImageData(0, 0, 32, 18).data]);
      return encode.call(this, frame, options);
    };
  });
  const click = selector => page.click(selector);
  const scrub = t => page.fill("#shotScrub", String(t));
  const tracks = () => page.evaluate(() => JSON.parse(localStorage.getItem("solsim-cinematic-presets-v1"))[0].shots[0].tracks);
  const input = label => page.locator("#motionInspector label").filter({hasText: label}).locator("input");
  async function save(name) {
    await click("#cinematicPresets summary");
    await page.fill("#presetName",name);
    await click("#saveScene");
    await page.locator("#presetInfo").filter({hasText: "Saved “" + name + "”"}).waitFor();
    await page.keyboard.press("Escape");
  }
  await page.goto(process.env.ORBIT_URL || "http://127.0.0.1:8080");
  await page.waitForSelector("#loading", { state: "detached" });
  await click("#menuBtn");
  await click("#exploreMissions");
  await click('#missionList button[value="apollo11"]');
  await click("#standardLaunch");
  await click("#playReplay");
  await page.fill("#missionScrub", String(110*3600 + 180));
  await click("#menuBtn");
  await click("#openCinematic");
  await page.selectOption("#cinematicBehavior","advanced");
  await page.selectOption("#cinematicSize","custom");
  await page.fill("#cinematicWidth","320");
  await page.fill("#cinematicHeight","180");
  await page.fill("#cinematicFps","2");
  await page.selectOption("#cinematicFormat","webm");
  await click("#addShot");
  await page.fill("#shotDuration","12");
  await click('[data-track=mount] .trackLabel');
  await page.selectOption("#motionInspector select","Earth");
  assert.equal(await input("Altitude").inputValue(), "400");
  await click("#continueMount");
  await click('[data-choice=turn]');
  await click("#confirmMount");
  await scrub(4);
  await click("#animateMount");
  const newMount = async () => {
    await scrub(8);
    await click("[data-key=mount]");
    await page.fill("#motionInspector input[type=search]","Eagle");
    await click("[data-mount=Eagle]");
    assert.equal(await input("X").inputValue(), "15");
    assert.match(await page.innerText("#motionInspector"), /Apollo 11 · Landed/);
    await click("#continueMount");
    assert.match(await page.innerText(".aimPrompt"), /Keep looking at Earth/);
    assert.equal(await page.getAttribute("[data-choice=keep]", "aria-pressed"), "true");
  };
  await newMount();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("[data-track=mount] .motionKey").count(), 1);
  await newMount();
  await click("#confirmMount");
  await save("Keep Earth");
  assert.deepEqual((await tracks()).aim.map(k => k.target), ["Earth"]);
  assert.equal((await tracks()).mount[1].label,"Descent stage");
  await click("#editMotionKey");
  await newMount();
  await click("[data-choice=other]");
  await page.selectOption(".aimPrompt select","Moon");
  await click("#confirmMount");
  await save("Turn to Moon");
  assert.equal((await tracks()).aim.at(-1).target,"Moon");
  await click("#editMotionKey");
  // Restore the version with a single aim, then replace the arrival.
  await click("#cinematicPresets summary");
  await page.selectOption("#presetList", { label: "Scene · Keep Earth" });
  page.once("dialog", d => d.accept());
  await click("#loadPreset");
  await scrub(8);
  await click("[data-key=mount]");
  await click("#editMotionKey");
  await newMount();
  await click("[data-choice=turn]");
  await click("#confirmMount");
  assert.match(await page.innerText("[data-track=aim]"), /Turn · 2 s/);
  await page.setViewportSize({ width: 390, height: 760 });
  assert.equal(await page.innerText("[data-track=aim] .keyInterval"), "2 s");
  await page.setViewportSize({ width: 1280, height: 800 });
  await click("[data-track=mount] .keyInterval");
  await page.selectOption("#motionEasing","custom");
  const handle = page.locator(".curveHandle").first();
  await handle.press("ArrowUp");
  await handle.press("ArrowRight");
  await click("#cameraOverview");
  await page.waitForSelector(".routeMap canvas");
  await page.locator(".routeControls input[type=range]").fill("17");
  await click("#cameraOverview");
  await click("#moreCameraProperties");
  for (const [name, field, value] of [["zoom","Amount","1.4"], ["orbit","Y (°)","5"], ["pan","Tilt","2"], ["track","Right","1"]]) {
    await scrub(8);
    await click("[data-key=" + name + "]");
    await scrub(10);
    await click("[data-key=" + name + "]");
    await input(field).fill(value);
    if (name === "zoom") {
      await click('#motionInspector button[aria-label="Pick framing in viewer"]');
      await click("#viewerPick");
      assert.equal(await page.inputValue("#motionInspector select"),"Eagle");
      await page.selectOption("#motionInspector select","");
    }
  }
  await click("#moreCameraProperties");
  const first = page.locator("[data-track=aim] .motionKey").nth(1);
  const box = await first.boundingBox();
  const w = (await page.locator("[data-track=aim] .trackLane").boundingBox()).width;
  await page.mouse.move(box.x + box.width/2,box.y + box.height/2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width/2 - w/12,box.y + box.height/2, {steps: 5});
  await page.mouse.up();
  await save("Turn to Eagle");
  const motion = await tracks();
  assert.deepEqual(motion.mount.map(k => k.time),[4,8]);
  assert.equal(motion.mount[1].arc, .17);
  assert.equal(motion.mount[1].ease,"custom");
  assert.equal(motion.mount[1].curve[1],.02);
  assert.ok(Math.abs(motion.aim.at(-2).time - 5) < .03);
  assert.equal(motion.aim.at(-1).target,"Eagle");
  assert.equal(motion.zoom[1].amount,1.4);
  assert.equal(motion.orbit[1].y,5);
  assert.equal(motion.pan[1].y,2);
  assert.equal(motion.track[1].x,1);
  // Reload with the starting clock back at launch, before Eagle separates.
  await click("#closeCinematic");
  await page.fill("#missionScrub","5");
  await click("#menuBtn");
  await click("#openCinematic");
  await page.selectOption("#cinematicBehavior","advanced");
  await click("#cinematicPresets summary");
  await click("#loadPreset");
  await scrub(8);
  await click("#previewShot");
  await click("#pausePreview");
  await page.fill("#previewScrub","7.8");
  await click("#stopPreview");
  await page.waitForSelector("#cinematicDrawer:not([inert])");
  assert.equal(await page.inputValue("#shotScrub"),"8");
  const download = page.waitForEvent("download");
  await click("#startCinematic");
  assert.match((await download).suggestedFilename(),/\.webm$/i);
  const thumbnails = await page.evaluate(() => window.encoded);
  assert.equal(thumbnails.length,24);
  const changed = (a,b) => thumbnails[a].some((value,i) => i%4 !== 3 && Math.abs(thumbnails[b][i]-value)>30);
  assert.ok(changed(0,16), "The exported camera arrives on the Moon");
  assert.ok(changed(16,23), "The zoom and other layered properties alter framing");
  await page.waitForSelector("#startCinematic:enabled");
  await click("#closeCinematic");
  assert.deepEqual(errors,[]);
  console.log("Earth-to-Eagle placement, aim choices, graph, six tracks, saved scene, preview and export passed");
} finally {
  await browser.close();
}
