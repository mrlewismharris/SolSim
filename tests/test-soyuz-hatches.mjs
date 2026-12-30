import assert from "node:assert/strict";
import { Group, MeshStandardMaterial, Quaternion, Vector3 } from "three";
import { events, plannedEvents } from "../src/spacecraft/soyuz-events.mjs";
import { evaPose, handPlacement } from "../src/spacecraft/soyuz-eva.mjs";
import { lockY, orbitalModule, portY } from "../src/spacecraft/soyuz-hardware.js";
import { crewTransfer } from "../src/spacecraft/soyuz-transfer.js";

// Exercise the actual suit meshes in the frame of the two docked ships.
// No launcher, orbital propagation or texture rendering is needed here.
const finishes = ["alloy", "copper", "foil", "glass", "graphite", "ivory", "steel", "tape", "textile"];
const materials = Object.fromEntries(finishes.map(k => [k, new MeshStandardMaterial()]));
const ship = new Group();
let transfer;
try {
  globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) };
  transfer = crewTransfer(ship, materials);
} finally {
  delete globalThis.document;
}

// Read the grip axis from the rendered bar. Mirror the active craft as
// it is installed in buildSoyuz, instead of sharing the pose calculation.
const docked = new Group();
docked.rotation.z = Math.PI;
docked.position.y = 2 * portY;
const lock = orbitalModule(docked, materials, true);
const hinge = docked.getObjectByName("Soyuz 4 · Pivoting handrail");
const bar = hinge.children.find(mesh => mesh.material === materials.ivory);
bar.geometry.computeBoundingBox();
const bounds = bar.geometry.boundingBox;
const centre = bounds.getCenter(new Vector3());
const local = new Vector3();
function checkRail(contact) {
  bar.worldToLocal(local.setFromMatrixPosition(contact.matrixWorld));
  assert(local.y >= bounds.min.y && local.y <= bounds.max.y);
  assert(Math.hypot(local.x - centre.x, local.z - centre.z) < 1e-5, "grip loses the pivoting rail");
}

const point = new Vector3(), gripAxis = new Vector3();
const gripRadius = Math.max(bounds.max.x - centre.x, bounds.max.z - centre.z);
// The bar remains parallel to Y during the lift. Measure distance to the
// entire finite segment, including a safety margin around the end caps.
function barGap(part, best) {
  let nearest = (best + gripRadius) ** 2;
  for (const mesh of part.children) {
    const { boundingSphere, attributes: { position } } = mesh.geometry;
    const matrix = mesh.matrixWorld;
    point.copy(boundingSphere.center).applyMatrix4(matrix).sub(gripAxis);
    point.y = Math.max(0, Math.abs(point.y) - bounds.max.y);
    if (point.length() - boundingSphere.radius >= best + gripRadius) continue;
    for (let k = 0; k < position.count; k++) {
      point.fromBufferAttribute(position, k).applyMatrix4(matrix).sub(gripAxis);
      const dy = Math.max(0, Math.abs(point.y) - bounds.max.y);
      nearest = Math.min(nearest, point.x ** 2 + point.z ** 2 + dy * dy);
    }
  }
  return Math.sqrt(nearest) - gripRadius;
}

// Conservative inscribed radii of the 48-sided sleeve and 36-sided rim
// in lockShell. The glove may reach over the lip to the external rail.
const sleeve = .32 * Math.cos(Math.PI / 48);
const rim = .336 * Math.cos(Math.PI / 36);
function clearance(mesh, y) {
  const { boundingSphere, attributes: { position } } = mesh.geometry;
  const matrix = mesh.matrixWorld;
  const z = point.copy(boundingSphere.center).applyMatrix4(matrix).z;
  const radius = boundingSphere.radius * matrix.getMaxScaleOnAxis();
  if (z + radius < .9745 || z - radius > 1.138) return Infinity;
  let min = Infinity;
  for (let j = 0; j < position.count; j++) {
    point.fromBufferAttribute(position, j).applyMatrix4(matrix);
    if (point.z < .9745 || point.z > 1.138) continue;
    const dy = point.y - y;
    const r = Math.sqrt(point.x ** 2 + dy ** 2);
    if (point.z <= 1.1135) {
      // Outside the sleeve, fingers can be above the curved hull and
      // clear of the rim, even when below the lip's outermost plane.
      const hull = 1.1 ** 2 - point.x ** 2 - Math.max(0, Math.abs(dy) - .15) ** 2;
      if (r <= .32 || point.z ** 2 <= hull) min = Math.min(min, sleeve - r);
    }
    const dr = Math.max(0, rim - r, r - .336);
    min = Math.min(min, Math.sqrt(dr * dr + (point.z - 1.11) ** 2) - .021);
  }
  return min;
}

let samples = 0;
const rows = [];
for (const [i, member] of transfer.crew.entries()) {
  const { suit, arms, helmet, legs, boots, feet } = member;
  const key = i ? "yeliseyev" : "khrunov";
  const names = new Map([[suit, "suit"], [helmet, "helmet"], [legs, "legs"]]);
  for (const [side, { upper, lower, hand }] of arms.entries()) {
    names.set(upper, "shoulder" + side);
    names.set(lower, "elbow" + side);
    names.set(hand, "glove" + side);
    names.set(boots[side], "knee" + side);
    names.set(feet[side], "ankle" + side);
  }
  const meshes = [];
  suit.traverse(mesh => {
    if (!mesh.isMesh) return;
    mesh.geometry.computeBoundingSphere();
    let parent = mesh;
    while (!names.has(parent)) parent = parent.parent;
    meshes.push({ mesh, part: names.get(parent) });
  });
  for (const e of [events, plannedEvents]) {
    for (const entering of [false, true]) {
      const y = entering ? 2 * portY - lockY : lockY;
      const start = entering ? 125 : 0, finish = entering ? 240 : i ? 44 : 74;
      const prev = [...names.keys()].map(() => ({ rot: new Quaternion(), pos: new Vector3() }));
      const row = { flight: e === events ? "Historical" : "Planned", key, hatch: entering ? 4 : 5,
        gapMM: Infinity, part: "", age: 0, maxAngle: 0, maxStep: 0, gripMM: 0 };
      let both = 0, swing = 0, headroom = Infinity, armGap = Infinity;
      let previousZ, footStart, footSweep = 0, lookBack = false, pause = 0;
      rows.push(row);
      for (let n = start * 10; n <= finish * 10; n++) {
        const age = n / 10, t = e[key] + age;
        member.update(t, e);
        suit.updateMatrixWorld(true);
        const pose = evaPose(t, e, !i);
        assert(suit.visible && pose.active);
        samples++;
        if (entering) {
          lock.update(t, e, 0);
          bar.localToWorld(gripAxis.copy(centre));
          headroom = barGap(helmet, headroom);
          for (const arm of arms) armGap = barGap(arm.lower, armGap);
          if (age === 175) footStart = feet[0].matrixWorld.elements[12];
          if (age > 175 && age <= 198) footSweep = Math.max(footSweep, feet[0].matrixWorld.elements[12] - footStart);
          if (i && age >= 215 && age <= 236) {
            const advance = previousZ - suit.position.z;
            assert(advance > .002 && advance < .012, "second crew member must drift in continuously");
          }
        }
        let j = 0;
        for (const joint of names.keys()) {
          const { pos, rot } = prev[j++];
          point.setFromMatrixPosition(joint.matrixWorld);
          if (age > start) {
            const turn = joint.quaternion.angleTo(rot);
            if (turn > row.maxAngle) {
              row.maxAngle = turn;
              if (turn > .24) row.snap = names.get(joint) + " " + age;
            }
            row.maxStep = Math.max(row.maxStep, point.distanceTo(pos));
          }
          pos.copy(point);
          rot.copy(joint.quaternion);
        }
        let sills = 0;
        for (const [side, { upper, lower, hand, contact }] of arms.entries()) {
          assert(Math.abs(upper.position.distanceTo(lower.position) - .316) < 1e-6);
          assert(Math.abs(lower.position.distanceTo(hand.position) - .324) < 1e-6);
          const grip = handPlacement(pose, side);
          if (grip.closed < 1 - 1e-10) continue;
          const mm = point.setFromMatrixPosition(contact.matrixWorld).distanceTo(grip.point) * 1000;
          if (mm > row.gripMM) {
            row.gripMM = mm;
            if (mm >= .01) row.missAt = age;
          }
          if (grip.brace) sills++;
          if (!i && entering && side && age >= 175 && age <= 180) {
            checkRail(contact);
            swing++;
          }
        }
        if (sills === 2) {
          if (!both) {
            // The pressure gloves should physically meet the lip. A
            // correctly positioned invisible grip marker is insufficient.
            for (const { hand } of arms) {
              const gap = Math.min(...hand.children.filter(o => o.isMesh).map(o => clearance(o, y)));
              if (!(gap < .005)) row.palmMM = gap * 1000;
            }
          }
          both++;
          if (Math.abs(previousZ - suit.position.z) < 1e-5) pause++;
          if (helmet.getWorldDirection(point).y < -.75) lookBack = true;
          assert(helmet.matrixWorld.elements[14] > 1.45 && feet[0].matrixWorld.elements[14] < .975);
        }
        previousZ = suit.position.z;
        for (const { mesh, part } of meshes) {
          const gapMM = clearance(mesh, y) * 1000;
          if (gapMM < row.gapMM) Object.assign(row, { gapMM, part, age });
        }
      }
      if (entering && i) assert.equal(both, 0, "second crew member should drift inside");
      else assert(pause >= 3, "expected a waist-level pause with both gloves on the lip");
      if (entering) {
        row.headMM = headroom * 1000;
        row.armMM = armGap * 1000;
      }
      if (entering && !i) {
        assert.equal(swing, 51, "must hold the bar throughout the lift");
        assert(footSweep > .64, "first crew member must swing legs across a full opening");
        assert(lookBack, "first crew member must look back towards Soyuz 5");
      }
    }
  }
}
console.table(rows.map(r => Object.fromEntries(Object.entries(r)
  .map(([k, v]) => [k, typeof v === "number" ? +v.toFixed(3) : v]))));
for (const row of rows) {
  assert(Number.isFinite(row.gapMM) && row.gapMM > 0, "suit crosses sleeve or rim");
  if (row.hatch === 4) {
    assert(row.headMM > 0, "helmet hits entry rail");
    assert(row.armMM > 0, "forearm hits entry rail");
  }
  assert(!("palmMM" in row), "palm does not reach the lip");
  assert(row.gripMM < .01, "closed glove slips off handhold");
  assert(row.maxAngle < .24 && row.maxStep < .16, "EVA joint jumps within 100 ms");
}

// The second rig also watches the transfer before its own crossing.
// Sample the outward and inward passages and seek back to the two-hatch
// shot after the transfer and the power-lead handover.
let observerSamples = 0;
for (const e of [events, plannedEvents]) {
  const [leader, observer] = transfer.crew;
  const at = t => {
    transfer.update(t, e);
    ship.updateMatrixWorld(true);
  };
  let clearanceMM = Infinity;
  for (let index = 0; index <= 616; index++) {
    const age = 85 + index / 4;
    at(e.khrunov + age);
    observerSamples++;
    assert(observer.suit.visible && leader.suit.visible);
    assert(!observer.tether.visible && leader.tether.visible && !transfer.bridge.visible);
    observer.suit.traverseVisible(mesh => {
      if (mesh.isMesh) clearanceMM = Math.min(clearanceMM, clearance(mesh, lockY) * 1000);
    });
    if (age >= 101 && age <= 221) {
      assert(observer.helmet.getWorldDirection(point).y > .8);
      assert(Math.abs(observer.suit.position.z - 1.23) < .02);
    }
  }
  assert(clearanceMM > 0, "observing suit crosses the rim by " + -clearanceMM + " mm");
  at(e.lookBack);
  const faces = () => [leader, observer].map(rig => rig.helmet.matrixWorld.toArray());
  const meeting = faces();
  assert(leader.helmet.getWorldDirection(point).y < -.8);
  at(e.floatIn);
  assert(!leader.suit.visible && observer.tether.visible);
  at(e.yeliseyev - 1);
  assert(!observer.suit.visible && transfer.bridge.visible);
  at(e.lookBack);
  assert.deepEqual(faces(), meeting);
}
console.log("Soyuz EVA hatch clearances and grips passed at", samples, "crossing and", observerSamples, "observer poses");
