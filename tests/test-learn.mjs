import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";

const server = await createServer({ server: { host: "127.0.0.1", watch: null } });
await server.listen();
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: process.platform === "darwin" ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 820 } });
  const errors = [];
  p.on("pageerror", e => errors.push(e.message));
  p.on("console", m => { if (/GL_INVALID|GLSL|SHADER/.test(m.text())) errors.push(m.text()); });
  await p.route("https://**", route => route.abort());
  await p.route("**/api/**", route => /\/(tle|satellites)$/.test(route.request().url())
    ? route.fulfill({ path: "data/fallback.txt" }) : route.fulfill({ status: 503 }));
  await p.goto(server.resolvedUrls.local[0]);
  await p.waitForSelector("#loading", { state: "detached" });
  const lessons = ["aurora", "zodiac", "precession", "orbit", "assist", "seasons", "eclipse"];
  const click = id => p.click("#" + id);
  for (const id of lessons) {
    if (id === "assist") await p.setViewportSize({ width: 390, height: 844 });
    await click("menuBtn");
    await click("openLearn");
    assert.equal(await p.locator("#learnTopics button").count(), 7);
    await p.click('#learnTopics [data-lesson="' + id + '"]');
    assert.ok(await p.isVisible("#startLesson"));
    await click("startLesson");
    assert.ok(await p.isHidden("#learnDialog"));
    assert.ok(await p.isVisible("#learnGuide"));
    const count = id === "precession" ? 4 : 3;
    for (let i = 0; i < count; i++) {
      assert.equal(await p.innerText("#learnProgress"), (i + 1) + " / " + count);
      assert.equal(await p.isDisabled("#lessonBack"), !i);
      assert.equal(await p.innerText("#live"), "PAUSED");
      assert.ok(await p.innerText("#learnText"));
      assert.ok(await p.innerText("#learnTry"));
      assert.ok(await p.isVisible("#learnVisual svg"));
      assert.ok(await p.locator("#learnGuide").evaluate(g => g.scrollWidth <= g.clientWidth));
      if (id === "precession" || id === "zodiac") {
        const sun = id === "precession"
          ? ["Aries · 200 BC", "Pisces · 2026", "Pisces · 2326", "Aquarius · 2598"]
          : ["Taurus · 2026", "Gemini · 2026", "Ophiuchus · 2026"];
        await p.locator("#ageSun").filter({ hasText: sun[i] }).waitFor();
        assert.equal(await p.inputValue("#object"), "Sun");
      }
      if (id === "seasons") assert.equal(await p.inputValue("#subject"), "Earth");
      if (id === "eclipse") assert.equal(await p.inputValue("#object"), i === 2 ? "Moon" : "Sun");
      if (id === "aurora") assert.equal(+await p.inputValue("#lat"), i === 2 ? -74 : 64);
      if (id === "assist") assert.equal(await p.inputValue("#subject"), "Jupiter");
      if (id === "orbit" || id === "assist") {
        const before = await p.innerText(".orbitLab dl");
        if (id === "assist" && i === 0) await p.getByText("Pass ahead", { exact: true }).click();
        else {
          const range = p.locator(".orbitLab input");
          await range.press("End");
          if (before === await p.innerText(".orbitLab dl")) await range.press("Home");
          if (before === await p.innerText(".orbitLab dl")) await range.press("PageDown");
        }
        assert.notEqual(await p.innerText(".orbitLab dl"), before);
      }
      if (!i) {
        await click("learnPhoto");
        const img = p.locator("#learnPicture img");
        await img.evaluate(node => node.decode());
        assert.ok(await img.isVisible() && await img.getAttribute("alt"));
        await click("learnDiagram");
        await click("foldLesson");
        assert.ok(await p.isHidden("#learnBody"));
        await click("foldLesson");
      }
      if (id === "aurora" && !i) {
        await click("quickPlayback");
        await click("repeatDemo");
        assert.equal(await p.innerText("#live"), "PAUSED");
      }
      if (i === 1 && id === "eclipse") {
        await click("lessonBack");
        assert.match(await p.innerText("#learnStepTitle"), /total/);
        await click("lessonNext");
      }
      await click("lessonNext");
    }
    assert.ok(await p.isHidden("#learnGuide"));
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
