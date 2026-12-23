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

  const panel = p.locator("#systemPanel");
  const button = p.locator("#systemButton");
  const lines = p.locator("#systemLines");
  await p.click("#quickPlayback");
  await button.click();
  await panel.waitFor();
  await p.waitForSelector("#systemLabels button:visible");
  assert.equal(await p.locator("#systemLabels button").count(), 10);
  assert.ok(await lines.isChecked());
  await p.waitForTimeout(900);
  const image = () => p.screenshot({clip:{x:250,y:100,width:560,height:420}});
  const withLines = await image();
  await lines.uncheck();
  await p.waitForTimeout(250);
  assert.ok(!withLines.equals(await image()));
  await lines.check();
  await p.mouse.move(600,410);
  await p.mouse.down();
  await p.mouse.move(780,440,{steps:4});
  await p.mouse.up();
  await p.click("#reset");
  await p.mouse.click(540,350);
  await panel.waitFor({state:"hidden", timeout:3000});
  assert.equal(await p.inputValue("#subject"), "Sun");
  await p.waitForTimeout(350);
  assert.ok(await p.isHidden("#inspect"));
  await button.click();
  await p.getByLabel("Visit Mars", {exact:true}).click();
  await panel.waitFor({state:"hidden"});
  assert.equal(await p.inputValue("#subject"),"Mars");
  const scroll = (deltaY) => p.locator("#space").dispatchEvent("wheel", {deltaY});
  for (const world of ["Mars","Earth"]) {
    if (world === "Earth") {
      await p.click("#skyBtn");
      await p.selectOption("#subject","Earth");
    }
    await scroll(6000);
    await p.waitForTimeout(650);
    assert.ok(await panel.isHidden());
    for (let i=0;i<3;i++) {
      await scroll(120);
      await p.waitForTimeout(310);
    }
    assert.ok(await panel.isHidden(), "slow scrolling should stay at the stop");
    await p.evaluate(() => {
      for (let i=0;i<4;i++)
        document.querySelector("#space").dispatchEvent(new WheelEvent("wheel",{deltaY:110}));
    });
    await panel.waitFor({timeout:3000});
    if (world === "Earth") {
      await p.waitForTimeout(300);
      await p.screenshot({path:"screenshots/solar-system.png"});
      await p.setViewportSize({width:390,height:800});
      await p.waitForTimeout(350);
      await p.screenshot({path:"screenshots/solar-system-mobile.png"});
    }
    await p.click("#exitSystem");
    assert.equal(await p.inputValue("#subject"),world);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
