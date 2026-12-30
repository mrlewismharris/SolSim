import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";
import { gunzipSync } from "node:zlib";
import { readFileSync, mkdirSync } from "node:fs";

mkdirSync("screenshots", { recursive: true });
const server = await preview({ preview: { port: 0 } });
const browser = await chromium.launch({
  args: process.platform === "darwin"
    ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 650 } });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on("pageerror", (error) => {
    errors.push(error.message);
    console.error(error.stack);
  });
  page.on("console", (msg) => {
    if (/Shader Error|INVALID_OPERATION/.test(msg.text())) errors.push(msg.text());
  });
  await page.route("https://**/*", (r) => r.abort());
  await page.route("**/api/**", (r) => r.fulfill({ status: 404 }));
  await page.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  await page.route("**/api/satellites", (r) =>
    r.fulfill({ body: gunzipSync(readFileSync("data/satellites.tle.gz")) }),
  );
  await page.addInitScript(() => localStorage.setItem("orbit-panels", JSON.stringify({ lowQuality: true })));
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForSelector("#loading", { state: "detached" });
  const click = (selector) =>
    page
      .locator(selector)
      .first()
      .evaluate((el) => el.click());
  const stage = (name) =>
    page.waitForFunction((name) => document.getElementById("flightStage").textContent === name, name);
  const event = (name) => click('[data-event="' + name + '"]');
  const query = async (text) => {
    await click("#globalSearch");
    await page.fill("#globalSearch", text);
  };
  await query("Starship Flight 16");
  await page.waitForSelector('[aria-label="Go to Starlink Group 31-3"]');
  await click("#menuBtn");
  await click("#exploreMissions");
  await page.fill("#missionQuery", "Starship");
  assert.equal(await page.locator("#missionList button").count(), 1);
  await page.waitForFunction(() => document.getElementById("missionPicture").naturalWidth > 0);
  await click("#guidedLaunch");
  await page.waitForSelector("#eventGuide");
  await click("#playReplay");
  assert.equal(await page.locator("#starlinkPayload option").count(), 24);
  assert.ok(await page.isChecked("#autoBroadcast"));
  assert.ok(await page.isVisible("#flight16Replay"));
  assert.equal(await page.locator("#flight16Player iframe").count(), 0);
  const engines = (lower, upper) =>
    page.waitForFunction(
      ([lower, upper]) => {
        const display = document.getElementById("engineStatus");
        return (
          display.offsetWidth &&
          [lower, upper].every((expected, i) => {
            const card = display.children[i];
            return (
              card.querySelectorAll("circle.lit").length === expected &&
              Number(card.querySelector("span").textContent) === expected
            );
          })
        );
      },
      [lower, upper],
    );
  await event("lift");
  await engines(33, 0);
  await page.setViewportSize({ width: 1290, height: 800 });
  await page.waitForFunction(() => {
    const hud = document.getElementById("engineStatus").getBoundingClientRect();
    const map = document.getElementById("map").getBoundingClientRect();
    return map.width > 0 && hud.bottom < map.top && hud.top > 0;
  });
  await page.setViewportSize({ width: 960, height: 650 });
  await page.waitForFunction(() => document.getElementById("broadcastCamera").value === "pad");
  // At tablet widths the timeline and guide share the side drawer.
  await page.waitForSelector("#ui[data-shared-guide]");
  await page.click("#guideStart");
  assert.ok(await page.isHidden("#guide"));
  await page.selectOption("#broadcastCamera", "aerial");
  await page.waitForFunction(() => !document.getElementById("autoBroadcast").checked);
  assert.equal(await page.inputValue("#broadcastCamera"), "aerial");
  await click("#autoBroadcast");
  assert.ok(await page.isVisible("#rocketLinks"));
  assert.ok(await page.isHidden("#starlinkWeb"));
  await click("#rocketLinks");
  await page.waitForSelector("#starlinkWeb");
  assert.ok(
    await page.locator("#starlinkWeb").evaluate(
      (el) =>
        el
          .getContext("2d")
          .getImageData(0, 0, el.width, el.height)
          .data.filter((value, i) => i % 4 === 3 && value).length > 150,
    ),
  );
  await click("#rocketLinks");
  await page.waitForSelector("#starlinkWeb", { state: "hidden" });
  // Keep CI offline. Verify the guide owns the clock and unloads the embed.
  await page.evaluate(() => {
    window.YT = {
      Player: class {
        constructor(node, { videoId, playerVars, events }) {
          this.frame = document.createElement("iframe");
          node.replaceWith(this.frame);
          this.cueVideoById(videoId, playerVars.start);
          queueMicrotask(() => events.onReady({ target: this }));
        }
        cueVideoById(id, t) {
          this.frame.dataset.video = id;
          this.seekTo(t);
        }
        getCurrentTime() {
          return this.time;
        }
        seekTo(t) {
          this.time = t;
          this.frame.dataset.seconds = t;
        }
        mute() {
          this.frame.dataset.muted = "yes";
        }
        pauseVideo() {
          this.frame.dataset.playing = "no";
        }
        playVideo() {
          this.frame.dataset.playing = "yes";
        }
        destroy() {
          this.frame.remove();
          window.playerDestroyed = true;
        }
      },
    };
  });
  await page.click("#guideStart");
  await page.click("#flight16Watch");
  const player = page.locator("#flight16Player iframe");
  await page.waitForFunction(
    () => document.querySelector("#flight16Player iframe")?.dataset.playing === "no",
  );
  assert.equal(await player.getAttribute("data-video"), "sZ1Q-9AcoAs");
  assert.equal(await player.getAttribute("data-muted"), "yes");
  assert.equal(await player.getAttribute("data-seconds"), "3109");
  const scrub = (seconds) =>
    page.locator("#missionScrub").evaluate((el, time) => {
      el.value = time;
      el.dispatchEvent(new Event("input"));
    }, seconds);
  const camera = (id) =>
    page.waitForFunction((id) => document.getElementById("broadcastCamera").value === id, id);
  // Pause within the same browser task. A software-rendered frame can
  // take longer than the entire four-second lead-in to the separation.
  const pauseAtStart = (selector) =>
    page.locator(selector).evaluate((button) => {
      button.click();
      document.getElementById("playReplay").click();
    });
  await pauseAtStart("#watchStaging");
  await camera("ring");
  await scrub(145);
  await camera("skirt");
  await engines(5, 6);
  await scrub(368);
  await camera("engines");
  await engines(12, 6);
  const key = page.locator("#engineStatus .engineKey");
  assert.ok(await key.isVisible());
  assert.deepEqual(await key.locator("span").allInnerTexts(), ["Throttle", "Fuel remaining"]);
  const cards = page.locator("#engineStatus [data-stage]");
  for (const text of await cards.allInnerTexts()) assert.doesNotMatch(text, /throttle|fuel|%/i);
  const levels = () => cards.locator(".engineGauge").evaluateAll(
    (bars) => bars.map((bar) => bar.style.getPropertyValue("--level")),
  );
  const burn = await levels();
  assert.equal(burn.length, 4);
  for (const value of burn) assert.match(value, /^\d+%$/);
  const tip = page.locator('#engineStatus [role="tooltip"]');
  const hoverReading = async (group, gauge) => {
    const card = page.locator(`#engineStatus [data-stage="${group}"]`);
    await card.locator(`.engineGauge.${gauge}`).hover();
    await tip.waitFor({ state: "visible" });
    const box = await tip.boundingBox();
    const target = await card.boundingBox();
    const panel = await page.locator("#engineStatus").boundingBox();
    const ui = await page.locator("#ui").boundingBox();
    const margin = box.width / 2 + 4;
    const centre = Math.max(ui.x + margin, Math.min(target.x + target.width / 2, ui.x + ui.width - margin));
    assert.ok(box.y + box.height < panel.y, `${group} ${gauge} tooltip clears the engine panel`);
    assert.ok(Math.abs(box.x + box.width / 2 - centre) < 1, `${gauge} tooltip aligns with ${group}`);
    return tip.innerText();
  };
  assert.match(await hoverReading("booster", "throttle"), /Throttle.*100(?:\.0+)?%/is);
  const fuel = await hoverReading("booster", "fuel");
  assert.match(fuel, /Fuel remaining.*1\.\d+%/is);
  // Keep the pointer still across a seek. The bar has a 1% minimum width,
  // but the tooltip should follow the actual fraction left in the booster.
  await scrub(376);
  await engines(5, 6);
  assert.notDeepEqual(await levels(), burn);
  assert.match(await tip.innerText(), /Fuel remaining.*0\.\d+%/is);
  await scrub(368);
  await engines(12, 6);
  assert.deepEqual(await levels(), burn);
  assert.equal(await tip.innerText(), fuel);
  assert.match(await hoverReading("ship", "throttle"), /Throttle.*%/is);
  assert.match(await hoverReading("ship", "fuel"), /Fuel remaining.*%/is);
  await page.mouse.move(0, 0);
  await tip.waitFor({ state: "hidden" });
  await event("touch");
  await stage("Booster 23");
  assert.ok(await page.isChecked("#followBooster"));
  // Booster 23 is already selected before the event. Wait for the camera
  // change that identifies the first frame at the catch.
  await camera("catch");
  await page.waitForFunction(
    () => document.querySelector("#flight16Player iframe")?.dataset.seconds === "3499",
  );
  await scrub(1548);
  await camera("deck");
  await engines(0, 1);
  await event("deploy");
  await engines(0, 0);
  await stage("STARLINK-40106");
  await page.click("#guideStart");
  await page.selectOption("#starlinkPayload", "799501858");
  await stage("Ship 43");
  await pauseAtStart("#payloadRelease");
  await camera("bay");
  // The slider now exposes the milliseconds between the two clicks.
  const releaseTime = Number(await page.inputValue("#missionScrub"));
  assert.ok(releaseTime >= 4506 && releaseTime < 4506.05, "Four-second release lead-in");
  await scrub(4510);
  await camera("slot");
  await scrub(4514);
  await camera("sat");
  await scrub(4585);
  await stage("STARLINK-40159");
  assert.match(await page.innerText("#flightNote"), /24 \/ 24/);
  await page.screenshot({ path: "screenshots/flight16-payload.jpg" });
  await event("train");
  await stage("In orbit");
  await page.click("#guideStart");
  await event("heating");
  await stage("Ship 43");
  await page.waitForFunction(
    () => document.querySelector("#flight16Player iframe")?.dataset.video === "gF_CCoCEYy8",
  );
  assert.equal(await page.inputValue("#broadcastCamera"), "flap");
  await page.screenshot({ path: "screenshots/flight16-entry.jpg" });
  await event("shipCatch");
  await stage("Ship 43");
  assert.ok(await page.isChecked("#followShip"));
  await camera("padCatch");
  await engines(0, 0);
  await click("#guideClose");
  assert.ok(await page.evaluate(() => window.playerDestroyed));
  assert.equal(await player.count(), 0);
  await event("catalogue");
  await stage("In orbit");
  assert.match(await page.innerText("#flightNote"), /24 catalogue/);
  await query("40107");
  await click('[aria-label="Replay launch of STARLINK-40107"]');
  assert.equal(await page.inputValue("#starlinkPayload"), "799501836");
  await query("30106");
  await click('[aria-label="Replay launch of STARLINK-30106"]');
  assert.equal(await page.locator("#starlinkPayload option").count(), 21);
  assert.equal(await page.inputValue("#starlinkPayload"), "56288");
  await event("lift");
  await engines(9, 0);
  if (!(await page.isChecked("#autoBroadcast"))) await click("#autoBroadcast");
  await scrub(380);
  await camera("fins");
  await engines(3, 1);
  await scrub(505);
  await camera("deck");
  await engines(1, 1);
  assert.ok(await page.isHidden("#followShip"));
  assert.ok(await page.isHidden("#rocketLinks"));
  assert.ok(await page.isHidden("#watchStaging"));
  assert.ok(await page.isVisible("#broadcastControls"));
  assert.ok(await page.isHidden("#flight16Replay"));
  assert.deepEqual(errors, []);
  console.log(
    "Mission browser, guided launch, vehicle and payload selection, deployment, catches and Falcon 9 switch passed",
  );
} finally {
  await browser.close();
  server.httpServer.close();
}
