import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import { build } from "vite";
import { missions, times } from "../src/spacecraft/missions.js";
import { elapsedClock, eventClock, parseElapsed, replayBounds } from "../src/ui/replay-timeline.mjs";

const [falcon, starship, apollo, griffin, sputnik, vostok, wright] = missions;
for (const mission of [undefined, falcon, starship]) assert.equal(replayBounds(mission), null);
for (const mission of [apollo, griffin, sputnik, vostok, wright]) {
  const e = times(mission);
  assert.deepEqual(replayBounds(mission), {
    start: mission.start + e.pad * 1000, end: mission.start + e.end * 1000,
  });
}
assert.equal(parseElapsed("T−1365:02:00"), times(apollo).pad);
assert.equal(parseElapsed("-0.3"), -0.3);
assert.equal(parseElapsed("102:46:03"), 369963);
for (const t of [-4914119.999, -0.1, 0, 0.3, 0.63, 369185.01, 1641599.001])
  assert.equal(parseElapsed(elapsedClock(t)), t);
for (const text of ["", "1:60:00", "15:67", "1:11:60", "1.2355", "text"])
  assert.ok(Number.isNaN(parseElapsed(text)));
const zero = apollo.events.findIndex(([key]) => key === "zero");
assert.deepEqual([0, 1, 2, 3].map(i => eventClock(apollo.events, zero + i)),
  ["T+00:00:00.00", "T+00:00:00.30", "T+00:00:00.63", "T+00:00:01.7"]);
for (const mission of missions)
  for (const [i, [, t]] of mission.events.entries())
    assert.equal(parseElapsed(eventClock(mission.events, i)), t);

// Exercise the real controls with a deterministic clock, independent of
// rendering cost, external resources and the running server.
const [{ output }] = await build({
  configFile: false, logLevel: "error",
  build: { write: false, lib: { entry: "src/ui/replay.js", name: "Replay", formats: ["iife"] } },
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", route => route.abort());
  const html = readFileSync("index.html", "utf8");
  await page.setContent(html.slice(html.indexOf('<section id="mission"'), html.indexOf("<footer>")));
  await page.addStyleTag({ content: `
    #events { display:flex; position:relative; height:120px; overflow:auto; }
    #events[aria-orientation=vertical] { flex-direction:column; }
    #events button { flex:none; }
  ` });
  await page.addScriptTag({ content: output.find(chunk => chunk.type === "chunk").code });
  const press = key => page.keyboard.press(key);
  const focus = () => page.evaluate(() => document.activeElement.dataset.event ?? document.activeElement.id);
  const seconds = async () => Number(await page.inputValue("#missionScrub"));
  for (const mission of missions) {
    const e = times(mission);
    const finite = !mission.payloads;
    const target = mission.id === "artemis2" ? "splash" : mission.id === "artemis1" ? "rpf" : mission === wright ? "lift2" : mission === sputnik ? "deploy" : mission === vostok ? "split" : mission.id === "soyuz5" ? "land" : "touch";
    const step = finite ? 1 : 0.1;
    const last = mission.events.at(-1);
    await page.evaluate(mission => {
      document.getElementById("mission").hidden = false;
      let now = mission.start;
      Replay.broadcastControls({}, () => {}, { isColumbia: () => false, setColumbia() {} });
      const orbit = { geo: { height: 0 }, pos: { velocity: { x: 0, y: 0, z: 0 } } };
      const frame = Replay.replayControls(mission, () => {}, () => now,
        t => { now = t; frame(new Date(now), null, orbit); }, () => 0);
      frame(new Date(now), null, orbit);
    }, mission);
    assert.equal(await page.getAttribute("#playReplay", "aria-label"), "Play");
    for (const dock of ["left", "bottom", "right"]) {
      await page.selectOption("#missionDock", dock);
      if (finite) {
        await page.focus("#phaseJump");
        await page.selectOption("#phaseJump", target);
        assert.equal(await focus(), "phaseJump");
      } else {
        await page.focus('[data-event="touch"]');
        await press("Enter");
      }
      await page.focus("#missionScrub");
      const clockText = await page.locator("#missionTime").evaluateHandle(el => el.firstChild);
      await press("PageDown");
      assert.equal(await seconds(), e[target] - 60);
      assert.ok(await clockText.evaluate(node => node === document.querySelector("#missionTime").firstChild),
        "update the clock without replacing its text node");
      await clockText.dispose();
      await press("PageUp");
      assert.equal(await seconds(), e[target]);
      await press("ArrowLeft");
      assert.equal(await seconds(), e[target] - step);
      await press("Shift+ArrowRight");
      assert.equal(await seconds(), e[target] + 10 - step);
      await press("Shift+ArrowLeft");
      await press("ArrowRight");
      await press("Tab");
      assert.equal(await focus(), target);
      await press("ArrowLeft");
      assert.notEqual(await focus(), target);
      await press("End");
      assert.equal(await focus(), last[0]);
      assert.equal(await seconds(), e[target]);
      await press("Tab");
      assert.equal(await focus(), finite ? "phaseJump" : "broadcastCamera");
      assert.ok(await page.locator("#events").evaluate(list => {
        const row = list.querySelector('[aria-current=step]').getBoundingClientRect();
        const box = list.getBoundingClientRect();
        return row.top < box.bottom && row.bottom > box.top && row.left < box.right && row.right > box.left;
      }), "Leaving keyboard navigation restores the active event");
      await press("Shift+Tab");
      assert.equal(await focus(), target);
      await press("Home");
      await press("Enter");
      assert.equal(await focus(), "pad");
      assert.equal(await seconds(), e.pad);
      assert.ok(await page.isDisabled("#previousEvent"));
      await press("Shift+Tab");
      await press("End");
      assert.equal(await seconds(), last[1]);
      assert.ok(await page.isDisabled("#nextEvent"));
      await press("Home");
      assert.equal(await seconds(), e.pad);
    }
    await page.click("#missionTime");
    await page.fill("#seekTime", "9999:00:00");
    await press("Enter");
    assert.ok(await page.isVisible("#seekTime"));
    await page.fill("#seekTime", "T−00:00:00.100");
    await press("Enter");
    assert.equal(await page.innerText("#missionTime"), "T−00:00:00.1");
    assert.equal(await page.getAttribute("#missionScrub", "aria-valuetext"), "T−00:00:00.1");
    await page.click("#missionTime");
    assert.equal(await page.inputValue("#seekTime"), "T−00:00:00.1");
    await press("Escape");
    assert.equal(await focus(), "missionTime");
    await page.click("#missionTime");
    await page.fill("#seekTime", "T+00:00:00.300");
    await press("Enter");
    assert.equal(await seconds(), 0.3);
    if (mission === apollo) {
      const scrub = page.locator("#missionScrub");
      await scrub.press("Home");
      await scrub.dispatchEvent("pointerdown");
      await scrub.fill("0.3");
      assert.equal(Number(await scrub.getAttribute("min")), e.pad);
      await scrub.dispatchEvent("pointerup");
      await scrub.press("ArrowRight");
      assert.equal(await scrub.getAttribute("min"), "-120");
      await scrub.press("ArrowLeft");
      assert.match(await page.getAttribute("#nextEvent", "aria-label"), /Next event .*Liftoff .*00:00:00.63/);
      await page.focus('[data-event="release"]');
      assert.match(await page.innerText("#timelineHint"), /13:32:00.300 UTC/);
      await press("ArrowRight");
      await press("Enter");
      assert.equal(await seconds(), 0.63);
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
