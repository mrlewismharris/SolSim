import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { chromium } from "playwright";
import { preview } from "vite";
import {
  chapters,
  countdownSpeakerAt,
  countdownSubtitleAt,
  radioAt,
  radioChannelAt,
  radioVoicesAt,
  archive,
} from "../src/spacecraft/apollo-guide.mjs";
import { events } from "../src/spacecraft/apollo-events.mjs";
import { driveDurations, events as griffin, griffin1 } from "../src/spacecraft/griffin-events.mjs";

const index = JSON.parse(readFileSync("public" + archive + "radio.json"));
const subtitles = JSON.parse(readFileSync("public" + archive + "subtitles.json"));
assert.equal(Object.keys(subtitles).length, index.calls.length);
assert.match(countdownSubtitleAt(33), /liftoff/i);
assert.equal(countdownSubtitleAt(40), "");
assert.equal(countdownSpeakerAt(1), "Jack King");
assert.equal(countdownSpeakerAt(3), "");
assert.equal(countdownSpeakerAt(35), "Jack King");
assert.equal(countdownSpeakerAt(40), "");
const recordingAt = (t) =>
  radioAt(t, chapters.find((c) => c.start <= t && t < c.end));
for (const [i, [start, duration, who, channel]] of index.calls.entries()) {
  assert(i === 0 || index.calls[i - 1][0] <= start);
  assert(duration > 0 && index.names[who]);
  const key = start in subtitles ? start : start + "/" + who;
  const text = subtitles[key];
  assert(text, "Missing subtitle at " + start);
  const recording = recordingAt(start);
  assert(recording, "Cue without audio at " + start);
  const end = Number((start + duration).toFixed(3));
  assert.equal(recordingAt(end - 0.001)?.src, recording.src);
  const speakerAt = (t) =>
    radioVoicesAt(index, t, subtitles).find((v) => v.speaker === index.names[who]);
  assert.equal(speakerAt(start)?.channel, channel ?? radioChannelAt(start));
  const pages = typeof text === "string" ? [[0, text]] : text;
  assert.equal(pages[0][0], 0);
  let previous = -1;
  for (const [offset, line] of pages) {
    assert(offset > previous && offset < duration, "Invalid timing at " + start);
    assert(line.length > 0 && line.length <= 54);
    const seekTime = Number((start + offset).toFixed(3));
    assert.equal(speakerAt(seekTime)?.subtitle, line);
    previous = offset;
  }
  assert.equal(speakerAt(end - 0.001)?.subtitle, pages.at(-1)[1]);
}
const voicesAt = (t) => radioVoicesAt(index, t, subtitles);
const namesAt = (t) => voicesAt(t).map((v) => v.speaker);
const lineAt = (t) => voicesAt(t)[0]?.subtitle;
assert.match(lineAt(109825), /Goldstone/);
assert.equal(lineAt(369527), "Go, Retro.");
assert.match(lineAt(369963), /The Eagle has landed/);
assert.match(lineAt(369966), /Roger, Tranquility/);
assert.match(lineAt(369973), /Thanks a lot/);
assert.equal(lineAt(369974), undefined);
assert.match(lineAt(369744.5), /1201/);
assert.match(lineAt(369745.4), /1201/);
assert.equal(lineAt(369860), undefined);
assert.equal(lineAt(369861.5), "13 forward.");
assert.equal(lineAt(369868.4), "5½ down.");
assert.match(lineAt(393865), /one small step/);
assert.equal(lineAt(393868), undefined);
assert.match(lineAt(393870), /one giant leap/);
assert.match(lineAt(703096), /Splashdown/);
for (const [t, speaker, channel = "CAPCOM"] of [
  [14, "Neil Armstrong"],
  [14.8, ""],
  [16, "Bruce McCandless"],
  [400, ""],
  [109825, "Bruce McCandless", "Tracking network"],
  [111533, "Charlie Duke", "Tracking network"],
  [362396, ""], // Static on the local recording.
  [369527, "Gene Kranz", "Flight loop"],
  [369530, "Neil Armstrong"],
  [369744.5, "Buzz Aldrin"],
  [369745.4, "Neil Armstrong"],
  [369746.3, "Charlie Duke"],
  [369747.6, "Gene Kranz", "Flight loop"],
  [369748.45, "Steve Bales", "Flight loop"],
  [369939.5, "Buzz Aldrin"],
  [369941, ""],
  [369963, "Neil Armstrong"],
  [369968, "Charlie Duke"],
  [393865, "Neil Armstrong"],
  [393868, ""],
  [394999, ""],
  [395001, "Buzz Aldrin"],
  [396577, "Michael Collins"],
  [396580, "Bruce McCandless"],
  [396585, "Michael Collins"],
  [396990, "Bruce McCandless"],
  [396994, "Richard Nixon", "White House"],
  [398555, "Cliff Charlesworth", "Flight loop"],
  [653262, "Chuck Lewis"],
  [702787, "Milt Windler", "Flight loop"],
  [703096, "Swim 1", "Recovery"],
  [703103, "USS Hornet", "Recovery"],
  [706861, "Photo 1", "Recovery"],
  [707140, "Apollo Control", "NASA PAO"],
]) {
  const expected = speaker ? [{ speaker, channel }] : [];
  assert.deepEqual(radioVoicesAt(index, t), expected, String(t));
}
assert.deepEqual(radioVoicesAt(undefined, 14), []);
assert.equal(radioChannelAt(400), "CAPCOM");
assert.equal(radioChannelAt(703105), "Recovery");

// The calls at seven minutes are consecutive, including the short reply.
assert.match(lineAt(423), /this is Houston/);
assert.match(lineAt(425), /GO from the ground/);
assert.match(lineAt(429), /outboard cut-off/);
assert.deepEqual(namesAt(430), []);
assert.deepEqual(namesAt(430.65), ["Neil Armstrong"]);
assert.deepEqual(namesAt(429), ["Bruce McCandless"]);
assert.deepEqual(namesAt(199190), ["Charlie Duke"]);
assert.deepEqual(namesAt(199192), []);
assert.deepEqual(namesAt(199194.8), ["Buzz Aldrin"]);
assert.deepEqual(namesAt(199195.7), []);
assert.deepEqual(namesAt(199196.6), ["Neil Armstrong"]);
assert.deepEqual(namesAt(201815), ["Charlie Duke", "Buzz Aldrin"]);
assert.deepEqual(namesAt(282473), ["Flight Director", "Michael Collins"]);
assert.deepEqual(voicesAt(282473).map((v) => v.channel), ["Flight loop", "CAPCOM"]);
assert.deepEqual(namesAt(390197), ["Buzz Aldrin", "Michael Collins"]);
assert.deepEqual(namesAt(401835.5), ["Neil Armstrong"]);
assert.deepEqual(namesAt(401836.3), ["Buzz Aldrin"]);
// The correction and the readback are separate transmissions.
assert.deepEqual(
  [96603, 96606, 96608].map((t) => [namesAt(t), lineAt(t)]),
  [
    [["Bruce McCandless"], "Minus 2.8?"],
    [["Buzz Aldrin"], "3.8."],
    [["Bruce McCandless"], "Roger. Copy minus 3.8."],
  ],
);
assert.deepEqual(namesAt(274916), ["Michael Collins"]);
assert.match(lineAt(274916), /perfect/);
assert.deepEqual(namesAt(274920), ["Neil Armstrong"]);
assert.match(lineAt(274920), /burn time/);
assert.deepEqual(
  voicesAt(369440).map((v) => [v.speaker, v.subtitle]),
  [
    ["Charlie Duke", "Eagle, Houston. You are go to continue…"],
    ["Buzz Aldrin", "Okay, Houston… ED Batts are go…"],
  ],
);
// Duke answers Flight on the internal loop, then calls Tranquility.
assert.deepEqual(
  voicesAt(375689.5).map((v) => [v.speaker, v.channel]),
  [
    ["Gene Kranz", "Flight loop"],
    ["Charlie Duke", "Flight loop"],
  ],
);
assert.deepEqual(voicesAt(375695), [
  { speaker: "Charlie Duke", channel: "CAPCOM", subtitle: "You are stay for T3." },
]);
assert.deepEqual(
  voicesAt(704393).map((v) => [v.speaker, v.channel]),
  [
    ["Apollo Control", "NASA PAO"],
    ["Photo 1", "Recovery"],
  ],
);
// The net goes back down between pickups.
assert.match(lineAt(706704), /first astronaut is in the helicopter/);
assert.match(lineAt(706771), /second astronaut is in the helicopter/);
assert.match(lineAt(706786), /net is on its way down/);
assert.match(lineAt(706823), /Third astronaut is in the net/);
assert.equal(lineAt(706877), undefined);
assert.match(radioAt(26999).src, /CH14/);
assert.match(radioAt(27000).src, /CH15/);
assert.equal(radioAt(27000).start, radioAt(26999).start);
assert.match(radioAt(350000).src, /884a_HR1U_CH15/);
assert.match(radioAt(390197).src, /T884b/);
assert.equal(radioAt(390215).start, 390165);
assert.equal(radioAt(703084).start + 187, radioAt(703085).start);
assert.match(radioAt(703132).src, /a11_1951503/);

// A short interruption must not erase either longer call on a seek.
const overlap = {
  names: ["One", "Two", "Three"],
  calls: [[1, 9, 0], [1, 4, 1], [2, 1, 2]],
};
const lines = { "1/0": [[0, "First"], [3, "Next"]], "1/1": "Second", 2: "Third" };
const read = (t) => radioVoicesAt(overlap, t, lines).map((v) => v.subtitle);
assert.deepEqual(read(2), ["First", "Second", "Third"]);
assert.deepEqual(read(4), ["Next", "Second"]);
assert.deepEqual(read(5), ["Next"]);
assert.deepEqual(read(2), ["First", "Second", "Third"]);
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
    args: process.platform === "darwin"
      ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
      : ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({
    viewport: { width: 1360, height: 850 },
    deviceScaleFactor: 0.7,
  });
  page.setDefaultTimeout(12000);
  const errors = [];
  const remoteAudio = [];
  let subtitleRequests = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/subtitles.json")) subtitleRequests++;
    if (r.url().includes("media.apolloinrealtime.org") || r.url().endsWith("a11_1951503.mp3"))
      remoteAudio.push(r.url());
  });
  page.on("pageerror", (err) => {
    errors.push(err.message);
    console.log(err.message);
  });
  await page.route("**/api/tle", (r) =>
    r.fulfill({ path: "data/fallback.txt" }),
  );
  await page.route(url => url.hostname !== "127.0.0.1", r => r.abort());
  // A transient outage of the speaker index must be recoverable via CC.
  await page.route("**/radio.json", r => r.abort(), { times: 1 });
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
  await page.waitForSelector("#loading", { state: "detached", timeout: 60000 });
  await page.keyboard.press("/");
  await page.fill("#globalSearch", "Apollo 11");
  await page
    .getByRole("button", { name: "Go to Apollo 11", exact: true })
    .click();
  assert(await page.isHidden("#guide"));
  await page.check("#autoBroadcast");
  await page.click("#guideStart");
  // Opening the panel during a replay keeps the existing countdown.
  // Explicitly replay the chapter for the first film and narration cues.
  await page.click("#guideRestart");
  assert.equal(await page.textContent("#guideProgress"), "Chapter 1 of 30");
  assert.match(await page.getAttribute("#guideNext", "title"), /Next chapter.*spectators.*T\+00:00:20/);
  const shot = (name) =>
    process.env.GUIDE_SHOTS &&
    page.screenshot({ path: ".tools/apollo/" + name + ".jpg" });
  await page.waitForFunction(
    () =>
      document.querySelector("#guideVoice").innerText.includes("Jack King") &&
      document.querySelector("#guideFilm").currentTime > 0.2,
  );
  await shot("guide");
  assert.equal(await page.getAttribute("#guideCC", "aria-pressed"), "false");
  assert(await page.isHidden("#guideSubtitles"));
  assert.equal(subtitleRequests, 0);
  assert.equal(await page.textContent("#guideChannel"), "NASA PAO");
  assert.equal(await page.inputValue("#broadcastCamera"), "press");
  // Moving the cinematic clock must leave the chapter's film and radio
  // paused at the original replay time until the editor closes.
  await page.click("#menuBtn");
  await page.click("#openCinematic");
  await page.fill("#cinematicElapsed", "T+00:20:00");
  await page.press("#cinematicElapsed", "Enter");
  await page.waitForFunction(() => document.getElementById("guideFilm").paused &&
    window.tracks.every(t => t.paused));
  await page.click("#closeCinematic");
  await page.waitForFunction(() => !document.getElementById("guideFilm").paused &&
    window.tracks.some(t => !t.paused));
  assert.equal(await page.textContent("#guideProgress"), "Chapter 1 of 30");
  await page.click("#systemButton");
  await page.waitForFunction(() => document.getElementById("guideFilm").paused &&
    window.tracks.every(t => t.paused));
  await page.click("#exitSystem");
  await page.waitForFunction(() => !document.getElementById("guideFilm").paused &&
    window.tracks.some(t => !t.paused));
  await page.check("#guideInclude");
  await page.click("#playReplay");
  await page.waitForFunction(
    () =>
      document.querySelector("#guideFilm").paused &&
      window.tracks.every((t) => t.paused),
  );
  assert.equal(await page.textContent("#guideSpeaker"), "Paused");
  await page.route("**/subtitles.json", r => r.abort(), { times: 1 });
  await page.click("#guideCC");
  assert.equal(await page.getAttribute("#guideCC", "aria-pressed"), "true");
  const seek = (t) =>
    page.locator("#missionScrub").evaluate((input, value) => {
      input.value = value;
      input.dispatchEvent(new Event("input"));
    }, t);
  const waitForSpeakers = (...names) =>
    page.waitForFunction((expected) => {
      const rows = document.querySelectorAll("#guideSpeakers span");
      return rows.length === expected.length &&
        expected.every((name, i) => rows[i].textContent === name);
    }, names);
  await seek(369963);
  await page.waitForFunction(() => document.getElementById("guideSubtitles").textContent.includes("Subtitles unavailable"));
  await page.click("#guideCC");
  await page.click("#guideCC");
  await seek(3.8);
  await waitForSpeakers("Jack King", "Neil Armstrong");
  assert.deepEqual(await page.locator("#guideSpeakers small").allTextContents(), [
    "NASA PAO", "CAPCOM",
  ]);
  await page.waitForFunction(() =>
    document.querySelector("#guideSubtitles").textContent.includes("Neil Armstrong — Roger. Clock."),
  );
  assert.match(await page.textContent("#guideSubtitles"), /Jack King — Liftoff/);
  await shot("guide-overlap");
  await seek(4.5);
  await waitForSpeakers("Jack King");
  assert.doesNotMatch(await page.textContent("#guideSubtitles"), /Armstrong/);
  await seek(199194.8);
  await waitForSpeakers("Buzz Aldrin");
  assert.match(await page.textContent("#guideSubtitles"), /loose now/);
  await seek(199195.7);
  await waitForSpeakers("Paused");
  assert.equal(await page.textContent("#guideSubtitles"), "");
  await seek(199196.6);
  await waitForSpeakers("Neil Armstrong");
  assert.match(await page.textContent("#guideSubtitles"), /Can you see that/);
  await seek(282473);
  await waitForSpeakers("Flight Director", "Michael Collins");
  const overlap = await page.textContent("#guideSubtitles");
  assert.match(overlap, /Flight Director — GNC, Flight/);
  assert.match(overlap, /Michael Collins — Oh, we're about/);
  await page.setViewportSize({ width: 390, height: 740 });
  await shot("guide-side-channel");
  assert(await page.locator("#guide").evaluate((el) => el.scrollWidth <= el.clientWidth));
  for (const el of await page.locator("#guideSpeakers span, #guideSubtitles").all()) {
    assert(await el.evaluate((node) => {
      const rect = node.getBoundingClientRect();
      return node.contains(document.elementFromPoint(rect.x + 5, rect.y + 5));
    }));
  }
  await page.setViewportSize({ width: 1360, height: 850 });
  await seek(430.65);
  await waitForSpeakers("Neil Armstrong");
  await seek(429);
  await waitForSpeakers("Bruce McCandless");
  assert.match(await page.textContent("#guideSubtitles"), /outboard cut-off/);
  await seek(401835.5);
  await waitForSpeakers("Neil Armstrong");
  assert.equal(await page.textContent("#guideSubtitles"), "Okay?");
  await seek(401836.3);
  await waitForSpeakers("Buzz Aldrin");
  assert.equal(await page.textContent("#guideSubtitles"), "Okay.");
  await page.click("#guideCC");
  await waitForSpeakers("Paused");
  await page.selectOption("#phaseJump", "lift");
  await page.waitForFunction(
    () =>
      Math.abs(document.querySelector("#guideFilm").currentTime - 30.63) < 0.2,
  );
  assert.equal(await page.inputValue("#broadcastCamera"), "pad");
  await page.click("#guideCC");
  await page.waitForFunction(() => document.querySelector("#guideSubtitles").textContent.includes("engines running"));
  await page.click("#guideCC");
  await page.click("#playReplay");
  await page.waitForFunction(() =>
    window.tracks.some((t) => t.volume < 0.3 && !t.paused),
  );
  await waitForSpeakers("Jack King", "Neil Armstrong");
  assert(await page.isHidden("#guideSubtitles"));
  await page.click("#guideCC");
  await page.click("#guideNext");
  await page.waitForSelector("#guideWatch");
  await shot("crowdguide");
  // A blocked optional interview must release the film and the timeline.
  await page.click("#guideWatch");
  await page.waitForFunction(() => document.getElementById("guideWatch").textContent.includes("Retry"));
  assert(await page.isHidden("#guideInterview"));
  assert(await page.isVisible("#guideLink"));
  await page.waitForSelector("#guideFilm");
  await seek(40);
  await page.waitForFunction(() => document.getElementById("guideChapters").value === "2");
  assert(await page.isHidden("#guideLink"));
  await page.click("#guidePrev");
  // Exercise the player callbacks without making the suite depend on YouTube.
  await page.evaluate(() => {
    window.YT = {
      PlayerState: { PLAYING: 1, ENDED: 0, PAUSED: 2 },
      Player: class {
        constructor(node, { events }) {
          this.events = events;
          window.interviewPlayer = this;
          queueMicrotask(() => {
            if (!window.playerRetried) events.onError({ target: this });
            else if (!window.holdInterview) this.playVideo();
            window.playerRetried = true;
          });
        }
        playVideo() { this.events.onStateChange({ target: this, data: 1 }); }
        pauseVideo() { this.events.onStateChange({ target: this, data: 2 }); }
        destroy() { this.destroyed = true; }
      },
    };
  });
  await page.click("#guideWatch");
  await page.waitForFunction(() => window.playerRetried && document.getElementById("guideInterview").hidden);
  // Pausing during iframe startup must not strand the player when the
  // ready callback arrives with the replay clock stopped.
  await page.evaluate(() => { window.holdInterview = true; });
  await page.click("#guideWatch");
  await page.click("#playReplay");
  await page.evaluate(() => {
    window.interviewPlayer.events.onReady({ target: window.interviewPlayer });
    window.holdInterview = false;
  });
  await page.click("#playReplay");
  await page.waitForFunction(() => document.getElementById("guideVoice").innerText.includes("Jay Foster"));
  await page.click("#guidePrev");
  assert(await page.evaluate(() => window.interviewPlayer.destroyed));
  await page.check("#guideInclude");
  await page.click("#guideNext");
  await seek(28);
  await page.waitForFunction(
    () =>
      document.querySelector("#guideVoice").innerText.includes("Jay Foster") &&
      window.tracks.some((t) => t.volume < 0.3 && !t.paused),
  );
  assert.equal(await page.textContent("#guideChannel"), "Interview");
  assert(await page.isHidden("#guideSubtitles"));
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
  await page.click("#playReplay");
  await page.route("**/landing.mp4", r => r.abort());
  await seek(369905);
  await page.waitForFunction(() => document.getElementById("guideChapters").value === "14");
  await page.waitForSelector("#guideRetryMedia");
  assert(await page.isHidden("#guideFilm"));
  await page.unroute("**/landing.mp4");
  await page.click("#guideRetryMedia");
  await page.waitForFunction(() => document.getElementById("guideFilm").readyState >= 2);
  await page.click("#guideClose");
  assert.equal(await page.evaluate(() => document.activeElement.id), "guideStart");
  await page.click("#guideStart");
  assert.equal(await page.textContent("#guideProgress"), "Chapter 15 of 30");
  assert.equal(await page.getAttribute("#playReplay", "title"), "Play");
  assert.equal(Number(await page.inputValue("#missionScrub")), 369905);
  await seek(545000);
  await page.waitForSelector("#guideGap");
  assert.match(await page.textContent("#guideNextInfo"), /Earth fills the window.*195:03:00.*43:39:40/);
  await page.uncheck("#guideHighlights");
  await page.check("#guideHighlights");
  assert.equal(Number(await page.inputValue("#missionScrub")), 545000);
  assert.equal(await page.getAttribute("#playReplay", "title"), "Play");
  await page.click("#playReplay");
  await page.waitForFunction(() => document.getElementById("guideChapters").value === "25");
  await seek(545000);
  await page.waitForSelector("#guideGap");
  await page.click("#guideContinuous");
  await page.waitForFunction(() => Number(document.getElementById("missionScrub").value) > 545000);
  assert(!(await page.isChecked("#guideHighlights")));
  assert(await page.isVisible("#guideGap"));
  await page.click("#guideResume");
  assert(await page.isChecked("#guideHighlights"));
  await page.waitForFunction(() => document.getElementById("guideChapters").value === "25");
  await page.selectOption("#guideChapters", "14");
  await page.waitForFunction(() =>
    window.tracks.some(
      (t) => t.src.endsWith("contact.mp3") && !t.paused && t.readyState >= 2,
    ),
  );
  await page.click("#guideSound");
  await page.waitForFunction(() => window.tracks.every((t) => t.paused));
  await seek(369962.5);
  const waitForVoice = (channel, speaker) =>
    page.waitForFunction(
      ([channel, speaker]) =>
        document.querySelector("#guideChannel").textContent === channel &&
        document.querySelector("#guideSpeaker").textContent === speaker,
      [channel, speaker],
    );
  const waitForLine = (phrase) =>
    page.waitForFunction(
      (text) => document.querySelector("#guideSubtitles").textContent.includes(text),
      phrase,
    );
  await waitForLine("The Eagle has landed");
  assert(await page.isVisible("#guideSubtitles"));
  assert(await page.evaluate(() => window.tracks.every((t) => t.paused)));
  await page.click("#guideCC");
  assert(await page.isHidden("#guideSubtitles"));
  await waitForVoice("CAPCOM", "Muted");
  await page.click("#guideSound");
  await page.click("#guideCC");
  await seek(369962.5);
  await waitForVoice("CAPCOM", "Neil Armstrong");
  await waitForLine("The Eagle has landed");
  await shot("guide-subtitles");
  await seek(369966);
  await waitForVoice("CAPCOM", "Charlie Duke");
  await waitForLine("Roger, Tranquility");
  await seek(369954);
  await waitForVoice("CAPCOM", "Listening");
  assert.equal(await page.textContent("#guideSubtitles"), "");
  await seek(703094);
  await waitForVoice("Recovery", "Swim 1");
  await waitForLine("Splashdown");
  assert.equal(subtitleRequests, 2); // one failed attempt and one successful retry
  await page.selectOption("#phaseJump", "step");
  await page.waitForFunction(
    () =>
      document.querySelector("#guideFilm").src.endsWith("step.mp4") &&
      document.querySelector("#guideFilm").currentTime >= 38,
  );
  await page.selectOption("#missionRate", "-1");
  await page.waitForFunction(() => window.tracks.every((t) => t.paused));
  assert.equal(await page.textContent("#guideSpeaker"), "Audio at 1×");
  assert.equal(await page.textContent("#guideSubtitles"), "");
  await page.click("#guideClose");
  await page.click("#guideStart");
  assert.equal(await page.inputValue("#missionRate"), "-1");
  assert.equal(await page.inputValue("#guideChapters"), "15");
  await page.route("**/AS11-40-5903.jpg", r => r.abort(), { times: 1 });
  await page.selectOption("#guideChapters", "18");
  await page.waitForSelector("#guideRetryMedia");
  assert(await page.isHidden("#guidePhoto"));
  await page.click("#playReplay");
  await seek(398555);
  await page.click("#guideRetryMedia");
  await page.waitForFunction(
    () => document.querySelector("#guidePhoto").naturalWidth > 0,
  );
  await page.setViewportSize({ width: 640, height: 740 });
  await waitForLine("reminder");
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
  await waitForVoice("NASA PAO", "Apollo Control");
  await seek(events.end - 1.5);
  await page.waitForFunction(
    () =>
      document.querySelector("#playReplay").title === "Play" &&
      window.tracks.every((t) => t.paused),
  );
  await page.waitForFunction(() => document.getElementById("guideRestart").textContent === "Replay guide");
  assert(await page.isVisible("#guideStory"));
  assert(await page.isDisabled("#guideNext"));
  assert.match(await page.getAttribute("#guidePrev", "title"), /Aboard USS Hornet/);
  await page.click("#guideRestart");
  await page.waitForFunction(() => document.getElementById("guideChapters").value === "0");
  assert(await page.isDisabled("#guidePrev"));
  await page.click("#guideClose");
  await page.waitForFunction(() =>
    window.tracks.every((t) => t.paused && !t.hasAttribute("src")),
  );
  await page.click("#guideStart");
  // A local audio outage must not disable the local transcript.
  await page.route("**/contact.mp3", r => r.abort());
  await page.selectOption("#guideChapters", "14");
  await page.waitForFunction(() =>
    document.getElementById("guideAudioStatus").textContent.includes("Audio unavailable"),
  );
  await seek(369962.5);
  await waitForLine("The Eagle has landed");
  assert.match(await page.textContent("#guideAudioStatus"), /replay time/);
  await page.click("#playReplay");
  await seek(369966);
  await waitForLine("Roger, Tranquility");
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
  assert(await page.isHidden("#guideCC"));
  assert(await page.isHidden("#guideSubtitles"));
  assert(await page.isHidden("#guideAudioStatus"));
  await page.click("#playReplay");
  await seek(50000);
  await page.waitForSelector("#guideGap");
  assert.equal(await page.textContent("#guideProgress"), "Previous highlight 8 of 26");
  assert(await page.isHidden("#eventExplanation"));
  assert.match(await page.textContent("#guideNextInfo"), /Lunar approach.*79:21:06.*65:27:46/);
  await page.click("#playReplay");
  await page.waitForFunction(() => document.getElementById("guidedEvents").value === "8");
  assert(await page.isVisible("#eventExplanation"));
  assert(await page.isVisible("#broadcastControls"));
  assert(await page.getByRole("checkbox", { name: "Auto-Switch Cameras" }).isVisible());
  await page.click("#playReplay");
  // Longer highlights must stay active through the vertical approach, both
  // rover deployments and the end of each traverse, even on a direct seek.
  for (const [key, time] of [
    ["hazard", griffin.vertical],
    ["touch", griffin.touch],
    ["flip", griffin.wheels + 15],
    ["cube", griffin.free],
    ...Object.entries(driveDurations).map(([key, duration]) => [key, griffin[key] + duration]),
  ]) {
    await seek(time);
    await page.waitForFunction(caption => {
      const note = document.getElementById("eventExplanation");
      return !note.hidden && note.textContent === caption;
    }, griffin1.notes[key]);
    assert(await page.isHidden("#guideGap"), key);
  }
  await seek(griffin.beacon + driveDurations.beacon + 10);
  await page.waitForSelector("#guideGap");
  assert.match(await page.textContent("#guideNextInfo"), /LiDAR mapping/);

  // Both Starlink missions can leave the recorded flight for live viewing.
  // A replay opens in place. LIVE needs an explicit return to the countdown.
  for (const [id, label] of [["56287", /Booster entry burn/], ["starlink313", /Booster landing burn/]]) {
    await page.click("#menuBtn");
    await page.click("#exploreMissions");
    await page.click(`#missionList button[value="${id}"]`);
    await page.click("#standardLaunch");
    await page.click("#playReplay");
    await seek(372);
    await page.click("#guideStart");
    await page.waitForSelector("#eventGuide");
    assert.match(await page.textContent("#guidedEvents option:checked"), label);
    assert.equal(Number(await page.inputValue("#missionScrub")), 372);
    assert.equal(await page.getAttribute("#playReplay", "title"), "Play");
    for (let pass = 0; pass < 2; pass++) {
      await page.click("#live");
      await page.waitForSelector("#guide", { state: "hidden" });
      await page.waitForFunction(() => document.getElementById("guideAction").textContent === "Start guided replay");
      assert.equal(await page.getAttribute("#live", "data-status"), "LIVE");
      await page.click("#guideStart");
      await page.waitForSelector("#eventGuide");
      await page.waitForFunction(() => document.getElementById("missionTime").textContent.includes("T−"));
      assert.equal(await page.getAttribute("#live", "data-status"), "REPLAY");
      assert.equal(await page.inputValue("#guidedEvents"), "0");
      assert.match(await page.textContent("#guideProgress"), /^Highlight 1 of /);
    }
  }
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
