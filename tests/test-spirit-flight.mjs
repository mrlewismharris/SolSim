import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Vector3 } from "three";
import { PNG } from "pngjs";
import { Body, Equator, Horizon, Observer } from "astronomy-engine";
import { events as e, spirit } from "../src/spacecraft/spirit-events.mjs";
import { spiritFlight as flight, spiritOrbit } from "../src/spacecraft/spirit-flight.js";
import { spiritChapters, spiritIssues } from "../src/spacecraft/spirit-guide.mjs";
import { roosevelt, bourget } from "../src/spacecraft/spirit-site.mjs";
import { getSpiritHeight } from "../src/spacecraft/spirit-terrain-height.js";

const rad = Math.PI/180, feet = .3048, mile = 1609.344;
const near = (value, target, tolerance, label) =>
  assert.ok(Math.abs(value-target) < tolerance, label+" "+value+" vs "+target);
const date = t => new Date(spirit.start + 1000*t);
const state = t => spiritOrbit(date(t)).pos;
const local = (t,timeZone) => new Intl.DateTimeFormat("en-GB",{ timeZone, hour:"numeric", minute:"numeric" }).format(date(t));
assert.equal(date(0).toISOString(), "1927-05-20T11:52:00.000Z");
assert.equal(date(e.touch).toISOString(), "1927-05-21T21:22:00.000Z");
assert.equal(local(0,"America/New_York"), "07:52");
assert.equal(local(e.johns,"America/New_York"), "19:15");
assert.equal(local(e.touch,"Europe/Paris"), "22:22");
assert.equal(e.touch, 33.5*3600);
assert.ok(state(e.pad-1).absent && state(e.end+1).absent);
assert.ok(!state(e.pad).absent && !state(e.end).absent);
assert.equal(spirit.motion, "Reconstructed");

let previous = -Infinity;
for (const [key,t,,grade] of spirit.events) {
  assert.equal(grade,["lift","johns","touch"].includes(key) ? "Recorded" : "Reconstructed");
  assert.ok(t > previous && spirit.notes[key]);
  previous = t;
  const at = state(t).flight;
  const after = flight(t+.01), before = flight(t-.01);
  assert.ok(after.point.distanceTo(before.point) < .0013,key);
  assert.ok(after.motion.distanceTo(before.motion) < .00011,key);
  assert.ok(after.forward.angleTo(before.forward) < .01,key);
  assert.deepEqual(flight(t),at,"Rewind to "+key);
}
previous = e.pad;
for (const chapter of spiritChapters) {
  assert.ok(Object.hasOwn(e,chapter.key));
  assert.ok(previous <= chapter.start && chapter.start < chapter.end);
  previous = chapter.end;
}
assert.equal(previous,e.end);
assert.deepEqual(Object.keys(spiritIssues), ["ice"]);
assert.ok(spiritChapters.some(c => c.key==="ice" && c.start < e.ice && c.end > e.ice));
assert.equal(flight(e.ice-12).ice,0);
assert.equal(flight(e.ice).ice,1);
assert.equal(flight(57600).ice,0);
near(flight(e.ice+47).heading-flight(e.ice).heading,Math.PI,.001,"Icing reversal");
near(flight(e.ice+119).heading,flight(e.ice).heading,.001,"Resume easterly course");
near(flight(e.boats).boatX,0,.001,"Boat pass");
near(flight(e.boats).boatZ,-23,.001,"Boat clearance");
near(Math.hypot(flight(e.paris).towerX,flight(e.paris).towerZ),1000,.3,"Paris orbit");
assert.ok(flight(e.touch-15).roll < 0 && flight(e.touch-15).yaw > 0,"Left slip");

// Direct measurements and estimates from the pilot and the designer.
// Clearance is measured from the lower tyre with bank included.
const tyre = f => .381 + 1.35*Math.abs(Math.sin(f.roll)*Math.cos(f.pitch));
for (const [t,x,top,height] of [[e.tractor,roosevelt.tractorX,2,15],[e.wires,roosevelt.wiresX,8,20]]) {
  const f = flight(t);
  near(f.runwayX,x,.001,"Obstacle station");
  near(f.agl-tyre(f)-top,height*feet,.06,"Clearance");
}
near(flight(0).distance,2500*feet,.001,"Takeoff distance");
near(flight(0).longitude/rad,-73.59405,.00001,"Lift marker");
near(flight(0).heading,roosevelt.heading,1e-8,"Eastward takeoff");
near(flight(e.touch).heading,bourget.heading,1e-8,"Westward landing");
near(flight(e.end).heading,Math.PI/2,1e-8,"Taxi back");
for (const t of [e.roll,e.turn,e.end]) near(flight(t).speed,0,1e-8,"Stationary");
assert.ok(flight(0).wheelTravel < flight(12).wheelTravel);
assert.equal(flight(12).wheelTravel,flight(e.touch).wheelTravel);
assert.ok(flight(e.touch+.1).wheelTravel > flight(e.touch).wheelTravel);
assert.equal(flight(e.start).rpm,0);
assert.equal(flight(36).rpm,1750);
assert.equal(flight(e.cutoff).throttle,0);
assert.ok(flight(e.cutoff).rpm > 0);
assert.equal(flight(e.cutoff+2).rpm,0);
assert.equal(flight(e.end).propeller,flight(e.cutoff+2).propeller);
near(flight(e.pad).fuel*450,450,.001,"Initial fuel");
near(flight(e.touch).fuel*450,85,.5,"Landing reserve");
for (const [t,ft] of [[3600,500],[e.cape,150],[e.waves,10],[e.ice,10000],[e.blind,1500],[e.paris,4000]])
  near(flight(t).altitude*1000,ft*feet,.001,"Height at "+t);

// Verify light against the reconstructed geography and historical clock.
function sunAngle(t) {
  const f = flight(t);
  const observer = new Observer(f.latitude/rad,f.longitude/rad,0);
  const {ra,dec} = Equator(Body.Sun,date(t),observer,true,true);
  return Horizon(date(t),observer,ra,dec).altitude;
}
assert.ok(sunAngle(e.ice)<-12 && sunAngle(e.dawn)>-6 && sunAngle(e.dawn)<0);
assert.ok(sunAngle(e.cherbourg)>0 && sunAngle(e.paris)<-10);

// Independently sum geographic surface chords in metres on WGS84 and
// on the simulator sphere. Do not confuse either track with FAI distance.
function surface(f) {
  const n = f.point.clone().normalize();
  const e2 = 1-(1-1/298.257223563)**2;
  const p = n.clone().multiplyScalar(6378137/Math.sqrt(1-e2*n.y*n.y));
  p.y *= 1-e2;
  return { p, sphere:n.multiplyScalar(6371000) };
}
const terrain = ["west","east","breton","kerry"].map(id =>
  PNG.sync.read(readFileSync(new URL("../public/spirit/"+id+".png",import.meta.url))));
// Keep highlighted landfalls over their named coasts as the route changes.
for (const t of [e.breton,e.ireland])
  assert.ok(getSpiritHeight(flight(t),...terrain)>1,"Land visible at "+t);
let last, lastPoint, wgs = 0, sphere = 0, bank = 0, fastest = 0, peakG = 0, minClearance = Infinity;
let stillAirQ = 0, peakTime;
for (let i=e.pad*2; i<=e.end*2; i++) {
  const t = i/2, f = flight(t);
  const clearance = f.altitude*1000-getSpiritHeight(f,...terrain)-tyre(f);
  if (t <= 0 || t >= e.touch) {
    near(clearance,0,1e-6,"Ground contact");
    assert.ok(f.agl - 5.84*Math.sin(f.pitch) + .852*Math.cos(f.pitch) >= 0,"Skid contact");
  } else {
    assert.ok(clearance>0,"Terrain clearance at "+t);
    if (t>=30 && t<=e.touch-30) minClearance = Math.min(minClearance,clearance);
    assert.ok(f.speed>.025,"Ground speed floor at "+t);
  }
  if (last) {
    peakG = Math.max(peakG,2000*f.motion.distanceTo(last.motion)/9.81);
    assert.ok(f.up.angleTo(last.up)<.08 && f.forward.angleTo(last.forward)<.19,"Attitude at "+t);
    assert.ok(f.fuel<=last.fuel && f.fuel>0 && f.throttle>=0 && f.throttle<=1);
    assert.ok(f.range>=last.range && f.wheelTravel>=last.wheelTravel-1e-7,"Travel at "+t);
  }
  assert.ok(new Vector3().crossVectors(f.forward,f.up).distanceTo(f.right)<1e-10);
  if (0<=t && t<=e.touch) {
    const now = surface(f);
    if (lastPoint) {
      wgs += now.p.distanceTo(lastPoint.p);
      sphere += now.sphere.distanceTo(lastPoint.sphere);
    }
    lastPoint = now;
    near(f.range,wgs,2,"Integrated track at "+t);
  }
  // Still-air sensitivity only. Wind histories were not recovered.
  const q = .5*1.225*(1-2.25577e-5*f.altitude*1000)**4.25588*f.motion.lengthSq()*1e6;
  if (q>stillAirQ) { stillAirQ = q; peakTime = t; }
  bank = Math.max(bank,Math.abs(f.roll)/rad);
  fastest = Math.max(fastest,f.speed*1000);
  last = f;
}
assert.ok(bank<30 && fastest<62 && peakG<.55 && minClearance>2.6);
// The AP reported roughly 100 mph for the approach to St. John’s.
// PBS cites about 400 miles at four hours, and 107 mph in still air at two.
const coastalMph = flight(e.johns).range/mile/(e.johns/3600);
near(coastalMph,100,5,"Mean speed through St. John’s");
const fourHours = flight(14400).range/mile;
const capeMph = flight(e.cape).speed*3600000/mile;
near(fourHours,400,10,"Four-hour distance");
near(capeMph,107,4,"Airspeed in still air");
const direct = flight(0).point.angleTo(flight(e.touch).point)*6371;
near(direct,5809,.5,"FAI direct distance, spherical approximation");
console.log({ wgs, sphere, direct, model:flight(e.touch).range, bank, fastest, peakG, minClearance, stillAirQ, peakTime, coastalMph, fourHours, capeMph });
