import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PNG } from "pngjs";
import { Group, PerspectiveCamera, Raycaster, Vector3 } from "three";
import { checkFaces } from "./mission-depth-probes.mjs";
import { padRotation } from "../src/camera/artemis-broadcast.mjs";
import { createArtemisPad } from "../src/spacecraft/artemis-pad.js";
import { artemis1, events } from "../src/spacecraft/artemis-events.mjs";
import { artemisOrbit } from "../src/spacecraft/artemis-orbit.js";
import { artemisPower } from "../src/spacecraft/artemis-power.mjs";

// The NAIP WebP covers the centre quarter of the elevation tile.
const photo = readFileSync(new URL("../public/cape/39b.webp", import.meta.url));
assert.equal(photo.toString("ascii", 8, 16), "WEBPVP8 ");
assert.equal(photo.readUInt16LE(26), 2048);
assert.equal(photo.readUInt16LE(28), 2048);
const tile = PNG.sync.read(readFileSync(new URL("../public/cape/39b-height.png", import.meta.url)));
assert.equal(tile.width, 512);
assert.equal(tile.height, 512);
const elevation = (x, y) => tile.data[4 * (tile.width * y + x)] / 15;
assert.ok(elevation(256, 256) < 4, "Low trench at the launch axis");
assert.ok(elevation(256, 280) > 15, "Raised crawlerway to the south");

const pad = new Group(),
  camera = new PerspectiveCamera();
const draw = createArtemisPad(pad);
const renderer = { getDrawingBufferSize: (size) => size.set(1280, 800) };
const sun = new Vector3(0, -1, 0);
const site = pad.getObjectByName("Launch Complex 39B");
const launcher = pad.getObjectByName("Mobile Launcher 1");
const hinges = pad.children.filter((child) => child.isGroup && child !== site && child !== launcher);
assert.equal(hinges.length, 9);

function frame(t) {
  const f = artemisOrbit(artemis1.start + t * 1000).pos.flight;
  f.engines = artemisPower(t);
  draw(f, camera, renderer, sun);
  pad.updateMatrixWorld();
  return f;
}
const atRest = frame(events.pad);
const datum = atRest.point.clone().addScaledVector(atRest.padOffset, 0.001);
assert.ok(Math.abs(datum.length() - 6371.03016) < 1e-7);
const north = new Vector3(0, 1, 0).projectOnPlane(atRest.up).normalize();
const east = new Vector3().crossVectors(north, atRest.up);
assert.ok(new Vector3(-1, 0, 0).applyQuaternion(padRotation).distanceTo(north) < 1e-7);
assert.ok(new Vector3(0, 0, -1).applyQuaternion(padRotation).distanceTo(east) < 1e-7);
const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
const hitY = (object, x, y, z) => {
  ray.ray.origin.set(x, y, z);
  return ray.intersectObject(object)[0]?.point.y;
};
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.0001, a + " vs " + b);
close(hitY(site, 18, 0, 13) + 30.16, 53 * 0.3048);
close(hitY(launcher, 7.3, 1, 6), 0.32);

// Probe the baked meshes at former overlaps, away from triangle edges.
// Both flights look down on the roof and deck as the vehicle climbs.
const crewed = new Group();
createArtemisPad(crewed, {}, true);
crewed.updateMatrixWorld();
for (const root of [pad, crewed]) {
  // Touching ends of closed structural beams can legitimately face each other.
  checkFaces(root, { opposing: false });
  const tower = root.getObjectByName("Mobile Launcher 1");
  const hardstand = root.getObjectByName("Launch Complex 39B");
  for (const [x, z] of [[-24.234, 5.514], [-14.66, -6.02], [-23.49, 7.02]]) {
    ray.ray.origin.set(x, 110, z);
    const [cap, support] = ray.intersectObject(tower);
    close(cap.point.y, 0.32 + 355 * 0.3048);
    close(cap.point.y - support.point.y, 0.48);
  }
  for (const [x, z] of [[5.1816, 15.1638], [-34.983, 20.39]]) {
    ray.ray.origin.set(x, 2, z);
    const [top, next] = ray.intersectObject(tower);
    assert.ok(next.distance - top.distance > 0.001, "Single deck and railing surfaces");
  }
  for (const side of [-1, 1]) {
    const rim = new Raycaster(new Vector3(4.025, -13.91, side * 9), new Vector3(0, 0, -side), 0, 0.5);
    const hits = rim.intersectObject(hardstand);
    assert.equal(hits.length, 1, "One exposed side at the deflector crest");
    close(hits[0].point.z * side, 57 * 0.3048 / 2);
    for (const x of [0, 0.04]) {
      ray.ray.origin.set(x, 0, side * 33);
      const surface = ray.intersectObject(hardstand);
      assert.equal(surface.length, 1, "Hardstand joints replace the concrete face");
      close(surface[0].point.y, 0.32 - 47 * 0.3048);
    }
  }
  ray.ray.origin.set(-9.7826, 45, -1.0491);
  const [paint, chord] = ray.intersectObject(root.getObjectByName("Intertank umbilical"));
  close(paint.point.y - chord.point.y, 0.07);
}
const egress = crewed.getObjectByName("Emergency egress");
ray.ray.origin.set(-26.387, 86.1, 10.157);
const [rail, post] = ray.intersectObject(egress);
close(rail.point.y - post.point.y, 0.03);
for (const x of [-29.7, -29.5]) {
  ray.ray.origin.set(x, -20, 400);
  const lane = ray.intersectObject(egress);
  assert.equal(lane.length, 1, "Landing strip shares the lane surface");
  close(lane[0].point.y, -27.57);
}

// The eight post caps touch the bearing pads beneath the booster skirts.
// Each plume has an uninterrupted path to the north-facing deflector.
for (const side of [-1, 1]) {
  for (const x of [-1.5, 1.5]) {
    for (const dz of [-1.5, 1.5]) {
      const z = side * 6.4 + dz;
      const beam = hitY(launcher, x * 1.4, 1.8, z);
      close(beam, 0);
      close(hitY(launcher, x, 1.8, z) - beam, 5 * 0.3048);
    }
  }
  for (const [x, y, z, r] of [
    [0, 0, 6.4, 1.52],
    [-1.63, 0.8, 1.63, 1.15],
    [1.63, 0.8, 1.63, 1.15],
  ]) {
    for (let i = 0; i < 12; i++) {
      const u = x + r * Math.cos((i * Math.PI) / 6),
        w = side * z + r * Math.sin((i * Math.PI) / 6);
      assert.equal(hitY(launcher, u, y, w), undefined);
      const intercept = hitY(site, u, y, w);
      assert.ok(intercept < -14 && intercept > -27, [u, w, intercept]);
    }
  }
}

function bodyRadius(y) {
  if (y < 0.8) return 0;
  if (y < 3.6) return 2.93;
  if (y < 64.6) return 4.2;
  if (y < 72.98) return 4.2 - (y - 64.6) * 0.2;
  if (y < 77.5) return 2.54;
  if (y < 79) return 2.71;
  return 2.6;
}

function boosterRadius(y) {
  if (y < 1.524) return 1.52;
  if (y < 2) return 2.26;
  if (y < 4.3) return 2.26 - (y - 1.96) * 0.175;
  return y < 53.95 ? 1.85 : 0;
}

// Compare every moving vertex against an envelope of the shells. Cover
// the release every 25 ms, then follow the booster tips past the tower.
function clearance(hinge, height) {
  const point = new Vector3();
  let nearest = Infinity;
  hinge.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const positions = mesh.geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld);
      const { x, z } = point,
        y = point.y - height;
      if (y < 0) continue;
      nearest = Math.min(
        nearest,
        Math.hypot(x, z) - bodyRadius(y),
        Math.hypot(x, Math.abs(z) - 6.4) - boosterRadius(y),
      );
    }
  });
  return nearest;
}
const ages = Array.from({ length: 125 }, (_, i) => i / 40).concat([3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7]);
for (const t of ages) {
  const f = frame(t);
  assert.ok(f.padOffset.clone().projectOnPlane(f.up).length() < 0.001);
  for (const hinge of hinges) {
    const minimum = clearance(hinge, f.altitude * 1000);
    if (t === 0) assert.ok(minimum < 0.08, hinge.name + " unconnected");
    assert.ok(minimum > -0.0001, hinge.name + " at " + t + ": " + minimum);
    if (t === 1) assert.ok(minimum > 1, hinge.name + " did not clear");
  }
}

function snapshot(t) {
  frame(t);
  return pad.children.map((child) => [
    child.visible,
    ...child.matrix.elements,
    child.intensity,
    child.geometry?.instanceCount,
    ...(child.geometry?.attributes.centre?.array.slice(0, 8) ?? []),
  ]);
}
const first = snapshot(0.4);
frame(17);
assert.deepEqual(snapshot(0.4), first);
frame(events.sparks + 0.1);
assert.ok(pad.getObjectByName("Hydrogen burn-off igniters").visible);
assert.ok(pad.getObjectByName("Sound suppression sprays").visible);
frame(events.pad);
assert.ok(!pad.getObjectByName("Hydrogen burn-off igniters").visible);
assert.ok(!pad.getObjectByName("Sound suppression sprays").visible);
console.log("Artemis I and II pad surfaces, datums, eight posts, six exhaust paths, release clearances and rewind verified");
