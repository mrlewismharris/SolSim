import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Box3, FileLoader, Group, Matrix4, PerspectiveCamera, Quaternion, Raycaster, ShaderLib, Texture, TextureLoader, Vector3 as V } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mobileLauncher } from "../src/spacecraft/apollo-launcher.js";
import { padRotation } from "../src/camera/sputnik-broadcast.mjs";
import { soyuzFrame, soyuzIssueFrame, soyuzPose } from "../src/camera/soyuz-broadcast.mjs";
import { missionNear } from "../src/camera/mission-depth.js";
import { fuelBudget } from "../src/spacecraft/engine-levels.js";
import { grade, trenchFloor } from "../src/spacecraft/sputnik-events.mjs";
import { events as e, plannedEvents as plan, soyuz5 } from "../src/spacecraft/soyuz-events.mjs";
import { soyuzOrbit } from "../src/spacecraft/soyuz-orbit.js";
import { cabin, soyuzPower } from "../src/spacecraft/soyuz-power.mjs";
import { createSoyuzSite } from "../src/spacecraft/soyuz-site.js";
import { createSoyuzVehicle } from "../src/spacecraft/soyuz-vehicle.js";

const pad = new Group(), craft = new Group(), cape = new Group();
let site, model;
const texture = TextureLoader.prototype.load, file = FileLoader.prototype.load;
try {
  globalThis.document = { createElement: () => ({
    getContext: () => ({ fillRect() {}, fillText() {}, createRadialGradient: () => ({ addColorStop() {} }) }),
  }) };
  TextureLoader.prototype.load = () => new Texture();
  FileLoader.prototype.load = (path, done) => {
    const data = readFileSync(new URL("../public" + path, import.meta.url));
    done(data.buffer.slice(data.byteOffset, data.byteOffset + data.length));
  };
  site = createSoyuzSite(pad);
  model = createSoyuzVehicle(craft);
  mobileLauncher(cape, new PerspectiveCamera());
  cape.updateMatrixWorld();
} finally {
  delete globalThis.document;
  TextureLoader.prototype.load = texture;
  FileLoader.prototype.load = file;
}

const { core, upper, boosters, tower, fairings, skirts, spacecraft, service } = model;
const close = (a, b, tolerance = 1e-5) => assert(Math.abs(a - b) < tolerance, a + " vs " + b);
function seek(t) {
  const f = soyuzOrbit(soyuz5.start + Math.round(t * 1000)).pos.flight;
  f.pose = soyuzPose(f);
  f.engines = soyuzPower(t);
  model.update(t, f);
  craft.updateMatrixWorld();
  site.update(t, f.altitude * 1000);
  pad.updateMatrixWorld();
  return f;
}
function bounds(o) {
  const box = new Box3();
  o.traverseVisible(node => {
    if (node.material?.isMeshStandardMaterial) box.union(new Box3().setFromObject(node, true));
  });
  return box;
}
function jets(r) {
  let active = 0;
  craft.traverseVisible(o => { if (o.material?.uniforms?.nozzle?.value === r) ++active; });
  return active;
}
function vertices(node, check) {
  const p = new V();
  node.traverseVisible(mesh => {
    if (!mesh.material?.isMeshStandardMaterial) return;
    const pos = mesh.geometry.attributes.position;
    for (let i = 0; i < pos.count; ++i) {
      p.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      check(p.y, Math.hypot(p.x, p.z), p, mesh.material);
    }
  });
}

// 11A511 dimensions in metres, Baturin ed., p.82. Check the rendered
// envelope, including the air rudders and actual engine exit planes.
const start = seek(e.pad);

// Compare the shell profile itself. A maximum bounding box also includes
// fairings, brackets and pipes. Resolve angular stations on the actual
// ring so repeated vertices along UV seams don't inflate the count.
function section(root, height, mapped = false, tolerance = .00001) {
  const points = [];
  vertices(root, (y, r, point, material) => {
    if ((!mapped || material.map) && Math.abs(y - height) < tolerance) points.push(point.clone());
  });
  assert(points.length > 10);
  return points;
}
function span(points) {
  return new Box3().setFromPoints(points).getSize(new V());
}
function shell(points) {
  const centre = new Box3().setFromPoints(points).getCenter(new V());
  const angles = new Set(points.map(p => {
    const angle = Math.atan2(p.z - centre.z, p.x - centre.x);
    return Math.round((angle / (2 * Math.PI) + 1) * 10000) % 10000;
  }));
  const { x, z } = span(points);
  close(x, z, .0001);
  return { diameter: x, sides: angles.size };
}
for (const [body, y, d, count] of [
  ...boosters.map(b => [b, 2.97, 2.68, 64]), [core, 19.6, 2.95, 64], [upper, 30.01, 2.66, 80],
]) {
  const ring = shell(section(body, y, body !== upper));
  close(ring.diameter, d);
  assert(ring.sides >= count);
}
const deck = span(section(pad, grade, true));
close(deck.x, 40);
close(deck.z, 40);

// Use the same launch model scale and origin as apollo-models.js.
// Report the current benchmark without freezing another mission's errors.
const data = readFileSync(new URL("../public/apollo/SaturnV.glb", import.meta.url));
const loader = new GLTFLoader().register(parser => ({
  name: "Geometry only",
  beforeRoot() { parser.json.materials = parser.json.materials.map(() => ({})); },
}));
const { scene: saturn } = await loader.parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.length), "");
saturn.scale.setScalar(8.53);
saturn.position.set(0, 1.2, -.742 * 8.53);
saturn.updateMatrixWorld();
const launcher = cape.children.find(node => node.userData.inspection?.name === "Mobile launcher");
const platform = span(section(launcher, 0, true));
console.log("Apollo 11 reference meshes in metres", {
  stack: bounds(saturn).getSize(new V()).y,
  second: shell(section(saturn, 64.94, false, .005)),
  third: shell(section(saturn, 84.2, false, .005)),
  deck: [platform.x, platform.z],
});

const stack = bounds(craft);
close(stack.max.y, 49.012);
close(stack.min.y, 0);
for (const axis of ["x", "z"]) close(stack.max[axis] - stack.min[axis], 10.303);
for (const b of boosters) close(bounds(b).max.y, 19.825);
close(bounds(core).max.y, 28.465);
close(bounds(upper).min.y, 28.465);
close(bounds(upper).max.y, 36.099);
close(spacecraft.position.y, cabin);
close(bounds(tower).min.y, 44.1);
for (const half of fairings) {
  close(bounds(half).min.y, 36.099);
  close(bounds(half).max.y, 44.1);
}
for (const [name, count] of [["RD-107", 4], ["RD-108", 1], ["RD-0110", 1],
  ["RD-0110 · Steering nozzle", 4], ["Block I · Aft skirt", 3]])
  assert.equal(craft.getObjectsByProperty("name", name).length, count, name);

const arms = pad.getObjectsByProperty("name", "Tulip support arm");
const guides = pad.getObjectsByProperty("name", "Lower guide");
const towers = pad.getObjectsByProperty("name", "Access tower");
const mast = pad.getObjectByName("Block I umbilical"), cable = pad.getObjectByName("Cable mast");
assert.equal(towers.length, 2);
assert.equal(arms.length, 4);
assert.equal(guides.length, 4);
assert(!pad.getObjectByName("Emergency net"));
close(bounds(pad.getObjectByName("Flame trench")).min.y, trenchFloor);

// The 10 m tile and its pit infill share a geographic correction. Check
// Three's actual callbacks, including the infill's independent depth bias.
const terrain = new Set();
pad.traverse(node => {
  if (node.material?.defines?.DAYLIGHT_SITE) terrain.add(node.material);
});
assert.equal(terrain.size, 2);
assert.equal(new Set([...terrain].map(m => m.customProgramCacheKey())).size, 2);
for (const material of terrain) {
  const shader = { ...ShaderLib.basic, uniforms: {} };
  material.onBeforeCompile(shader);
  assert.equal(shader.fragmentShader.match(/vec3 soyuzSteppe\(/g)?.length, 1);
  assert.match(shader.fragmentShader, /orbital.rgb = soyuzSteppe\(orbital.rgb, ll, map, vMapUv,/);
  assert.equal(shader.vertexShader.includes(".92 * mvPosition.xyz"), !material.depthWrite);
}

// Raycast each rail and the ballast at both ends of the two-metre gap
// observed during the climb. A hit on bare terrain is 0.15 m below grade.
const track = pad.getObjectByName("Rail approach");
close(bounds(track).min.x, -358);
for (const mesh of track.children) {
  const { position, color } = mesh.geometry.attributes;
  for (let i = 0; i < color.count; ++i) {
    if (position.getX(i) >= -295) close(color.getW(i), 1);
    if (position.getX(i) <= -358) close(color.getW(i), 0);
  }
}
for (const x of [-247.95, -248.05, -248.95, -249.05, -249.95, -250.05]) {
  for (const z of [-9, 0, 9]) {
    for (const offset of [-1.46, -.762, .762, 1.46]) {
      const probe = new Raycaster(new V(x, 8, z + offset), new V(0, -1, 0));
      const { point } = probe.intersectObject(pad)[0];
      const steel = Math.abs(offset) < 1;
      close(point.y, grade + (steel ? .03 : -.051), steel ? .005 : .016);
    }
  }
}
const local = padRotation.clone().invert();
const direction = new V(0, 0, 1).applyQuaternion(start.pose.rotation).applyQuaternion(local);
close(Math.atan2(direction.x, -direction.z) * 180 / Math.PI, soyuz5.heading);

// At the guided repair pause all three fitted heads and the empty
// fourth socket must be visible through the real opening in the barrel.
const instrument = upper.getObjectByName("Electrical instrument");
const hatch = upper.getObjectByName("Block I · Access cover");
assert(!instrument.visible && !hatch.rotation.y);
const fault = seek(e.fault);
assert(instrument.visible);
const repair = soyuzIssueFrame("fault", fault, 1.6);
const toLocal = p => p.clone().sub(fault.pose.offset).applyQuaternion(fault.pose.rotation.clone().invert())
  .add(new V(0, fault.pose.focus));
const lensPoint = toLocal(repair.position);
close(toLocal(repair.target).distanceTo(instrument.position), 0);
const near = missionNear(repair.range, repair, "fault");
for (const x of [-.11, .11]) for (const y of [-.128, .128]) {
  const point = instrument.localToWorld(new V(x, y, 0));
  const ray = new Raycaster(lensPoint, point.clone().sub(lensPoint).normalize(), near, 1.2);
  const hit = ray.intersectObject(upper)[0];
  assert.equal(hit.object.parent, instrument);
  close(hit.point.z - point.z, x > 0 && y < 0 ? -.026 : .009);
  const atPad = p => p.clone().applyQuaternion(fault.pose.rotation).applyQuaternion(local);
  const obstruction = new Raycaster(atPad(lensPoint), atPad(ray.ray.direction), near, hit.distance);
  assert.equal(obstruction.intersectObject(pad).length, 0);
}
model.update(e.fault, { ...fault, planned: true, e: plan });
assert(!instrument.visible && !hatch.rotation.y);
seek(e.fault);
assert(instrument.visible && hatch.rotation.y < -Math.PI / 2);
seek(e.retract);
assert(!instrument.visible && !hatch.rotation.y);
seek(e.pad);
const shelter = pad.getObjectByName("Boarding shelter");
const door = () => shelter.localToWorld(new V(0, .591, 1.91));
close(door().distanceTo(direction.clone().multiplyScalar(1.91).setY(41.775)), 0);
seek(e.retract + 35);
assert(door().setY(0).length() > 3.2, "Upper bridge clears the hatch");
seek(e.pad);
for (const [i, arm] of arms.entries()) {
  const tip = arm.localToWorld(new V(-5.1, 8.8));
  close(tip.y, 18);
  const aim = direction.clone().applyAxisAngle(new V(0, 1), Math.PI * i / 2);
  close(tip.setY(0).distanceTo(aim.clone().multiplyScalar(2.1)), 0);
  close(guides[i].getWorldPosition(new V()).setY(0).normalize().distanceTo(aim), 0);
}
assert(bounds(pad.getObjectByName("Access lift")).min.y > 41);
for (let t = e.retract; t <= e.towers + 66; t += 2) {
  seek(t);
  for (const side of towers) vertices(side, (y, r) => {
    assert(y > grade, "Folding hardware above deck");
    if (y >= 20) assert(r > (y > 38.8 ? 1.69 : 1.5), "Tower clearance");
  });
}
seek(e.mast);
assert(towers.every(o => bounds(o).max.y < 17));
assert(!mast.rotation.z && !cable.rotation.z);
const ignition = seek(e.ignite);
assert(mast.rotation.z < -1.6 && cable.rotation.z < -1.28);
for (const id of ["site", "pad", "engines", "tracker"]) {
  const state = id === "tracker" ? seek(e.lift) : ignition;
  const frame = soyuzFrame(id, state, 1.6);
  const eye = frame.position.sub(state.pose.pad).applyQuaternion(local);
  const aim = frame.target.sub(state.pose.pad).applyQuaternion(local).sub(eye);
  const ray = new Raycaster(eye, aim.normalize(), missionNear(frame.range, frame, id), frame.range - 1.6);
  assert.equal(ray.intersectObjects([...arms, ...towers, ...guides, mast, cable]).length, 0, id);
}
for (const x of [-2, 2]) for (const z of [-2, 2]) {
  const ray = new Raycaster(new V(x, 0, z), new V(0, -1));
  assert(ray.intersectObject(pad)[0].distance > 26);
}

seek(0);
assert([...arms, ...guides].every(o => !o.rotation.z));
assert.equal(jets(.36), 20);
assert.equal(jets(.155), 12);
seek(.4);
assert([...arms, ...guides].every(o => o.rotation.z));
close(-arms[0].rotation.z * 180 / Math.PI, 3.779, .002);
const trusses = arms.map(o => o.matrixWorld.clone());
seek(e.links);
assert.equal(jets(.36), 20);
assert.equal(jets(.155), 4);
const pin = new V(0, 19.741, 1.585);
for (const b of boosters) {
  const attached = b.parent.localToWorld(pin.clone());
  for (const t of [e.links, e.sideCut, e.free]) {
    seek(t);
    close(b.localToWorld(pin.clone()).distanceTo(attached), 0);
  }
  const at = t => {
    seek(t);
    return b.localToWorld(new V(0, 10, 2.34));
  };
  const left = at(e.free).sub(at(e.free - .001)).multiplyScalar(1000);
  const right = at(e.free + .001).sub(at(e.free)).multiplyScalar(1000);
  assert(left.length() > 2 && left.distanceTo(right) < .03);
}
seek(e.free + .2);
assert.equal(jets(.36), 4);
assert.equal(jets(.079), 4);
seek(e.free + 2);
for (const b of boosters) {
  const p = b.localToWorld(pin.clone());
  assert(Math.hypot(p.x, p.z) > 9);
}
seek(e.escape);
close(tower.position.length(), 0);
seek(e.escape + .25);
assert.equal(jets(.091), 4);
assert(bounds(tower).min.y > 46);
assert(fairings.every(node => node.position.length() === 0));

// Sample actual moving vertices at 10 ms intervals. Check the adapter
// lip, folded wings and the exposed RD-0110 including verniers.
for (let i = 0; i <= 50; ++i) {
  seek(e.fairing + i * .01);
  for (const half of fairings) vertices(half, (y, r) => {
    if (y > 35.87 && y < 36.099 - .00001) assert(r > 1.49);
    if (y >= 36.099 && y < 42.17) assert(r > 1.44);
  });
  seek(e.skirt + i * .01);
  for (const panel of skirts) vertices(panel, (y, r) => {
    if (y > 28.63 && y < 29.924) assert(r > (y >= 29.74 ? 1.26 : 1.22));
  });
}
seek(e.fairing + 1);
assert(bounds(fairings[0]).min.z > 2 && bounds(fairings[1]).max.z < -2);
seek(e.third + .5);
assert.equal(jets(.36), 4);
assert.equal(jets(.396), 4);
assert.equal(jets(.119), 4);
seek(e.core);
assert.equal(jets(.36), 0);
close(core.position.length(), 0);
const steering = craft.getObjectsByProperty("name", "RD-0110 · Steering nozzle");
const hinges = steering.map(o => o.localToWorld(o.pivot.clone()));
const deflections = steering.map(o => o.rotation.z);
assert.equal(deflections.filter(Boolean).length, 2);
close(deflections[1], -deflections[3]);
for (const p of hinges) close(Math.hypot(p.x, p.z), 1.052);
assert(hinges[1].distanceTo(hinges[3]) > 2);
seek(e.core + 1);
assert(bounds(core).max.y + 4 < bounds(upper).min.y);
close(-core.position.y, 4.663, .001);
seek(e.core + 1.001);
const forward = -core.position.y;
seek(e.core + .999);
close((forward + core.position.y) / .002, 9.330, .001);
seek(e.skirt);
close(-core.position.y, 117.023, .001);
assert(skirts.every(node => node.position.length() === 0));
seek(e.skirt + .04);
assert(skirts.every(node => Math.abs(node.position.z) < 1e-6 && node.position.y < -.019));
seek(e.skirt + 1);
for (const panel of skirts) {
  close(-panel.position.y, 5.887, .001);
  close(panel.position.z, 3.078);
}
seek(e.thirdCut - 2);
for (const [i, nozzle] of steering.entries()) {
  close(nozzle.rotation.z, -deflections[i]);
  close(nozzle.localToWorld(nozzle.pivot.clone()).distanceTo(hinges[i]), 0);
}
seek(e.thirdCut);
assert(steering.every(nozzle => !nozzle.rotation.z));
assert.equal(jets(.396), 0);
assert.equal(jets(.119), 0);
seek(e.deploy);
close(upper.position.length(), 0);
seek(e.deploy + 2);
assert(bounds(upper).max.y + 2 < bounds(service).min.y);
seek(.4);
assert(arms.every((node, i) => node.matrixWorld.equals(trusses[i])));
seek(e.pad);
assert(bounds(craft).equals(stack));

// Check the actual camera axes in a desktop view. The original tracker
// spun through 45°/s when the launcher passed almost directly overhead.
function lens(frame) {
  return new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(frame.position, frame.target, frame.up));
}
let previous;
for (let tenth = 0; tenth <= 1000; ++tenth) {
  const f = soyuzOrbit(soyuz5.start + tenth * 100).pos.flight;
  f.pose = soyuzPose(f);
  const q = lens(soyuzFrame("tracker", f, 1.6));
  if (previous) assert(q.angleTo(previous) < .1 * 3 * Math.PI / 180);
  previous = q;
}
function screen(t, id, point) {
  const f = seek(t), frame = soyuzFrame(id, f, 1.6);
  const p = point();
  p.y -= f.pose.focus;
  p.applyQuaternion(f.pose.rotation).add(f.pose.offset).sub(frame.position)
    .applyQuaternion(lens(frame).invert());
  assert(-p.z > missionNear(frame.range, frame, id));
  return p.divideScalar(-2 * p.z * frame.tangent); // fraction of image height from optical centre
}
const tip = () => tower.localToWorld(new V(0, 49.012, 0));
for (let i = 0; i <= 230; ++i)
  assert(Math.abs(screen(e.split - 10 + i / 10, "cross", tip).x) < .55, "Tower clears zoom rail");
for (let i = 0; i <= 50; ++i)
  assert(screen(e.escape + i / 100, "fairing", tip).y < .43, "SAS departure under clock");
for (const t of [e.thirdCut - 12, e.thirdCut, e.deploy, e.deploy + 2]) {
  assert(screen(t, "deploy", () => new V(0, cabin + 3.72)).y < .43);
  assert(screen(t, "deploy", () => upper.localToWorld(new V(0, 28.465))).y > -.43);
}

for (const branch of [e, plan]) {
  const power = t => soyuzPower(t, branch);
  const fuel = fuelBudget({ engines: power(0), e: branch, planned: branch === plan });
  for (const key of ["early", "correction", "trim", "adjust", "retro"]) {
    assert.equal(power(branch[key] + .3).skd[0], 1);
    assert.equal(power(branch[key + "Cut"]).skd[0], 0);
    assert(fuel("skd", branch[key]) > fuel("skd", branch[key + "Cut"]));
  }
  assert.deepEqual(power(branch.land - .1).soft, Array(4).fill(branch === plan ? 1 : 0));
  assert.deepEqual(power(branch.land).soft, [0, 0, 0, 0]);
}
console.log("11A511 geometry, Site 1/5, staging, replay and engine banks passed.");
