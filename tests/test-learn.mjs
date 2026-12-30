import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
import { testPlanetLessons } from "./test-planet-lessons.mjs";
import { testLunarMotion } from "./test-lunar-motion.mjs";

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
  const press = key => p.keyboard.press(key);
  await press("]");
  assert.ok(await p.isHidden("#learnGuide"));
  const rows = p.locator("#lessonList > button[data-lesson]");
  const row = id => p.locator('#lessonList > button[data-lesson="' + id + '"]');
  const choose = id => row(id).click();
  const visibleIds = () => p.locator("#lessonList > button[data-lesson]:visible")
    .evaluateAll(buttons => buttons.map(b => b.dataset.lesson));
  const selected = () => p.getAttribute('#lessonList [aria-pressed="true"]', "data-lesson");
  const scroll = () => p.locator("#learnTopics").evaluate(list => list.scrollTop);
  async function checkMoonButtons() {
    const primary = await p.locator("#startLesson").boundingBox();
    const guide = await p.locator("#startHitchhiker").boundingBox();
    assert.equal(await p.innerText("#startHitchhiker"), "Hitchhiker's Guide");
    assert.equal(guide.y, primary.y);
    assert.ok(guide.x >= primary.x + primary.width && guide.x + guide.width <= p.viewportSize().width);
  }
  async function explore(id) {
    await choose(id);
    assert.ok(await p.isHidden("#startHitchhiker"));
    assert.equal(await p.innerText("#startLesson"), "Explore Lessons");
    const position = await scroll();
    await click("startLesson");
    assert.ok(await p.isVisible("#learnTopics"));
    assert.ok((await p.innerText("#learnTitle")).trim().endsWith(id === "planets" ? "Planets and Moons" : id));
    assert.equal(await p.inputValue("#findPlanetLesson"), "");
    return position;
  }
  for (const id of lessons) {
    if (id === "assist") await p.setViewportSize({ width: 390, height: 844 });
    await click("menuBtn");
    await click("openLearn");
    assert.equal(await rows.count(), 8);
    await choose(id);
    assert.ok(await p.isVisible("#startLesson"));
    assert.ok(await p.isHidden("#startHitchhiker"));
    assert.equal(await p.innerText("#startLesson"), "Start Lesson");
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
      if (id === "aurora") await press("]");
      else await click("lessonNext");
    }
    assert.ok(await p.isHidden("#learnGuide"));
  }

  // Earth's single moon opens directly. The other systems with moons have collections.
  await p.setViewportSize({ width: 1280, height: 820 });
  await p.emulateMedia({ reducedMotion: "reduce" });
  await click("menuBtn");
  await click("openLearn");
  assert.deepEqual(new Set(await visibleIds()), new Set([...lessons, "planets"]));
  await row("planets").locator("img").evaluate(img => img.decode());
  assert.ok(await p.isHidden("#findPlanetLesson"));
  const rootScroll = await explore("planets");
  const groups = { Jupiter: 115, Mars: 2, Neptune: 16, Pluto: 5, Saturn: 293, Uranus: 29 };
  const hosts = [
    "Earth", "moon", "Jupiter", "Jupiter Moons", "Mars", "Mars Moons", "Mercury",
    "Neptune", "Neptune Moons", "Pluto", "Pluto Moons", "Saturn", "Saturn Moons",
    "Uranus", "Uranus Moons", "Venus",
  ];
  assert.deepEqual(await visibleIds(), hosts);
  assert.equal(await rows.count(), hosts.length);
  assert.equal(await selected(), "Earth");
  assert.equal(await p.innerText("#startLesson"), "Start Lesson");
  assert.ok(await p.isHidden("#startHitchhiker"));
  assert.ok(await p.isEnabled("#startLesson"));
  assert.equal(await row("moon").locator(".moonBadge").innerText(), "Earth Moon");
  assert.match(await row("moon").innerText(), /The Moon\/Luna/);
  await p.fill("#findPlanetLesson", "luna");
  const directMoons = await visibleIds();
  assert.deepEqual(directMoons, ["moon"]);
  await p.fill("#findPlanetLesson", "");
  await testPlanetLessons(p, lessons);
  const order = new Intl.Collator("en", { numeric: true });
  const allMoons = new Set(directMoons);
  for (const [host, count] of Object.entries(groups)) {
    const group = host + " Moons";
    const filter = host === "Jupiter" ? "jUpItEr" : "";
    if (filter) {
      await p.fill("#findPlanetLesson", filter);
      assert.deepEqual(await visibleIds(), [host, group]);
    }
    const position = await explore(group);
    if (host === "Uranus") assert.ok(position > 0);
    const names = await visibleIds();
    assert.equal(await rows.count(), count);
    assert.equal(names.length, count);
    assert.deepEqual(names, [...names].sort(order.compare));
    assert.deepEqual(await rows.locator(".moonBadge").allTextContents(), Array(count).fill(host + " Moon"));
    for (const name of names) allMoons.add(name);
    if (host === "Saturn") assert.ok(names.includes("S/2009 S 1"));
    if (host === "Jupiter") {
      await p.fill("#findPlanetLesson", "europa");
      assert.deepEqual(await visibleIds(), ["Europa"]);
      await choose("Europa");
      assert.equal(await p.innerText("#lessonTitle .moonBadge"), "Jupiter Moon");
      assert.equal(await p.innerText("#startLesson"), "Coming Soon...");
      assert.ok(await p.isHidden("#startHitchhiker"));
      assert.ok(await p.isDisabled("#startLesson"));
      await p.fill("#findPlanetLesson", "Phobos");
      assert.ok(await p.isVisible("#lessonList p"));
      assert.deepEqual(await visibleIds(), []);
    }
    await click("learnBack");
    assert.equal(await selected(), group);
    assert.equal(await p.inputValue("#findPlanetLesson"), filter);
    assert.equal(await scroll(), position);
    if (filter) await p.fill("#findPlanetLesson", "");
  }
  assert.equal(allMoons.size, 461);
  await click("learnBack");
  assert.equal(await selected(), "planets");
  assert.equal(await scroll(), rootScroll);
  assert.equal(await rows.count(), 8);
  await explore("planets");
  await choose("moon");
  assert.equal(await p.innerText("#lessonTitle .moonBadge"), "Earth Moon");
  assert.match(await p.innerText("#lessonTitle"), /The Moon\/Luna/);
  assert.ok(await p.isEnabled("#startLesson"));
  assert.ok(await p.locator("#startLesson").evaluate(b => b === document.activeElement));
  const modern = p.locator('#cultureList [value="modern"]');
  await modern.evaluate(input => { if (input.checked) input.click(); });
  const audio = [];
  p.on("request", r => { if (/\.(mp3|ogg|wav|m4a)\b/i.test(r.url())) audio.push(r.url()); });
  await checkMoonButtons();
  await click("startHitchhiker");
  assert.equal(await p.getAttribute("body", "data-lesson"), "moon");
  assert.equal(await p.innerText("#learnLibrary span"), "Hitchhiker’s Guide to the Moon");
  const guideLabels = await p.locator("#learnSteps option").allTextContents();
  assert.equal(guideLabels.length, 26);
  const chapters = () => p.locator("#learnSteps optgroup").evaluateAll(groups => groups.map(g => g.label));
  const guideChapters = await chapters();
  assert.equal(guideChapters.length, 7);
  assert.ok(guideChapters.every(label => label.trim()));
  assert.ok(await p.isHidden("#learnFacts"));
  assert.equal(await p.locator("#learnFacts dd").count(), 0);
  assert.ok(await p.isVisible("#learnFacts + #learnTry"));
  const guideSlides = [];
  for (const label of guideLabels) {
    if (guideSlides.length) await press("]");
    assert.equal(label, (guideSlides.length + 1) + " · " + await p.innerText("#learnStepTitle"));
    const text = await p.innerText("#learnText");
    assert.ok(text.trim());
    const note = await p.innerText("#learnTry");
    assert.ok(await p.isVisible("#learnTry") && note.trim());
    guideSlides.push({ text, note, image: await p.getAttribute("#learnPicture img", "src") });
  }
  assert.equal(new Set(guideSlides.map(slide => slide.text)).size, 26);
  assert.equal(new Set(guideSlides.map(slide => slide.note)).size, 26);
  assert.equal(await p.locator("#learnRelated button").count(), 4);
  await click("learnLibrary");
  assert.equal(await selected(), "moon");
  await choose("Earth");
  assert.ok(await p.isHidden("#startHitchhiker"));
  await choose("moon");
  await click("startLesson");
  assert.equal(await p.innerText("#learnLibrary span"), "The Moon/Luna");
  const documentaryChapters = await chapters();
  assert.equal(documentaryChapters.length, guideChapters.length);
  assert.ok(documentaryChapters.every((label, i) => label !== guideChapters[i]));
  const labels = await p.locator("#learnSteps option").allTextContents();
  assert.equal(labels.length, 26);
  assert.equal(await p.getAttribute("#lessonBack", "aria-keyshortcuts"), "[");
  assert.equal(await p.getAttribute("#lessonNext", "aria-keyshortcuts"), "]");
  await press("[");
  assert.equal(await p.innerText("#learnProgress"), "1 / 26");
  assert.match(await p.innerText("#learnTry"), /iron-rich core/);
  assert.match(await p.innerText("#learnTry"), /two Earth weeks/);
  const measurements = await p.locator("#learnFacts dd").allTextContents();
  assert.deepEqual(measurements, [
    "2,159 mi (3,475 km)", "238,855 mi (384,400 km)", "93 million mi (150 million km)",
    "121 °C (250 °F)", "−133 °C (−208 °F)",
  ]);
  assert.match(guideSlides[0].note, /family picnic.*Uncle Jim.*cellophane off the pork pie/s);
  for (const value of measurements) assert.ok(guideSlides[0].note.includes(value), value);
  await press("]");
  assert.equal(await p.innerText("#learnProgress"), "2 / 26");
  assert.ok(await p.isHidden("#learnFacts"));
  await press("[");
  const places = new Map([
    [12, "Mare Tranquillitatis"], [13, "Copernicus"], [14, "Tycho"],
    [20, "Apollo 11"], [22, "Apollo 15"], [23, "Apollo 17"], [24, "Blue Ghost 1"],
  ]);
  for (let n = 1; n <= labels.length; n++) {
    assert.equal(await p.innerText("#learnProgress"), n + " / " + labels.length);
    assert.equal(labels[n - 1], n + " · " + await p.innerText("#learnStepTitle"));
    assert.equal(await p.innerText("#live"), "PAUSED");
    assert.ok(await p.innerText("#learnText"));
    assert.notEqual(await p.innerText("#learnText"), guideSlides[n - 1].text);
    assert.notEqual(await p.innerText("#learnTry"), guideSlides[n - 1].note);
    assert.notEqual(labels[n - 1], guideLabels[n - 1]);
    const picture = p.locator("#learnPicture img");
    assert.equal(await picture.getAttribute("src"), guideSlides[n - 1].image);
    await picture.evaluate(img => img.decode());
    assert.ok(await picture.getAttribute("alt"));
    assert.ok(await p.isVisible("#learnPicture a"));
    assert.ok(await p.isHidden("#mission"));
    if (n === 1) {
      await p.click("#learnPicture button");
      assert.ok(await p.isVisible("#lessonImage figcaption"));
      await press("]");
      assert.equal(await p.innerText("#learnProgress"), "1 / 26");
      await p.keyboard.press("Escape");
      assert.ok(await p.isHidden("#lessonImage"));
    }
    if (n === 9 || n === 10) assert.ok(await modern.isChecked());
    if (n === 13) assert.match(await p.innerText("#learnTry"), /60 mi \(96 km\)/);
    if (n === 19) assert.match(await p.innerText("#learnTry"), /3.8 cm \(1.5 in\)/);
    if (n === 22) assert.match(await p.innerText("#learnTry"), /17\.5 mi \(28\.2 km\)/);
    if (places.has(n)) {
      const target = p.locator('#aimPoint[data-lunar="' + places.get(n) + '"]');
      await target.waitFor();
      assert.equal(await p.inputValue("#object"), "Moon");
      const ring = await target.boundingBox(), panel = await p.locator("#learnGuide").boundingBox();
      assert.ok(ring.x > panel.x + panel.width && ring.x + ring.width < 1280);
      assert.ok(ring.y > 0 && ring.y + ring.height < 820);
    } else assert.equal(await p.locator("#aimPoint[data-lunar]").count(), 0);
    if (n === 15) assert.equal(await p.inputValue("#subject"), "Moon");
    if (n === 17) assert.match(await p.inputValue("#when"), /^1919-05-29/);
    if (n === 21 || n === 25)
      assert.equal(await p.inputValue("#subject"), n === 21 ? "apollo11" : "griffin1");
    if (n < labels.length) await click("lessonNext");
  }
  await testLunarMotion(p);
  assert.deepEqual(audio, []);
  assert.equal(await p.locator("#learnRelated button").count(), 4);
  await p.getByRole("button", {name: "Eclipses", exact: true}).click();
  assert.ok(await p.isVisible("#learnVisual svg"));
  await click("exitLesson");
  assert.equal(await modern.isChecked(), false);
  await p.setViewportSize({ width: 390, height: 844 });
  await click("menuBtn");
  await click("openLearn");
  assert.equal(await selected(), "eclipse");
  assert.equal(await rows.count(), 8);
  await explore("planets");
  await row("Uranus Moons").scrollIntoViewIfNeeded();
  const mobileScroll = await scroll();
  assert.ok(mobileScroll > 0);
  await explore("Uranus Moons");
  // On narrow screens the parent preview and its list are separate stops.
  await click("learnBack");
  assert.ok(await p.isHidden("#learnTopics"));
  assert.equal(await p.innerText("#lessonTitle"), "Uranus Moons");
  assert.equal(await p.innerText("#startLesson"), "Explore Lessons");
  await click("learnBack");
  assert.equal(await selected(), "Uranus Moons");
  assert.equal(await scroll(), mobileScroll);
  await p.fill("#findPlanetLesson", "earth");
  assert.deepEqual(await visibleIds(), ["Earth", "moon"]);
  await choose("moon");
  assert.equal(await p.innerText("#startLesson"), "Start Lesson");
  await checkMoonButtons();
  await click("learnBack");
  assert.deepEqual(await visibleIds(), ["Earth", "moon"]);
  assert.equal(await selected(), "moon");
  assert.equal(await p.inputValue("#findPlanetLesson"), "earth");
  await p.fill("#findPlanetLesson", "");
  await choose("moon");
  assert.ok(await p.isHidden("#learnTopics"));
  assert.ok(await p.isVisible("#startLesson"));
  await p.getByRole("button", {name:"Reading the lunar map", exact:true}).click();
  await p.selectOption("#learnSteps select", { index: 13 });
  await p.waitForSelector('#aimPoint[data-lunar="Tycho"]');
  await press("[");
  await p.waitForSelector('#aimPoint[data-lunar="Copernicus"]');
  await press("]");
  await p.waitForSelector('#aimPoint[data-lunar="Tycho"]');
  await click("learnLibrary");
  assert.deepEqual(await visibleIds(), hosts);
  assert.equal(await selected(), "moon");
  await click("closeLearn");
  assert.equal(await p.innerText("#learnProgress"), "14 / " + labels.length);
  await click("repeatDemo");
  const ring = await p.locator('#aimPoint[data-lunar="Tycho"]').boundingBox();
  assert.ok(ring.y + ring.height < (await p.locator("#learnGuide").boundingBox()).y);
  await p.selectOption("#learnSteps select", { index: labels.length - 1 });
  await p.locator("#learnRelated button").filter({hasText: "Apollo 11"}).click();
  assert.ok(await p.isHidden("#learnGuide"));
  assert.ok(await p.isVisible("#mission"));
  assert.equal(await p.inputValue("#subject"), "apollo11");
  assert.equal(await p.locator("#aimPoint[data-lunar]").count(), 0);
  await p.keyboard.press("Escape");
  assert.ok(await p.isHidden("#mission"));
  for (const [name, id] of [["Constellations and the zodiac", "zodiac"], ["Griffin-1", "griffin1"]]) {
    await click("menuBtn");
    await click("openLearn");
    if (id === "zodiac") {
      assert.deepEqual(await visibleIds(), hosts);
      assert.equal(await selected(), "moon");
    } else {
      assert.equal(await selected(), "zodiac");
      assert.equal(await rows.count(), 8);
      await explore("planets");
    }
    await choose("moon");
    await p.locator("#lessonOutline button").last().click();
    await p.locator("#learnRelated button").filter({ hasText: name }).click();
    if (id === "zodiac") {
      assert.equal(await p.getAttribute("body", "data-lesson"), id);
      await click("exitLesson");
    } else {
      assert.ok(await p.isVisible("#mission"));
      assert.equal(await p.inputValue("#subject"), id);
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
