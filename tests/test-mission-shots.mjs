import assert from "node:assert/strict";
import { Quaternion, Vector3 } from "three";
import { missionLandmark, orientLandmark } from "../src/camera/mission-landmarks.mjs";
import { launchScale, spectatorScale } from "../src/camera/spectator.mjs";
import { broadcastCamera } from "../src/camera/apollo-broadcast.mjs";
import { griffinCamera } from "../src/camera/griffin-broadcast.mjs";
import { sputnikCamera } from "../src/camera/sputnik-broadcast.mjs";
import { vostokCamera } from "../src/camera/vostok-broadcast.mjs";
import { soyuzCamera } from "../src/camera/soyuz-broadcast.mjs";
import { falconCamera } from "../src/camera/falcon-broadcast.mjs";
import { flight16Camera } from "../src/camera/starship-broadcast.mjs";
import { starlink62, times, payloadOrbit } from "../src/spacecraft/missions.js";
import { starlink313 } from "../src/spacecraft/starship-flight.js";
import { sr71Flight } from "../src/spacecraft/sr71-flight.js";
import { beale } from "../src/spacecraft/sr71-site.mjs";
import { sr71Camera, sr71Frame } from "../src/camera/sr71-broadcast.mjs";
import { spiritFlight } from "../src/spacecraft/spirit-flight.js";
import { spiritCamera, spiritFrame } from "../src/camera/spirit-broadcast.mjs";
import { wrightFlyer } from "../src/spacecraft/wright-events.mjs";
import { wrightOrbit } from "../src/spacecraft/wright-flight.js";
import { wrightCamera, wrightFrame } from "../src/camera/wright-broadcast.mjs";

const up = new Vector3(0, 1, 0);
const room = { width: 1.6, height: 1 };
const view = { mode: "third", zoom: 1, yaw: 0, pitch: 0 };
const wright = t => wrightOrbit(new Date(wrightFlyer.start + t*1000)).pos.flight;

// Undo the moving aircraft origin. A spectator stands still and tracks
// the airframe throughout the push, even when sampled out of order.
for (const [start, state, auto, frame, origin] of [
  [-15, spiritFlight, spiritCamera, spiritFrame, f => new Vector3(f.runwayX, f.agl, f.runwayZ)],
  [-21, sr71Flight, sr71Camera, sr71Frame, f => new Vector3(f.runwayX, f.agl, f.runwayZ)
    .applyAxisAngle(up, Math.PI/2 - beale.heading)],
  [5122, wright, wrightCamera, wrightFrame, () => new Vector3()],
]) {
  const shots = [0, 1.3, .8, 1.05, 0].map(dt => {
    const f = state(start+dt);
    f.cameraId = auto("auto", f);
    assert.equal(f.cameraId, "spectator");
    const { position, target, fov } = frame(f, view, room);
    const span = position.distanceTo(target) * Math.tan(fov*Math.PI/360);
    return { eye: position.add(origin(f)), aim: target.add(origin(f)), span };
  });
  const [wide, tight, hold, mid, rewind] = shots;
  for (const shot of shots) assert.ok(shot.eye.distanceTo(wide.eye) < 1e-6);
  assert.ok(wide.aim.distanceTo(tight.aim) > 1);
  assert.ok(wide.span > 4*tight.span && hold.span > 4*tight.span);
  assert.ok(mid.span < hold.span && mid.span > tight.span);
  assert.deepEqual(wide, rewind);
}

// Keep the automatic launch zoom aligned with each mission's actual cut.
for (const [id, start, camera] of [
  ["griffin1", 7, t => griffinCamera("auto", t)],
  ["sputnik1", 3, t => sputnikCamera("auto", { t })],
  ["vostok1", 5, t => vostokCamera("auto", { t })],
  ["soyuz5", 4.5, t => soyuzCamera("auto", { t })],
  ["soyuz5-planned", 4.5, t => soyuzCamera("auto", { t, planned: true })],
]) {
  for (const dt of [0, .8, 1.05, 1.3]) {
    const t = start + dt;
    assert.ok(Math.abs(launchScale({ id }, { t, cameraId: camera(t) }) - spectatorScale(dt)) < 1e-10, id);
  }
  assert.equal(launchScale({ id }, { t: start, cameraId: "" }), 1);
}

// Recorded launches own their field of view through tower clearance.
for (const [id, start, camera] of [
  ["apollo11", 10, t => broadcastCamera("auto", t)],
  [starlink62.id, 11, t => falconCamera("auto", { t, e: times(starlink62) })],
  [starlink313.id, 17, t => flight16Camera("auto", { t, e: times(starlink313) })],
]) {
  for (const t of [start, start + .8, start + 1.05])
    assert.equal(launchScale({ id }, { t, cameraId: camera(t) }), 1, id);
}

// Both catches use the same tower, moving in the local frame of the
// booster or ship. A payload view must never aim at the distant pad.
for (const [mission, key, name] of [
  [starlink62, "touch", "Drone ship"],
  [starlink313, "touch", "Tower arms"],
  [starlink313, "shipCatch", "Tower arms"],
]) {
  const t = times(mission)[key];
  const step = { key, start: t-4, end: t+20 };
  const date = new Date(mission.start + t*1000);
  const state = payloadOrbit(mission.payloads[0], date, null, null, key === "touch", key === "shipCatch").pos.flight;
  const cue = missionLandmark(mission.id, step, state);
  assert.equal(cue.name, name);
  assert.equal(cue.elapsed, 4);
  const q = new Quaternion().setFromAxisAngle(up, .73);
  const rotated = orientLandmark(cue, q);
  assert.ok(rotated.target.distanceTo(cue.target.clone().applyQuaternion(q)) < 1e-7);
  assert.equal(missionLandmark(mission.id, step, { ...state, booster: false, returning: false }), undefined);
}
