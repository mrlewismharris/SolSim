import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  await p.goto(process.env.ORBIT_URL || "http://127.0.0.1:8081");
  const map = p.locator("#map");
  await p.click("[data-mode=bird]");
  await p.check("#followISS");
  async function stamp(time) {
    await p.click("#dateBtn");
    await p.fill("#when", "2026-12-17T" + time + ":00");
    await p.click("#timeForm button");
    await p.waitForTimeout(400);
    assert.ok(
      await p.evaluate(
        () =>
          document
            .querySelector("#map canvas")
            .getContext("2d")
            .getImageData(330, 165, 1, 1).data[0] === 255,
      ),
    );
    return map.screenshot({
      path: "screenshots/follow-" + time.replace(":", "") + ".png",
    });
  }
  const a = await stamp("13:50"),
    c = await stamp("14:00");
  assert.ok(!a.equals(c));
  await p.mouse.move(700, 400);
  await p.mouse.down({ button: "middle" });
  await p.mouse.move(300, 400);
  await p.mouse.up({ button: "middle" });
  await p.waitForTimeout(400);
  assert.ok(
    !c.equals(await map.screenshot({ path: "screenshots/follow-turn.png" })),
  );
  await p.mouse.click(640, 400);
  await p.waitForSelector("#inspect");
  const card = await p.locator("#inspect").boundingBox();
  assert.ok(card.x > 640 && card.x + card.width < 1280);
  console.log(card);
  await p.reload();
  assert.ok(await p.isChecked("#followISS"));
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
