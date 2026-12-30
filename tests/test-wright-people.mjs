import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { wrightFrame } from "../src/camera/wright-broadcast.mjs";
import { createWrightAirframe } from "../src/spacecraft/wright-airframe.js";
import { events, trials } from "../src/spacecraft/wright-events.mjs";
import { attitude, wrightFlight } from "../src/spacecraft/wright-flight.js";
import { createWrightPeople } from "../src/spacecraft/wright-people.js";

const people = createWrightPeople(), plane = createWrightAirframe();
const get = (group,name) => {
  const part = group.getObjectByName(name);
  assert.ok(part,name);
  return part;
};
const pilot = get(people.pilot,"Flight demonstrator");
const runner = get(people.ground,"Wing attendant");
const photographer = get(people.ground,"Camera operator");
const shutter = get(people.ground,"Pneumatic release");
const prints = get(people.ground,"Steps in the sand");
const lever = get(plane.root,"Elevator lever"), cradle = get(plane.root,"Hip cradle");
const bone = (mesh,id) => mesh.skeleton.bones.find(b=>b.name === mesh.name + " · " + id);
const rigs = [pilot,...people.ground.getObjectsByProperty("isSkinnedMesh",true)];
assert.equal(rigs.length,7,"Two demonstration figures and five witnesses");
const sun = new Vector3(-.82,.52,.3).normalize();

for (const mesh of rigs) {
  assert.ok(mesh.castShadow && mesh.receiveShadow);
  assert.equal(mesh.material,pilot.material,"Each uniform uses the shared weave");
  assert.ok(mesh.material.map.isDataTexture && mesh.material.bumpMap===mesh.material.map);
  const { skinIndex, skinWeight, finish, uv } = mesh.geometry.attributes;
  assert.equal(finish.count,skinIndex.count);
  const surfaces = new Set();
  for (let i=0; i<skinIndex.count; i++) {
    assert.ok(skinIndex.getX(i)<mesh.skeleton.bones.length && skinIndex.getY(i)<mesh.skeleton.bones.length);
    assert.ok(Math.abs(1-skinWeight.getX(i)-skinWeight.getY(i)) < 1e-6);
    assert.ok(Number.isFinite(uv.getX(i)) && Number.isFinite(uv.getY(i)));
    assert.ok(finish.getY(i)>0 && finish.getY(i)<=1);
    surfaces.add(finish.getX(i)+2*finish.getZ(i));
  }
  assert.deepEqual(surfaces,new Set([0,1,2]),"Separate cloth and skin masks");
}

// Check moving hardware in the aircraft frame. Compare the hand with the
// rotated handle, not the small-angle approximation to its displacement.
const hand = new Vector3(), control = new Vector3(), wrist = new Vector3();
let frames = 0, worstGrip = 0, worstLimb = 0, maxSwing = 0, maxWarp = 0, maxHandSpeed = 0;
for (const run of trials) {
  let last = null;
  for (let i=0; i<=(run.stop-run.start)*60; i++) {
    const f = wrightFlight(run.start+i/60);
    people.update(f,sun);
    plane.update(f);
    lever.updateMatrix();
    control.set(0,.233,0).applyMatrix4(lever.matrix);
    worstGrip = Math.max(worstGrip,control.distanceTo(bone(pilot,"left grip").position),
      control.set(.65,.62,-.165).distanceTo(bone(pilot,"right grip").position),
      Math.abs(cradle.position.z-bone(pilot,"pelvis").position.z),
      hand.copy(bone(photographer,"left grip").position).add(photographer.position).distanceTo(shutter.position));
    const grip = hand.copy(bone(runner,"left grip").position).add(runner.position);
    if (f.airborneTime<=0) {
      worstGrip = Math.max(worstGrip, Math.hypot(grip.x-f.x-.58,grip.z-f.z-5.91));
      assert.ok(grip.y>1.2 && grip.y<1.4);
    }
    if (f.airborneTime>=.5) assert.ok(grip.z>6.17);
    maxSwing = Math.max(maxSwing,Math.abs(control.set(0,.233,0).applyMatrix4(lever.matrix).x-.80));
    maxWarp = Math.max(maxWarp,Math.abs(cradle.position.z+.454));

    // A detached wrist or a leg stretching to make up lost ground would
    // change one of these distances. Include the pre-release lean.
    for (const rig of [runner,pilot]) for (const side of ["left ","right "]) {
      const elbow = bone(rig,side+"elbow").position;
      const palm = bone(rig,side+"grip");
      wrist.set(-.074,0,side==="left " ? -.01 : .01).applyQuaternion(palm.quaternion).add(palm.position);
      worstLimb = Math.max(worstLimb,Math.abs(.30-elbow.distanceTo(bone(rig,side+"shoulder").position)),
        Math.abs(.277-elbow.distanceTo(wrist)));
      if (rig===runner) {
        const knee = bone(rig,side+"knee").position;
        worstLimb = Math.max(worstLimb,Math.abs(.433-knee.distanceTo(bone(rig,side+"hip").position)),
          Math.abs(.432-knee.distanceTo(bone(rig,side+"boot").position)));
      }
    }
    if (last) maxHandSpeed = Math.max(maxHandSpeed,60*last.distanceTo(grip));
    last = grip.clone();
    frames++;
  }
}
assert.ok(worstGrip < 1e-6 && worstLimb < 1e-6);
assert.ok(maxSwing>.09 && maxWarp>.02);
// The running hand is already moving at 3.48 m/s just before lift.
// Check for a jump at release, allowing 1 m/s for the pull away.
assert.ok(maxHandSpeed < 4.48);

// Measure the deformed outsoles. A little flight between fast footfalls
// is expected. A flat planted sole must remain stationary on the sand.
const point = new Vector3();
function minimumHeight(mesh,name) {
  const id = mesh.skeleton.bones.indexOf(bone(mesh,name));
  const {skinIndex} = mesh.geometry.attributes;
  const indices = [];
  for (let i=0; i<skinIndex.count; i++) if (skinIndex.getX(i)===id) indices.push(i);
  assert.ok(indices.length);
  return () => {
    let y = Infinity;
    for (const i of indices) y = Math.min(y,mesh.getVertexPosition(i,point).y);
    return y;
  };
}
const feet = ["left boot","right boot"].map(name=>({
  low:minimumHeight(runner,name), joint:bone(runner,name), held:null,
}));
let free = 0, longest = 0, planted = 0, slide = 0, lowest = 1, highest = 0;
for (let i=-720; i<=240; i++) {
  people.update(wrightFlight(i/90),sun);
  let gap = Infinity;
  for (const foot of feet) {
    const y = foot.low();
    lowest = Math.min(lowest,y);
    highest = Math.max(highest,y);
    gap = Math.min(gap,y);
    if (Math.abs(foot.joint.rotation.z)<1e-7 && y<.001) {
      const current = point.copy(foot.joint.position).add(runner.position);
      if (foot.held) {
        slide = Math.max(slide,foot.held.distanceTo(current));
        planted++;
      } else foot.held = current.clone();
    } else foot.held = null;
  }
  free = gap>.01 ? free+1 : 0;
  longest = Math.max(longest,free);
}
assert.ok(planted>460 && slide<.0001);
assert.ok(lowest>-.001 && highest>.12 && longest/90<.10);
for (const boot of ["left boot","right boot"]) {
  assert.ok(Math.abs(minimumHeight(pilot,boot)()-.530) < .001,"toes on ash footrest");
  for (const rig of rigs.slice(2)) assert.ok(Math.abs(minimumHeight(rig,boot)()) < .001);
}

// Use skinned vertices on the distal index finger. A changing wrist
// angle alone should not pass for opening the glove at the upright.
function indexTip(mesh,side) {
  const finger = mesh.skeleton.bones.indexOf(bone(mesh,side+" fingers"));
  const { position, skinIndex, skinWeight } = mesh.geometry.attributes;
  const ids = [];
  for (let i=0; i<position.count; ++i)
    if (skinIndex.getY(i)===finger && skinWeight.getY(i)===1) ids.push(i);
  assert.ok(ids.length>0);
  return t => {
    people.update(wrightFlight(t),sun);
    const palm = bone(mesh,side+" grip");
    const inverse = palm.quaternion.clone().invert(), centre = new Vector3();
    for (const i of ids) centre.add(mesh.getVertexPosition(i,point));
    return centre.divideScalar(ids.length).sub(palm.position).applyQuaternion(inverse);
  };
}
const open = indexTip(runner,"left"), held = indexTip(pilot,"left");
assert.ok(open(-.1).distanceTo(open(.25))>.024,"The fingers move away from the wing strut");
assert.ok(held(-.1).distanceTo(held(3.8))<1e-6,"The glove stays closed on the elevator lever");

// All poses, the shutter squeeze and the number of tracks are reproduced
// by a direct seek in either direction. Do not rely on a forward warm-up.
function snapshot(t) {
  people.update(wrightFlight(t),sun);
  return [shutter.scale.x,prints.count,...runner.position.toArray(),
    ...rigs.flatMap(m=>m.skeleton.bones.flatMap(b=>b.matrixWorld.toArray())),
    ...prints.instanceMatrix.array.slice(0,16*prints.count)];
}
const instants = [-7,-2,-.01,0,.03,.4,events.plate,12,2700,3913.25,5159.1];
const states = instants.map(t=>[t,snapshot(t)]);
assert.ok(states[6][1][0]<states[5][1][0]);
assert.ok(states[6][1][1]>states[0][1][1]);
for (const [t,state] of states.reverse()) assert.deepEqual(snapshot(t),state);

// Additional fitting checks on the full 1200 × 865 scan of ppprs.00626.
// Sample the same three-dimensional poses and lens used in the replay.
const f = wrightFlight(events.plate);
people.update(f,sun);
const aspect = 1200/865;
const shot = wrightFrame({wright:f,t:f.t,cameraId:"negative"},{mode:"third",zoom:1},{width:aspect,height:1});
const camera = new PerspectiveCamera(shot.fov,aspect,shot.near,shot.far);
camera.position.copy(shot.position);
camera.lookAt(shot.target);
camera.updateMatrixWorld();
const imageErrors = [];
function check(p,x,y) {
  const projected = p.clone().project(camera);
  imageErrors.push(Math.hypot((1+projected.x)*600-x,(1-projected.y)*432.5-y));
}
check(new Vector3(-.55,.106,0),50,522);
check(new Vector3(17.738,.106,0),732,447);
for (const [z,y,px,py] of [[5.91,.29,957,381],[5.91,2.11,952,289],[-5.81,.29,405,413],[-5.81,2.11,400,332]])
  check(point.set(.58,y,z).applyEuler(attitude(f)).add(new Vector3(f.x,f.y,f.z)),px,py);
check(point.set(0,.15,0).add(bone(runner,"head").position).add(runner.position),1050,360);
check(runner.position,1057,453);
const rms = Math.sqrt(imageErrors.reduce((s,n)=>s+n*n,0)/imageErrors.length);
assert.ok(rms < 15 && Math.max(...imageErrors)<20);
console.log({frames,worstGrip,worstLimb,maxHandSpeed,planted,slide,lowest,highest,airGapSeconds:longest/90,
  imageErrors:imageErrors.map(n=>+n.toFixed(2)),rms});
