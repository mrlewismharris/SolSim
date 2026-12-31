import assert from "node:assert/strict";
import { Vector3 } from "three";
import { events as e } from "../src/spacecraft/sr71-events.mjs";
import { sr71Flight } from "../src/spacecraft/sr71-flight.js";
import { airframeRotation, sr71Available, sr71Camera, sr71Cameras, sr71Cuts, sr71Frame } from "../src/camera/sr71-broadcast.mjs";
import { createTanker, rendezvous } from "../src/spacecraft/sr71-tanker.js";

const rooms = [{ width:1.6, height:1 }, { width:.45, height:.36 }, { width:1.12, height:.58 }];
const modes = ["bird", "free", "horizon"];
const cameras = ["", ...Object.keys(sr71Cameras), ...modes];
const samples = new Set([e.end]);
for (const t of [...sr71Cuts.map(row => row[0]), ...Object.values(e)]) {
  for (const delta of [-.001,0,.001]) if (t+delta>=e.pad && t+delta<=e.end) samples.add(t+delta);
}
for (let t=e.pad; t<=e.end; t+=5) samples.add(t);
let frames = 0;
for (const t of samples) {
  const f = sr71Flight(t);
  const toBody = airframeRotation(f);
  const up = f.point.clone().normalize(), east = new Vector3(0,1,0).cross(up).normalize();
  const south = east.clone().cross(up);
  for (const [axis, fixed] of [[new Vector3(1,0,0),f.forward],[new Vector3(0,1,0),f.up],[new Vector3(0,0,1),f.right]]) {
    const local = new Vector3(fixed.dot(east), fixed.dot(up), fixed.dot(south));
    assert(axis.applyEuler(toBody).distanceTo(local) < 1e-8, "Pose differs from gimbal at " + t);
  }
  assert(sr71Camera("auto",f), "No auto view at " + t);
  for (const id of cameras) {
    if (id && !modes.includes(id) && !sr71Available(f,id)) continue;
    f.cameraId = id;
    const mode = modes.includes(id) ? id : "third";
    for (const room of rooms) for (const zoom of [.38, 1, 8]) {
      const view = { mode, yaw:51, pitch:mode==="third" ? 13 : 0, zoom };
      const shot = sr71Frame(f,view,room);
      assert(shot.position.y + f.agl > .5, "Buried lens " + id + " at " + t);
      assert(shot.near >= .04 && shot.near < shot.position.distanceTo(shot.target));
      assert(shot.fov > 0 && shot.fov < 142 && shot.far > 700000);
      assert(Math.abs(shot.up.length()-1) < 1e-8);
      if ((id==="tanker" || id==="boom") && zoom===8) {
        assert(shot.target.distanceTo(new Vector3(4.9,1.07,0).applyEuler(toBody))<1e-8);
      }
      ++frames;
    }
    if (t===e.unstart) {
      const view = { mode, yaw:51, pitch:13, zoom:1 };
      const aim = new Vector3(-1.82,.2,4.22).applyEuler(toBody);
      const end = sr71Frame(f,view,rooms[0],1);
      assert(end.target.distanceTo(aim)<1e-8);
      for (let i=0;i<=100;i++) {
        const shot = sr71Frame(f,view,rooms[0],i/100);
        assert(shot.position.length() > 7 && shot.fov > 0);
      }
    }
  }
}
for (const [i,[t,id]] of sr71Cuts.entries()) {
  if (i) assert(t>sr71Cuts[i-1][0], id);
  assert.equal(sr71Camera("auto",{t}),id);
}
assert.equal(sr71Camera("auto",{t:e.pad-1}),"");
assert.equal(sr71Camera("auto",{t:e.end+1}),"");
assert.equal(sr71Camera("boom",{t:e.first}),"");
assert.equal(sr71Camera("runway",{t:e.turn}),"");
const tanker = createTanker();
for (const t of [e.refuel-12,e.refuel,e.refuel+60,e.release,e.release+1,e.release+5,e.refuel]) {
  tanker.update({t});
  const { tip } = rendezvous(t);
  tanker.body.updateMatrixWorld();
  const tube = tanker.body.children.at(-1).children.at(-1);
  const end = tube.localToWorld(new Vector3(0,1,0));
  assert(end.distanceTo(tip)<1e-8);
  const docked = t>=e.refuel && t<=e.release;
  assert.equal(end.distanceTo(new Vector3(4.9,1.07,0))<1e-7,docked);
  if (docked) assert.equal(sr71Flight(t).port,1);
}
console.log(frames,"SR-71 camera frames, body axes, inlet close-ups and boom contact verified");
