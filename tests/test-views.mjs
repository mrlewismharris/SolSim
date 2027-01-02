import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
import { PNG } from "pngjs";
import { events } from "../src/spacecraft/apollo-events.mjs";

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
  args: process.platform === "darwin"
    ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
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
  const speeds = [
    -1e5, -1e4, -1e3, -100, -10, -1, .25, 1, 5, 10, 20, 100,
    1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10, 1e11, 1e12, 1e13, 1e14,
  ];
  const labels = [
    "-100k", "-10k", "-1k", "-100", "-10", "-1", "0.25", "1", "5", "10", "20", "100",
    "1k", "10k", "100k", "1m", "10m", "100m", "1b", "10b", "100b", "1t", "10t", "100t",
  ];
  for (const selector of ["#rate", "#missionRate", "#quickRate"]) {
    assert.deepEqual(await p.locator(selector + " option").evaluateAll(
      (options) => options.map(o => Number(o.value))), speeds);
    assert.deepEqual(await p.locator(selector + " option").allTextContents(), labels.map(n => n + "×"));
  }
  await p.click("#quickPlayback");
  await p.selectOption("#quickRate", "-10");
  assert.equal(await p.innerText("#live"), "PAUSED");
  assert.equal(await p.inputValue("#rate"), "-10");
  await p.click("#quickPlayback");
  assert.equal(await p.inputValue("#quickRate"), "-10");
  await p.selectOption("#quickRate", "5");
  assert.equal(await p.inputValue("#rate"), "5");
  assert.equal(await p.isVisible("#timePanel"), false);
  await p.click("#dateBtn");
  await p.selectOption("#rate", "10000");
  await p.keyboard.press(".");
  assert.equal(await p.innerText("#quickRate option:checked"), "100k×");
  await p.keyboard.press(".");
  assert.equal(await p.innerText("#quickRate option:checked"), "1m×");
  await p.selectOption("#rate", "-10000");
  await p.keyboard.press(",");
  assert.equal(await p.innerText("#quickRate option:checked"), "-100k×");
  await p.selectOption("#rate", "1");
  await p.click("#dateBtn");
  await p.evaluate(async () => {
    window.sim = await import("/src/rendering/scene.js");
    document.querySelector("#viewDuration").value = 500;
    document.querySelector("#when").value = "2026-12-17T13:04:00";
    document.querySelector("#timeForm").requestSubmit();
  });
  async function action(q, label, mode = "third") {
    await p.keyboard.press("/");
    await p.fill("#globalSearch", q);
    await p.getByRole("button", { name: label, exact: true }).first().click();
    await p.waitForFunction(
      () =>
        !sim.view.departure && (!sim.view.pair || sim.view.pair.progress === 1),
    );
    assert.ok(await p.isVisible('[data-mode="' + mode + '"].active'));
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
  await p.mouse.click(hit.x, hit.y);
  await p.waitForSelector("#inspect");
  assert.equal(await p.innerText("#pickName"), "ISS");
  assert.ok(await p.isVisible("#pickView"));
  await p.click("#dismissPick");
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
  const modelShadow = () => p.evaluate(() => {
    const scene = sim.pickFrame().inspectionRoot.parent;
    const { map, camera, normalBias } = scene.children.find(o => o.isDirectionalLight).shadow;
    const span = Math.max(camera.right - camera.left, camera.top - camera.bottom);
    return { id: map.texture.uuid, texel: span / map.width, normalBias };
  });
  const stationShadow = await modelShadow();
  assert.ok(stationShadow.normalBias > 0 && stationShadow.normalBias < stationShadow.texel);
  await action("Sun", "Focus Sun");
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
  await action("Mars", "Focus Mars");
  assert.equal(await p.inputValue("#subject"), "Earth");
  await drag(640, 360, 45, 20);
  await p.click("#reset span");
  await p.waitForFunction(() => {
    const { camera, sky } = sim.pickFrame();
    const earth = sky.eye.value.clone().negate();
    return !sim.view.thirdRotation && camera.getWorldDirection(earth.clone()).angleTo(earth) < 1e-6;
  });
  // Intersect an off-centre camera ray with Earth before and after descent.
  async function surfacePoint() {
    return p.evaluate(() => {
      const { camera, sky } = sim.pickFrame();
      const eye = sky.eye.value;
      const ray = eye.clone().set(0.125, 0.15, 0).unproject(camera)
        .sub(camera.position).normalize();
      const b = -eye.dot(ray);
      return ray.multiplyScalar(b - Math.sqrt(b * b - eye.lengthSq() + 6371 ** 2))
        .add(eye).toArray();
    });
  }
  const initialPoint = await surfacePoint();
  await p.mouse.move(720, 340);
  await p.mouse.wheel(0, -Math.log(2) / (.0015 * .25));
  await p.waitForFunction(() => Math.abs(sim.view.zoom - 2) < .001);
  const finalPoint = await surfacePoint();
  assert.ok(Math.hypot(...initialPoint.map((v, i) => v - finalPoint[i])) < 0.01);
  await p.click("#reset");
  await p.keyboard.press("/");
  await p.fill("#globalSearch", "mars");
  await p.keyboard.press("Enter");
  await p.waitForFunction(() => sim.view.body === "Mars" && !sim.view.departure);
  assert.equal(await p.inputValue("#subject"), "Mars");
  assert.equal(await p.getAttribute("#track", "aria-pressed"), "false");
  // A probe is drawn in the solar scene, but must use spacecraft controls.
  // Check the actual camera after a drag, not just the UI's yaw value.
  const probes = await p.evaluate(async () =>
    (await import("/src/spacecraft/orbiters.js")).orbiters);
  for (const { name, parent, low, high } of probes) {
    await action(name, "Go to " + name);
    await p.waitForFunction((key) => sim.pickFrame().sky.bodies?.[key]?.image, parent);
    assert.ok(await p.isVisible("#telemetry"));
    assert.ok(await p.isVisible("#trackGlobe"));
    assert.ok(await p.isHidden("#relay"));
    assert.equal(await p.textContent("#map h1 span"), parent + " ground track");
    const [altitude, velocity] = await p.locator("#stats .stat > div").allTextContents();
    const [, miles, km] = altitude.replaceAll(",", "").match(/^([\d.]+) mi \(([\d.]+) km\)$/);
    const [, milesPerSecond, kmPerSecond] = velocity.match(/^([\d.]+) mi\/s \(([\d.]+) km\/s\)$/);
    const height = Number(km);
    const speed = Number(kmPerSecond);
    assert.ok(Math.abs(height / 1.609344 - Number(miles)) < 0.1);
    assert.ok(Math.abs(speed / 1.609344 - Number(milesPerSecond)) < 0.01);
    assert.ok(height >= low && height <= high, name + " altitude " + height);
    assert.ok(speed > 0 && speed < 65);
    await p.waitForFunction((name) => {
      const craft = sim.pickFrame().solarOrbiter;
      return craft?.name === name && !!craft.userData.detail?.sun.shadow.map;
    }, name);
    const triangles = await p.evaluate(() => {
      let count = 0;
      sim.pickFrame().solarOrbiter.traverseVisible((part) => {
        if (part.isMesh && part.material.map && part.castShadow && part.receiveShadow)
          count += part.geometry.index.count / 3;
      });
      return count;
    });
    assert.ok(triangles > 1000, name + " should display its textured model");
    if (name === "Mars Reconnaissance Orbiter") {
      assert.ok(speed > 3.3 && speed < 3.5);
      assert.ok(triangles > 120000, "MRO should display the textured NASA model");
    }
    await p.evaluate(() => { window.beforeDrag = sim.pickFrame().camera.quaternion.clone(); });
    await drag(640, 350, 185, 60);
    await p.waitForFunction(() =>
      !sim.view.orbitSite && beforeDrag.angleTo(sim.pickFrame().camera.quaternion) > 0.1);
    if (name !== "Mars Reconnaissance Orbiter") continue;
    await p.keyboard.down("Shift");
    await drag(640, 400, 45, 20);
    await p.keyboard.up("Shift");
    await drag(650, 380, 78, -44);
    await p.waitForFunction(() => {
      const { camera, solarOrbiter } = sim.pickFrame();
      const point = sim.view.orbitPivot?.point?.clone();
      if (!point) return false;
      const screen = solarOrbiter.localToWorld(point).project(camera);
      return Math.hypot(screen.x, screen.y) < 0.001;
    });
    await p.mouse.wheel(0, -Math.log(2) / 0.0015);
    await p.waitForFunction(() => Math.abs(sim.view.zoom - 2) < .001);
    for (const mode of ["bird", "horizon", "free", "ground", "third"]) {
      await p.click('[data-mode="' + mode + '"]');
      await p.waitForFunction((key) => sim.view.mode === key, mode);
      assert.equal(await p.inputValue("#subject"), mode === "ground" ? parent : name);
      if (mode === "bird") await p.waitForFunction(() => {
        const { camera, sky, solarOrbiter } = sim.pickFrame();
        const mars = sky.bodies.Mars.dir;
        return !solarOrbiter && camera.getWorldDirection(mars.clone()).angleTo(mars) < 1e-6;
      });
    }
  }
  assert.deepEqual(errors, []);
  await action("Earth", "Go to Earth");
  await p.click("#reset");
  await p.waitForSelector("#labels span:visible");
  await p.keyboard.press("s");
  await p.getByLabel("Place labels").uncheck();
  assert.ok(await p.isHidden("#labels"));
  await p.getByLabel("Place labels").check();
  await p.keyboard.press("s");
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
  await p.mouse.wheel(0, -Math.log(2) / (.0015 * .25));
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
  await action("Sun", "Focus Sun");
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
  await p.keyboard.press("s");
  await p.click("#restore");
  assert.equal(await p.locator("#inspect.placed").count(), 0);
  await p.keyboard.press("s");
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

  // The replay shifts the projection up. Starting an orbit after a pan
  // must not apply that shift a second time, or pick the hidden ISS.
  await p.click("#skyBtn");
  await action("Apollo 11", "Go to Apollo 11");
  await p.click("#playReplay");
  await p.selectOption("#missionDock", "bottom");
  await p.waitForFunction(() => sim.pickFrame().orbitModel?.getObjectByName("saturn"));
  assert.ok(await p.isVisible("#navball"));
  await p.keyboard.press("b");
  assert.ok(await p.isHidden("#navball"));
  await p.keyboard.press("b");
  await p.waitForSelector("#navball");
  assert.equal(await p.innerText("#navBody"), "Earth");
  assert.equal(await p.isChecked('[data-panel="#navball"]'), true);
  // Both phases were inside the old timed gap in Columbia's visibility.
  for (const t of [events.undock + 201, events.redock - 421, events.undock + 201]) {
    await p.locator("#missionScrub").evaluate(async (input, seconds) => {
      input.value = seconds;
      input.dispatchEvent(new Event("input"));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }, t);
    assert.ok(await p.evaluate(() => {
      const { camera, inspectionRoot } = sim.pickFrame();
      const csm = inspectionRoot.getObjectByName("Columbia");
      const centre = csm.getWorldPosition(camera.position.clone()).project(camera);
      return csm.visible && Math.max(Math.abs(centre.x), Math.abs(centre.y), Math.abs(centre.z)) <= 1;
    }), `Columbia should be in frame at ${t}`);
  }
  assert.equal(await p.innerText("#navBody"), "Moon");
  // Rewind from recovery to the Moon and back. The Sun is below the
  // horizon throughout entry but diffuse twilight lights the parachutes.
  async function returnView(phase) {
    await p.selectOption("#phaseJump", phase);
    await p.waitForFunction(key =>
      document.querySelector("#events [aria-current=step]")?.dataset.event === key, phase);
    return p.evaluate(() => {
      const { sky, orbitModel, inspectionRoot } = sim.pickFrame();
      const lights = inspectionRoot.parent.children;
      return {
        elevation: Math.asin(sky.eye.value.clone().normalize().dot(sky.sun.value)) * 180 / Math.PI,
        haze: sky.launchSky.value,
        direct: lights.find(light => light.isDirectionalLight).intensity,
        fill: lights.find(light => light.isHemisphereLight).intensity,
        attitude: orbitModel.quaternion.toArray(),
      };
    });
  }
  const entry = await returnView("entry");
  assert.equal(await p.innerText("#navBody"), "Earth");
  const entryDirections = await p.innerText("#navball table");
  assert.ok(entry.elevation < -29 && entry.elevation > -31 && entry.haze === 0);
  const drogue = await returnView("drogue");
  assert.ok(drogue.haze > 0.8 && drogue.fill > 0.3 && drogue.direct === 0);
  const splash = await returnView("splash");
  assert.ok(splash.elevation < -2 && splash.elevation > -4 && splash.direct === 0);
  assert.ok(splash.fill > drogue.fill);
  await returnView("touch");
  assert.equal(await p.innerText("#navBody"), "Moon");
  assert.match(await p.innerText("#navTop"), /\+90°/);
  assert.match(await p.innerText("#navTravel"), /Stationary/);
  assert.deepEqual(await returnView("entry"), entry);
  assert.equal(await p.innerText("#navball table"), entryDirections);
  assert.deepEqual(await returnView("splash"), splash);
  await p.click('[data-shortcut="panel:#navball"]');
  assert.ok(await p.isHidden("#navball"));

  // Click the actual hardware in the 1280 × 800 bottom-docked replay framing.
  // The information panel must also work with Wikipedia requests blocked.
  for (const [phase, x, y, name] of [
    ["arrive", 631, 394, "Saturn V · S-IC"],
    ["arrive", 640, 304, "Saturn V · S-II"],
    ["arrive", 618, 271, "Mobile launcher"],
    ["park", 592, 261, "Saturn V · S-IVB"],
    ["loi", 657, 316, "Columbia · Service module"],
    ["touch", 642, 278, "Eagle · Ascent stage"],
    ["flag", 520, 315, "Neil Armstrong"],
    ["flag", 805, 300, "Buzz Aldrin"],
    ["flag", 640, 224, "Lunar Flag Assembly"],
    ["splash", 640, 493, "Columbia"],
  ]) {
    await p.selectOption("#phaseJump", phase);
    await p.waitForFunction(
      (key) => document.querySelector("#events [aria-current=step]")?.dataset.event === key,
      phase,
    );
    await p.mouse.click(x, y);
    await p.waitForSelector("#inspect", { timeout: 4000 });
    assert.equal(await p.innerText("#pickName"), name);
    const info = await box("#inspect");
    assert.ok(Math.abs(info.x - x - 12) < 1.5, name + " opens beside the click");
    assert.ok(info.y >= 0 && info.y + info.height <= (await box("#mission")).y + 1,
      name + " stays above the docked timeline");
    if (phase === "loi") {
      const dockedShadow = await modelShadow();
      assert.equal(dockedShadow.id, stationShadow.id, "Reuse the fleet shadow target");
      assert.ok(dockedShadow.texel < stationShadow.texel / 3, "Fit the smaller docked craft");
      assert.ok(dockedShadow.normalBias < stationShadow.normalBias);
    }
    assert.match(await p.innerText("#pickFacts"), /^Apollo 11/);
    assert.ok((await p.innerText("#pickText")).length > 30);
    assert.ok(await p.isHidden("#pickView"));
    await p.click("#dismissPick");
  }
  await p.selectOption("#phaseJump", "park");
  await p.waitForFunction(() => document.querySelector("#events [aria-current=step]")?.dataset.event === "park");
  for (const timeline of [true, false]) {
    if (!timeline) await p.click("#exitReplay");
    await p.keyboard.down("Shift");
    await drag(630, 370, 26, timeline ? 82 : -34);
    await p.keyboard.up("Shift");
    const position = () => p.evaluate(async () => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const { camera, group } = sim.pickFrame();
      const point = group.position.clone().project(camera);
      return [640 * point.x, 400 * point.y];
    });
    const [x, y] = await position();
    await drag(630, 370, 5, 0);
    const [u, v] = await position();
    const drift = Math.hypot(u - x, v - y);
    assert.ok(drift < 5, "Apollo pan to orbit jumped " + drift + " px");
    assert.ok(await p.evaluate(() => sim.pickFrame().orbitModel !== sim.pickFrame().group));
  }

  // Mission control moves the optical centre. Compare the ring to the sky
  // renderer's actual direction, including when the dock moves mid-focus.
  await action("Artemis I", "Go to Artemis I");
  await p.click("#playReplay");
  await p.selectOption("#phaseJump", "far");
  async function checkRing(name, dock) {
    await p.selectOption("#missionDock", dock);
    await p.waitForFunction(dock => {
      const { replayShift, replayLift } = sim.pickFrame();
      return dock === "bottom" ? replayLift > 0 : dock === "left" ? replayShift > 0 : replayShift < 0;
    }, dock);
    await p.waitForSelector("#aimPoint");
    const error = await p.evaluate(name => {
      const { camera, sky } = sim.pickFrame();
      const ray = name === "Earth" ? sky.eye.value.clone().negate() : sky.moon.value.clone();
      const centre = ray.normalize().add(camera.position).project(camera);
      const ring = document.querySelector("#aimPoint").getBoundingClientRect();
      return Math.hypot(
        ring.left + ring.width / 2 - (1 + centre.x) * innerWidth / 2,
        ring.top + ring.height / 2 - (1 - centre.y) * innerHeight / 2,
      );
    }, name);
    assert.ok(error < 1, name + " ring missed by " + error + " px with the dock on the " + dock);
  }
  await action("Earth", "Focus Earth");
  await checkRing("Earth", "left");
  await checkRing("Earth", "bottom");
  await action("Moon", "Focus Moon");
  await checkRing("Moon", "left");
  await p.click('[data-mode="free"]');
  await action("Earth", "Focus Earth", "free");
  await checkRing("Earth", "right");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
