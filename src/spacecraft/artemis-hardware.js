// Dimensions are in metres from the mobile launcher deck. All stations
// remain fixed through separation, with the joint's motion on its parent.
import * as T from "three";
import { paintedDecal } from "./hardware-detail.js";
import { group, part, texture, blanketNormals } from "./griffin-hardware.js";

const tau = Math.PI * 2;

export function assembly(parent, name, facts, description) {
  const mount = group(parent);
  mount.name = name;
  mount.userData.inspection = {
    name, facts, description, article: "Artemis I", viewOnly: true,
  };
  return mount;
}

export function finishes() {
  const metal = (color, metalness = .13, roughness = .55, extra) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide, ...extra });
  const foil = { normalMap: blanketNormals(), normalScale: new T.Vector2(.32, .32) };
  return {
    white: metal(0xf4f4f1), offWhite: metal(0xd6d8d7),
    black: metal(0x1f2329), shadow: metal(0x090a0e, .06, .91),
    steel: metal(0x8e9298, .56, .42), alloy: metal(0xc5cace, .63, .29),
    nozzle: metal(0x5e6066, .44, .39), copper: metal(0xc1784b, .57, .36),
    silver: metal(0xd3d8dc, .56, .33, foil), foil: metal(0xe8ac53, .52, .34, foil),
    foam: metal(0xcf7135, 0, .91), darkFoam: metal(0xb05a2b, 0, .91),
    orange: metal(0xf54e18, .04, .63), lens: metal(0x163057, .62, .15),
    tiles: metal(0xffffff, .54, .29, { map: tiles() }),
    cells: metal(0xffffff, .42, .25, { map: cells(), side: T.FrontSide }),
    backing: metal(0x1f2329, .13, .55, { side: T.FrontSide }),
    shield: metal(0x555151, .11, .85),
  };
}

export function lathe(parent, profile, material, start = 0, length = tau, steps = 64) {
  const path = profile.map(([r, y]) => new T.Vector2(r, y));
  return part(parent, new T.LatheGeometry(path, steps, start, length), material);
}

export function band(parent, y, radius, h, material, start = 0, length = tau) {
  return lathe(parent, [[radius, y - h / 2], [radius, y + h / 2]], material, start, length);
}

export function radial(parent, n, add, start = 0) {
  for (let i = 0; i < n; i++) {
    const mount = group(parent);
    mount.rotation.y = start + tau * i / n;
    add(mount, i);
  }
}

// Integrate a spring or a short impulse into a coasting separation.
export function coast(age, duration) {
  const u = T.MathUtils.clamp(age / duration, 0, 1);
  return .5 * duration * u * u + Math.max(0, age - duration);
}

// Cut the case at each ring instead of laying another cylinder over
// it. The raised face follows the local taper, including at the skirt
// and nozzle steps. Both finishes share the same 64-vertex boundary.
export function barrel(parent, finish, profile, rings) {
  const radius = y => {
    const i = profile.findIndex(point => point[1] >= y);
    if (i === 0) return profile[0][0];
    const [a, lo] = profile[i - 1], [b, hi] = profile[i];
    return T.MathUtils.lerp(a, b, (y - lo) / (hi - lo));
  };
  let start = profile[0][1];
  function span(end, material, rise = 0) {
    if (end <= start) return;
    const bevel = rise && Math.min(.008, (end - start) / 4);
    const path = [[radius(start), start]];
    if (bevel) path.push([radius(start + bevel) + rise, start + bevel]);
    for (const [r, y] of profile)
      if (y > start + bevel && y < end - bevel) path.push([r + rise, y]);
    if (bevel) path.push([radius(end - bevel) + rise, end - bevel]);
    path.push([radius(end), end]);
    lathe(parent, path, material);
    start = end;
  }
  for (const [y, h, rise, material] of rings.slice().sort((a, b) => a[0] - b[0])) {
    span(y - h / 2, finish);
    span(y + h / 2, material, rise);
  }
  span(profile.at(-1)[1], finish);
}

export function bell(parent, m, y, r, h, rings, finish = m.nozzle) {
  const shell = [[1, 0], [.938, .16], [.82, .38], [.63, .64], [.36, .87], [.19, 1]];
  const profile = shell.map(([x, a]) => [r * x, y + a * h]);
  // Join the rolled lip to the liner at the mouth. Give each rib
  // its own span of the tapered shell, even on the smallest thrusters.
  const liner = profile.map(([x, a]) => [x - r * .024, a]);
  lathe(parent, [...liner, [0, y + h]], m.black);
  lathe(parent, [liner[0], [1.01 * r, y], [r, y + .016 * h]], m.steel);
  profile[0] = [r, y + .016 * h];
  const ribs = Array.from({ length: rings }, (_, i) =>
    [y + (i + 1) * h / (rings + 1), h * .016, r * .015, (i + 1) % 3 ? m.steel : m.alloy]);
  barrel(parent, finish, profile, ribs);
}

// Four adjoining quadrants follow the skin. No backing plate or
// second coat beneath the black squares.
export function targets(parent, y, radius, width, n) {
  const arc = width / (2 * radius);
  radial(parent, n, p => {
    for (const row of [-1, 1]) for (const col of [-1, 1])
      lathe(p, [[radius, y + (row - 1) * width / 4], [radius, y + (row + 1) * width / 4]],
        row === col ? blackMark : whiteMark, col < 0 ? -arc : 0, arc, 6);
  });
}
const whiteMark = paintedDecal(new T.MeshStandardMaterial({ color: 0xfafafa }));
const blackMark = paintedDecal(new T.MeshStandardMaterial({ color: 0x101116 }));

// The procedural materials have a flat fallback for headless geometry tests.
function paint(w, h, draw) {
  return globalThis.document ? texture(w, h, draw) : null;
}

function tiles() {
  return paint(2048, 512, c => {
    c.fillStyle = "#242731";
    c.fillRect(0, 0, 2048, 512);
    const colors = ["#92a2b4", "#77879c", "#6c7e90", "#68798a", "#9babb7"];
    for (let row = 0; row < 16; row++)
      for (let col = 0; col < 64; col++) {
        c.fillStyle = colors[(7 * row + col * 3 + row * col) % colors.length];
        c.fillRect(32 * col + .75, 32 * row + .75, 30.5, 30.5);
      }
  });
}

function cells() {
  return paint(800, 800, c => {
    c.fillStyle = "#a7a6a1";
    c.fillRect(0, 0, 800, 800);
    for (let i = 0; i < 25; i++) for (let j = 0; j < 50; j++) {
      c.fillStyle = ["#283e72", "#1e3666", "#24396d"][(7 * i + j * i) % 3];
      c.fillRect(32 * i + .6, 16 * j + .45, 30.8, 15.1);
      c.fillStyle = "#d9bb7f";
      c.fillRect(32 * i + 6, 16 * j, .86, 16);
    }
  });
}

function insignia(c) {
  c.fillStyle = "#124691";
  c.beginPath();
  c.arc(256, 256, 229, 0, tau);
  c.fill();
  c.fillStyle = "#fff";
  for (let i = 0; i < 67; i++) {
    const r = 211 * Math.sqrt(i / 67);
    c.fillRect(256 + r * Math.cos(i * 4), 256 + r * Math.sin(i * 4), 4, 4);
  }
  c.strokeStyle = "#fff";
  c.lineWidth = 4;
  c.beginPath();
  c.ellipse(241, 253, 211, 68, 1.02, 0, tau);
  c.stroke();
  c.fillStyle = "#d82926";
  c.fill(new Path2D("M4 359 Q245 219 511 84 Q339 299 29 424 Q300 284 442 144 Q302 239 4 359"));
  c.textAlign = "center";
  c.font = "bold 142px Georgia";
  c.fillStyle = "#fff";
  c.fillText("NASA", 253, 301, 414);
}

function flag(c) {
  for (let i = 0; i < 13; i++) {
    c.fillStyle = i % 2 ? "#fff" : "#b12531";
    c.fillRect(0, i * 39.4, 512, 40);
  }
  c.fillStyle = "#172e59";
  c.fillRect(0, 0, 214, 276);
  c.fillStyle = "#fff";
  for (let i = 0; i < 9; i++) for (let j = i % 2; j < 11; j += 2)
    c.fillRect(11 + j * 18, 19 + i * 29, 10, 13);
}

function lettering(c, label) {
  c.scale(.265, 1);
  if (label === "NASA") {
    c.strokeStyle = "#e03b2e";
    c.lineWidth = 79;
    c.lineJoin = "round";
    c.stroke(new Path2D("M66 466 V96 Q66 -15 152 72 L393 439 Q453 502 453 416 V45 M531 460 L684 99 Q741 -24 784 100 L943 462 M1012 459 H1290 Q1487 435 1327 295 L1105 219 Q942 83 1126 45 H1405 M1431 463 L1587 96 Q1645 -21 1693 106 L1851 463"));
  } else {
    c.fillStyle = label === "esa" ? "#15455a" : "#121622";
    c.font = "bold 484px Arial";
    c.textAlign = "center";
    c.fillText(label, 966, 422, 1910);
  }
}

// Painted anniversary panel above the red NASA lettering on Artemis II.
function anniversary(c) {
  c.fillStyle = "#121622";
  c.textAlign = "center";
  c.font = "bold 90px Georgia";
  c.fillText("AMERICA", 256, 85, 490);
  c.lineWidth = 33;
  const ribbon = new Path2D("M20 231 Q89 110 138 175 Q182 239 22 414 H206 C398 414 325 193 176 269 L206 166 H391 C517 166 526 414 407 414 C320 414 319 280 367 222");
  for (const color of ["#ce2125", "#233aa4"]) {
    c.strokeStyle = color;
    c.stroke(ribbon);
    c.translate(0, 47);
  }
}

// Wrap the paint over the curved skin, including the taper on the capsule.
export function mark(parent, label, angle, y, r, w, h, taper = 0, vertical = false) {
  const map = paint(512, 512, c => {
    if (vertical) {
      c.translate(0, 512);
      c.rotate(-Math.PI / 2);
    }
    if (label === "flag") flag(c);
    else if (label === "insignia") insignia(c);
    else if (label === "America 250") anniversary(c);
    else lettering(c, label);
  });
  if (!map) return;
  // Filter thin lettering down to fractional coverage on distant views.
  const material = paintedDecal(new T.MeshStandardMaterial({
    map, transparent: true, depthWrite: false, roughness: .51,
  }));
  const arc = w / r;
  const shape = new T.CylinderGeometry(r - taper, r + taper, h, 48, 1, true, angle - arc / 2, arc);
  part(parent, shape, material, 0, y);
}
