import assert from "node:assert/strict";
import { Group, Matrix4, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { checkFaces, probeMissionShot } from "./mission-depth-probes.mjs";
import { events as w } from "../src/spacecraft/wright-events.mjs";
import { attitude, wrightFlight } from "../src/spacecraft/wright-flight.js";
import { createWrightAirframe } from "../src/spacecraft/wright-airframe.js";
import { createWrightSite } from "../src/spacecraft/wright-site.js";
import { wrightFrame } from "../src/camera/wright-broadcast.mjs";
import { events as s } from "../src/spacecraft/spirit-events.mjs";
import { spiritFlight } from "../src/spacecraft/spirit-flight.js";
import { createSpiritModel } from "../src/spacecraft/spirit-model.js";
import { createAirfields, createLandmarks } from "../src/spacecraft/spirit-terrain-sites.js";
import { spiritFrame, spiritRotation } from "../src/camera/spirit-broadcast.mjs";
import { events as b } from "../src/spacecraft/sr71-events.mjs";
import { sr71Flight } from "../src/spacecraft/sr71-flight.js";
import { createSR71Model } from "../src/spacecraft/sr71-model.js";
import { createTanker } from "../src/spacecraft/sr71-tanker.js";
import { beale } from "../src/spacecraft/sr71-site.mjs";
import { placeTerrain } from "../src/spacecraft/sr71-terrain.js";
import { bealeAirfield } from "../src/spacecraft/sr71-terrain-airfield.js";
import { airframeRotation, sr71Frame } from "../src/camera/sr71-broadcast.mjs";

// Airfield buildings, beams and decks use instanced Lambert materials.
// Expand their actual transforms into the opaque meshes checked by the
// common probe. Omit individual lights, leaves, heads and painted shadows.
function checkSite(site) {
  const root = new Group(), finish = new MeshStandardMaterial(), instance = new Matrix4();
  site.updateMatrixWorld();
  site.traverseVisible(node => {
    if (!node.isMesh || !node.material.depthWrite) return;
    if (!["PlaneGeometry", "BoxGeometry", "BufferGeometry", "TubeGeometry"].includes(node.geometry.type)) return;
    for (let i = 0; i < (node.isInstancedMesh ? node.count : 1); ++i) {
      const mesh = new Mesh(node.geometry, finish);
      mesh.matrixAutoUpdate = false;
      mesh.matrix.copy(node.matrixWorld);
      if (node.isInstancedMesh) {
        node.getMatrixAt(i, instance);
        mesh.matrix.multiply(instance);
      }
      root.add(mesh);
    }
  });
  assert(root.children.length);
  checkFaces(root, { opposing: false });
}

const mission = process.argv[2];
let samples = 0, views = 0;
function probe(scene, frame, f, id, zoom = 1, portrait = false) {
  const room = portrait ? { width: .45, height: .36 } : { width: 1.6, height: 1 };
  const view = { mode: "third", zoom, yaw: 0, pitch: 12 };
  const shot = frame({ ...f, cameraId: id }, view, room);
  const label = id + " at " + f.t + " s, zoom " + zoom;
  samples += probeMissionShot(scene, shot, id, label, undefined, room.width);
  views++;
  // A 24-bit depth step at the photographed object. In particular,
  // the 62 m overhead shot used to lose over 5 mm per step.
  const step = shot.position.distanceToSquared(shot.target) / (shot.near * 0xffffff);
  assert(step < .0005, label + " loses submillimetre detail");
}

if (!mission || mission === "wright") {
  const plane = createWrightAirframe(), site = createWrightSite(), scene = new Group();
  const sun = new Vector3(-.82,.52,.3).normalize();
  scene.add(plane.root, site.root);
  const start = wrightFlight(w.pad);
  plane.update(start);
  site.update(start, sun);
  // The rail seats on its supports and the floor rests on the sand.
  // Check the outward-facing layers on both sides of these joints.
  checkFaces(site.root, { opposing: false });
  checkFaces(plane.root, { opposing: false });
  for (const [id, t] of [["dunes", w.pad], ["motor", w.engine], ["negative", w.plate],
    ["truck", w.roll2], ["controls", w.ready2], ["front", w.touch4 + 2]]) {
    const f = wrightFlight(t);
    site.update(f, sun);
    plane.update(f);
    plane.root.rotation.copy(attitude(f));
    plane.root.position.set(f.x, f.y, f.z);
    probe(scene, wrightFrame, { t, wright: f }, id);
  }
}
if (!mission || mission === "spirit") {
  const plane = createSpiritModel(), fields = createAirfields(), landmarks = createLandmarks();
  for (const site of [fields.newYork, fields.paris, landmarks.eiffel, landmarks.vessel]) checkSite(site);
  plane.update(spiritFlight(s.pad));
  checkFaces(plane.group);
  // At 8×, a ray through the near cylinder used to hit steel and
  // aluminium at the exact same depth on all three radial cuts.
  for (const [id, t, zoom, portrait] of [
    ["radial", s.start - 4, 8], ["radial", s.roll + 4, 8], ["radial", s.cutoff - 5, 8],
    ["skid", s.tail], ["dorsal", s.wires, .38, true], ["wing", s.ice], ["strut", s.cape],
  ]) {
    const f = spiritFlight(t);
    plane.update(f);
    plane.group.rotation.copy(spiritRotation(f));
    probe(plane.group, spiritFrame, f, id, zoom, portrait);
  }
  const scene = new Group();
  scene.add(plane.group, fields.newYork);
  for (const t of [s.tractor, s.wires]) {
    const f = spiritFlight(t);
    plane.update(f);
    plane.group.rotation.copy(spiritRotation(f));
    fields.newYork.position.set(-f.runwayX, -f.agl, -f.runwayZ);
    probe(scene, spiritFrame, f, "crossing");
  }
}
if (!mission || mission === "sr71") {
  // Only the vertices of the runway halves and buildings are needed.
  const context = new Proxy({}, { get: () => () => {} });
  globalThis.document = { createElement: () => ({ getContext: () => context }) };
  const field = bealeAirfield();
  delete globalThis.document;
  checkSite(field);
  const plane = createSR71Model(), tanker = createTanker(), scene = new Group();
  const terrain = new Group();
  field.rotation.y = Math.PI / 2 - beale.heading;
  terrain.add(field);
  scene.add(plane.group, tanker.body, terrain);
  plane.update(sr71Flight(b.pad));
  checkFaces(plane.group);
  plane.update(sr71Flight(b.chute + 4));
  checkFaces(plane.group);
  tanker.update({ t: b.refuel });
  checkFaces(tanker.body);
  for (const [id, t, zoom, portrait] of [
    ["cockpit", b.countdown, 8], ["runway", b.roll + 4], ["engines", b.roll],
    ["tanker", b.refuel], ["boom", b.release], ["dorsal", b.gearUp + 13, .38, true],
    ["inlet", b.unstart], ["survey", b.first - 35], ["brake", b.chute + 4],
  ]) {
    const f = sr71Flight(t);
    plane.update(f);
    plane.group.rotation.copy(airframeRotation(f));
    tanker.update(f);
    tanker.body.position.applyQuaternion(plane.group.quaternion);
    tanker.body.quaternion.copy(plane.group.quaternion);
    placeTerrain(terrain, f);
    terrain.visible = terrain.position.length() < 27000;
    probe(scene, sr71Frame, f, id, zoom, portrait);
  }
}
assert(views > 0 && samples > views, "No aircraft surfaces in view");
console.log(views, "aircraft camera frames and", samples, "visible surface samples passed");
