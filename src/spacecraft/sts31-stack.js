import * as T from "three";
import { bake, group, part, plate, rod, v, wire } from "./griffin-hardware.js";
import { barrel, bell, coast, lathe, radial } from "./artemis-hardware.js";
import { boosterSpacing as spacing, onStack, tankHeight } from "./sts31-pose.mjs";

const sides = [1, -1]; // port, starboard
const { smoothstep: smooth } = T.MathUtils;
export function identify(object, name, facts, description) {
  object.name = name;
  object.userData.inspection = { name, facts, description, article: "STS-31", viewOnly: true };
  return object;
}

function tank(root, m) {
  const body = identify(group(root), "External tank", "ET-34 · Lightweight tank 27",
    "The large pipe carries oxygen down from the pointed forward tank. Liquid hydrogen fills the larger aft section. The orbiter takes both propellants through disconnects beneath the wings.");
  const foam = m.foam.clone();
  foam.color.setHex(0xc27142);
  const pale = foam.clone();
  pale.color.setHex(0xd88f52);
  // 154 ft tank. The intertank's circumferential flanges terminate the
  // longitudinal stringers. Neither dome has a flat end cap.
  const aft = tankHeight - 46.94;
  lathe(body, [[0, aft], [.6, aft + .14], [1.83, aft + .4], [3.13, aft + 1.1],
    [3.88, aft + 1.95], [4.2, aft + 2.92]], foam);
  barrel(body, foam, [[4.2, aft + 2.92], [4.2, 35.1]],
    [12.38, 13.3, 16.4, 20.2, 24.3, 29.8, 34.98].map(h => [h, .124, .015, pale]));
  barrel(body, m.darkFoam, [[4.2, 35.1], [4.2, 41.86]],
    [[35.19, .17, .065, pale], [41.76, .17, .065, pale]]);
  radial(body, 120, p => plate(p, 0, 38.47, 4.214, .097, 6.4, .086, foam));
  lathe(body, [[4.2, 41.86], [4.2, 43.95], [4.12, 45.26], [3.85, 47],
    [3.48, 48.72], [2.83, 50.89], [2.08, 52.8], [1.02, 54.91], [.62, 55.49]], pale);
  lathe(body, [[.62, 55.49], [.4, 55.78], [.15, 55.88], [.095, tankHeight], [0, tankHeight]], m.offWhite);
  for (const s of sides) {
    // Aft thrust framework and forward bipod travel with the tank.
    const aftJoint = v(onStack.x - 4.10, onStack.y - 9.45, s * 1.83);
    for (const a of [v(3.25, 13.44, s * 2.42), v(4, 13.02, s * .87), v(3.5, 11.7, s * 1.91)])
      rod(body, a, aftJoint, .138, pale);
    part(body, new T.SphereGeometry(.24, 12, 8), m.steel, ...aftJoint.toArray());
    rod(body, v(3.97, 30.32, s * 1.23), v(onStack.x - 3.8, onStack.y + 8.2, 0), .13, pale);
    plate(body, 3.99, 30.3, s * 1.21, .42, 1.41, .66, foam, .11);
    // The two shorter feed and vent lines run beside the LOX downcomer.
    wire(body, [[3.62, 41.94, s * 1.97], [3.91, 39.6, s * 2.09],
      [3.85, 32, s * 2.09], [3.84, 16, s * 2.09], [3.81, 12.66, s * 1.98]],
      .058, m.offWhite);
    for (const h of [13.6, 19.4, 25.2, 31, 37.2])
      rod(body, v(3.55, h, s * 2), v(3.86, h, s * 2.1), .116, pale);
    for (const h of [12.1, 38.49])
      rod(body, v(0, h, s * 4.13), v(0, h, s * 4.38), .33, m.darkFoam);
  }
  wire(body, [[4, 42.37, -.85], [4.51, 41.58, -.85], [4.53, 36, -.85],
    [4.43, 26, -.85], [4.42, 14.05, -.85], [4.46, 11.74, -.85], [4.85, 11.35, -.85]], .244, pale);
  for (let h = 14.3; h < 40; h += 4.6) plate(body, 4.28, h, -.85, .78, .21, .61, foam);
  return bake(body);
}

function booster(root, m, side) {
  const unit = identify(group(root), side > 0 ? "Left solid booster" : "Right solid booster",
    "BI-037 · Four motor segments", "The boosters support the stack on eight posts. Four separation motors at each end push each case away from the tank.");
  const body = group(unit);
  bell(body, m, 0, 1.51, 2.56, 6);
  lathe(body, [[1.08, 1.76], [2.24, 1.524]], m.offWhite);
  const rings = [];
  for (const h of [1.83, 4.08, 12.1, 20.12, 28.14, 36.16, 39.1, 40.68]) {
    rings.push([h, .112, .025, m.black], [h + .133, .078, .016, m.offWhite],
      [h - .119, .08, .015, m.steel]);
  }
  for (const h of [6.25, 14.27, 22.29, 30.31])
    for (const n of [h, h + 3.85]) rings.push([n, .06, .009, m.offWhite]);
  barrel(body, m.white, [[2.24, 1.524], [2.24, 2.04], [1.85, 4.05],
    [1.83, 4.22], [1.83, 39.96], [1.73, 40.72], [.25, 45.16], [.10, 45.46]], rings);
  lathe(body, [[.1, 45.46], [0, 45.46]], m.shadow);
  // One systems tunnel on the outboard side of each case.
  plate(body, 0, 21.47, side * 1.84, .39, 34.9, .116, m.offWhite);
  for (let i = 0; i < 26; i++)
    plate(body, 0, 4.75 + i * 1.31, side * 1.91, .43, .05, .047, m.steel);
  radial(body, 4, p => {
    plate(p, 0, 1.67, 2.18, .39, .285, .31, m.steel);
    plate(p, 0, 2.16, 2.15, .33, .78, .18, m.offWhite);
  }, Math.PI / 4);
  for (const h of [12.1, 38.49]) {
    rod(body, v(0, h, -side * 1.75), v(0, h, -side * (spacing - 4.38)), .22, m.nozzle);
    for (const s of sides)
      rod(body, v(s * .78, h + .42, -side * 1.56), v(0, h, -side * 1.94), .092, m.steel);
  }
  const motors = [];
  for (const h of [2.8, 40.1]) for (const x of [-.48, -.16, .16, .48]) {
    const tube = v(x, h, -side * (h < 4 ? 2.05 : 1.75));
    const direction = v(0, -.25, -side).normalize();
    const tip = tube.clone().addScaledVector(direction, .45);
    rod(body, tube, tip, .137, m.steel, .104);
    motors.push({ tip, direction });
  }
  bake(body);
  return { unit, motors };
}

export function createStack(root, m) {
  const et = tank(root, m);
  const boosters = sides.map(side => booster(root, m, side));
  function update({ t, e }) {
    // Each spent vehicle inherits the stack transform at release. Integrate
    // the separation impulses from rest in the local frame, then coast.
    // Beyond the nearby shots the independent tracks are not propagated.
    const age = Math.max(0, t - e.split);
    for (const [i, { unit }] of boosters.entries()) {
      const impulse = coast(age, .72) * sides[i];
      unit.visible = age < 36;
      unit.position.set(-.61 * Math.abs(impulse), -3.64 * age ** 2, spacing * sides[i] + (6.95 + .08 * i) * impulse);
      unit.rotation.x = impulse * .046;
      unit.rotation.z = -.016 * Math.abs(impulse);
    }
    const dt = Math.max(0, t - e.tank);
    const drift = coast(dt, 2.1);
    et.visible = dt < 135;
    // Rotate about the tank, not the nozzle plane. Keep the forward
    // end moving away while the orbiter translates clear of its fittings.
    const attitude = smooth(dt, 0, 8) * .044 + drift * .008;
    et.rotation.z = attitude;
    et.position.set(-drift * 1.27 + 30 * Math.sin(attitude), -.47 * drift + 30 * (1 - Math.cos(attitude)), 0);
  }
  return { et, boosters, update };
}
