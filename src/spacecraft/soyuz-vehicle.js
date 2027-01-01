import * as T from "three";
import { bake, group, part, plate, ring, rod, v, wire } from "./griffin-hardware.js";
import { hardwareDetail } from "./hardware-detail.js";
import { launchNoise } from "./launch-clouds.js";
import { createJets } from "./engine-jets.js";
import { r7Hardware } from "./sputnik-vehicle.js";
import { collar, identify, lathe, travel } from "./vostok-spacecraft.js";
import { events as e } from "./soyuz-events.mjs";
import { cabin, payloadBase as payload, soyuzPower } from "./soyuz-power.mjs";
import { buildSoyuz } from "./soyuz-spacecraft.js";

const pi = Math.PI;
const { smoothstep: smooth } = T.MathUtils;

// Metres above the RD-108 exit plane. The quoted length of Block I
// excludes the payload adapter. See docs/soyuz-launch.md.
const base = 28.465, tankTop = base + 6.745;
const seat = v(0, 19.741, 1.585);
const vent = t => t - e.free;
const sides = [-1, 1];

// The core, then the three skirt panels, stop accelerating with Block I.
// Integrate the vacuum rocket equation over the short interval they remain
// in the scene. The stage burns through half the ignition ramp before
// separation. Masses in tonnes, effective exhaust velocity in m/s.
const exhaust = 326 * 9.80665;
const flow = 30.38 / 326;
const reserve = (25.45 + 6.585) / flow - (e.core - e.third) / 2;
function opening(age, delay = 0) {
  const t = Math.min(age, 24), duration = reserve - delay;
  return exhaust * (t + (duration - t) * Math.log1p(-t / duration));
}

function controlsAt(t) {
  const pitch = .055 * smooth(t, e.pitch, e.pitch + 4) * (1 - smooth(t, e.pitch + 4, 42));
  return { pitch, side: pitch, yaw: 0, vernier: 1 - smooth(t, e.split, e.links) };
}

// The core takes the open lattice and the exhaust deflector with it.
function lattice(body, m) {
  lathe(body, [[1.29, 26.02], [1.315, 27.08], [1.315, 27.19], [1.18, 27.19],
    [.33, 27.42], [0, 27.42]], m.enamel);
  lathe(body, [[1.15, 27.203], [.28, 27.47], [.10, 27.49], [0, 27.49]], m.graphite);
  for (const y of [26.05, 26.82, 27.09, 27.17, base - .022])
    collar(body, y, y < 26.5 ? 1.29 : 1.315, .021, m.steel);
  const node = (a, h) => v(1.315 * Math.sin(a), h, 1.315 * Math.cos(a));
  for (let i = 0; i < 12; i++) {
    const angle = i * pi / 6;
    const apex = node(angle, base - .042);
    const frame = group(body);
    frame.rotation.y = angle;
    plate(frame, 0, base - .037, 1.315, .182, .074, .109, m.alloy, .013);
    plate(frame, 0, 27.16, 1.315, .084, .21, .049, m.alloy);
    for (const s of sides) {
      const foot = node(angle + s * pi / 12, 27.18);
      rod(body, foot, apex, .039, m.steel);
      rod(body, foot, foot.clone().lerp(apex, .115), .046, m.alloy);
      rod(frame, v(s * .069, base - .05, 1.35), v(s * .069, base - .05, 1.38), .019, m.graphite, .019, 6);
    }
    plate(frame, 0, 26.52, 1.308, .286, .427, .036, m.alloy, .016);
    plate(frame, 0, 26.52, 1.331, .236, .384, .022, m.enamel, .009);
  }
}

// Four fixed chambers, each with a ribbed copper liner, cooling jacket
// and feed pipes. The smaller steering nozzles use turbine exhaust.
function rd0110(parent, m, jet) {
  const engine = identify(group(parent), "RD-0110", "11D55 · 298 kN in vacuum",
    "Four main chambers light through the open truss before the core falls away. Four smaller nozzles steer Block I.");
  const nozzle = group(engine);
  lathe(nozzle, [[.409, 0], [.365, .19], [.222, .59], [.105, .804],
    [.126, .865], [.136, 1.23], [0, 1.23]], m.alloy);
  lathe(nozzle, [[.093, .805], [.21, .589], [.353, .19], [.396, 0], [.409, 0]], m.copper);
  rod(nozzle, v(0, .8), v(0, .81), .099, m.graphite);
  for (const [y, r] of [[.009, .407], [.042, .399], [.183, .367], [.585, .225], [.82, .111], [.89, .129], [1.13, .138]])
    collar(nozzle, y, r, .009, m.steel);
  for (let i = 0; i < 24; ++i) {
    const feed = group(nozzle);
    feed.rotation.y = pi * i / 12;
    rod(feed, v(0, .06, .396), v(0, .18, .367), .005, m.steel, .005, 5);
    rod(feed, v(0, .19, .365), v(0, .59, .222), .005, m.steel, .005, 5);
    if (i % 6 === 0)
      wire(feed, [[0, .02, .399], [0, .08, .423], [0, .55, .272], [0, .87, .201],
        [0, 1.05, .203], [0, 1.12, .126]], .017, m.copper);
  }
  const main = [], steering = [];
  for (let i = 0; i < 4; ++i) {
    const a = pi * (.25 + i / 2);
    const bell = i ? nozzle.clone() : nozzle;
    engine.add(bell);
    bell.position.set(.637 * Math.sin(a), base + .087, .637 * Math.cos(a));
    const { x, y, z } = bell.position;
    main.push(jet(parent, x, y, z, .396, 65 + i, { r7: true, flare: .19 }));
    const p = group(engine);
    p.rotation.y = i * pi / 2;
    for (const s of sides) {
      rod(p, v(.456 * s, 29.53, .456), v(.284 * s, 29.86, .925), .027, m.steel);
      wire(p, [[0, 29.59, .9], [.114 * s, 29.6, .93], [.383 * s, 29.58, .81],
        [.46 * s, 29.58, .56]], .044, m.alloy);
    }
    rod(p, v(0, 29.1, 1.054), v(0, 29.59, .9), .055, m.steel);
    rod(p, v(0, 29.54, .904), v(0, 29.78, .904), .088, m.copper);
    const mount = group(parent);
    mount.rotation.y = p.rotation.y;
    const vernier = group(mount);
    vernier.name = "RD-0110 · Steering nozzle";
    // A swivel joint admits the gas-generator exhaust. Each nozzle turns
    // about one radial axis. The two opposed pairs have orthogonal axes.
    rod(p, v(0, 29.133, .956), v(0, 29.133, 1.146), .063, m.copper, .063, 20);
    for (const s of sides) {
      rod(p, v(.092 * s, 29.292, 1), v(.051 * s, 29.135, 1.04), .018, m.steel);
      rod(p, v(0, 29.133, 1.04), v(.084 * s, 29.133, 1.04), .047, m.steel);
    }
    vernier.pivot = v(0, 29.133, 1.052);
    const cone = group(vernier, 0, 28.634, 1.08);
    cone.rotation.x = -.057;
    lathe(cone, [[.038, .5], [.119, 0], [.128, 0], [.046, .5]], m.alloy);
    for (const y of [.01, .06, .38, .47]) collar(cone, y, .128 - .164 * y, .006, m.steel);
    rod(cone, v(0, .488), v(0, .49), .041, m.graphite);
    bake(vernier);
    const fire = jet(vernier, 0, 28.633, 1.08, .119, 70 + i,
      { fringe: v(.51, .72, 1), brightness: .9 }, v(0, -1, .057).normalize());
    steering.push({ vernier, fire });
  }
  bake(engine);
  const light = new T.PointLight(0xffb173, 0, 10);
  light.position.y = 28.05;
  parent.add(light);
  return (t, power, gap) => {
    // The pitch programme shallows from 74° to 90° from vertical.
    // Illustrative tangential deflections ease the turn at either end.
    const control = .035 * power * (1 - smooth(t, e.core + 2, e.core + 10)
      - smooth(t, e.thirdCut - 12, e.thirdCut - 4));
    for (const fire of main) fire(power, 24, .28, 1.14 + gap);
    for (const [i, { vernier, fire }] of steering.entries()) {
      vernier.rotation.z = i === 1 ? control : i === 3 ? -control : 0;
      fire(power, 4.3, .17, 1.14 + gap);
    }
    light.intensity = 24 * power;
  };
}

// Kamanin records a replacement electrical instrument with only three
// of its four mounting bolts fitted. The intertank avionics compartment
// is an illustrative location. The actual unit and hatch are unknown.
function instrumentBay(upper, body, m) {
  const y = 32.945;
  // Leave four of the barrel's 80 angular spans open behind the frame.
  rod(body, v(0, 32.41), v(0, y - .325), 1.33, m.enamel, 1.33, 80);
  part(body, new T.CylinderGeometry(1.33, 1.33, .65, 76, 1, true, pi / 20, 1.9 * pi), m.enamel, 0, y);
  part(body, new T.CylinderGeometry(1.33, 1.33, tankTop - y - .325, 80, 1, true), m.enamel, 0, (tankTop + y + .325) / 2);
  const rim = group(body, 0, y);
  const lid = group(upper, -.207, y, 1.366);
  lid.name = "Block I · Access cover";
  plate(lid, .207, 0, 0, .399, .638, .029, m.enamel, .014);
  for (const s of sides) {
    plate(rim, .203 * s, 0, 1.277, .044, .715, .15, m.alloy, .005);
    plate(rim, 0, .326 * s, 1.277, .363, .063, .15, m.alloy, .005);
    plate(rim, .178 * s, 0, 1.344, .013, .604, .013, m.graphite);
    plate(rim, 0, .294 * s, 1.344, .343, .015, .013, m.graphite);
    for (const dy of [-.275, -.091, .091, .275]) {
      const x = .207 + s * .172;
      rod(lid, v(x, dy, .01), v(x, dy, .027), .014, m.steel, .014, 6);
    }
    rod(rim, v(-.207, .2 * s - .05, 1.366), v(-.207, .2 * s + .05, 1.366), .021, m.steel);
    plate(rim, -.207, .2 * s, 1.35, .032, .09, .038, m.graphite);
  }
  bake(lid);

  const bay = identify(group(upper, 0, y, 1.285), "Electrical instrument",
    "Three bolts fitted · Reconstructed",
    "Viktor Aleshin secured three bolts before his hands froze. The instrument, bay and position of the empty hole are illustrative.");
  const finish = m.enamel.clone();
  finish.color.set(0x518785);
  const brass = m.copper.clone();
  brass.color.set(0xe5b35e);
  const socket = m.graphite.clone();
  socket.color.set(0x10171b);
  socket.metalness = .05;
  plate(bay, 0, 0, -.136, .412, .662, .025, m.graphite);
  // Four bored mounting lugs. Leave the fourth socket recessed and
  // dark so the missing head can be distinguished without a label.
  const flange = new T.Shape();
  flange.moveTo(-.139, -.158);
  flange.lineTo(.139, -.158);
  flange.lineTo(.139, .158);
  flange.lineTo(-.139, .158);
  flange.closePath();
  for (const x of [-.11, .11]) for (const h of [-.128, .128]) {
    const bore = new T.Path();
    bore.absarc(x, h, .012, 0, 2 * pi, true);
    flange.holes.push(bore);
    ring(bay, x, h, -.008, .017, .005, brass);
    rod(bay, v(x, h, -.123), v(x, h, -.026), .021, socket);
    if (x > 0 && h < 0) continue;
    rod(bay, v(x, h, -.008), v(x, h, .006), .02, m.ivory, .02, 6);
    rod(bay, v(x, h, .006), v(x, h, .009), .02, m.steel, .016, 6);
  }
  part(bay, new T.ExtrudeGeometry(flange, { depth: .018, bevelEnabled: false }), finish, 0, 0, -.028);
  plate(bay, 0, 0, -.071, .275, .313, .089, finish, .011);
  plate(bay, 0, 0, -.001, .167, .261, .022, finish, .01);
  for (let i = 0; i < 7; ++i)
    plate(bay, 0, .105 - i * .014, .013, .141, .007, .013, finish, .003);
  // Cable plugs, retaining collars and strain relief on the harnesses.
  for (const s of sides) {
    const x = s * .041;
    for (const [z, r, mat] of [[.01, .029, brass], [.018, .023, m.steel], [.026, .019, m.alloy], [.034, .014, socket]])
      rod(bay, v(x, -.069, z), v(x, -.069, z + .008), r, mat, r, 18);
    for (const z of [.017, .022, .027]) ring(bay, x, -.069, z, .023, .0013, m.steel, 24);
    wire(bay, [[x, -.069, .042], [x, -.086, .057], [x, -.147, .042], [x, -.2, -.006],
      [.13 * s, -.225, -.061], [.16 * s, -.29, -.071]], .011, socket);
    plate(bay, .151 * s, 0, -.095, .025, .567, .052, m.alloy);
    for (let i = 0; i < 4; ++i) {
      const a = s * (.047 + .014 * i);
      wire(bay, [[a, .143, -.055], [a, .189, -.039], [.14 * s, .23 + .014 * i, -.075],
        [.16 * s, .28, -.067]], .005, [m.copper, m.ivory, socket, brass][i]);
    }
    plate(bay, .151 * s, .271, -.046, .05, .026, .035, m.steel, .004);
  }
  bake(bay);
  return (t, planned) => {
    const open = planned ? 0 : smooth(t, e.fault - 9, e.fault - 4) * (1 - smooth(t, e.fault + 156, e.fault + 161));
    lid.rotation.y = -1.84 * open;
    bay.visible = open > 0;
  };
}

function blockI(upper, m, jet) {
  const body = group(upper);
  lathe(body, [[0, 29.74], [1.234, 29.74], [1.26, 29.924],
    [1.33, 29.924], [1.33, 30.01]], m.graphite);
  rod(body, v(0, 30.01), v(0, 32.41), 1.33, m.frost, 1.33, 80);
  const access = instrumentBay(upper, body, m);
  for (const y of [29.98, 30.11, 30.63, 31.83, 32.41, 32.49, 33.47, 34.88, tankTop])
    collar(body, y, 1.33, .016, m.steel);
  // A flared adapter carries both the capsule stack and the two fairings.
  // Leave a real recess for the spacecraft's engine below the flange.
  lathe(body, [[1.33, tankTop], [1.49, 35.85], [1.49, payload], [1.244, payload],
    [1.244, 35.90], [1.18, tankTop], [0, tankTop]], m.alloy);
  lathe(body, [[1.12, tankTop + .01], [.76, 35.53], [.22, 35.66], [0, 35.66]], m.enamel);
  collar(body, 35.85, 1.49, .015, m.steel);
  for (let i = 0; i < 48; ++i) {
    const p = group(body);
    p.rotation.y = i * pi / 24;
    rod(p, v(0, tankTop, 1.33), v(0, 35.85, 1.49), .018, m.steel, .018, 6);
    rod(p, v(0, 35.942, 1.486), v(0, 35.942, 1.508), .016, m.graphite, .016, 6);
    if (i % 4 === 0) {
      plate(p, 0, 36.032, 1.2, .14, .122, .154, m.steel, .008);
      rod(p, v(0, tankTop + .01, 1.157), v(0, 35.994, 1.194), .044, m.graphite);
    }
    if (i && i % 8 === 0) {
      plate(p, 0, 32.945, 1.33, .45, .715, .049, m.alloy, .024);
      plate(p, 0, 32.945, 1.366, .399, .638, .029, m.enamel, .014);
      for (const x of [-.172, .172])
        for (const y of [32.67, 32.854, 33.036, 33.22]) rod(p, v(x, y, 1.375), v(x, y, 1.393), .014, m.steel, .014, 6);
    }
    if (i % 16 === 0) {
      plate(p, 0, 29.974, 1.355, .216, .08, .165, m.alloy, .009);
      rod(p, v(0, 29.944, 1.383), v(0, 30.203, 1.383), .047, m.steel);
      for (const s of sides) {
        const lock = group(p);
        lock.rotation.y = s * .768;
        plate(lock, 0, 29.992, 1.36, .171, .116, .153, m.alloy, .01);
        rod(lock, v(0, 29.978, 1.394), v(0, 29.978, 1.458), .031, m.copper, .031, 12);
      }
    }
    if (i % 12 === 2) {
      wire(p, [[0, 30.13, 1.29], [0, 30.23, 1.387], [0, 32.6, 1.387],
        [0, 33.95, 1.377], [0, 34.28, 1.31]], .045, m.alloy);
      for (let y = 30.3; y < 34; y += .465)
        plate(p, 0, y, 1.384, .146, .048, .125, m.steel);
    }
  }
  // A separate cover between two avionics bays reaches the LOX
  // pressurisation valve. The fasteners follow its circular flange.
  const valve = group(body);
  valve.rotation.y = pi / 6;
  rod(valve, v(0, 32.74, 1.30), v(0, 32.74, 1.363), .226, m.alloy, .226, 36);
  rod(valve, v(0, 32.74, 1.362), v(0, 32.74, 1.382), .175, m.graphite, .175, 32);
  for (let i = 0; i < 12; ++i) {
    const x = .2 * Math.sin(i * pi / 6), y = 32.74 + .2 * Math.cos(i * pi / 6);
    rod(valve, v(x, y, 1.36), v(x, y, 1.376), .012, m.steel, .012, 6);
  }
  bake(body);
  const engines = rd0110(upper, m, jet);
  return (t, power, gap, planned) => {
    access(t, planned);
    engines(t, power, gap);
  };
}

// Three 120° leaves retained by pairs of locks until after hot staging.
function apron(parent, m) {
  const panel = identify(group(parent), "Block I · Aft skirt", "One of three panels",
    "Spring pushers drive the three aft panels away after the truss and core have cleared the engine.");
  const width = pi / 3 - .0006;
  const skin = m.enamel.clone();
  skin.side = T.DoubleSide;
  lathe(panel, [[1.33, base], [1.33, 29.924]], skin, -width, 2 * width);
  for (const y of [base + .023, 29.79, 29.907])
    lathe(panel, [[1.296, y - .017], [1.343, y - .017], [1.343, y + .017], [1.296, y + .017]],
      m.steel, -width, 2 * width);
  for (let i = -4; i <= 4; ++i) {
    const rib = group(panel);
    rib.rotation.y = i * .256;
    plate(rib, 0, 29.2, 1.31, .035, 1.41, .049, m.alloy);
    if (Math.abs(i) === 3) {
      plate(rib, 0, 29.824, 1.343, .17, .17, .064, m.graphite);
      rod(rib, v(0, 29.828, 1.34), v(0, 29.828, 1.412), .042, m.steel, .042, 12);
    }
  }
  // The axial pusher bears against the fixed stage flange. Opposed
  // plungers at the seams then drive the neighbouring panels apart.
  rod(panel, v(0, 29.817, 1.383), v(0, 29.924, 1.383), .036, m.steel, .036, 16);
  for (const y of [29.745, 29.818])
    plate(panel, 0, y, 1.356, .132, .057, .126, m.alloy, .007);
  for (const s of sides) {
    const seam = group(panel);
    seam.rotation.y = s * width;
    for (const y of [28.731, 29.594]) {
      plate(seam, -.129 * s, y, 1.341, .138, .102, .09, m.steel, .009);
      rod(seam, v(-.172 * s, y, 1.379), v(-.061 * s, y, 1.379), .041, m.alloy);
      rod(seam, v(-.061 * s, y, 1.379), v(0, y, 1.379), .024, m.copper);
    }
  }
  bake(panel);
  panel.pivot = v(0, 29.19, 1.11);
  return panel;
}

// The grid stabilisers are folded against the shroud throughout a
// successful ascent. Use actual cells so their shadows open at a grazing angle.
function gridFin(body, m, angle) {
  const fin = group(body);
  fin.rotation.y = angle;
  const frame = group(fin, 0, 39.79, 1.565);
  const w = .78, h = 1.66;
  for (const side of sides) {
    plate(frame, side * w / 2, 0, 0, .035, h + .043, .13, m.steel);
    plate(frame, 0, side * h / 2, 0, w - .035, .043, .123, m.alloy);
    plate(frame, side * .263, -.768, -.056, .13, .19, .117, m.alloy, .014);
    rod(frame, v(side * .173, -.774), v(side * .349, -.774), .061, m.copper);
  }
  // Recess the transverse web behind the vertical blades at each crossing.
  for (let i = 1; i < 7; i++) plate(frame, i * w / 7 - w / 2, 0, 0, .011, h - .043, .1, m.alloy);
  for (let i = 1; i < 15; i++) plate(frame, 0, i * h / 15 - h / 2, 0, w - .035, .011, .084, m.alloy);
}

function shroud(stack, m, front) {
  const half = identify(group(stack), front ? "Fairing · Hatch side" : "Fairing · Back",
    "7K-OK shroud · 3 m diameter",
    "The transverse joint allowed the rescue system to lift the crew clear of the service module. In normal flight both full-length shells fall away.");
  const body = group(half);
  const from = -pi / 2 + .0004, arc = -2 * from;
  const white = m.ivory.clone();
  white.side = T.DoubleSide;
  lathe(body, [[1.5, payload], [1.5, 42.24], [1.415, 42.48],
    [.586, 43.82], [.55, 44.02], [.455, 44.1], [0, 44.1]], white, from, arc);
  for (const y of [payload + .031, 36.43, 38.80, 38.88, 41.04, 42.218]) {
    lathe(body, [[1.461, y - .017], [1.508, y - .017], [1.508, y + .017], [1.461, y + .017]],
      y === 38.80 ? m.graphite : m.alloy, from, arc);
  }
  for (let i = -6; i <= 6; i++) {
    const p = group(body);
    p.rotation.y = i * .2585;
    rod(p, v(0, payload + .01, 1.474), v(0, 42.22, 1.474), .016, m.steel);
    rod(p, v(0, 42.216, 1.474), v(0, 42.464, 1.39), .014, m.steel);
    rod(p, v(0, 42.464, 1.39), v(0, 43.78, .58), .013, m.steel);
    if (Math.abs(i) === 6) {
      plate(p, 0, 39.16, 1.507, .044, 6.117, .031, m.alloy);
      for (let y = 36.18; y < 42.21; y += .223)
        rod(p, v(0, y, 1.52), v(0, y, 1.544), .014, m.graphite, .014, 6);
    } else if (Math.abs(i) === 4 || Math.abs(i) === 1) {
      for (const y of [36.88, 38.15]) {
        plate(p, 0, y, 1.506, .278, .399, .043, m.alloy, .021);
        plate(p, 0, y, 1.531, .229, .341, .017, m.ivory, .008);
      }
      rod(p, v(0, 42.57, 1.29), v(0, 42.21, 1.578), .083, m.alloy, .095, 18);
      rod(p, v(0, 42.21, 1.578), v(0, 42.202, 1.584), .078, m.graphite, .078, 18);
    }
  }
  for (const s of sides) gridFin(body, m, s * pi / 4);
  if (front) {
    // Crew access cover and hinges follow the cylindrical shell.
    const panel = (width, h, r, mat) =>
      part(body, new T.CylinderGeometry(r, r, h, 40, 1, true, -width / 2, width), mat, 0, 41.775);
    panel(.602, .916, 1.515, m.graphite);
    panel(.586, .89, 1.522, m.ivory);
    for (const s of sides) {
      const lock = group(body);
      lock.rotation.y = .292 * s;
      for (const y of [41.61, 42.13]) plate(lock, 0, y, 1.52, .115, .15, .053, m.steel, .015);
    }
  }
  bake(body);
  body.rotation.y = front ? 0 : pi;
  half.pivot = v(0, payload, front ? 1.5 : -1.5);
  return half;
}

// Both branches have a normal jettison. Only the small separation
// motor fires. The abort motor and four attitude rockets remain cold.
function sas(parent, m, jet) {
  const tower = identify(group(parent), "SAS escape tower", "Emergency rescue system",
    "The crew never needs the main rescue motor. At the end of its watch a separate motor pulls the tower clear.");
  const body = group(tower);
  lathe(body, [[0, 44.1], [.455, 44.1], [.398, 44.31], [.328, 44.36], [.328, 46.99],
    [.296, 47.06], [.296, 48.35], [.153, 48.74], [.037, 48.94], [0, 49.012]], m.ivory);
  for (const [y, r] of [[44.126, .447], [44.289, .404], [44.5, .328], [45.11, .328],
    [45.18, .328], [46.69, .328], [46.94, .328], [47.11, .296], [47.68, .296], [48.32, .296]])
    collar(body, y, r, .019, m.alloy);
  const release = [];
  for (let i = 0; i < 8; ++i) {
    const mount = group(body);
    const angle = i * pi / 4;
    mount.rotation.y = angle;
    rod(mount, v(0, 44.15, .444), v(0, 44.68, .322), .029, m.steel);
    rod(mount, v(0, 44.505, .586), v(0, 44.894, .288), .147, m.alloy, .073, 20);
    rod(mount, v(0, 44.495, .593), v(0, 44.506, .585), .138, m.graphite, .138, 20);
    plate(mount, 0, 46.114, .327, .044, 1.744, .022, m.steel);
    if (i % 2) {
      rod(mount, v(0, 47.324, .469), v(0, 47.426, .255), .079, m.alloy, .059, 18);
      rod(mount, v(0, 47.318, .481), v(0, 47.324, .469), .068, m.graphite);
    } else {
      rod(mount, v(0, 47.712, .566), v(0, 47.99, .271), .102, m.steel, .045, 20);
      rod(mount, v(0, 47.705, .573), v(0, 47.712, .566), .091, m.graphite, .091, 20);
      const socket = group(tower);
      socket.rotation.y = angle;
      release.push(jet(socket, 0, 47.705, .573, .091, 80 + i, {
        fringe: v(1, .42, .19), brightness: 2.2,
      }, v(0, -.94, 1).normalize()));
    }
  }
  bake(body);
  tower.pivot = v(0, 46, 0);
  return { tower, update(t) {
    const age = t - e.escape, d = travel(age, .58);
    tower.visible = age < 9;
    tower.position.set(0, 54 * d, -5.8 * d);
    tower.rotation.x = -.27 * d;
    const thrust = smooth(age, 0, .04) * (1 - smooth(age, .51, .61));
    for (const nozzle of release) nozzle(thrust, 4.6, .185);
  } };
}

export function createSoyuzVehicle(parent, turbulence = { value: launchNoise() }) {
  const core = identify(group(parent), "Block A", "11A511 · 28.465 m with truss",
    "The central RD-108 lights on the ground and keeps firing long after the four strap-ons release.");
  const { boosters, collars, separate, fire, m } = r7Hardware(parent, turbulence, {
    core, seat, span: 10.303, serial: "Я15000-011", adapter: lattice,
    jointTime: () => e.free, unlock: e.links + .1, vent,
    engineOptions: { vent, controlsAt, sideJets: [[-.47, .922], [.47, .922]] },
    makeBooster(mount, name) {
      return identify(group(mount), "Block " + name, "Strap-on · 19.825 m",
        "After the lower struts unlock, the tail swings out around a ball joint. Oxygen venting pushes the nose away from the core.");
    },
  });
  const jets = createJets(turbulence);
  const upper = identify(group(parent), "Block I", "Third stage · 6.745 m plus adapter",
    "Kerosene sits above the frosted oxygen tank. The flared forward ring carries the shroud and the spacecraft.");
  const third = blockI(upper, m, jets.jet);
  const skirts = [0, 1, 2].map(i => {
    const mount = group(upper);
    mount.rotation.y = 2 * pi * i / 3;
    return apron(mount, m);
  });
  const fairings = [shroud(parent, m, true), shroud(parent, m, false)];
  const escape = sas(parent, m, jets.jet);
  const ship = buildSoyuz(parent, m, jets, cabin);
  core.pivot = v(0, 14);
  upper.pivot = v(0, 32.1);
  parent.traverse(hardwareDetail(turbulence));
  parent.traverse(node => {
    if (node.userData.inspection) node.userData.inspection.article = "Soyuz 5";
  });

  function update(t, context = {}) {
    const { e: times = e, engines = soyuzPower(t, times), altitude = 0, planned = times.fault == null } = context;
    jets.setTime(t, altitude);
    fire(t, altitude, 0, engines);
    for (const collar of collars) collar.position.z = -.044 * smooth(t, e.links, e.links + .1);
    for (const booster of boosters) booster.visible = t < e.free + 48;
    if (boosters[0].visible) separate(t);
    escape.update(t);
    const elapsed = Math.max(t - e.fairing, 0), push = travel(elapsed, .22);
    fairings.forEach((half, i) => {
      const sign = i ? -1 : 1;
      half.visible = elapsed < 18;
      half.position.set(0, 2.4 * push - 7 * elapsed ** 2, sign * 4.1 * push);
      half.rotation.x = sign * .65 * push;
    });
    const coast = Math.max(0, t - e.core), gap = opening(coast);
    core.visible = coast < 24;
    core.position.set(0, -gap, .073 * travel(coast, .43));
    core.rotation.z = .014 * travel(coast, .75);
    third(t, engines.rd0110[0], gap, planned);
    const age = Math.max(0, t - e.skirt), slip = travel(age - .04, .12);
    const drop = opening(age, e.skirt - e.core) + 1.2 * travel(age, .075);
    for (const panel of skirts) {
      panel.visible = age < 15;
      panel.position.set(0, -drop, 3.42 * slip);
      panel.rotation.x = -.67 * slip;
    }
    const drift = travel(t - e.deploy, .22);
    upper.visible = drift < 90;
    upper.position.set(.018 * drift, -1.64 * drift, 0);
    upper.rotation.x = .022 * drift;
    ship.update(t, { ...context, engines, altitude });
  }
  update(e.pad, { e });
  return { ...ship, core, boosters, upper, fairings, skirts, tower: escape.tower, update };
}
