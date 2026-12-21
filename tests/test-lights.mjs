import { PNG } from "pngjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("screenshots", { recursive: true });
const b = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1200, height: 750 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (/GL_INVALID|GLSL|SHADER|WebGL:/.test(m.text()))
      errors.push(m.text().slice(0, 600));
  });
  await p.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  await p.route("**/clouds.jpg", (r) => r.abort());
  await p.route("https://noaa-gfs-bdp-pds.s3.amazonaws.com/**", (r) =>
    r.abort(),
  );
  // Keep the simulated sky over LA consistently cloudy for the opacity comparison.
  const sky = new PNG({ width: 1024, height: 512 });
  sky.data.fill(185);
  for (let i = 3; i < sky.data.length; i += 4) sky.data[i] = 255;
  await p.route("**/8k_earth_clouds.avif", (r) =>
    r.fulfill({ contentType: "image/png", body: PNG.sync.write(sky) }),
  );
  await p.goto(process.env.ORBIT_URL || "http://127.0.0.1:8081");
  await p.click("#dateBtn");
  await p.fill("#when", "2026-12-15T12:33:44");
  await p.click("#timeForm button");
  await p.click("[data-mode=bird]");
  await p.addStyleTag({ content: "#ui,.shade{display:none!important}" });
  async function capture(name) {
    await p.waitForTimeout(2200);
    assert.deepEqual(errors, []);
    await p.screenshot({
      path:
        "screenshots/" + (process.argv[2] || "lights") + "-" + name + ".jpg",
      quality: 96,
    });
  }
  await capture("overcast");
  await p.evaluate(() =>
    document
      .querySelectorAll("#cloudLevels input[type=range]")
      .forEach((el) => {
        el.value = 30;
        el.dispatchEvent(new Event("input"));
      }),
  );
  await capture("thin");
  await p.evaluate(() =>
    document
      .querySelectorAll("#cloudLevels input[type=checkbox]")
      .forEach((e) => e.click()),
  );
  await capture("clear");
  await p.mouse.move(600, 375);
  await p.mouse.wheel(0, -1200);
  await capture("zoom");
  await p.evaluate(() => {
    document
      .querySelectorAll("#cloudLevels input[type=checkbox]")
      .forEach((e) => e.click());
    document.querySelector("#reset").click();
    document.querySelector("#when").value = "2026-12-16T22:14:45";
    document.querySelector("#timeForm").requestSubmit();
  });
  await capture("cloudy");
} finally {
  await b.close();
}
