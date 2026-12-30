import * as T from "three";
import { bake, group, part, plate, rod, ring, v, wire } from "./griffin-hardware.js";
import { events as e } from "./vostok-events.mjs";

const pi = Math.PI, { smoothstep: smooth, lerp } = T.MathUtils;
const material = color => new T.MeshStandardMaterial({ color, roughness: .8, side: T.DoubleSide });

// A scalloped, vented canopy. The 2πr² hemisphere is an approximation
// from fabric area. Gores bulge between load tapes, with a rolled hem.
// Lines run from the riser to the moving skirt, even during deflation.
function canopy(parent, area, orange, count, length, y) {
  const r = Math.sqrt(area / (2 * pi));
  const suspension = group(parent, 0, y), fabric = group(suspension);
  suspension.name = (orange ? "Orange" : "White") + " canopy · " + area + " m²";
  const colors = orange ? [0xea551f, 0xff7323, 0xfc6720] : [0xfff7e8, 0xeae5d7, 0xfff1d5];
  const panels = colors.map(material);
  const tape = material(orange ? 0xa83817 : 0xbbb9b1);
  for (let i = 0; i < count; i++) {
    const panel = group(fabric);
    panel.rotation.y = i * 2 * pi / count;
    const shape = new T.PlaneGeometry(1, 1, 8, 12);
    const { position, uv } = shape.attributes;
    for (let k = 0; k < position.count; k++) {
      const a = uv.getX(k) * 2 * pi / count, b = uv.getY(k) * (pi / 2 - .084);
      const fold = Math.sin(pi * uv.getX(k)) ** 2 * (.072 + .015 * Math.sin(7 * b + i));
      const radius = (1 + fold) * Math.cos(b);
      position.setXYZ(k, Math.sin(a) * radius, Math.sin(b) + fold, Math.cos(a) * radius);
    }
    shape.computeVertexNormals();
    part(panel, shape, panels[(i * 7 + Math.floor(i / 5)) % 3]);
    wire(panel, Array.from({ length: 9 }, (_, j) => {
      const a = j * (pi / 2 - .084) / 8;
      return [0, Math.sin(a), Math.cos(a)];
    }), .004, tape);
  }
  ring(fabric, 0, .996, 0, .084, .008, tape).rotation.x = pi / 2;
  ring(fabric, 0, .008, 0, 1, .006, tape).rotation.x = pi / 2;
  bake(fabric);
  const geometry = new T.BufferGeometry();
  const points = new T.BufferAttribute(new Float32Array(count * 12), 3);
  geometry.setAttribute("position", points);
  const cords = new T.LineSegments(geometry, new T.LineBasicMaterial({
    color: 0xc5c0ad, transparent: true, opacity: .82, depthWrite: false,
  }));
  cords.frustumCulled = false;
  suspension.add(cords);
  return (open, inflation, angle, down = 0, height = 0) => {
    suspension.visible = open > 0;
    if (!suspension.visible) return;
    const width = r * Math.sqrt(open) * lerp(.05, 1, inflation) * (1 - .34 * down);
    const drop = lerp(length * open, .074 - y - height, down);
    const drift = (angle < 0 ? -1 : 1) * length * .8 * down;
    suspension.rotation.x = angle * (1 - down);
    fabric.position.set(0, drop, drift);
    fabric.scale.set(width, r * open * (1.38 - .38 * inflation) * (1 - .94 * down), width);
    for (let i = 0; i < count; i++) {
      const a = i * 2 * pi / count;
      const x = Math.sin(a) * width, z = Math.cos(a) * width + drift;
      const h = Math.max(.07 - y - height, drop * .41 - down * length * .46);
      points.setXYZ(4 * i, 0, 0, 0);
      points.setXYZ(4 * i + 1, x * .41, h, z * .41);
      points.setXYZ(4 * i + 2, x * .41, h, z * .41);
      points.setXYZ(4 * i + 3, x, drop, z);
    }
    points.needsUpdate = true;
  };
}

function emergencySeat(gear, m) {
  const seat = group(gear);
  seat.name = "Ejection seat";
  plate(seat, 0, .04, -.231, .49, 1.21, .086, m.enamel, .018);
  plate(seat, 0, -.36, -.025, .478, .081, .422, m.enamel, .025);
  plate(seat, 0, .51, -.164, .34, .256, .09, m.graphite, .037);
  for (const s of [-1, 1]) {
    const x = .208 * s;
    rod(seat, v(x, -.514, -.268), v(x, .56, -.268), .063, m.alloy, .063, 20);
    rod(seat, v(x, -.564, -.268), v(x, -.514, -.268), .061, m.copper, .04, 20);
    plate(seat, x, -.232, .038, .032, .303, .38, m.alloy, .009);
    rod(seat, v(x, -.328, .093), v(x, -.76, .167), .022, m.steel);
    plate(seat, x * .7, -.765, .169, .153, .033, .161, m.graphite, .01);
    wire(seat, [[x, .21, -.271], [x, -.12, -.27], [x, -.2, .06], [x, -.13, .22]], .014, m.copper);
  }
  return bake(seat);
}

// Only the recovery hardware is modelled. The independent pilot track
// terminates at the harness, with the seat and pack released separately.
export function recoveryGear(parent, m, centre, elevation) {
  const gear = group(parent, 0, centre);
  const seat = emergencySeat(gear, m);
  const harness = group(gear);
  harness.name = "Recovery harness";
  const canvas = material(0x545a49), webbing = material(0xe8cc97), safety = material(0xd94c16);
  plate(harness, 0, .105, -.071, .36, .59, .142, canvas, .045);
  for (const side of [-1, 1]) {
    const x = side * .136;
    wire(harness, [[x, -.26, -.033], [x, .359, -.135], [x, .519, .01], [0, .65, 0]], .025, webbing);
    plate(harness, x, .097, .025, .086, .453, .042, safety, .012);
    rod(harness, v(x, -.27, .024), v(x, -.727, .095), .014, webbing);
    ring(harness, x, -.746, .095, .044, .01, m.alloy);
    plate(harness, x, .33, .062, .073, .08, .023, m.steel);
  }
  for (const y of [-.194, -.065, .178]) plate(harness, 0, y, .044, .385, .042, .028, webbing);
  plate(harness, 0, -.066, .08, .077, .063, .03, m.steel, .009);
  ring(harness, 0, .635, 0, .041, .011, m.steel);
  bake(harness);
  const kit = group(gear);
  kit.name = "NAZ survival pack";
  plate(kit, 0, 0, 0, .311, .172, .212, safety, .023);
  for (const x of [-.09, .09]) plate(kit, x, 0, 0, .04, .186, .218, canvas, .006);
  bake(kit);

  const recovery = group(parent, 0, centre), sphere = group(parent, 0, centre);
  const drogue = canopy(recovery, 2, false, 12, 3.64, .65);
  const main = canopy(recovery, 83.5, true, 24, 8.42, .65);
  const reserve = canopy(recovery, 56, true, 20, 7.3, .65);
  const pilot = canopy(sphere, 1.5, false, 12, 3.63, 1.15);
  const brake = canopy(sphere, 18, false, 16, 6.48, 1.15);
  const white = canopy(sphere, 574, false, 40, 22.2, 1.15);
  function update(t, offset, clearance) {
    gear.visible = t >= e.hatch;
    gear.position.y = recovery.position.y = centre - clearance;
    gear.rotation.x = (pi / 2 - elevation) * (1 - smooth(t, e.eject + .12, e.drogue));
    const free = Math.max(0, t - e.main);
    seat.visible = free < 10;
    seat.position.set(-.15 * free, -4 * free ** 2, -.66 * free);
    seat.rotation.z = free * .87;
    const lost = Math.max(0, t - e.kit);
    kit.visible = lost < 9;
    kit.position.set(0, -.28 - 4.6 * lost ** 2, .066 + .23 * lost);
    kit.rotation.x = 1.5 * lost;

    const open = (start, delay = 0, duration = 1) => smooth(t, start + delay, start + delay + duration);
    const fall = open(e.land, .24, 6.4), sway = .03 * Math.sin(.72 * t);
    drogue(open(e.drogue, 0, .34) * (1 - open(e.main, 0, .31)), open(e.drogue, .16, .38), sway);
    const second = open(e.reserveOpen, 0, 4);
    main(open(e.main), open(e.main, .56, 1.24), sway - .52 * second, fall, .8);
    // The automatic reserve initially streamed, then finally filled.
    reserve(open(e.reserve, 0, 1.8), second, .82 - .26 * second + sway, fall, .8);
    sphere.position.copy(offset);
    sphere.position.y += centre;
    pilot(open(e.eject, .4, .45) * (1 - open(e.capsuleDrogue, 0, .36)), open(e.eject, .54, .49), sway);
    brake(open(e.capsuleDrogue, 0, .7) * (1 - open(e.capsuleMain, 0, .48)), open(e.capsuleDrogue, .24), sway);
    white(open(e.capsuleMain, 0, 1.16), open(e.capsuleMain, .8, 1.52),
      .056 + sway, open(e.capsuleLand, .21, 8.45), 1.15);
  }
  return { recovery, harness, seat, kit, sphere, update };
}
