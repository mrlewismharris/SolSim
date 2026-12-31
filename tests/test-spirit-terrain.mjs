import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Box3, Matrix4, Vector3 } from "three";
import { PNG } from "pngjs";
import { spiritFlight as flight } from "../src/spacecraft/spirit-flight.js";
import { events as e } from "../src/spacecraft/spirit-events.mjs";
import { bourget, roosevelt } from "../src/spacecraft/spirit-site.mjs";
import { getSpiritHeight, regions } from "../src/spacecraft/spirit-terrain-height.js";
import { createAirfields, createLandmarks } from "../src/spacecraft/spirit-terrain-sites.js";

const asset = name => readFileSync(new URL("../public/spirit/"+name,import.meta.url));
for (const [name,width,height] of [
  ["west",6144,3072],["east",4096,1536],["long-island",2048,1536],
  ["plymouth",1536,1536],
  ...["cape","nova","johns","dingle","cornwall","cherbourg"].map(name=>[name,1024,1024]),
  ["paris",2880,2088],["breton",2048,1536],["kerry",2048,1536],
]) {
  const image = asset(name+".webp");
  assert.equal(image.toString("ascii",8,16),"WEBPVP8 ");
  assert.equal(image.readUInt16LE(26),width);
  assert.equal(image.readUInt16LE(28),height);
}
const maps = ["west","east","breton","kerry"].map(name => PNG.sync.read(asset(name+".png")));
const height = f => getSpiritHeight(f,...maps);
for (const [i,region] of regions.entries()) {
  assert.equal(maps[i].width,region.bounds[2]*160);
  assert.equal(maps[i].height,region.bounds[3]*160);
  assert.deepEqual([maps[i+2].width,maps[i+2].height],[512,384]);
  // At the very edge of each high-resolution layer the relief must
  // exactly match the enclosing mesh, including the four corners.
  const [lon,lat,w,h] = region.shore;
  for (let n=0; n<=100; n++) {
    for (const [x,z] of [[n/100,0],[n/100,1],[0,n/100],[1,n/100]]) {
      const f = { longitude:(lon+x*w)*Math.PI/180, latitude:(lat+z*h)*Math.PI/180,
        runwayX:1000000, runwayZ:1000000 };
      assert.ok(Math.abs(height(f)-getSpiritHeight(f,maps[0],maps[1]))<1e-6);
    }
  }
}
assert.equal(roosevelt.length,1524);
assert.ok(roosevelt.centre - roosevelt.length/2 < flight(e.roll).runwayX);
assert.ok(roosevelt.centre + roosevelt.length/2 < roosevelt.wiresX);
assert.equal(height(flight(e.lift)),roosevelt.elevation);
assert.equal(height(flight(e.touch)),bourget.elevation);
assert.equal(height(flight(e.boats)),0);
assert.ok(Math.abs(height(flight(e.breton))-62.80)<.02);
assert.equal(height(flight(e.ireland-10)),0);
assert.ok(height(flight(e.ireland))>1);

// Inspect actual instance extents in runway metres, including the
// telephone line between the two nearest poles.
function bounds(group) {
  const result = [], matrix = new Matrix4();
  for (const mesh of group.children) {
    if (!mesh.isInstancedMesh || mesh.material.transparent) continue;
    mesh.geometry.computeBoundingBox();
    for (let i=0;i<mesh.count;i++) {
      mesh.getMatrixAt(i,matrix);
      result.push(mesh.geometry.boundingBox.clone().applyMatrix4(matrix));
    }
  }
  return result;
}
const sites = createAirfields();
const departure = bounds(sites.newYork);
const corridor = departure.filter(box => box.max.z>=-7.1 && box.min.z<=7.1);
for (const [t,x,expected,ft] of [[e.tractor,roosevelt.tractorX,2,15],[e.wires,roosevelt.wiresX,8,20]]) {
  const boxes = corridor.filter(box => box.min.x<x+2 && box.max.x>x-2);
  const height = Math.max(...boxes.map(box=>box.max.y));
  assert.ok(Math.abs(height-expected)<.001);
  assert.ok(Math.abs(flight(t).agl-.381-height-ft*.3048)<.001);
}
assert.ok(corridor.every(box => box.min.x>1068),"No obstruction before the tractor");
const arrival = bounds(sites.paris);
assert.ok(arrival.every(box=>box.max.z<-90 || box.min.z>120),"Clear grass strip");
const people = sites.paris.children.at(-1);
const approach = t => {
  sites.arrival(flight(t));
  return new Box3().setFromObject(people);
};
const last = approach(e.end);
assert.ok(last.max.z < 5 && last.max.z>3,"Crowd clear of the final wingtip");
assert.ok(approach(e.turn).max.z<-96);
assert.deepEqual(approach(e.end),last);

const { vessel, eiffel } = createLandmarks();
const top = new Box3().setFromObject(eiffel).max.y;
assert.ok(Math.abs(top-318)<.01);
const hull = new Box3().setFromObject(vessel.children[0]);
assert.ok(hull.min.y<0 && hull.max.y>8,"Mast and hull straddle sea level");
assert.ok(hull.min.z-flight(e.boats).boatZ>7.1,"Boat clears starboard wing");

// Isolate the projection difference on the same eastbound baseline.
const lift = flight(0);
const wgs = Math.cos(roosevelt.latitude)*6378137 /
  Math.sqrt(1-(1-(1-1/298.257223563)**2)*Math.sin(roosevelt.latitude)**2);
const arc = lift.longitude-roosevelt.longitude;
const sphereError = 6371000*Math.cos(roosevelt.latitude)*arc - lift.runwayX;
assert.ok(Math.abs(wgs*arc-lift.runwayX)<.00001);
assert.ok(sphereError < -2 && sphereError > -2.2);
console.log("Spirit terrain, registration, coastal boundaries and obstacle clearances passed",sphereError);
