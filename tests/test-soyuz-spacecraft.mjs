import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BackSide, Box3, CylinderGeometry, FrontSide, Group, Mesh, MeshStandardMaterial, Quaternion,
  Raycaster, Texture, Vector3 as V } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { apolloFinishes } from "../src/spacecraft/apollo-finishes.js";
import { separationAttitudes, soyuzPose } from "../src/camera/soyuz-broadcast.mjs";
import { events as e, plannedEvents as plan, soyuz5, soyuz5Planned } from "../src/spacecraft/soyuz-events.mjs";
import { evaPose, handPlacement } from "../src/spacecraft/soyuz-eva.mjs";
import { soyuzOrbit } from "../src/spacecraft/soyuz-orbit.js";
import { createSoyuzVehicle } from "../src/spacecraft/soyuz-vehicle.js";
import { windingDegrees } from "../src/spacecraft/soyuz-recovery.js";

const parent = new Group();
let model, columbia;
try {
  globalThis.document = {
    createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {}, strokeRect() {}, scale() {} }) }),
  };
  model = createSoyuzVehicle(parent);
  columbia = await apolloReference();
} finally {
  delete globalThis.document;
}
const { spacecraft, capsule, shield, service, orbital, soyuz4, transfer, recovery, wake } = model;
const close = (a, b, eps = 1e-5) => assert(Math.abs(a - b) < eps, a + " vs " + b);
const origin = node => node.getWorldPosition(new V());
const axis = node => new V(0, 1).applyQuaternion(node.getWorldQuaternion(new Quaternion()));
const activated = r => {
  let count = 0;
  spacecraft.traverseVisible(mesh => {
    if (mesh.material?.uniforms?.nozzle?.value === r) count++;
  });
  return count;
};
function seek(t, mission = soyuz5) {
  const f = soyuzOrbit(mission.start + Math.round(t * 1000), mission).pos.flight;
  f.pose = soyuzPose(f);
  parent.quaternion.copy(f.pose.rotation);
  model.update(t, { ...f, ...separationAttitudes(f) });
  parent.updateMatrixWorld(true);
  return f;
}
function boundsInFrame(node, visit, frame = spacecraft) {
  const inverse = frame.matrixWorld.clone().invert();
  const box = new Box3(), p = new V();
  node.traverseVisible(mesh => {
    if (!mesh.material?.isMeshStandardMaterial) return;
    const matrix = inverse.clone().multiply(mesh.matrixWorld);
    const { position } = mesh.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(matrix);
      box.expandByPoint(p);
      if (visit) visit(p, mesh.material);
    }
  });
  return box;
}

// Reproduce the Columbia branch of apollo-models.js in its own frame.
// Skip decoding the embedded WebP bytes. Keep all map assignments and run
// the actual Columbia material selection, including its per-panel bump map.
async function apolloReference() {
  const data = readFileSync(new URL("../public/apollo/ApolloSoyuz.glb", import.meta.url));
  const loader = new GLTFLoader().register(parser => ({
    name: "Map slots only",
    beforeRoot() { parser.loadTextureImage = () => Promise.resolve(new Texture()); },
  }));
  const { scene } = await loader.parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.length), "");
  const finishes = apolloFinishes(), csm = new Group(), cm = new Group(), sm = new Group();
  csm.add(cm, sm);
  scene.traverse(mesh => {
    if (!mesh.isMesh) return;
    mesh.geometry.computeBoundingBox();
    const { max } = mesh.geometry.boundingBox;
    if (max.x > 0) return;
    const part = mesh.clone();
    finishes.columbia(part);
    part.rotation.z = Math.PI / 2;
    part.scale.setScalar(.935);
    part.position.set(.215, .393, .024);
    (max.x > -1 ? cm : sm).add(part);
  });
  const disk = new Mesh(new CylinderGeometry(1.94, 1.94, .12, 32), new MeshStandardMaterial());
  disk.position.y = -3.1;
  cm.add(disk);
  csm.updateMatrixWorld();
  return { cm, sm, csm };
}

// Orthographic depth test from both sides of a local axis. Restrict each
// triangle to its pixel bounds to keep the cost independent of mesh count
// per ray. Screen coordinates are relative to the first pixel centre.
function exterior(meshes, frame, bounds, diameter, [x, y, z]) {
  const n = 128, origin = bounds.getCenter(new V());
  const depth = new Float64Array(2 * n * n).fill(-Infinity), face = new Array(depth.length);
  const toLocal = frame.matrixWorld.clone().invert(), p = new V();
  for (const mesh of meshes) {
    const { index, attributes: { position } } = mesh.geometry;
    const matrix = toLocal.clone().multiply(mesh.matrixWorld);
    const vertices = Array.from({ length: position.count }, (_, i) => {
      p.fromBufferAttribute(position, i).applyMatrix4(matrix).sub(origin);
      return new V(p[x], p[y], p[z]).multiplyScalar(100 / diameter).addScalar((n - 1) / 2);
    });
    const point = i => vertices[index ? index.getX(i) : i];
    for (let k = 0; k < (index?.count ?? vertices.length); k += 3) {
      const a = point(k), b = point(k + 1), c = point(k + 2);
      const determinant = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
      if (Math.abs(determinant) < 1e-9) continue;
      const right = Math.max(a.x, b.x, c.x), top = Math.max(a.y, b.y, c.y);
      for (let j = Math.ceil(Math.min(a.y, b.y, c.y)); j <= top; j++) {
        for (let i = Math.ceil(Math.min(a.x, b.x, c.x)); i <= right; i++) {
          const u = ((i - a.x) * (c.y - a.y) - (j - a.y) * (c.x - a.x)) / determinant;
          const v = ((j - a.y) * (b.x - a.x) - (i - a.x) * (b.y - a.y)) / determinant;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const h = a.z + u * (b.z - a.z) + v * (c.z - a.z);
          for (const side of [-1, 1]) {
            if (mesh.material.side === (side * determinant > 0 ? BackSide : FrontSide)) continue;
            const idx = i + n * j + (side < 0 ? n * n : 0);
            if (side * h <= depth[idx]) continue;
            depth[idx] = side * h;
            face[idx] = mesh.material;
          }
        }
      }
    }
  }
  return face.filter(Boolean);
}

// Sample the widest mapped shell ring, excluding protruding hardware.
// Report geometry counts separately from what an exterior view sees.
function compareCraft(frame, crew, whole, level, nominalDiameter, nominalHeight) {
  const ring = new Box3(), bounds = new Box3();
  for (const node of crew) bounds.union(boundsInFrame(node, (p, m) => {
    if (m.map && Math.abs(p.y - level) < .0001) ring.expandByPoint(p);
  }, frame));
  const { x: diameter, z } = ring.getSize(new V());
  assert(diameter > 0);
  close(diameter, z, .0001);
  const height = bounds.getSize(new V()).y;
  function hardware(nodes) {
    const meshes = [], materials = new Set();
    let triangles = 0;
    for (const node of nodes) node.traverseVisible(mesh => {
      if (!mesh.material?.isMeshStandardMaterial) return;
      const g = mesh.geometry;
      triangles += (g.index?.count ?? g.attributes.position.count) / 3;
      materials.add(mesh.material);
      meshes.push(mesh);
    });
    return { triangles, materials: materials.size, meshes };
  }
  const solo = hardware(whole), entry = hardware(crew);
  const pixels = ["xyz", "yzx", "zxy"].flatMap(order => exterior(entry.meshes, frame, bounds, diameter, order));
  const hits = pixels.length, seen = new Set(pixels);
  const colour = pixels.filter(m => m.map).length, relief = pixels.filter(m => m.normalMap || m.bumpMap).length;
  assert(hits && colour && relief);
  return { diameter, height, diameterError: diameter / nominalDiameter - 1, heightError: height / nominalHeight - 1,
    shipTriangles: solo.triangles, shipMaterials: solo.materials, capsuleTriangles: entry.triangles,
    capsuleMaterials: entry.materials, exteriorMaterials: seen.size, hits, colour, relief };
}
function checkSkirt() {
  const { dome, suspension } = recovery.main;
  const lines = suspension.geometry.attributes.position;
  const edge = [], point = new V();
  for (const panel of dome.children) {
    const cloth = panel.geometry.attributes.position;
    for (let i = 0; i < cloth.count; i++) {
      if (Math.abs(cloth.getY(i)) < 1e-5)
        edge.push(new V().fromBufferAttribute(cloth, i).applyMatrix4(dome.matrix));
    }
  }
  for (let i = 3; i < lines.count; i += 4) {
    point.fromBufferAttribute(lines, i);
    assert(edge.some(p => p.distanceTo(point) < .001), "cord misses the canopy edge");
  }
}
seek(e.arrays + 6);
const apollo = compareCraft(columbia.csm, [columbia.cm], [columbia.csm], -2.7965, 154 * .0254, 137 * .0254);
const soyuz = compareCraft(spacecraft, [capsule, shield], [spacecraft], -.752, 2.2, 2.16);
console.log("Exposed spacecraft and entry capsule", { apollo, soyuz });
close(soyuz.diameter, 2.2);
close(soyuz.height, 2.16);
const wings = boundsInFrame(service);
close(wings.max.x - wings.min.x, 8.37, .001);
close(boundsInFrame(orbital).max.y, 3.72);
close(boundsInFrame(capsule).max.y - boundsInFrame(shield).min.y, 2.16);
seek(e.arrays);
assert(boundsInFrame(service).max.x <= 1.36 + .02);
assert.equal(soyuz4.visible, false);
for (const t of [e.retro - 1, e.retro + 3, e.retroCut, e.correction + .5]) {
  seek(t);
  assert.equal(activated(.216), Number(t === e.retro + 3 || t === e.correction + .5));
}

// The active probe can enter the drogue, but its tip must clear the
// catcher's closed end. Both mating planes meet at the same point.
for (const t of [e.approach, e.dock - 2, e.dock, e.dock + 1, (e.dock + e.latch) / 2,
  e.latch, e.undock, e.undock + 3, e.dock]) {
  const f = seek(t);
  assert.equal(soyuz4.visible, true);
  const port = ship => ship.localToWorld(new V(0, 3.72));
  close(port(soyuz4).distanceTo(port(spacecraft)), f.dockingRange);
  const probe = boundsInFrame(model.probe, ({ x, y, z }) => {
    if (y < 3.371) {
      const lip = Math.abs(y - 3.328) < .008 || Math.abs(y - 3.357) < .009;
      assert(Math.hypot(x, z) < (lip ? .096 : .105), "head clears the receiving socket");
    }
  });
  close(probe.max.y - probe.min.y, .73);
  assert(probe.min.y > 3.232);
  if (t >= e.dock && t <= e.undock) close(probe.min.y, 3.265);
  if (t === e.dock) close(f.dockingRange, .22);
  if (t === e.latch) close(f.dockingRange, 0);
}
function airlockOpening(t) {
  seek(t);
  const from = spacecraft.localToWorld(new V(0, 2.2, 2));
  const ray = new Raycaster(from, new V(0, 0, -1).transformDirection(spacecraft.matrixWorld));
  return ray.intersectObject(orbital)[0].distance;
}
assert(airlockOpening(e.dock) < 1);
assert(airlockOpening(e.eva) > 2.1);
assert(airlockOpening(e.evaEnd) < 1);
for (const [i, t] of [e.khrunov, e.yeliseyev].entries()) {
  const { suit, tether } = transfer.crew[i];
  // Sweep each suit through both 640 mm sleeves. Extended elbows or an
  // early turn of the boots used to cross the orbital module wall.
  const vertex = new V();
  const exit = i ? 7 : 47;
  for (let step = 0; step <= 48; step++) {
    const dt = step / 48;
    for (const [age, y] of [[exit * dt, 2.2], [193 + dt * 47, 5.24]]) {
      seek(t + age);
      const local = spacecraft.matrixWorld.clone().invert();
      suit.traverseVisible(child => {
        if (!child.isMesh) return;
        const matrix = local.clone().multiply(child.matrixWorld);
        const { position } = child.geometry.attributes;
        for (let k = 0; k < position.count; k++) {
          vertex.fromBufferAttribute(position, k).applyMatrix4(matrix);
          if (vertex.z < .9745 || vertex.z > 1.1135) continue;
          assert(Math.hypot(vertex.x, vertex.y - y) < .32, "EVA hatch at " + age);
        }
      });
    }
  }
  seek(t + 120);
  assert(suit.visible && tether.visible);
  assert(suit.position.y > 3 && suit.position.y < 4.5 && suit.position.z > 1.25);
  const pose = suit.matrixWorld.clone();
  seek(t + 241);
  assert(!suit.visible && !tether.visible);
  seek(t + 120);
  assert(suit.matrixWorld.equals(pose));
}
seek(e.camera + 5);
assert(transfer.camera.visible);
seek(e.camera + 5, soyuz5Planned);
assert(!transfer.camera.visible);

function checkLead(line) {
  const p = line.geometry.attributes.position;
  for (let j = 0; j < p.count; j++) {
    if (p.getZ(j) < .9745 || p.getZ(j) > 1.1135) continue;
    const y = Math.min(Math.abs(p.getY(j) - 2.2), Math.abs(p.getY(j) - 5.24));
    assert(Math.hypot(p.getX(j), y) < .32, "electrical lead crosses the airlock wall");
  }
  // Diametrically opposite vertices on the suit end of the tube.
  return new V().fromBufferAttribute(p, 0).lerp(new V().fromBufferAttribute(p, 4), .5);
}

function checkLegClearance({ legs, boots, feet, tether }) {
  // Inflated bounds for the knee pack and the pair of trailing legs.
  // Include the 11 mm cable radius around each sampled centre point.
  const local = part => part.matrixWorld.clone().invert().multiply(spacecraft.matrixWorld);
  legs.updateWorldMatrix(true, true);
  const pack = local(legs), shins = boots.map(local), shoes = feet.map(local);
  const p = tether.geometry.attributes.position;
  const centre = new V(), v = new V();
  for (let j = 0; j < p.count; j += 9) {
    centre.fromBufferAttribute(p, j).lerp(v.fromBufferAttribute(p, j + 4), .5);
    v.copy(centre).applyMatrix4(pack);
    assert(Math.abs(v.x) > .17 || Math.abs(v.y + .31) > .156 || Math.abs(v.z - .138) > .092,
      "lead cuts through the life-support pack");
    for (const mat of shins) {
      v.copy(centre).applyMatrix4(mat);
      assert(Math.hypot(v.x, Math.max(v.y, 0, -.355 - v.y), v.z) > .091, "lead intersects shin");
    }
    for (const mat of shoes) {
      v.copy(centre).applyMatrix4(mat);
      assert(Math.abs(v.x) > .093 || Math.abs(v.y + .042) > .098 || Math.abs(v.z - .046) > .143,
        "lead intersects boot");
    }
  }
}

for (const events of [e, plan]) {
  const exit = age => evaPose(events.khrunov + age, events, true);
  assert.equal(exit(30).caught, Number(events === e));
  assert.equal(exit(35).position.z < exit(30).position.z, events === e);
  assert.equal(exit(54).fan, Number(events === e));
  for (const age of [48, 49, 54, 55, 49]) {
    transfer.update(events.khrunov + age, events);
    const stopped = events === e && age >= 49 && age <= 54;
    assert.equal(transfer.crew[0].toggle.rotation.x > 0, stopped);
  }
  for (const dt of [.01, 3, 6, 9, 12]) {
    for (const t of [events.khrunov + 240 + dt, events.yeliseyev - dt]) {
      transfer.update(t, events);
      assert(transfer.bridge.visible && transfer.crew.every(c => !c.suit.visible));
      checkLead(transfer.bridge);
    }
  }
  for (const [i, member] of transfer.crew.entries()) {
    const { suit, arms, helmet, tether, safety } = member;
    const held = [new Set(), new Set()];
    const joints = [suit, helmet, ...arms.flatMap(a => [a.upper, a.lower, a.hand]), ...member.boots];
    const last = joints.map(() => new Quaternion());
    let free = 0;
    for (let age = 0; age <= 240; age += .25) {
      const t = (i ? events.yeliseyev : events.khrunov) + age;
      transfer.update(t, events);
      const pose = evaPose(t, events, !i);
      assert(suit.visible && tether.visible && !transfer.bridge.visible);
      close(spacecraft.worldToLocal(origin(helmet)).distanceTo(pose.head), 0);
      const socket = new V(0, .182, -.211).applyQuaternion(suit.quaternion).add(suit.position);
      close(checkLead(tether).distanceTo(socket), 0);
      checkLegClearance(member);
      for (const [j, joint] of joints.entries()) {
        if (age) assert(joint.quaternion.angleTo(last[j]) < .5, "joint snaps during EVA at " + age);
        last[j].copy(joint.quaternion);
      }
      let grips = 0;
      for (const [j, { upper, lower, hand, contact }] of arms.entries()) {
        close(upper.position.distanceTo(lower.position), .316);
        close(lower.position.distanceTo(hand.position), .324);
        const { closed, point } = handPlacement(pose, j);
        if (closed < 1 - 1e-10) continue;
        const grip = spacecraft.worldToLocal(origin(contact));
        close(grip.distanceTo(point), 0);
        held[j].add(grip.y.toFixed(3));
        grips++;
      }
      if (pose.step > .4 && pose.step < 15.5 && !pose.coast) assert(grips >= 1);
      if (pose.coast === 1) {
        assert(!grips && safety.every(s => s.clip.visible));
        free++;
      }
    }
    assert(held.every(stations => stations.size >= 6));
    assert.equal(free > 0, Boolean(i));
  }
}

for (const [mission, events] of [[soyuz5, e], [soyuz5Planned, plan]]) {
  const { separate, release, shield: drop, main, land } = events;
  // During the first part of the stroke the PAO still surrounds the heat
  // shield. No truss, tank or compression fitting passes through its edge.
  for (const dt of [0, .01, .04, .08, .12, .18, .25, .4, .65]) {
    seek(release + dt, mission);
    let trussTop = -Infinity;
    boundsInFrame(service, ({ x, y, z }) => {
      if (Math.hypot(x, z) < 1.22) trussTop = Math.max(trussTop, y);
      if (y <= -1.08) return;
      const edge = y >= -.98 ? 1.081 : y > -1.01 ? 1.032 + (y + 1.01) * .58
        : y > -1.044 ? .911 + 3.56 * (y + 1.044) : .911;
      assert(Math.hypot(x, z) > edge, "PAO intersects shield at " + [dt, x, y, z, edge]);
    });
    if (dt === 0) close(trussTop, -.851);
    if (dt >= .18) assert(trussTop < -.88);
    seek(separate + dt, mission);
    assert(boundsInFrame(orbital).min.y >= 1.076 - .0001);
  }
  for (const [node, instant] of [[orbital, separate], [service, release], [shield, drop]]) {
    // No offset at release. The initial force ramps up continuously,
    // even when jumping straight from some later scene.
    for (const dt of [0, -.01, .001, .05, .5, 1, 2, 0]) {
      seek(instant + dt, mission);
      const distance = origin(node).distanceTo(origin(spacecraft));
      if (dt <= 0) close(distance, 0);
      if (dt === .001) assert(distance < .00002);
      if (dt >= .5) assert(distance > .8 * dt);
    }
  }
  seek(separate + 4, mission);
  assert(orbital.position.length() > 4);
  assert.equal(service.position.length() > 4, mission.planned);
  const hot = seek(events.entry + 33, mission);
  assert(axis(wake).dot(hot.motion.clone().normalize()) > .99999);
  assert(axis(capsule).dot(axis(wake)) * (mission.planned ? -1 : 1) > .98);
  assert.equal(activated(1.94), 1);
  seek(events.peak, mission);
  assert(axis(capsule).dot(axis(wake)) < -.99);
  assert(!service.visible && !orbital.visible);
  for (const [dt, sign] of [[0, 1], [100, -1], [215, 1], [330, -1], [445, 1]]) {
    assert.equal(Math.sign(windingDegrees(e.twist + dt, events)), mission.planned ? 0 : sign);
  }
  close(windingDegrees(land + 1, events), windingDegrees(land + 30, events));

  // With an almost full revolution every two seconds, assigning a local
  // Euler angle to the canopy after undoing spin used to flip it below
  // the capsule. Sample through the braid, reversal and final approach.
  for (const t of [main + 60, main + 9, ...Array.from({ length: 181 }, (_, i) => main + 10 + i * 2.95), land]) {
    const f = seek(t, mission);
    const { dome } = recovery.main;
    assert(recovery.main.chute.visible);
    close(axis(dome).dot(f.up), 1);
    close(origin(dome).sub(origin(spacecraft)).dot(f.up), 29.36);
  }
  seek(land - .12, mission);
  assert.equal(activated(.113), mission.planned ? 4 : 0);
  seek(land, mission);
  assert.equal(activated(.113), 0);
  assert(!shield.visible);
  close(boundsInFrame(capsule).min.y, -1);
  seek(land + .15, mission);
  assert.equal(capsule.position.y > .09, !mission.planned);
  seek(land + 12, mission);
  close(boundsInFrame(capsule).min.y, -1);
  assert(boundsInFrame(recovery.main.dome).max.y < .25);
  const end = boundsInFrame(recovery.main.dome);
  checkSkirt();
  seek(land + 4, mission);
  checkSkirt();
  seek(main + 12, mission);
  checkSkirt();
  assert(boundsInFrame(recovery.main.dome).max.y > 41);
  seek(land + 12, mission);
  assert(end.equals(boundsInFrame(recovery.main.dome)));
}
console.log("Soyuz 5 · dimensions, docking and EVA, both separation sequences, plasma, canopy orientation and touchdown passed");
