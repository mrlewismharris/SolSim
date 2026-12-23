import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { chromium } from "playwright";
import { preview } from "vite";
import {
  chapters,
  radioAt,
  speakerAt,
  archive,
} from "../src/spacecraft/apollo-guide.mjs";
import { events } from "../src/spacecraft/apollo-events.mjs";

const index = JSON.parse(readFileSync("public" + archive + "radio.json"));
assert.equal(speakerAt(index, 13), "Neil Armstrong");
assert.equal(speakerAt(index, 15), "Bruce McCandless");
assert.equal(speakerAt(index, 369940), "Buzz Aldrin");
assert.equal(speakerAt(index, 369961), "Neil Armstrong");
assert.equal(speakerAt(index, 369968), "Charlie Duke");
assert.equal(speakerAt(index, 393865), "Neil Armstrong");
assert.equal(speakerAt(index, 400), "");
assert.equal(radioAt(626000), null);
assert.match(radioAt(46004).src, /T872/);
assert.equal(chapters.at(-1).end, events.end);
for (const [i, chapter] of chapters.entries()) {
  const { start, end, media } = chapter;
  assert(start < end && (!i || start >= chapters[i - 1].end));
  if (media)
    assert(
      existsSync(
        "public" + archive + media + (media.endsWith(".mp4") ? "" : ".jpg"),
      ),
      media,
    );
  const radio = radioAt(start, chapter);
  if (radio) assert(existsSync("public" + radio.src), radio.src);
}

const server = await preview({
  preview: { host: "127.0.0.1", port: 0, open: false },
});
let browser;
try {
  browser = await chromium.launch({
    channel: process.platform === "win32" ? "msedge" : undefined,
    args: ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({
    viewport: { width: 1360, height: 850 },
    deviceScaleFactor: 0.7,
  });
  page.setDefaultTimeout(12000);
  const errors = [];
  const remoteAudio = [];
  page.on("request", (r) => {
    if (r.url().includes("media.apolloinrealtime.org"))
      remoteAudio.push(r.url());
  });
  page.on("pageerror", (err) => {
    errors.push(err.message);
    console.log(err.message);
  });
  await page.route("**/api/tle", (r) =>
    r.fulfill({ path: "data/fallback.txt" }),
  );
  await page.addInitScript(() => {
    window.tracks = [];
    const Audio = window.Audio;
    window.Audio = function (...args) {
      const track = new Audio(...args);
      window.tracks.push(track);
      return track;
    };
  });
  await page.goto(server.resolvedUrls.local[0]);
  await page.keyboard.press("/");
  await page.fill("#globalSearch", "Apollo 11");
  await page
    .getByRole("button", { name: "Go to Apollo 11", exact: true })
    .click();
  assert(await page.isHidden("#guide"));
  await page.check("#autoBroadcast");
  await page.click("#guideStart");
  const shot = (name) =>
    process.env.GUIDE_SHOTS &&
    page.screenshot({ path: ".tools/apollo/" + name + ".jpg" });
  await page.waitForFunction(
    () =>
      document.querySelector("#guideVoice").innerText.includes("Jack King") &&
      document.querySelector("#guideFilm").currentTime > 0.2,
  );
  await shot("guide");
  assert.equal(await page.inputValue("#broadcastCamera"), "press");
  await page.check("#guideInclude");
  await page.click("#playReplay");
  await page.waitForFunction(
    () =>
      document.querySelector("#guideFilm").paused &&
      window.tracks.every((t) => t.paused),
  );
  await page.selectOption("#phaseJump", "lift");
  await page.waitForFunction(
    () =>
      Math.abs(document.querySelector("#guideFilm").currentTime - 30.63) < 0.2,
  );
  assert.equal(await page.inputValue("#broadcastCamera"), "pad");
  await page.click("#playReplay");
  await page.waitForFunction(() =>
    window.tracks.some((t) => t.volume < 0.3 && !t.paused),
  );
  await page.click("#guideNext");
  await page.waitForSelector("#guideWatch");
  await shot("crowdguide");
  const seek = (t) =>
    page.locator("#missionScrub").evaluate((input, value) => {
      input.value = value;
      input.dispatchEvent(new Event("input"));
    }, t);
  // Exercise the player callbacks without making the suite depend on YouTube.
  await page.evaluate(() => {
    window.YT = {
      PlayerState: { PLAYING: 1, ENDED: 0 },
      Player: class {
        constructor(node, { events }) {
          queueMicrotask(() => events.onStateChange({ target: this, data: 1 }));
        }
        destroy() {}
      },
    };
  });
  await seek(28);
  await page.waitForFunction(
    () =>
      document.querySelector("#guideVoice").innerText.includes("Jay Foster") &&
      window.tracks.some((t) => t.volume < 0.3 && !t.paused),
  );
  await page.click("#guideNext");
  await page.waitForFunction(
    () =>
      document.querySelector("#guideTitle").textContent.includes("Houston") &&
      window.tracks.every((t) => t.volume === 1),
  );
  await seek(61.5);
  await page.waitForFunction(
    () => document.querySelector("#guideChapters").value === "3",
  );
  assert.deepEqual(remoteAudio, []);
  await page.selectOption("#guideChapters", "14");
  await page.waitForFunction(() =>
    window.tracks.some(
      (t) => t.src.endsWith("contact.mp3") && !t.paused && t.readyState >= 2,
    ),
  );
  await page.click("#guideSound");
  await page.waitForFunction(() => window.tracks.every((t) => t.paused));
  await page.click("#guideSound");
  await page.selectOption("#phaseJump", "step");
  await page.waitForFunction(
    () =>
      document.querySelector("#guideFilm").src.endsWith("step.mp4") &&
      document.querySelector("#guideFilm").currentTime >= 38,
  );
  await page.selectOption("#missionRate", "-1");
  await page.waitForFunction(() => window.tracks.every((t) => t.paused));
  await page.selectOption("#guideChapters", "18");
  await page.waitForFunction(
    () => document.querySelector("#guidePhoto").naturalWidth > 0,
  );
  await page.setViewportSize({ width: 640, height: 740 });
  await shot("smallguide");
  await page.setViewportSize({ width: 1360, height: 850 });
  await page.selectOption("#guideChapters", "29");
  await page.waitForFunction(
    () =>
      document.querySelector("#guideTitle").textContent === "Mission complete",
  );
  await page.waitForFunction(() =>
    window.tracks.some((t) => t.src.endsWith("707138.mp3") && !t.paused),
  );
  await seek(events.end - 1.5);
  await page.waitForFunction(
    () =>
      document.querySelector("#playReplay").title === "Play" &&
      window.tracks.every((t) => t.paused),
  );
  await page.click("#guideClose");
  await page.waitForFunction(() =>
    window.tracks.every((t) => t.paused && !t.hasAttribute("src")),
  );
  await page.click("#guideStart");
  await page.keyboard.press("/");
  await page.fill("#globalSearch", "Griffin-1");
  await page
    .getByRole("button", { name: "Go to Griffin-1", exact: true })
    .click();
  await page.waitForSelector("#guide", { state: "hidden" });
  assert(await page.isVisible("#guideStart"));
  await page.click("#guideStart");
  await page.waitForSelector("#guideHighlights");
  assert(await page.isVisible("#eventGuide"));
  assert(await page.isHidden("#apolloGuide"));
  assert(await page.isVisible("#broadcastControls"));
  assert(await page.getByRole("checkbox", { name: "Auto-switch to estimated broadcast cameras" }).isVisible());
  assert.deepEqual(errors, []);
  console.log(
    "Verified",
    chapters.length,
    "chapters and",
    index.calls.length,
    "radio cues",
  );
} finally {
  await browser?.close();
  await server.close();
}
