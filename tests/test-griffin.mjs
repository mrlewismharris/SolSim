import { clock } from "../src/spacecraft/missions.js";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";
import { Mesh, PerspectiveCamera, Quaternion, Raycaster, Vector3 } from "three";
import {
  GeoVector,
  Rotation_EQJ_EQD,
  RotateVector,
  SiderealTime,
} from "astronomy-engine";
import { griffin1, events as e } from "../src/spacecraft/griffin-events.mjs";
import { griffinOrbit, griffinRotation } from "../src/spacecraft/griffin-orbit.js";
import { drawGriffin } from "../src/spacecraft/griffin-models.js";
import { griffinAvailable, griffinCamera, griffinCameras, griffinFrame } from "../src/camera/griffin-broadcast.mjs";

function at(t) {
  const d = new Date(griffin1.start + t * 1000);
  const v = RotateVector(Rotation_EQJ_EQD(d), GeoVector("Moon", d, true));
  const moon = new Vector3(v.x, v.z, -v.y)
    .multiplyScalar(149597871)
    .applyAxisAngle(new Vector3(0, 1, 0), (-SiderealTime(d) * Math.PI) / 12);
  return griffinOrbit(d, moon).pos.flight;
}
assert.equal(Object.keys(e).length, griffin1.events.length);
const pad = at(e.pad);
assert(pad.point.distanceTo(at(0).point) < 1e-8, "stationary countdown");
for (const t of [0, 10, 35]) {
  const flight = at(t);
  const base = flight.point.clone().addScaledVector(flight.stack.pad, .001);
  assert(base.distanceTo(pad.point.clone().addScaledVector(pad.stack.pad, .001)) < 1e-8);
}
for (const [t, id] of [
  [e.pad, "press"], [-30, "banana"], [-5, "engines"], [0, "perimeter"],
  [12, "beach"], [56, "patrick"], [e.sideSep, "boosters"], [e.split, "upper"],
  [230, "core"], [e.ses + 1, "upper"], [e.fairing, "payload"], [e.park, "upper"], [1200, ""],
  [e.tli, "upper"], [e.detach, "payload"], [e.detach + 6, "griffin"],
  [e.detach + 25, ""], [e.sideSep, "boosters"],
]) {
  assert.equal(griffinCamera("auto", t), id, "broadcast at " + t);
  const flight = at(t);
  for (const [key, camera] of Object.entries(griffinCameras)) {
    if (!griffinAvailable(t, key)) {
      assert.equal(griffinCamera(key, t), "");
      continue;
    }
    const shot = griffinFrame(key, flight, .55);
    assert(shot.range > 0 && Number.isFinite(shot.tangent) && shot.tangent > 0);
    assert(shot.target.clone().sub(shot.position).normalize().cross(shot.up).length() > .001);
    assert(flight.point.clone().addScaledVector(shot.position, .001).distanceTo(shot.eye) < 1e-8);
    if (camera.eye) assert(shot.eye.equals(camera.eye));
  }
}
for (const [i, [key, t]] of griffin1.events.entries()) {
  if (i) assert(t > griffin1.events[i - 1][1], key);
  const state = at(t);
  assert(state.speed >= 0 && state.altitude >= 0, key);
  assert(Math.abs(state.right.length() - 1) < 1e-6, key);
  assert(at(t - 0.01).point.distanceTo(at(t + 0.01).point) < 1, key);
}
// Check the animated thrust axis and speed against independent samples
// of the flight path in the Moon's rotating frame.
function lunarVector(flight, v) {
  const { face, pole, east } = flight.axes;
  return new Vector3(v.dot(face), v.dot(pole), -v.dot(east));
}
const lunarPosition = f => lunarVector(f, f.up).multiplyScalar(1737.4 + f.altitude);
assert(Math.abs(at(e.pdi - .001).speed - at(e.pdi).speed) < 1e-6, "no speed jump at ignition");
for (let t = e.pdi; t < e.touch; t++) {
  const f = at(t), next = at(t + 1);
  assert(f.altitude >= next.altitude);
  assert(f.speed >= next.speed);
  assert(f.pitch >= next.pitch && f.pitch - next.pitch < 1, "smooth pitch at " + t);
  if (t === e.pdi) continue;
  const a = lunarPosition(at(t - .1)), b = lunarPosition(at(t + .1));
  assert(Math.abs(a.distanceTo(b) * 5 - f.speed) < 1e-6, "descent speed at " + t);
  const rotation = griffinRotation(f, new Quaternion(), new Vector3(0, 1, 0));
  const top = new Vector3(0, 1, 0).applyQuaternion(rotation);
  if (t < e.vertical) assert(top.x < 0, "still braking at " + t);
  else {
    assert(Math.abs(f.lunarGeo.longitude + 32 * Math.PI / 180) < 1e-9);
    assert(Math.abs(f.lunarGeo.latitude + 85.5 * Math.PI / 180) < 1e-9);
    assert.equal(top.y, 1);
  }
  const r = lunarPosition(f);
  const thrust = a.add(b).addScaledVector(r, -2).multiplyScalar(100)
    .addScaledVector(r, 4902.8 / r.length() ** 3);
  const direction = f.forward.clone().multiplyScalar(top.x).addScaledVector(f.up, top.y).addScaledVector(f.right, top.z);
  if (thrust.dot(r) > 0)
    assert(lunarVector(f, direction).angleTo(thrust) < .001, "thrust follows braking at " + t);
}
assert(at(e.hazard).pitch > 30 && at(e.divert).pitch > 15);
assert.equal(at(e.touch).speed, 0);
assert(at(e.drive + 45).speed > 0);
assert(at(e.cube + 30).speed > 0);
assert(at(e.beacon + 45).speed > 0);
assert.equal(at(e.beacon + 100).speed, 0);
assert(Math.abs(at(e.end).lunarGeo.latitude + (85.5 * Math.PI) / 180) < 1e-8);
assert(Math.abs(at(e.end).lunarGeo.longitude + (32 * Math.PI) / 180) < 1e-8);
assert.equal(at(e.end).altitude, 0);
assert.equal(at(e.wheels).surface.flip.y, 0);
for (let t = e.flip; t < e.wheels; t += 0.05) {
  const { flip, tilt } = at(t).surface;
  assert(flip.y >= 0.75 * Math.sin(tilt) - 1e-6, "front wheels above ground");
  const rearZ = flip.z - 0.75 * Math.cos(tilt);
  const rearY = flip.y + 0.345 + 0.75 * Math.sin(tilt);
  assert(
    Math.hypot(Math.max(0, rearZ - 1.345), Math.max(0, rearY - 2.084)) >= 0.345,
    "rear wheels clear deck",
  );
}
assert.equal(at(e.free).surface.cube.y, 0);
assert(at(e.cube + 30).surface.cube.y > 0);
assert(at(e.end).surface.flip.z > 30);
assert(at(e.end).surface.cube.x > 7);
assert.deepEqual(at(e.touch).surface, at(e.pad).surface);
// Check the actual scene transforms without a GPU. Stub only texture paint,
// GPU capability checks and draws, and revisit release after free flight.
{
  const paint = {
    fillRect() {}, fillText() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {},
    createRadialGradient: () => ({ addColorStop() {} }),
  };
  globalThis.document = { createElement: () => ({ getContext: () => paint }) };
  globalThis.matchMedia = () => ({ matches: false });
  const renderer = {
    shadowMap: { enabled: true }, capabilities: { maxTextureSize: 2048 }, compile() {}, render() {},
  };
  const camera = new PerspectiveCamera();
  const axis = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.7);
  const sun = new Vector3(0, 1, 0);
  camera.position.set(0, 0, 350);
  camera.updateMatrixWorld();
  function padAt(t) {
    const scene = drawGriffin(renderer, camera, at(t), axis, sun);
    const pad = scene.getObjectByName("LC-39A · Falcon Heavy");
    const fire = scene.getObjectByName("Merlin exhaust");
    const clouds = [];
    pad.traverseVisible(mesh => {
      const geometry = mesh.geometry;
      if (!geometry?.attributes.centre) return;
      const { centre, parameters } = geometry.attributes;
      for (let i = 0; i < geometry.instanceCount; i++)
        clouds.push([centre.getX(i), centre.getY(i), centre.getZ(i), centre.getW(i), parameters.getY(i)]);
    });
    return { clouds, power: fire.intensity, tilt: pad.getObjectByName("Transporter erector").rotation.z };
  }
  const cold = padAt(-30);
  assert(cold.clouds.length && cold.power === 0, "cold vents before ignition");
  const lift = padAt(2);
  assert(lift.power > 0 && lift.tilt > cold.tilt, "hot plume and retracting strongback");
  for (const direction of [-1, 1])
    assert(lift.clouds.some(p => direction*p[2] > 75 && p[1] < 25), "steam clears both trench exits");
  const trail = padAt(20);
  assert(trail.clouds.length && trail.power === 0, "steam lingers after the light fades");
  assert.deepEqual(padAt(2), lift, "replay clock restores the entire smoke field");
  assert.equal(padAt(e.maxq).power, 0, "jumping away extinguishes the launch light");
  function jetsAt(t) {
    const scene = drawGriffin(renderer, camera, at(t), axis, sun);
    const jets = [];
    scene.traverseVisible(mesh => {
      const u = mesh.material?.uniforms;
      if (u?.nozzle && u.power?.value > 0) jets.push(u);
    });
    return jets;
  }
  function shimmerAt(t) {
    const scene = drawGriffin(renderer, camera, at(t), axis, sun);
    const strengths = [];
    scene.traverseVisible(mesh => {
      if (mesh.material?.defines?.HEAT) strengths.push(mesh.material.uniforms.strength.value);
    });
    return strengths;
  }
  assert.deepEqual(shimmerAt(e.ignite), []);
  assert.deepEqual(shimmerAt(0), [1, 1, 1], "one heat volume per firing core");
  assert.deepEqual(shimmerAt(e.sideCut), [], "thin air no longer distorts the view");
  assert.deepEqual(shimmerAt(0), [1, 1, 1], "rewind restores heat distortion");
  assert.equal(jetsAt(e.ignite).length, 0);
  const lighting = jetsAt(e.ignite + .5)[0].power.value;
  assert.ok(lighting > 0 && lighting < 1, "light builds while still on the pad");
  const jets = jetsAt(0);
  assert.equal(jets.length, 27);
  assert.equal(new Set(jets.map(u => u.seed.value)).size, 27, "independent exhaust on all cores");
  assert.ok(jets.every(u => u.extent.value < u.reach.value), "pad limits the exhaust");
  assert.ok(jets.every(u => u.ambient.value === 1 && u.power.value === 1));
  const padSpread = jets[0].spread.value;
  const climbing = jetsAt(e.maxq)[0];
  assert.ok(climbing.ambient.value > 0 && climbing.ambient.value < 1);
  assert.ok(climbing.spread.value > padSpread, "jets expand as air pressure falls");
  assert.equal(jetsAt(e.sideCut).length, 9);
  assert.ok(jetsAt(e.sideCut)[0].ambient.value < .001);
  assert.equal(jetsAt(e.meco).length, 0);
  assert.equal(jetsAt(e.ses + 2).length, 1);
  assert.equal(jetsAt(e.pdi + 5).length, 7);
  assert.equal(jetsAt(e.touch).length, 0);
  // Sample the moving dust against the actual triangles in landing-site metres.
  const landing = drawGriffin(renderer, camera, at(e.touch - 1), axis, sun);
  const grains = landing.getObjectByName("Griffin-1").getObjectByProperty("isPoints", true);
  const terrain = new Mesh(grains.parent.children.find(o => o.userData.pickSurface).geometry);
  const down = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
  const points = grains.geometry.attributes.position;
  for (let i = 0; i < points.count; i += 47) {
    down.ray.origin.set(points.getX(i), 5, points.getZ(i));
    const [hit] = down.intersectObject(terrain);
    assert.ok(points.getY(i) >= hit.point.y + grains.material.size / 2 - 1e-5);
  }
  assert.equal(jetsAt(0).length, 27, "rewind relights both side boosters");
  assert.equal(jetsAt(0)[0].ambient.value, 1, "rewind restores pad pressure");
  function spillAt(t) {
    const scene = drawGriffin(renderer, camera, at(t), axis, sun);
    assert.equal(scene.getObjectsByProperty("name", "Interstage interior").length, 1,
      "only the centre core has an open interstage");
    return scene.getObjectByName("Falcon engine spill").intensity;
  }
  assert.ok(spillAt(e.sideSep + 1) > 0, "centre engines light the departing side boosters");
  assert.equal(spillAt(e.split), 0);
  const spill = spillAt(e.ses + 3);
  assert.ok(spill > spillAt(e.ses + 9), "interstage light falls off with separation");
  assert.equal(spillAt(e.park), 0);
  assert.equal(spillAt(e.ses + 3), spill, "rewind restores engine light");
  function separation(t) {
    const scene = drawGriffin(renderer, camera, at(t), axis, sun);
    scene.updateMatrixWorld();
    const mount = scene.getObjectByName("Griffin payload adapter");
    const lander = scene.getObjectByName("Griffin-1");
    assert.equal(lander.visible, t >= e.fairing);
    if (t < e.detach) assert.equal(lander.parent, mount);
    const relative = mount.matrixWorld.clone().invert().multiply(lander.matrixWorld);
    if (t <= e.detach) {
      const rotation = new Quaternion().setFromRotationMatrix(relative);
      assert.ok(rotation.angleTo(new Quaternion()) < 1e-6, "aligned at " + t);
    }
    return new Vector3().setFromMatrixPosition(relative);
  }
  for (const t of [e.fairing - 1, e.fairing, e.fairing + 3, e.park, e.tli, e.cutoff,
    e.detach - .01, e.detach]) assert.ok(separation(t).length() < 1e-6, "seated at " + t);
  assert.ok(separation(e.detach + 2).distanceTo(new Vector3(0, 1.7, 0)) < 1e-6);
  separation(e.acquire + 120);
  assert.ok(separation(e.fairing + 3).length() < 1e-6, "rewind restores the attachment");
  delete globalThis.document;
  delete globalThis.matchMedia;
}
console.log("Validated", griffin1.events.length, "events");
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
    deviceScaleFactor: process.env.GRIFFIN_SHOTS ? 1.25 : 0.65,
  });
  const errors = [];
  page.on("pageerror", (err) => {
    errors.push(err.message);
    console.error(err.message);
  });
  page.on("console", (msg) => {
    if (/Shader Error|WebGL.*INVALID|mergeGeometries.*failed/.test(msg.text()))
      errors.push(msg.text());
  });
  await page.route("**/api/tle", (r) =>
    r.fulfill({ path: "data/fallback.txt" }),
  );
  await page.goto(server.resolvedUrls.local[0]);
  await page.keyboard.press("/");
  await page.fill("#globalSearch", "Griffin-1");
  await page
    .getByRole("button", { name: "Go to Griffin-1", exact: true })
    .click();
  await page.click("#playReplay");
  assert.equal(await page.inputValue("#subject"), "griffin1");
  assert.equal(await page.innerText("#motionType"), "PREDICTED");
  const auto = page.getByRole("checkbox", { name: "Auto-Switch Cameras", exact: true });
  const camera = page.locator("#broadcastCamera");
  assert.equal(await camera.locator("optgroup").count(), 2);
  await auto.check();
  for (const [key, expected] of [
    ["lift", "perimeter"], ["sideSep", "boosters"], ["split", "upper"],
    ["fairing", "payload"], ["detach", "payload"], ["mcc", ""], ["lift", "perimeter"],
  ]) {
    await page.selectOption("#phaseJump", key);
    await page.waitForFunction(id => document.querySelector("#broadcastCamera").value === id, expected);
    assert(await auto.isChecked());
    if (key === "lift" || key === "sideSep") {
      const lit = await page.locator("#engineStatus > div").evaluateAll(
        cards => cards.map(card => card.querySelectorAll(".lit").length));
      assert.deepEqual(lit, key === "lift" ? [9, 9, 9] : [0, 9, 0]);
    }
  }
  assert(await camera.locator('option[value="core"]').isDisabled());
  await camera.selectOption("banana");
  await page.waitForFunction(() => !document.querySelector("#autoBroadcast").checked);
  assert.equal(await camera.inputValue(), "banana");
  await camera.selectOption("");
  await page.waitForSelector("#navball");
  assert.equal(
    await page.locator("#events [data-source=Predicted]").count(),
    griffin1.events.length,
  );
  for (const key of [
    "lift",
    "sideSep",
    "fairing",
    "park",
    "tli",
    "detach",
    "mcc",
    "loi",
    "pdi",
    "touch",
    "flip",
    "drive",
    "cube",
    "beacon",
    "lidar",
    "pull",
    "end",
    "touch",
  ]) {
    await page.selectOption("#phaseJump", key);
    await page.waitForSelector(
      '#events [aria-current=step][data-event="' + key + '"]',
    );
    if (key === "lift") assert.equal(await page.innerText("#navBody"), "Earth");
    if (key === "touch") {
      assert.equal(await page.innerText("#navBody"), "Moon");
      assert.match(await page.innerText("#navTravel"), /Stationary/);
    }
    if (process.env.GRIFFIN_SHOTS)
      await page.screenshot({ path: "screenshots/griffin-" + key + ".png" });
    console.log(key, await page.innerText("#flightData"));
  }
  for (const [name, time] of [
    ["fairing-open", e.fairing + 3],
    ["separated", e.detach + 5],
    ["braking", e.hazard],
    ["vertical", e.vertical + 5],
    ["egress", e.flip + 7],
    ["lowering", e.cube + 30],
    ["mapping", e.lidar + 70],
    ["traction", e.pull + 20],
  ]) {
    await page.locator("#missionScrub").fill(String(time));
    await page.waitForFunction(
      (seconds) =>
        document.querySelector("#missionTime").textContent === seconds,
      clock(time),
    );
    if (name === "mapping" || name === "traction")
      assert.match(await page.innerText("#navTravel"), /\d{3}°/);
    if (name === "braking") {
      const elevation = parseInt(await page.innerText("#navTop td:last-child"));
      assert(elevation > 35 && elevation < 65, "retrograde thrust during hazard detection");
    }
    if (name === "vertical") {
      assert.equal(await page.innerText("#navTop td:last-child"), "+90°");
      assert.equal(await page.innerText("#navTravel td:last-child"), "-90°");
    }
    if (process.env.GRIFFIN_SHOTS) {
      await page.keyboard.press("h");
      await page.screenshot({ path: "screenshots/griffin-" + name + ".png" });
      await page.keyboard.press("h");
    }
  }
  await page.selectOption("#phaseJump", "cube");
  await page.selectOption("#missionRate", "-1");
  assert.equal(await page.getAttribute("#playReplay", "title"), "Play");
  await page.click("#playReplay");
  await page.waitForSelector("#events [aria-current=step][data-event=drive]");
  await page.click("#playReplay");
  await page.selectOption("#phaseJump", "end");
  await page.selectOption("#missionRate", "1");
  await page.click("#playReplay");
  await page.waitForFunction(
    () => document.querySelector("#playReplay").title === "Play",
  );
  assert.equal(await page.innerText("#missionTime"), "T+456:00:00");
  await page.setViewportSize({ width: 390, height: 844 });
  assert(
    await page
      .locator("#mission")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  );
  await page.setViewportSize({ width: 1360, height: 850 });
  await page.click("#menuBtn");
  await page.click("#exploreMissions");
  await page.click('#missionList button[value="apollo11"]');
  await page.click("#standardLaunch");
  assert.equal(await page.innerText("#motionType"), "RECONSTRUCTED");
  assert.equal(await page.innerText("#broadcastLabel"), "Auto-Switch Cameras");
  assert.equal(await camera.locator("optgroup").count(), 0);
  assert.equal(
    await page.locator("[data-event=lift] small").getAttribute("data-source"),
    "Recorded",
  );
  assert.equal(
    await page.locator("[data-event=mains] small").getAttribute("data-source"),
    "Reconstructed",
  );
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server.close();
}
