import * as T from "three";
import { assembly, lathe, radial } from "./artemis-hardware.js";
import { bake, group, plate, rod, v, wire } from "./griffin-hardware.js";

const pi = Math.PI;
export const tileRadius = y => 2.496 - (y - 84.02) * 1.26 / 2.38;

// NASA's avionics description specifies four phased arrays on the
// capsule and two on the service module. Locations are approximate.
export function antennas(parent, m, capsule) {
  radial(parent, capsule ? 4 : 2, (p, i) => {
    if (capsule) p.rotation.y += i % 2 ? -.25 : .25;
    const panel = assembly(p, "S-band antenna", capsule ? "Crew module" : "Service module",
      "These phased arrays steer a radio beam electronically. The crew and flight controllers used S-band for voice, data and video.");
    panel.position.set(0, capsule ? 85.79 : 83.02, capsule ? 1.56 : 2.393);
    panel.rotation.x = capsule ? -.487 : 0;
    plate(panel, 0, 0, 0, .542, .446, .042, m.nozzle, .018);
    plate(panel, 0, 0, .021, .497, .406, .021, m.alloy, .009);
    plate(panel, 0, 0, .033, .428, .34, .015, m.offWhite, .006);
    for (const s of [-1, 1]) for (const z of [-1, 1]) {
      const x = .229 * s, y = .18 * z;
      rod(panel, v(x, y, .03), v(x, y, .034), .011, m.nozzle, .011, 6);
    }
    bake(panel);
  }, pi / 4);
}

// A removable piece of backshell exposes a reconstructed cutaway for
// the fault stop. During the later vent restriction the skin stays on.
function wasteSystem(parent, m, base, crown) {
  const arc = 2 * pi / 64;
  const around = group(parent);
  around.rotation.y = .71;
  // Align the 64 meridians to the trim rings without moving the vent
  // away from the centre of the equipment camera's field of view.
  const seam = 7 * arc - around.rotation.y;
  const skin = assembly(around, "Waste vent", "Integrity · Reconstructed location",
    "A vent lets the crew empty stored liquid waste overboard. A partial blockage later inhibited flow.");
  const system = assembly(around, "Universal Waste Management System", "Integrity · Illustrative cutaway",
    "Airflow collects waste in weightlessness. The crew reported a blinking fault light during checkout and worked with Houston to restore operation.");
  const lo = 84.334, hi = 84.933;
  const surface = (parent, a, b, start, span, n) => {
    const face = lathe(parent, [[tileRadius(a), a], [tileRadius(b), b]], m.tiles, start + seam, span, n);
    const uv = face.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (start + uv.getX(i) * span) / (2 * pi), (a - base + uv.getY(i) * (b - a)) / (crown - base));
    }
    face.castShadow = face.receiveShadow = true;
  };
  // Match vertices with the surrounding 64-sided cone at both seams.
  surface(around, base, lo, 0, 2 * pi, 64);
  surface(around, hi, crown, 0, 2 * pi, 64);
  surface(around, lo, hi, 2 * arc, 60 * arc, 60);
  // Split at zero azimuth to avoid clamping the left two tile columns
  // to a single dark texel at the edge of the backshell texture.
  surface(skin, lo, hi, 62 * arc, 2 * arc, 2);
  surface(skin, lo, hi, 0, 2 * arc, 2);
  const nozzle = group(skin, 0, 84.62, tileRadius(84.62));
  nozzle.rotation.x = -.487;
  for (const [z, r, material] of [[.02, .134, m.black], [.032, .115, m.alloy],
    [.057, .066, m.copper], [.088, .047, m.steel], [.09, .036, m.shadow]]) {
    rod(nozzle, v(0, 0, z - .027), v(0, 0, z), r, material, r, 24);
  }
  for (let i = 0; i < 8; i++) {
    const x = .099 * Math.sin(i * pi / 4), y = .099 * Math.cos(i * pi / 4);
    rod(nozzle, v(x, y, .031), v(x, y, .038), .008, m.nozzle, .008, 6);
  }
  bake(skin);
  const bay = group(system, 0, 84.625, tileRadius(84.625));
  bay.rotation.x = -.487;
  plate(bay, 0, 0, -.4, .98, .82, .05, m.nozzle);
  for (const sign of [-1, 1]) {
    plate(bay, sign * .408, 0, -.227, .024, .707, .37, m.steel);
    plate(bay, 0, sign * .325, -.232, .819, .024, .37, m.alloy);
  }
  const x = -.092;
  rod(bay, v(x, -.272, -.224), v(x, .21, -.224), .128, m.silver, .128, 32);
  for (const y of [-.252, -.081, .086, .195])
    rod(bay, v(x, y, -.224), v(x, y + .017, -.224), .134, m.steel, .134, 32);
  rod(bay, v(x, .22, -.224), v(x, .267, -.224), .093, m.alloy, .085, 32);
  const hose = new T.MeshStandardMaterial({ color: 0x65b6da, roughness: .73 });
  wire(bay, [[x, .24, -.22], [-.243, .22, -.21], [-.315, .09, -.193],
    [-.311, -.188, -.15], [-.193, -.258, -.134]], .028, hose);
  for (const y of [-.196, -.128])
    wire(bay, [[.347, y, -.29], [.228, y, -.188], [.19, y, -.149], [.19, .05, -.15]], .015, m.copper);
  plate(bay, .203, .112, -.234, .255, .25, .167, m.steel, .014);
  plate(bay, .203, .112, -.143, .234, .223, .027, m.black);
  const warning = new T.MeshBasicMaterial({ color: 0xff9a24 });
  rod(bay, v(.204, .151, -.132), v(.204, .151, -.109), .035, warning, .035, 24);
  for (const dx of [-.064, 0, .064]) plate(bay, .203 + dx, .058, -.124, .033, .042, .017, m.alloy);
  bake(system);
  return flight => {
    system.visible = flight.guideFocus?.key === "waste";
    skin.visible = !system.visible;
  };
}

export function crewHardware(capsule, m, jet, base, crown) {
  antennas(capsule, m, true);
  const vent = wasteSystem(capsule, m, base, crown);
  const bank = assembly(capsule, "Crew module thrusters", "Orion · 12 jets",
    "After service module separation, these jets adjusted Orion’s entry path. The firing pattern is reconstructed.");
  const pulses = [];
  radial(bank, 12, (p, i) => {
    const thrust = i % 3 === 0;
    const a = v(0, 84.211, 2.362), b = v(0, 84.164, 2.471);
    const direction = v(0, thrust ? -.72 : .15, 1).normalize();
    rod(p, a, b, .039, m.black, .079);
    rod(p, b, b.clone().addScaledVector(direction, .006), .066, m.shadow);
    if (thrust) pulses.push(jet(p, b.x, b.y, b.z, .056, i,
      { fringe: [1, .55, .26], brightness: 1.16 }, direction));
  }, pi / 12);
  return flight => {
    vent(flight);
    pulses.forEach((fire, i) => fire(flight.engines.cmRcs[i], 2.9, .26));
  };
}
