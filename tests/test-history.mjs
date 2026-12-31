import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({
  args: process.platform === "darwin"
    ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  p.on("pageerror", e => { errors.push(e.message); console.log(e.message); });
  p.setDefaultTimeout(9000);
  await p.goto(process.env.ORBIT_URL || "http://localhost:8080");
  await p.waitForSelector("#loading", { state: "detached", timeout: 60000 });
  const undo = p.locator("#undo"), redo = p.locator("#redo");
  assert.ok(await undo.isDisabled() && await redo.isDisabled());
  assert.equal(await p.inputValue("#historyLimit"), "30");
  await p.mouse.move(500, 300);
  await p.mouse.down();
  await p.mouse.move(640, 350, { steps: 8 });
  await p.mouse.up();
  await undo.click();
  assert.ok(await undo.isDisabled());
  await redo.click();
  await undo.click();
  await p.click("[data-mode=bird]");
  assert.ok(await redo.isDisabled());
  await undo.click();
  assert.ok(await p.isVisible("[data-mode=third].active"));
  await p.keyboard.press("Space");
  await p.click("#skyBtn");
  await p.selectOption("#subject", "Mars");
  await undo.click();
  assert.equal(await p.inputValue("#subject"), "ISS");
  assert.equal(await p.innerText("#live"), "PAUSED");
  await redo.click();
  assert.equal(await p.inputValue("#subject"), "Mars");
  await p.click("#menuBtn");
  await p.click("#exploreMissions");
  await p.click('#missionList button[value="apollo11"]');
  await p.click("#standardLaunch");
  await undo.click();
  assert.equal(await p.inputValue("#subject"), "Mars");
  assert.equal(await p.innerText("#live"), "PAUSED");
  // A temporary shot must leave the undone launch available for redo.
  await p.keyboard.press("p");
  await p.fill("#photoFov", "30");
  await p.keyboard.press("Escape");
  await redo.click();
  assert.equal(await p.inputValue("#subject"), "apollo11");
  assert.ok(await p.isVisible("#mission"));
  await p.keyboard.press("s");
  await p.uncheck("#animateView");
  await undo.click();
  assert.ok(await p.isChecked("#animateView"));
  await p.click("#viewBtn");
  await p.uncheck("#lowQuality");
  await p.uncheck("#rayleigh");
  await undo.click();
  assert.ok(await p.isChecked("#rayleigh"));
  await redo.click();
  assert.equal(await p.isChecked("#rayleigh"), false);
  await p.click("#viewBtn");
  await p.fill("#historyLimit", "2");
  await p.click("#closeView");
  for (const mode of ["free", "third", "free"]) await p.click('[data-mode="' + mode + '"]');
  await undo.click();
  await undo.click();
  assert.ok(await undo.isDisabled());
  await p.reload();
  assert.equal(await p.inputValue("#historyLimit"), "2");
  assert.ok(await undo.isDisabled() && await redo.isDisabled());
  // Restore the default budget and check both directions without waiting
  // for a render frame between clicks.
  const counts = await p.evaluate(async () => {
    const click = id => document.getElementById(id).click();
    click("restore");
    for (let i = 0; i < 32; i++) {
      await Promise.resolve();
      click("pause");
    }
    const drain = id => {
      let n = 0;
      while (!document.getElementById(id).disabled && n < 40) {
        click(id);
        n++;
      }
      return n;
    };
    return [drain("undo"), drain("redo")];
  });
  assert.deepEqual(counts, [30, 30]);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
