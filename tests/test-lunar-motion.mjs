import assert from "node:assert/strict";

// Enter and leave on the Moon lesson's final slide with reduced motion on.
export async function testLunarMotion(page) {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const shots = await page.evaluate(async () => {
    const { view, pickFrame } = await import("/src/rendering/scene.js");
    const $ = id => document.getElementById(id);
    const animate = $("animateView"), duration = $("viewDuration");
    const saved = [animate.checked, duration.value];
    const jump = label => {
      const select = document.querySelector("#learnSteps select");
      select.selectedIndex = label ? [...select.options].findIndex(o => o.text.includes(label))
        : select.options.length - 1;
      select.dispatchEvent(new Event("change"));
    };
    async function frame(ms = 0) {
      const end = performance.now() + ms;
      do { await new Promise(requestAnimationFrame); } while (performance.now() < end);
      const { camera } = pickFrame();
      return { zoom: view.zoom, axis: camera.getWorldDirection(camera.position.clone()).toArray() };
    }
    animate.checked = false;
    jump("Apollo 15");
    const start = await frame(100);
    animate.checked = true;
    duration.value = "1000";
    $("lessonNext").click(); // Apollo 17 uses the same magnification.
    const first = await frame(), mid = await frame(300);
    $("lessonBack").click();
    const reverse = await frame();
    await frame(1000);
    const back = await frame();
    $("plus").click();
    const manual = await frame(250);
    jump("Copernicus");
    const resumed = await frame();
    const changing = await frame(300);
    await frame(750);
    const crater = await frame();
    $("repeatDemo").click();
    const replay = await frame();
    [animate.checked, duration.value] = saved;
    jump();
    return { start, first, mid, reverse, back, manual, resumed, changing, crater, replay };
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { start, first, mid, reverse, back, manual, resumed, changing, crater, replay } = shots;
  const distance = (a, b) => Math.hypot(...a.axis.map((x, i) => x - b.axis[i]));
  const continuous = (a, b) => Math.abs(a.zoom - b.zoom) < .001 && distance(a, b) < 1e-8;
  assert.ok(continuous(start, first), "The pan begins on Apollo 15");
  assert.ok(distance(start, mid) > .00001 && Math.abs(start.zoom - mid.zoom) < .001);
  assert.ok(continuous(mid, reverse), "Back reverses from the current frame");
  assert.ok(continuous(back, start), "Back returns to Apollo 15");
  assert.ok(manual.zoom > back.zoom && continuous(manual, resumed), "Respect manual zoom");
  assert.ok(Math.abs(crater.zoom / start.zoom - 3.2 / 3) < .001, "Settle at Copernicus magnification");
  assert.ok(changing.zoom >= Math.min(manual.zoom, crater.zoom) - .001 &&
    changing.zoom <= Math.max(manual.zoom, crater.zoom) + .001, "Zoom directly between sites");
  assert.ok(replay.zoom < start.zoom / 2, "Reset begins with a full disc");
}
