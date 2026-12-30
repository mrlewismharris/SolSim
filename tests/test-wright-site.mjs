import assert from "node:assert/strict";
import { Box3, DataUtils, EquirectangularReflectionMapping, LinearMipmapLinearFilter, PerspectiveCamera, Raycaster, Scene, Vector3 } from "three";
import { wrightFrame } from "../src/camera/wright-broadcast.mjs";
import { fieldLight } from "../src/spacecraft/wright-daylight.js";
import { trials, events, wrightFlyer } from "../src/spacecraft/wright-events.mjs";
import { wrightFlight } from "../src/spacecraft/wright-flight.js";
import { createWrightAirframe } from "../src/spacecraft/wright-airframe.js";
import { createWrightSite, wrightGroundHeight as height } from "../src/spacecraft/wright-site.js";

const close = (x,y,tolerance=1e-5) => assert(Math.abs(x-y)<tolerance, x + " vs " + y);

// Keep the two sources of reflected light distinct. In the linear map,
// the sand is warm, the zenith is cool and the brightest light is sunward.
{
  const scene = new Scene();
  const light = fieldLight(scene);
  assert.equal(scene.environment.mapping, EquirectangularReflectionMapping);
  const { data, width, height } = scene.environment.image;
  const rgb = (u,v) => {
    const index = 4 * (Math.floor(u*width) + width*Math.floor(v*height));
    return Array.from(data.subarray(index,index+3), DataUtils.fromHalfFloat);
  };
  const sand = rgb(.5,.05), sky = rgb(.5,.95), sun = rgb(.5,2/3);
  assert.ok(sand[0] > sand[2] && sky[2] > sky[0]);
  assert.ok(sun[0] > 1 && sun[0] > rgb(0,2/3)[0]);
  assert.ok(scene.environmentIntensity > 0 && light.castShadow);
  const shadow = light.shadow;
  const texel = (shadow.camera.right-shadow.camera.left)/shadow.mapSize.x;
  assert.ok(texel * shadow.radius < .015, "Keep the shadow filter below 15 mm");
}

const site = createWrightSite();
const find = name => {
  const node = site.root.getObjectByName(name);
  assert.ok(node, name);
  return node;
};
const ray = new Raycaster();
ray.ray.direction.set(0,-1,0);
function top(node, x, z) {
  ray.ray.origin.set(x,40,z);
  return ray.intersectObject(node, true)[0]?.point.y;
}
const bounds = obj => new Box3().setFromObject(obj,true);
const update = t => {
  const f = wrightFlight(t);
  site.update(f, new Vector3(-.82,.52,.30));
  site.root.updateMatrixWorld(true);
  return f;
};

update(events.pad);
const sand = find("Level sand, hummock and shifting dunes"), camp = find("1903 hangar and living quarters");
const track = find("Four-section launch rail"), restraint = find("Restraint and release eye");
const truck = find("Two-hub launching truck"), pin = find("Release pin");
const front = find("Forward truck hub"), rear = find("Rear truck hub");
const marks = find("Ground contact marks"), puffs = find("Sand disturbed at touchdown");
const sheet = find("Signal sheet");
assert.equal(wrightFlyer.heading,0);
assert(sand.receiveShadow && sand.material.map.generateMipmaps && sand.material.aoMap.generateMipmaps);
close(camp.position.z,200*.3048);
close(camp.rotation.y,-Math.PI/4);
// Local wind banks blend into the field in the same metre-space UVs.
// Keep their edges below grade, and the floor inside the hangar clear.
const banks = find("Sand against the camp");
assert.equal(banks.material,sand.material);
assert(bounds(banks).max.y>.08 && bounds(banks).max.y<.4);
const {position:bank,uv:bankUv} = banks.geometry.attributes;
for (let i=0; i<bank.count; i++) {
  close(bank.getX(i),bankUv.getX(i));
  close(bank.getZ(i),bankUv.getY(i));
  const q = camp.worldToLocal(new Vector3().fromBufferAttribute(bank,i));
  if (Math.abs(q.x)<6.7 && Math.abs(q.z)<2.35) assert(q.y<=0);
}
for (const mesh of camp.children) assert(mesh.material.vertexColors && mesh.geometry.attributes.color);
// Probe just inside each gable, where the stepped planks used to break
// through the roof. Both slopes must stay continuous out to the eaves.
for (const [x,z,end,eaves] of [[0,0,22,9],[-1.52,8.3,20,7]]) {
  for (const s of [-1,1]) for (let j=-32; j<=32; j++) {
    if (!j) continue; // pole at the front ridge
    const point = camp.localToWorld(new Vector3(x+s*(end*.3048-.021),0,z+8*.3048*j/32));
    close(top(camp,point.x,point.z),eaves*.3048+.105+1.02*(1-Math.abs(j)/32));
  }
}
// Look squarely at the rear wall. Neither the floor nor the corner
// posts should present a competing face at the surface of the boards.
const back = new Raycaster();
back.ray.direction.set(-1,0,0).transformDirection(camp.matrixWorld);
for (const y of [.031,.43,1.52,2.64]) for (const z of [-2.38,-2.21,-1.2,.59,2.21,2.38]) {
  back.ray.origin.copy(camp.localToWorld(new Vector3(22*.3048+1,y,z)));
  const [wall, next] = back.intersectObject(camp,true);
  close(wall.distance,1);
  assert.ok(!next || next.distance > 1.10, "framing overlaps rear siding");
  if (y>.08 && Math.abs(z)===2.21)
    assert.ok(!next || next.distance > 1.20, "buried corner post face behind siding");
}
for (const name of ["Hangar boarding","Workshop board and batten","Battened roof"]) {
  const {map} = camp.children.find(child=>child.material.name===name).material;
  assert.ok(map.generateMipmaps && map.minFilter===LinearMipmapLinearFilter && map.anisotropy>=4);
}
for (const [x,z,h] of [[-402,61,100],[-380,-345,60],[-136,-290,30]]) {
  close(top(sand,x,z), h*.3048,.17);
}
for (let x=-13; x<=289; x+=1) {
  for (const z of [-12,-6,0,6,12]) {
    const hummock = .36*Math.max(0,1-((x-256)/5)**2-(z/7)**2)**2;
    close(height(x,z),hummock);
  }
}
for (const x of [-10,0,12.192,17.738,48.768,65.532,73.152,271.882])
  for (const z of [-10,0,10,60.96]) if (z<20 || x<15) close(top(sand,x,z),0);
close(top(sand,256,0),.36);
// These control points are from T03538, not modern road or seawall coordinates.
for (const [x,z] of [[-1400,1778],[-400,1293],[0,1103],[200,1008],[600,796],[1600,289]]) {
  close(top(sand,x,z),find("Atlantic").position.y);
  assert(height(x,z-24)>-3 && height(x,z+24)<-3);
}

const rail = bounds(track);
close(rail.max.x-rail.min.x,60*.3048,.0011);
close(rail.min.x,-.55,.001);
close(rail.max.x,17.738,.001);
for (let i=0; i<4; i++) {
  const x=-.55+(i+.5)*15*.3048;
  close(top(track,x,0),.106);
  close(top(track,x,.024),.1024,.002);
  for (let j=0; j<10; j++)
    close(top(track,x+(j-4.5)*(15*.3048-.1)/9,.012),.106,1e-6);
}
for (const hub of [front,rear]) assert.ok(bounds(hub).max.y <= .147001);
close(bounds(truck).max.z-bounds(truck).min.z,6*.3048);
for (const s of [-1,1]) close(top(truck,0,s*.7239),8*.0254);
const bench = bounds(find("Wing rest"));
for (const name of ["Ignition battery","Shovel","Tools"]) assert(bounds(find(name)).min.z>7.02);
for (const name of ["Ignition battery","Shovel","Tools","Wing rest"]) {
  const bottom = bounds(find(name)).min.y;
  assert(bottom>=-.007 && bottom<=.0001,name+" should rest on or slightly in the sand");
}

// Measure the bottom of the actual assembled right wing as it passes the
// support, including the drooping aft hem. Check skid and roller datums too.
const plane = createWrightAirframe();
plane.update(wrightFlight(-7));
plane.root.position.y=.2032;
plane.root.updateMatrixWorld(true);
const skid = plane.root.getObjectByName("Ash skids and forward stays");
const antiNose = plane.root.getObjectByName("Forward rail roller");
close(bounds(antiNose).min.y,top(track,2.8,0),.0001);
const p = new Vector3();
let lowest = Infinity;
plane.root.traverse(mesh => {
  const pos = mesh.geometry?.attributes.position;
  if (!pos) return;
  for (let i=0; i<pos.count; i++) {
    p.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
    if (p.z>=bench.min.z-.1 && p.z<=bench.max.z+.1 && p.x<=bench.max.x)
      lowest = Math.min(lowest,p.y);
  }
});
const fromBelow = new Raycaster(new Vector3(0,0,.7239), new Vector3(0,1,0));
close(fromBelow.intersectObject(skid,true)[0].point.y,top(truck,0,.7239));
assert(lowest-bench.max.y>.01,"moving wing clears the bench");

// The pin must clear the eye before the wire swings away.
const eye = restraint.localToWorld(new Vector3(.451,0,0));
close(pin.position.x,eye.x,.002);
close(pin.position.y,eye.y,.002);
update(-7+.037);
assert(bounds(pin).min.z>eye.z+.003);
close(restraint.rotation.z,.076);
update(-6.7);
assert(restraint.rotation.z<0 && bounds(restraint).min.y>-.01);
for (const run of trials) {
  for (const dt of [-7,-6,-2,-.01,0]) {
    const f=update(run.lift+dt);
    close(f.x,truck.position.x);
    close(f.y,top(truck,f.x,-.7239));
    close(f.y-.0972,top(track,f.x+2.8,0));
  }
}

// Check the bottom face of the longitudinal chassis over the end of the
// rail. Testing the eight corners alone misses a strike near the midpoint.
let gap=Infinity, tilt=0;
for (let i=0; i<=850; i++) {
  update(2.05+i*.001);
  const a=truck.rotation.z;
  const x=Math.min(.2124,(17.738-truck.position.x+.148*Math.sin(a))/Math.cos(a));
  tilt = Math.min(tilt,a);
  if (x>=-.2124) gap=Math.min(gap,truck.position.y+x*Math.sin(a)+.148*Math.cos(a)-.106);
}
assert(gap>.003 && tilt<-.2);
for (const wheel of [front,rear]) close(wheel.getWorldPosition(p).y,.019);
assert.equal(truck.rotation.z,0);
for (const [i,run] of trials.entries()) {
  update(run.land-.001);
  assert.equal(puffs.count,0);
  assert.equal(marks.count,[0,3,6,10][i]);
  update(run.land+.02);
  assert(puffs.count>0);
  assert.equal(marks.count,[1,4,7,11][i]);
  if (i===2) assert(marks.instanceMatrix.array[16*6+14]<-3,"left wing contacts first");
  update(run.land+1.5);
  assert.equal(puffs.count,0);
  assert.equal(marks.count,[3,6,10,13][i]);
}

function snapshot(t) {
  update(t);
  const instances = node => [...node.instanceMatrix.array.slice(0,16*node.count)];
  return [truck.matrixWorld.toArray(),front.matrixWorld.toArray(),pin.matrixWorld.toArray(),
    restraint.matrixWorld.toArray(),instances(marks),instances(puffs),[...sheet.geometry.attributes.position.array]];
}
const times = [-7,-6.95,-.06,.95,2.36,2.57,12.32,2689,3915.12,5159.36];
const samples = times.map(t=>[t,snapshot(t)]);
for (const [t,ref] of samples.reverse()) assert.deepEqual(snapshot(t),ref);

// Follow the travelling folds from the fixed hoist to the free edge.
const {position:cloth,uv:clothUv} = sheet.geometry.attributes;
const now = new Vector3(), last = new Vector3();
for (let step=0; step<60; step++) {
  update(-7+step/30);
  let length=0;
  for (let j=0; j<cloth.count; j++) {
    now.fromBufferAttribute(cloth,j);
    if (clothUv.getX(j)===0) {
      length=0;
      close(now.x,0);
      close(now.z,0);
    } else length+=now.distanceTo(last);
    if (clothUv.getX(j)===1) close(length,1.68);
    last.copy(now);
  }
}

// Geographic placement of foreground objects is fitted to the negative.
// A pixel residual is a consistency check, not a historic survey tolerance.
const shot=wrightFrame({wright:wrightFlight(events.plate),t:events.plate,cameraId:"negative"},
  {mode:"third",zoom:1},{width:1024/738,height:1});
const lens=new PerspectiveCamera(shot.fov,1024/738,shot.near,shot.far);
lens.position.copy(shot.position);
lens.lookAt(shot.target);
lens.updateMatrixWorld();
const landmarks = [
  [find("Wing rest").position, .182, 540,444],
  [find("Ignition battery").position, .10, 830,435],
  [find("Tools").position, .09, 783,429],
  [new Vector3(17.738,0,0), .106,624,380],
];
const errors = landmarks.map(([pos,y,x0,y0])=>{
  const q=pos.clone().setY(y).project(lens);
  return Math.hypot((q.x+1)*512-x0,(1-q.y)*369-y0);
});
assert(Math.max(...errors)<16);
console.log({ wingClearance:lowest-bench.max.y, chassisClearance:gap, plateErrors:errors });
