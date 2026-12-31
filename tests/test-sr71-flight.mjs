import assert from "node:assert/strict";
import { Vector3 } from "three";
import { events as e, gateDistance, recordKmh, sr71 } from "../src/spacecraft/sr71-events.mjs";
import { sr71Flight as flight, sr71Orbit } from "../src/spacecraft/sr71-flight.js";
import { sr71Chapters, sr71Issues } from "../src/spacecraft/sr71-guide.mjs";
import { beale } from "../src/spacecraft/sr71-site.mjs";
import { apollo11, events as apollo } from "../src/spacecraft/apollo-events.mjs";
import { apolloOrbit } from "../src/spacecraft/apollo-orbit.js";

const near = (value, target, tolerance, label) =>
  assert.ok(Math.abs(value-target) < tolerance, label + " " + value + " vs " + target);
const feet = .3048, rad = Math.PI/180;
const surface = f => f.point.clone().normalize();
// Independently sum short chords of the geographic track projected
// onto WGS84. A single 25 km chord would be about 16 mm too short.
function ecef({latitude,longitude}) {
  const e2 = 1-(1-1/298.257223563)**2;
  const n = 6378137/Math.sqrt(1-e2*Math.sin(latitude)**2);
  return new Vector3(n*Math.cos(latitude)*Math.cos(longitude),
    n*Math.cos(latitude)*Math.sin(longitude),n*(1-e2)*Math.sin(latitude));
}
const state = t => sr71Orbit(new Date(sr71.start+t*1000)).pos;
assert.equal(new Date(sr71.start).toISOString().slice(0,10), "1976-07-28");
assert.ok(state(e.pad-1).absent && state(e.end+1).absent);
assert.ok(!state(e.pad).absent && !state(e.end).absent);

let previous = -Infinity;
for (const [key,t,,grade] of sr71.events) {
  assert.equal(grade,"Reconstructed");
  assert.ok(t>previous && sr71.notes[key]);
  previous = t;
  const at = state(t).flight;
  assert.equal(at.t,t);
  const after = flight(t+.01), before = flight(t-.01);
  assert.ok(after.point.distanceTo(before.point) < .0201);
  assert.ok(after.motion.distanceTo(before.motion) < .00015);
  assert.deepEqual(flight(t),at,"Rewind to " + key);
}
previous = e.pad;
for (const chapter of sr71Chapters) {
  assert.ok(Object.hasOwn(e,chapter.key));
  assert.ok(previous <= chapter.start && chapter.start < chapter.end);
  previous = chapter.end;
}
assert.equal(previous,e.end);
assert.deepEqual(Object.keys(sr71Issues), ["unstart"]);
assert.ok(sr71Chapters.some(c => c.key==="unstart" && c.start<e.unstart && c.end>e.unstart));

// Exposed hardware stays clear during rotation and the landing flare.
for (const [a,b] of [[e.pad,0],[e.touch,e.end]]) {
  for (let t=a;t<=b;t+=.025) {
    const f = flight(t);
    near(f.runwayZ,0,1e-6,"Centreline");
    assert.ok(f.runwayX>0 && f.runwayX<beale.length);
    near(f.heading,beale.heading,1e-8,"Runway heading");
    assert.equal(f.gear,1);
    assert.equal(Math.abs(f.roll),0);
    const y = (x,h) => f.agl + x*Math.sin(f.pitch) + h*Math.cos(f.pitch);
    near(y(-4.7,-2.02+.34925),.34925,1e-7,"Main axle");
    assert.ok(y(-4.7+37.9*feet,-2.02+.3175) >= .3175-1e-7);
    assert.ok(y(-13.5,-.5) > 0 && y(-16.37,0) > 0,"Tail clearance");
  }
}
near(flight(0).runwayX,5000*feet,5,"Approximate lift location");
near(flight(e.touch).speed*3600/1.852,153.6,.1,"Touchdown knots");
near(flight(e.jettison).speed*1000,41,.001,"Chute release speed");
near(flight(e.jettison).releaseDistance,0,.001,"Chute attachment");
assert.equal(flight(e.end).speed,0);
near(flight(e.refuel).altitude*1000,25000*feet,.001,"Tanker height");
assert.equal(flight(e.refuel).port,1);
assert.equal(flight(e.release).port,1);
assert.ok(flight(e.refuel).fuel < flight(e.release).fuel);
near(flight(e.sound).mach,1,.001,"Sonic event");

// Compute the official statistic from ground distances and elapsed times,
// independently of the speed and timing labels shown to the viewer.
const passes = [[e.first,e.firstEnd],[e.second,e.record]];
const speeds = passes.map(([start,end],i) => {
  const a = flight(start), b = flight(end);
  let distance = 0, last = ecef(a);
  for (let j=1;j<=500;j++) {
    const p = ecef(flight(start+(end-start)*j/500));
    distance += p.distanceTo(last);
    last = p;
  }
  near(distance,25000,.001,"WGS84 gate distance");
  near(a.mach,3.29,.001,"Entry Mach");
  near(a.altitude*1000,80600*feet,.001,"Entry height");
  near(a.course,0,.001,"Entry");
  near(b.course,gateDistance,.001,"Exit");
  let previous = -1;
  for (let t=start;t<end;t+=.05) {
    const f = flight(t);
    assert.equal(f.pass,i+1);
    assert.ok(f.course>previous && Math.abs(f.altitude-a.altitude)*1000 < 150*feet);
    previous = f.course;
    near(f.course,ecef(a).distanceTo(ecef(f)),.1,"Course progress");
  }
  return 3.6*distance/(end-start);
});
const average = (speeds[0]+speeds[1])/2;
near(average,3529.56,.005,"Average km/h");
near(average/1.609344,2193.16,.01,"Average mph");
assert.equal(+average.toFixed(2),recordKmh);
near(flight(e.record).mach,3.2,.05,"Exit Mach");
for (const [a,b] of [[e.first,e.record],[e.firstEnd,e.second]])
  assert.ok(surface(flight(a)).distanceTo(surface(flight(b))) < 1e-10);
assert.equal(flight(e.unstart-.01).unstart,0);
assert.equal(flight(e.unstart).unstart,1);
assert.equal(flight(e.unstart).spikeLoss,0);
assert.equal(flight(e.unstart+.5).spikeLoss,1);
assert.equal(flight(e.unstart+6).unstart,0);
near(flight(e.tower).runwayX,beale.towerX,.001,"Tower X");
near(flight(e.tower).runwayZ,beale.towerZ,.001,"Tower Z");
near(flight(e.tower).heading,beale.heading-Math.PI/2,1e-8,"Tower crossing");

// Independent standard-atmosphere sanity check. Constrain the replay to
// the top of NASA's typical 400–450 KEAS climb band, not a certified limit.
function dynamicPressure(f) {
  const h = f.altitude*1000;
  const pressure = h <= 11000 ? 101325*(1-.0065*h/288.15)**5.25588
    : h <= 20000 ? 22632.06*Math.exp(-(h-11000)/6341.62)
    : 5474.89*(1+.001*(h-20000)/216.65)**-34.1632;
  return .7*pressure*f.mach**2;
}
let maxBank = 0, maxMach = 0, maxQ = 0, peakTime, last;
for (let i=e.pad*10;i<=e.end*10;i++) {
  const f = flight(i/10);
  if (last) {
    assert.ok(last.motion.distanceTo(f.motion) < .0007,"Acceleration at "+f.t);
    assert.ok(last.forward.angleTo(f.forward) < .022,"Attitude at "+f.t);
    assert.ok(last.up.angleTo(f.up) < .014,"Bank at "+f.t);
  }
  const normal = new Vector3().crossVectors(f.forward,f.up);
  assert.ok(normal.distanceTo(f.right)<1e-10);
  maxBank = Math.max(maxBank,Math.abs(f.roll/rad));
  maxMach = Math.max(maxMach,f.mach);
  const q = dynamicPressure(f);
  if (q > maxQ) {
    maxQ = q;
    peakTime = f.t;
  }
  assert.ok(f.agl>=2.02-1e-8 && f.fuel>0 && f.fuel<=1 && f.throttle>=0 && f.throttle<=1);
  last = f;
}
assert.ok(maxBank<45 && maxMach<3.30);
assert.ok(maxQ < .5*1.225*(450*1.852/3.6)**2);
console.log({ speeds, average, maxBank, maxMach, maxQ, peakTime });

// Reproduce the Apollo comparison from docs/sr71-flight.md. Report its
// current scale without pinning the reference mission to a particular fit.
const moon = new Vector3(384400,0,0);
let sphere = 0, ellipsoid = 0, previousPoint, previousFixed;
for (let i=0;i<=20000;i++) {
  const t = apollo.entry + i*(apollo.splash-apollo.entry)/20000;
  const { geo } = apolloOrbit(apollo11.start + 1000*t,moon);
  const point = new Vector3().setFromSphericalCoords(
    6371000,Math.PI/2-geo.latitude,Math.PI/2+geo.longitude,
  );
  const fixed = ecef(geo);
  if (i) {
    sphere += point.distanceTo(previousPoint);
    ellipsoid += fixed.distanceTo(previousFixed);
  }
  previousPoint = point;
  previousFixed = fixed;
}
console.log("Apollo entry to splashdown (m)", {
  sphere, ellipsoid, differencePer25km:25000*(ellipsoid/sphere-1),
});
