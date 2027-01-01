import assert from "node:assert/strict";
import { Group, MathUtils, Matrix4, PerspectiveCamera, Quaternion, Raycaster, Vector3 } from "three";
import { GeoVector, RotateVector, Rotation_EQJ_EQD, SiderealTime } from "astronomy-engine";
import { artemisIssues } from "../src/spacecraft/artemis-guide.mjs";
import { artemis2Issues } from "../src/spacecraft/artemis2-guide.mjs";
import { approachPart } from "../src/camera/guide-focus.mjs";
import { artemisCamera, artemisFrame, artemisWindows } from "../src/camera/artemis-broadcast.mjs";
import { artemis2Camera, artemis2Windows } from "../src/camera/artemis2-broadcast.mjs";
import { artemis1, events as first } from "../src/spacecraft/artemis-events.mjs";
import { artemis2, events as second } from "../src/spacecraft/artemis2-events.mjs";
import { artemisOrbit } from "../src/spacecraft/artemis-orbit.js";
import { artemis2Orbit } from "../src/spacecraft/artemis2-orbit.js";
import { artemisPower } from "../src/spacecraft/artemis-power.mjs";
import { artemis2Power } from "../src/spacecraft/artemis2-power.mjs";
import { artemisPose } from "../src/spacecraft/artemis-pose.mjs";
import { createArtemisVehicle } from "../src/spacecraft/artemis-vehicle.js";
import { bell, finishes, targets } from "../src/spacecraft/artemis-hardware.js";
import { bake } from "../src/spacecraft/griffin-hardware.js";
import { probeMissionShot } from "./mission-depth-probes.mjs";

const checker = new Group();
targets(checker, 0, 1.84, .61, 2);
bake(checker);
for (const x of [-.17, .17]) for (const y of [-.13, .13]) {
  const hits = new Raycaster(new Vector3(x, y, 2), new Vector3(0, 0, -1), 0, .4).intersectObject(checker);
  assert.equal(hits.length, 1, "one finish per quadrant");
  const { material, castShadow, receiveShadow } = hits[0].object;
  assert.equal(material.color.getHex(), x * y > 0 ? 0x101116 : 0xfafafa);
  assert(material.depthTest && material.polygonOffset && material.polygonOffsetUnits === -1);
  assert(!castShadow && receiveShadow);
}
const m = finishes();
for (const [r, h, rings] of [[1.52, 2.54, 6], [1.206, 3.22, 13], [.58, 1.08, 6], [.134, .55, 2]]) {
  const nozzle = new Group();
  bell(nozzle, m, 0, r, h, rings);
  bake(nozzle);
  for (let i = 0; i <= rings; ++i) {
    const eye = new Vector3(.03 * r, i ? h * i / (rings + 1) : .008 * h, 2 * r);
    const hits = new Raycaster(eye, new Vector3(0, 0, -1), 0, 2 * r).intersectObject(nozzle);
    assert.equal(hits.length, 2, "no buried nozzle wall under raised rib or lip");
    assert.equal(hits[0].object.material, i && i % 3 === 0 ? m.alloy : m.steel);
    assert.equal(hits[1].object.material, m.black);
  }
}

let views = 0, samples = 0;
for (const [mission, e, orbit, windows] of [
  [artemis1, first, artemisOrbit, artemisWindows],
  [artemis2, second, artemis2Orbit, artemis2Windows],
]) {
  const root = new Group();
  const animate = createArtemisVehicle(root, undefined, mission === artemis2);
  function check(id, t, guided = false) {
    const date = new Date(mission.start + Math.round(t * 1000));
    const f = orbit(date).pos.flight;
    const basis = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(f.forward, f.up, f.right));
    const sun = RotateVector(Rotation_EQJ_EQD(date), GeoVector("Sun", date, true));
    const light = new Vector3(sun.x, sun.z, -sun.y).multiplyScalar(149597871)
      .applyAxisAngle(new Vector3(0, 1, 0), -MathUtils.degToRad(15 * SiderealTime(date)))
      .sub(f.point).normalize();
    artemisPose(f, basis, light);
    const shot = artemisFrame(id, f, 1.6);
    if (guided) f.guideFocus = { key: id };
    root.position.copy(f.mount.origin);
    root.quaternion.copy(f.mount.rotation);
    f.engines = mission === artemis2 ? artemis2Power(t) : artemisPower(t);
    animate(f);
    const label = (mission === artemis2 ? "Artemis II " : "Artemis I ") + id + " at " + t;
    function probe(view) {
      const height = f.local ? view.eye.distanceTo(f.moon) - 1737.4 : view.eye.length() - 6371;
      samples += probeMissionShot(root, view, id, label, height * 1000);
      views++;
    }
    if (!guided) return probe(shot);
    // Reconstruct the optical axis throughout the frozen guide move.
    const auto = mission === artemis2 ? artemis2Camera : artemisCamera;
    const from = artemisFrame(auto("auto", f), f, 1.6, 1, "left", true);
    const camera = new PerspectiveCamera();
    for (let i = 0; i <= 8; i++) {
      camera.position.copy(from.position);
      camera.up.copy(from.up);
      camera.lookAt(from.target);
      const view = approachPart(camera, from, shot, i / 8, f.point, .42, 1);
      view.target = camera.getWorldDirection(new Vector3()).multiplyScalar(view.range).add(view.position);
      view.up = new Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
      probe(view);
    }
  }
  for (const key of Object.keys(mission === artemis2 ? artemis2Issues : artemisIssues))
    check(key, e[key], true);
  for (const [id, [, start, end]] of Object.entries(windows))
    for (const t of [start, (start + end) / 2, Math.min(end - .001, e.end)]) check(id, t);
  for (const [id, t] of [["staging", e.boosters], ["joint", e.split], ["upper", e.detach],
    ["orion", e.deployed], ["moon", e.detach + 50], ["chutes", e.mains]]) check(id, t);
  if (mission === artemis2) {
    check("dock", e.approach);
    check("formation", e.side);
    check("earth", e.record);
    check("helicopter", e.splash + 22);
  }
}
assert(samples > 100);
console.log(views, "Artemis camera frames and", samples, "visible surface samples passed");
