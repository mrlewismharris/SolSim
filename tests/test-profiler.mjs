import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright";
import { preview } from "vite";

mkdirSync("screenshots", { recursive: true });
const server = await preview({ preview: { host: "127.0.0.1", port: 4175 } });
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: process.platform === "darwin"
    ? ["--use-angle=metal", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 720 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (/GL_INVALID|INVALID_OPERATION|Shader Error/.test(m.text())) errors.push(m.text());
  });
  await page.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  await page.route("https://**/*", r => r.abort());
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForSelector("#loading", { state: "detached" });
  const fps = page.locator("#fpsToggle");
  const profiler = page.locator('[data-panel="#profiler"]');
  await page.locator("#globalSearch").press("h");
  assert.ok(await page.isVisible("#globalSearch"));
  await page.locator("#globalSearch").press("f");
  assert.equal(await page.isVisible("#fps"), false);
  await page.keyboard.press("Escape");
  await page.locator("#globalSearch").blur();
  await page.keyboard.press("f");
  assert.ok(await page.isVisible("#fps"));
  assert.equal(await page.isVisible("#viewMenu"), false);
  await page.keyboard.press("s");
  assert.ok(await fps.isChecked());
  await page.keyboard.press("f");
  assert.equal(await page.isVisible("#fps"), false);
  assert.equal(await fps.isChecked(), false);
  assert.equal(await profiler.isChecked(), false);
  await fps.check();
  await page.waitForFunction(() =>
    /[0-9]/.test(document.querySelector("#fps").textContent),
  );
  assert.equal(await page.isVisible("#profiler"), false);
  await profiler.check();
  await page.keyboard.press("s");
  await page.waitForFunction(() => window.solSimProfile?.frames > 0);
  await page.keyboard.press("h");
  assert.ok(await page.isVisible("#space"));
  for (const selector of ["#fps", "#profiler", "#zoom", "nav", ".shade", "#globalSearch"])
    assert.ok(await page.isHidden(selector));
  await page.mouse.move(480, 360);
  await page.mouse.wheel(0, -300);
  await page.waitForFunction(() => parseFloat(document.querySelector("#factor").value) > 1);
  await page.keyboard.press("h");
  assert.ok(await page.isVisible("#fps"));
  assert.ok(await page.isVisible("#profiler"));
  await page.click("#reset");
  const { result, first } = await page.evaluate(() => ({
    result: window.solSimProfile,
    first: document.querySelector("#frameRows td").textContent,
  }));
  assert.ok(result.stages.some((s) => s.name === "Earth & clouds"));
  assert.equal(await page.locator("#frameRows tr").count(), 8);
  assert.equal(first, result.stages[0].name);
  const box = await page.locator("#profiler").boundingBox();
  assert.ok(box.x + box.width <= (await page.locator("#zoom").boundingBox()).x);
  await page.screenshot({ path: "screenshots/profiler.png" });
  assert.ok(result.framePeakMs >= result.frameMs);
  assert.ok(result.cpuPeakMs >= result.cpuMs);
  const gpu = await page.evaluate(() => !!document.querySelector("#space")
    .getContext("webgl2").getExtension("EXT_disjoint_timer_query_webgl2"));
  if (gpu) {
    await page.waitForFunction(() =>
      window.solSimProfile.gpuSamples && window.solSimProfile.gpuPassSamples);
    const stats = await page.evaluate(() => window.solSimProfile);
    assert.ok(stats.gpuPeakMs >= stats.gpuMs && stats.gpuMs !== null);
    const earth = stats.stages.find(s => s.name === "Earth & clouds");
    assert.ok(earth.gpuSamples && earth.gpuPeakMs >= earth.gpuMs);
  }
  const record = page.locator("#frameRecord");
  const save = page.locator("#frameDownload");
  const readLog = async () => {
    const event = page.waitForEvent("download");
    await save.click();
    const file = await event;
    assert.match(file.suggestedFilename(), /^solsim-frames-.*\.txt$/);
    const log = readFileSync(await file.path(), "utf8");
    assert.doesNotMatch(log, /NaN|undefined|Infinity|\(pending\)/);
    const count = Number(log.match(/Recorded (\d+) frames/)[1]);
    const frames = log.match(/^#\d+  \+.*$/gm);
    assert.ok(count > 0);
    assert.equal(frames.length, count);
    assert.equal(log.match(/^Frame setup\s+/gm).length, count + 1); // plus summary
    return log;
  };
  assert.ok(await save.isDisabled());
  await record.click();
  await page.waitForFunction(() => parseInt(document.querySelector("#frameCount").textContent) >= 5);
  assert.ok(await save.isDisabled());
  await page.keyboard.press("f");
  await page.keyboard.press("f");
  assert.equal(await record.textContent(), "Stop");
  await page.locator("#systemButton").evaluate(el => el.click());
  await page.waitForFunction(() => window.solSimProfile.stages.some(s => s.name === "System labels"));
  await record.click();
  const log = await readLog();
  assert.match(log, /p95 .*p99 .*max /);
  assert.match(log, /Slowest intervals/);
  assert.match(log, /\| ISS \|/);
  assert.match(log, /\| Solar system \| overview/);
  assert.match(log, /Render \d+x\d+/);
  assert.match(log, /Earth & clouds\s+[\d.]+\s+[-\d.]+\s+1\s+2\s+0\s+0/);
  const filtered = await page.evaluate(() => !!document.querySelector("#space")
    .getContext("webgl2").getExtension("EXT_color_buffer_float"));
  if (filtered) assert.match(log, /Clouds & shadows\s+[\d.]+\s+[-\d.]+\s+1\s+2\s+0\s+0/);
  assert.match(log, /FXAA \+ bloom\s+[\d.]+\s+[-\d.]+\s+1\s+1\s+0\s+0/);
  assert.doesNotMatch(log, /Track layout/);
  assert.match(log, /Presentation/);
  if (gpu) {
    assert.match(log, /GPU [\d.]+ \(frame\)/);
    assert.match(log, /GPU - \(passes\)/);
  }

  if (filtered) {
    await page.locator("#systemButton").evaluate(el => el.click());
    await page.locator("#quickPlayback").evaluate(el => el.click());
    // Wait for a settled interval after pausing, including any pending
    // texture uploads. No new cloud draw should be needed without a change.
    await page.waitForFunction(() =>
      window.solSimProfile.stages.some(s => s.name === "Earth & clouds") &&
      !window.solSimProfile.stages.some(s => s.name === "Clouds & shadows"));
    const firstCell = await page.locator("#frameRows td").first().elementHandle();
    await record.click();
    await page.waitForFunction(() => parseInt(document.querySelector("#frameCount").textContent) >= 5);
    await page.locator("#cloudShadows").evaluate(el => el.click());
    await page.waitForFunction(() =>
      window.solSimProfile.stages.some(s => s.name === "Clouds & shadows"));
    await record.click();
    const paused = await readLog();
    const draws = paused.match(/^Clouds & shadows\s+[\d.]+\s+[-\d.]+\s+1\s+2\s+0\s+0$/gm);
    assert.equal(draws?.length, 1, "refresh the cached cloud pass once for a settings change");
    assert.ok(await firstCell.evaluate(cell => cell.isConnected), "reuse live profiler cells");
  }

  await page.addInitScript(() => {
    const proto = WebGL2RenderingContext.prototype;
    const getExtension = proto.getExtension;
    proto.getExtension = function (name) {
      return name === "EXT_disjoint_timer_query_webgl2" || name === "EXT_color_buffer_float"
        ? null
        : getExtension.call(this, name);
    };
  });
  await page.reload();
  await page.waitForSelector("#profiler");
  assert.ok(await page.isVisible("#fps"));
  await page.keyboard.press("s");
  await fps.uncheck();
  await page.waitForFunction(() => window.solSimProfile?.frames > 0);
  assert.match(await page.innerText("#frameNote"), /unavailable/);
  assert.ok(
    await page.evaluate(() =>
      window.solSimProfile.gpuMs === null && window.solSimProfile.gpuPeakMs === null &&
      window.solSimProfile.stages.every(s => s.gpuMs === null && s.gpuPeakMs === null),
    ),
  );
  assert.equal(await page.isVisible("#fps"), false);
  await page.keyboard.press("s");
  await record.click();
  await page.waitForFunction(() => parseInt(document.querySelector("#frameCount").textContent) > 0);
  await page.keyboard.press("r");
  assert.ok(await page.isHidden("#profiler"));
  await page.keyboard.press("r");
  const fallback = await readLog();
  assert.match(fallback, /interrupted/);
  assert.match(fallback, /GPU - \(unavailable\)/);
  assert.match(fallback, /Earth & clouds/);
  assert.doesNotMatch(fallback, /Clouds & shadows/);
  await page.keyboard.press("s");
  await page.click("#restore");
  assert.equal(await page.isVisible("#profiler"), false);
  assert.equal(await page.evaluate(() => window.solSimProfile), undefined);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.httpServer.close();
}
