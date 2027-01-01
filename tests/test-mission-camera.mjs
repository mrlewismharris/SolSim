import assert from "node:assert/strict";
import { Vector3 } from "three";
import { createMissionCamera } from "../src/ui/mission-camera.mjs";
import { flight, payloadOrbit, starlink62, times } from "../src/spacecraft/missions.js";
import { starlink313 } from "../src/spacecraft/starship-flight.js";
import { apollo11 } from "../src/spacecraft/apollo-events.mjs";
import { apolloOrbit } from "../src/spacecraft/apollo-orbit.js";
import { broadcastCamera } from "../src/camera/apollo-broadcast.mjs";
import { flight16Subjects } from "../src/camera/starship-broadcast.mjs";

const ui = {
  followBooster: { checked: false }, followShip: { checked: false },
  cameraSubject: {}, showEventSubject: {}, resumeCamera: {},
};
const view = { broadcast: "" };
let columbia = false;
const controls = createMissionCamera(view, mode => { view.broadcast = mode; }, {
  isColumbia: () => columbia,
  setColumbia: enabled => { columbia = enabled; },
}, id => ui[id]);

// Standard launch follows recovery immediately. Explicitly choosing the
// upper stage keeps it visible and offers a switch without changing time.
const falcon = times(starlink62);
controls.reset(starlink62, falcon);
function jumpFalcon(key) {
  controls.jump(starlink62, key);
  const t = falcon[key];
  const state = flight(starlink62, t, ui.followBooster.checked);
  controls.update(starlink62, state, "", starlink62.start + t * 1000);
  return state;
}
for (const key of ["entry", "entryEnd", "landing", "touch"]) {
  assert.equal(jumpFalcon(key).booster, true);
  assert.equal(ui.showEventSubject.hidden, true);
}
assert.equal(jumpFalcon("touch").altitude, 0);
assert.equal(jumpFalcon("touch").speed, 0);
assert.equal(flight(starlink62, 0).speed, 0);
assert.ok(flight(starlink62, falcon.touch - 0.1, true).speed > 0);
assert.equal(jumpFalcon("seco").booster, false);
ui.followBooster.checked = false;
controls.override("booster");
assert.equal(jumpFalcon("touch").booster, false);
assert.equal(ui.showEventSubject.textContent, "Show booster");
ui.showEventSubject.onclick();
assert.equal(jumpFalcon("touch").booster, true);
controls.enableAuto();
controls.override("drag");
view.broadcast = "";
jumpFalcon("landing");
assert.equal(ui.resumeCamera.hidden, false);
assert.equal(ui.cameraSubject.textContent, "Manual · Booster");
ui.resumeCamera.onclick();
assert.equal(view.broadcast, "auto");
controls.jump(starlink62, "landing");
ui.followBooster.checked = false;
controls.follow(starlink62, starlink62.start + (falcon.landing - 4) * 1000);
assert.equal(ui.followBooster.checked, true);
// Drags during the early grid-fin feed must stay on the same stage.
const early = flight(starlink62, 220, "broadcast");
controls.update(starlink62, early, "fins", starlink62.start + 220000);
controls.override("drag");
view.broadcast = "";
const dragged = flight(starlink62, 220, controls.recoveryFeed() ? "broadcast" : true);
assert.deepEqual(dragged, early);
controls.update(starlink62, early, "", starlink62.start + falcon.fairing * 1000);
assert.equal(ui.showEventSubject.textContent, "Show upper stage");
ui.showEventSubject.onclick();
assert.equal(controls.recoveryFeed(), false);

// The final deck feed is still on the landed booster after SECO.
for (const t of [falcon.seco, 549]) {
  controls.enableAuto();
  const deck = flight(starlink62, t, "broadcast");
  assert.ok(deck.booster);
  controls.update(starlink62, deck, "deck", starlink62.start + t * 1000);
  controls.override("drag");
  view.broadcast = "";
  assert.ok(controls.recoveryFeed());
  assert.deepEqual(flight(starlink62, t, "broadcast"), deck);
}

// Both Flight 16 preferences may remain enabled. Only the active vehicle
// should appear in the indicator, including during reverse navigation.
view.broadcast = "";
ui.followBooster.checked = false;
const starship = times(starlink313);
controls.reset(starlink313, starship);
// Retain the user's late payload, but offer a route to the first satellite.
let switched = 0;
ui.starlinkPayload = {
  value: starlink313.payloads.at(-1).id,
  dispatchEvent(event) { assert.equal(event.type, "change"); switched++; },
};
for (const key of ["deploy", "arrays"]) {
  const date = new Date(starlink313.start + starship[key] * 1000);
  const state = payloadOrbit(starlink313.payloads.at(-1), date, null, null).pos.flight;
  controls.jump(starlink313, key);
  controls.update(starlink313, state, "", date);
  assert.equal(ui.starlinkPayload.value, starlink313.payloads.at(-1).id);
  assert.equal(ui.showEventSubject.textContent, "Show first V3");
}
ui.showEventSubject.onclick();
assert.equal(switched, 1);
assert.equal(ui.starlinkPayload.value, starlink313.payloads[0].id);
for (const key of ["touch", "deorbit", "touch", "shipCatch", "boostback"]) {
  if (key === "boostback") controls.enableAuto();
  controls.jump(starlink313, key);
  const t = starship[key], date = new Date(starlink313.start + t * 1000);
  if (view.broadcast) ui.followBooster.checked = flight16Subjects(t, starship).booster;
  controls.follow(starlink313, date);
  const state = payloadOrbit(starlink313.payloads[0], date, null, null,
    ui.followBooster.checked, ui.followShip.checked).pos.flight;
  controls.update(starlink313, state, "", date);
  assert.equal(state.stage, ["touch", "boostback"].includes(key) ? "Booster 23" : "Ship 43");
  assert.equal(ui.cameraSubject.textContent, (view.broadcast ? "Auto" : "Viewing") + " · " + state.stage);
  assert.equal(ui.showEventSubject.hidden, true);
}

const apollo = times(apollo11);
const moon = new Vector3(372000, 71000, -54000);
controls.reset(apollo11, apollo);
function apolloFrame(key) {
  const date = apollo11.start + apollo[key] * 1000;
  controls.follow(apollo11, date);
  const f = apolloOrbit(date, moon, columbia).pos.flight;
  const camera = broadcastCamera(view.broadcast, f.eagle ? undefined : f.t);
  controls.update(apollo11, f, camera, date);
  return f.stage;
}
assert.equal(apolloFrame("sep"), "Columbia");
assert.equal(apolloFrame("doi"), "Eagle");
view.broadcast = "";
controls.jump(apollo11, "step");
assert.equal(apolloFrame("step"), "Eagle");
assert.equal(view.broadcast, "eva");
assert.equal(apolloFrame("ascent"), "Eagle");
assert.equal(view.broadcast, "");
for (const mode of ["auto", ""]) {
  view.broadcast = mode;
  columbia = true;
  controls.override("apollo");
  controls.jump(apollo11, "step");
  assert.equal(apolloFrame("step"), "Columbia");
  assert.equal(ui.showEventSubject.textContent, "Show lunar EVA");
  ui.showEventSubject.onclick();
  assert.equal(apolloFrame("step"), "Eagle");
  assert.equal(ui.cameraSubject.textContent, "Manual · Lunar EVA");
  assert.equal(ui.showEventSubject.hidden, true);
}
controls.enableAuto();
controls.jump(apollo11, "step");
assert.equal(apolloFrame("step"), "Eagle");
assert.equal(ui.cameraSubject.textContent, "Auto · Lunar EVA");
