import assert from "node:assert/strict";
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
    localStorage.setItem("orbit-panels", JSON.stringify({ lowQuality: true }));
    window.VideoEncoder = undefined; // Preview and editing must work without an encoder.
  });
  await page.goto(process.env.ORBIT_URL || "http://127.0.0.1:8080");
  const shots = page.locator("#shotTimeline .cameraSegment .segmentTitle");
  const order = () => shots.locator("span").allTextContents();
  const times = () => shots.locator("small").allTextContents();
  const dimensions = () => page.locator("#space").evaluate(canvas => [canvas.width, canvas.height]);
  const watermark = page.locator("#cinematicPlayback strong");
  const playhead = page.locator("#previewScrub");
  const position = () => playhead.evaluate(input => input.valueAsNumber);
  const nextFrames = () => page.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(resolve))));
  async function checkStepping(selector, minimum = 0.001) {
    const input = page.locator(selector);
    const original = await input.inputValue();
    // Starting from an empty field used to seed every step with the fractional minimum.
    await input.fill("");
    await input.press("ArrowUp");
    assert.equal(await input.inputValue(), "1", selector);
    for (const value of [10, 0.25]) {
      await input.fill(String(value));
      await input.press("ArrowUp");
      assert.equal(await input.inputValue(), String(value + 1), selector);
      await input.press("ArrowDown");
      assert.equal(await input.inputValue(), String(value), selector);
    }
    for (const value of [0, minimum / 2, minimum]) {
      await input.fill(String(value));
      assert.equal(await input.evaluate(el => el.validity.valid), value >= minimum, selector);
    }
    await input.fill(original);
    assert.ok(await input.evaluate(el => el.validity.valid), selector);
  }
  async function open() {
    await page.waitForSelector("#loading", { state: "detached" });
    await page.click("#menuBtn");
    await page.click("#openCinematic");
    assert.equal(await page.inputValue("#cinematicBehavior"), "simple");
    assert.equal(await page.getAttribute("#live", "data-status"), "PAUSED");
    assert.ok(await page.isVisible("#cinematicDuration"));
    assert.ok(await page.isHidden("#previewShot"));
    assert.equal((await page.textContent("#previewCinematic")).trim(), "Preview");
    assert.ok(await page.isDisabled("#startCinematic"));
    assert.match(await page.textContent("#cinematicStatus"), /WebCodecs/);
    await checkStepping("#cinematicDuration");
    await page.selectOption("#cinematicBehavior", "advanced");
    assert.ok(await page.isHidden("#cinematicDuration"));
    assert.equal((await page.textContent("#previewCinematic")).trim(), "Preview timeline");
    assert.equal((await page.textContent("#previewShot")).trim(), "Preview shot");
    assert.ok(await page.isDisabled("#previewCinematic"));
    assert.ok(await page.isDisabled("#previewShot"));
  }

  await open();
  const start = await page.textContent("#cinematicStart");
  const viewport = page.viewportSize();
  const inspector = await page.locator("#cinematicDrawer").boundingBox();
  const monitor = await page.locator("#studioMonitor").boundingBox();
  const timeline = await page.locator(".studioDeck").boundingBox();
  assert.deepEqual(await page.locator("#space").boundingBox(), monitor);
  assert.equal(monitor.width, inspector.x);
  assert.ok(monitor.width > inspector.width);
  assert.equal(inspector.x + inspector.width, viewport.width);
  assert.equal(timeline.width, viewport.width);
  assert.ok(Math.abs(timeline.y - inspector.y - inspector.height) < 1);
  await page.click("#studioClock");
  assert.ok(await page.isVisible("#cinematicClock"));
  await page.click("#toggleCinematic");
  assert.ok(await page.isHidden("#cinematicClock"));
  await page.click("#toggleCinematic");
  if (await page.isVisible("#cinematicClock")) await page.click("#studioClock");
  await page.click("#addShot");
  await checkStepping("#shotDuration");
  await checkStepping('[data-field="fov"]', 0.000001);
  await page.fill("#shotDuration", "3");
  await page.click("#placeCamera");
  await page.waitForSelector("#placementApply:enabled");
  assert.ok(await page.isHidden("#cinematicDrawer"));
  await page.keyboard.down("w");
  await page.keyboard.down("ArrowRight");
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await page.keyboard.up("ArrowRight");
  await page.keyboard.up("w");
  await page.click("#placementApply");
  await page.selectOption("#shotAim", "pan");
  await checkStepping('[data-field="moveDuration"]');
  await page.fill('.segment.selected [data-field="moveDuration"]', "4");
  assert.ok(await page.isDisabled("#previewCinematic"), "pan cannot outlast its shot");
  assert.ok(await page.isDisabled("#previewShot"));
  await page.fill('.segment.selected [data-field="moveDuration"]', "2");
  await page.selectOption('.segment.selected [data-field="curve"]', "ease-in-out");
  await page.click("#cinematicPresets summary");
  await page.locator("#presetName").pressSequentially("Opening pan");
  await page.click("#saveCamera");
  await page.locator("#presetInfo").filter({ hasText: /Saved .*Opening pan/ }).waitFor();
  await page.keyboard.press("Escape");

  await page.click("#addShot");
  await page.fill("#shotDuration", "4.5");
  await page.selectOption("#shotType", "fixed");
  assert.equal(await page.inputValue("#shotTarget"), "subject");
  await page.click("#pickAnchor");
  await page.waitForSelector("#cinematicHelpers");
  assert.ok(await page.isDisabled("#placementApply"));
  await page.click("#placementSurface"); // Centre of the station.
  assert.ok(await page.isEnabled("#placementApply"));
  await page.click("#placementApply");
  await page.selectOption("#shotAim", "focused");
  await page.selectOption("#shotFocus", "subject");
  await page.click("#cameraOverview");
  await page.waitForSelector("#cinematicHelpers");
  assert.ok(await page.locator("#cinematicHelpers").evaluate(canvas =>
    canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data.some(value => value > 0)));
  await page.click("#cameraOverview");
  assert.ok(await page.isHidden("#cinematicHelpers"));

  const cards = page.locator("#shotTimeline .cameraSegment");
  const first = await cards.first().boundingBox(), second = await cards.last().boundingBox();
  assert.ok(first.y + first.height < second.y);
  assert.equal(await cards.locator('[data-field="duration"]').count(), 2);
  await page.mouse.move(0, 0);
  assert.deepEqual(await page.locator("#cinematicMode").evaluate(dialog =>
    Array.from(dialog.querySelectorAll("button, input, select, option, summary"))
      .filter(el => !el.title && !el.getAttribute("aria-describedby") && !el.disabled)
      .map(el => el.id || el.outerHTML)), []);
  await page.fill("#cinematicRate", "2");
  await page.click("#cinematicLens summary");
  await page.fill("#cinematicDof", "40");
  await page.selectOption("#cinematicFocus", "subject");
  await page.fill("#shotScrub", "2.5");
  assert.equal(await page.inputValue("#shotType"), "static");
  await page.fill("#shotScrub", "3");
  assert.equal(await page.inputValue("#shotType"), "fixed", "an exact cut selects the following shot");
  await page.fill("#shotDuration", "");
  assert.ok(await page.isDisabled("#previewCinematic"));
  await shots.first().click();
  assert.ok(await page.isDisabled("#previewCinematic"), "invalid fields remain visible in the other segment");
  assert.ok(await page.isEnabled("#previewShot"));
  await shots.last().click();
  await page.fill("#shotDuration", "4.5");
  await shots.first().click();
  assert.ok(await page.isEnabled("#previewCinematic"));

  async function reorder(accept) {
    let warning;
    page.once("dialog", dialog => {
      warning = dialog.message();
      return accept ? dialog.accept() : dialog.dismiss();
    });
    await shots.first().dragTo(shots.last());
    assert.match(warning, /pans/);
    assert.match(warning, /lens focus/);
    assert.match(warning, /outside the frame|distance to ISS/, "the station moves away from the opening camera");
  }
  await reorder(false);
  assert.deepEqual(await order(), ["1 · Static", "2 · Fixed"]);
  await reorder(true);
  assert.deepEqual(await order(), ["1 · Fixed", "2 · Static"]);
  assert.deepEqual(await times(), ["4.5 s", "3 s"]);

  // Keep the saved camera as a pan but use a zoom in the scene and its previews.
  await shots.last().click();
  const endFov = page.locator('.segment.selected [data-field="endFov"]');
  assert.ok(await endFov.isHidden());
  await page.fill('.segment.selected [data-field="fov"]', "50");
  await page.selectOption("#shotAim", { label: "Zoom in" });
  assert.equal(await endFov.inputValue(), "25");
  assert.ok(await page.isHidden('.segment.selected [data-field="direction"]'));
  await checkStepping('.segment.selected [data-field="endFov"]', 0.000001);
  await endFov.fill("50");
  assert.ok(await page.isDisabled("#previewShot"), "a zoom must narrow the field of view");
  await endFov.fill("20");
  await page.fill('.segment.selected [data-field="fov"]', "0.000001");
  assert.match(await page.textContent("#cinematicStatus"), /Increase the starting field of view/);
  await page.fill('.segment.selected [data-field="fov"]', "50");
  assert.ok(await page.isEnabled("#previewCinematic"));
  await page.fill('.segment.selected [data-field="moveDuration"]', "4");
  assert.ok(await page.isDisabled("#previewCinematic"), "zoom cannot outlast its shot");
  await page.fill('.segment.selected [data-field="moveDuration"]', "2");
  await page.selectOption('.segment.selected [data-field="curve"]', "ease-out");
  assert.ok(await page.isEnabled("#previewShot"));
  await page.click("#cinematicPresets summary");
  await page.fill("#presetName", "Station sequence");
  await page.click("#saveScene");
  await page.locator("#presetInfo").filter({ hasText: /Saved .*Station sequence/ }).waitFor();
  await page.keyboard.press("Escape");

  const segments = page.locator("#shotTimeline > .segment");
  const command = (index, name) => segments.nth(index).locator('[data-command="' + name + '"]');
  const overlay = page.locator(".segment.selected .shotOverlay");
  const text = overlay.locator("textarea[data-overlay=text]");
  await shots.first().click();
  await overlay.locator("summary").click();
  await text.fill("First camera");
  await command(0, "expand").click();
  await shots.last().click();
  await page.fill("#shotDuration", ""); // Leave a draft in the last segment.
  await command(0, "duplicate").click();
  assert.deepEqual(await order(), ["1 · Fixed", "2 · Fixed", "3 · Static"]);
  assert.equal(await page.inputValue("#shotDuration"), "4.5");
  assert.equal(await page.inputValue("#shotAim"), "focused");
  await overlay.locator("summary").click();
  assert.equal(await text.inputValue(), "First camera");
  await text.fill("Second camera");
  // Duplicate the original again to check the stored overlay, not its cached textarea.
  await command(0, "duplicate").click();
  await overlay.locator("summary").click();
  assert.equal(await text.inputValue(), "First camera");
  await command(1, "remove").click();

  const utc = offset => new Date(Date.parse(start.split(" · ")[1]) + offset).toISOString().slice(0, -1).replace("T", " ");
  async function insert(index, kind) {
    await command(index, "insert").click();
    await command(index, "insert" + kind).click();
    assert.equal(await segments.nth(index).locator(".segmentTitle").getAttribute("aria-pressed"), "true");
  }
  await command(1, "insert").click();
  await page.keyboard.press("Escape");
  assert.ok(await command(1, "insertTime").isHidden());
  assert.ok(await page.isVisible("#cinematicMode"));
  await insert(1, "Time");
  assert.equal(await page.inputValue("#timeValue"), utc(9000)); // 4.5 s at 2×.
  await page.fill("#timeValue", utc(60000));
  await command(1, "duplicate").click();
  assert.equal(await page.inputValue("#timeValue"), utc(60000));
  await page.selectOption("#timeOperation", "pause");
  assert.equal(await segments.nth(1).locator('[data-role="timeOperation"]').inputValue(), "utc");
  await insert(1, "Time");
  assert.equal(await page.inputValue("#timeValue"), utc(9000), "inserting before a jump uses the incoming clock");
  await insert(2, "Camera");
  assert.equal(await page.inputValue("#shotType"), "static");
  assert.equal(await page.inputValue("#shotScrub"), "4.5");
  await insert(0, "Time");
  assert.equal(await page.inputValue("#timeValue"), utc(0));
  assert.ok(await cards.first().locator(".segmentFields").isHidden(), "collapsed original stays collapsed");
  assert.equal(await cards.last().locator('[data-field="duration"]').inputValue(), "", "retain unfinished edits");

  // Reloading tests persistence independently of the live timeline.
  await page.reload();
  await open();
  await page.click("#cinematicPresets summary");
  await page.click("#presetScenes");
  await page.selectOption("#presetList", { label: "Scene · Station sequence" });
  await page.click("#loadPreset");
  assert.deepEqual(await order(), ["1 · Fixed", "2 · Static"]);
  assert.deepEqual(await times(), ["4.5 s", "3 s"]);
  assert.equal(await page.inputValue("#cinematicRate"), "2");
  assert.equal(await page.inputValue("#cinematicDof"), "40");
  assert.equal(await page.inputValue("#cinematicFocus"), "subject");
  assert.equal(await page.textContent("#cinematicStart"), start);
  await shots.last().click();
  assert.equal(await page.inputValue("#shotAim"), "zoom");
  assert.equal(await endFov.inputValue(), "20");
  assert.equal(await page.inputValue('.segment.selected [data-field="curve"]'), "ease-out");
  assert.equal(await page.inputValue('.segment.selected [data-field="moveDuration"]'), "2");
  await page.click("#cinematicPresets summary");
  await page.click("#presetCameras");
  await page.selectOption("#presetList", { label: "Camera · Opening pan" });
  await page.click("#loadPreset");
  assert.deepEqual(await times(), ["4.5 s", "3 s", "3 s"]);
  assert.equal(await page.inputValue("#shotAim"), "pan");
  assert.equal(await page.inputValue('.segment.selected [data-field="curve"]'), "ease-in-out");
  assert.equal(await page.inputValue('.segment.selected [data-field="moveDuration"]'), "2");
  assert.equal(await page.getAttribute("#shotScrub", "max"), "10.5");

  const original = await dimensions();
  // An unfinished pan in a later shot should only block the full timeline.
  await page.fill('.segment.selected [data-field="moveDuration"]', "5");
  await shots.nth(1).click();
  assert.ok(await page.isEnabled("#previewShot"));
  assert.ok(await page.isDisabled("#previewCinematic"));
  await shots.last().click();
  await page.fill('.segment.selected [data-field="moveDuration"]', "2");
  // Select from inside the second shot. Its preview starts at the cut,
  // while the editor should return to exactly the same scrub position.
  await page.fill("#shotScrub", "5.75");
  await page.click("#cameraOverview");
  await page.waitForSelector("#cinematicHelpers");
  async function checkEditor() {
    await page.waitForSelector("#cinematicDrawer:not([inert])");
    await page.waitForSelector("#cinematicHelpers");
    assert.ok(await watermark.isHidden());
    assert.equal(await shots.nth(1).getAttribute("aria-pressed"), "true");
    assert.equal(await page.inputValue("#shotScrub"), "5.75");
    assert.equal(await page.textContent("#cinematicStart"), start);
    assert.deepEqual(await dimensions(), original);
    assert.equal(await page.isChecked("#lowQuality"), false);
    assert.equal(await page.getAttribute("#live", "data-status"), "PAUSED");
  }
  await page.click("#previewShot");
  await watermark.waitFor();
  assert.equal(await page.textContent("#previewScope"), "Shot 2");
  const shotStart = new Date(Date.parse(start.split(" · ")[1]) + 4500 * 2);
  assert.equal(await page.getAttribute("#previewScope", "title"),
    "Start · " + shotStart.toISOString().replace("T", " ").replace("Z", " UTC"));
  assert.match(await page.textContent("#previewTime"), / \/ 3\.0 s$/);
  assert.ok(await page.isHidden("#cinematicHelpers"));
  assert.equal(await playhead.getAttribute("max"), "3");
  assert.equal(await page.locator("#previewCuts span").count(), 0);
  await page.click("#pausePreview");
  const paused = await position();
  await nextFrames();
  assert.equal(await position(), paused);
  await playhead.fill("1.5");
  await nextFrames();
  assert.equal(await position(), 1.5);
  assert.equal(await page.textContent("#previewScope"), "Shot 2");
  assert.equal(await page.textContent("#previewTime"), "1.5 / 3.0 s");
  await page.keyboard.press("Space");
  await page.waitForFunction(() => document.getElementById("previewScrub").valueAsNumber > 1.5);
  assert.equal(await page.getAttribute("#live", "data-status"), "PAUSED");
  await checkEditor(); // Let just this shot finish.
  await page.fill("#cinematicRate", "-1.5");
  await page.click("#previewShot");
  const reverseStart = new Date(Date.parse(start.split(" · ")[1]) - 4500 * 1.5);
  assert.equal(await page.getAttribute("#previewScope", "title"),
    "Start · " + reverseStart.toISOString().replace("T", " ").replace("Z", " UTC"));
  await page.keyboard.press("Space");
  await playhead.fill("3");
  await nextFrames();
  assert.equal(await page.innerText("#pausePreview"), "Replay");
  await page.click("#pausePreview");
  await nextFrames();
  assert.ok(await position() < 3);
  await page.click("#stopPreview");
  await checkEditor();
  await page.fill("#cinematicRate", "2");

  await page.click("#previewCinematic");
  assert.equal(await watermark.innerText(), "PREVIEW MODE");
  assert.deepEqual(await watermark.evaluate(el => {
    const style = getComputedStyle(el), rect = el.getBoundingClientRect();
    return [style.fontSize, style.color, Math.round(rect.x + rect.width / 2), Math.round(rect.y + rect.height / 2)];
  }), ["32px", "rgb(255, 0, 0)", viewport.width / 2, viewport.height / 2]);
  assert.ok(await page.isHidden("#cinematicHelpers"));
  assert.ok(await page.isChecked("#lowQuality"));
  assert.ok(Math.max(...await dimensions()) <= 480);
  assert.equal(await page.getAttribute("#previewScope", "title"), start);
  assert.match(await page.textContent("#previewTime"), / \/ 10\.5 s$/);
  assert.equal(await playhead.getAttribute("max"), "10.5");
  assert.equal(await page.locator("#previewCuts span").count(), 2);
  await page.keyboard.down("Space");
  await page.keyboard.down("Space"); // A held key must toggle only once.
  await page.keyboard.up("Space");
  assert.equal(await page.innerText("#pausePreview"), "Resume");
  for (const [seconds, number] of [[8, 3], [4.5, 2], [4.4, 1], [7.5, 3]]) {
    await playhead.fill(String(seconds));
    await nextFrames();
    assert.equal(await position(), seconds);
    assert.equal(await page.textContent("#previewScope"), "Timeline · Shot " + number + " of 3");
  }
  await page.click("#pausePreview");
  // Scrubbing during playback holds the chosen frame until release.
  const track = await playhead.boundingBox();
  await page.mouse.move(track.x + track.width * .8, track.y + track.height / 2);
  await page.mouse.down();
  await page.mouse.move(track.x + track.width * .25, track.y + track.height / 2, { steps: 5 });
  const held = await position();
  await nextFrames();
  assert.ok(held > 1 && held < 4);
  assert.equal(await position(), held);
  await page.mouse.up();
  await page.waitForFunction(t => document.getElementById("previewScrub").valueAsNumber > t, held);
  for (const shot of [1, 2, 3]) {
    await page.waitForFunction(scope => document.getElementById("previewScope").textContent === scope,
      "Timeline · Shot " + shot + " of 3");
  }
  await page.keyboard.press("Escape");
  await checkEditor();
  await page.click("#closeCinematic");
  await page.waitForSelector('#live[data-status="LIVE"]');
  assert.ok(await page.isChecked("#lowQuality"));

  await page.click("#menuBtn");
  await page.click('#mainMenu [data-open="systemButton"]');
  await page.setViewportSize({ width: 390, height: 760 });
  await open();
  assert.ok(await page.isVisible("#cinematicMapHint"));
  await page.click("#addShot");
  await page.selectOption("#shotType", "orbit");
  await page.selectOption("#shotTarget", "Earth");
  await checkStepping('[data-field="distance"]');
  await page.click("#placeCamera");
  await page.waitForSelector("#placementApply:enabled");
  assert.match(await page.textContent("#placementValue"), /units\/s/);
  await page.keyboard.press("Escape");
  await page.fill("#shotDuration", "0.5");
  await page.click("#previewCinematic");
  await watermark.waitFor();
  await page.waitForSelector("#cinematicDrawer:not([inert])");
  assert.equal(await page.inputValue("#shotTarget"), "Earth");
  assert.match(await page.textContent("#cinematicStatus"), /WebCodecs/);
  // A name can be shared across scenes. Delete only the selected copy.
  await page.click("#cinematicPresets summary");
  await page.fill("#presetName", "Opening pan");
  await page.click("#saveCamera");
  await page.locator("#presetInfo").filter({ hasText: /Saved .*Opening pan/ }).waitFor();
  await page.selectOption("#presetList", { label: "Camera · Opening pan (ISS)" });
  assert.ok(await page.isDisabled("#loadPreset"));
  page.once("dialog", dialog => dialog.accept());
  await page.click("#deletePreset");
  assert.equal(await page.locator("#presetList option:checked").textContent(), "Camera · Opening pan");
  await page.click("#loadPreset");
  assert.deepEqual(await order(), ["1 · Orbit", "2 · Orbit"]);
  await page.selectOption("#cinematicBehavior", "simple");
  assert.ok(await page.isHidden("#previewShot"));
  await page.fill("#cinematicDuration", "2");
  await page.click("#previewCinematic");
  await watermark.waitFor();
  assert.ok(await page.isHidden("#previewScope"));
  assert.match(await page.textContent("#previewTime"), / \/ 2\.0 s$/);
  await page.click("#pausePreview");
  await playhead.fill("0.75");
  await nextFrames();
  assert.equal(await position(), .75);
  await page.click("#stopPreview");
  assert.equal(await page.inputValue("#cinematicBehavior"), "simple");
  await page.click("#closeCinematic");
  await page.waitForSelector("#systemPanel");
  assert.deepEqual(errors, []);
  console.log("Advanced placement, anchors, timeline insertion and duplication, presets, preview and scaled overview passed");
} finally {
  await browser.close();
}
