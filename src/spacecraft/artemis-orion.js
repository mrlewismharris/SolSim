import * as T from "three";
import { heatShield } from "./artemis-shield.js";
import { artemisBurns } from "./artemis-power.mjs";
import { artemis2Burns } from "./artemis2-power.mjs";
import { antennas, crewHardware, tileRadius } from "./artemis2-cabin.js";
import { bake, group, part, plate, rod, v, wire } from "./griffin-hardware.js";
import { assembly, band, bell, coast, lathe, mark, radial } from "./artemis-hardware.js";

const pi = Math.PI;
const { smoothstep: smooth } = T.MathUtils;
const signs = [-1, 1];
const hot = { fringe: [1, .45, .23], brightness: 1.45, flare: .36 };

function shroud(root, m, jet, crewed) {
  const panels = [];
  radial(root, 3, p => {
    const panel = assembly(p, "Service module fairing", "Orion · One of three panels",
      "The three panels protected the folded arrays and helped carry the crew module during ascent.");
    panel.pivot = v(0, 80.955, 2.14);
    panels.push(panel);
    const arc = pi / 3;
    lathe(panel, [[2.51, 79], [2.6, 79], [2.6, 82.91], [2.51, 82.91], [2.51, 79]],
      m.white, -arc, 2 * arc);
    for (const y of [79.1, 80.25, 81.42, 82.81])
      band(panel, y, 2.501, .079, m.alloy, -arc, 2 * arc);
    radial(panel, 1, p => plate(p, 0, 80.955, 2.555, .03, 3.9, .092, m.nozzle), arc);
    mark(panel, "insignia", 0, 81.42, 2.611, 2.12, 2.12);
    mark(panel, "esa", 0, 80.04, 2.611, 1.68, .55);
    // Frangible seams, two spring seats per panel and internal stringers.
    for (const sign of signs) {
      const rail = group(panel);
      rail.rotation.y = sign * .63;
      plate(rail, 0, 80.95, 2.511, .053, 3.86, .023, m.offWhite);
      rod(rail, v(0, 82.28, 2.498), v(0, 82.28, 2.54), .117, m.steel);
      rod(rail, v(0, 82.28, 2.493), v(0, 82.28, 2.5), .068, m.copper);
    }
    bake(panel);
  });
  const tower = assembly(root, "Launch abort system", "Orion · Jettison motor",
    crewed ? "The abort system could pull the crew clear in an emergency. Only the jettison motor needed to fire on this flight." :
      "Only the jettison motor was live for this uncrewed test. It pulled the tower and protective cover away from the capsule.");
  tower.pivot = v(0, 90, 0);
  const body = group(tower);
  // Seat the lip on the edge of the fairing. The bevel leaves only
  // a line of contact between the two independently moving parts.
  lathe(body, [[2.545, 82.922], [2.6, 82.91], [2.59, 84.35], [1.78, 86.32],
    [.73, 88.04], [.48, 88.43], [.48, 97.07], [.32, 97.75], [.043, 98.15], [0, 98.15]], m.white);
  for (const s of signs) {
    mark(body, "flag", pi * s / 2, 85.23, 2.24, 1.26, .72, .148);
    mark(body, "UNITED STATES", pi * s / 2, 85.86, 1.98, 2.54, .29, .059);
  }
  // No flat disc behind the departing ogive. A lip and internal
  // stiffeners frame the exposed cavity in the underside view.
  lathe(body, [[2.545, 82.922], [2.545, 84.34], [1.74, 86.3],
    [.675, 88.02], [0, 88.02]], m.offWhite);
  radial(body, 18, p => {
    plate(p, 0, 83.55, 2.551, .05, 1.25, .029, m.alloy);
    rod(p, v(0, 84.36, 2.546), v(0, 86.31, 1.748), .023, m.alloy);
  });
  const jets = [];
  radial(body, 4, (p, i) => {
    for (const y of [92.58, 94.95]) {
      const size = y > 94 ? .15 : .233;
      rod(p, v(0, y, .88), v(0, y + .52, .39), size, m.nozzle, .09);
      rod(p, v(0, y - .012, .893), v(0, y, .88), size * .89, m.shadow);
    }
    const socket = group(tower);
    socket.rotation.y = p.rotation.y;
    jets.push(jet(socket, 0, 94.95, .88, .148, i, hot, v(0, -.75, .66).normalize()));
  });
  radial(body, 8, p => rod(p, v(0, 96.68, .56), v(0, 96.77, .31), .085, m.nozzle, .04));
  for (const y of [88.59, 89.32, 93.23, 94.35, 95.61, 96.97]) band(body, y, .492, .089, m.steel);
  bake(body);
  return ({ t, e }) => {
    const dt = Math.min(12, t - e.escape);
    const lift = coast(dt, 1.2);
    tower.visible = dt < 12;
    // The ogive must clear the capsule before lateral motion builds.
    const tip = coast(dt - .54, .66);
    tower.position.set(5.4 * tip, 39 * lift, 0);
    tower.rotation.z = -.25 * tip;
    for (const fire of jets)
      fire(smooth(dt, 0, .06) * (1 - smooth(dt, 1.04, 1.2)), 6.4, .18);
    for (const [i, panel] of panels.entries()) {
      const age = Math.min(18, t - e.fairing);
      const out = coast(age, .17);
      panel.visible = age < 18;
      // First move radially clear of the adapter lip before tumbling
      // into the wake of the accelerating upper stack.
      panel.position.set(0, -6.8 * Math.max(0, age - .215) ** 2, (5.8 + .1 * i) * out);
      panel.rotation.x = .91 * coast(age - .19, .12);
    }
  };
}

const length = 2.16, hub = 2.061, boom = .94, wingY = 81.1;
// Offset each hinge to the closing face. Alternating the knuckles
// leaves room for the ribs and cells when the panels fold flush.
const knuckles = [.035, -.035, .026];
const stackDepth = 2 * knuckles.reduce((d, a) => d + Math.abs(a), 0);
const yAxis = v(0, 1, 0), zAxis = v(0, 0, 1);

// All three hinges unfold as a concertina. The outer gimbal then tracks
// the Sun. Feathering before OMS ignition limits exhaust impingement.
function wingAngles({ t, e, sunLocal, artemis2 }, i) {
  const u = (t - e.arrays) / (e.deployed - e.arrays);
  const opening = smooth(u, i * .035, .73 + i * .035);
  const fold = (1 - opening) * pi / 2;
  let tilt = 0;
  for (const { bank, start: a, end: b } of artemis2 ? artemis2Burns : artemisBurns)
    if (bank === "oms" && t >= a - 135 && t <= b + 135)
      tilt = T.MathUtils.degToRad(25) * smooth(t, a - 135, a) * (1 - smooth(t, b, b + 135));
  const sun = sunLocal?.clone().applyAxisAngle(yAxis, -i * pi / 2).applyAxisAngle(zAxis, -tilt);
  // IAC-18 B3.1.2, p. 4. Unfold at the locked roll angle, then
  // rotate towards the tail, with wing 1 held for photography. Limit
  // off-axis tracking to the tail hemisphere. The positive denominator
  // avoids a 360° flip if the Sun passes behind the wing during a slew.
  const trim = i && sun ? Math.atan2(-sun.z, Math.max(-sun.y, .12)) : 0;
  // On the crewed flight keep the opposite tip camera clear of the
  // backsheets for the upper-stage burns and separation, then resume
  // Sun tracking on that wing. Both lenses use the physical hinges.
  const aft = artemis2 && i === 2;
  const drive = (pi + trim) * (aft ? smooth(t, e.detach + 30, e.detach + 215) : smooth(u, .835, 1));
  return { fold, tilt, drive };
}

// The +X camera looks back from the rear face, clear of the ribs.
// Its boresight can see the capsule even with the wing pitched forward.
export function artemisWingView(flight, i = 0) {
  const up = v(0, 1, 0);
  const target = v(0, 83.52, 0);
  return { up, target, eye: artemisWing(flight, i) };
}

export function artemisWing(flight, i = 0) {
  const { fold, tilt, drive } = wingAngles(flight, i);
  // The entrance pupil sits just ahead of the inboard lens. The last
  // panel is still rotated through fold when its offset is applied.
  const eye = v(-.164, -.114, 0).applyAxisAngle(zAxis, fold);
  const span = (boom + 3 * length) * Math.cos(fold) + stackDepth * Math.sin(fold);
  return v(span, (length - boom) * Math.sin(fold), 0).add(eye)
    .applyAxisAngle(v(1, 0, 0), drive).applyAxisAngle(zAxis, tilt)
    .add(v(hub, wingY, 0)).applyAxisAngle(yAxis, i * pi / 2);
}

// Leave the ends that butt against other rails open to avoid duplicate
// faces at every corner and rib junction. Cap the exposed edges below.
function rail(parent, x, y, z, span, height, width, material, crosswise = false) {
  const bar = group(parent, x, y, z);
  if (crosswise) bar.rotation.y = pi / 2;
  for (const s of signs) {
    part(bar, new T.PlaneGeometry(span, height), material, 0, 0, s * width / 2)
      .rotation.y = s < 0 ? pi : 0;
    part(bar, new T.PlaneGeometry(span, width), material, 0, s * height / 2)
      .rotation.x = -s * pi / 2;
  }
}

// One skin per side, with open bays between the rear stiffeners.
function solarPanel(parent, m) {
  const leaf = group(parent, length / 2);
  const rim = .03, w = length - .04 - 2 * rim, h = 1.88 - 2 * rim;
  const depth = .039;
  for (const s of signs) {
    plate(leaf, s * (w + rim) / 2, 0, 0, rim, depth, h + 2 * rim, m.alloy);
    rail(leaf, 0, 0, s * (h + rim) / 2, w, depth, rim, m.alloy);
  }
  part(leaf, new T.PlaneGeometry(w, h), m.cells, 0, depth / 2).rotation.x = -pi / 2;

  const rib = .03, width = .045;
  const rows = [-.77, .77];
  for (const z of rows)
    plate(leaf, 0, -.0255, z, w, .012, width, m.alloy);
  for (let i = -2; i <= 2; i++) for (const s of signs)
    part(leaf, new T.PlaneGeometry(rib, .01), m.alloy, i * .488, -.0245, s * h / 2)
      .rotation.y = s < 0 ? pi : 0;
  let bottom = -h / 2;
  for (const top of [...rows.map(z => z - width / 2), h / 2]) {
    const z = (top + bottom) / 2, height = top - bottom;
    let left = -w / 2;
    for (let i = -2; i <= 3; i++) {
      const x = i * .488;
      const right = i === 3 ? w / 2 : x - rib / 2;
      const bay = new T.PlaneGeometry(right - left, height);
      part(leaf, bay, m.backing, (left + right) / 2, -depth / 2, z).rotation.x = pi / 2;
      if (i < 3) rail(leaf, x, -.0245, z, height, .01, rib, m.alloy, true);
      left = x + rib / 2;
    }
    bottom = top + width;
  }
}

function solarArray(parent, m, i) {
  const wing = assembly(parent, "Solar array wing", "European Service Module · Three panels",
    "The four wings power Orion. A camera near each tip can look back at the capsule or out into space.");
  wing.rotation.y = i * pi / 2;
  const tilt = group(wing, hub, wingY);
  const drive = group(tilt);
  const hinges = [];
  const arm = group(drive);
  for (const s of signs)
    rod(arm, v(0, 0, 0), v(boom, 0, s * .67), .03, m.alloy);
  rod(arm, v(0, 0, -.21), v(0, 0, .21), .046, m.steel);
  rod(wing, v(1.976, wingY, 0), v(hub, wingY, 0), .075, m.nozzle, .046);
  bake(arm);
  let mount = arm;
  for (let j = 0; j < 3; j++) {
    const offset = knuckles[j];
    const hinge = group(mount, j ? length : boom, offset);
    const hardware = group(hinge, 0, -offset);
    hardware.name = "Wing panel " + (j + 1);
    solarPanel(hardware, m);
    for (const s of signs)
      rod(hardware, v(0, offset, s * .64), v(0, offset, s * .81), .022, m.alloy);
    if (j === 2) {
      plate(hardware, length - .074, -.091, 0, .127, .146, .21, m.white, .011);
      rod(hardware, v(length - .132, -.114, 0), v(length - .151, -.114, 0), .043, m.nozzle);
      rod(hardware, v(length - .152, -.114, 0), v(length - .155, -.114, 0), .036, m.lens);
    }
    bake(hardware);
    hinges.push(hinge);
    mount = hardware;
  }
  return flight => {
    const angles = wingAngles(flight, i);
    tilt.rotation.z = angles.tilt;
    drive.rotation.x = angles.drive;
    arm.rotation.z = -angles.fold;
    hinges[0].rotation.z = 2 * angles.fold;
    hinges[1].rotation.z = -2 * angles.fold;
    hinges[2].rotation.z = 2 * angles.fold;
  };
}

function serviceModule(root, m, jet, crewed) {
  const service = assembly(root, "European Service Module", "ESA · Propulsion and power",
    "A former Space Shuttle engine, eight auxiliaries and 24 small control thrusters manoeuvred Orion. The module separated before entry.");
  service.pivot = v(0, 81, 0);
  if (crewed) antennas(service, m, false);
  const body = group(service);
  bell(body, m, 78.6, .58, 1.08, 6);
  // Each finish owns a section of the shell. The former foil strip
  // crossed the sloping shoulder and vanished into the white cone.
  lathe(body, [[0, 79.69], [.34, 79.68]], m.white);
  lathe(body, [[.34, 79.68], [1.76, 79.68]], m.foil);
  lathe(body, [[1.76, 79.68], [1.77, 79.69], [1.8, 79.79], [1.945, 79.79], [2, 79.95], [2, 79.97]], m.white);
  for (const [y, r] of [[80, 2], [82.35, 2], [83.33, 2.39]])
    lathe(body, [[r, y - .03], [r + .013, y - .024], [r + .013, y + .024], [r, y + .03]], m.steel);
  band(body, 81.175, 2, 2.29, m.white);
  band(body, 82.4375, 2, .115, m.white);
  lathe(body, [[2, 82.495], [2.1, 82.51], [2.2925, 82.615]], m.foil);
  lathe(body, [[2.2925, 82.615], [2.39, 82.65], [2.39, 83.3]], m.white);
  lathe(body, [[2.39, 83.36], [2.39, 83.41], [2.12, 83.73], [2.01, 83.71],
    [2.01, 83.33], [1.65, 83.33], [1.62, 83.37]], m.white);
  // Four hard points meet the tilted bolt heads. Keep the
  // surrounding cone below the Avcoat and leave a recess at each pin.
  lathe(body, [[1.62, 83.37], [1.58, 83.34], [.14, 83.34], [0, 83.33]], m.silver);
  radial(body, 12, p => {
    plate(p, 0, 83.375, 1.34, .26, .054, .34, m.nozzle, .018);
    plate(p, 0, 83.404, 1.34, .215, .015, .27, m.foil);
    rod(p, v(0, 83.34, .21), v(0, 83.34, 1.15), .021, m.alloy);
  });
  radial(body, 4, p => {
    const pin = group(p, 0, 0, 1.86);
    lathe(pin, [[.123, 83.33], [.093, 83.62], [.091, 83.62]], m.steel);
    lathe(pin, [[.091, 83.62], [.091, 83.66], [0, 83.66]], m.copper);
    const seat = group(p, 0, 83.5 + .065 * 1.86 ** 2, 1.86);
    seat.rotation.x = -.237;
    lathe(seat, [[.059, -.1], [.047, -.017], [.041, -.024], [0, -.024]], m.steel);
  });
  for (const s of signs) {
    mark(body, "NASA", s * pi / 2, 83, 2.399, 2.05, .55);
    mark(body, "esa", s === 1 ? 0 : pi, 83, 2.399, 1.57, .53);
  }
  const aux = [];
  radial(body, 8, (p, i) => {
    const nozzle = group(p, 0, 0, 1.41);
    bell(nozzle, m, 79.16, .134, .55, 2);
    const theta = p.rotation.y;
    aux.push(jet(service, Math.sin(theta) * 1.41, 79.16, Math.cos(theta) * 1.41, .132, i, hot));
    wire(p, [[.2, 79.7, .45], [.26, 79.51, .97], [.14, 79.57, 1.41]], .033, m.copper);
  }, pi / 8);
  radial(body, 32, p => {
    plate(p, 0, 81.195, 2.003, .03, 2.25, .015, m.steel);
    plate(p, 0, 79.97, 1.969, .15, .18, .095, m.silver);
  });
  // Six pods of four (ESA, How to fly Orion: propulsion). Two banks
  // flank the two lateral faces. Keep all the pods between the stowed
  // arrays. Four axial outlets stand in for the translation commands.
  const rcs = [], braking = [];
  for (const [i, angle] of [35, 145, 215, 325, 55, 235].entries()) {
    const pod = group(service);
    pod.name = "RCS pod";
    pod.rotation.y = T.MathUtils.degToRad(angle);
    const block = group(pod);
    plate(block, 0, 80.61, 2, .47, .41, .21, m.foil, .021);
    for (let k = 0; k < 4; k++) {
      const x = k % 2 ? .108 : -.108, y = k < 2 ? 80.52 : 80.699;
      const axis = !k && i < 4;
      const reverse = crewed && k === 2 && i < 4;
      const a = axis ? v(x, 80.48, 2.115) : v(x, y, 2.093);
      const b = axis ? v(x, 80.31, 2.14) : reverse ? v(x, 80.895, 2.185) : v(x * 1.21, y, 2.24);
      const direction = b.clone().sub(a).normalize();
      const outlet = group(block, b.x, b.y, b.z);
      outlet.quaternion.setFromUnitVectors(yAxis, direction);
      lathe(outlet, [[.039, -a.distanceTo(b)], [.071, 0], [.062, 0]], m.nozzle, 0, 2 * pi, 10);
      lathe(outlet, [[.062, 0], [.054, -.018], [0, -.018]], m.shadow, 0, 2 * pi, 10);
      if (axis || reverse)
        (reverse ? braking : rcs).push(jet(pod, b.x, b.y, b.z, .062, i, hot, direction));
    }
    bake(block);
  }
  bake(body);
  const electronics = assembly(service, "Power distribution", "ESM · Reconstructed access area",
    "Internal latching current limiters protect power circuits. This exterior area represents the subsystem. The position of the affected switch is unknown.");
  electronics.rotation.y = pi / 4;
  plate(electronics, 0, 81.8, 2.005, .77, .82, .067, m.steel, .026);
  plate(electronics, 0, 81.8, 2.05, .702, .75, .053, m.offWhite, .018);
  for (let i = 0; i < 7; i++)
    plate(electronics, .023, 81.64 + i * .058, 2.08, .45, .022, .024, m.alloy);
  for (const s of signs) for (const h of signs)
    rod(electronics, v(s * .28, 81.8 + h * .31, 2.07), v(s * .28, 81.8 + h * .31, 2.09), .024, m.nozzle);
  bake(electronics);
  const wings = [0, 1, 2, 3].map(i => solarArray(service, m, i));
  const oms = jet(service, 0, 78.6, 0, .58, 0, hot);
  return flight => {
    const { e, t, engines } = flight;
    const drift = coast(Math.min(135, t - e.sm), .36);
    service.visible = drift < 134;
    service.position.set(0, -1.38 * drift, .16 * drift);
    service.rotation.z = .024 * coast(drift - 2, 1);
    for (const orient of wings) orient(flight);
    // At both close stops and during automated retreat the crew
    // module faces the stage. Exhaust toward the nose brakes Orion.
    const reverse = crewed && t >= e.approach && t < e.uss;
    rcs.forEach((fire, i) => fire(reverse ? 0 : engines.orionRcs[i], 2.4, .25));
    braking.forEach((fire, i) => fire(reverse ? engines.orionRcs[i] : 0, 2.4, .25));
    oms(engines.oms[0], 16.6, .43);
    aux.forEach((fire, i) => fire(engines.aux[i], 3.6, .32));
  };
}

function capsule(root, m, turbulence, jet, crewed) {
  const capsule = assembly(root, "Orion crew module", crewed ? "Integrity · Artemis II" : "Artemis I · Uncrewed test flight",
    crewed ? "Reid Wiseman, Victor Glover, Christina Koch and Jeremy Hansen rode Integrity around the Moon and back to Earth." :
      "Orion carried instruments and three mannequins on its first trip around the Moon. Only the crew module returned to Earth.");
  const body = group(capsule);
  const shield = heatShield(capsule, m, turbulence, crewed);
  // Terminate the backshell at the two trim rings. The conical skin,
  // shield and trim share vertices instead of crossing one another.
  const base = 84.0685, crown = 86.382;
  const hardware = crewed && crewHardware(capsule, m, jet, base, crown);
  if (!crewed) lathe(body, [[tileRadius(base), base], [tileRadius(crown), crown]], m.tiles);
  lathe(body, [[2.515, 83.9835], [2.515, 84.03], [tileRadius(base), base]], m.steel);
  lathe(body, [[tileRadius(crown), crown], [1.25, 86.39], [1.232, 86.45], [1.21, 86.445]], m.alloy);
  lathe(body, [[1.21, 86.445], [.61, 86.45], [.59, 86.66], [0, 86.66]], m.nozzle);
  radial(body, 12, p => {
    if (!crewed) rod(p, v(0, 84.23, 2.37), v(0, 84.31, 2.365), .083, m.shadow, .064);
    plate(p, 0, 86.48, .88, .34, .135, .47, m.foil, .025);
  });
  const hatch = group(body, 0, 85.14, 1.907);
  hatch.rotation.x = -.487;
  plate(hatch, 0, 0, -.052, 1.23, 1.54, .146, m.black, .063);
  plate(hatch, 0, 0, .016, 1.18, 1.48, .053, m.steel, .024);
  plate(hatch, 0, .15, .054, .46, .46, .044, m.nozzle, .021);
  plate(hatch, 0, .15, .079, .386, .386, .023, m.lens);
  const paint = (name, angle, y, width, height) =>
    mark(body, name, angle, y, tileRadius(y) + .011, width, height, tileRadius(y - height / 2) - tileRadius(y));
  for (const s of signs) {
    paint("insignia", s * pi / 2, 85.01, .97, .92);
    // The port flag sits between the insignia and the window frame.
    paint("flag", s * pi / 2 + .51, 84.81, 1.016, .52);
    for (const [a, y] of [[.62, 85.28], [2.68, 85.74]]) {
      const frame = group(body);
      frame.rotation.y = s * a;
      const glass = group(frame, 0, y, 2.5 - (y - 84.02) * .53);
      glass.rotation.x = -.487;
      plate(glass, 0, 0, 0, .568, .52, .065, m.black, .031);
      plate(glass, 0, 0, .037, .48, .41, .025, m.alloy);
      plate(glass, 0, 0, .058, .443, .37, .022, m.lens);
    }
  }
  bake(body);
  return flight => {
    const { e, t } = flight;
    if (crewed) hardware(flight);
    m.tiles.color.setScalar(1 - .6 * smooth(t, e.entry, e.cover));
    return shield(flight);
  };
}

export function orion(root, m, jets, turbulence, crewed) {
  const launchCover = shroud(root, m, jets.jet, crewed);
  const service = serviceModule(root, m, jets.jet, crewed);
  const crew = capsule(root, m, turbulence, jets.jet, crewed);
  return flight => {
    launchCover(flight);
    service(flight);
    return crew(flight);
  };
}
