import assert from "node:assert/strict";
import { Box3, PerspectiveCamera, Quaternion, Ray, Vector3 } from "three";
import { events as e } from "../src/spacecraft/spirit-events.mjs";
import { spiritFlight } from "../src/spacecraft/spirit-flight.js";
import { spiritChapters } from "../src/spacecraft/spirit-guide.mjs";
import { tower } from "../src/spacecraft/spirit-site.mjs";
import { missionLandmark } from "../src/camera/mission-landmarks.mjs";
import { spiritRotation, spiritAvailable, spiritCamera, spiritCameras, spiritCuts, spiritFocusFrame, spiritFrame } from "../src/camera/spirit-broadcast.mjs";

// Bound the high wing, propeller sweep and fuselage independently. The
// strut lens can be closer to the axle than a camera off the wingtip.
const envelopes = [
  [[-1.81,2.10,-7.02],[.37,2.46,7.02]],
  [[1.48,.045,-1.34],[1.93,2.74,1.34]],
  [[-6.53,.4,-.58],[1.48,2.68,.58]],
].map(([min,max]) => new Box3(new Vector3(...min),new Vector3(...max)));

const rooms = [{ width:1.6, height:1 }, { width:.45, height:.36 }, { width:1.12, height:.58 }];
const modes = ["bird", "free", "horizon"];
const cameras = ["", ...Object.keys(spiritCameras), ...modes];
const samples = new Set([e.end]);
for (const t of [...spiritCuts.map(row => row[0]), ...Object.values(e)]) {
  for (const delta of [-.001,0,.001]) if (t+delta>=e.pad && t+delta<=e.end) samples.add(t+delta);
}
for (let t=e.pad; t<=e.end; t+=90) samples.add(t);
let frames = 0;
for (const t of samples) {
  const f = spiritFlight(t);
  const toBody = spiritRotation(f);
  const up = f.point.clone().normalize(), east = new Vector3(0,1,0).cross(up).normalize();
  const south = east.clone().cross(up);
  for (const [axis, fixed] of [[new Vector3(1,0,0),f.forward],[new Vector3(0,1,0),f.up],[new Vector3(0,0,1),f.right]]) {
    const local = new Vector3(fixed.dot(east), fixed.dot(up), fixed.dot(south));
    assert(axis.applyEuler(toBody).distanceTo(local) < 1e-8, "Pose differs from gimbal at " + t);
  }
  assert(spiritCamera("auto",f), "No auto view at " + t);
  for (const id of cameras) {
    if (id && !modes.includes(id) && !spiritAvailable(f,id)) continue;
    f.cameraId = id;
    const mode = modes.includes(id) ? id : "third";
    for (const room of rooms) for (const zoom of [.38, 1, 8]) {
      const view = { mode, yaw:51, pitch:mode==="third" ? 13 : 0, zoom };
      const shot = spiritFrame(f,view,room);
      assert(shot.position.y + f.agl > .4, "Buried lens " + id + " at " + t);
      assert(shot.near >= .04 && shot.near < shot.position.distanceTo(shot.target));
      assert(shot.fov > 0 && shot.fov < 142 && shot.far >= 180000);
      assert(Math.abs(shot.up.length()-1) < 1e-8);
      ++frames;
    }
    if (t===e.ice && mode==="third") {
      const view = { mode, yaw:51, pitch:13, zoom:1 };
      const aim = new Vector3(.33,2.24,3.10).applyEuler(toBody);
      const end = spiritFrame(f,view,rooms[0],1);
      assert(end.target.distanceTo(aim)<1e-8);
      for (let i=0;i<=100;i++) {
        const shot = spiritFrame(f,view,rooms[0],i/100);
        const lens = shot.position.applyQuaternion(new Quaternion().setFromEuler(toBody).invert());
        assert(shot.fov > 0 && shot.fov < 142);
        for (const box of envelopes) assert(box.distanceToPoint(lens) > shot.near, id+" at "+i);
      }
    }
  }
}
for (const [i,[t,id]] of spiritCuts.entries()) {
  if (i) assert(t>spiritCuts[i-1][0], id);
  assert.equal(spiritCamera("auto",{t}),id);
}
assert.equal(spiritCamera("auto",{t:e.pad-1}),"");
assert.equal(spiritCamera("auto",{t:e.end+1}),"");
for (const [id,t,margin] of [["crossing",11,9],["boats",e.boats,9],["tower",e.paris,65],["field",e.lift,6],["field",e.touch,7]]) {
  for (const sign of [-1,1]) {
    assert.equal(spiritCamera(id,{ t:t+margin*sign }),id);
    assert.equal(spiritCamera(id,{ t:t+(margin+.001)*sign }),"");
  }
}

// A centred aeroplane can still hide the reason for the shot. Check the
// obstacle or landmark in the automatic view at the instant of each pass.
for (const [t, landmark] of [
  [e.tractor, f => [f.runway.tractorX-f.runwayX, 2-f.agl, -f.runwayZ]],
  [e.wires, f => [f.runway.wiresX-f.runwayX, 8-f.agl, -f.runwayZ]],
  [e.boats, f => [-f.boatX, 2.5-f.altitude*1000, -f.boatZ]],
  [e.paris, f => [-f.towerX, tower.elevation+155-f.altitude*1000, -f.towerZ]],
]) {
  const f = spiritFlight(t);
  f.cameraId = spiritCamera("auto",f);
  const shot = spiritFrame(f,{mode:"third",yaw:51,pitch:13,zoom:1},rooms[0]);
  const camera = new PerspectiveCamera(shot.fov,rooms[0].width,shot.near,shot.far);
  camera.position.copy(shot.position);
  camera.up.copy(shot.up);
  camera.lookAt(shot.target);
  camera.updateMatrixWorld();
  const p = new Vector3(...landmark(f)).project(camera);
  assert(Math.abs(p.x)<.98 && Math.abs(p.y)<.98 && Math.abs(p.z)<1, "Cropped landmark at "+t);
}

// Guided Focus should only turn and zoom. Check the sightline against
// the airframe even while the tractor and wires pass under the wheels.
const focused = new Set();
for (const step of spiritChapters) {
  let previous;
  for (let t = step.start; t < step.end; t += .05) {
    const f = spiritFlight(t);
    const cue = missionLandmark("spirit", step, f);
    if (!cue) continue;
    focused.add(cue.name);
    const body = spiritRotation(f);
    const shot = spiritFocusFrame(cue, rooms[0], 1);
    const eye = shot.position.clone().applyAxisAngle(shot.up, -body.y);
    assert(eye.x < -6.53 && eye.y > 2.74 && eye.length() < 18, cue.name);
    const sight = shot.target.clone().sub(shot.position).normalize();
    assert(sight.distanceTo(cue.target.clone().sub(shot.position).normalize()) < 1e-8, cue.name);
    const local = new Quaternion().setFromEuler(body).invert();
    const ray = new Ray(shot.position.clone().applyQuaternion(local), sight.clone().applyQuaternion(local));
    for (const box of envelopes) assert(!ray.intersectsBox(box), "Obstructed " + cue.name + " at " + t);
    if (previous) assert(sight.angleTo(previous) < .2, "Jump at " + t);
    previous = sight;
    if (cue.elapsed < .05) for (const room of rooms) {
      const open = spiritFocusFrame(cue, room, 0);
      const overWing = new Vector3(0, 3.4, 0).sub(open.position);
      const direction = open.target.clone().sub(open.position);
      assert(direction.angleTo(overWing) < 1e-6, "Opening view at " + cue.name);
      let last = open.fov;
      for (let i = 1; i <= 20; ++i) {
        const frame = spiritFocusFrame(cue, room, i/20);
        assert(frame.position.equals(open.position));
        assert(frame.fov > 0 && frame.fov <= last, "Pullback at " + cue.name);
        last = frame.fov;
      }
      assert(last < open.fov, cue.name);
    }
  }
}
assert.equal(focused.size, 16);
console.log(frames,"Spirit camera frames, body axes, ice inspection, availability and",focused.size,"guided landmarks checked");
