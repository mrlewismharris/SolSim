// 7K-OK(A) No. 12 and 7K-OK(P) No. 13. Dimensions in metres, measured
// from the middle of the SA. +Y points at the port, +Z at the EVA hatch.
import * as T from "three";
import { entryRail, railAngle } from "./soyuz-eva.mjs";
import { bake, blanketNormals, group, part, plate, ring, rod, texture, v, wire } from "./griffin-hardware.js";

const pi = Math.PI, { smoothstep: smooth, lerp } = T.MathUtils;
export const portY = 3.72, lockY = 2.2;
export function inspect(parent, name, facts, description) {
  const node = group(parent);
  node.name = name;
  node.userData.inspection = { name, facts, description, article: "Soyuz 5", viewOnly: true };
  return node;
}

function collar(parent, y, r, w, m) {
  ring(parent, 0, y, 0, r, w, m).rotation.x = pi / 2;
}

function lathe(parent, profile, material) {
  return part(parent, new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 72), material);
}

function panes(parent, m, y, r, angle, slope) {
  const p = group(parent);
  p.rotation.y = angle;
  const rim = group(p, 0, y, r);
  rim.rotation.x = -slope;
  rod(rim, v(0, 0, -.035), v(0, 0, .023), .205, m.graphite, .182, 32);
  ring(rim, 0, 0, .022, .161, .023, m.ivory);
  ring(rim, 0, 0, .034, .134, .009, m.steel);
  ring(rim, 0, 0, .031, .121, .004, m.copper);
  ring(rim, 0, 0, .028, .185, .006, m.graphite);
  rod(rim, v(0, 0, .023), v(0, 0, .03), .134, m.glass, .134, 48);
  // A second pane with a bevel catches grazing reflections.
  part(rim, new T.SphereGeometry(.118, 32, 10), m.glass, 0, 0, .027).scale.z = .086;
  for (let i = 0; i < 12; i++) {
    const a = pi * i / 6;
    rod(rim, v(.162 * Math.cos(a), .162 * Math.sin(a), .042),
      v(.162 * Math.cos(a), .162 * Math.sin(a), .05), .008, m.graphite, .008, 6);
  }
}

function solarFinish() {
  const map = texture(256, 768, c => {
    c.fillStyle = "#aeac99";
    c.fillRect(0, 0, 256, 768);
    for (let row = 0; row < 36; row++)
      for (let i = 0; i < 12; i++) {
        const x = 64 * i / 3, y = 64 * row / 3;
        c.fillStyle = ["#162544", "#192c53", "#1b335c", "#243365"][(i * row + row + 3 * i) % 4];
        c.fillRect(x + 1, y + 1, 20.7, 20.7);
        c.fillStyle = "#9ac9f12d";
        for (let r = 1; r < 6; r++) c.fillRect(x + 1, y + 3.5 * r, 20, .67);
        c.fillStyle = "#cfbda4";
        if (row % 9 === 0) c.fillRect(x, y, 22, 3);
        if (i % 6 === 0) c.fillRect(x, y, 3, 22);
      }
  });
  return new T.MeshStandardMaterial({ map, metalness: .23, roughness: .34, emissiveMap: map, emissive: 0x383746 });
}

// Faint tool marks around the circumference of turned parts. Scatter
// short cuts over the longer passes so the reflected strip of sunlight
// breaks up on the probe, truss members and hatch instead of sliding as
// one highlight. Keep the glass independent of the metal finish.
function brushedMetal() {
  const map = texture(512, 512, c => {
    let seed = 19690116;
    const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    c.fillStyle = "#f5f4f2";
    c.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y++) {
      c.fillStyle = ["#6d695f15", "#fcffff6b", "#39445114"][Math.floor(random() * 3)];
      c.fillRect(0, y, 512, 1);
      for (let i = 0; i < 14; i++) {
        const x = 512 * random(), length = 1 + 97 * random() ** 3;
        c.fillStyle = i % 2 ? "#fffde862" : "#3435322b";
        c.fillRect(x, y, length, .8);
        if (x + length > 512) c.fillRect(x - 512, y, length, .8);
      }
    }
  });
  map.wrapS = T.RepeatWrapping;
  return material => {
    const metal = material.clone();
    metal.roughnessMap = metal.map = metal.bumpMap = map;
    metal.roughness *= 1.15;
    metal.bumpScale = .0012;
    return metal;
  };
}

function binding(m) {
  const tape = m.alloy.clone();
  tape.color.setHex(0xa6b09a);
  tape.metalness = .13;
  tape.roughness = .67;
  tape.bumpMap = tape.map = texture(1024, 32, c => {
    c.fillStyle = "#fcf9eb";
    c.fillRect(0, 0, 1024, 32);
    for (let y = 0; y < 32; y++) {
      c.fillStyle = y < 3 || y > 28 ? "#817c68" : "#ccc8bc";
      for (let x = -8; x < 1024; x += 8) c.fillRect(x + Math.abs(15.5 - y) / 2, y, 3, 1);
    }
  });
  tape.bumpScale = .0008;
  return tape;
}

export function soyuzFinishes(m) {
  // Reinforced gores with double stitching, lacing and panel-to-panel
  // variation. Use the same azimuth as the physical tapes on the BO.
  const map = texture(1536, 512, c => {
    for (let i = 0; i < 12; i++) {
      const x = 128 * i;
      c.fillStyle = ["#ecefe8", "#ece9de", "#f4f1ea", "#ffffff", "#e5ece8"][i % 5];
      c.fillRect(x, 0, 128, 512);
      c.fillStyle = "#b2ae9e";
      c.fillRect(x, 0, 6, 512);
      c.fillStyle = "#777268";
      c.fillRect(x, 0, 1, 512);
      for (let j = 0; j < 512; j += 4) {
        c.fillStyle = "#f6f3da";
        c.fillRect(x + 2, j, 1, 2);
        c.fillRect(x + 5, j + 1, 1, 2);
        if (j % 32) continue;
        c.fillStyle = "#797e74";
        c.fillRect(x + 8, j, 4, 6);
        c.fillStyle = "#fffce0";
        c.fillRect(x, j + 1, 11, 2);
      }
    }
    c.fillStyle = "#60686020";
    for (let y = 1; y < 512; y += 3) c.fillRect(0, y, 1536, 1);
  });
  const textile = new T.MeshStandardMaterial({
    color: 0x698b7e, map, roughness: .73, metalness: .19, normalMap: blanketNormals(),
    normalScale: new T.Vector2(.48, .48), side: T.DoubleSide,
  });
  textile.normalMap.repeat.set(4, 2);
  const glass = m.steel.clone();
  glass.color.setHex(0x123454);
  glass.roughness = .11;
  glass.envMapIntensity = 1.2;
  const brushed = brushedMetal(), alloy = brushed(m.alloy), steel = brushed(m.steel);
  const tape = binding(m);
  const foil = m.copper.clone();
  foil.color.setHex(0xd9a058);
  foil.normalMap = textile.normalMap;
  foil.normalScale.setScalar(.45);
  return { ...m, alloy, steel, textile, glass, tape, foil, solar: solarFinish(), soot: ablationMap() };
}

// The front band of the orbital module has a real 640 mm aperture. Trace
// the boundary on the curved wall, using one vertex at either lip per row.
function lockShell(parent, m) {
  const shape = new T.PlaneGeometry(1, 1, 88, 64);
  const { position, uv } = shape.attributes;
  for (let i = 0; i < position.count; i++) {
    const b = (uv.getY(i) - .5) * pi;
    const y = Math.abs(b) <= pi / 4 ? .32 * Math.sin(2 * b)
      : Math.sign(b) * (.32 + (b < 0 ? .8 : .7) * (Math.abs(b) * 4 / pi - 1));
    const radius = Math.sqrt(1.1 ** 2 - Math.max(0, Math.abs(y) - .15) ** 2);
    const gap = Math.asin(Math.sqrt(Math.max(0, .32 ** 2 - y * y)) / radius);
    const a = lerp(gap, 2 * pi - gap, uv.getX(i));
    position.setXYZ(i, radius * Math.sin(a), y + lockY, radius * Math.cos(a));
    uv.setXY(i, a / (2 * pi), .5 + y / 2.5);
  }
  shape.computeVertexNormals();
  part(parent, shape, m.textile);
  const sleeve = part(parent, new T.CylinderGeometry(.32, .32, .139, 48, 1, true), m.tape, 0, lockY, 1.044);
  sleeve.rotation.x = pi / 2;
  ring(parent, 0, lockY, 1.11, .336, .021, m.ivory);
  ring(parent, 0, lockY, 1.088, .352, .012, m.steel);
  for (let i = 0; i < 24; i++) {
    const a = pi * i / 12;
    const x = .336 * Math.sin(a), y = lockY + .336 * Math.cos(a);
    rod(parent, v(x, y, 1.123), v(x, y, 1.135), .008, m.graphite, .008, 6);
  }
  for (const side of [-1, 1]) {
    // Twin rails flank the hatch and approach the corresponding pair
    // on the opposite ship. They stop short of the docking plane.
    const x = side * .409;
    wire(parent, [[x, 1.7, .968], [x, 1.734, 1.14], [x, 1.93, 1.167],
      [x, 2.63, 1.167], [x, 3.088, .902], [x, 3.48, .613], [x, 3.586, .489]], .021, m.ivory);
    for (const [y, z, top] of [[2.63, .97, 1.16], [3.088, .702, .902]]) {
      rod(parent, v(x, y, z), v(x, y, top), .016, m.steel);
      plate(parent, x, y, top, .063, .058, .053, m.copper);
    }
    panes(parent, m, 2.31, 1.1, side * 1.82, 0);
  }
  // Inside the airlock, a bench, panels and the inter-module hatch.
  plate(parent, 0, 2.093, -.836, 1.03, .51, .26, m.tape, .084);
  plate(parent, 0, 2.35, -.731, .975, .07, .071, m.ivory);
  for (let i = -3; i <= 3; i++) plate(parent, i * .123, 2.18, -.696, .056, .056, .019, m.graphite);
  for (const y of [1.23, 1.582, 2.06, 2.36, 2.76, 3.117]) {
    const radius = Math.sqrt(1.1 ** 2 - Math.max(0, Math.abs(y - lockY) - .15) ** 2);
    if (Math.abs(y - lockY) > .32) collar(parent, y, radius, .009, m.tape);
  }
  for (let i = 1; i < 12; i++) {
    const p = group(parent);
    p.rotation.y = i * pi / 6;
    wire(p, Array.from({ length: 13 }, (_, j) => {
      const y = lerp(-1.113, 1.019, j / 12);
      return [0, lockY + y, Math.sqrt(1.1 ** 2 - Math.max(0, Math.abs(y) - .15) ** 2)];
    }), .006, m.tape);
  }
  lathe(parent, [[0, 1.08], [.536, 1.08], [.568, 1.126], [0, 1.126]], m.graphite);
  collar(parent, 1.087, .526, .011, m.steel);
  collar(parent, 1.135, .409, .021, m.alloy);
}

function dockingRing(body, m, active) {
  lathe(body, [[.62, 3.205], [.577, 3.32], [.564, 3.645], [.56, 3.665]], m.textile);
  lathe(body, [[.56, 3.654], [.566, 3.69], [.566, 3.71], [.438, 3.71], [.438, 3.66]], m.steel);
  for (const r of [.452, .548]) collar(body, 3.709, r, .011, m.alloy);
  collar(body, 3.34, .57, .02, m.tape);
  collar(body, 3.598, .567, .012, m.tape);
  // A conical catcher on No. 13, a solid end wall and probe on No. 12.
  if (active) {
    lathe(body, [[0, 3.639], [.439, 3.66], [.439, 3.681], [0, 3.669]], m.foil);
    lathe(body, [[.148, 3.667], [.09, 3.753], [.059, 3.753], [.059, 3.67]], m.steel);
    collar(body, 3.748, .065, .008, m.graphite);
  } else {
    lathe(body, [[.44, 3.699], [.403, 3.64], [.107, 3.371], [.105, 3.232], [0, 3.232]], m.alloy);
    collar(body, 3.357, .105, .009, m.graphite);
    collar(body, 3.328, .105, .008, m.steel);
    collar(body, 3.255, .067, .013, m.graphite);
  }
  for (let i = 0; i < 12; i++) {
    const lug = group(body);
    lug.rotation.y = i * pi / 6;
    plate(lug, 0, 3.672, .56, .094, .063, .064, i % 3 ? m.alloy : m.graphite);
    rod(lug, v(0, 3.709, .501), v(0, 3.717, .501), .032, m.graphite, .032, 12);
    if (i % 3 === 0) {
      plate(lug, 0, 3.481, .565, .106, .131, .064, m.ivory, .019);
      wire(lug, [[0, 3.35, .55], [.085, 3.43, .595], [.053, 3.5, .592]], .008, m.copper);
    } else if (i % 3 === 1) {
      for (let j = -1; j <= 1; j++) {
        rod(lug, v(j * .014, 3.715, .501), v(j * .014, portY, .501), .005, m.foil);
      }
    } else {
      rod(lug, v(0, 3.716, .501), v(0, portY, .501), .021, m.steel, .021, 6);
    }
    if (!active) continue;
    rod(lug, v(0, 3.672, .113), v(0, 3.68, .419), .012, m.steel);
    if (i % 3 === 0) {
      // Centring levers fit within the conical mouth at hard mate.
      rod(lug, v(0, 3.675, .129), v(0, 3.761, .369), .014, m.alloy);
      rod(lug, v(0, 3.679, .391), v(0, 3.761, .369), .015, m.steel);
      rod(lug, v(-.032, 3.761, .369), v(.032, 3.761, .369), .023, m.graphite);
    }
  }
}

// The first-generation probe retains its length as the drive draws it
// through the active plate. The two dogs spread behind the socket lip.
function dockingDrive(orbital, m) {
  const probe = group(orbital, 0, 3.669);
  rod(probe, v(0, -.224), v(0, .452), .048, m.alloy, .044, 24);
  for (const y of [.112, .128, .297, .315, .367]) collar(probe, y, .047, .005, m.graphite);
  rod(probe, v(0, .39), v(0, .465), .064, m.steel, .052, 18);
  part(probe, new T.SphereGeometry(.047, 16, 10), m.graphite, 0, .459);
  bake(probe);
  const catches = [-1, 1].map(side => plate(probe, 0, .466, side * .046, .038, .023, .058, m.copper));
  const pushers = group(orbital);
  for (let i = 0; i < 4; i++) {
    const p = group(pushers);
    p.rotation.y = i * pi / 2;
    rod(p, v(0, 3.62, .501), v(0, 3.709, .501), .015, m.alloy);
    rod(p, v(0, 3.709, .501), v(0, 3.717, .501), .021, m.steel);
  }
  bake(pushers);
  return {
    probe, pushers,
    update(t, e, gap) {
      probe.position.y = 3.669 + (t >= e.undock ? 0 : Math.min(gap, .22));
      pushers.position.y = .006 + Math.min(gap, .064);
      const lock = smooth(t, e.dock, e.dock + .55) * (1 - smooth(t, e.undock - .5, e.undock));
      catches.forEach((dog, i) => { dog.position.z = (i ? 1 : -1) * (.046 + .022 * lock); });
    },
  };
}

function antennas(orbital, m, active) {
  const stations = [];
  for (const [az, reach] of [[pi, 1.28], [active ? 1.285 : -1.285, .822]]) {
    const root = group(orbital);
    root.rotation.y = az;
    const boom = group(root, 0, 1.912, 1.123);
    const arm = group(boom);
    for (const s of [-1, 1]) {
      rod(arm, v(.094 * s), v(.041 * s, reach), .016, m.steel);
      for (let i = 0; i < 3; i++) rod(arm, v(.078 * s, reach * i / 3),
        v(-.055 * s, reach * (i + 1) / 3), .009, m.tape);
    }
    rod(arm, v(-.104), v(.104), .04, m.alloy);
    const sensor = group(arm, 0, reach);
    rod(sensor, v(0, 0, -.065), v(0, 0, .046), .082, m.steel, .144, 20);
    rod(sensor, v(0, 0, .046), v(0, 0, .066), .144, m.ivory, .14, 20);
    rod(sensor, v(0, 0, .066), v(0, 0, .125), .027, m.graphite, .017);
    bake(arm);
    stations.push(boom);
  }
  return stations;
}

// Soyuz 4 is rotated by pi about Z in the docked frame. Local -X
// therefore faces the same transfer rail as +X on the passive craft.
function foldingRail(orbital, m) {
  const { x, z, radius, half } = entryRail;
  const hinge = inspect(orbital, "Soyuz 4 · Pivoting handrail",
    "EVA · Reconstructed hinge", "The first spacewalker turned a rail and used it to swing his feet inside. Its shape and travel are estimates.");
  hinge.position.set(-x, lockY, z);
  for (const sign of [-1, 1]) {
    const y = half * sign;
    rod(hinge, v(0, y - .032), v(0, y + .032), .033, m.steel);
    rod(hinge, v(0, y - .009), v(0, y + .009), .035, m.copper);
    rod(hinge, v(0, y, 0), v(-radius, y, 0), .017, m.alloy);
    rod(hinge, v(-radius, y - .017), v(-radius, y + .017), .026, m.steel);
    rod(hinge, v(-radius, y * .87), v(-radius, y * .78), .024, m.copper);
  }
  rod(hinge, v(-radius, -half), v(-radius, half), .021, m.ivory);
  bake(hinge);
  return hinge;
}

export function orbitalModule(parent, m, active) {
  const orbital = inspect(parent, active ? "Soyuz 4 · Orbital module" : "Soyuz 5 · Orbital module",
    "2.2 m diameter · 64 cm side hatch", "The orbital module doubles as an airlock. The docking port has no passage for the crew.");
  const body = group(orbital);
  lockShell(body, m);
  dockingRing(body, m, active);
  bake(body);
  const hatch = group(orbital, -.327, lockY, 1.001);
  hatch.name = "EVA hatch";
  rod(hatch, v(.327), v(.327, 0, .034), .322, m.graphite, .322, 48);
  rod(hatch, v(.327, 0, .034), v(.327, 0, .054), .302, m.textile, .3, 48);
  ring(hatch, .327, 0, .052, .26, .012, m.tape);
  for (const y of [-.17, .17]) plate(hatch, .29, y, .068, .533, .031, .029, m.alloy);
  plate(hatch, .327, 0, .081, .051, .386, .041, m.ivory);
  bake(hatch);
  const stations = antennas(orbital, m, active);
  const drive = active && dockingDrive(orbital, m);
  const rail = active && foldingRail(orbital, m);
  return {
    orbital, hatch, probe: drive?.probe, stations,
    update(t, e, range) {
      const open = smooth(t, e.eva - 3, e.eva);
      hatch.rotation.y = 1.72 * open * (1 - smooth(t, e.evaEnd - 3, e.evaEnd));
      for (const [i, station] of stations.entries()) {
        const deploy = active ? 1 : smooth(t, e.arrays + i, e.arrays + i + 3);
        station.rotation.x = lerp(pi, 1.71 - .59 * i, deploy);
      }
      if (drive) {
        drive.update(t, e, range);
        rail.rotation.y = railAngle(t, e);
      }
    },
  };
}

// Accordion hinges, modelled in absolute angles so the outboard leaf
// cannot accumulate a folded-panel offset on seeks or reverse playback.
function solarWing(service, m, side) {
  const wing = inspect(service, "Solar array", "Four hinged sections",
    "The arrays attach to the instrument module. Seeing one from the capsule after the release command alerted Volynov to the failure.");
  wing.rotation.y = side < 0 ? pi : 0;
  const panels = [], length = .75, hinge = .018;
  for (let i = 0; i < 4; i++) {
    const panel = group(wing);
    plate(panel, length / 2, 0, 0, length - .044, 2.29, .012, m.solar);
    for (const x of [hinge, length - hinge]) {
      plate(panel, x, 0, 0, .012, 2.32, .022, m.steel);
      for (const y of [-1.12, -.51, .51, 1.12])
        rod(panel, v(x, y - .047), v(x, y + .047), hinge, m.foil, hinge, 12);
    }
    for (let j = -2; j <= 2; j++) plate(panel, length / 2, .578 * j, 0, length - 2 * hinge, .009, .021, m.steel);
    bake(panel);
    panels.push(panel);
  }
  const whip = group(wing);
  rod(whip, v(), v(0, .167), .019, m.alloy, .015);
  rod(whip, v(0, .16), v(0, 2.045), .008, m.ivory, .003);
  plate(whip, 0, -.011, 0, .05, .073, .054, m.graphite);
  bake(whip);
  // The root axle travels outwards as the accordion deploys. A pair of
  // links keeps each end of the spindle attached to the radiator frame.
  const links = [-1, 1].map(sign => {
    const link = group(wing, 1.062, -2.15 + .45 * sign);
    rod(link, v(), v(1), .023, m.steel);
    return bake(link);
  });
  return {
    wing, panels,
    update(deploy) {
      const angle = pi / 2 * (1 - deploy);
      const z = Math.sin(angle) * length, dx = Math.cos(angle) * length;
      // The two hinge axes stay one barrel diameter apart as the
      // panel span projects outwards from the folded stack.
      const pitch = (length - 2 * hinge) * Math.cos(angle) + 2 * hinge;
      for (const [i, leaf] of panels.entries()) {
        const sign = i % 2 ? -1 : 1;
        leaf.position.set(1.119 + deploy * .041 + pitch * i, -2.15, sign * z / 2);
        leaf.rotation.y = sign * angle;
      }
      whip.position.set(1.119 + deploy * .041 + pitch * 3 + dx, -1.014, z / 2 + .027);
      whip.rotation.x = pi * (1 - deploy);
      const root = panels[0].position;
      for (const link of links) {
        link.rotation.y = -Math.atan2(root.z, root.x - link.position.x);
        link.scale.x = Math.hypot(root.x - link.position.x, root.z);
      }
    },
  };
}

// The truss clears the outer rim of the detachable shield. Alternating
// locks and spring plungers meet ten pads on the SA at this cutting plane.
const splitPlane = -.851;
function truss(body, pushers, m) {
  collar(body, -1.302, 1.002, .026, m.steel);
  collar(body, -1.205, .88, .012, m.copper);
  rod(body, v(0, -1.24), v(0, -1.226), .615, m.steel, .615, 48);
  for (const r of [.273, .514, .598]) collar(body, -1.226, r, .009, m.alloy);
  for (let i = 0; i < 10; i++) {
    const p = group(body);
    p.rotation.y = i * pi / 5;
    const tank = group(p, 0, -1.205, .756);
    part(tank, new T.SphereGeometry(.112, 16, 10), m.foil);
    ring(tank, 0, 0, 0, .113, .007, m.steel);
    wire(p, [[.098, -1.205, .756], [.162, -1.205, .756], [.178, -1.205, .847]], .011, m.alloy);
    // Two legs diverge towards adjacent feet on the PAO deck.
    for (const side of [-1, 1]) {
      rod(p, v(0, -.917, 1.143), v(.309 * side, -1.302, .951), .017, m.steel);
      rod(p, v(0, -.917, 1.143), v(.078 * side, -1.295, 1.003), .011, m.tape);
      if (i % 2) rod(p, v(.027 * side, -.901, 1.143), v(.027 * side, splitPlane, 1.143), .017, m.alloy);
    }
    rod(p, v(0, -1.013, 1.141), v(0, -.906, 1.143), .034, m.graphite, .046);
    collarAt(p, -.929, 1.143, .043, .006, m.copper);
    if (i % 2) continue;
    const spring = group(pushers);
    spring.rotation.y = p.rotation.y;
    rod(spring, v(0, -.98, 1.143), v(0, splitPlane - .012, 1.143), .021, m.alloy);
    rod(spring, v(0, splitPlane - .012, 1.143), v(0, splitPlane, 1.143), .037, m.steel);
  }
  bake(pushers);
}

function collarAt(parent, y, z, r, w, m) {
  ring(parent, 0, y, z, r, w, m).rotation.x = pi / 2;
}

export function serviceModule(parent, m, active) {
  const service = inspect(parent, active ? "Soyuz 4 · Instrument module" : "Soyuz 5 · Instrument module",
    "KTDU-35 · SKD and twin-chamber backup", "This module carries the propulsion system, batteries, radiators and solar panels.");
  const body = group(service);
  const pushers = group(service);
  truss(body, pushers, m);
  lathe(body, [[0, -3.474], [1.024, -3.474], [1.046, -3.26], [1.046, -1.408],
    [.94, -1.236], [0, -1.236]], m.textile);
  lathe(body, [[1.349, -3.82], [1.36, -3.76], [1.041, -3.244], [1.041, -3.218],
    [1.334, -3.759], [1.333, -3.82], [1.349, -3.82]], m.alloy);
  lathe(body, [[1.055, -3.22], [1.055, -1.973]], m.ivory);
  for (const y of [-3.222, -1.973, -1.502, -1.423]) collar(body, y, 1.05, .017, m.steel);
  for (let i = 1; i < 16; i++) collar(body, -3.221 + i * .078, 1.057, .005, m.tape);
  for (let i = 0; i < 24; i++) {
    const p = group(body);
    p.rotation.y = i * pi / 12;
    rod(p, v(0, -3.776, 1.35), v(0, -3.231, 1.046), .012, m.steel);
    if (i % 2 === 0) {
      rod(p, v(0, -3.219, 1.057), v(0, -1.948, 1.057), .012, m.steel);
      rod(p, v(0, -3.475, .88), v(0, -3.6, .88), .09, m.graphite, .08);
      wire(p, [[0, -3.57, .868], [0, -3.585, .716], [.233, -3.57, .613], [.322, -3.459, .47]], .013, m.copper);
    }
    if (i % 3 === 0) {
      // Two kinds of peroxide attitude jets around the radiator skirt.
      const block = group(p, 0, -3.529, 1.185);
      plate(block, 0, 0, 0, .155, .21, .093, m.graphite, .035);
      for (const s of [-1, 1]) {
        const r = s < 0 ? .043 : .026;
        const base = v(0, s * .053, .023), end = v(s * .079, s * .053, .095);
        rod(block, base, end, r * .45, m.steel, r, 14);
        rod(block, end, end.clone().add(v(s * .003, 0, .003)), .86 * r, m.graphite);
      }
    }
    if (i % 4 === 0) {
      rod(p, v(0, -3.47, .677), v(0, -3.654, .677), .021, m.steel, .048, 14);
      rod(p, v(0, -3.654, .677), v(0, -3.658, .677), .041, m.graphite);
    }
  }
  for (const side of [-1, 1]) {
    plate(body, side * 1.064, -2.169, 0, .129, 1.01, .061, m.graphite);
    plate(body, 0, -2.697, side * 1.084, .361, .638, .12, m.textile, .04);
    ring(body, 0, -2.606, side * 1.145, .122, .02, m.steel);
  }
  // Recessed engine deck, a central SKD nozzle and the smaller DKD pair.
  for (const x of [-.445, 0, .445]) {
    const pod = group(body, x, -3.473);
    const span = x ? .232 : .447, r = x ? .112 : .225;
    lathe(pod, [[r, -span], [.97 * r, -.78 * span], [.56 * r, -.32 * span],
      [.54 * r, 0], [.48 * r, 0], [.5 * r, -.32 * span], [.9 * r, -.78 * span],
      [.956 * r, -span], [r, -span]], m.copper);
    collar(pod, -span, r, .007, m.steel);
    for (let j = 0; j < 4; j++) collar(pod, -.045 * j, r * .561, .004, m.alloy);
    rod(pod, v(0, -.013), v(0, -.004), .5 * r, m.graphite, .5 * r, 24);
  }
  bake(body);
  const wings = [-1, 1].map(side => solarWing(service, m, side));
  return {
    service, wings, pushers,
    update(t, e) {
      // Match the travel of the departing module during the spring stroke.
      const age = Math.max(0, t - e.release);
      pushers.position.y = active ? 0 : Math.min(.058, (e.nose ? 2.46 : 1.21) * age ** 2 / .38);
      for (const [i, wing] of wings.entries()) {
        const start = e.arrays + .21 * i;
        wing.update(active ? 1 : smooth(t, start, start + 4.6));
      }
    },
  };
}

// Long flow-aligned streaks under finer cross-grain and pits. Close the
// azimuth seam and use the capsule profile's UV stations for the two rims.
function ablationMap() {
  const w = 1024, h = 512, pixels = new Uint8Array(4 * w * h);
  let seed = 19690118;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const field = new Float32Array(w * h);
  for (const [n, rows, strength] of [[14, 3, .36], [48, 7, .44], [150, 11, .24], [144, 67, .34], [331, 223, .22]]) {
    const grid = Float32Array.from({ length: n * (rows + 1) }, random);
    for (let y = 0; y < h; y++) {
      const b = rows * y / h, row = Math.floor(b);
      for (let x = 0; x < w; x++) {
        const a = n * x / w, col = Math.floor(a);
        const l = row * n + col, r = row * n + (col + 1) % n;
        const sample = lerp(lerp(grid[l], grid[r], a - col), lerp(grid[l + n], grid[r + n], a - col), b - row);
        field[y * w + x] += strength * (sample - .5);
      }
    }
  }
  for (let i = 0; i < field.length; i++) {
    const y = i / field.length;
    const edge = .26 * (1 - smooth(y, .07, .27)) + .22 * smooth(y, .84, .99);
    const u = smooth(.5 + field[i] + .18 * (random() - .5) - edge, .19, .97);
    pixels[4 * i] = 27 + 119 * u;
    pixels[4 * i + 1] = 28 + 97 * u;
    pixels[4 * i + 2] = 29 + 71 * u;
    pixels[4 * i + 3] = 255;
  }
  const map = new T.DataTexture(pixels, w, h);
  map.wrapS = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = 4;
  map.colorSpace = T.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

// The SA glass cloth, hatch and metalwork have separate thermal histories.
function reentrySkin(m) {
  const cloth = m.textile.clone();
  const burn = { value: 0 };
  cloth.customProgramCacheKey = () => "7K-OK ablation";
  cloth.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { burn, soot: { value: m.soot } });
    shader.fragmentShader = "uniform float burn; uniform sampler2D soot;\n" + shader.fragmentShader.replace(
      "#include <map_fragment>", `#include <map_fragment>
        vec3 residue = texture(soot, vNormalMapUv / vec2(4., 2.)).rgb;
        float weathering = smoothstep(0., 1., burn + burn * (1.-burn) * (.9 - 6. * residue.g));
        diffuseColor.rgb = mix(diffuseColor.rgb, residue, weathering);
      `);
  };
  return { cloth, burn };
}

// Lay the binding directly on the lathe stations. A spline interpolating
// these points can sink into the shell between stations, breaking the seam.
const shellProfile = [[.988, -.972], [1.079, -.894], [1.1, -.752], [1.091, -.41], [1.045, -.069],
  [.921, .476], [.812, .798], [.758, .888], [.631, .972], [.457, 1.013]];
function seamRibbon() {
  const stations = shellProfile.slice(2, 8).reverse();
  const geometry = new T.PlaneGeometry(1, 1, 4, stations.length - 1);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const [r, y] = stations[Math.floor(i / 5)];
    const u = uv.getX(i), crown = .003 * Math.sin(pi * u);
    position.setXYZ(i, (u - .5) * .018, y, r + .001 + crown);
    uv.setXY(i, (y + .752) / 1.64, u);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// Re-solidified material at the inner lip and flakes of ash shaken loose
// as the door swings down. The distribution is illustrative. Integrate
// linear drag analytically so a seek reproduces the same shower.
function entryResidue(capsule, m) {
  const lip = group(capsule);
  const shard = new T.DodecahedronGeometry(1, 0);
  for (let i = 0; i < 145; i++) {
    const a = i * 2.39996, r = .379 + .008 * Math.sin(23 * a);
    const bead = part(lip, shard, i % 5 ? m.steel : m.graphite);
    bead.position.set(r * Math.cos(a), .975 + .039 * Math.sin(11 * a), r * Math.sin(a));
    bead.scale.set(.017, .012 + .009 * Math.sin(a * 47), .012);
    bead.rotation.set(3 * a, a, 5 * a);
  }
  bake(lip);
  const ash = new T.InstancedMesh(new T.OctahedronGeometry(1),
    new T.MeshLambertMaterial({ color: 0x766963 }), 187);
  ash.frustumCulled = false;
  capsule.add(ash);
  const fleck = new T.Object3D();
  return (t, e) => {
    lip.visible = e.seal != null && t >= e.release;
    const age = t - e.land - 16.6;
    ash.visible = lip.visible && age > 0 && age < 5.6;
    if (!ash.visible) return;
    let n = 0;
    for (let i = 0; i < 187; i++) {
      const a = i * 2.39996, dt = age - 3.31 * (i / 187) ** 2;
      if (dt <= 0) break;
      const terminal = .75 + .42 * Math.sin(5 * a);
      const drag = (1 - Math.exp(-9.81 * dt / terminal)) * terminal / 9.81;
      const y = .968 - terminal * (dt - drag);
      if (y < 0) continue;
      const r = .371 - 1.86 * drag + .04 * Math.sin(a + dt * 9);
      fleck.position.set(r * Math.cos(a) - dt * .066, y, r * Math.sin(a));
      fleck.rotation.set(17 * dt + a, a - 4 * dt, 8 * dt);
      fleck.scale.set(.003 + .002 * Math.sin(a), .0006, .0026);
      fleck.updateMatrix();
      ash.setMatrixAt(n++, fleck.matrix);
    }
    ash.count = n;
    ash.instanceMatrix.needsUpdate = true;
  };
}

export function descentModule(parent, m, active, jets) {
  const capsule = inspect(parent, active ? "Soyuz 4 · Descent module" : "Soyuz 5 · Descent module",
    "2.16 m long · 2.2 m diameter", "Three seats sit above the broad heat shield. The narrow hatch at the opposite end leads to the orbital module.");
  const { cloth, burn } = reentrySkin(m);
  const enamel = m.ivory.clone(), hatchMetal = m.alloy.clone(), seal = m.graphite.clone();
  const fastener = m.steel.clone(), seam = seamRibbon();
  fastener.color.setHex(0x474849);
  fastener.roughness = .53;
  const body = group(capsule);
  lathe(body, shellProfile, cloth);
  lathe(body, [[.57, .983], [.515, 1.041], [.474, 1.067], [.384, 1.067], [.384, .926]], hatchMetal);
  collar(body, 1.058, .485, .011, seal);
  collar(body, 1.063, .443, .015, seal);
  collar(body, .961, .643, .009, m.tape);
  collar(body, -.732, 1.096, .008, m.tape);
  for (let i = 0; i < 10; i++) {
    const pad = group(body);
    pad.rotation.y = i * pi / 5;
    plate(pad, 0, -.807, 1.111, .114, .088, .131, fastener, .011);
    for (const side of [-1, 1]) {
      rod(pad, v(side * .032, -.807, 1.171), v(side * .032, -.807, 1.183), .013, enamel, .013, 6);
    }
    plate(pad, 0, -.8, 1.184, .025, .067, .01, hatchMetal);
  }
  for (let i = 0; i < 32; i++) {
    const a = 2 * pi * i / 32;
    const x = .457 * Math.sin(a), z = .457 * Math.cos(a);
    rod(body, v(x, 1.063, z), v(x, 1.079, z), .009, m.steel, .009, 6);
  }
  for (let i = 0; i < 12; i++) {
    const p = group(body);
    p.rotation.y = (i + .5) * pi / 6;
    part(p, seam, m.tape);
    if (!(i % 2)) continue;
    const port = group(p, 0, -.513, 1.096);
    rod(port, v(0, 0, -.031), v(0, 0, .018), .086, enamel, .078, 24);
    rod(port, v(0, 0, .018), v(0, 0, .022), .049, m.graphite, .056, 16);
    ring(port, 0, 0, .022, .057, .006, m.alloy);
  }
  for (const side of [-1, 1]) {
    panes(body, { ...m, ivory: enamel }, .277, .966, side * 1.47, .237);
    // The two saddles flank the opening. The central crew couch and its
    // harness are visible through the inward-opening lid after recovery.
    plate(body, .416 * side, .444, -.218, .22, .18, .352, m.graphite, .035);
    wire(body, [[side * .125, -.24, -.287], [side * .14, -.104, -.126],
      [side * .073, -.051, .017], [side * .181, -.207, .201]], .026, m.ivory);
  }
  plate(body, 0, -.285, -.05, .473, .221, .804, m.tape, .108);
  plate(body, 0, -.118, -.373, .292, .156, .177, m.graphite, .067);
  plate(body, 0, -.073, .033, .17, .052, .088, m.steel);
  // Bridle eyes at the four suspension roots.
  for (const x of [-.383, .383]) for (const z of [-.716, .716]) {
    const eye = group(body, x, .801, z);
    eye.rotation.y = Math.atan2(x, z);
    plate(eye, 0, -.014, -.006, .104, .064, .067, hatchMetal, .014);
    ring(eye, 0, .018, .006, .038, .011, fastener);
  }
  // Oval covers for the main and reserve parachute containers.
  const covers = [-1, 1].map(side => {
    const panel = group(capsule, 0, .526, side * .899);
    panel.rotation.x = side > 0 ? -.348 : pi + .348;
    const well = group(body, 0, .526, side * .899);
    well.rotation.x = panel.rotation.x;
    well.scale.set(side > 0 ? 1 : .87, .83, 1);
    rod(well, v(0, 0, -.087), v(0, 0, .014), .376, m.graphite, .367, 48);
    ring(well, 0, 0, .017, .353, .021, hatchMetal);
    ring(well, 0, 0, .014, .298, .009, m.steel);
    for (let i = 0; i < 8; i++) {
      const clip = group(well);
      clip.rotation.z = i * pi / 4;
      plate(clip, 0, .382, -.004, .056, .048, .076, fastener, .007);
      rod(clip, v(0, .382, .031), v(0, .382, .046), .012, enamel, .012, 6);
    }
    const shell = group(panel);
    shell.scale.set(side > 0 ? 1 : .87, .83, 1);
    rod(shell, v(0, 0, .015), v(0, 0, .03), .332, m.graphite, .332, 48);
    rod(shell, v(0, 0, .03), v(0, 0, .04), .326, cloth, .326, 48);
    for (const y of [-.119, .119]) plate(shell, 0, y, .045, .578, .023, .012, m.tape);
    rod(shell, v(0, 0, .039), v(0, 0, .056), .044, hatchMetal, .037, 16);
    return bake(panel);
  });
  const residue = !active && entryResidue(capsule, m);
  // A continuous liner closes the gap between the metal throat and
  // the inner cabin. Leave the entire central opening clear.
  lathe(body, [[.385, .967], [.385, .922], [.413, .904], [.566, .896], [.706, .803]], m.graphite);
  for (const r of [.419, .49, .559]) collar(body, .894, r, .011, m.steel);
  const hatch = group(capsule, -.402, 1.065);
  hatch.name = "Entry hatch";
  rod(hatch, v(.402, -.061), v(.402, .006), .39, m.graphite, .391, 64);
  rod(hatch, v(.402, .006), v(.402, .012), .375, hatchMetal, .369, 64);
  const cover = group(hatch, .402);
  for (const x of [.146, .241, .356]) collar(cover, .009, x, .005, seal);
  rod(cover, v(0, .009), v(0, .013), .122, seal, .119, 36);
  collar(cover, .01, .108, .004, hatchMetal);
  for (let i = 0; i < 6; i++) {
    const yoke = group(cover);
    yoke.rotation.y = i * pi / 3;
    plate(yoke, 0, -.074, .212, .031, .039, .292, m.steel);
    plate(yoke, 0, -.088, .31, .064, .023, .091, m.graphite, .006);
    for (const z of [.202, .31]) {
      rod(yoke, v(0, -.108, z), v(0, -.091, z), .011, m.alloy, .012, 6);
      rod(yoke, v(0, .011, z), v(0, .014, z), .017, seal, .017, 12);
      rod(yoke, v(0, .014, z), v(0, .015, z), .01, m.steel, .01, 6);
    }
  }
  collar(cover, -.109, .206, .019, m.ivory);
  rod(cover, v(0, -.054), v(0, -.123), .072, m.alloy, .063, 16);
  bake(hatch);
  const handle = group(hatch, .402);
  rod(handle, v(-.135, -.129), v(.135, -.129), .017, m.copper);
  for (const sign of [-1, 1]) {
    rod(handle, v(sign * .07, -.129), v(sign * .141, -.129), .019, m.graphite);
    for (let i = 0; i < 6; i++) {
      const x = sign * (.079 + i * .011);
      rod(handle, v(x, -.129), v(x + sign * .003, -.129), .021, m.steel);
    }
  }
  bake(handle);
  // The four DMPs sit inside the concavity beneath the removable shield.
  lathe(body, [[0, -.954], [.89, -.954], [1.04, -.924], [1.068, -.89]], m.graphite);
  for (const r of [.129, .444, .931]) collar(body, -.952, r, .013, m.alloy);
  rod(body, v(0, -.954), v(0, -.986), .108, fastener, .101, 24);
  collar(body, -.986, .09, .007, m.steel);
  rod(body, v(0, -.986), v(0, -.989), .082, m.glass, .082, 24);
  const brakes = [];
  for (let i = 0; i < 4; i++) {
    const mount = group(body);
    mount.rotation.y = i * pi / 2;
    for (const s of [-1, 1]) {
      const support = group(mount);
      support.rotation.y = .369 * s;
      rod(support, v(0, -.963, .146), v(0, -.963, .924), .022, m.steel);
    }
    const motor = group(mount, 0, 0, .709);
    lathe(motor, [[.11, -.99], [.121, -.999], [.159, -.999], [.172, -.953],
      [.116, -.953], [.116, -.963], [.085, -.965], [.11, -.99]], m.alloy);
    rod(motor, v(0, -.953), v(0, -.966), .092, m.graphite, .093, 26);
    collar(motor, -.995, .126, .005, m.copper);
    for (let j = 0; j < 8; j++) {
      const a = j * pi / 4;
      const x = .145 * Math.sin(a), z = .145 * Math.cos(a);
      rod(motor, v(x, -.997, z), v(x, -1, z), .009, m.graphite, .009, 6);
    }
    const harness = group(mount);
    harness.rotation.y = pi / 4;
    plate(harness, 0, -.971, .659, .233, .038, .288, hatchMetal, .012);
    for (const s of [-1, 1]) {
      wire(harness, [[s * .051, -.977, .548], [s * .051, -.978, .395],
        [s * .118, -.981, .32], [s * .144, -.976, .139]], .009, m.copper);
      rod(harness, v(s * .059, -.988, .651), v(s * .059, -.996, .651), .042, m.graphite, .042, 10);
    }
    if (!active) brakes.push(jets.jet(capsule, .709 * Math.sin(i * pi / 2), -1, .709 * Math.cos(i * pi / 2),
      .113, i + 181, { fringe: v(1, .41, .13), brightness: 3.5 }));
  }
  bake(body);
  const shield = inspect(parent, "Heat shield", "Jettisoned under the main parachute",
    "The ablative shield must drop away to expose the four soft-landing motors.");
  const tile = m.graphite.clone();
  tile.color.setHex(0xb8a997);
  tile.map = m.soot;
  tile.normalMap = m.textile.normalMap;
  tile.normalScale.setScalar(.081);
  lathe(shield, [[0, -1.08], [.508, -1.076], [.911, -1.044], [1.032, -1.01],
    [1.081, -.925], [1.078, -.896], [1.056, -.921], [.934, -1.019], [0, -1.017]], tile);
  collar(shield, -.938, 1.072, .008, m.steel);
  for (const r of [.151, .512, .881]) collar(shield, -1.077 + .004 * r + Math.max(0, r - .508) * .083, r, .003, m.graphite);
  collar(shield, -1.012, .886, .006, m.copper);
  for (let i = 0; i < 12; i++) {
    const rib = group(shield);
    rib.rotation.y = i * pi / 6;
    rod(rib, v(0, -1.012, .19), v(0, -1.012, .873), .004, m.alloy);
    rod(rib, v(0, -1.06, .618), v(0, -1.069, .618), .021, fastener, .018, 8);
  }
  bake(shield);
  return {
    capsule, shield, hatch, covers,
    update(t, e, heat, engines) {
      const hotFace = e.seal == null ? 0 : smooth(t, e.nose, e.seal) * (1 - smooth(t, e.release, e.release + 17));
      burn.value = smooth(t, e.entry, e.peak);
      enamel.color.copy(m.ivory.color).lerp(m.graphite.color, .78 * burn.value);
      seal.emissive.setRGB(1.98, .22, .029).multiplyScalar(hotFace);
      hatchMetal.emissive.setRGB(.95, .198, .05).multiplyScalar(.6 * hotFace);
      hatchMetal.color.copy(m.alloy.color).lerp(m.graphite.color, (e.seal == null ? .34 : .8) * burn.value);
      tile.emissive.setRGB(.8, .15, .026).multiplyScalar(heat);
      const open = smooth(t, e.land + 16, e.land + 20);
      handle.rotation.y = 1.45 * smooth(t, e.land + 14.53, e.land + 15.93);
      hatch.rotation.z = -1.509 * open;
      if (residue) residue(t, e);
      const lid = covers[1], age = Math.max(0, t - e.drogue);
      lid.visible = age < 6;
      // Leave on the tangent plus the outward ejection impulse. Remove
      // the SA spin from the lid's path while the capsule turns beneath it.
      const turn = e.twist ? pi * age : 0;
      lid.position.set(.899 * turn, .526 + 3.4 * age + 5 * age ** 2, .899 + 7 * age)
        .applyAxisAngle(v(0, 1), -turn);
      lid.rotation.x = -.348 + 2.36 * age;
      brakes.forEach((brake, i) => brake(engines.soft[i], 2.4, .35));
    },
  };
}
