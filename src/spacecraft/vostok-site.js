import * as T from "three";
import { bake, group, part, plate, rod, texture, v } from "./griffin-hardware.js";
import { createTyuratamSite } from "./sputnik-site.js";
import { sitePart, tulipHardware } from "./sputnik-tulip.js";
import { events as e, vostok1 } from "./vostok-events.mjs";
export { createRecoverySite } from "./vostok-fields.js";

const { smoothstep, degToRad } = T.MathUtils;
const sides = [-1, 1];

// Launch protection over the east lip. The replay leaves the net in place
// during ignition. Mipmaps limit aliasing as the view pulls back.
function catchNet(parent, m) {
  const frame = sitePart(group(parent), "Emergency net",
    "A safety net above the exhaust channel could catch an ejected seat in a pad emergency. A water line protected the mesh from the exhaust.");
  const x = 22.8, y = 7.7, z = -18, w = 12.8, d = 24;
  for (const end of [z, z + d]) {
    const root = v(19.5, 4.2, end), tip = v(x + w, y, end);
    rod(frame, v(19.5, y, end), tip, .106, m.paint);
    rod(frame, root, tip, .12, m.paint, .085);
    for (let j = 0; j < 9; j++) {
      const a = root.clone().lerp(tip, j / 9);
      rod(frame, a, v(a.x, y - .045, end), .067, m.paint);
      rod(frame, a, v(a.x + 1.78, y, end), .042, m.steel);
    }
    for (let i = 0; i <= 8; i++) {
      rod(frame, v(x + 1.6 * i, y, end), v(x + 1.6 * i, y + .19, end), .04, m.ochre);
    }
  }
  for (const at of [x, x + w]) rod(frame, v(at, y, z), v(at, y, z + d), .066, m.steel);
  rod(frame, v(x, y, z), v(21.85, 6.16, z), .081, m.zinc);
  bake(frame);

  const cells = texture(64, 64, c => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 64, 2);
    c.fillRect(0, 0, 2, 64);
  });
  cells.wrapS = cells.wrapT = T.RepeatWrapping;
  cells.repeat.set(w / .4, d / .4);
  const net = new T.PlaneGeometry(w, d, 32, 60).rotateX(-Math.PI / 2);
  const { position } = net.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = 2 * position.getX(i) / w, a = 2 * position.getZ(i) / d;
    position.setY(i, -1.14 * (1 - u * u) * (1 - a * a));
  }
  net.computeVertexNormals();
  const material = new T.MeshStandardMaterial({
    map: cells, color: 0x4e514d, side: T.DoubleSide, transparent: true, depthWrite: false,
  });
  part(frame, net, material, x + w / 2, y, z + d / 2);
}

// The seat opening faces the trench. The west-side erector carries a
// wraparound floor which parts across the rail axis before it can withdraw.
function boardingDeck(boom, m, side) {
  const half = group(boom, 15.9, 24.1);
  const shape = new T.Shape();
  shape.moveTo(-6.91, .02);
  shape.lineTo(-1.47, .02);
  shape.absarc(0, 0, 1.47, Math.PI, 0, true);
  shape.lineTo(2.85, .02);
  shape.lineTo(2.85, 2.14);
  shape.lineTo(1.82, 2.9);
  shape.lineTo(-6.91, 2.9);
  shape.closePath();
  const floor = new T.ExtrudeGeometry(shape, { depth: .11, bevelEnabled: false, curveSegments: 24 });
  part(half, floor.rotateX(-Math.PI / 2), m.iron, 0, -.11);
  const at = (x, z, h = 0) => v(x, h, -z);
  const corners = [[-6.9, 1.1], [-6.9, 2.84], [-4.7, 2.84], [-2.5, 2.84], [-.3, 2.84],
    [1.8, 2.84], [2.8, 2.1], [2.8, 1.3], [2.8, .1]];
  for (const [i, [x, z]] of corners.entries()) {
    rod(half, at(x, z), at(x, z, 1.1), .034, m.paint);
    if (!i) continue;
    const [px, pz] = corners[i - 1];
    for (const h of [-.14, .53, 1.09])
      rod(half, at(x, z, h), at(px, pz, h), h < 0 ? .09 : .029, m.paint);
  }
  for (let i = 0; i < 12; i++) {
    plate(half, -6.5 + .73 * i, -.16, -2.22, .085, .16, 1.19, m.paint);
    plate(half, -6.5 + .73 * i, .035, -2.81, .59, .06, .071, m.ochre);
  }
  rod(half, at(-6.85, 2.11, -1.82), at(1.73, 2.11, -.19), .094, m.paint);
  for (let i = 0; i < 9; i++) {
    const x = -6.85 + .95 * i, h = -1.82 + .18 * i;
    rod(half, at(x, 2.11, h), at(x + .85, 2.11, -.15), .056, m.steel);
    rod(half, at(x, 2.11, h), at(x, 2.11, -.15), .05, m.paint);
  }
  half.scale.z = -side;
  return bake(half);
}

function erector(parent, m) {
  const car = sitePart(group(parent), "Vostok transporter-erector",
    "A lift carried the crew to the spacecraft. The rail-mounted erector had to withdraw before ignition.");
  const base = group(car);
  plate(base, -15.32, 7.28, 0, 7.94, .79, 3.18, m.paint);
  plate(base, -15.32, 7.77, 0, 8.26, .2, 3.38, m.iron);
  for (const s of sides) {
    plate(base, -21.0825, 7.15, s * 1.14, 3.585, .53, .56, m.iron);
    for (const x of [-21.7, -20.56, -13.5, -12.36]) {
      rod(base, v(x, 6.532, .5 * s), v(x, 6.532, .88 * s), .43, m.black, .43, 20);
      rod(base, v(x, 6.532, .88 * s), v(x, 6.532, 1.1 * s), .19, m.steel, .19, 18);
    }
    rod(base, v(-15.9, 8.56, s * .8), v(-15.9, 8.56, s * 1.64), .61, m.iron);
    rod(base, v(-15.9, 8.56, s * 1.64), v(-15.9, 8.56, s * 1.7), .35, m.ochre);
    plate(base, -15.9, 8.18, s * 1.48, 1.66, .74, .3, m.paint);
    // The carriage steps stay with the train so the track remains clear.
    const start = v(-22.3, 6.24, s * .76), end = v(-18.89, 8.48, s * .76);
    for (const h of [0, 1.11]) {
      rod(base, start.clone().setY(start.y + h), end.clone().setY(end.y + h), h ? .033 : .087, m.paint);
    }
    for (let i = 0; i < 12; i++) {
      const p = start.clone().lerp(end, i / 11);
      if (!(i % 3) || i === 11) rod(base, p, p.clone().setY(p.y + 1.11), .032, m.paint);
      if (s > 0) plate(base, p.x, p.y, 0, .33, .09, 1.51, m.iron);
    }
  }
  bake(base);

  const boom = group(car, -15.9, 8.56), frame = group(boom);
  const rail = (u, x, z) => v(8.26 * u + x, u * 24.1, z);
  for (const s of sides) {
    for (const x of [-.78, .72]) {
      rod(frame, rail(0, x, s), rail(1.09, x, s), .106, m.paint);
      for (let i = 0; i < 15; i++) {
        const a = i / 14, b = (i + 1) / 14, p = rail(a, x, s);
        if (s > 0 && i < 14) rod(frame, p, rail(a, x, -s), .084, m.paint);
        if (x > 0) {
          rod(frame, p, rail(a, -.78, s), .068, m.paint);
          rod(frame, p, rail(b, -.78, s), .052, m.paint);
        } else if (i < 14) rod(frame, p, rail(b, x, -s), .046, m.paint);
      }
    }
    rod(frame, rail(0, -1, s * .72), rail(1.08, -1, s * .72), .047, m.steel);
    rod(frame, rail(0, .94, s * .46), rail(1, .94, s * .46), .06, m.rubber);
    // The boarding floor is carried by a transverse slide.
    for (const h of [22.28, 23.76]) {
      rod(frame, v(8.96, h, 0), v(8.96, h, 4.48 * s), .104, m.paint);
      rod(frame, v(7.37, h - .91, s), v(8.96, h, 4.25 * s), .069, m.steel);
    }
  }
  plate(frame, 8.09, 24.04, 0, 1.76, .12, 1.82, m.iron);
  plate(frame, 8.46, 26.29, 0, 3.01, .25, 2.38, m.paint);
  bake(frame);
  const lift = sitePart(group(boom), "Access lift",
    "The carriage ran up the inclined boom to the boarding platform beside hatch No. 1.");
  for (const h of [0, 2.15]) plate(lift, 0, h, 0, 1.87, .14, 1.8, m.iron);
  for (const s of sides) {
    plate(lift, 0, .54, s * .86, 1.78, 1.04, .086, m.paint);
    for (let i = -3; i <= 3; i++)
      rod(lift, v(i * .29, 1.05, s * .86), v(i * .29, 2.15, s * .86), .038, m.zinc);
  }
  bake(lift);
  const halves = sides.map(s => boardingDeck(boom, m, s));

  return t => {
    const u = 1 - smoothstep(t, e.retract, e.retract + 54)
      + .08 * smoothstep(t, e.erector, e.erector + 12);
    lift.position.copy(rail(u, -1.96, 0));
    const split = smoothstep(t, e.erector, e.erector + 12);
    halves.forEach((half, i) => half.position.z = sides[i] * 2.08 * split);
    boom.rotation.z = .54 * smoothstep(t, e.erector + 12, e.erectorClear);
    car.position.x = -93 * smoothstep(t, e.erector + 35, e.erectorClear + 140);
  };
}

function install(parent, m, yaw) {
  m.lamp.color.set(0xe8e4cf);
  m.window.color.set(0x486071);
  m.road.color.set(0xb4a899);
  m.ballast.color.set(0xb3a695);
  m.shed.color.set(0x8d928f);
  const { towers, cable, connectors, guides, arms } = tulipHardware(parent, m, yaw, 1.54);
  catchNet(parent, m);
  const withdraw = erector(parent, m);
  const descriptions = {
    "Access tower": "The twin service trusses carried the work platforms. They lowered after the erector withdrew.",
    "Lower guide": "Four guide forks released with the upper supports as the rocket rose.",
    "Air and cold connectors": "Connections to the side blocks fell away during the final rise to liftoff thrust.",
  };
  parent.parent.traverse(node => {
    if (node.material?.emissiveMap) node.material.emissive.set(0);
    const info = node.userData.inspection;
    if (!info) return;
    info.facts = "Vostok 1 · Tyuratam · Site 1/5";
    if (descriptions[info.name]) info.description = descriptions[info.name];
  });
  return t => {
    withdraw(t);
    for (const tower of towers) tower.rotation.z = -1.79 * smoothstep(t, e.towers, e.towers + 66);
    cable.rotation.z = -1.29 * smoothstep(t, e.mast, e.mast + 4);
    for (const coupling of connectors) coupling.rotation.z = .66 * smoothstep(t, e.thrust, e.thrust + .47);
    for (const fork of guides) fork.rotation.z = .79 * smoothstep(t, e.lift, e.lift + .92);
    // Range report p. 59: the trusses and guides moved together. At +0.4 s
    // measured arm travel was 3.5–4.1 degrees. Ease to the upright stop.
    for (const arm of arms) arm.rotation.z = -.64 * smoothstep(t, e.lift, e.lift + 2.01);
  };
}

export function createVostokSite(parent) {
  const yaw = degToRad(45 - vostok1.heading);
  return createTyuratamSite(parent, { yaw, daylight: true, install });
}
