import assert from "node:assert/strict";
import { Constellation, Equator, Horizon, Observer } from "astronomy-engine";
import { planetSky } from "../src/ui/planet-lessons/sky.mjs";

const hosts = ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];

function checkSky(host) {
  const { target, lat, lon, time, constellation } = planetSky(host);
  const site = new Observer(lat, lon, 0), date = new Date(time);
  const eq = Equator(target, date, site, false, true);
  assert.equal(Constellation(eq.ra, eq.dec).name, constellation);
  const altitude = name => {
    const { ra, dec } = Equator(name, date, site, true, true);
    return Horizon(date, site, ra, dec).altitude;
  };
  assert.ok(altitude(target) > 10, host);
  if (target !== "Sun") assert.ok(altitude("Sun") < -6, host);
}

// Enter and leave on the Planets and Moons menu. Use the live catalogue so
// the assertions cover the actual slide order, media and demonstration cues.
export async function testPlanetLessons(page, topics) {
  const courses = await page.evaluate(async () => {
    const { planetLessons } = await import("/src/ui/planet-lessons.js");
    return planetLessons.filter(item => item.id !== "moon").map(({ id, steps }) => ({
      id, steps: steps.map(({ title, text, facts, scene, chapter, photo, related }) => ({
        title, text, facts, scene, chapter, photo, related,
      })),
    }));
  });
  assert.deepEqual(new Set(courses.map(c => c.id)), new Set(hosts));
  const ids = new Set([...topics, ...hosts, "moon"]);
  const images = new Set();
  for (const { id, steps } of courses) {
    checkSky(id);
    const chapters = new Set(steps.map(step => step.chapter));
    assert.ok(chapters.size >= 4 && steps.length >= 15);
    assert.equal(new Set(steps.map(step => step.title)).size, steps.length);
    for (const { title, text, facts, photo } of steps) {
      assert.ok(title && text && photo.alt && photo.credit, id + " · " + title);
      for (const [name, value] of facts ?? []) {
        if (value.includes(" km")) assert.match(value, / mi \([^)]+ km\)/, id + " · " + name);
      }
      assert.match(photo.url, /^https:\/\//);
      assert.match(photo.src, /^\/learn\//);
      images.add(photo.src);
    }
    for (const name of steps.at(-1).related.lessons) assert.ok(ids.has(name), name);
    await page.click('#lessonList [data-lesson="' + id + '"]');
    assert.equal(await page.locator("#lessonOutline button").count(), chapters.size);
    await page.click("#startLesson");
    assert.equal(await page.getAttribute("body", "data-lesson"), id);
    assert.equal(await page.innerText("#learnStepTitle"), steps[0].title);
    assert.equal(await page.innerText("#learnProgress"), "1 / " + steps.length);
    const go = async index => {
      await page.selectOption("#learnSteps select", { index });
      assert.equal(await page.innerText("#learnStepTitle"), steps[index].title);
    };
    const sky = steps.findIndex(step => step.scene?.sky);
    await go(sky);
    assert.equal(await page.inputValue("#object"), planetSky(id).target);
    assert.ok((await page.innerText("#lessonView")).includes(planetSky(id).constellation));
    const system = steps.findIndex(step => step.scene?.system);
    await go(system);
    await page.waitForSelector('#systemLabels .lessonFocus[data-body="' + id + '"]');
    assert.ok(await page.isVisible("#lessonNext"));

    if (id === "Jupiter") {
      const desktop = page.viewportSize();
      await page.setViewportSize({ width: 390, height: 844 });
      const first = steps.findIndex(step => step.scene?.satellites);
      await go(first);
      const moons = page.locator("#lessonMoons span:visible");
      await moons.first().waitFor();
      assert.equal(await moons.count(), 4);
      const legible = () => moons.evaluateAll(async nodes => {
        await new Promise(requestAnimationFrame);
        const boxes = nodes.map(node => node.getBoundingClientRect());
        const top = document.getElementById("learnGuide").getBoundingClientRect().top;
        return boxes.every((r, i) => r.left >= 0 && r.right <= innerWidth && r.bottom < top &&
          boxes.slice(i + 1).every(b => r.bottom <= b.top || b.bottom <= r.top ||
            r.right <= b.left || b.right <= r.left));
      });
      assert.ok(await legible());
      const before = await moons.first().boundingBox();
      await go(first + 1);
      await page.waitForFunction(x => Math.abs(document.querySelector("#lessonMoons span").getBoundingClientRect().x - x) > 1, before.x);
      assert.equal(await moons.count(), 4);
      assert.ok(await legible());
      await page.setViewportSize(desktop);
    }
    const site = steps.findIndex(s => s.scene?.label);
    if (site >= 0) {
      await go(site);
      await page.waitForSelector("#lessonPin:visible");
      assert.equal(await page.getAttribute("#lessonPin", "data-feature"), steps[site].scene.label);
      const pin = await page.locator("#lessonPin").boundingBox();
      const panel = await page.locator("#learnGuide").boundingBox();
      assert.ok(pin.x > panel.x + panel.width);
    }
    if (id === "Mars") {
      const canyon = steps.findIndex(s => s.scene?.label === "Valles Marineris");
      await go(canyon);
      await page.waitForSelector('#lessonPin[data-feature="Valles Marineris"]:visible');
      await page.emulateMedia({ reducedMotion: "no-preference" });
      const shots = await page.evaluate(async () => {
        const { view } = await import("/src/rendering/scene.js");
        const pose = () => [view.orbitSite[1], view.orbitSite[2], view.zoom];
        const frame = () => new Promise(requestAnimationFrame);
        const start = pose();
        document.getElementById("lessonNext").click();
        const first = pose();
        // Back during the pan must resume from the current frame, including zoom.
        await frame();
        const mid = pose();
        document.getElementById("lessonBack").click();
        const reverse = pose();
        while (view.lessonShot.flight) await frame();
        return { start, first, mid, reverse, end: pose() };
      });
      const same = (a, b) => {
        assert.ok(Math.abs(a[0] - b[0]) < .01);
        assert.ok(Math.abs(Math.sin((a[1] - b[1]) * Math.PI / 360)) < .001);
        assert.ok(Math.abs(a[2] - b[2]) < .01);
      };
      same(shots.start, shots.first);
      same(shots.mid, shots.reverse);
      same(shots.start, shots.end);
      await page.emulateMedia({ reducedMotion: "reduce" });
    }
    await go(steps.length - 1);
    const related = page.locator("#learnRelated button");
    assert.ok(await related.count() >= 2);
    if (id === "Saturn") {
      await related.filter({ hasText: "Cassini" }).click();
      assert.ok(await page.isHidden("#learnGuide"));
      assert.equal(await page.inputValue("#subject"), "Cassini");
      await page.click("#menuBtn");
      await page.click("#openLearn");
      continue;
    }
    if (id === "Jupiter") {
      await related.filter({ hasText: "Saturn" }).click();
      assert.equal(await page.getAttribute("body", "data-lesson"), "Saturn");
      assert.ok(await page.isHidden("#learnRelated"));
    }
    await page.click("#learnLibrary");
    const current = id === "Jupiter" ? "Saturn" : id;
    assert.equal(await page.getAttribute('#lessonList [aria-pressed="true"]', "data-lesson"), current);
    await page.click("#closeLearn");
    await page.click("#exitLesson");
    assert.equal(await page.getAttribute("body", "data-chaptered"), null);
    await page.click("#menuBtn");
    await page.click("#openLearn");
  }
  await page.evaluate(async sources => {
    for (const src of sources) {
      const image = new Image();
      image.src = src;
      await image.decode();
      if (!image.naturalWidth) throw Error(src);
    }
  }, [...images]);
}
