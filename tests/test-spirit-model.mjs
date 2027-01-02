import assert from "node:assert/strict";
import { Box3, Raycaster, Vector3 } from "three";
import { events as e } from "../src/spacecraft/spirit-events.mjs";
import { spiritFlight } from "../src/spacecraft/spirit-flight.js";
import { createSpiritModel } from "../src/spacecraft/spirit-model.js";

const { group, update } = createSpiritModel();
const part = name => {
  const node = group.getObjectByName(name);
  assert(node, name);
  return node;
};
const box = node => new Box3().setFromObject(node, true);
const size = node => box(node).getSize(new Vector3());
const near = (got, want, tolerance, label) =>
  assert(Math.abs(got-want) < tolerance, label + " " + got + " vs " + want);
const ft = .3048, inch = ft/12;
group.traverse(m => {
  if (!m.isMesh) return;
  for (const attr of Object.values(m.geometry.attributes))
    assert(attr.array.every(Number.isFinite), m.parent.name);
});

// Check the actual vertices against the museum catalogue and Hall TN 257,
// printed p. 8. The propeller is horizontal in the reference frame.
const wing = part("Wing skin"), blades = part("Standard Steel blades");
near(size(group).x,27*ft+8*inch,.0001,"length");
near(size(wing).z,46*ft,.0001,"span");
near(size(wing).x,7*ft,.0001,"chord");
near(size(blades).z,8*ft+9*inch,.0001,"propeller diameter");
near(box(part("Rudder")).max.y+.381,9*ft+10*inch,.001,"level height");
for (const wheel of ["Port wheel","Starboard wheel"]) {
  near(size(part(wheel)).x,30*inch,.0001,wheel);
  near(size(part(wheel)).y,30*inch,.0001,wheel);
}

// Sum the upward projection of each triangle on the top wing skin.
// The residual mainly comes from polygonising four rounded corners.
const skin = wing.geometry.toNonIndexed().getAttribute("position");
let area = 0;
for (let i=0; i<skin.count; i+=3) {
  const x = j => skin.getX(i+j)-skin.getX(i), z = j => skin.getZ(i+j)-skin.getZ(i);
  area += Math.max(0,z(1)*x(2)-x(1)*z(2))/2;
}
near(area/ft**2,319,.025,"area, ft²");

// Recover cylinder axes from the outer rocker covers, independent of
// vertex order and batching. Check spacing as well as swept diameter.
const heads = new Set();
let radius = 0, front = -Infinity;
part("Wright J-5C").traverse(n => {
  if (!n.isMesh) return;
  const p = n.geometry.getAttribute("position");
  for (let i=0; i<p.count; i++) {
    const y = p.getY(i), z = p.getZ(i), r = Math.hypot(y,z);
    radius = Math.max(radius,r);
    if (r>.2) front = Math.max(front,p.getX(i)+n.matrixWorld.elements[12]);
    if (r<.55) continue;
    const index = Math.atan2(z,y)*9/(2*Math.PI);
    assert(Math.abs(index-Math.round(index))<.36);
    heads.add(Math.round(index));
  }
});
assert.equal(heads.size,9);
near(2*radius,45*inch,.001,"radial diameter");

// Outside the spinner, even the rearmost part of the twisted blades
// clears the cylinder heads. Rotation about X cannot alter this gap.
const propToEngine = box(blades).min.x - front;
assert(propToEngine>.05, "blade clearance " + propToEngine);

// Probe the two blades and the open quadrants separately from the blur.
const prop = new Raycaster();
for (const s of [-1,1]) {
  prop.set(new Vector3(3,1.39,s*.9),new Vector3(-1,0,0));
  assert(prop.intersectObject(blades).length);
  prop.set(new Vector3(3,1.39+s*.9,0),new Vector3(-1,0,0));
  assert.equal(prop.intersectObject(blades).length,0);
}

function pose(t) {
  const f = spiritFlight(t);
  update(f);
  group.rotation.set(f.roll,0,f.pitch,"YZX");
  group.position.y = f.agl;
  group.updateMatrixWorld(true);
  return f;
}

// World-space ground contacts on the local field plane, regardless of
// tyre clocking. Include the full swept prop disk at every attitude.
let wheelGap=0, skidGap=0, propGap=Infinity, samples=0;
for (const [start,end] of [[e.roll,0],[e.touch,e.end]]) {
  for (let t=start; t<=end; t+=.5) {
    const f = pose(t);
    for (const wheel of ["Port wheel","Starboard wheel"])
      wheelGap = Math.max(wheelGap,Math.abs(box(part(wheel)).min.y));
    const skid = box(part("Tail skid")).min.y;
    assert(skid>=-.0001);
    if (Math.abs(f.pitch-Math.PI/15)<1e-7) skidGap=Math.max(skidGap,skid);
    propGap=Math.min(propGap,box(part("Propeller")).min.y);
    samples++;
  }
}
assert(wheelGap<.0003 && skidGap<.0001 && propGap>.48);
pose(e.lift);
assert(box(part("Tail skid")).min.y>.7);
pose(e.approach+21);
assert(part("Rudder").rotation.y>.18);

// Seeks, repeats and reverse motion must reconstruct every moving part.
// The guided camera aims at the starboard leading edge as ice appears.
const frost = part("Leading edge ice");
const state = t => {
  pose(t);
  return [part("Propeller").rotation.x,part("Earth inductor").rotation.y,
    part("Rudder").rotation.y,part("Port wheel").rotation.z,
    blades.visible,part("Blade sweep").visible,frost.visible,frost.children[0].material.opacity];
};
const issue = state(e.ice);
assert(frost.visible && !blades.visible && frost.children[0].material.opacity>.9);
const eye = new Vector3(2.15,2.91,4.55).applyMatrix4(group.matrixWorld);
const aim = new Vector3(.33,2.24,3.1).applyMatrix4(group.matrixWorld);
const ray = new Raycaster(eye,aim.clone().sub(eye).normalize());
const hit = ray.intersectObject(frost)[0];
assert(hit && hit.distance<ray.intersectObject(wing)[0].distance);
const stop = state(e.end);
assert(!frost.visible && blades.visible && !part("Blade sweep").visible);
state(e.ice-12);
assert(!frost.visible);
assert.deepEqual(state(e.ice),issue);
state(e.pad);
assert(blades.visible && !frost.visible);
assert.deepEqual(state(e.end),stop);
console.log("Ryan NYP geometry, nine cylinders, icing, restart and rewind passed",
  {samples,wheelGap,skidGap,propGap,propToEngine,area});
