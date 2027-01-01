import * as T from "three";
import { bake, group, part, plate, rod, v, wire } from "./griffin-hardware.js";

// An illustrative Il-18D in an early civil scheme. No particular airframe,
// registration or flight is implied. +X nose, +Y up, +Z starboard.
const pi = Math.PI;
const signs = [-1, 1];
const ivory = 0xf6f5ea, silver = 0xb6bfc6, blue = 0x22457b, red = 0xb32332;
const charcoal = 0x273242, steel = 0x8794a2, black = 0x161d29, gold = 0xffc13c;

// Longitudinal stations [x, horizontal radius, vertical radius, centre y].
const hull = [
  [-17.95, .043, .061, 1.06], [-17.46, .24, .253, 1.001], [-16.35, .506, .481, .852],
  [-14.16, .943, .903, .638], [-11.6, 1.393, 1.346, .346], [-9.1, 1.667, 1.629, .117],
  [-7.2, 1.75, 1.75, 0], [12.36, 1.75, 1.75, 0], [13.74, 1.72, 1.706, -.022],
  [14.66, 1.612, 1.59, -.086], [15.55, 1.456, 1.347, -.197],
  [16.31, 1.172, .968, -.331], [16.97, .867, .761, -.364],
  [17.46, .587, .53, -.376], [17.79, .348, .322, -.362], [17.95, 0, 0, -.349],
];

function station(x) {
  let i = 1;
  while (hull[i][0] < x) ++i;
  const a = hull[i - 1], b = hull[i];
  const at = k => T.MathUtils.lerp(a[k], b[k], (x - a[0]) / (b[0] - a[0]));
  return [at(1), at(2), at(3)];
}

function contour(x, y) {
  const [w, h, centre] = station(x);
  return w * Math.sqrt(Math.max(0, 1 - ((y - centre) / h) ** 2));
}

// Small batches of indexed panels. Duplicate the edges at changes in
// material so an anti-icing strip or window seam remains sharp up close.
function panels(parent, finish) {
  const positions = [], colors = [], indices = [], rgb = new T.Color();
  function strip(points, next, color) {
    const start = positions.length / 3;
    rgb.set(color);
    for (let i = 0; i < points.length; i++) {
      positions.push(...points[i], ...next[i]);
      colors.push(rgb.r, rgb.g, rgb.b, rgb.r, rgb.g, rgb.b);
      if (!i) continue;
      const k = start + i * 2;
      indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }
  function build() {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return part(parent, geo, finish);
  }
  return { strip, build };
}

function barrel(mesh, stations, paint, sides = 48) {
  // Insert the window stripe edges as actual radial stations.
  const angles = Array.from({ length: sides + 1 }, (_, i) => 2 * pi * i / sides);
  for (const y of [-.187, -.136, -.07, .281, .328, .35]) {
    const a = Math.asin(y);
    angles.push(a < 0 ? a + 2 * pi : a, pi - a);
  }
  angles.sort((a, b) => a - b);
  let previous;
  for (const [x, w, h, centre] of stations) {
    const ring = angles.map(a => [x, centre + h * Math.sin(a), w * Math.cos(a)]);
    if (previous) {
      let first = 0;
      for (let j = 1; j < ring.length; j++) {
        const shade = i => paint(x, Math.sin((angles[i] + angles[i - 1]) / 2));
        if (j + 1 === ring.length || shade(j) !== shade(j + 1)) {
          mesh.strip(previous.slice(first, j + 1), ring.slice(first, j + 1), shade(j));
          first = j;
        }
      }
    }
    previous = ring;
  }
}

// Shape each fuselage marking to the skin. A flat sign would float above
// the nose or disappear into the cylindrical shell at the edges.
function title(parent, sign, text, x, y, w, h, color) {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = w > 3 ? 1024 : 464;
  canvas.height = 128;
  const c = canvas.getContext("2d");
  c.font = "bold 121px Arial, sans-serif";
  c.fillStyle = color;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, canvas.width / 2, 69, canvas.width - 28);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const label = new T.PlaneGeometry(w, h, 16, 8);
  const pos = label.attributes.position;
  for (let i = 0; i < pos.count; ++i) {
    const a = x + sign * pos.getX(i), b = y + pos.getY(i);
    pos.setXYZ(i, a, b, sign * (contour(a, b) + .012));
  }
  label.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .59 });
  part(parent, label, mat);
}

function cabin(body, shell, kit) {
  barrel(shell, hull, (x, y) => {
    if (x > 17.49) return charcoal;
    if (x < -12.5 || x >= 16.31) return y < -.16 ? silver : ivory;
    if (y > .35 || y > .281 && y < .328 || y > -.136 && y < -.07) return ivory;
    return y > -.187 ? blue : silver;
  }, 80);
  for (const s of signs) {
    const skin = (x, y, r = .017) => [x, y, s * (contour(x, y) + r)];
    function seam(x1, y1, x2, y2, r = .014, m = kit.dark) {
      rod(body, v(...skin(x1, y1, .023)), v(...skin(x2, y2, .023)), r, m, r, 6);
    }
    // The forward panes wrap up and over the narrowing nose. Sample
    // each edge along the actual section to avoid burying a flat pane.
    const corners = [
      [13.782, .218, 13.762, .664], [14.642, .243, 14.526, .738],
      [15.517, .41, 15.214, .972], [16.442, .745, 15.614, 1.185],
      [16.955, pi / 2, 15.798, pi / 2],
    ];
    for (let j = 1; j < corners.length; j++) {
      const point = (u, h) => {
        const at = k => T.MathUtils.lerp(corners[j - 1][k], corners[j][k], u);
        const x = T.MathUtils.lerp(at(0), at(2), h), a = T.MathUtils.lerp(at(1), at(3), h);
        const [w, r, centre] = station(x);
        return [x, centre + (r + .028) * Math.sin(a), s * (w + .028) * Math.cos(a)];
      };
      let last;
      for (let k = 0; k <= 6; k++) {
        const col = Array.from({ length: 7 }, (_, q) => point(k / 6, q / 6));
        if (last) {
          shell.strip(last, col, black);
          for (const q of [0, 6]) rod(body, v(...last[q]), v(...col[q]), .022, kit.grey, .022, 5);
        }
        // The two windscreen halves share a single centre mullion.
        if (j === 1 && !k || k === 6 && (j < corners.length - 1 || s > 0))
          wire(body, col, .024, kit.grey);
        last = col;
      }
    }
    for (let j = 0; j < 30; ++j) {
      const x = 11.372 - j * .759;
      if (Math.abs(x + 8.39) < .48 || Math.abs(x - 1.45) < .41) continue;
      const z = s * contour(x, .184);
      const p = group(body, x, .184, z);
      p.rotation.x = -.101 * s;
      p.scale.x = .929;
      rod(p, v(0, 0, -.038 * s), v(0, 0, .023 * s), .223, kit.grey, .223, 20);
      rod(p, v(0, 0, .022 * s), v(0, 0, .033 * s), .192, kit.glass, .192, 20);
    }
    for (const x of [-8.39, 1.45, 12.45]) {
      const bottom = x === 1.45 ? -.25 : -.68;
      for (const side of signs) {
        const a = x + .395 * side;
        const edge = Array.from({ length: 10 }, (_, i) => skin(a, T.MathUtils.lerp(bottom, .961, i / 9), .023));
        wire(body, edge, .014, kit.dark);
      }
      for (const h of [bottom, .961]) seam(x - .395, h, x + .395, h);
      seam(x - .16, .005, x + .073, .005, .028, kit.grey);
      const r = s * contour(x, .496);
      rod(body, v(x, .496, r), v(x, .496, r + s * .036), .134, kit.glass, .134, 18);
    }
    title(body, s, "А Э Р О Ф Л О Т", 7.72, .974, 6.689, .654, "#183362");
    title(body, s, "Ил-18", -5.3, .941, 2.186, .532, "#1e3e68");
    for (const x of [14.61, 14.8])
      rod(body, v(x, -.58, 1.56 * s), v(x + .522, -.615, 1.72 * s), .019, kit.grey, .009);
  }
  // Belly gear doors and radio aerials on the crown.
  for (const x of [-4.3, 10.48]) {
    for (const s of [-1, 1]) plate(body, x, -1.724, .267 * s, 2.145, .032, .51, kit.grey);
    rod(body, v(x, 1.726, 0), v(x - .226, 2.155, 0), .049, kit.grey, .019, 6);
  }
}

// Closed biconvex sections. Each point is [span, leading x, trailing x,
// centre height, half thickness]. The control surfaces have a narrow
// chordwise gap and a different metallic finish below the spar.
function foil(shell, sign, stations, vertical = false) {
  const edge = [0, .013, .054, .123, .213, .33, .52, .70, .745, .753, .88, .982, 1];
  const chord = edge.concat(edge.slice(0, -1).reverse());
  function section([span, start, end, y, h]) {
    return chord.map((t, i) => {
      const x = start + (end - start) * t;
      const r = h * Math.sqrt(t) * (1 - t) * 2.598;
      const a = y + (i < edge.length ? r : -r) + (vertical ? 0 : h * .28 * Math.sin(t * pi));
      return vertical ? [x, span, a] : [x, a, span * sign];
    });
  }
  let last = section(stations[0]);
  for (let k = 1; k < stations.length; ++k) {
    const start = stations[k - 1], end = stations[k];
    const width = end[0] - start[0], count = vertical ? 1 : Math.max(1, Math.round(width / 1.54));
    // Split the metal skin at the spar and along individual flap and
    // aileron edges, following both faces of the tapered airfoil.
    for (let j = 1; j <= count; ++j) {
      const panel = u => section(start.map((p, i) => T.MathUtils.lerp(p, end[i], u)));
      const next = panel(j / count);
      const line = !vertical && width > .7;
      const stop = line ? panel(j / count - .022 / width) : next;
      const finishes = [
        [0, 2, steel], [2, 5, vertical ? ivory : silver], [5, 8, vertical ? ivory : 0xaeb8c1],
        [8, 9, charcoal], [9, 15, vertical ? ivory : 0x9da8b1], [15, 16, charcoal],
        [16, 22, vertical ? ivory : 0xabb6bd], [22, 24, steel],
      ];
      for (const [a, b, tone] of finishes)
        shell.strip(last.slice(a, b + 1), stop.slice(a, b + 1), tone);
      if (line) {
        shell.strip(stop.slice(0, 9), next.slice(0, 9), steel);
        shell.strip(stop.slice(8, 17), next.slice(8, 17), j % 2 ? steel : charcoal);
        shell.strip(stop.slice(16), next.slice(16), steel);
      }
      last = next;
    }
  }
}

const main = [[0, 3.72, -2.275, -.856, .526], [4.71, 3.03, -2.016, -.84, .46],
  [10.034, 2.014, -1.483, -.484, .315], [17.96, .651, -.972, .087, .13],
  [18.532, .451, -.816, .133, .093], [18.70, .026, -.347, .156, .014]];
const tail = [[0, -11.78, -16.93, .864, .352], [2.58, -12.85, -17.09, 1.28, .28],
  [6.31, -14.324, -17.193, 1.914, .121], [6.72, -14.799, -17.112, 1.981, .077],
  [6.83, -15.675, -16.608, 2.001, .012]];
const fin = [[.89, -9.41, -17, 0, .372], [1.781, -10.322, -17.229, 0, .314],
  [2.164, -11.993, -17.319, 0, .298], [6.83, -15.05, -17.861, 0, .083],
  [7.115, -15.401, -17.759, 0, .064], [7.196, -15.925, -17.377, 0, .007]];

function wings(body, shell, kit) {
  foil(shell, 1, fin, true);
  for (const s of signs) {
    foil(shell, s, main);
    foil(shell, s, tail);
    // Project the red national flag on the fin, above the fillet.
    const flag = y => Array.from({ length: 12 }, (_, i) => {
      const mix = k => T.MathUtils.lerp(fin[2][k], fin[3][k], (y - 2.164) / (6.83 - 2.164));
      const u = .065 + .065 * i;
      return [T.MathUtils.lerp(mix(1), mix(2), u), y, s * (.016 + mix(4) * Math.sqrt(u) * (1 - u) * 2.598)];
    });
    shell.strip(flag(5.32), flag(6.63), red);
    // Star and curved gold device on the flag.
    const symbol = group(body, s > 0 ? -16.827 : -15.313, 6.211, s * .139);
    symbol.rotation.x = -.037 * s;
    for (let i = 0; i < 5; ++i) {
      const ang = 2 * pi * i / 5;
      rod(symbol, v(0, .12), v(.073 * Math.sin(ang), .12 + .073 * Math.cos(ang)), .013, kit.gold, .002, 4);
    }
    rod(symbol, v(-.114*s,-.244), v(.103*s,-.056), .024, kit.gold);
    rod(symbol, v(.051*s,-.012), v(.147*s,-.111), .038, kit.gold);
    for (let i = 0; i < 9; ++i) {
      const p = j => v(s * .149 * Math.cos(j * .42 + 1.64), -.139 + .139 * Math.sin(j * .42 + 1.64));
      rod(symbol, p(i), p(i + 1), .018, kit.gold);
    }
    for (const z of [2.93, 6.885, 8.213, 11.523, 14.318, 17.073]) {
      const y = -.9 + .064 * Math.max(0, z - 4), x = -2.52 + .091 * z;
      rod(body, v(x, y, z * s), v(x + .95, y - .142, z * s), .029, kit.grey, .095, 8);
      rod(body, v(x + .95, y - .142, z * s), v(x + 1.361, y + .169, z * s), .095, kit.grey, .056, 8);
    }
  }
}

function powerplant(body, kit, parent, z) {
  const inner = Math.abs(z) < 7;
  const x = inner ? 5.714 : 4.656, y = inner ? -.63 : -.273;
  const nacelle = group(body, x, y, z);
  const skin = panels(nacelle, kit.paint);
  barrel(skin, [[inner ? -8.96 : -6.058,.049,.06,-.198], [-5.301,.576,.648,-.17],
    [-3.718,.736,.717,-.102], [-2.42,.767,.769,-.079], [-2.363,.767,.765,-.076],
    [-1.724,.762,.771,-.059], [-.657,.742,.691,-.062], [-.512,.711,.663,-.06],
    [-.436,.646,.614,-.062], [-.425,.541,.49,-.065], [-.412,.398,.397,0]],
    (a, b) => a > -.436 ? black : a === -.436 || a === -.512 ? steel : a === -2.363 ? charcoal : b > .17 ? ivory : silver, 28);
  skin.build();
  rod(nacelle, v(-.64,0), v(.015,0), .404, kit.dark, .311, 32);
  rod(nacelle, v(-.172,0), v(.142,0), .331, kit.grey, .332, 32);
  rod(nacelle, v(.142,0), v(.679,0), .332, kit.grey, .081, 32);
  rod(nacelle, v(.679,0), v(.749,0), .081, kit.grey, .003, 24);
  for (const s of signs) {
    const p = v(-2.237, -.483, s * .586), q = v(-2.838, -.645, s * .666);
    rod(nacelle, p, q, .178, kit.grey, .149, 16);
    rod(nacelle, q, q.clone().lerp(p, -.014), .127, kit.dark, .127, 16);
    if (inner) plate(nacelle, -4.942, -.774, .195*s, 2.517, .047, .366, kit.grey);
  }
  const rotor = group(parent, x, y, z);
  rotor.name = "AV-68I · Propeller";
  for (let k = 0; k < 4; ++k) {
    const blades = panels(rotor, kit.blade);
    const a = k * pi / 2, cos = Math.cos(a), sin = Math.sin(a);
    function edge(r, width, twist, offset) {
      return signs.map(s => {
        const z = s * width * Math.cos(twist) + offset;
        return [-s * width * Math.sin(twist), r * cos - z * sin, r * sin + z * cos];
      });
    }
    let last;
    for (const [r, w, twist, sweep] of [[.258,.069,1.14,0], [.541,.139,1.01,0], [1.468,.139,.79,.02],
      [2.015,.093,.55,.051], [2.117,.077,.488,.06], [2.247,.046,.476,.069]]) {
      const here = edge(r, w, twist, sweep);
      if (last) blades.strip(last, here, r > 2.12 ? gold : r > 2.08 ? red : charcoal);
      last = here;
    }
    blades.build().name = "AV-68I · Blade";
  }
  return rotor;
}

// A low-opacity swept disc remains readable at low or varying frame rates.
// The twisted blades turn independently inside it on the mission clock.
function sweep(body, x, y, z, material) {
  const disk = new T.RingGeometry(.321, 2.25, 76, 5);
  const color = new T.BufferAttribute(new Float32Array(disk.attributes.position.count * 4), 4);
  for (let i = 0; i < color.count; i++) {
    const r = Math.hypot(disk.attributes.position.getX(i), disk.attributes.position.getY(i));
    if (r > 2.15) color.setXYZW(i, .9, .48, .12, .091);
    else color.setXYZW(i, .12, .158, .188, .26 / (1 + r));
  }
  disk.setAttribute("color", color);
  part(body, disk.rotateY(pi / 2), material, x, y, z);
}

export function createAirliner(parent) {
  const root = group(parent);
  root.name = "Il-18D · Representative passenger aircraft";
  const body = group(root);
  const color = (color, metalness = .34, roughness = .48) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const kit = {
    grey: color(silver), dark: color(charcoal), gold: color(gold, .1),
    glass: color(0x101e32, .32, .27),
    paint: new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, metalness: .17, roughness: .43 }),
    blade: new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, opacity: .52,
      depthWrite: false, forceSinglePass: true }),
  };
  const blur = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, vertexColors: true,
    side: T.DoubleSide, forceSinglePass: true });
  const shell = panels(body, kit.paint);
  cabin(body, shell, kit);
  wings(body, shell, kit);
  shell.build();
  const rotors = [-10.034, -4.71, 4.71, 10.034].map(z => {
    const prop = powerplant(body, kit, root, z);
    const p = prop.position;
    sweep(body, p.x, p.y, p.z, blur);
    return prop;
  });
  const beacon = new T.MeshBasicMaterial({ color: 0xff4626 });
  const lamp = (x, y, z, r, m) => part(body, new T.SphereGeometry(r, 10, 6), m, x, y, z);
  for (const s of signs) {
    lamp(0, .147, s * 18.619, .081, new T.MeshBasicMaterial({ color: s < 0 ? 0xff3822 : 0x22ff90 }));
    lamp(3.845, 1.744 * s, 0, .123, beacon);
  }
  lamp(-17.875, 1.064, 0, .069, new T.MeshBasicMaterial({ color: 0xfff1d4 }));
  bake(body);
  for (const mesh of body.children) if (mesh.material.transparent) mesh.castShadow = false;
  function update(t) {
    // The AV-68I turns left looking forward. Preserve the physical phase
    // on pause and reverse seeks even though the blade tips blur in motion.
    const phase = -(t * 1075 / 60) % 1;
    rotors.forEach((prop, i) => { prop.rotation.x = 2 * pi * phase + i * .673; });
    beacon.color.setRGB(.29 + 3 * Math.cos(pi * t) ** 20, .014, .004);
  }
  update(0);
  return { root, rotors, update };
}
