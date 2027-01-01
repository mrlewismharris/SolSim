import { MathUtils } from "three";
import { bake, group, plate, rod, texture, v } from "./griffin-hardware.js";
import { assembly, coast, lathe, radial } from "./artemis-hardware.js";
import { axialMark, pivot, proximity, sideMark } from "./artemis2-proximity.mjs";

// The axial fiducial and its white backing plate are visible in NASA's
// April 1 docking-camera frame. The corresponding side mount is estimated.
function alignmentTarget(parent, m, centre, axial) {
  const target = assembly(parent, axial ? "Axial target" : "Side target",
    "ICPS · Visual reference",
    "The crew lined up Orion’s docking camera with this marker while checking the spacecraft’s response to manual commands.");
  target.position.copy(centre);
  if (!axial) target.rotation.x = Math.PI / 2;
  const r = axial ? .66 : .565;
  if (axial) lathe(target, [[.18, -.1], [r, -.1], [r, -.038]], m.white);
  else lathe(target, [[0, -.08], [.591, -.08], [.591, -.044], [r, -.044], [r, -.038]], m.nozzle);
  // Print the reference pattern on one opaque annulus. Stacking thin
  // discs and crossing plates put both diagonal bars at the same depth.
  const ink = m.white.clone();
  if (globalThis.document) ink.map = texture(1024, 1024, c => {
    c.translate(512, 512);
    c.scale(512 / r, 512 / r);
    const disc = (radius, color) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(0, 0, radius, 0, 2 * Math.PI);
      c.fill();
    };
    const black = "#1f2329";
    c.fillStyle = "#fff";
    c.fillRect(-r, -r, 2 * r, 2 * r);
    disc(.188, black);
    c.fillStyle = "#fff";
    c.fillRect(-.305, -.0755, .61, .151);
    c.fillRect(-.052, -.19, .104, .38);
    disc(.091, black);
    disc(.072, "#fff");
    c.fillStyle = black;
    c.rotate(Math.PI / 4);
    c.fillRect(-.113, -.0045, .226, .009);
    c.fillRect(-.0045, -.113, .009, .226);
  });
  const face = lathe(target, [[r, -.038], [.017, -.038]], ink);
  const { position, uv } = face.geometry.attributes;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, .5 + position.getX(i) / (2 * r), .5 - position.getZ(i) / (2 * r));
  for (const sign of [-1, 1]) {
    for (const z of [-.045, 0, .045]) {
      const x = sign * .254;
      rod(target, v(x, -.04, z), v(x, -.017, z), .01, m.nozzle);
    }
  }
  lathe(target, [[.017, -.038], [.017, .095]], m.shadow);
  lathe(target, [[.017, .095], [.025, .095], [.025, .116], [0, .116]], m.white);
  bake(target);
}

function dispenser(mount, m, name, i) {
  const housing = group(mount, 0, 78.015, 1.485);
  const rails = group(housing);
  plate(rails, 0, .029, 0, .32, .058, .32, m.nozzle);
  for (const s of [-1, 1]) {
    plate(rails, .142 * s, .272, 0, .016, .48, .308, m.steel);
    plate(rails, 0, .272, .142 * s, .267, .48, .016, m.alloy);
  }
  bake(rails);
  const door = group(housing, 0, .515, .15);
  plate(door, 0, .012, -.15, .303, .024, .306, m.shadow);
  const cube = assembly(housing, name, "Artemis II · 12U CubeSat",
    "One of four small satellites released into high Earth orbit. Shape, ejection order and individual deployment times are estimated.");
  cube.pivot = v(0, .175, 0);
  plate(cube, 0, .175, 0, .216, .35, .216, m.foil);
  for (const s of [-1, 1]) {
    // The guide rails stand proud of the foil at both ends.
    for (const d of [-1, 1])
      plate(cube, s * .11, .175, d * .11, .018, .356, .018, m.offWhite);
    for (let j = 0; j < 3; ++j) {
      const y = .065 + .11 * j;
      plate(cube, .111 * s, y, 0, .01, .09, .177, m.cells);
      plate(cube, 0, y, .111 * s, .177, .09, .01, m.cells);
    }
    plate(cube, s * .09, .352, 0, .018, .007, .19, m.white);
  }
  bake(cube);
  return age => {
    const dt = age - 2.3 * i;
    door.rotation.x = 1.82 * MathUtils.smoothstep(dt, -.67, 0);
    const distance = (.83 + .05 * i) * coast(dt, .24);
    // Axial translation through the guide rails and adapter mouth,
    // with a small tip-off rate only after clearing the collar.
    const free = coast(distance - 1.85, .6);
    cube.position.set(.014 * free, .065 + distance, .058 * free);
    cube.rotation.set(.132 * free, -.071 * free, .063 * free);
  };
}

export function crewAdapter(upper, m) {
  const deck = group(upper);
  lathe(deck, [[.18, 78.025], [1.853, 78.025], [1.855, 77.74]], m.shadow);
  lathe(deck, [[.18, 78.025], [.18, 78.1]], m.alloy);
  radial(deck, 6, p => {
    plate(p, 0, 79.749, 1.836, .478, .022, .048, m.nozzle);
    for (const s of [-1, 1])
      rod(p, v(.112 * s, 79.75, 1.837), v(.112 * s, 79.779, 1.837), .019, m.steel);
  }, .24);
  bake(deck);
  alignmentTarget(upper, m, axialMark, true);
  alignmentTarget(upper, m, sideMark, false);
  const names = ["ATENEA", "Space Weather CubeSat-1", "TACHELES", "K-RadCube"];
  const release = [];
  radial(upper, 4, (p, i) => release.push(dispenser(p, m, names[i], i)), Math.PI / 4);
  return (t, e) => {
    upper.visible = t < e.cubes + 75;
    if (!upper.visible) return;
    const { centre, rotation } = proximity(t, e);
    upper.position.copy(centre);
    upper.position.y -= pivot;
    upper.rotation.x = rotation;
    for (const deploy of release) deploy(t - e.cubes);
  };
}
