// 1990 LC-39B. Share the hardstand, underground works and local National
// Map grid with SLS. The launcher, two-way deflector, tower and arms differ.
import * as T from "three";
import { bake, group, part, plate, rod, v, wire } from "./griffin-hardware.js";
import { civilWorks } from "./artemis-pad.js";
import { artemisTerrain } from "./artemis-terrain.js";
import { lathe, radial } from "./artemis-hardware.js";
import { identify } from "./sts31-stack.js";
import { boosterSpacing, orbiterStation, sill } from "./sts31-pose.mjs";

const sides = [-1, 1];
const ft = .3048, deck = .32, stand = deck - 47 * ft, bed = stand - 42 * ft;
const { smoothstep: ramp } = T.MathUtils;
export const servicePort = v(sill - 1.25, orbiterStation - 12.25, -2.933);
const paint = color => new T.MeshStandardMaterial({ color, roughness: .68, metalness: .19 });
const steel = paint(0x72808b), silver = paint(0xb5bec5), ivory = paint(0xe9e7dd);
const dark = paint(0x323b48), orange = paint(0xbe4322), ochre = paint(0xe6aa2b);

function arm(parent, length, width, height) {
  plate(parent, 0, 0, -length / 2, width, .22, length, silver);
  for (const side of sides) {
    const x = side * (width / 2 - .08);
    plate(parent, x, height, -length / 2, .14, .17, length, steel);
    const n = Math.ceil(length / height);
    for (let i = 0; i < n; i++)
      rod(parent, v(x, .11 + (i % 2) * (height - .18), -length * i / n),
        v(x, .11 + (1 - i % 2) * (height - .18), -length * (i + 1) / n), .065, silver, .065, 9);
  }
}

function tower(p) {
  const fss = group(p, 2, stand, 27.1);
  for (const s of sides) for (const a of sides)
    plate(fss, s * 5.87, 37.64, a * 5.87, .44, 75.28, .44, steel);
  plate(fss, -1, 37.6, 1.4, 4.5, 74.8, 4.6, silver);
  for (let i = 0; i < 13; i++) {
    const h = 1.85 + i * 6.095;
    plate(fss, 0, h, 0, 12.34, .38, 12.34, steel);
    radial(fss, 4, side => {
      for (const j of [.53, 1.21]) plate(side, 0, h + j, 6.11, 12.12, .06, .068, silver);
      for (let j = -5; j <= 5; j++) plate(side, j, h + .63, 6.022, .055, 1.18, .06, silver);
      if (i === 12) return;
      for (const s of sides)
        rod(side, v(5.84 * s, h, 5.85), v(0, h + 6.095, 5.85), .16, steel);
    });
    plate(fss, 3.7, h + 1.6, 3.2, 1.9, 2.81, 3.4, i % 3 ? ivory : dark);
  }
  for (let i = 0; i < 6; i++) {
    const z = i * .66 - 3.2;
    rod(fss, v(6.57, 0, z), v(6.57, 74.9 - i * 6, z), .22, i === 4 ? orange : ivory);
  }
  // Hammerhead and single fibreglass lightning mast, before the three
  // free-standing lightning towers and the SLS mobile launcher.
  plate(fss, 0, 77.3, 0, 5.4, 4.12, 5.2, silver);
  const crane = group(fss, 0, 79.43, 14);
  arm(crane, 36, 2.62, 1.85);
  plate(crane, .13, 1.33, -2, 3.35, 2.55, 4.3, steel);
  rod(fss, v(0, 81.16, 0), v(0, 347 * ft, 0), .72, ivory, .47, 20);
  for (const s of sides)
    rod(fss, v(0, 105.66, 0), v(305 * s, -13.92, 0), .022, dark, .022, 4);

  // RSS parked to the west, with a corrugated payload changeout room,
  // side platforms, pivot truss and travel bogies.
  const rss = group(p, 10, stand, 35);
  rss.rotation.y = .45;
  for (const s of sides) {
    for (const z of [0, 29]) {
      plate(rss, s * 7, 28.8, z, .65, 57.6, .65, steel);
      rod(rss, v(0, 1, z), v(s * 7, 17.5, z), .53, steel);
      plate(rss, s * 7, 1.35, z, 2, 2.69, 3.6, dark);
    }
    for (let j = 0; j < 8; j++) {
      const h = 17.2 + 5 * j;
      plate(rss, 7.2 * s, h, 14.5, 2.05, .35, 31.09, steel);
      for (let i = 0; i < 4; i++)
        rod(rss, v(s * 7.24, h, i * 7.25), v(s * 7.24, h + 5, (i + 1) * 7.25), .173, silver);
    }
    for (const z of [4, 24]) {
      plate(rss, s * 6.3, 36.8, z, 2.34, 39.31, 4.8, ivory);
      for (let j = 0; j < 7; j++) plate(rss, s * 7.51, 22 + j * 4.75, z, .14, .43, 4.22, dark);
    }
  }
  plate(rss, 0, 37.25, 14.5, 12.32, 39.62, 26.3, silver);
  for (let j = -9; j <= 9; j++) plate(rss, j * .61, 37, 1.3, .095, 39.21, .19, ivory);
  plate(rss, 0, 57.17, 14.5, 15.42, .38, 30.7, steel);

  const water = group(p, -75, -28, -126);
  radial(water, 8, post => {
    rod(post, v(0, 0, 5.65), v(0, 77, 5.65), .34, silver);
    for (let h = 0; h < 76; h += 10) {
      rod(post, v(0, h, 5.65), v(4, h + 10, 4), .113, steel);
      rod(post, v(0, h + 10, 5.65), v(4, h, 4), .113, steel);
    }
  });
  rod(water, v(), v(0, 80, 0), .94, ivory);
  lathe(water, [[0, 74], [6, 76], [6, 86], [1, 88.4], [0, 88.4]], ivory);
}

function launcher(p) {
  const rect = (x, z, w, d) => [[-1,-1], [-1,1], [1,1], [1,-1]]
    .map(([i,j]) => new T.Vector2(x + i * w * ft / 2, z + j * d * ft / 2));
  const shape = new T.Shape(rect(-1, 0, 160, 135));
  for (const s of sides)
    shape.holes.push(new T.Path(rect(-2.72, s * boosterSpacing, 42, 20).reverse()));
  shape.holes.push(new T.Path(rect(9.34, 0, 34, 31).reverse()));
  const slab = new T.ExtrudeGeometry(shape, { depth: 25 * ft, bevelEnabled: false });
  part(p, slab.rotateX(-Math.PI / 2), dark, 0, deck - 25 * ft, 0);
  // Shuttle's opposed deflectors direct the solids north, liquids south.
  const wedge = new T.Shape([[-10, bed], [3.95, stand], [4.15, stand], [17, bed]]
    .map(([x,y]) => new T.Vector2(x, y)));
  part(p, new T.ExtrudeGeometry(wedge, { depth: 57 * ft, bevelEnabled: false }), steel, 0, 0, -28.5 * ft);
  for (const s of sides) {
    const z = s * boosterSpacing;
    for (const a of sides) for (const b of sides) {
      const x = 2.18 * a / Math.SQRT2, post = z + 2.18 * b / Math.SQRT2;
      plate(p, x, .07, z + 2.465 * b, 1, .49, 2.45, steel);
      rod(p, v(x, .315, post), v(x, 1.524, post), .405, silver, .253, 12);
      rod(p, v(x, .412, post), v(x, .6, post), .427, dark, .42, 12);
    }
    for (let i = -11; i <= 11; i++) {
      plate(p, i * 2 - 1, -3.49, 20.63 * s, .18, 7.61, .14, steel);
      plate(p, -1 + s * 24.45, -3.49, i * 1.78, .126, 7.6, .19, steel);
    }
    for (const h of [-3.4, -.94]) {
      plate(p, -1, h, 20.94 * s, 48.75, .135, .68, silver);
      plate(p, -1 + s * 24.76, h, 0, .64, .142, 41.12, silver);
    }
    for (let i = 0; i < 9; i++) {
      const x = -22 + i * 5.18;
      plate(p, x, .88, s * 18.29, 3.88, 1.12, 1.4, steel);
      plate(p, x, 1.49, s * 18.29, 4.12, .103, 1.63, silver);
      plate(p, x, 1.02, s * 19.01, 1.12, .64, .051, dark);
      for (const y of [1.1, 1.56]) plate(p, x, y, s * 20.24, 5.17, .06, .064, ochre);
      plate(p, x, .95, s * 20.24, .057, 1.26, .06, ochre);
    }
    for (const x of [-13, -6, 1, 15.4])
      rod(p, v(x, deck, s * 11.25), v(x, 2.25, s * 11.25), .49, steel, .32, 14);
  }
}

function tailMast(root, side) {
  const { x, y } = servicePort;
  const mast = identify(group(root), side < 0 ? "Oxygen tail service mast" : "Hydrogen tail service mast",
    "T−0 connection", "The umbilical plate retracts into the protective mast as Discovery takes off.");
  const body = group(mast, x, deck, side * 6.28);
  plate(body, 0, 4.57, 0, 15 * ft, 9.14, 9 * ft, steel, .19);
  for (const a of sides) {
    plate(body, a * 2.28, 4.43, 0, .14, 8.52, 2.28, silver);
    for (let i = 0; i < 9; i++)
      plate(body, a * 2.36, .61 + i * .94, .08, .053, .076, 2.06, dark);
  }
  plate(body, 0, 9.28, 0, 4.49, .335, 2.67, silver);
  for (const a of [-1, 0, 1])
    wire(body, [[a * .74, .1, side * 3.5], [a * .74, 1.1, side * 1.95],
      [a * .74, 6.3, side * 1.52], [a * .74, 7.46, side * 1.28]], .156, ivory);
  bake(body);
  const coupling = group(mast, x, y, (2.31 - servicePort.z) * side);
  plate(coupling, 0, 0, side * -2.24, 1.68, 1.26, .14, silver, .045);
  for (const a of [-1, 0, 1]) {
    const radius = a ? .116 : .239;
    const z = -side * 2.17;
    rod(coupling, v(a * .56, 0, 0), v(a * .56, 0, z), radius, a ? silver : ivory, radius, 20);
    for (let j = 1; j <= 3; j++)
      rod(coupling, v(a * .56, 0, z * j / 4), v(a * .56, 0, z * j / 4 + .074), radius + .048, steel, radius + .048, 20);
  }
  if (side < 0) {
    // The internal valve is not visible through the aft fuselage. Expose
    // a reconstructed indicator on its umbilical for the guided inspection.
    rod(coupling, v(0, .11, 1.64), v(0, .5, 1.64), .087, steel);
    rod(coupling, v(0, .5, 1.64), v(0, .62, 1.64), .17, orange, .17, 16);
  }
  bake(coupling);
  return t => coupling.rotation.x = side * ramp(t, 0, .51) * 1.45;
}

export function createShuttlePad(root) {
  const site = identify(group(root), "Pad 39B", "Kennedy Space Center · 1990",
    "The rotating service structure is parked beside the fixed tower. The flame trench runs north and south beneath the mobile platform.");
  civilWorks(site, true);
  tower(site);
  launcher(site);
  bake(site);
  artemisTerrain(root, true);
  const masts = sides.map(side => tailMast(root, side));
  const access = group(root, sill, 31.1, 21.08);
  arm(access, 16.75, 1.94, 2.25);
  plate(access, 0, 1.21, -16.71, 3.44, 2.81, 3.37, ivory, .18);
  plate(access, 1.73, 1.3, -16.67, .08, .82, 1.4, dark);
  bake(access);
  const gox = group(root, 0, 58.22, 21.04);
  arm(gox, 21.04, 2.1, 2.03);
  bake(gox);
  const hood = group(gox, 0, 0, -21.04);
  // Camera 160 looks up inside the gaseous oxygen vent hood. Return
  // its annular lip into a lined cavity around the tip and two ducts.
  lathe(hood, [[1.67, -3.55], [2.1, -3.55], [2.15, -3.42], [2.15, -2.65],
    [1.21, -1.78], [.48, -1.43], [.48, 0]], ivory);
  lathe(hood, [[0, -1.71], [.51, -1.71], [1.22, -1.94], [1.91, -2.72],
    [1.67, -3.32], [1.67, -3.55]], dark);
  radial(hood, 28, side => {
    rod(side, v(0, -3.569, 1.92), v(0, -3.54, 1.92), .095, dark, .095, 14);
  });
  radial(hood, 12, side => {
    rod(side, v(0, -3.29, 2.15), v(0, -2.43, 2.15), .023, silver);
  });
  lathe(hood, [[2.1, -2.46], [2.18, -2.46], [2.18, -2.36], [2.1, -2.36], [2.1, -2.46]], silver);
  for (const s of sides) {
    rod(hood, v(s * 1.02, -1.9, 0), v(s * 1.02, 0, 0), .095, steel);
    const duct = group(hood, 0, -2.76, s * 1.32);
    duct.rotation.x = s * .8;
    lathe(duct, [[.34,-.42],[.47,-.42],[.47,-.29],[.39,-.24],[.39,.85]], silver);
    lathe(duct, [[0, .07],[.34, .07],[.34,-.42]], dark);
  }
  bake(hood);
  const hydrogen = group(root, -5.4, 37.41, 21.07);
  arm(hydrogen, 13.55, 1.77, 2.1);
  const line = group(hydrogen, 0, .43, -13.55);
  wire(line, [[0, 0, 0], [.37, .68, -2], [1.1, 1.5, -4.08], [1.45, 1.5, -6.07]], .236, ivory);
  bake(line);
  return ({ t, e }) => {
    access.rotation.y = -1.36 * ramp(t, e.access, e.access + 24);
    gox.rotation.y = 1.54 * ramp(t, e.vent + 3, e.vent + 13);
    hood.position.y = 1.89 * ramp(t, e.vent, e.vent + 3);
    line.rotation.x = -1.49 * ramp(t, 0, .83);
    for (const retract of masts) retract(t);
  };
}
