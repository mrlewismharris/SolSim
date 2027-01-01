import * as T from "three";
import { bake, group, part, plate, rod, v, wire } from "./griffin-hardware.js";
import { assembly, barrel, bell, coast, lathe, mark, radial, targets } from "./artemis-hardware.js";
import { crewAdapter } from "./artemis2-adapter.js";

const pi = Math.PI;
const smooth = T.MathUtils.smoothstep;
const hydrogen = { fringe: [.24, .5, 1], brightness: 1.46, flare: .52 };
const pyro = { fringe: [1, .48, .2], brightness: 1.6 };
const signs = [-1, 1];

function booster(parent, m, jet, side, index, crewed) {
  const unit = assembly(parent, "Five-segment booster", "SLS · Solid propellant",
    "Each booster contributed more than three million pounds of thrust. Eight small motors on each case helped push it clear of the core.");
  unit.pivot = v(0, 26, 0);
  const body = group(unit);
  bell(body, m, 0, 1.52, 2.54, 6);
  lathe(body, [[1.34, 1.66], [2.26, 1.524]], m.white);
  radial(body, 4, p => {
    plate(p, 0, 1.64, 2.1, .41, .232, .38, m.steel);
    plate(p, 0, 2.16, 2.13, .37, .84, .2, m.white);
    plate(p, 0, 2.18, 2.236, .22, .23, .025, m.black);
  }, pi / 4);
  const rings = [[1.79, .104, .01, m.black]];
  for (const y of [4.3, 12.38, 20.46, 28.54, 36.62, 44.7, 47.51]) {
    rings.push([y, .104, .023, m.black], [y + .129, .088, .019, m.offWhite],
      [y - .086, .048, .017, m.steel]);
  }
  // The narrow white stripes are paint. Their radius must agree with
  // the case under the NASA lettering and anniversary emblem.
  for (const y of [6.4, 14.47, 22.55, 30.63, 38.71])
    for (const h of [y, y + 4]) rings.push([h, .042, 0, m.offWhite]);
  barrel(body, m.white, [[2.26, 1.524], [2.26, 1.96], [1.85, 4.24], [1.83, 4.3],
    [1.83, 47.54], [1.79, 47.7], [.21, 53.76], [.09, 53.95]], rings);
  lathe(body, [[.09, 53.95], [0, 53.95]], m.white);
  plate(body, 0, 25.86, side * 1.844, .37, 43, .13, m.offWhite);
  for (let i = 0; i < 33; i++)
    plate(body, 0, 4.72 + 1.312 * i, side * 1.919, .41, .048, .046, m.steel);
  for (const s of signs) {
    mark(body, "NASA", s * pi / 2, 24.5, 1.833, 2.05, 7.55, 0, true);
    if (crewed) mark(body, "America 250", s * pi / 2, 34.13, 1.833, 3.36, 2.79);
    rod(body, v(s * .74, 5.7, -side * 1.64), v(s * .86, 6.45, -side * 1.995), .096, m.steel);
    plate(body, s * .86, 6.45, -side * 2.04, .25, .24, .12, m.alloy);
    plate(body, s * .74, 5.72, -side * 1.63, .33, .62, .24, m.offWhite);
  }
  // Forward fitting and aft clevises terminate on a common parting
  // plane. The corresponding short stubs stay with the core.
  plate(body, 0, 45.1, -side * 1.94, .88, 1.32, .28, m.offWhite);
  rod(body, v(0, 45.1, -side * 2.07), v(0, 45.1, -side * 2.1), .326, m.nozzle);
  rod(body, v(0, 5.4, -side * 1.79), v(0, 5.4, -side * 2.1), .146, m.steel);
  const markers = group(body);
  markers.rotation.y = side * pi / 8; // clear the longitudinal cable tray
  targets(markers, 8, 1.833, .61, 2);
  targets(markers, 41.6, 1.833, .61, 2);
  const separation = [];
  for (const y of [3, 46.38]) for (const x of [-.54, -.18, .18, .54]) {
    const z = -side * (y < 4 ? 2.08 : 1.84);
    rod(body, v(x, y, z), v(x, y + .18, z + side * .57), .136, m.nozzle, .06);
    separation.push(jet(unit, x, y, z, .12, separation.length, pyro, v(x, -.22, -side).normalize()));
  }
  bake(body);
  const fire = jet(unit, 0, 0, 0, 1.52, 4 + index);
  return ({ t, e, engines }, limit, vacuum) => {
    const dt = Math.min(31, t - e.boosters);
    const impulse = coast(dt, .73);
    unit.visible = dt < 31;
    unit.position.set(0, -2.97 * Math.max(0, dt) ** 2, side * (6.4 + impulse * (6.7 + index * .07)));
    unit.rotation.x = side * impulse * .095;
    fire(engines.srb[index], 118 + 78 * vacuum, .16 + .25 * vacuum, limit);
    for (const plume of separation)
      plume(smooth(dt, 0, .05) * (1 - smooth(dt, .57, .73)), 5, .24);
  };
}

function rs25(body, m, x, z) {
  const nozzle = group(body, x, 0, z);
  bell(nozzle, m, 0, 1.206, 3.22, 13, m.steel);
  lathe(nozzle, [[.23, 3.16], [.47, 3.27], [.51, 3.59], [.69, 3.64]], m.nozzle);
  radial(nozzle, 4, (p, i) => {
    rod(p, v(0, 3.53, 1.04), v(0, 2.64, .58), .054, m.alloy);
    wire(p, [[.23, 3.67, .69], [.27, 3.1, .73], [.16, 2.85, .68], [0, 2.79, .56]], .071,
      i % 2 ? m.copper : m.nozzle);
    plate(p, 0, 3.58, .88, .53, .12, .48, m.steel);
  });
}

function coreStage(parent, m, jet) {
  const core = assembly(parent, "SLS core stage", "Block 1 · Four RS-25 engines",
    "Two external pipes carry liquid oxygen down past the hydrogen tank. The conical adapter stays on the core when the upper stage pulls away.");
  core.pivot = v(0, 32, 0);
  const body = group(core);
  const engines = [];
  for (const x of signs) for (const z of signs) {
    rs25(body, m, 1.63 * x, 1.63 * z);
    engines.push(jet(core, 1.63 * x, 0, 1.63 * z, 1.206, engines.length, hydrogen));
  }
  // The light-coloured engine section is visible between the booster
  // skirts on camera 808. Keep its skin and the tank on separate spans.
  const barrelTop = 3.61 + 22.5 * .3048;
  lathe(body, [[0, 3.61], [3.8, 3.61], [4.2, 4.61], [4.2, 5.4]], m.silver);
  const joint = barrelTop - .091 / 2;
  barrel(body, m.offWhite, [[4.2, 5.4], [4.2, joint]],
    [[5.44, .071, .023, m.alloy], [8.9, .071, .023, m.alloy]]);
  barrel(body, m.foam, [[4.2, joint], [4.2, 64.6]],
    [barrelTop, 15.6, 22.3, 29, 35.7, 41.8, 48.42, 54.89, 61.42, 64.51]
      .map(y => [y, .091, .017, m.darkFoam]));
  lathe(body, [[4.2, 64.6], [4.19, 64.6], [2.52, 72.98]], m.foam);
  radial(body, 24, p => {
    for (const [lo, hi] of [[5.48, 8.86], [8.94, 10.39]])
      plate(p, 0, (lo + hi) / 2, 4.202, .023, hi - lo, .032, m.alloy);
    for (const y of [5.72, 9.86])
      plate(p, 0, y, 4.226, .1, .15, .026, m.steel);
  }, pi / 24);
  // The ICPS base already closes the mating annulus until release.
  const rim = lathe(core, [[2.52, 72.98], [2.4, 72.98]], m.offWhite);
  lathe(body, [[2.4, 72.98], [3.95, 64.6], [0, 64.6]], m.offWhite);
  radial(body, 20, p => {
    rod(p, v(0, 64.64, 3.9), v(0, 72.95, 2.39), .052, m.alloy);
    plate(p, 0, 72.88, 2.5, .24, .16, .15, m.steel);
    plate(p, 0, 4.07, 3.96, .06, .99, .1, m.steel).rotation.x = .37;
  });
  part(body, new T.SphereGeometry(3.85, 32, 12), m.silver, 0, 64.54).scale.y = .42;
  radial(body, 96, p => plate(p, 0, 45.11, 4.225, .084, 6.52, .105, m.darkFoam));
  const markers = group(body);
  markers.rotation.y = pi / 12; // between the strakes and clear of both oxygen lines
  for (const y of [7.31, 61.88]) targets(markers, y, 4.203, .74, 8);
  for (const s of signs) {
    plate(body, 0, 45.1, s * 4.23, .85, 1.3, .14, m.steel);
    for (const side of signs)
      plate(body, side * .86, 6.45, s * 4.17, .25, .24, .26, m.steel);
    rod(body, v(0, 5.4, s * 4.17), v(0, 5.4, s * 4.3), .156, m.steel);
    const x = s * 4.53;
    wire(body, [[s * 3.72, 41.6, 0], [x, 40.23, 0], [x, 38, 0], [x, 9, 0],
      [x, 7, 0], [s * 3.81, 5.86, 0]], .266, m.darkFoam);
    for (let y = 8; y < 41; y += 2) {
      plate(body, s * 4.29, y, 0, .42, .18, .28, m.steel);
      rod(body, v(x, y - .066, 0), v(x, y + .066, 0), .29, m.offWhite);
    }
    const side = group(body);
    side.rotation.y = s * pi * .27;
    for (const dx of [-.11, .11])
      rod(side, v(dx, 5, 4.25), v(dx, 63.9, 4.25), .076, m.darkFoam);
    for (let i = 0; i < 26; i++)
      plate(side, 0, 5.21 + i * 2.31, 4.267, .43, .065, .13, m.steel);
  }
  bake(body);
  return ({ t, e, engines: power }, limit, vacuum) => {
    const dt = coast(Math.min(t - e.split, 65), .37);
    core.visible = dt < 64;
    rim.visible = dt > 0;
    core.position.y = -2.2 * dt;
    core.rotation.z = .006 * coast(dt - 4, 2);
    engines.forEach((fire, i) => fire(power.rs25[i], 47 + 24 * vacuum, .09 + .28 * vacuum, limit));
  };
}

function upperStage(parent, m, jet, crewed) {
  const upper = assembly(parent, "ICPS", "Interim Cryogenic Propulsion Stage · RL10B-2",
    crewed ? "The RL10 raised perigee, then apogee. After separation the crew flew Orion up to two targets on this stage." :
      "The perigee raise and translunar injection used this restartable engine. The adapter carried ten CubeSats for deployment after Orion departed.");
  const manoeuvre = crewed && crewAdapter(upper, m);
  upper.pivot = v(0, 73, 0);
  const body = group(upper);
  lathe(body, [[0, 67.92], [1.08, 68.25], [1.63, 68.78], [1.64, 71.38], [1.3, 72.1], [0, 72.3]],
    m.silver);
  lathe(body, [[0, 72.98], [2.54, 72.98]], m.white);
  barrel(body, m.white, [[2.54, 72.98], [2.54, 77.48], [2.71, 77.66], [2.71, 79]],
    [73.07, 77.36, 77.62, 78.91].map(y => [y, .099, y < 77.5 ? .012 : .017, m.steel]));
  lathe(body, [[2.71, 79], [2.51, 79]], m.white);
  lathe(body, [[2.51, 79], [2.47, 77.74], [0, 77.74]], crewed ? m.shadow : m.white);
  radial(body, 10, p => {
    rod(p, v(0, 68.65, 1.58), v(0, 72.99, 2.235), .062, m.steel);
    rod(p, v(0, 68.65, 1.58), v(0, 72.99, 1.29), .044, m.alloy);
    if (crewed) return;
    plate(p, 0, 78.21, 2.18, .33, .82, .26, m.steel, .014);
    plate(p, 0, 78.62, 2.18, .29, .037, .235, m.foil);
  });
  lathe(body, [[2.51, 79], [1.96, 79.54], [1.94, 79.79], [1.84, 79.79]], m.alloy);
  lathe(body, [[1.84, 79.79], [1.88, 79.54], [2.41, 79]], crewed ? m.shadow : m.alloy);
  radial(body, 12, p => {
    rod(p, v(0, 79.55, 1.958), v(0, 79.765, 1.945), .045, m.steel);
    plate(p, 0, 79.746, 1.957, .106, .026, .085, m.foil);
  });
  radial(body, 18, p => rod(p, v(0, 79, 2.53), v(0, 79.54, 1.98), .035, m.steel));
  if (!crewed) lathe(body, [[0, 78.11], [1.89, 77.78]], m.foil);
  for (const s of signs) mark(body, "flag", s * pi / 2, 75.28, 2.543, 2.52, 1.38);
  targets(body, 73.8, 2.543, .39, 6);
  targets(body, 78.3, 2.713, .45, 8);
  // The nozzle extension nests around the fixed chamber inside
  // the LVSA. The deployed ICPS length excludes the Orion adapter.
  lathe(body, [[.46, 66.68], [.43, 66.72], [.12, 67.51], [.29, 67.79], [.36, 68.2]], m.steel);
  radial(body, 6, p => {
    rod(p, v(0, 67.74, .29), v(0, 68.34, 1.19), .029, m.steel);
    rod(p, v(0, 67.71, .15), v(0, 68.12, .84), .073, m.alloy);
  });
  bake(body);
  const sections = [
    [63.78, 1.07, 64.65, 1.01],
    [64.65, 1, 65.62, .85],
    [65.62, .84, 66.68, .47],
  ].map(([y, r, top, lip]) => {
    const shell = group(upper);
    shell.name = "RL10 extension";
    lathe(shell, [[lip, top], [lip - .01, top], [r - .01, y], [r, y]], m.nozzle);
    // Recess each collar above its lip so the taper keeps it inside
    // the mating sleeve throughout the extension stroke.
    const rings = [[y + .067, .042, .005, m.steel]];
    for (const a of [.25, .5, .75])
      rings.push([T.MathUtils.lerp(y, top, a), .014, .004, m.alloy]);
    barrel(shell, m.nozzle, [[r, y], [lip, top]], rings);
    return { shell: bake(shell), y };
  });
  const plume = jet(sections[0].shell, 0, 63.78, 0, 1.07, 8, hydrogen);
  return ({ t, e, engines }) => {
    if (crewed) manoeuvre(t, e);
    else {
      const d = coast(Math.min(121, t - e.detach), .47);
      upper.visible = d < 120;
      upper.position.y = -1.04 * d;
      upper.rotation.x = .005 * coast(d - 2, 1);
    }
    const extend = e.nozzle ?? e.split + 5;
    for (const { shell, y } of sections)
      shell.position.y = (66.61 - y) * (1 - smooth(t, extend, extend + 16));
    plume(engines.icps[0], 33, .4);
  };
}

export function sls(parent, m, jets, crewed) {
  const core = coreStage(parent, m, jets.jet);
  const boosters = signs.map((s, i) => booster(parent, m, jets.jet, s, i, crewed));
  const upper = upperStage(parent, m, jets.jet, crewed);
  const haze = jets.heat(parent, .3, 7.6);
  return flight => {
    const { altitude, engines } = flight;
    const limit = 19 + Math.max(0, altitude * 1000);
    const vacuum = smooth(altitude, 0, 33);
    core(flight, limit, vacuum);
    for (const side of boosters) side(flight, limit, vacuum);
    upper(flight);
    haze(.65 * engines.srb[0] + .35 * engines.rs25[0], limit);
  };
}
