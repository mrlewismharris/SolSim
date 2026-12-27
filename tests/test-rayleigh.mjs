import assert from "node:assert/strict";
import { chromium } from "playwright";
import { PNG } from "pngjs";
import { createServer } from "vite";

const server = await createServer({ server: { host: "127.0.0.1", watch: null } });
await server.listen();
const browser = await chromium.launch({
  args: process.platform === "darwin"
    ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 576, height: 360 } });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => {
    if (/GL_INVALID|Shader Error|THREE.WebGLState/.test(m.text())) errors.push(m.text());
  });
  await page.addInitScript(() => localStorage.setItem("orbit-panels", JSON.stringify({
    lowQuality: false, animateView: false, aurora: false, lightning: false,
    lowCloud: false, midCloud: false, highCloud: false,
  })));
  await page.route("https://**", r => r.abort());
  for (const path of ["**/api/tle", "**/api/satellites"])
    await page.route(path, r => r.fulfill({ path: "data/fallback.txt" }));
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForSelector("#loading", { state: "detached", timeout: 60000 });

  async function target(body, name) {
    await page.evaluate(([body, name]) => {
      const select = (id, value) => {
        const input = document.getElementById(id);
        input.value = value;
        input.dispatchEvent(new Event("change", { bubbles: true }));
      };
      if (body) select("subject", body);
      document.querySelector("[data-mode=ground]").click();
      if (!body) {
        document.getElementById("location").click();
        document.getElementById("lat").value = 35;
        document.getElementById("lon").value = -100;
        document.getElementById("coords").requestSubmit();
      }
      select("object", name);
      document.getElementById("goto").click();
      document.body.classList.add("ui-hidden");
    }, [body, name]);
    await page.waitForFunction(name =>
      document.getElementById("visibility").textContent.startsWith("Tracking " + name), name);
  }

  // Sample inside the disc, away from the stars and the antialiased limb.
  async function frame(utc, toggle) {
    await page.evaluate(async ([utc, toggle]) => {
      if (utc) {
        document.getElementById("when").value = utc;
        document.getElementById("timeForm").requestSubmit();
      }
      if (toggle) document.getElementById(toggle).click();
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    }, [utc, toggle]);
    const img = PNG.sync.read(await page.screenshot({ clip: { x: 224, y: 116, width: 128, height: 128 } }));
    assert.deepEqual(errors, []);
    function mean(dy) {
      const rgb = [0, 0, 0];
      for (let y = 48 + dy; y < 80 + dy; y++)
        for (let x = 48; x < 80; x++)
          for (let c = 0; c < 3; c++) rgb[c] += img.data[4 * (y * img.width + x) + c] / 1024;
      return rgb;
    }
    return { center: mean(0), top: mean(-44), bottom: mean(44) };
  }
  async function center(utc, toggle) {
    return (await frame(utc, toggle)).center;
  }
  const warm = ([r, g, b]) => r > 35 && r > 1.6 * g && g > 1.5 * b;
  const neutral = ([r, g, b]) => b > 80 && Math.abs(r - g) < 25;

  await target(null, "Moon");
  const peak = "2025-03-14T06:59:00";
  assert.ok(warm(await center(peak)), "copper Moon at totality, high above the horizon");
  assert.ok(neutral(await center(null, "lowQuality")), "low quality bypasses the shadow");
  assert.ok(warm(await center(null, "lowQuality")), "restoring quality restores the eclipse");
  const partial = await frame("2025-03-14T05:40:00");
  assert.ok(partial.top[2] > partial.bottom[2] + 60, "shadow crosses only part of the disc");
  assert.ok(neutral(await center("2025-03-16T07:30:00")), "ordinary high Moon");
  assert.ok(warm(await center("2025-03-16T02:42:00")), "ordinary moonrise");
  assert.ok(neutral(await center(null, "clearEarth")), "see-through removes the local atmosphere");

  await target(null, "Jupiter");
  assert.ok(warm(await center("2025-03-14T06:45:00")), "planet near Earth's horizon");
  await target("Jupiter", "Io");
  assert.ok(warm(await center("2025-03-14T00:28:00")), "Io in Jupiter's shadow");
  const normal = await center(null, "rayleigh");
  assert.ok(normal[1] > 110 && !warm(normal), "manual override on another world");
  assert.ok(warm(await center("2025-03-14T09:17:00", "rayleigh")), "Io near Jupiter's horizon");
  await target("Moon", "Earth");
  const airless = await center("2025-03-29T10:00:00");
  const without = await center(null, "rayleigh");
  assert.ok(Math.max(...airless) > 50 && airless.every((v, i) => Math.abs(v - without[i]) < 2),
    "no local scattering when viewing Earth from the Moon");
  console.log("Rayleigh scattering, eclipse phases, surface views and quality overrides passed");
} finally {
  await browser.close();
  await server.close();
}
