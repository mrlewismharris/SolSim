import assert from "node:assert/strict";
import { chromium } from "playwright";
import { Vector3 } from "three";
import { apollo11, events } from "../src/spacecraft/apollo-events.mjs";
import { descent } from "../src/spacecraft/apollo-descent.mjs";
import { apolloOrbit } from "../src/spacecraft/apollo-orbit.js";
import { moonBlocksColumbia } from "../src/spacecraft/apollo-columbia.mjs";
import {
  broadcastCamera,
  broadcastFrame,
  broadcastStations,
} from "../src/camera/apollo-broadcast.mjs";
import {
  stackCentre,
  crawlerHeight,
  trenchDepth,
} from "../src/spacecraft/apollo-launch.mjs";

// Reconstruct the deck from the camera target, then check the bottom
// of the crawler or flame trench against the Earth sphere.
const flightAt = (t) =>
  apolloOrbit(apollo11.start + t * 1000, new Vector3(384400, 0, 0)).pos.flight;
// The capsule should still be descending under the mains just before impact.
const beforeSplash = flightAt(events.splash - 0.1);
assert.ok(beforeSplash.speed > 0.005 && beforeSplash.speed < 0.008);
assert.ok(Math.abs(beforeSplash.altitude - beforeSplash.speed * 0.1) < 0.000001);
assert.equal(flightAt(events.splash).altitude, 0);
assert.equal(flightAt(events.splash + 1).speed, 0);

// Mission Report, table 7-VII. Position and air-relative velocity should
// agree even across the date line, the lift manoeuvre and chute deployment.
for (const [t, lat, lon] of [[events.entry, -3.19, 171.96], [events.splash, 13.3, -169.15]]) {
  const { geo } = apolloOrbit(apollo11.start + t * 1000, new Vector3(384400, 0, 0));
  assert.ok(Math.abs(geo.latitude * 180 / Math.PI - lat) < 1e-6);
  assert.ok(Math.abs(geo.longitude * 180 / Math.PI - lon) < 1e-6);
}
for (let t = events.sm; t < events.splash - 0.01; t += 0.5) {
  const { speed, altitude } = flightAt(t);
  const motion = flightAt(t + 0.01).point.distanceTo(flightAt(t - 0.01).point) / 0.02;
  assert.ok(Math.abs(motion - speed) < 0.001, "Earth return speed at " + t);
  assert.ok(altitude >= 0 && speed > 0);
}

// Track Columbia across the former visibility cutoffs and every lunar
// revolution, independently of Eagle's descent, surface stay and ascent.
const lunarCentre = new Vector3(384400, 0, 0);
let previousCSM;
for (let t = events.undock; t <= events.redock; t += 30) {
  const f = flightAt(t);
  const c = f.columbia;
  assert.ok(c.altitude > 103 && c.altitude < 119);
  assert.ok(Math.abs(c.point.distanceTo(lunarCentre) - 1737.4035 - c.altitude) < 1e-6);
  const reconstructed = f.point.clone()
    .addScaledVector(f.forward, c.offset.x / 1000)
    .addScaledVector(f.up, c.offset.y / 1000)
    .addScaledVector(f.right, c.offset.z / 1000);
  assert.ok(reconstructed.distanceTo(c.point) < 1e-6);
  if (previousCSM) {
    const speed = previousCSM.distanceTo(c.point) / 30;
    assert.ok(speed > 1.60 && speed < 1.67, `Columbia speed at ${t}`);
  }
  previousCSM = c.point;
}
const separation = (t) => flightAt(t).columbia.offset.length();
assert.ok(separation(events.undock) < 0.001);
assert.ok(Math.abs(separation(events.undock + 201) - 12.192) < 0.01);
assert.ok(separation(events.doi) > 3000);
assert.ok(separation(events.insert) > 450000);
assert.ok(separation(events.station) < 20);
assert.ok(separation(events.redock) < 0.001);
const pass = 122 * 3600 + 22 * 60 + 51;
for (const [t, hidden] of [[pass, false], [pass - 3540, true], [pass, false]]) {
  const f = flightAt(t);
  assert.equal(moonBlocksColumbia(new Vector3(), f.columbia.offset, f.altitude), hidden);
}

const deckAt = (f) =>
  f.point
    .clone()
    .multiplyScalar(1000)
    .addScaledVector(f.forward, f.padOffset.x)
    .addScaledVector(f.right, f.padOffset.z)
    .addScaledVector(f.up, f.padOffset.y - stackCentre - 1000 * f.altitude);
for (const t of [events.pad, events.arrive, events.ignite, 0]) {
  const flight = flightAt(t);
  assert.equal(flight.altitude, 0);
  const depth = t < events.arrive ? crawlerHeight : trenchDepth;
  assert.ok(Math.abs(deckAt(flight).length() - depth - 6371000) < 0.001);
}
const pad = deckAt(flightAt(0));
for (const t of [3, 10, events.pitch, 25, 60, 5])
  assert.ok(deckAt(flightAt(t)).distanceTo(pad) < 0.001);

// Broadcast cuts follow the clock in either direction, including seeks
// over multiple cameras. A tracking lens can pan, but its site stays put.
for (const [t, id] of [
  [events.pad, ""],
  [-30, "press"],
  [-11.8, "overhead"],
  [-7.7, "deck"],
  [-1.7, "pad"],
  [5.5, "tower"],
  [10, "cape"],
  [63, "patrick"],
  [events.split, "patrick"],
  [events.split + 5, ""],
  [9.9, "tower"],
  [events.ignite, "deck"],
]) {
  assert.equal(broadcastCamera("auto", t), id);
  assert.equal(broadcastCamera("", t), "");
}
for (const id of Object.keys(broadcastStations)) {
  const eyeAt = (t) => {
    const f = flightAt(t);
    const shot = broadcastFrame(id, f, 16 / 9);
    assert.ok(shot.range > 0 && shot.tangent > 0 && Number.isFinite(shot.tangent));
    return f.point.clone().addScaledVector(shot.position, 0.001);
  };
  const eye = eyeAt(0);
  assert.ok(eye.length() > 6371 && eye.length() < 6371.1);
  assert.ok(eye.distanceTo(eyeAt(160)) < 1e-9);
}

// ALSJ, GET 102:45:08 and Mission Report contact velocities in ft/s.
const sixtyFeet = descent(102 * 3600 + 45 * 60 + 8);
const contact = descent(events.touch - 0.001);
const feet = (km) => km / 0.0003048;
assert.ok(Math.abs(feet(sixtyFeet.altitude) - 60) < 0.001);
assert.ok(Math.abs(feet(sixtyFeet.forward) - 2) < 0.001);
assert.ok(Math.abs(feet(contact.forward)) < 0.001);
assert.ok(Math.abs(feet(contact.right) + 2.1) < 0.001);
assert.ok(Math.abs(feet(contact.down) - 1.7) < 0.001);
assert.equal(descent(events.touch).speed, 0);
assert.equal(descent(events.touch).altitude, 0);
for (let t = events.pdi + 0.01; t < events.touch - 0.01; t += 0.125) {
  const sample = descent(t),
    before = descent(t - 0.005),
    after = descent(t + 0.005);
  assert.ok(sample.down >= 0 && sample.forward >= 0 && sample.altitude >= 0);
  const scale = 1 + sample.altitude / 1737.4;
  const speed =
    Math.hypot(
      before.altitude - after.altitude,
      (before.along - after.along) * scale,
      (before.across - after.across) * scale,
    ) / 0.01;
  assert.ok(Math.abs(sample.speed - speed) < 0.00001);
}

for (const [i, [key, time]] of apollo11.events.entries()) {
  if (i) assert.ok(time > apollo11.events[i - 1][1], key);
}
assert.equal(Object.keys(events).length, apollo11.events.length);
const browser = await chromium.launch({
  args:
    process.platform === "darwin"
      ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
      : ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 850 },
    deviceScaleFactor: 0.6,
  });
  const errors = [],
    models = new Set();
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (/Shader Error|THREE.GLTFLoader/.test(msg.text()))
      errors.push(msg.text());
  });
  page.on("response", (res) => {
    if (res.url().includes("/apollo/") && res.ok()) models.add(res.url());
  });
  await page.goto(process.env.ORBIT_URL || "http://127.0.0.1:8080");
  await page.keyboard.press("/");
  await page.fill("#globalSearch", "Apollo 11");
  await page
    .getByRole("button", { name: "Go to Apollo 11", exact: true })
    .click();
  await page.click("#playReplay");
  assert.equal(await page.inputValue("#subject"), "apollo11");
  assert.equal(
    await page.locator("#events button").count(),
    apollo11.events.length,
  );
  assert.ok(await page.isHidden("#followBooster"));
  assert.ok(await page.isVisible("#missionTop #guideStart"));
  // Check both spacecraft's labels before dragging the track over the panel.
  const initialTime = await page.inputValue("#missionScrub");
  await page.selectOption("#phaseJump", "pdi");
  const panel = page.locator("#engineStatus");
  await panel.locator('[data-stage="descent"]').waitFor();
  const tip = panel.locator('[role="tooltip"]');
  for (const [group, fullName] of [
    ["service", "Service Propulsion System"],
    ["columbia", "Command and Service Module Reaction Control System"],
    ["eagle", "Lunar Module Reaction Control System"],
  ]) {
    await panel.locator(`[data-stage="${group}"] .engineName strong`).hover();
    assert.equal(await tip.innerText(), fullName);
    const box = await tip.boundingBox();
    assert.ok(box.y + box.height < (await panel.boundingBox()).y);
  }
  await page.mouse.move(0, 0);
  await tip.waitFor({ state: "hidden" });
  await page.locator("#missionScrub").fill(initialTime);
  await panel.locator('[data-stage="first"]').waitFor();
  const track = page.locator("#map");
  for (const dock of ["left", "right", "bottom", "left"]) {
    await page.selectOption("#missionDock", dock);
    const before = await track.boundingBox();
    const title = await track.locator("h1").boundingBox();
    const x = Math.round(title.x + 40), y = Math.round(title.y + title.height / 2);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 35, y - 25, { steps: 3 });
    const moved = await track.boundingBox();
    await page.mouse.up();
    assert.ok(Math.abs(moved.x - before.x - 35) < 1, dock + " track drag X");
    assert.ok(Math.abs(moved.y - before.y + 25) < 1, dock + " track drag Y");
    assert.ok(Math.abs(moved.width - before.width) < 1, dock + " track width");
    assert.ok(Math.abs(moved.height - before.height) < 1, dock + " track height");
  }
  const auto = page.getByRole("checkbox", { name: "Auto-Switch Cameras" });
  const camera = page.locator("#broadcastCamera");
  assert.ok(!(await auto.isChecked()));
  await auto.check();
  for (const [phase, id] of [
    ["ignite", "deck"],
    ["lift", "pad"],
    ["split", "patrick"],
    ["park", ""],
    ["step", "eva"],
    ["mobility", "eva"],
    ["littleWest", "eva"],
    ["ascent", ""],
    ["ignite", "deck"],
  ]) {
    await page.selectOption("#phaseJump", phase);
    await page.waitForFunction(
      (id) => document.querySelector("#broadcastCamera").value === id, id,
    );
    assert.equal(await camera.isEnabled(), !!id);
    if (phase === "lift") {
      assert.equal(await page.locator('#engineStatus [data-stage="first"] .lit').count(), 5);
      assert.equal(await page.locator('#engineStatus [data-stage="second"] .lit').count(), 0);
    }
    assert.ok(await auto.isChecked());
  }
  await camera.selectOption("press");
  // The linked control reflects the new camera on the next render.
  await page.waitForFunction(() => !document.querySelector("#autoBroadcast").checked);
  await page.selectOption("#phaseJump", "lift");
  assert.equal(await camera.inputValue(), "press");
  await auto.check();
  await auto.uncheck();
  await page.waitForFunction(() => document.querySelector("#broadcastCamera").value === "");
  for (const [key, expected] of Object.entries({
    pad: "1969-05-20T16:30:00",
    arrive: "1969-05-20T23:46:00",
    lift: "1969-07-16T13:32:00",
    park: "1969-07-16T13:43:49",
    tli: "1969-07-16T16:16:16",
    dock: "1969-07-16T16:56:03",
    loi: "1969-07-19T17:21:50",
    undock: "1969-07-20T17:44:00",
    touch: "1969-07-20T20:17:39",
    step: "1969-07-21T02:56:15",
    flag: "1969-07-21T03:41:43",
    ascent: "1969-07-21T17:54:00",
    redock: "1969-07-21T21:35:00",
    tei: "1969-07-22T04:55:42",
    entry: "1969-07-24T16:35:05",
    splash: "1969-07-24T16:50:35",
  })) {
    await page.selectOption("#phaseJump", key);
    await page.waitForFunction(
      (key) =>
        document.querySelector("#events [aria-current=step]")?.dataset.event ===
        key,
      key,
      { timeout: 7000 },
    );
    assert.equal(await page.innerText("#clock"), expected.slice(11));
    assert.equal(
      new Date((await page.inputValue("#when")) + "Z")
        .toISOString()
        .slice(0, 19),
      expected,
    );
    if (
      process.env.LUNAR_SHOTS &&
      ["touch", "step", "flag", "ascent"].includes(key)
    ) {
      await page.screenshot({ path: "screenshots/apollo-" + key + ".png" });
    }
    await page.waitForSelector("#apolloTrack canvas", { state: "visible" });
    if (key === "park") {
      assert.match(await page.innerText("#flightHeight"), / mi \([\d,.]+ km\)$/);
      assert.match(await page.innerText("#flightSpeed"), / mph \([\d,]+ km\/h\)$/);
    }
    if (key === "flag") {
      await page.waitForFunction(() => {
        const readout = document.querySelector("#lunarStats");
        return !readout.hidden && readout.innerText.includes("23.47314° E");
      });
      assert.match(await page.innerText("#lunarStats"), /0\.0 m/);
      assert.match(await page.innerText("#lunarStats"), /0\.67416° N/);
      assert.match(await page.innerText("#stats"), /Earth altitude/);
      await page.waitForFunction(() => document.querySelector("#apolloTrack").innerText.includes("Parkes"));
      await page.click('#apolloTrack button[value="Columbia"]');
      await page.waitForFunction(() =>
        document.querySelector("#flightStage").innerText.includes("Columbia") &&
        document.querySelector("#lunarStats").innerText.includes(" mi (") &&
        document.querySelector('#apolloTrack button[value="Columbia"]').getAttribute("aria-pressed") === "true"
      );
      await page.click('#apolloTrack button[value="Eagle"]');
      await page.waitForFunction(() => document.querySelector("#lunarStats").innerText.includes("0.0 m"));
      const focus = name => page.getByRole("button", { name: "Focus " + name, exact: true });
      await focus("Columbia").click();
      await page.waitForSelector('#aimPoint.obscured[data-craft="Columbia · Behind Moon"]');
      await page.locator("#missionScrub").fill(String(pass));
      await page.waitForSelector('#aimPoint.satelliteTarget[data-craft="Columbia"]');
      const marker = await page.locator("#aimPoint").boundingBox();
      assert.ok(marker.y > 0 && marker.y < page.viewportSize().height / 2);
      await focus("Eagle").click();
      await page.waitForSelector('#aimPoint.satelliteTarget[data-craft="Eagle"]');
      assert.equal(await page.getAttribute('#apolloTrack button[value="Columbia"]', "aria-pressed"), "true");
      await focus("Eagle").click();
      assert.ok(await page.isHidden("#aimPoint"));
      await focus("Columbia").click();
    }
    if (key === "redock") {
      await page.waitForSelector('#apolloTrack [data-focus]', { state: "hidden" });
      assert.ok(await page.isHidden("#aimPoint"));
    }
    if (key === "entry")
      await page.waitForSelector("#lunarStats", { state: "hidden" });
  }
  // The UTC display must show the very same frame as the mission scrubber.
  // At 10,000× even a 150 ms UI delay is 25 minutes of simulated flight.
  await page.selectOption("#phaseJump", "touch");
  for (const rate of ["-10000", "10000"]) {
    await page.selectOption("#missionRate", rate);
    if (rate === "-10000") {
      assert.equal(await page.getAttribute("#playReplay", "title"), "Play");
      await page.click("#playReplay");
    }
    const frames = await page.evaluate(async () => {
      const samples = [];
      for (let i = 0; i < 8; i++) {
        await new Promise(requestAnimationFrame);
        samples.push([Number(document.querySelector("#missionScrub").value),
          document.querySelector("#clock").textContent]);
      }
      return samples;
    });
    assert.ok((frames.at(-1)[0] - frames[0][0]) * Number(rate) > 0);
    for (const [elapsed, utc] of frames)
      assert.equal(utc, new Date(apollo11.start + Math.round(elapsed * 1000)).toISOString().slice(11, 19));
  }
  await page.click("#playReplay");
  await page.selectOption("#phaseJump", "flag");
  await page.selectOption("#missionRate", "-10");
  await page.click("#playReplay");
  await page.waitForFunction(
    () =>
      document.querySelector("#events [aria-current=step]")?.dataset.event ===
      "wind",
  );
  await page.click("#playReplay");
  await page.click("#exitReplay");
  await page.click("#launchSelected");
  await page.click("#restartReplay");
  await page.waitForFunction(() =>
    document.querySelector("#missionTime").textContent.startsWith("T−00:00:0"),
  );
  await page.click("#skyBtn");
  await page.selectOption("#subject", "ISS");
  assert.ok(await page.isHidden("#mission"));
  assert.equal(models.size, 4);
  assert.deepEqual(errors, []);
  console.log(
    apollo11.events.length,
    "ordered events, UTC anchors, models, reverse playback and exit verified",
  );
} finally {
  await browser.close();
}
