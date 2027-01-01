import * as T from "three";
import { soyuzSiteHistory } from "../rendering/soyuz-site-history.js";
import { bake, group, part, plate, rod, v, wire } from "./griffin-hardware.js";
import { createTyuratamSite } from "./sputnik-site.js";
import { sitePart, tulipHardware } from "./sputnik-tulip.js";
import { events as e, soyuz5 } from "./soyuz-events.mjs";

const { smoothstep: smooth, degToRad } = T.MathUtils;
const sides = [-1, 1];

// Additional work levels up to the orbital compartment. Each floor has
// a semicircular cutout for the vehicle, an open back to the lift and
// two sliding rails carried by the vertical truss.
function landing(bridge, m, y, radius) {
  const w = 2.74, back = 4.92;
  const shape = new T.Shape();
  shape.moveTo(.18, -w);
  shape.lineTo(back, -w);
  shape.lineTo(back, -.93);
  shape.lineTo(2.86, -.93);
  shape.lineTo(2.86, .93);
  shape.lineTo(back, .93);
  shape.lineTo(back, w);
  shape.lineTo(.18, w);
  shape.lineTo(.18, radius);
  shape.absarc(.18, 0, radius, Math.PI / 2, -Math.PI / 2, true);
  shape.closePath();
  const floor = new T.ExtrudeGeometry(shape, { depth: .104, bevelEnabled: false, curveSegments: 32 });
  part(bridge, floor.rotateX(-Math.PI / 2), m.iron, 0, y);
  for (const sign of sides) {
    const z = w * sign;
    for (const x of [.2, 1.37, 2.56, 3.76, back]) {
      rod(bridge, v(x, y + .07, z), v(x, y + 1.15, z), .033, m.paint);
      plate(bridge, x, y - .053, sign * 2.26, .118, .18, 1.025, m.paint);
    }
    for (const h of [-.04, .58, 1.14]) {
      const r = h < 0 ? .086 : .03;
      rod(bridge, v(.2, y + h, z), v(back - .016, y + h, z), r, m.paint);
      rod(bridge, v(.2, y + h, z - sign * .01), v(.2, y + h, sign * (radius + .04)), r, m.paint);
      rod(bridge, v(back, y + h, z - sign * .01), v(back, y + h, sign * .84), r, m.paint);
    }
    plate(bridge, 2.56, y + .15, z, 4.81, .15, .057, m.ochre);
    plate(bridge, 3.13, y - .164, sign * 1.97, 3.89, .12, .15, m.steel);
    rod(bridge, v(1.57, y - .19, sign * 2.02), v(4.04, y - 1.12, sign * 1.13), .075, m.paint);
    for (let k = 1; k <= 3; ++k)
      rod(bridge, v(1.57 + .62 * k, y - .19 - .23 * k, sign * (2.02 - .22 * k)),
        v(1.57 + .62 * k, y - .17, sign * 1.97), .039, m.steel);
  }
}

// Yeliseyev recalls boarding through a plastic enclosure around the
// fairing hatch. The first tower is 45° off the hatch azimuth. Its
// upper deck carries the whole windbreak away when it retracts.
function shelter(deck, m) {
  const hood = sitePart(group(deck, 0, 33.384), "Boarding shelter",
    "A plastic enclosure sheltered the shroud opening. The crew removed their winter clothes here before climbing into the orbital module.");
  hood.rotation.y = Math.PI / 4;
  const sheet = new T.MeshStandardMaterial({
    color: 0xe4ebde, roughness: .49, transparent: true, opacity: .82,
    depthWrite: false, side: T.DoubleSide, forceSinglePass: true,
  });
  for (const s of sides) {
    const x = .61 * s;
    for (const z of [1.91, 2.86]) {
      plate(hood, x, .025, z, .118, .05, .123, m.iron);
      rod(hood, v(x, .05, z), v(x, 1.78, z), .024, m.steel);
      rod(hood, v(x, 1.78, z), v(0, 1.95, z), .024, m.steel);
    }
    rod(hood, v(x, 1.78, 1.91), v(x, 1.78, 2.86), .026, m.steel);
    const roof = new T.PlaneGeometry(.61 / Math.cos(.272), 1.02).rotateX(-Math.PI / 2);
    part(hood, roof, sheet, x / 2, 1.892, 2.384).rotation.z = -.272 * s;
    // Gathered side curtains, with folds that catch the low winter sun.
    const curtain = new T.PlaneGeometry(.97, 1.75, 48, 6);
    const pos = curtain.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i), y = pos.getY(i);
      pos.setZ(i, .035 * Math.sin(63 * u + .7 * y) + .033 * Math.cos(3 * y));
    }
    curtain.computeVertexNormals();
    part(hood, curtain, sheet, x, .9, 2.385).rotation.y = s * Math.PI / 2;
    plate(hood, x * .66, .892, 2.86, .398, 1.73, .029, sheet);
    rod(hood, v(x * .34, .03, 2.875), v(x * .34, 1.742, 2.875), .016, m.zinc);
  }
  rod(hood, v(0, 1.95, 1.91), v(0, 1.95, 2.86), .025, m.steel);
  rod(hood, v(-.618, 1.78, 2.86), v(.618, 1.78, 2.86), .058, m.paint);
  bake(hood);
}

// Each of the older R-7 tower bases carries a taller head. The paired
// bridges part before the towers lower to the cradles on opposite sides.
function gantry(tower, m, elevator) {
  const frame = group(tower);
  const corner = (y, side, edge) => v(-6.48 + edge * .65, y, side * .83);
  const top = 35.38;
  for (const sign of sides) {
    for (const edge of sides) {
      rod(frame, corner(18.6, sign, edge), corner(top, sign, edge), .093, m.paint);
      for (let i = 0; i < 11; ++i) {
        const bottom = 18.6 + i * (top - 18.6) / 11, h = bottom + (top - 18.6) / 11;
        const a = corner(bottom, sign, edge);
        if (edge > 0) {
          rod(frame, a, corner(bottom, sign, -edge), .064, m.paint);
          rod(frame, a, corner(h, sign, -edge), .051, m.paint);
        }
        if (sign > 0) {
          rod(frame, a, corner(bottom, -sign, edge), .061, m.paint);
          rod(frame, a, corner(h, -sign, edge), .047, m.paint);
        }
      }
    }
    for (const z of [1.02, 1.29, 1.49])
      rod(frame, v(-6.42, 18.6, z * sign), v(-6.42, 34.91, z * sign), .076, m.steel);
    for (let i = 0; i <= 8; i++)
      rod(frame, v(-6.48, 18.6 + 2 * i, sign * .8), v(-6.48, 18.6 + 2 * i, sign * 1.68), .072, m.paint);
    if (elevator) {
      rod(frame, v(1.24, 0, .73 * sign), v(-4.96, 18.6, .73 * sign), .074, m.steel);
      rod(frame, v(-4.96, 18.6, .73 * sign), v(-4.96, top, .73 * sign), .074, m.steel);
    }
  }
  for (const y of [22.74, 26.95, 30.55, 33.28]) {
    for (const s of sides) {
      plate(frame, -5.88, y - .31, s * 1.97, 3.72, .19, .258, m.paint);
      rod(frame, v(-6.41, y - 1.84, s * .88), v(-6.17, y - .38, s * 2.07), .081, m.iron);
    }
  }
  plate(frame, -6.48, top, 0, 1.62, .21, 2.15, m.iron);
  bake(frame);
  const deck = sitePart(group(tower, -9.6), "Work platforms",
    "The upper walkway gives access to the orbital module. Before launch the decks slide clear of the shroud.");
  for (const [y, radius] of [[22.74, 1.52], [26.95, 1.53], [30.55, 1.75], [33.28, 1.76]])
    landing(deck, m, y, radius);
  bake(deck);

  let car;
  if (elevator) {
    shelter(deck, m);
    car = sitePart(group(tower), "Access lift", "The crew rode up the service gantry and entered through the orbital module.");
    for (const h of [0, 2.14]) plate(car, 0, h, 0, 1.44, .117, 1.48, m.iron);
    for (const s of sides) {
      plate(car, 0, .55, s * .716, 1.43, .984, .055, m.paint);
      for (let i = -2; i <= 2; ++i)
        rod(car, v(.335 * i, 1, s * .73), v(.335 * i, 2.14, s * .73), .028, m.steel);
    }
    plate(car, .67, 1.05, 0, .064, 2.1, 1.44, m.paint);
    plate(car, .72, 1.57, 0, .066, .67, .98, m.window);
    bake(car);
  }
  return t => {
    deck.position.x = -9.6 + 1.62 * smooth(t, e.retract, e.retract + 35);
    if (car) {
      // Park above the folding axis so the cabin floor never sweeps
      // down through the turntable when its tower lowers.
      const y = 33.32 - 24.87 * smooth(t, e.retract, e.retract + 75);
      car.position.set(1.99 - 6.20 * Math.min(1, y / 18.6), y, 0);
    }
    tower.rotation.z = -1.68 * smooth(t, e.towers, e.towers + 66);
  };
}

function blockIMast(parent, m) {
  const root = group(parent);
  root.rotation.y = Math.PI;
  for (const s of sides) {
    plate(root, 6.3, 6.63, .59 * s, 1.21, 1.26, .32, m.paint);
    rod(root, v(6.3, 7.2, 0), v(6.3, 7.2, s * .86), .33, m.iron);
  }
  const mast = sitePart(group(root, 6.3, 7.2), "Block I umbilical",
    "A second mast carries the upper stage connections. It withdraws before the engines start.");
  for (const s of sides) {
    rod(mast, v(0, 0, .27 * s), v(-3.66, 26.1, .13 * s), .072, m.paint);
    wire(mast, [[-.18, 0, .076 * s], [-1.37, 8.38, .086 * s], [-2.19, 14.04, .09 * s],
      [-3.39, 23.4, .087 * s], [-3.69, 25.83, .067 * s], [-4.21, 26.15, .067 * s],
      [-4.95, 26.15, .067 * s]], .052, m.rubber);
  }
  for (let i = 1; i < 23; ++i) {
    const u = i / 23;
    plate(mast, -3.66 * u, 26.1 * u, 0, .129, .133, .63 - .262 * u, m.steel);
  }
  plate(mast, -4.07, 26.04, 0, .94, .27, .34, m.ochre);
  bake(mast);
  return mast;
}

// Continue the two tanker sidings into the transporter line at the west
// edge of the modelled yard. The declassified frame ends here. Only the
// main track can be resolved on the coarser tile beyond it.
function railApproach(parent, m) {
  const track = sitePart(group(parent), "Rail approach",
    "The transporter brought the launcher from the west. The outer sidings served the tank wagons. The turnout positions are estimates.");
  const gauge = .762;
  for (const side of [-1, 0, 1]) {
    const length = side < 0 ? 79 : side > 0 ? 94 : 108;
    const centre = d => 9 * side * (1 - smooth(d, 0, length));
    const line = group(track);
    // Bend a continuous strip across the turnout. Shared cross sections
    // keep neighbouring metre-long segments from overlapping in the curves.
    const strip = (start, limit, y, offset, width, finish) => {
      let end = length;
      while (side && Math.abs(centre(end - 1)) <= limit) --end;
      const span = end - start;
      const g = new T.BoxGeometry(span, finish === m.zinc ? .08 : .1, width, span);
      const { position } = g.attributes;
      for (let j = 0; j < position.count; j++) {
        const d = start + span / 2 - position.getX(j);
        position.setZ(j, position.getZ(j) + centre(d));
        // Lower each siding slightly as it merges into the main line.
        if (side) {
          const drop = finish === m.zinc && side > 0 ? .024 : .012;
          position.setY(j, position.getY(j) - drop * smooth(d, 0, 30));
        }
      }
      g.computeVertexNormals();
      part(line, g, finish, -250 - start - span / 2, y, offset);
    };
    // Sidings stop where they meet the through track. The yard stops
    // at -248 on sidings, -249 for the main rails and -250 for its bed.
    strip(side ? -2 : 0, 2.5, 5.899, 0, side ? 3.48 : 4.65, m.ballast);
    for (const hand of sides)
      strip(side ? -2 : -1, .1, 5.99, hand * gauge, side ? .12 : .15, m.zinc);
    for (let i = -1; i < length; ++i) {
      const z = centre(i);
      if (side && Math.abs(z) <= 2.5) break;
      const angle = Math.atan(centre(i + 1) - z);
      plate(line, -250 - i, 5.967, z, .21, .061, 2.43, m.iron).rotation.y = angle;
    }
  }
  bake(track);
  for (const mesh of track.children) {
    // Blend onto the registered rail spur before the height grid rises.
    const { position: points, uv } = mesh.geometry.attributes;
    const colors = new T.BufferAttribute(new Float32Array(points.count * 4), 4);
    for (let i = 0; i < points.count; i++) {
      colors.setXYZW(i, 1, 1, 1, smooth(points.getX(i), -358, -295));
      if (mesh.material === m.ballast) uv.setXY(i, points.getX(i) / 8, points.getZ(i) / 8);
    }
    mesh.geometry.setAttribute("color", colors);
    mesh.material = mesh.material.clone();
    mesh.material.vertexColors = mesh.material.transparent = true;
    mesh.renderOrder = -4;
    mesh.castShadow = false;
  }
}

function periodTerrain(relief) {
  // The yard shares the relief material. The infill delegates to its
  // compile hook too, so install the geographic correction only once.
  const material = relief.material;
  for (const inset of relief.children) {
    if (inset.material === material) continue;
    // Vostok's infill has the same top-level compile callback. Separate
    // their WebGL programs even when switching missions in one session.
    const key = inset.material.customProgramCacheKey();
    inset.material.customProgramCacheKey = () => key + ":1969";
  }
  const compile = material.onBeforeCompile;
  material.onBeforeCompile = shader => {
    compile(shader);
    shader.fragmentShader = soyuzSiteHistory + shader.fragmentShader.replace(
      "float r = length(metres);",
      `float r = length(metres);
      vec2 ll = vec2(63.3422,45.92) + (vMapUv - .5) * vec2(.3614,.252);
      orbital.rgb = soyuzSteppe(orbital.rgb, ll, map, vMapUv, vec2(28.01,28.02));
      // Ease the colour change from the mono aerial to the modern tile.
      // Preserve some soil texture where a 10 m pixel fills the frame.
      if (r < 1150.) {
        float grain = .13 * soyuzSoil(metres / 4.) + .1 * soyuzSoil(metres / 12.);
        orbital.rgb *= mix(vec3(.65,.78,.92) + grain, vec3(1.), smoothstep(235.,1150.,r));
      }`,
    );
  };
}

function install(parent, m, yaw) {
  m.lamp.color.set(0xe8e4cf);
  m.window.color.set(0x415d6b);
  m.road.color.set(0xa59e94);
  m.ballast.color.set(0xb1a795);
  m.shed.color.set(0xb4b6b1);
  railApproach(parent, m);
  const { towers, cable, connectors, guides, arms } = tulipHardware(parent, m, yaw, 1.65);
  const extend = towers.map((tower, i) => gantry(tower, m, i === 0));
  const upper = blockIMast(cable.parent, m);
  const relief = parent.parent.children.find(node => node.material?.defines?.DAYLIGHT_SITE);
  periodTerrain(relief);
  const descriptions = {
    "Access tower": "Twin gantries support the work platforms alongside Block I and the Soyuz shroud.",
    "Lower guide": "A fork on each block protects its rudder and keeps the tail aligned during the countdown.",
    "Air and cold connectors": "Each connection must swing clear of the departing boosters.",
  };
  parent.parent.traverse(node => {
    if (node.material?.emissiveMap) node.material.emissive.set(0);
    const info = node.userData.inspection;
    if (!info) return;
    info.facts = "Soyuz 5 · Baikonur · Site 1/5";
    if (descriptions[info.name]) info.description = descriptions[info.name];
  });
  return t => {
    for (const move of extend) move(t);
    upper.rotation.z = -1.63 * smooth(t, e.mast, e.mast + 12);
    cable.rotation.z = -1.29 * smooth(t, e.mast, e.mast + 4);
    for (const coupling of connectors) coupling.rotation.z = .66 * smooth(t, e.thrust, e.thrust + .47);
    for (const fork of guides) fork.rotation.z = .79 * smooth(t, e.lift, e.lift + .92);
    for (const arm of arms) arm.rotation.z = -.64 * smooth(t, e.lift, e.lift + 2.01);
  };
}

export function createSoyuzSite(parent) {
  const yaw = degToRad(45 - soyuz5.heading);
  return createTyuratamSite(parent, { yaw, daylight: true, tankWagons: false, install });
}
