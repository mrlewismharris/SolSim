import * as T from "three";
import { bake, group, part, plate, rod, ring, v, wire } from "./griffin-hardware.js";
import { launchNoise } from "./launch-clouds.js";
import { hardwareDetail } from "./hardware-detail.js";
import { createJets } from "./engine-jets.js";
import { r7Hardware } from "./sputnik-vehicle.js";
import { events as e } from "./vostok-events.mjs";
import { sideSteering, vostokPower } from "./vostok-power.mjs";
import { buildVostok, identify, lathe, collar, travel } from "./vostok-spacecraft.js";

const pi = Math.PI;
const { smoothstep: smooth, degToRad } = T.MathUtils;
const jointTime = i => i % 2 ? e.free : e.joints;
const vent = (t, i) => t - jointTime(i);
const seat = v(0, 19.741, 1.585);

// Range report, pp. 63–64. Excursions are peak values. The phase and
// ramps into and out of each measured oscillation band are reconstructed.
function controlsAt(t) {
  const wave = (from, to, hz, amplitude) =>
    degToRad(amplitude) * Math.sin(2 * pi * hz * (t - from))
    * smooth(t, from, from + .25) * (1 - smooth(t, to - .25, to));
  return {
    pitch: wave(85, 110, 1.2, 2.5) + wave(160, 185, 1.4, 3)
      + wave(246, 256, 1.4, 3) + wave(270, e.cutoff, 1.4, 3),
    yaw: wave(270, e.cutoff, .9, 1.5),
    sideBlock: [0, wave(42, 68, 2, 3) + wave(100, 109, 1.3, 3), 0, 0],
    vernier: sideSteering(t),
  };
}

// The 1.286 m open truss lets the single chamber of Block E start
// while the two stages are still attached. Datum is the R-7 nozzle lip.
function interstage(body, m) {
  rod(body, v(0, 26.02), v(0, 27.42), 1.29, m.enamel, 1.18, 72);
  rod(body, v(0, 27.42), v(0, 27.464), 1.18, m.alloy, 1.18, 72);
  rod(body, v(0, 27.464), v(0, 27.67), 1.04, m.graphite, .36, 72);
  for (const [y, r] of [[26.05, 1.29], [26.26, 1.27], [27.43, 1.18], [28.72, 1.18]])
    collar(body, y, r, .027, m.steel);
  const node = (a, y) => v(1.18 * Math.sin(a), y, 1.18 * Math.cos(a));
  for (let i = 0; i < 12; i++) {
    const a = i * pi / 6, p = group(body);
    p.rotation.y = a;
    const apex = node(a, 28.72);
    for (const side of [-1, 1]) {
      const foot = node(a + side * pi / 12, 27.45);
      rod(body, foot, apex, .034, m.alloy);
      rod(body, foot.clone().lerp(apex, .05), foot.clone().lerp(apex, .15), .041, m.steel);
      rod(p, v(side * .125, 26.08, 1.28), v(0, 27.41, 1.18), .032, m.alloy);
    }
    plate(p, 0, 28.72, 1.18, .17, .06, .096, m.graphite, .01);
    plate(p, 0, 26.69, 1.235, .34, .8, .052, m.alloy, .02).rotation.x = -.078;
    plate(p, 0, 26.7, 1.264, .285, .705, .022, m.enamel, .01).rotation.x = -.078;
  }
}

// Block E's aft shield, vents, propellant plumbing, recessed payload seat
// and turbine exhaust steering jets. Four small jets share the turbopump.
function blockE(upper, m, jet) {
  const body = group(upper);
  lathe(body, [[1.17, 28.75], [1.2, 28.83], [1.22, 29.08], [1.22, 30.35],
    [1.288, 30.45], [1.288, 31.73], [1.20, 31.73], [1.20, 31.67],
    [.34, 30.62], [0, 30.62]], m.enamel);
  rod(body, v(0, 28.75), v(0, 28.79), 1.17, m.graphite, 1.17, 80);
  for (const [y, r] of [[28.78, 1.17], [29.09, 1.219], [29.15, 1.219], [29.8, 1.22],
    [30.32, 1.22], [30.45, 1.288], [30.52, 1.288], [31.68, 1.288]])
    collar(body, y, r, .017, m.steel);
  const bell = identify(group(upper), "RD-0109", "Block E · 54.5 kN",
    "One combustion chamber propelled the third stage. Four smaller nozzles used turbine exhaust for steering.");
  lathe(bell, [[.384, 28.32], [.309, 28.52], [.164, 28.74], [.146, 28.74],
    [.296, 28.52], [.368, 28.32], [.384, 28.32]], m.copper);
  for (let i = 0; i < 8; i++) collar(bell, 28.33 + .025 * i, .38 - i * .0093, .005, m.steel);
  for (let i = 0; i < 40; i++) {
    const foot = group(bell);
    foot.rotation.y = i * pi / 20;
    rod(foot, v(0, 28.33, .379), v(0, 28.7, .192), .005, m.steel);
  }
  bake(bell);
  const main = jet(bell, 0, 28.32, 0, .368, 66, { r7: true, flare: .22 });
  const verniers = [];
  for (let i = 0; i < 48; i++) {
    const p = group(body);
    p.rotation.y = i * pi / 24;
    plate(p, 0, 30.95, 1.286, .043, .815, .026, m.alloy, .006);
    rod(p, v(0, 31.49, 1.28), v(0, 31.49, 1.303), .018, m.graphite, .018, 6);
    if (i % 4) continue;
    plate(p, 0, 29.51, 1.225, .29, .425, .04, m.graphite, .016);
    plate(p, 0, 29.51, 1.25, .26, .398, .046, m.alloy, .014);
    for (const x of [-.112, .112])
      for (const y of [29.36, 29.51, 29.66]) rod(p, v(x, y, 1.27), v(x, y, 1.283), .012, m.steel, .012, 6);
    if (i % 12) continue;
    wire(p, [[0, 28.84, 1.19], [0, 28.96, 1.33], [0, 29.46, 1.34],
      [0, 30.29, 1.33], [0, 30.38, 1.22]], .042, m.steel);
    plate(p, 0, 31.707, 1.22, .17, .026, .126, m.steel);
    const thruster = group(upper);
    thruster.rotation.y = p.rotation.y + pi / 12;
    thruster.name = "Block E · Steering nozzle";
    rod(thruster, v(0, 28.6, .96), v(0, 28.77, .96), .061, m.alloy, .033, 20);
    rod(thruster, v(0, 28.596, .96), v(0, 28.6, .96), .055, m.graphite, .055, 20);
    bake(thruster);
    verniers.push(jet(thruster, 0, 28.595, .96, .055, 67 + i,
      { fringe: v(.35, .6, 1), brightness: .72 }));
  }
  bake(body);
  const spill = new T.PointLight(0xffba79, 0, 9);
  spill.position.y = 28;
  upper.add(spill);
  return (power, gap) => {
    main(power, 17, .26, .65 + gap);
    for (const fire of verniers) fire(power, 2.1, .15, 1 + gap);
    spill.intensity = power * 9;
  };
}

// Form an actual opening in the cylindrical shell. At each azimuth cut
// both lips to an ellipse in the projected crew-access plane.
function aperture(shell, m, material) {
  const halfWidth = .615, halfHeight = .925, radius = 1.35;
  const centre = 34.36, arc = Math.asin(halfWidth / radius);
  for (const sign of [-1, 1]) {
    const gap = .0002;
    part(shell, new T.CylinderGeometry(radius, radius, 3.555, 32, 1, true,
      sign < 0 ? -pi / 2 + gap : arc, pi / 2 - arc - gap), material, 0, 33.5075);
    const strip = new T.CylinderGeometry(radius, radius, 1, 48, 1, true, -arc, 2 * arc);
    const { position } = strip.attributes;
    for (let i = 0; i < position.count; i++) {
      const phase = pi * ((i % 49) / 48 - .5);
      const x = Math.sin(phase) * halfWidth;
      const edge = centre + sign * halfHeight * Math.cos(phase);
      const fixed = sign > 0 ? 35.285 : 31.73;
      position.setXYZ(i, x, ((i < 49) === (sign > 0)) ? fixed : edge, Math.sqrt(radius ** 2 - x ** 2));
    }
    strip.computeVertexNormals();
    part(shell, strip, material);
  }
  const points = Array.from({ length: 65 }, (_, i) => {
    const a = i * pi / 32, x = halfWidth * Math.cos(a);
    return v(x, centre + halfHeight * Math.sin(a), Math.sqrt(radius ** 2 - x ** 2));
  });
  part(shell, new T.TubeGeometry(new T.CatmullRomCurve3(points), 100, .023, 8), m.steel);
}

function fairing(stack, m, front) {
  const half = identify(group(stack), front ? "Shroud · half 1" : "Shroud · half 2", "6.63 m · jettisoned on ascent",
    front ? "The opening allowed access to hatch No. 1 and a clear path for emergency ejection."
      : "Range telemetry places this half's release 0.08 seconds before its twin.");
  const body = group(half);
  const start = -pi / 2 + .0002, length = pi - .0004;
  const skin = m.enamel.clone();
  skin.side = T.DoubleSide;
  if (front) aperture(body, m, skin);
  else part(body, new T.CylinderGeometry(1.35, 1.35, 3.555, 88, 1, true, start, length), skin, 0, 33.5075);
  lathe(body, [[1.35, 35.285], [.22, 38.265], [.12, 38.348], [0, 38.36]], skin, start, length);
  for (const [y, r, width] of [[31.76, 1.35, .025], [31.91, 1.35, .016],
    [33.35, 1.35, .016], [35.315, 1.339, .026], [37.425, .538, .012]]) {
    part(body, new T.TorusGeometry(r, width, 6, 48, length), m.steel, 0, y)
      .rotation.set(-pi / 2, 0, -pi + .0002);
    part(body, new T.TorusGeometry(r - .034, width, 6, 48, length), m.graphite, 0, y)
      .rotation.set(-pi / 2, 0, -pi + .0002);
  }
  for (let i = -5; i <= 5; i++) {
    const p = group(body);
    p.rotation.y = i * (pi - .03) / 10;
    const top = front && Math.abs(i) < 2 ? 33.31 : 35.27;
    rod(p, v(0, 31.78, 1.332), v(0, top, 1.332), .014, m.alloy);
    rod(p, v(0, 35.3, 1.325), v(0, 38.24, .21), .013, m.alloy);
    if (!i) continue;
    plate(p, 0, 32.08, 1.349, Math.abs(i) === 5 ? .038 : .115, .22, .04, m.graphite, .012);
    if (Math.abs(i) === 3) {
      for (const y of [32.56, 33.92, 34.48]) {
        plate(p, 0, y, 1.347, .354, .395, .033, m.alloy, .015);
        plate(p, 0, y, 1.365, .309, .35, .007, m.enamel);
      }
    }
    if (Math.abs(i) === 5)
      for (let y = 31.87; y < 35.25; y += .28)
        rod(p, v(0, y, 1.344), v(0, y, 1.372), .014, m.graphite, .014, 6);
  }
  bake(body);
  body.rotation.y = front ? 0 : pi;
  half.pivot = v(0, 31.73, front ? 1.35 : -1.35);
  return half;
}

export function createVostokVehicle(parent, turbulence = { value: launchNoise() }) {
  const core = identify(group(parent), "Block A", "Central stage · 28.75 m",
    "The RD-108 lights with the four side engines. Its open truss provides a path for the upper stage exhaust.");
  const { boosters, collars, separate, fire, m } = r7Hardware(parent, turbulence, {
    core, seat, span: 10.303, serial: "8К72  № Е10316", adapter: interstage,
    jointTime, unlock: e.links + .1, vent,
    engineOptions: { vent, controlsAt, sideJets: [[-.47, .922], [.47, .922]] },
    makeBooster(mount, name) {
      return identify(group(mount), "Block " + name, "Strap-on booster · 19.825 m",
        "The lower links release before the nose joint. Oxygen venting then turns the freed nose away from the core.");
    },
  });
  const jets = createJets(turbulence);
  const stack = group(parent);
  stack.rotation.y = -pi / 4;
  const upper = identify(group(stack), "Block E", "Third stage · 2.98 m",
    "The RD-0109 fires through the lattice, then carries the spacecraft into orbit.");
  const third = blockE(upper, m, jets.jet);
  upper.pivot = v(0, 30.1, 0);
  core.pivot = v(0, 14, 0);
  const fairings = [fairing(stack, m, true), fairing(stack, m, false)];
  const spacecraft = buildVostok(parent, m, jets);
  parent.traverse(hardwareDetail(turbulence));
  parent.traverse(node => {
    if (node.userData.inspection) node.userData.inspection.article = "Vostok 1";
  });

  function update(t, context = {}) {
    const { engines = vostokPower(t), altitude = 0 } = context;
    jets.setTime(t, altitude);
    fire(t, altitude, 0, engines);
    for (const collar of collars) collar.position.z = -.044 * smooth(t, e.links, e.links + .1);
    for (const booster of boosters) booster.visible = t < e.split + 48;
    if (boosters[0].visible) separate(t);

    // The front half follows the back by 80 ms. An initial radial push
    // clears the shoulder as both halves tip away and fall aft.
    fairings.forEach((half, i) => {
      const age = Math.max(0, t - (i ? e.fairing : e.fairing1));
      const drift = travel(age, .18), sign = i ? -1 : 1;
      half.visible = age < 20;
      half.position.set(0, -7.4 * age ** 2, sign * 3.9 * drift);
      half.rotation.x = sign * .65 * drift;
    });

    const coast = Math.max(0, t - e.core);
    core.visible = coast < 45;
    const gap = 2.15 * coast ** 2;
    core.position.set(0, -gap, .064 * travel(coast, .43));
    core.rotation.z = .012 * travel(coast, .75);
    third(engines.rd0109[0], gap);
    const drift = travel(t - e.deploy, .21);
    upper.visible = drift < 90;
    upper.position.set(.018 * drift, -1.65 * drift, 0);
    upper.rotation.x = .021 * drift;
    spacecraft.update(t, context, engines.tdu[0]);
  }
  update(e.pad);
  return { ...spacecraft, update, core, upper, boosters, fairings };
}
