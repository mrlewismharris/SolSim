import assert from "node:assert/strict";
import { chromium } from "playwright";
import { apollo11, events } from "../src/spacecraft/apollo-events.mjs";
import { elapsedClock } from "../src/ui/replay-timeline.mjs";

const browser = await chromium.launch({
  args: process.platform === "darwin"
    ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true, deviceScaleFactor: 0.65 });
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on("pageerror", err => errors.push(err.message));
  await page.route(/^https:/, route => route.abort());
  await page.goto(process.env.ORBIT_URL || "http://127.0.0.1:8080");
  await page.waitForSelector("#loading", { state: "detached" });
  const launch = async (id, guided) => {
    await page.click("#menuBtn");
    await page.click("#exploreMissions");
    await page.click('#missionList button[value="' + id + '"]');
    await page.click(guided ? "#guidedLaunch" : "#standardLaunch");
    await page.click("#playReplay");
    await page.waitForSelector('#playReplay[aria-label="Play"]');
  };
  const seek = async t => {
    await page.locator("#missionScrub").fill(String(t));
    await page.waitForFunction(text => document.getElementById("missionTime").textContent === text, elapsedClock(t));
  };
  const layout = async (width, height) => {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(w => window.innerWidth === w, width);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const blocked = await page.evaluate(() => {
      const selectors = [
        "#plus", "#minus", "#reset", "#systemButton", "#fov", "footer nav button",
        "#guideCC", "#guideChapters", "#guideNext", "#guidePrev", "#guideClose",
        "#missionTime", "#missionScrub", "#missionTools button", "#guideStart", "#guideHighlights",
        "#engineStatus [data-stage]",
      ];
      const panels = [...document.querySelectorAll("#telemetry,#engineStatus,#navball,#map,#zoom,footer nav")]
        .filter(el => el.offsetWidth && getComputedStyle(el).visibility !== "hidden");
      const collisions = [];
      const area = document.querySelector("#ui").getBoundingClientRect();
      const ball = document.querySelector("#navball").getBoundingClientRect();
      const bottom = document.body.dataset.missionDock === "bottom"
        ? document.querySelector("#mission").getBoundingClientRect().top : area.bottom;
      if (!ball.width || ball.right > area.right + 1 || ball.bottom > bottom + 1 ||
          ball.left < area.left || ball.top < area.top ||
          area.right - ball.right > 85 || bottom - ball.bottom > 105)
        collisions.push("Gimbal outside lower right corner");
      const guide = document.querySelector("#guide").getBoundingClientRect();
      if (guide.right > ball.left + 1 && guide.left < ball.right - 1 &&
          guide.bottom > ball.top + 1 && guide.top < ball.bottom - 1)
        collisions.push("Gimbal overlaps guide");
      for (const [index, el] of panels.entries()) {
        const a = el.getBoundingClientRect();
        for (const other of panels.slice(index + 1)) {
          const b = other.getBoundingClientRect();
          if (Math.min(a.right, b.right) > Math.max(a.left, b.left) + 1 &&
              Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top) + 1)
            collisions.push(el.id + " overlaps " + (other.id || other.tagName));
        }
      }
      return collisions.concat(selectors.flatMap(selector => {
        const nodes = [...document.querySelectorAll(selector)];
        if (!nodes.length) return [selector];
        return nodes.filter(node => {
          const r = node.getBoundingClientRect();
          return !node.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        }).map(node => node.id || node.dataset.stage || node.dataset.mode);
      }));
    });
    assert.deepEqual(blocked, [], width + " × " + height + " blocked " + blocked.join(", "));
    assert.ok(await page.locator("#guide").evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  };

  await launch(apollo11.id, true);
  await page.click("#guideCC");
  await seek(369963);
  await page.waitForFunction(() => document.querySelector("#guideSubtitles").innerText.includes("Eagle"));
  await page.waitForSelector("#navball");
  const scale = async value => page.locator("#uiScale").evaluate((slider, percent) => {
    slider.value = percent;
    slider.dispatchEvent(new Event("input"));
    slider.dispatchEvent(new Event("change"));
  }, value);
  for (const [w, h, size = 90] of [
    [1440, 900], [1280, 720], [1024, 768], [844, 390], [568, 320], [667, 375],
    [720, 520], [320, 568], [320, 640], [800, 600, 100], [768, 1024, 100],
    [375, 667, 100], [768, 1024], [770, 990], [820, 1180, 100], [950, 770, 100],
    [390, 844, 150], [844, 390, 150], [1280, 720, 150], [390, 844],
  ]) {
    await scale(size);
    await layout(w, h);
    assert.equal(await page.inputValue("#uiScale"), String(size));
  }
  await page.keyboard.press("b");
  assert.ok(await page.isHidden("#navball"));
  assert.equal(await page.getAttribute("#guideStart", "aria-controls"), "events");
  await page.press("#guideStart", "Enter");
  assert.ok(await page.evaluate(() => document.activeElement.closest("#events") !== null));
  await page.waitForSelector("#events");
  await page.waitForFunction(() => {
    const r = document.querySelector('#events [aria-current="step"]').getBoundingClientRect();
    return r.width && r.left >= 0 && r.right <= innerWidth;
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForSelector("#guide");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForSelector("#guide", { state: "hidden" });
  assert.equal(await page.getAttribute("#guideStart", "aria-controls"), "guide");
  await page.press("#guideStart", "Enter");
  assert.equal(await page.evaluate(() => document.activeElement.id), "guideFold");
  assert.equal(await page.inputValue("#missionScrub"), "369963");
  await page.tap("#guideFold");
  await page.tap("#guideStart");
  await launch("griffin1", true);
  assert.ok(await page.isVisible("#eventExplanation"));
  assert.equal(await page.getAttribute("#guideFold", "aria-expanded"), "true");

  await page.setViewportSize({ width: 1280, height: 720 });
  await launch(apollo11.id, false);
  await seek(events.pdi);
  for (const [id, rate] of [["quickRate", "5"], ["rate", "-10"], ["missionRate", "1000"]]) {
    if (id === "rate") await page.click("#dateBtn");
    await page.selectOption("#" + id, rate);
    if (id === "rate") await page.click("#dateBtn");
    for (const menu of ["quickRate", "rate", "missionRate"])
      assert.equal(await page.inputValue("#" + menu), rate);
    assert.equal(await page.getAttribute("#playReplay", "aria-label"), "Play");
    assert.equal(await page.inputValue("#missionScrub"), String(events.pdi));
  }
  for (const [edge, key, rate] of [["end", "End", "100000"], ["start", "Home", "-100000"]]) {
    await page.focus("#missionScrub");
    await page.keyboard.press(key);
    const limit = edge === "end" ? events.end : events.pad;
    await page.waitForFunction(t => +document.getElementById("missionScrub").value === t, limit);
    await page.selectOption("#missionRate", rate);
    await page.click("#playReplay");
    await page.waitForSelector('#replayBoundary:not([hidden])[data-edge="' + edge + '"]');
    assert.equal(await page.getAttribute("#playReplay", "aria-label"), "Play");
    assert.equal(await page.innerText("#missionTime"), elapsedClock(limit));
    assert.doesNotMatch(await page.innerText("#flightStage"), /Recovered|Before rollout/);
    await page.click("#boundaryAction");
    await page.waitForSelector("#replayBoundary", { state: "hidden" });
    if (edge === "end") await page.click("#playReplay");
  }
  // Dismiss a clock popover without also dismissing the mission.
  await page.click("#dateBtn");
  await page.keyboard.press("Escape");
  assert.ok(await page.isHidden("#timePanel"));
  assert.ok(await page.isVisible("#mission"));
  assert.equal(await page.evaluate(() => document.activeElement.id), "dateBtn");

  // Keep the pointer on the same button while the next event changes.
  await seek(0);
  await page.hover("#nextEvent");
  await page.waitForSelector("#jumpPreview");
  const original = await page.innerText("#jumpPreview");
  await seek(65);
  await page.waitForFunction(previous => {
    const preview = document.getElementById("jumpPreview");
    return !preview.hidden && preview.textContent !== previous &&
      preview.textContent === document.getElementById("nextEvent").title;
  }, original);
  await page.mouse.move(0, 0);
  assert.ok(await page.isHidden("#jumpPreview"));

  await page.click("#live");
  await page.waitForSelector('#replayNotice[data-edge="after"]');
  await page.click("#playReplay");
  await page.click("#guideStart");
  await page.waitForSelector("#guideStory");
  assert.ok(await page.isHidden("#replayNotice"));
  assert.ok(+await page.inputValue("#missionScrub") < 60);
  await page.click("#live");
  await page.click("#returnToReplay");
  await page.waitForSelector('#playReplay[aria-label="Pause"]');
  assert.ok(await page.isHidden("#guide"));
  assert.ok(await page.isHidden("#replayNotice"));
  assert.deepEqual(errors, []);
  console.log("Mission layout, guide switching, speed menus and both replay boundaries verified");
} finally {
  await browser.close();
}
