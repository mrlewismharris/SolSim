import assert from "node:assert/strict";
import { Group, Raycaster, Vector3 } from "three";
import { events as flight1 } from "../src/spacecraft/artemis-events.mjs";
import { events as flight2 } from "../src/spacecraft/artemis2-events.mjs";
import { artemisPower } from "../src/spacecraft/artemis-power.mjs";
import { artemis2Power } from "../src/spacecraft/artemis2-power.mjs";
import { finishes } from "../src/spacecraft/artemis-hardware.js";
import { checkFaces } from "./mission-depth-probes.mjs";
import { sls } from "../src/spacecraft/artemis-sls.js";

// Cast through the final baked meshes in each part's local coordinates.
// A second skin behind a ring still competes with it at tracking range.
function probe(part, eye, direction, far) {
  const surfaces = [];
  part.traverseVisible(mesh => { if (mesh.isMesh) surfaces.push(mesh); });
  return new Raycaster(eye.applyMatrix4(part.matrixWorld),
    direction.transformDirection(part.matrixWorld), 0, far).intersectObjects(surfaces, false);
}
function radial(part, r, y, angle = .321) {
  const dir = new Vector3(Math.sin(angle), 0, Math.cos(angle));
  return probe(part, dir.clone().multiplyScalar(r + .06).setY(y), dir.negate(), .12);
}
function skin(part, radius, y, finish) {
  const hits = radial(part, radius, y);
  const station = part.name + " at " + y + " m";
  assert.equal(hits.length, 1, station + " needs exactly one outer face");
  assert.equal(hits[0].object.material, finish, station + " trim hidden by case");
}
function paint(hits) {
  assert.equal(hits.length, 2, "one painted mark over one skin");
  assert(hits[0].object.material.userData.paintedDecal);
  const clearance = hits[1].distance - hits[0].distance;
  assert(clearance > .002 && clearance < .009, "paint clearance " + clearance);
}

for (const [e, power] of [[flight1, artemisPower], [flight2, artemis2Power]]) {
  const root = new Group(), m = finishes();
  const inert = () => () => {};
  // Include the same decal geometry as a browser build without a bitmap.
  const context = new Proxy({}, { get: () => () => {} });
  globalThis.document = { createElement: () => ({ getContext: () => context }) };
  globalThis.Path2D = class {};
  const run = sls(root, m, { jet: inert, heat: inert }, e === flight2);
  delete globalThis.Path2D;
  delete globalThis.document;
  const seek = t => {
    run({ e, t, engines: power(t), altitude: 0 });
    root.updateMatrixWorld();
  };
  for (const t of [e.boosters + .3, e.split + 3, (e.nozzle ?? e.split + 5) + 20, (e.cubes ?? e.detach) + 10, e.pad]) {
    seek(t);
    // The two sides of each closed booster clevis touch on the pad.
    // Check both sides as soon as the cases start to part.
    checkFaces(root, { opposing: t !== e.pad });
  }
  const core = root.getObjectByName("SLS core stage"), upper = root.getObjectByName("ICPS");
  const boosters = root.children.filter(node => node.name === "Five-segment booster");
  assert.equal(boosters.length, 2);
  for (const booster of boosters) {
    skin(booster, 2.26, 1.79, m.black);
    for (const y of [4.3, 12.38, 20.46, 28.54, 36.62, 44.7, 47.51]) {
      skin(booster, 1.83, y - .086, m.steel);
      skin(booster, 1.83, y, m.black);
      skin(booster, 1.83, y + .129, m.offWhite);
    }
    for (const y of [6.4, 14.47, 22.55, 30.63, 38.71])
      for (const h of [y, y + 4]) skin(booster, 1.83, h, m.offWhite);
    // Both red wordmarks and the anniversary emblems cross paint stripes.
    for (const angle of [1.54, 4.69]) for (const y of [22.55, 26.55, 34.63]) {
      const stripe = radial(booster, 1.83, y, angle);
      if (y < 30 || e === flight2) paint(stripe);
      const caseSkin = radial(booster, 1.83, y + .1, angle);
      assert(Math.abs(stripe.at(-1).distance - caseSkin.at(-1).distance) < 1e-5);
    }
    const marker = Math.sign(booster.position.z) * Math.PI / 8 + .027;
    for (const y of [8.04, 41.64]) paint(radial(booster, 1.83, y, marker));
  }
  for (const y of [5.44, 8.9]) skin(core, 4.2, y, m.alloy);
  for (const y of [10.468, 15.6, 22.3, 29, 35.7, 41.8, 48.42, 54.89, 61.42, 64.51])
    skin(core, 4.2, y, m.darkFoam);
  for (const y of [73.07, 77.36, 77.62, 78.91]) skin(upper, y < 77.5 ? 2.54 : 2.71, y, m.steel);
  for (const angle of [1.54, 4.69]) paint(radial(upper, 2.54, 75.28, angle));

  // At the core/ICPS seam the mating annulus appears only after the
  // stages part. Seeking backwards must hide it again.
  for (const dt of [-.1, 0, .05, 0]) {
    seek(e.split + dt);
    const hits = probe(root, new Vector3(.296, 73, 2.43), new Vector3(0, -1, 0), .04);
    assert.equal(hits.length, dt > 0 ? 2 : 1, "core adapter rim at " + dt);
  }

  // The RL10 sleeves have both an outside and an inside. A collar
  // replaces its patch of outer wall and fits the next larger sleeve.
  const sections = upper.children.filter(node => node.name === "RL10 extension");
  assert.equal(sections.length, 3);
  let previous = Infinity;
  for (const [i, shell] of sections.entries()) {
    const lo = [63.78, 64.65, 65.62][i], hi = [64.65, 65.62, 66.68][i];
    const from = [1.07, 1, .84][i], to = [1.01, .85, .47][i];
    let inner = Infinity, outer = 0;
    for (const mesh of shell.children) {
      const p = mesh.geometry.attributes.position;
      for (let k = 0; k < p.count; ++k) {
        const r = Math.hypot(p.getX(k), p.getZ(k));
        inner = Math.min(inner, r);
        outer = Math.max(outer, r);
      }
    }
    assert(previous >= outer - 1e-6, "RL10 collar crosses enclosing sleeve");
    previous = inner;
    for (const progress of [0, .5, 1]) {
      seek((e.nozzle ?? e.split + 5) + progress * 16);
      for (const a of [.067 / (hi - lo), .25, .5, .75]) {
        const hits = radial(shell, from + (to - from) * a, lo + (hi - lo) * a);
        assert.equal(hits.length, 2, "one exterior and one interior wall");
        assert(hits[1].distance - hits[0].distance > .0099);
      }
    }
  }
  if (e !== flight2) continue;
  const stem = probe(upper, new Vector3(.08, 78.05, .05), new Vector3(0, -1, 0), .05);
  assert.equal(stem.length, 0, "hollow target support");
  for (const name of ["Axial target", "Side target"]) {
    const target = upper.getObjectByName(name);
    for (const x of [.032, .092, .147, .244]) {
      const hits = probe(target, new Vector3(x, .03, .03), new Vector3(0, -1, 0), .081);
      assert.equal(hits.length, 1, name + " must have a single painted face");
    }
  }
  for (const name of ["ATENEA", "Space Weather CubeSat-1", "TACHELES", "K-RadCube"]) {
    const sat = upper.getObjectByName(name);
    for (const x of [-.104, .104]) for (const z of [-.103, .103]) for (const d of [-1, 1]) {
      const hits = probe(sat, new Vector3(x, .175 + d * .2, z), new Vector3(0, -d, 0), .03);
      assert.equal(hits.length, 2);
      assert(hits[1].distance - hits[0].distance > .0029, name + " rail flush with foil");
    }
  }
}
console.log("Both SLS cases, booster stripes, ICPS skins, RL10 sleeves and Artemis II target faces verified");
