import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
import { PNG } from "pngjs";

// Serve the source modules so the test can measure actual camera directions.
const server = await createServer({
  plugins: [{
    name: "camera-test",
    transform(code, id) {
      if (id.endsWith("/src/rendering/scene.js")) return code + "\nexport { T as three };";
    },
  }],
  server: { host: "127.0.0.1", watch: null },
});
await server.listen();
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("https://**", (r) => r.abort());
  const tile = new PNG({ width: 512, height: 512 });
  tile.data.fill(180);
  const body = PNG.sync.write(tile);
  await p.route("https://gibs.earthdata.nasa.gov/**", (r) =>
    r.fulfill({
      body,
      contentType: "image/png",
      headers: { "Access-Control-Allow-Origin": "*" },
    }),
  );
  await p.route("**/api/tle", (r) => r.fulfill({ path: "data/fallback.txt" }));
  await p.route("**/api/satellites", (r) =>
    r.fulfill({ path: "data/fallback.txt" }),
  );
  await p.goto(server.resolvedUrls.local[0]);
  await p.waitForSelector("#loading", { state: "detached" });
  const speeds = [-100000, -10000, -1000, -100, -10, -1, .25, 1, 5, 10, 20, 100, 1000, 10000, 100000];
  for (const selector of ["#rate", "#missionRate"]) {
    assert.deepEqual(await p.locator(selector + " option").evaluateAll(
      (options) => options.map(o => Number(o.value))), speeds);
  }
  await p.click("#dateBtn");
  await p.selectOption("#rate", "10000");
  await p.keyboard.press(".");
  assert.equal(await p.innerText("#live"), "100,000×");
  await p.selectOption("#rate", "-10000");
  await p.keyboard.press(",");
  assert.equal(await p.innerText("#live"), "-100,000×");
  await p.selectOption("#rate", "1");
  await p.click("#dateBtn");
  await p.evaluate(async () => {
    window.sim = await import("/src/rendering/scene.js");
    document.querySelector("#viewDuration").value = 500;
    document.querySelector("#when").value = "2026-12-17T13:04:00";
    document.querySelector("#timeForm").requestSubmit();
  });
  async function action(q, label) {
    await p.keyboard.press("/");
    await p.fill("#globalSearch", q);
    await p.getByRole("button", { name: label, exact: true }).first().click();
    await p.waitForFunction(
      () =>
        !sim.view.departure && (!sim.view.pair || sim.view.pair.progress === 1),
    );
    assert.ok(await p.isVisible('[data-mode="third"].active'));
  }
  async function checkSun() {
    const angles = await p.evaluate(() => {
      const { view, pickFrame } = sim;
      const { camera, sky } = pickFrame();
      const primary = view.body
        ? sky.bodies[view.body].dir
        : camera.position.clone().normalize().negate();
      const aim = camera.getWorldDirection(primary.clone());
      return [
        primary.angleTo(aim),
        sky.sun.value.angleTo(aim),
        (camera.fov * Math.PI) / 360,
      ];
    });
    assert.ok(Math.abs(angles[0] - angles[1]) < 1e-6);
    assert.ok(angles[0] > 0 && angles[0] < angles[2]);
    assert.equal(await p.getAttribute("#track", "aria-pressed"), "true");
  }
  async function drag(x, y, dx, dy) {
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(x + dx, y + dy, { steps: 5 });
    await p.mouse.up();
  }
  // Pick an actual piece of the left array, then track that model-local
  // point through a wheel zoom and an orbit started elsewhere.
  const hit = await p.evaluate(() => {
    const { camera, group } = sim.pickFrame();
    const ray = new sim.three.Raycaster();
    for (let x = 390; x < 540; x += 10) {
      for (let y = 450; y >= 320; y -= 10) {
        ray.setFromCamera({ x: x / 640 - 1, y: 1 - y / 400 }, camera);
        const [part] = ray.intersectObjects(group.children.filter(c => c.visible), true);
        if (part) {
          window.part = group.worldToLocal(part.point);
          return { x, y };
        }
      }
    }
  });
  assert.ok(hit);
  async function checkPart(x, y) {
    const drift = await p.evaluate(({ x, y }) => {
      const { camera, group } = sim.pickFrame();
      const pos = group.localToWorld(part.clone()).project(camera);
      return Math.hypot(640 * (1 + pos.x) - x, 400 * (1 - pos.y) - y);
    }, { x, y });
    assert.ok(drift < 1, "ISS pivot drift " + drift + " px");
  }
  await p.mouse.move(hit.x, hit.y);
  await p.mouse.wheel(0, -Math.log(4) / .0015);
  await p.waitForFunction(() => Math.abs(sim.view.zoom - 4) < .0001);
  await checkPart(hit.x, hit.y);
  await drag(670, 410, 180, 80);
  await checkPart(hit.x, hit.y);
  await p.keyboard.down("Shift");
  await drag(hit.x, hit.y, 640 - hit.x, 400 - hit.y);
  await p.keyboard.up("Shift");
  await checkPart(640, 400);
  await drag(630, 370, -130, -60);
  await checkPart(640, 400);
  await p.click("#reset");
  await action("Sun", "View from current location Sun");
  assert.equal(await p.inputValue("#subject"), "ISS");
  await checkSun();
  await p.evaluate(() => document.querySelector("#ahead").click());
  await p.waitForFunction(
    () => document.querySelector("#clock").textContent === "13:14:00",
  );
  await checkSun();
  await drag(640, 360, 12, 5);
  assert.equal(await p.getAttribute("#track", "aria-pressed"), "false");
  await p.waitForSelector("#reset span:visible");
  await p.getByRole("button", { name: "Reset View" }).click();
  await p.waitForFunction(() => {
    const { camera, group } = sim.pickFrame();
    const centre = group.position.clone().project(camera);
    return !sim.view.thirdRotation && Math.hypot(centre.x, centre.y) < 1e-6;
  });
  await p.click("#skyBtn");
  await p.selectOption("#subject", "Earth");
  await p.waitForSelector("#labels span:visible");
  await action("Mars", "View from current location Mars");
  assert.equal(await p.inputValue("#subject"), "Earth");
  await drag(640, 360, 45, 20);
  await p.click("#reset span");
  await p.waitForFunction(() => {
    const { camera, sky } = sim.pickFrame();
    const earth = sky.bodies.Earth.dir;
    return !sim.view.thirdRotation && camera.getWorldDirection(earth.clone()).angleTo(earth) < 1e-6;
  });
  await p.keyboard.press("/");
  await p.fill("#globalSearch", "mars");
  await p.keyboard.press("Enter");
  await p.waitForFunction(() => sim.view.body === "Mars" && !sim.view.departure);
  assert.equal(await p.inputValue("#subject"), "Mars");
  assert.equal(await p.getAttribute("#track", "aria-pressed"), "false");
  await action("Earth", "Go to Earth");
  await p.click("#reset");
  await p.waitForSelector("#labels span:visible");
  await p.keyboard.press("v");
  await p.getByLabel("Place labels").uncheck();
  assert.ok(await p.isHidden("#labels"));
  await p.getByLabel("Place labels").check();
  await p.keyboard.press("v");
  await action("London", "Go to London");
  assert.equal(await p.inputValue("#subject"), "Earth");
  assert.ok(
    await p.evaluate(() => {
      const { view, pickFrame } = sim;
      const eye = pickFrame().sky.eye.value;
      return (
        view.zoom > 10 &&
        eye.length() > 6371 &&
        Math.abs((Math.asin(eye.y / eye.length()) * 180) / Math.PI - 51.5) <
          0.2 &&
        Math.abs((Math.atan2(-eye.z, eye.x) * 180) / Math.PI) < 0.3
      );
    }),
  );
  await p.waitForFunction(() => sim.pickFrame().sky.currentColumns.value > 0);
  const city = p
    .getByText("London", { exact: true })
    .and(p.locator("#labels span"));
  const startCity = await city.boundingBox();
  await drag(640, 400, -480, -230);
  const endCity = await city.boundingBox();
  assert.ok(Math.abs(endCity.x - startCity.x + 480) < 2);
  assert.ok(Math.abs(endCity.y - startCity.y + 230) < 2);
  await p.evaluate(() => document.querySelector("#ahead").click());
  await p.waitForFunction(
    () => document.querySelector("#clock").textContent === "13:24:00",
  );
  const afterRotation = await city.boundingBox();
  assert.ok(Math.abs(afterRotation.x - endCity.x) < 2);
  assert.ok(Math.abs(afterRotation.y - endCity.y) < 2);
  const cityX = Math.round(afterRotation.x + afterRotation.width / 2);
  const cityY = Math.round(afterRotation.y + afterRotation.height + 5);
  await p.mouse.move(cityX, cityY);
  await p.mouse.wheel(0, -Math.log(2) / .0015);
  await p.waitForFunction(() => Math.abs(sim.view.zoom - 48) < .001);
  const zoomed = await city.boundingBox();
  assert.ok(Math.abs(zoomed.x - afterRotation.x) < 2);
  assert.ok(Math.abs(zoomed.y - afterRotation.y) < 2);
  await p.keyboard.down("Shift");
  await drag(cityX, cityY, 300, 140);
  await p.keyboard.up("Shift");
  await drag(cityX + 300, cityY + 140, 220, 120);
  const dragged = await city.boundingBox();
  assert.ok(Math.abs(dragged.x - zoomed.x - 520) < 2);
  assert.ok(Math.abs(dragged.y - zoomed.y - 260) < 2);
  assert.equal(await p.evaluate(() => sim.view.offset.length()), 0);
  await p.locator("#fov").fill("100");
  await p.waitForFunction(() => sim.pickFrame().sky.currentLayer.value === 2);
  assert.ok(
    await p.evaluate(() => sim.pickFrame().sky.currentColumns.value >= 1280),
  );
  const detailedMoon = p.waitForResponse("**/planets/detail/moon.jpg");
  await action("Apollo 12", "Go to Apollo 12");
  assert.ok((await detailedMoon).ok());
  await p.waitForSelector("#labels span:visible");
  assert.equal(await p.inputValue("#subject"), "Moon");
  await p.mouse.click(640, 400);
  await p.waitForSelector("#inspect");
  assert.match(await p.innerText("#pickName"), /-3\.013°, -23\.422°/);
  await p.click("#dismissPick");
  await p.click('[data-mode="ground"]');
  assert.equal(await p.innerText("#location span"), "Apollo 12");
  await p.click('[data-mode="third"]');
  await action("Sun", "View from current location Sun");
  await checkSun();
  await p.click("#plus");
  assert.equal(await p.getAttribute("#track", "aria-pressed"), "false");
  await p.click("#skyBtn");
  await p.fill("#findTarget", "Sun");
  await p.locator("#matches button").first().click();
  const box = (id) => p.locator(id).boundingBox();
  const start = await box("#inspect");
  assert.ok(start.x + start.width < (await box("#zoom")).x);
  await drag(start.x + 40, start.y + 22, -170, 40);
  const moved = await box("#inspect");
  assert.ok(Math.abs(moved.x - start.x + 170) < 2);
  await drag(moved.x + moved.width - 7, moved.y + moved.height - 7, 60, 70);
  const resized = await box("#inspect");
  assert.ok(
    resized.width > moved.width + 55 && resized.height > moved.height + 65,
  );
  await p.setViewportSize({ width: 390, height: 640 });
  await p.waitForFunction(() => {
    const r = document.querySelector("#inspect").getBoundingClientRect();
    return (
      r.left >= -1 &&
      r.top >= -1 &&
      r.right <= innerWidth + 1 &&
      r.bottom <= innerHeight + 1
    );
  });
  await p.keyboard.press("v");
  await p.click("#restore");
  assert.equal(await p.locator("#inspect.placed").count(), 0);
  await p.keyboard.press("v");
  await p.click("#dismissPick");
  await p.setViewportSize({ width: 1280, height: 800 });
  await p.click("#skyBtn");
  const sky = await box("#skyPanel");
  await drag(sky.x + 45, sky.y + 24, -130, 20);
  const relocated = await box("#skyPanel");
  assert.ok(Math.abs(relocated.x - sky.x + 130) < 2);
  await drag(
    relocated.x + relocated.width - 6,
    relocated.y + relocated.height - 6,
    70,
    -50,
  );
  assert.ok((await box("#skyPanel")).width > sky.width + 60);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
