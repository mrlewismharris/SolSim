import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

mkdirSync("screenshots", { recursive: true });
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: process.platform === "darwin"
    ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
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
  const ribbon = p.locator("#windowRibbon");
  const telemetry = ribbon.locator('[data-shortcut="panel:#telemetry"]');
  const checkTelemetry = async visible => {
    await ribbon.getByRole("button", { name: "Telemetry", pressed: visible }).waitFor();
    assert.equal(await p.isVisible("#telemetry"), visible);
    assert.equal(await p.isChecked('[data-panel="#telemetry"]'), visible);
  };
  assert.deepEqual(await ribbon.boundingBox(), { x: 0, y: 684, width: 1080, height: 16 });
  const first = await telemetry.boundingBox();
  const last = await ribbon.locator("button:visible").last().boundingBox();
  assert.ok(Math.abs(first.x - (1080 - last.x - last.width)) < 1);
  assert.equal(first.y, 685);
  assert.equal(first.height, 14);
  assert.equal(await telemetry.evaluate(el => getComputedStyle(el).fontSize), "12px");
  assert.equal(await telemetry.locator("strong").innerText(), "T");
  await checkTelemetry(true);
  await press("t");
  await checkTelemetry(false);
  await telemetry.click();
  await checkTelemetry(true);
  await p.click("#undo");
  await checkTelemetry(false);
  await p.click("#redo");
  await checkTelemetry(true);
  for (const [id, panel] of [["viewBtn", "#viewMenu"], ["dateBtn", "#timePanel"], ["skyBtn", "#skyPanel"]]) {
    const button = ribbon.locator('[data-shortcut="' + id + '"]');
    await button.click();
    assert.equal(await p.isVisible(panel), true);
    await button.click();
    assert.equal(await p.locator(panel).evaluate(el => el.hidden), true);
  }
  await press("h");
  assert.equal(await ribbon.isVisible(), false);
  await press("Escape");
  await press("/");
  await press("t");
  await checkTelemetry(true);
  await press("Escape");
  await p.screenshot({ path: "screenshots/window-ribbon.png" });

  await p.click("#keybindingsBtn");
  await editor.waitFor();
  await p.screenshot({ path: "screenshots/keybindings.png" });
  await filter.fill("slide");
  const nextSlide = p.locator('[data-action="lessonNext"]');
  assert.equal(await nextSlide.innerText(), "]");
  await nextSlide.click();
  await press("PageDown");
  assert.equal(await p.getAttribute("#lessonNext", "aria-keyshortcuts"), "PageDown");
  assert.match(await p.getAttribute("#lessonNext", "title"), /PageDown/);
  await p.click("#resetKeys");
  assert.equal(await p.getAttribute("#lessonNext", "aria-keyshortcuts"), "]");
  await filter.fill("pause");
  assert.equal(await p.locator("[data-action]:visible").count(), 2);
  await pause.click();
  await press("s");
  assert.match(await p.innerText("#keyStatus"), /Already used/);
  await press("Escape");
  assert.equal(await pause.innerText(), "Unbound");
  await pause.click();
  await press("Shift+k");
  assert.equal(await pause.innerText(), "Shift + K");
  await filter.fill("telemetry");
  const binding = p.locator('[data-action="panel:#telemetry"]');
  await binding.click();
  await press("e");
  assert.equal(await telemetry.locator("strong").innerText(), "e");
  await binding.click();
  await press("Shift+t");
  assert.equal(await telemetry.textContent(), "[Shift + T] Telemetry");
  await binding.click();
  await press("j");
  assert.equal(await telemetry.textContent(), "[J] Telemetry");
  await press("Escape");
  await editor.waitFor({ state: "hidden" });
  await press("s");
  const showRibbon = p.locator("#panelOptions").getByRole("checkbox", { name: "Hotkey ribbon" });
  assert.ok(await showRibbon.isChecked());
  await showRibbon.uncheck();
  assert.ok(await ribbon.isHidden());
  for (const selector of ["#ui", "#viewMenu"]) {
    const bottom = await p.locator(selector).evaluate(el => el.getBoundingClientRect().bottom);
    assert.ok(Math.abs(bottom - 700) < 1);
  }
  await p.reload();
  await p.waitForSelector("#loading", { state: "detached" });
  assert.ok(await ribbon.isHidden());
  assert.equal(await telemetry.textContent(), "[J] Telemetry");
  await press("t");
  assert.ok(await p.isVisible("#telemetry"));
  await press("j");
  assert.ok(await p.isHidden("#telemetry"));
  await press("s");
  assert.ok(!await showRibbon.isChecked());
  await p.getByRole("button", { name: "Reset Hotkey ribbon to default" }).click();
  assert.ok(await showRibbon.isChecked());
  await press("s");
  await checkTelemetry(false);
  await telemetry.click();
  await checkTelemetry(true);
  const title = () => p.getAttribute("#quickPlayback", "title");
  assert.match(await title(), /Pause.*Shift \+ K/);
  await p.focus("#quickRate");
  const speed = await p.inputValue("#quickRate");
  await press("Space");
  assert.match(await title(), /Play at/);
  assert.equal(await p.inputValue("#quickRate"), speed);
  await press("Space");
  await p.focus("#menuBtn");
  await p.keyboard.down("Space");
  await p.keyboard.down("Space");
  await p.keyboard.up("Space");
  assert.match(await title(), /Play at/);
  assert.ok(await p.isHidden("#mainMenu"));
  assert.ok(await p.locator("#menuBtn").evaluate(el => el === document.activeElement));
  await press("Space");
  assert.match(await title(), /Pause/);
  await press("Shift+k");
  assert.match(await title(), /Play at/);
  await press("/");
  await press("Space");
  assert.match(await title(), /Pause/);
  assert.equal(await p.inputValue("#globalSearch"), "");
  await press("Space");
  await press("Shift+k");
  assert.match(await title(), /Play at/);
  await press("Escape");
  await p.click("#keybindingsBtn");
  await p.focus("#closeKeys");
  await press("Space");
  assert.ok(await editor.isVisible());
  assert.match(await title(), /Pause/);
  await press("Space");
  await filter.fill("solar system view");
  await p.click('[data-action="systemButton"]');
  await press("y");
  await p.click("#closeKeys");
  await press("y");
  await p.waitForSelector("#systemPanel");
  await press("y");
  await p.setViewportSize({ width: 390, height: 780 });
  assert.deepEqual(await ribbon.boundingBox(), { x: 0, y: 764, width: 390, height: 16 });
  assert.ok(await ribbon.evaluate(el => el.scrollWidth > el.clientWidth));
  assert.ok((await telemetry.boundingBox()).x >= 0);
  await p.screenshot({ path: "screenshots/keys-small.png" });
  await p.click("#keybindingsBtn");
  await filter.fill("fps counter");
  await p.click('[data-action="fpsToggle"]');
  await press("Delete");
  await p.click("#closeKeys");
  await press("f");
  assert.equal(await p.isChecked("#fpsToggle"), false);
  const fps = ribbon.locator('[data-shortcut="fpsToggle"]');
  assert.equal(await fps.getAttribute("aria-keyshortcuts"), null);
  assert.equal(await fps.locator("strong").count(), 0);
  await fps.click();
  assert.equal(await p.isChecked("#fpsToggle"), true);
  await fps.click();
  await p.click("#keybindingsBtn");
  await p.click("#resetKeys");
  assert.equal(await pause.innerText(), "Unbound");
  assert.equal(await telemetry.locator("strong").innerText(), "T");
  await p.click("#closeKeys");
  await press("Space");
  assert.match(await title(), /Pause.*Space/);
  await press("f");
  assert.equal(await p.isChecked("#fpsToggle"), true);

  // A saved assignment wins over a newly introduced window default.
  await p.evaluate(() => localStorage.setItem("solsim-keybindings", JSON.stringify({ pause: "T" })));
  await p.reload();
  await p.waitForSelector("#loading", { state: "detached" });
  assert.equal(await telemetry.getAttribute("aria-keyshortcuts"), null);
  await press("t");
  assert.match(await title(), /Play at/);
  await checkTelemetry(true);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
