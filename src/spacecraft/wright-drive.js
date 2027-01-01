import * as T from "three";
import { bake, group, plate, ring, rod, v, wire } from "./griffin-hardware.js";
import { inch, surface } from "./wright-wings.js";

const { sin, cos, PI } = Math;
const tau = 2 * PI;
const crankY = .77, crankZ = .553;
const axisY = 1.49, axisZ = 61.8125 * inch;
const propX = -1.527;
const pitchRadius = (teeth, pitch = inch) => pitch / (2 * sin(PI / teeth));

function axial(parent, mat, x, y, z, radius, width, n = 24) {
  return rod(parent, v(x - width / 2, y, z), v(x + width / 2, y, z), radius, mat, radius, n);
}

function wheel(parent, m, x, radius, count) {
  axial(parent, m.iron, x, 0, 0, radius - .005, .014, count * 2);
  axial(parent, m.steel, x, 0, 0, radius * .55, .019);
  for (let i = 0; i < count; i++) {
    const a = tau * i / count;
    plate(parent, x, radius * cos(a), radius * sin(a), .008, .014, .011, m.steel).rotation.x = a;
  }
  if (count > 10) {
    for (let i = 0; i < 6; i++) {
      const a = tau * i / 6;
      axial(parent, m.alloy, x, radius * .41 * cos(a), radius * .41 * sin(a), .0048, .025, 6);
    }
  }
}

// Both branches are tangent to the pitch circles. On the long port run,
// the sleeves guide opposite branches past each other in separate planes.
function rollerChain(root, m, x, side, timing = false) {
  const bottom = v(x, crankY, crankZ);
  const top = timing ? v(x, .65, .3) : v(x, axisY, axisZ * side);
  const direction = top.clone().sub(bottom);
  const bearing = Math.atan2(direction.z, direction.y);
  const pitch = timing ? .75 * inch : inch;
  const teeth = timing ? 12 : 23;
  const r = pitchRadius(timing ? 6 : 8, pitch), R = pitchRadius(teeth, pitch);
  const offset = Math.acos((r - side * R) / direction.length());
  const point = (origin, angle, radius) =>
    origin.clone().add(v(0, cos(angle + bearing) * radius, sin(angle + bearing) * radius));
  const path = [];
  const sleeves = group(root);
  for (const branch of [-1, 1]) {
    const a = point(bottom, branch * offset, r);
    const b = point(top, branch * offset, side * R);
    const along = t => {
      const p = a.clone().lerp(b, t);
      if (side < 0) p.x += .022 * branch * Math.min(1, t * 7, (1 - t) * 7);
      return p;
    };
    if (!timing) {
      rod(sleeves, along(.165), along(.835), .016, m.steel);
      for (const t of [.16, .83]) rod(sleeves, along(t), along(t + .01), .018, m.alloy);
    }
    for (const t of branch < 0 ? [0, 1 / 7, 6 / 7] : [1, 6 / 7, 1 / 7]) path.push(along(t));
    for (let i = 0; i < 48; i++) {
      const f = i / 48;
      path.push(branch < 0
        ? point(top, -offset + f * (offset * 2 + (side - 1) * PI), side * R)
        : point(bottom, offset + f * (tau - offset * 2), r));
    }
  }
  bake(sleeves);

  const circuit = new T.CurvePath();
  path.forEach((p, i) => circuit.add(new T.LineCurve3(p, path[(i + 1) % path.length])));
  const count = Math.round(circuit.getLength() / pitch);
  const link = group(root);
  for (const pin of [-.005, .005]) plate(link, pin, 0, 0, .003, .011, pitch * .96, m.steel);
  axial(link, m.steel, 0, 0, pitch / 2, .0051, .018, 6);
  bake(link);
  const geometry = link.children[0].geometry;
  const color = new T.Color(), rgb = [];
  for (let i = 0; i < geometry.attributes.position.count; i++) {
    color.setHex(Math.abs(geometry.attributes.position.getX(i)) <= .0066 ? 0x353336 : 0xa09b90);
    rgb.push(color.r, color.g, color.b);
  }
  geometry.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  const links = new T.InstancedMesh(geometry, new T.MeshStandardMaterial({
    vertexColors: true, roughness: .44, metalness: .51,
  }), count);
  root.remove(link);
  links.name = timing ? "Timing chain" : side < 0 ? "Crossed port chain" : "Starboard chain";
  links.instanceMatrix.setUsage(T.DynamicDrawUsage);
  // The instance bounds are constant over one chain pitch.
  links.boundingSphere = new T.Sphere(bottom.clone().lerp(top, .5), direction.length() / 2 + R + inch);
  root.add(links);

  // Interpolate a short lookup table instead of resampling the entire
  // chain path at every frame. The first and last links share a pin.
  const step = 8, last = count * step;
  const samples = Array.from({ length: last + 1 }, (_, i) => circuit.getPoint(i / last));
  const from = v(), to = v(), matrix = new T.Matrix4(), xAxis = v(1, 0, 0);
  const d = v(), w = v(), pin = v();
  return angle => {
    const travel = angle * teeth / tau;
    const phase = (travel - Math.floor(travel)) * step;
    const k = Math.floor(phase);
    from.lerpVectors(samples[k], samples[k + 1], phase - k);
    for (let i = 0; i < count; ++i) {
      const j = (k + (i + 1) * step) % last;
      to.lerpVectors(samples[j], samples[j + 1], phase - k);
      // Keep the pins transverse to the chain plane on both straight runs.
      d.subVectors(to, from).normalize();
      w.crossVectors(d, xAxis).normalize();
      matrix.makeBasis(pin.crossVectors(w, d), w, d);
      matrix.setPosition(from.lerp(to, .5));
      links.setMatrixAt(i, matrix);
      from.copy(to);
    }
    links.instanceMatrix.needsUpdate = true;
  };
}

function spring(parent, x, base, z, radius, height, m) {
  const points = [];
  for (let i = 0; i <= 48; ++i) {
    const a = tau * i / 8;
    points.push(v(x + radius * sin(a), base + height * i / 48, z + radius * cos(a)));
  }
  const path = new T.CatmullRomCurve3(points);
  parent.add(new T.Mesh(new T.TubeGeometry(path, 64, .002, 5), m.alloy));
}

// Each set of moving parts is instanced across all four cylinders. The
// suction stroke opens the inlet, the cam and rocker open the exhaust.
function valveGear(root, m) {
  const instances = (name, build) => {
    const unit = new T.Group();
    build(unit);
    bake(unit);
    const { geometry, material } = unit.children[0];
    const mesh = new T.InstancedMesh(geometry, material, 4);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.boundingSphere = new T.Sphere(v(.13, .77, .205), .34);
    root.add(mesh);
    return mesh;
  };
  const inlet = instances("Inlet springs", unit => {
    spring(unit, 0, 0, 0, .013, .045, m);
    rod(unit, v(0, .045), v(0, .053), .012, m.alloy, .012, 6);
  });
  const exhaust = instances("Exhaust springs", unit => {
    spring(unit, 0, -.044, 0, .017, .044, m);
    rod(unit, v(0, -.049), v(0, -.043), .018, m.alloy);
  });
  const rockers = instances("Exhaust rockers", unit => {
    plate(unit, 0, 0, -.008, .021, .014, .198, m.steel, .004);
  });
  const matrix = new T.Matrix4();
  // NASA gives 1–3–4–2. Invert that order for the phase of each cylinder.
  const phases = [0, 3, 1, 2];
  const stroke = phase => Math.max(0, Math.cos(phase) * Math.SQRT2 - 1) ** 2 / (3 - 2 * Math.SQRT2);
  return angle => {
    for (let i = 0; i < 4; ++i) {
      const x = -.076 + .136 * i;
      const phase = angle - phases[i] * PI / 2;
      const lift = .009 * stroke(phase - 3 * PI / 4);
      const suction = .007 * stroke(phase - 5 * PI / 4);
      inlet.setMatrixAt(i, matrix.makeScale(1, 1 - suction / .045, 1).setPosition(x, .863, .132));
      exhaust.setMatrixAt(i, matrix.makeScale(1, 1 - lift / .044, 1).setPosition(x, .702, .132));
      rockers.setMatrixAt(i, matrix.makeRotationX(lift / .085).setPosition(x, .648, .217));
    }
    inlet.instanceMatrix.needsUpdate = exhaust.instanceMatrix.needsUpdate = rockers.instanceMatrix.needsUpdate = true;
  };
}

function engine(root, m) {
  const body = group(root);
  body.name = "Wright–Taylor four-cylinder engine";
  for (const z of [.135, .593]) {
    // Seat the bearers on the spars. Keep the grain parallel to the load.
    plate(body, -.007, .563, z, .052, 1.16, .035, m.wood, .004).rotation.z = PI / 2;
    for (const x of [-.562, .548]) {
      plate(body, x, .525, z, .047, .076, .03, m.ash, .002);
      plate(body, x, .563, z, .026, .056, .039, m.steel, .002);
      rod(body, v(x, .59, z), v(x, .599, z), .007, m.brass, .007, 6);
    }
    for (const x of [.398, -.138]) {
      plate(body, x, .674, z, .041, .122, .041, m.casting, .005);
      if (z < .2) plate(body, x, .764, .165, .042, .149, .098, m.casting, .006);
      plate(body, x, .606, z, .112, .035, .056, m.iron, .004);
      plate(body, x, .625, z, .113, .005, .057, m.steel, .002);
      for (const sign of [-1, 1]) rod(body, v(x + sign * .041, .609, z),
        v(x + sign * .041, .633, z), .007, m.brass, .007, 6);
    }
  }

  // Diagonal shaft bearing brace visible ahead of the crankcase.
  rod(body, v(.47, .765, crankZ), v(.531, .59, .593), .013, m.iron).scale.z = .43;
  axial(body, m.steel, .47, crankY, crankZ, .02, .009);
  axial(body, m.brass, .476, crankY, crankZ, .011, .008, 6);
  axial(body, m.casting, .128, crankY, crankZ, .097, .588, 36);
  for (const x of [-.164, .418])
    ring(body, x, crankY, crankZ, .096, .0028, m.steel).rotation.y = PI / 2;
  plate(body, .128, crankY, .37, .579, .163, .37, m.casting, .019);
  plate(body, .128, .855, .32, .555, .012, .26, m.steel, .005);
  plate(body, .128, .854, .132, .543, .018, .102, m.steel, .007);
  // Cover plate and the fasteners around the end of the casting.
  axial(body, m.steel, .421, crankY, crankZ, .091, .009, 36);
  axial(body, m.casting, .427, crankY, crankZ, .078, .005, 36);
  axial(body, m.steel, .431, crankY, crankZ, .044, .005);
  axial(body, m.bronze, .435, crankY, crankZ, .03, .006);
  for (let i = 0; i < 9; ++i) {
    const a = tau * i / 9;
    axial(body, m.iron, .427, crankY + .083 * sin(a), crankZ + .083 * cos(a), .008, .004, 12);
    axial(body, m.alloy, .428, crankY + .083 * sin(a), crankZ + .083 * cos(a), .005, .009, 6);
  }
  for (let i = 0; i < 8; i++) {
    const z = .201 + .039 * i;
    for (const y of [.701, .839]) axial(body, m.steel, .418, y, z, .0045, .009, 6);
  }
  for (const z of [.514, .608]) {
    axial(body, m.steel, .128, .856, z, .004, .575);
    for (let i = 0; i < 9; ++i) {
      const x = -.143 + .068 * i;
      rod(body, v(x, .851, z), v(x, .864, z), .005, m.alloy, .005, 6);
    }
  }
  // The short upright tube feeds the common intake chamber. A continuous
  // insulated bus bar joins the make-and-break contacts under the plate.
  rod(body, v(.114, .86, .245), v(.114, .937, .245), .028, m.bronze, .028, 24);
  ring(body, .114, .864, .245, .029, .004, m.steel).rotation.x = PI / 2;
  for (const z of [.193, .451]) {
    for (let j = 0; j < 8; ++j) {
      const x = -.124 + .071 * j;
      rod(body, v(x, .859, z), v(x, .864, z), .004, m.alloy, .004, 8);
      plate(body, x, .864, z, .0062, .0006, .0013, m.iron).rotation.y = j * .76;
    }
  }
  ring(body, .114, .937, .245, .028, .003, m.alloy).rotation.x = PI / 2;
  rod(body, v(.114, .937, .245), v(.114, .938, .245), .025, m.iron);
  plate(body, .128, .768, .082, .426, .014, .005, m.bronze, .002);
  for (let i = 0; i < 4; i++) {
    const x = -.076 + i * .136;
    // Horizontal bores. The firing chambers and valve gear face the pilot.
    rod(body, v(x, crankY, .127), v(x, crankY, .229), .061, m.steel, .061, 16);
    rod(body, v(x, .706, .132), v(x, .846, .132), .041, m.bronze, .046, 16);
    for (let j = 0; j < 12; j++) {
      const a = tau * j / 12;
      plate(body, x + .041 * sin(a), .723, .132 + .041 * cos(a),
        .011, .024, .004, m.iron).rotation.y = a;
    }
    for (const y of [.703, .803, .831])
      rod(body, v(x, y, .132), v(x, y + .009, .132), .048, m.steel, .048, 16);
    rod(body, v(x, .655, .132), v(x, .705, .132), .007, m.steel);
    rod(body, v(x, .768, .076), v(x, .768, .095), .008, m.alloy, .008, 6);
    axial(body, m.alloy, x, .648, .217, .008, .038, 12);
    rod(body, v(x, .84, .132), v(x, .911, .132), .004, m.steel);
    ring(body, x, .862, .132, .014, .0025, m.steel).rotation.x = PI / 2;
    for (const z of [.218, .427]) {
      rod(body, v(x, .86, z), v(x, .875, z), .009, m.brass, .009, 6);
      rod(body, v(x, .875, z), v(x, .882, z), .004, m.alloy);
    }
  }
  axial(body, m.steel, .129, .65, .3, .012, .596);
  for (const x of [-.138, .398]) plate(body, x, .677, .3, .032, .082, .044, m.casting, .005);
  axial(body, m.steel, .07, crankY, crankZ, .015, .753);
  // Adjustable idler and friction-driven rear magneto.
  axial(body, m.steel, .445, .762, .439, .014, .023);
  axial(body, m.brass, .445, .762, .439, .007, .034, 6);
  rod(body, v(.437,.759,.436), v(.437,.85,.436), .004, m.alloy);
  plate(body, -.321, .583, .56, .17, .023, .153, m.iron, .006);
  axial(body, m.iron, -.321, .633, .56, .054, .129);
  for (const x of [-.36, -.287]) axial(body, m.brass, x, .633, .56, .056, .008);
  wire(body, [[-.358, .651, .56], [-.242, .682, .35], [-.17, .708, .145],
    [-.075, .768, .082]], .004, m.rubber);
  bake(body);

  const shaft = group(root, 0, crankY, crankZ);
  shaft.name = "Flywheel and 8-tooth sprockets";
  axial(shaft, m.iron, -.194, 0, 0, .17, .037, 48);
  axial(shaft, m.steel, -.216, 0, 0, .145, .012, 48);
  ring(shaft, -.211, 0, 0, .165, .009, m.alloy).rotation.y = PI / 2;
  for (let i = 0; i < 6; ++i) {
    const a = i * tau / 6;
    axial(shaft, m.brass, -.222, .056 * cos(a), .056 * sin(a), .008, .016, 6);
  }
  for (const x of [-.284, -.245]) wheel(shaft, m, x, pitchRadius(8), 8);
  wheel(shaft, m, .446, pitchRadius(6, .75 * inch), 6);
  axial(shaft, m.brass, .46, 0, 0, .009, .012, 6);
  bake(shaft);
  const cam = group(root, 0, .65, .3);
  cam.name = "Valve camshaft";
  wheel(cam, m, .446, pitchRadius(12, .75 * inch), 12);
  axial(cam, m.brass, .46, 0, 0, .011, .012, 6);
  bake(cam);
  const valves = valveGear(root, m);
  const timing = rollerChain(root, m, .446, 1, true);
  return angle => {
    shaft.rotation.x = angle;
    cam.rotation.x = angle / 2;
    timing(cam.rotation.x);
    valves(cam.rotation.x);
  };
}

function plumbing(root, m) {
  const body = group(root);
  body.name = "Thermosiphon radiator, gravity tank and instruments";
  for (let i = 0; i < 4; i++) {
    const x = .415 + .043 * i;
    plate(body, x, 1.46, .027, .041, 1.575, .042, m.iron, .008);
  }
  for (const y of [.681, 2.246]) {
    axial(body, m.steel, .482, y, .028, .033, .195);
    axial(body, m.brass, .482, y, .028, .035, .018);
  }
  rod(body, v(.463, 2.21, .026), v(.463, 2.29, .026), .017, m.copper);
  rod(body, v(.463, 2.29, .026), v(.463, 2.304, .026), .024, m.brass, .024, 8);
  wire(body, [[.427, 1.227, .031], [.342, 1.206, .168], [.322, 1.118, .273],
    [.322, .857, .317]], .021, m.rubber);
  rod(body, v(.322, .86, .317), v(.322, .898, .317), .0235, m.bronze, .023, 20);
  for (const y of [.864, .896]) {
    ring(body, .322, y, .317, .023, .0025, m.alloy).rotation.x = PI / 2;
    axial(body, m.steel, .346, y, .317, .004, .008, 6);
  }
  wire(body, [[.456, .68, .04], [.466, .647, .113], [.401, .676, .265],
    [.36, .7, .312]], .013, m.copper);
  axial(body, m.bronze, .418, .67, .261, .019, .026, 6);
  rod(body, v(.45, .665, .05), v(.459, .65, .082), .017, m.brass, .017, 6);

  const tank = v(.519, 2.024, -1.036);
  rod(body, tank, v(.519, 2.302, -1.036), .037, m.steel, .037, 24);
  for (const y of [2.053, 2.27]) {
    rod(body, v(.519, y - .008, -1.036), v(.519, y + .008, -1.036), .039, m.brass);
    plate(body, .549, y, -1.036, .082, .012, .025, m.iron);
  }
  rod(body, v(.519, 2.301, -1.036), v(.519, 2.323, -1.036), .018, m.brass);
  wire(body, [[.519, 2.025, -1.036], [.55, 1.963, -1.03], [.564, 1.93, -.892],
    [.565, 1.923, -.074], [.554, 1.87, -.041], [.554, .815, -.041],
    [.544, .703, .002], [.497, .685, .107], [.417, .865, .109],
    [.359, .886, .179], [.114, .917, .22]], .0045, m.copper);
  rod(body, v(.535, .696, -.036), v(.59, .696, -.036), .013, m.brass);
  plate(body, .596, .696, -.036, .009, .078, .012, m.steel, .003);

  // Wind meter, stopwatch and engine revolution counter on the central post.
  for (const y of [.786, .842, .926]) {
    const fan = y > .9;
    const r = fan ? .046 : .026;
    if (!fan) {
      axial(body, m.iron, .452, y, -.048, r, .034);
      axial(body, m.ivory, .434, y, -.048, r * .94, .003);
      for (let i = 0; i < 12; i++) {
        const a = i * tau / 12;
        plate(body, .432, y + .02 * cos(a), -.048 + .02 * sin(a),
          .001, .005, .0012, m.iron).rotation.x = a;
      }
      rod(body, v(.43, y, -.048), v(.43, y + .016, y < .8 ? -.057 : -.039), .0014, m.iron);
    }
    ring(body, .432, y, -.048, r, .003, m.brass).rotation.y = PI / 2;
    plate(body, .46, y, -.019, .025, .023, .06, m.iron);
  }
  bake(body);

  const fan = group(root, .432, .926, -.048);
  for (let i = 0; i < 8; i++) {
    const blade = group(fan);
    blade.rotation.x = i * PI / 4;
    plate(blade, 0, .023, 0, .002, .036, .013, m.brass).rotation.y = .7;
  }
  axial(fan, m.steel, 0, 0, 0, .008, .024);
  bake(fan);
  return fan;
}

// The spruce blades had an aluminium powder finish, reinforced linen tips
// and twist set by their helical path. Preserve the full section in stills.
function propeller(root, m, side, x) {
  const z = axisZ * side;
  const support = group(root);
  const fore = v(x, axisY, z), aft = v(propX + .089, axisY, z);
  for (const y of [.55, 2.346]) {
    const anchor = v(-.607, y, z);
    rod(support, anchor, fore, .015, m.steel);
    rod(support, anchor.clone().lerp(aft, .01), aft, .017, m.steel);
    rod(support, anchor, anchor.clone().lerp(aft, .052), .023, m.brass);
    for (const out of [1.037, 2.444])
      rod(support, fore, v(-.604, y, side * out), .0029, m.wire, .0029, 5);
  }
  rod(support, fore, aft, .021, m.steel);
  for (const a of [x - .042, propX + .088]) {
    axial(support, m.brass, a, axisY, z, .031, .065);
    axial(support, m.iron, a, axisY, z, .035, .018);
  }
  bake(support);
  const rotor = group(root, 0, axisY, z);
  rotor.name = side > 0 ? "Starboard propeller" : "Port propeller";
  wheel(rotor, m, x, pitchRadius(23), 23);
  axial(rotor, m.steel, propX, 0, 0, .021, .216);
  axial(rotor, m.iron, propX - .054, 0, 0, .041, .018);
  axial(rotor, m.brass, propX - .072, 0, 0, .021, .027, 6);
  for (const sign of [-1, 1]) {
    plate(rotor, propX - .039, .071 * sign, 0, .009, .087, .054, m.iron, .004);
    for (const h of [.055, .096]) axial(rotor, m.alloy, propX, sign * h, 0, .007, .098, 6);
  }
  bake(rotor);

  const radius = 51 * inch;
  const blades = surface(rotor, m.propeller, 81, 19, (i, j) => {
    const f = (i - 40) / 40, t = Math.abs(f);
    const a = (j - 9) * PI / 9;
    const chord = .085 + .107 * t ** 1.55 - .021 * T.MathUtils.smoothstep(t, .97, 1);
    const half = .043 * (1 - t) ** 1.68 + .003;
    const beta = side * Math.atan2(.346, Math.max(.13, radius * t)) * T.MathUtils.smoothstep(t, .02, .29);
    const w = cos(a) * chord * .5;
    const h = sin(a) * half + .011 * t * sin(a) ** 2;
    return [propX + w * sin(beta) + h * cos(beta), f * radius, w * cos(beta) - h * sin(beta),
      t >= .85 ? .79 : 1, f, a];
  });
  // Small exposure arcs on both sides of each blade soften strobing in
  // flight, with the solid blade and its cast shadow at the clocked angle.
  const motion = new T.MeshBasicMaterial({
    color: 0xd4c9b6, transparent: true, side: T.DoubleSide, depthWrite: false, vertexColors: true,
  });
  const alpha = [];
  const sweep = surface(rotor, motion, 2, 21, (i, j) => {
    const a = (j - 10) * .033;
    const h = i ? radius : .09;
    alpha.push(1, 1, 1, 1 - Math.abs(j / 10 - 1));
    return [propX, h * cos(a), h * sin(a), 1, i, j];
  });
  // Separate fans avoid triangles crossing the shaft.
  sweep.geometry.setAttribute("color", new T.Float32BufferAttribute(alpha, 4));
  sweep.castShadow = sweep.receiveShadow = false;
  const second = sweep.clone();
  second.rotation.x = PI;
  rotor.add(second);
  blades.name = "Twisted spruce blades";
  return (angle, rpm) => {
    // Two teeth of initial phase leave the stopped blades leaning out
    // above their shafts, as in the fourth-landing glass plate.
    rotor.rotation.x = side * (angle + 2 * tau / 23);
    const exposure = T.MathUtils.smoothstep(rpm, 130, 980);
    motion.opacity = .39 * exposure;
    m.propeller.opacity = 1 - .52 * exposure;
    sweep.visible = second.visible = motion.opacity > 0;
  };
}

export function createWrightDrive(root, m) {
  const crank = engine(root, m);
  const fan = plumbing(root, m);
  const chains = [], props = [];
  for (const side of [-1, 1]) {
    const x = side < 0 ? -.284 : -.245;
    chains.push(rollerChain(root, m, x, side));
    props.push(propeller(root, m, side, x));
  }
  return ({ propAngle = 0, rpm = 0, time = 0 }) => {
    crank(propAngle * 23 / 8);
    fan.rotation.x = time * 67;
    for (const advance of chains) advance(propAngle);
    for (const spin of props) spin(propAngle, rpm);
  };
}
