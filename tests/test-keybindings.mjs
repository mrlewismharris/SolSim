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

  const press = key => p.keyboard.press(key);
  const editor = p.locator("#keybindings");
  const pause = p.locator('[data-action="pause"]');
  const filter = p.locator("#keyFilter");
  await p.click("#keybindingsBtn");
  await editor.waitFor();
  await p.screenshot({ path: "screenshots/keybindings.png" });
  await filter.fill("pause");
  assert.equal(await p.locator("[data-action]:visible").count(), 2);
  await pause.click();
  await press("s");
  assert.match(await p.innerText("#keyStatus"), /Already used/);
  await press("Escape");
  assert.equal(await pause.innerText(), "Space");
  await pause.click();
  await press("Shift+k");
  assert.equal(await pause.innerText(), "Shift + K");
  await press("Escape");
  await editor.waitFor({ state: "hidden" });
  await p.reload();
  await p.waitForSelector("#loading", { state: "detached" });
  const title = () => p.getAttribute("#quickPlayback", "title");
  assert.match(await title(), /Pause.*Shift \+ K/);
  await press("Space");
  assert.match(await title(), /Pause/);
  await press("Shift+k");
  assert.match(await title(), /Play at/);
  await press("/");
  await press("Shift+k");
  assert.match(await title(), /Play at/);
  await press("Escape");
  await p.click("#keybindingsBtn");
  await filter.fill("solar system view");
  await p.click('[data-action="systemButton"]');
  await press("y");
  await p.click("#closeKeys");
  await press("y");
  await p.waitForSelector("#systemPanel");
  await press("y");
  await p.setViewportSize({ width: 390, height: 780 });
  await p.screenshot({ path: "screenshots/keys-small.png" });
  await p.click("#keybindingsBtn");
  await filter.fill("fps counter");
  await p.click('[data-action="fpsToggle"]');
  await press("Delete");
  await p.click("#closeKeys");
  await press("f");
  assert.equal(await p.isChecked("#fpsToggle"), false);
  await p.click("#keybindingsBtn");
  await p.click("#resetKeys");
  assert.equal(await pause.innerText(), "Space");
  await p.click("#closeKeys");
  await press("Space");
  assert.match(await title(), /Pause.*Space/);
  await press("f");
  assert.equal(await p.isChecked("#fpsToggle"), true);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
