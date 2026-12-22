import { mkdirSync } from "node:fs";
mkdirSync("screenshots", { recursive: true });
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { PNG } from "pngjs";
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await p.goto(process.env.ORBIT_URL || "http://127.0.0.1:8080");
  await p.waitForSelector("#loading", { state: "detached", timeout: 20000 });
  async function snap(name) {
    await p.waitForTimeout(450);
    await p.screenshot({ path: "screenshots/" + name + ".jpg", quality: 91 });
  }
  // Stepping while paused selects the speed used when playback resumes.
  for (const [key, label] of [
    ["Space", "PAUSED"],
    [".", "PAUSED"],
    ["Space", "5×"],
    [",", "1×"],
    [",", "0.25×"],
    [",", "-1×"],
    [",", "-10×"],
    [".", "-1×"],
    [".", "0.25×"],
  ]) {
    await p.keyboard.press(key);
    const selector = label === "PAUSED" ? "#live" : "#quickRate option:checked";
    assert.equal(await p.innerText(selector), label);
  }
  await p.click("#dateBtn");
  await p.fill("#when", "2026-12-17T13:10:00");
  await p.click("#timeForm button");
  await snap("day");
  assert.equal(await p.innerText("#clock"), "13:10:00");
  // Move from the initial 32° offset to a nearly head-on view of the station.
  await p.mouse.move(755, 180);
  await p.mouse.down();
  await p.mouse.move(361, 180, { steps: 6 });
  await p.mouse.up();
  await snap("orbit-right");
  for (const m of ["bird", "horizon", "free", "ground"]) {
    await p.click('[data-mode="' + m + '"]');
    if (m === "bird") await p.waitForTimeout(2700);
    await snap(m);
    await p.click("#plus");
    await p.click("#reset");
  }
  await p.click("#location");
  await p.click("#under");
  await snap("overhead");
  console.log(await p.innerText("#elevation"));
  await p.locator("#fov").fill("60.8");
  await snap("telescope");
  assert.match(await p.innerText("#elevation"), /90.00/);
  await p.click("#reset");
  await p.uncheck("#lock");
  await p.mouse.move(700, 310);
  await p.mouse.down();
  await p.mouse.move(370, 200, { steps: 4 });
  await p.mouse.up();
  await p.click("#dateBtn");
  await p.click("#back");
  await p.selectOption("#rate", "-100");
  await snap("shift");
  await p.click("#now");
  // Place Alnilam on the local meridian at 40° elevation. Check that
  // Orion's belt expands with the FOV change but the stars stay compact.
  await p.click("#reset");
  await p.click("#dateBtn");
  await p.fill("#when", "2026-12-17T00:00:00");
  await p.click("#timeForm button");
  await p.click("#location");
  await p.fill("#lat", "-51.18478");
  await p.fill("#lon", "-1.242");
  await p.click("#coords button");
  // Measure stellar positions under clear skies, independent of cloud cover.
  const clouds = p.locator('#cloudLevels input[type="checkbox"]');
  await p.keyboard.press("s");
  for (const layer of await clouds.all()) await layer.uncheck();
  await p.keyboard.press("s");
  await p.mouse.move(755, 180);
  await p.mouse.down();
  await p.mouse.move(755, 561.54, { steps: 6 });
  await p.mouse.up();
  async function checkBelt(name, positions) {
    await snap(name);
    const { data, width } = PNG.sync.read(await p.screenshot());
    for (const [x, y] of positions) {
      let bright = 0;
      for (let j = y - 6; j <= y + 6; j++)
        for (let i = x - 6; i <= x + 6; i++)
          if (data[4 * (j * width + i) + 2] > 130) bright++;
      assert.ok(
        bright > 0 && bright < 30,
        `${name}: expected a compact star near ${x},${y}`,
      );
    }
  }
  await checkBelt("orion", [
    [623, 415],
    [640, 400],
    [659, 388],
  ]);
  await p.locator("#fov").fill("27.7");
  await checkBelt("belt", [
    [433, 579],
    [640, 400],
    [864, 253],
  ]);
  await p.keyboard.press("s");
  for (const layer of await clouds.all()) await layer.check();
  await p.keyboard.press("s");
  await p.click("#live");
  await p.click('[data-mode="third"]');
  await p.setViewportSize({ width: 390, height: 844 });
  await snap("mobile");
  // Freeze the orbit elements so this sunrise remains repeatable after
  // the live feed advances. Sample the central modules in the same view.
  await p.route("**/api/tle", (route) =>
    route.fulfill({ path: "data/fallback.txt" }),
  );
  await p.setViewportSize({ width: 1280, height: 800 });
  await p.reload();
  await p.waitForSelector("#loading", { state: "detached" });
  async function stationBrightness(seconds) {
    await p.click("#dateBtn");
    await p.fill("#when", "2026-12-17T00:14:" + seconds);
    await p.click("#timeForm button");
    await p.waitForTimeout(350);
    const { data } = PNG.sync.read(
      await p.screenshot({
        clip: { x: 530, y: 370, width: 225, height: 70 },
      }),
    );
    let red = 0;
    for (let i = 0; i < data.length; i += 4) red += data[i];
    return red / (data.length / 4);
  }
  const dark = await stationBrightness(24);
  const partial = await stationBrightness(31);
  const lit = await stationBrightness(41);
  assert.ok(
    dark < 12 && partial > dark + 10 && lit > partial + 4,
    `Expected eclipse, partial light and sunrise. Measured ${dark}, ${partial}, ${lit}`,
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
