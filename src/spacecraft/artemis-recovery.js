import * as T from "three";
import { bake, group, part, plate, rod, v } from "./griffin-hardware.js";
import { assembly, coast, lathe, radial } from "./artemis-hardware.js";

const tau = Math.PI * 2, smooth = T.MathUtils.smoothstep;
const foot = .3048;
// CPAS wake paper, table 1. Diameters are projected, in feet. Trailing
// distance is given in multiples of the 198-inch forebody diameter.
const cover = { name: "Cover", n: 3, gores: 12, diameter: 4.9, trail: 5.5 };
const drogue = { name: "Drogue", n: 2, gores: 24, diameter: 16.1, trail: 6, first: 8.73, second: 11.59 };
const pilot = { name: "Pilot", n: 3, gores: 12, diameter: 6.9, trail: 4.1 };
const main = { name: "Main", n: 3, gores: 80, diameter: 81.2, trail: 13.7, first: 9.87, second: 19.52 };

function canopy(configuration) {
  const { gores } = configuration;
  const sections = 6, rows = 18;
  const geometry = new T.BufferGeometry();
  const points = [], colors = [], indices = [];
  const orange = new T.Color(0xe75622), white = new T.Color(0xfff8ec);
  for (let g = 0; g < gores; g++) {
    const color = Math.floor(10 * g / gores) % 2 ? white : orange;
    for (let j = 0; j <= rows; j++) {
      const arc = j / rows * 1.48;
      for (let k = 0; k <= sections; k++) {
        const i = points.length / 3;
        const angle = (g + k / sections) * tau / gores;
        const swell = Math.sin(k * Math.PI / sections);
        const r = Math.cos(arc) * (.989 + swell * .011);
        points.push(r * Math.cos(angle), .79 * Math.sin(arc) + .015 * swell, r * Math.sin(angle));
        const value = (k === 0 || k === sections ? .67 : 1) * (j % 4 === 0 ? .79 : 1);
        colors.push(color.r * value, color.g * value, color.b * value);
        if (j && k) {
          const b = i - sections - 1;
          indices.push(b - 1, i - 1, i, i, b, b - 1);
        }
      }
    }
  }
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// The pilot bridles stay on the moving deployment bags at the top
// of each main until the suspension lines reach full stretch.
function cluster(root, spec, bags = []) {
  const { gores, n, diameter } = spec;
  const skin = canopy(spec);
  const fabric = new T.MeshStandardMaterial({
    vertexColors: true, side: T.DoubleSide, roughness: .96,
  });
  const length = spec.trail * 16.5 * foot;
  const radius = diameter * foot / 2;
  const cords = [];
  for (let k = 0; k < gores; k++) {
    const a = k * tau / gores;
    cords.push(0, 0, 0, Math.cos(a), 1, Math.sin(a));
  }
  const lineGeometry = new T.BufferGeometry();
  lineGeometry.setAttribute("position", new T.Float32BufferAttribute(cords, 3));
  const lines = new T.LineBasicMaterial({ color: 0xe8e2d0, transparent: true, opacity: .36, depthWrite: false });
  const banks = [];
  radial(root, n, (p, i) => {
    const riser = group(p);
    riser.name = spec.name + " " + (i + 1);
    const cloth = part(riser, skin, fabric);
    const shrouds = new T.LineSegments(lineGeometry, lines);
    riser.add(shrouds);
    banks.push({ riser, cloth, shrouds });
  });
  return (age, drift = 0, alongLines = false) => {
    root.visible = age > 0 && drift < 17;
    if (!root.visible) return;
    // Looking straight up the lines collapses as many as 240 strands
    // into the same pixels. Reduce individual coverage in that view.
    lines.opacity = alongLines ? .021 : .36;
    const big = spec === main;
    for (const [i, { riser, cloth, shrouds }] of banks.entries()) {
      const t = age - .12 * i;
      // Mortar exit speeds in ft/s. Smooth the transition to taut
      // lines with a constant deceleration over the final fifth.
      const speed = spec === pilot ? 112 : 100;
      const progress = Math.max(0, t * speed * foot / length);
      const stretch = big ? smooth(t, 0, 2.6) : progress < .8 ? progress
        : 1 - 1.25 * Math.max(0, 1.2 - progress) ** 2;
      const inflation = spec.first
        ? (spec.first * smooth(t, .4, big ? 3.1 : 1.45)
          + (spec.second - spec.first) * smooth(t, 6, 8)
          + (diameter - spec.second) * smooth(t, big ? 15 : 10, big ? 20 : 12)) / diameter
        : stretch;
      const release = smooth(drift, 0, 3.5 + i * .35);
      const width = radius * inflation * (1 - .31 * release);
      const reach = stretch * length * (1 - .975 * release);
      riser.visible = t > 0;
      const spread = 1.05 / Math.sin(Math.PI / n);
      riser.rotation.x = Math.asin(spread * width / length)
        + .008 * inflation * Math.sin(1.3 * t + i);
      cloth.position.y = reach;
      cloth.scale.set(width, radius * stretch * (1.32 - .32 * inflation) * (1 - .96 * release), width);
      if (big) {
        // Once cut, the three fabrics retain separate downwind paths.
        // Shortening the lines against one origin tangled all three.
        riser.position.z = (spread * radius + 2.3) * release;
        const tip = reach + .8 * cloth.scale.y;
        bags[i] = v(0, tip, 0).applyQuaternion(riser.quaternion);
      } else if (spec === pilot) {
        if (t <= 1.2000001) riser.position.set(0, 0, 0);
        else riser.position.copy(bags[i]);
        riser.position.y += 24 * coast(Math.min(4, t - 3.8), .6);
      }
      shrouds.scale.set(width, reach, width);
      shrouds.visible = drift < 1.63;
    }
  };
}

export function recovery(root, m) {
  const system = assembly(root, "Crew module parachutes", "Orion · Eleven parachutes",
    "Three pull away the cover. Two drogues stabilise Orion. Three pilots extract the three mains, which open in stages.");
  const lid = group(system, 0, 86.45, 0);
  lid.name = "Forward bay cover";
  const shell = group(lid);
  lathe(shell, [[1.232, 0], [1.1, .234], [.83, .32], [.64, .378], [0, .378]], m.tiles);
  lathe(shell, [[1.232, 0], [1.206, 0], [1.077, .216], [.62, .34], [0, .34]], m.alloy);
  radial(shell, 12, p => {
    rod(p, v(0, .205, 1.077), v(0, .325, .61), .014, m.steel);
    plate(p, 0, .145, 1.088, .112, .061, .082, m.foil, .008);
  });
  bake(shell);
  const extract = cluster(group(lid, 0, .35), cover);
  const crown = 86.67;
  rod(system, v(0, 86.62, 0), v(0, crown, 0), .122, m.steel);
  const small = group(system, 0, crown), pilots = group(system, 0, crown);
  const big = group(system, 0, crown);
  const tips = [];
  const stabilise = cluster(small, drogue);
  const pull = cluster(pilots, pilot, tips);
  const inflate = cluster(big, main, tips);
  const bags = assembly(root, "Uprighting system", "Orion · Five helium bags",
    "Orion splashed down upright. All five bags inflated to keep the hatch above water during recovery.");
  const balloons = [];
  radial(bags, 5, p => {
    const bag = group(p, 0, 86.5, 1.02);
    rod(bag, v(0, 0, 0), v(0, .6, .16), .115, m.black);
    const envelope = part(bag, new T.SphereGeometry(.604, 32, 16), m.orange, 0, .76, .187);
    envelope.scale.y = 1.19;
    for (let j = 0; j < 6; j++) {
      const seam = part(bag, new T.TorusGeometry(.606, .007, 4, 40), m.copper, 0, .76, .187);
      seam.scale.y = 1.19;
      seam.rotation.y = j * Math.PI / 6;
    }
    balloons.push(bake(bag));
  });

  return ({ t, e, cameraId }) => {
    const alongLines = cameraId === "hatch";
    const age = t - e.cover, dt = t - e.splash;
    const lift = coast(Math.min(age, 9), .4);
    lid.visible = age < 9;
    lid.position.set(2 * lift, 86.45 + 15 * lift, 0);
    lid.rotation.z = -.12 * lift;
    extract(age, 0, alongLines);
    const release = t - e.mains + 1.2;
    small.position.y = crown + 24 * coast(Math.min(release, 7), .8);
    stabilise(t - e.drogue, 0, alongLines);
    small.visible &&= release < 7;
    // NASA's flight account places riser cutting a few seconds after
    // splash. Keep the line roots fixed to the crown until the cut.
    const drift = Math.max(0, dt - 2.4);
    const settle = smooth(drift, 1, 14);
    big.position.set(4.7 * coast(Math.min(18, drift), .6),
      crown + 59 * smooth(drift, 0, 4.2) - 60 * settle, -19 * settle);
    inflate(t - e.mains, drift, alongLines);
    if (release < 8) pull(release, 0, alongLines);
    pilots.visible &&= release < 8;
    bags.visible = dt > 2.4;
    balloons.forEach((bag, i) => bag.scale.setScalar(smooth(dt, 2.4 + i * .31, 8 + i * .39)));
  };
}
