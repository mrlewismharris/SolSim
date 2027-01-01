import { Group, FileLoader, TextureLoader, Texture } from "three";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { checkFaces, probeMissionShot } from "./mission-depth-probes.mjs";
import { createSputnikSite } from "../src/spacecraft/sputnik-site.js";
import { createSputnikVehicle } from "../src/spacecraft/sputnik-vehicle.js";
import { sputnik1, events as s } from "../src/spacecraft/sputnik-events.mjs";
import { sputnikOrbit } from "../src/spacecraft/sputnik-orbit.js";
import { sputnikPose, sputnikFrame, padRotation } from "../src/camera/sputnik-broadcast.mjs";
import { steppeVisibility } from "../src/spacecraft/sputnik-ground.js";
import { createVostokSite, createRecoverySite } from "../src/spacecraft/vostok-site.js";
import { createVostokVehicle } from "../src/spacecraft/vostok-vehicle.js";
import { vostok1 } from "../src/spacecraft/vostok-events.mjs";
import { vostokOrbit } from "../src/spacecraft/vostok-orbit.js";
import { followVostok, vostokPose, vostokFrame, windows } from "../src/camera/vostok-broadcast.mjs";
import { createSoyuzSite } from "../src/spacecraft/soyuz-site.js";
import { createSoyuzVehicle } from "../src/spacecraft/soyuz-vehicle.js";
import { createSnowField } from "../src/spacecraft/soyuz-field.js";
import { soyuz5, soyuz5Planned } from "../src/spacecraft/soyuz-events.mjs";
import { soyuzOrbit } from "../src/spacecraft/soyuz-orbit.js";
import { separationAttitudes, soyuzPose, soyuzFrame, historicalViews, plannedViews } from "../src/camera/soyuz-broadcast.mjs";

// Use the flight meshes and local height maps. Painting texture pixels
// and uploading the satellite images require a browser.
const texture = TextureLoader.prototype.load, file = FileLoader.prototype.load;
const paint = { fillRect() {}, fillText() {}, createRadialGradient: () => ({ addColorStop() {} }) };
globalThis.document = { createElement: () => ({ getContext: () => paint }) };
TextureLoader.prototype.load = () => new Texture();
FileLoader.prototype.load = (path, done) => {
  const data = readFileSync(new URL("../public" + path, import.meta.url));
  done(data.buffer.slice(data.byteOffset, data.byteOffset + data.length));
};

const selected = process.argv[2];
const at = t => sputnikOrbit(new Date(sputnik1.start + Math.round(1000 * t))).pos.flight;
const deploy = at(s.deploy);
const sputnikShots = {
  aerial: s.ignite, rail: -3, chambers: -4, trench: -5, tracker: 3, climb: 8, cross: s.joints,
  core: s.starvation, release: s.deploy, reflector: s.reflector, shell: s.sunrise,
  horizon: s.apogee, wake: s.entry,
};

let shots = 0, samples = 0;
// The rails, housings and engine joints have internal mating faces.
// Check all same-facing triangles, including those in each baked batch.
function surfaces(group) {
  checkFaces(group, { opposing: false });
}

function test(mission, vehicleModel, siteModel, recoveryModel, flight, frame, views) {
  const root = new Group(), vehicle = new Group(), site = new Group(), field = new Group();
  root.add(vehicle, site, field);
  const model = vehicleModel(vehicle), pad = siteModel(site), recovery = recoveryModel?.(field);
  const { e } = flight(0);
  if (!mission.planned) {
    // The alternative Soyuz timeline reuses the same launcher and site.
    pad.update(e.pad, 0);
    seek(e.pad);
    surfaces(site);
    surfaces(vehicle);
  }
  site.quaternion.copy(padRotation);

  function seek(t, id) {
    const f = flight(t, id);
    model.update(t, f.planned == null ? f : { ...f, ...separationAttitudes(f) });
    recovery?.update(f);
    return f;
  }
  function probe(id, t) {
    const f = seek(t, id), { pose } = f;
    const shot = frame(id, f, 1.6);
    vehicle.position.copy(pose.offset).addScaledVector(pose.axis, -pose.focus);
    vehicle.quaternion.copy(pose.rotation);
    const height = f.altitude * 1000;
    site.visible = t < e.split && steppeVisibility(height) > 0;
    if (site.visible) {
      site.position.copy(pose.pad);
      pad.update(t, height);
    }
    const label = mission.title + " " + id + " at " + t;
    samples += probeMissionShot(root, shot, id, label, (shot.eye.length() - 6371) * 1000);
    shots++;
  }
  for (const [id, range] of Object.entries(views))
    probe(id, Array.isArray(range) ? (range[0] + range[1]) / 2 : range);

  if (mission.planned != null) {
    for (const t of [e.deploy + 1, e.deploy + 7]) probe("deploy", t);
    probe("brake", e.early);
    probe("port", e.dock);
    probe("landing", e.land + 2);
    if (!mission.planned) probe("egress", e.reportPosition);
  }
  // Check the exposed modules and the slack parachute straps in the
  // vehicle frame so rotations cannot hide coincident triangle planes.
  vehicle.position.set(0, 0, 0);
  vehicle.quaternion.identity();
  if (mission === soyuz5) {
    seek(e.dock);
    surfaces(vehicle);
    seek(e.eva + 300);
    surfaces(vehicle);
    seek(e.airliner);
    surfaces(field);
  }
  if (recovery) {
    seek(e.end);
    surfaces(vehicle);
    surfaces(field);
  }
}

try {
  if (!selected || selected === "sputnik") test(sputnik1, createSputnikVehicle, createSputnikSite, null, t => {
    const f = at(t);
    f.pose = sputnikPose(f, deploy);
    return f;
  }, sputnikFrame, sputnikShots);
  if (!selected || selected === "vostok") test(vostok1, createVostokVehicle, createVostokSite, createRecoverySite, (t, id) => {
    const orbit = vostokOrbit(vostok1.start + Math.round(1000 * t));
    const f = followVostok(orbit, id).pos.flight;
    f.pose = vostokPose(f);
    return f;
  }, vostokFrame, windows);
  for (const mission of [soyuz5, soyuz5Planned]) {
    if (selected && selected !== "soyuz") continue;
    test(mission, createSoyuzVehicle, createSoyuzSite, createSnowField, t => {
      const f = soyuzOrbit(mission.start + Math.round(1000 * t), mission).pos.flight;
      f.pose = soyuzPose(f);
      return f;
    }, soyuzFrame, (mission.planned ? plannedViews : historicalViews).windows);
  }
} finally {
  delete globalThis.document;
  TextureLoader.prototype.load = texture;
  FileLoader.prototype.load = file;
}
assert(samples > shots);
console.log(`Baikonur launchers, pads, deployed hardware and recovery, ${shots} shots and ${samples} foreground samples passed`);
