import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { trials, events as e, wrightFlyer } from "../src/spacecraft/wright-events.mjs";
import { wrightChapters } from "../src/spacecraft/wright-guide.mjs";
import { wrightFlight, wrightOrbit, attitude } from "../src/spacecraft/wright-flight.js";
import { navigation } from "../src/spacecraft/navigation.mjs";
import { cuts, wrightAvailable, wrightCamera, wrightCameras, wrightFrame } from "../src/camera/wright-broadcast.mjs";
import { replayBounds } from "../src/ui/replay-timeline.mjs";

const time = t => new Date(wrightFlyer.start + Math.round(t*1000));
const flight = t => wrightOrbit(time(t)).pos.flight;
const near = (x, y, tol = 1e-6) => assert.ok(Math.abs(x-y) < tol, x + " vs " + y);
assert.equal(time(0).toISOString(), "1903-12-17T15:35:00.000Z");
assert.equal(time(e.lift4).toISOString(), "1903-12-17T17:00:00.000Z");
assert.deepEqual(replayBounds(wrightFlyer), { start: +time(-24), end: +time(5170) });
for (const t of [e.pad-.001, e.end+.001]) {
  const { pos } = wrightOrbit(time(t));
  assert.ok(pos.absent);
  assert.equal(wrightCamera("auto",pos.flight), "");
}
assert.ok(wrightFlyer.events.every(([key,t],i,rows) =>
  (!i || t > rows[i-1][1]) && wrightFlyer.notes[key] && wrightFlyer.phases.includes(key)));
assert.equal(wrightChapters[0].start, e.pad);
assert.equal(wrightChapters.at(-1).end, e.end);
for (const [i,c] of wrightChapters.entries()) {
  assert.ok(Number.isFinite(e[c.key]) && c.start < c.end);
  if (i) assert.ok(wrightChapters[i-1].end <= c.start);
}

let frames = 0;
const measurements = [];
for (const [i, [lift,duration,feet]] of [[0,12,120],[2700,12,175],[3900,15,200],[5100,59,852]].entries()) {
  const run = trials[i];
  const first = wrightFlight(lift), last = wrightFlight(lift+duration);
  near(first.y, .2032);
  near(first.x, 12.192);
  near(last.x-first.x, feet*.3048);
  near(last.landedTime,0);
  near(last.range,feet*.3048);
  assert.equal(first.trial, i+1);
  const before = wrightFlight(lift-.001);
  const after = wrightFlight(lift+.001);
  near(before.truckX, before.x);
  near(first.truckX, first.x);
  near((after.truckX-before.truckX)/.002, first.speed, .001);
  assert.ok(after.y > first.y && after.truckX < after.x);
  near(last.truckX,18.6);
  near(wrightFlight(run.stop).height,0);
  near(wrightFlight(run.stop).rpm,0);
  near(wrightFlight(run.stop).speed,0);
  const start = wrightOrbit(time(lift));
  near(start.geo.latitude*180/Math.PI,36.01985);
  near(start.geo.longitude*180/Math.PI,-75.66875);
  near(Math.cos(navigation(time(lift),start).travel.heading), 1, .000001);
  assert.equal(navigation(time(run.stop),wrightOrbit(time(run.stop))).travel, null);

  let peak = 0, travel = 0, prev, maxChange = 0;
  for (let j=0; j<=(run.stop-run.start)*100; j++) {
    const t = run.start + j/100;
    const state = flight(t), f = state.wright;
    near(state.speed*1000, f.speed);
    near(state.altitude*1000,f.height);
    assert.ok(f.height >= 0 && f.x >= 0 && f.airspeed >= f.speed);
    if (prev) {
      const step = Math.hypot(f.x-prev.x,f.z-prev.z);
      maxChange = Math.max(maxChange,Math.hypot(step,f.y-prev.y));
      near(step, .005*(f.speed+prev.speed), .00025);
      near(f.turns-prev.turns, (prev.rpm+f.rpm)/12000);
      if (t>lift && t<=lift+duration) travel += (f.airspeed+prev.airspeed)*.005;
    }
    if (t>=lift && t<=lift+duration) peak = Math.max(peak,f.height);
    if (t<run.stop) assert.ok(wrightChapters.some(c=>t>=c.start && t<c.end), "chapter coverage " + t);
    assert.ok(wrightCamera("auto",state));
    prev = f;
    frames++;
  }
  assert.ok(maxChange < .066, "no jumps at 10 ms spacing");
  if (i===0) assert.ok(peak>=8*.3048 && peak<=10*.3048);
  if (i===2) assert.ok(peak>=12*.3048 && peak<=14*.3048);
  measurements.push([feet, peak.toFixed(3),travel.toFixed(2)]);
}

// Check the first lift speed and distance beyond
// the far end of the 60 ft rail. Keep the sources’ approximate precision.
const mph = wrightFlight(e.lift).speed / .44704;
assert.ok(mph >= 7 && mph <= 8);
near((wrightFlight(e.touch).x - 17.738)/.3048, 100, 5);
near(wrightFlight(e.plate).height/.3048, 2, .25);
near(wrightFlight(e.steady).range/.3048, 350, 50);
assert.equal(wrightFlight(e.repair+60).interval, true);
assert.ok(wrightFlight(e.gust+1).bank > .14 && wrightFlight(e.gust+1).z > 0);
assert.ok(wrightFlight(e.touch3).bank < -.09);
near(wrightFlight(e.hummock).range / .3048, 800, 2);
assert.equal(wrightFlight(e.touch4).damage, 0);
assert.equal(wrightFlight(e.after).damage, 1);
near(wrightFlight(e.end).turns,1071);
near(wrightFlight(e.end).propAngle/(2*Math.PI),1071*8/23);

// Reverse playback, exact transitions and arbitrary direct seeks must
// reproduce the same state. Include the gaps and the release endpoints.
const instants = [...new Set([...Object.values(e), ...cuts.map(c=>c[0]), ...wrightChapters.flatMap(c=>[c.start,c.end])])];
const samples = instants.flatMap(t=>[t-.001,t,t+.001]).map(t=>[t,flight(t)]);
for(const [t,ref] of samples.reverse()) assert.deepEqual(flight(t),ref);
for (const [t,id] of cuts) assert.equal(wrightCamera("auto",flight(t)),id, t);
assert.deepEqual(new Set(cuts.map(c=>c[1])),new Set(Object.keys(wrightCameras)));

// Sample the outer panels, rudder posts and forward elevator at 1×.
// Project into the room left by the UI.
const extremities = [];
for (const sign of [-1,1]) {
  for (const [x,z] of [[.35,6.2],[-.44,6.2],[-1.15,5.6],[-1.38,5.2],[.61,5.94]]) {
    for (const y of [.05,2.28]) extremities.push(new Vector3(x,y,sign*z));
  }
  for (const y of [.06,2.24]) extremities.push(new Vector3(-3.31,y,sign*.32));
  for (const y of [.02,1.55]) extremities.push(new Vector3(3.45,y,sign*1.57));
}
function frameExtent(s, f, width, height) {
  const forward = s.target.clone().sub(s.position).normalize();
  const side = forward.clone().cross(s.up).normalize();
  const up = side.clone().cross(forward);
  const tangent = Math.tan(s.fov*Math.PI/360);
  const origin = new Vector3(f.x,f.y,f.z).sub(s.position);
  const rotation = attitude(f);
  let bound = 0;
  for (const vertex of extremities) {
    const p = vertex.clone().applyEuler(rotation).add(origin);
    const depth = p.dot(forward);
    if (depth <= s.near) return Infinity;
    bound = Math.max(bound, Math.abs(p.dot(side))/(depth*tangent*width),
      Math.abs(p.dot(up))/(depth*tangent*height));
  }
  return bound;
}

// Check near and far planes and variable aspect ratios throughout each
// manual window, at both zoom limits. A numerical check cannot see occlusion.
let poses = 0, largestExtent = 0;
for (const r of trials) {
  for (let tick=0; tick<=(r.stop-r.start)*20; tick++) {
    const state = flight(r.start+tick/20);
    for (const id of ["","bird","horizon","free",...Object.keys(wrightCameras)]) {
      const mode = ["bird","horizon","free"].includes(id) ? id : "third";
      if (id && mode==="third" && !wrightAvailable(state,id)) continue;
      state.cameraId = id;
      for (const zoom of [.38,1,8]) for(const [width,height] of [[.78,.79],[.38,.39],[1.13,.65],[1.78,.81]]) {
        const s = wrightFrame(state,{mode,yaw:51,pitch:13,zoom},{width,height});
        const distance = s.position.distanceTo(s.target);
        assert.ok(s.near >= .04 && s.near < distance && s.far > distance);
        assert.ok(s.fov > 0 && s.fov < 180 && s.position.y > 0);
        if (["dunes","profile","spectator","bird","chase","front"].includes(id)) {
          // Even zoomed out in portrait, the near plane must stay clear
          // of the ground. Include the downward angle of the sightline.
          const down = (s.position.y-s.target.y)/distance;
          const drop = down + Math.tan(s.fov*Math.PI/360)*Math.sqrt(1-down*down);
          assert.ok(s.near*drop < s.position.y, id+" clips the sand at "+state.t);
        }
        if (id === "dunes") {
          // At the end of flight four a cockpit near plane let the frame
          // show through the siding. Bound one 24-bit depth step at camp.
          const range = s.position.distanceTo(new Vector3(0,0,200*.3048));
          assert.ok(range**2 / (2**24*s.near) < .005, "camp depth at "+state.t);
        }
        if (id === "motor" || id === "controls") assert.ok(s.near <= .2);
        if (zoom === 1 && ["dunes","chase","profile","spectator"].includes(id)) {
          const extent = frameExtent(s,state.wright,width,height);
          assert.ok(extent <= .95, id + " at " + state.t + " fills " + extent + " of half-frame");
          largestExtent = Math.max(largestExtent,extent);
        }
        poses++;
      }
    }
  }
}

// Compare the same four image landmarks on LOC ppprs.00626, full image,
// 1024 × 738. These are fitting checks, not independent observations.
const plate = flight(e.plate);
plate.cameraId = "negative";
const shot = wrightFrame(plate,{mode:"third",zoom:1},{width:1024/738,height:1});
const lens = new PerspectiveCamera(shot.fov,1024/738,shot.near,shot.far);
lens.position.copy(shot.position);
lens.lookAt(shot.target);
lens.updateMatrixWorld();
const corners = [[-6.094,0,341,358],[-6.094,1,337,283],[6.199,0,824,326],[6.199,1,818,246]];
function error(bank) {
  const f=plate.wright;
  const squared = corners.map(([z,upper,x,y])=>{
    const pt = new Vector3(-.095,.238+upper*1.8796,z).applyEuler(attitude({...f,bank}))
      .add(new Vector3(f.x,f.y,f.z)).project(lens);
    return ((pt.x+1)*512-x)**2+((1-pt.y)*369-y)**2;
  });
  return Math.sqrt(squared.reduce((s,v)=>s+v,0)/squared.length);
}
const rms = error(plate.wright.bank);
assert.ok(rms < 13 && rms < error(2.5*Math.PI/180)/2);
console.log({frames, poses, largestExtent, measurements, plateRmsBefore:error(2.5*Math.PI/180),plateRmsAfter:rms});
