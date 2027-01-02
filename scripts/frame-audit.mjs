// Run after npm run build. Capture real animation intervals with --plain,
// or save the simulator's CPU/GPU logs for the same views by default.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { preview } from "vite";

const profile = !process.argv.includes("--plain");
const scale = Number(process.env.DPR ?? 1.6);
const duration = 4800;
const directory = "screenshots/frames-" + Date.now();
mkdirSync(directory, { recursive: true });
const server = await preview({
  build: { outDir: process.env.BUILD_DIR ?? "dist" },
  preview: { host: "127.0.0.1", port: 0, open: false },
});
const url = server.resolvedUrls.local[0];
let browser;
try {
  browser = await chromium.launch({
    args: process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"]
      : ["--enable-gpu"],
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 }, deviceScaleFactor: scale,
  });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => {
    if (/Shader Error|WebGL: INVALID|GL_INVALID/.test(m.text())) errors.push(m.text());
  });
  await page.route("**/api/tle", r => r.fulfill({ path: "data/fallback.txt" }));
  await page.route(u => u.origin !== new URL(url).origin, r => r.abort());
  await page.goto(url);
  await page.waitForSelector("#loading", { state: "detached" });
  const info = await page.evaluate(() => {
    const gl = document.querySelector("#space").getContext("webgl2");
    const debug = gl.getExtension("WEBGL_debug_renderer_info");
    return {
      renderer: debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
      timers: !!gl.getExtension("EXT_disjoint_timer_query_webgl2"),
      width: gl.drawingBufferWidth, height: gl.drawingBufferHeight,
    };
  });
  console.log(directory, browser.version(), info);
  const click = selector => page.locator(selector).evaluate(el => el.click());
  if (profile) await click('[data-panel="#profiler"]');
  await page.waitForTimeout(1500);

  async function sample(name, paused = false) {
    await page.waitForTimeout(1350);
    if (profile) await click("#frameRecord");
    if (!paused) await click("#quickPlayback");
    const intervals = await page.evaluate(duration => new Promise(resolve => {
      let start, previous;
      const values = [];
      function frame(now) {
        start ??= now;
        if (previous != null) values.push(now - previous);
        previous = now;
        if (now - start < duration) requestAnimationFrame(frame);
        else resolve(values);
      }
      requestAnimationFrame(frame);
    }), duration);
    if (profile) await click("#frameRecord");
    if (!paused) await click("#quickPlayback");
    const path = directory + "/" + name;
    writeFileSync(path + ".json", JSON.stringify(intervals));
    const sorted = intervals.toSorted((a, b) => a - b);
    const p = fraction => sorted[Math.ceil(sorted.length * fraction) - 1].toFixed(2);
    const mean = intervals.reduce((a, b) => a + b) / intervals.length;
    console.log(name, intervals.length, "intervals (ms)", { mean: mean.toFixed(2), p95: p(.95), p99: p(.99), max: p(1) });
    if (profile) {
      await page.waitForFunction(() => !document.querySelector("#frameDownload").disabled);
      const download = page.waitForEvent("download");
      await click("#frameDownload");
      await (await download).saveAs(path + ".txt");
      const log = readFileSync(path + ".txt", "utf8");
      console.log(log.match(/^Stage +CPU avg.*\nTotal +.*$/m)?.[0]);
    }
    if (errors.length) throw new Error(errors.join("\n"));
  }

  for (const view of ["iss", "paused", "bird"]) {
    if (view === "bird") await click('[data-mode="bird"]');
    await page.evaluate(() => {
      document.getElementById("when").value = "2026-12-17T13:10:00";
      document.getElementById("timeForm").requestSubmit();
    });
    await sample(view, view === "paused");
  }
  for (const [mission, times] of [["apollo11", [0]], ["sts31", [0, 112450]]]) {
    await click("#menuBtn");
    await click("#exploreMissions");
    await click('#missionList button[value="' + mission + '"]');
    await click("#standardLaunch");
    await page.waitForSelector('#playReplay[aria-label="Pause"]');
    await click("#playReplay");
    for (const t of times) {
      await page.locator("#missionScrub").evaluate((el, t) => {
        el.value = t;
        el.dispatchEvent(new Event("input", { bubbles: true }));
      }, t);
      await sample(mission + "-" + t);
    }
  }
} finally {
  await browser?.close();
  server.httpServer.close();
}
