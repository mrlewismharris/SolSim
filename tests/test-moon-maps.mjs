import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

mkdirSync("screenshots", { recursive: true });
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1080, height: 700 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  await p.route("**/api/satellites", (r) =>
    r.fulfill({ body: gunzipSync(readFileSync("data/satellites.tle.gz")) }),
  );
  await p.route("https://**/*", (r) => r.abort());
  await p.goto(process.env.ORBIT_URL || "http://127.0.0.1:8081");
  await p.waitForSelector("#loading", { state: "detached" });

  await p.click("#quickPlayback");
  await p.click("#viewBtn");
  await p.uncheck("#animateView");
  await p.click("#closeView");
  for (const name of ["Europa", "Io", "Ganymede", "Callisto", "Mimas", "Enceladus", "Tethys", "Dione", "Rhea", "Titan", "Iapetus"]) {
    const url = "/planets/detail/" + name.toLowerCase() + ".jpg";
    const response = p.waitForResponse("**" + url);
    await p.keyboard.press("/");
    await p.fill("#globalSearch", name);
    await p.getByRole("button", { name: "Go to " + name, exact: true }).first().click();
    const map = await response;
    assert.ok(map.ok());
    await map.finished();
    assert.equal(await p.inputValue("#subject"), name);
    if (["Europa", "Io", "Mimas"].includes(name)) {
      await p.waitForTimeout(650);
      await p.screenshot({ path: "screenshots/moon-" + name + ".png" });
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
