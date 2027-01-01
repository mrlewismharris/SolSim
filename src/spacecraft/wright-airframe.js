// The 17 December 1903 machine, in metres. X points forward, Y up, Z
// starboard. The launch truck, forward roller and pilot share this datum.
// See docs/wright-airframe.md for the measured and reconstructed details.
import * as T from "three";
import { leverAngle } from "./wright-flight.js";
import { bake, group, plate, ring, rod, v, wire } from "./griffin-hardware.js";
import { finishes, inch, front, rear, surface, wings } from "./wright-wings.js";
import { createWrightDrive } from "./wright-drive.js";

const skid = 28.5 * inch, hinge = front + 87 * inch;
const sides = [-1, 1];
const { PI, sin, cos } = Math;
const { lerp } = T.MathUtils;

// Fit a moving pushrod or stay between its two actual attachment points.
// Local coordinates keep animations independent of the mission orientation.
function linkage(root, mat, radius) {
  const axis = v(0, 1, 0);
  const mesh = rod(root, v(), axis, radius, mat, radius, 8);
  mesh.castShadow = mesh.receiveShadow = radius > .006;
  const delta = v();
  return (a, b) => {
    mesh.position.lerpVectors(a, b, .5);
    mesh.scale.y = delta.subVectors(b, a).length();
    mesh.quaternion.setFromUnitVectors(axis, delta.normalize());
  };
}

function carriage(parent, m) {
  const beams = group(parent);
  beams.name = "Ash skids and forward stays";
  for (const side of sides) {
    const z = side * skid;
    // Run the grain along the ash runner and wrap the pinned joints.
    plate(beams, .645, .022, z, .044, 3.95, .041, m.ash, .005).rotation.z = PI / 2;
    for (const x of [-1.09, 2.01, 2.62]) {
      plate(beams, x, .025, z, .032, .047, .045, m.steel, .003);
      rod(beams, v(x, .025, z - .027), v(x, .025, z + .027), .006, m.alloy, .006, 6);
    }
    wire(beams, [[2.6, .022, z], [2.672, .025, z], [2.736, .046, z],
      [2.798, .108, z], [hinge, .189, z]], .021, m.ash);
    for (const x of [rear, 0, front]) {
      const y = x === front ? .478 : x === rear ? .451 : .236;
      rod(beams, v(x, .021, z), v(x, y, z), .017, m.wood);
      rod(beams, v(x, .02, z), v(x, .073, z), .022, m.steel);
      rod(beams, v(x, .048, z - .024), v(x, .048, z + .024), .007, m.brass, .007, 6);
      if (x !== 0) {
        rod(beams, v(x, .026, z), v(0, .236, z), .012, m.ash);
        const pin = x + .004 * side;
        rod(beams, v(pin, .026, z), v(pin, y, -z), .0026, m.wire);
        rod(beams, v(x, .025, z), v(x, y - .056, 2.44 * side), .003, m.wire);
      }
    }
    rod(beams, v(-1.09, .023, z), v(-.86, .409, z), .012, m.wood);
    rod(beams, v(hinge - .046, .079, z), v(.59, 2.372, z), .023, m.wood);
    rod(beams, v(2.734, .101, z), v(2.662, .177, z), .026, m.steel);
    rod(beams, v(2.78, .09, z), v(front, .5, z), .003, m.wire);
    rod(beams, v(2.8, .06, z), v(.589, .396, side * 4.09), .0027, m.wire);
    rod(beams, v(hinge, .064, z), v(2.01, .03, -z), .003, m.wire);
    plate(beams, 2.805, .091, z, .065, .067, .051, m.iron, .009);
    rod(beams, v(2.805, .091, z - .034), v(2.805, .091, z + .034), .013, m.brass);
  }
  for (const x of [rear, front, 2.01, 2.8])
    rod(beams, v(x, .055, -skid), v(x, .055, skid), .016, m.wood);
  bake(beams);
  // Separate anti-nosing hub below the forward cross member. The carriage
  // under the main skids belongs to the rail and stays behind at release.
  const fork = group(parent);
  fork.name = "Forward hub fork";
  for (const z of [-.041, .041])
    plate(fork, 2.8, -.011, z, .032, .157, .009, m.steel, .002);
  rod(fork, v(2.8, -.0782, -.052), v(2.8, -.0782, .052), .009, m.brass);
  bake(fork);
  const roller = group(parent, 2.8, -.0782);
  roller.name = "Forward rail roller";
  rod(roller, v(0, 0, -.036), v(0, 0, .036), .019, m.alloy, .019, 24);
  for (const sign of sides) ring(roller, 0, 0, sign * .03, .017, .002, m.iron);
  rod(roller, v(.009, 0, -.037), v(.009, 0, .037), .002, m.steel);
  bake(roller);
  return roller;
}

function pilotStation(parent, m) {
  const fixed = group(parent);
  fixed.name = "Pilot rails, foot rest and cut-off";
  for (const side of sides) {
    const z = -.454 + side * .218;
    plate(fixed, -.174, .537, z, .609, .019, .025, m.steel).rotation.z = .079;
    rod(fixed, v(.064, .547, z), v(.139, .6, z), .008, m.steel);
    plate(fixed, -.832, .51, z, .038, .239, .037, m.wood, .006).rotation.z = PI / 2;
    for (const x of [-.914, -.744]) {
      plate(fixed, x, .484, z, .033, .073, .026, m.ash, .003);
      rod(fixed, v(x, .525, z), v(x, .535, z), .007, m.brass, .007, 6);
    }
    rod(fixed, v(-.841, .491, z), v(-.712, .54, z), .014, m.steel);
    plate(fixed, -.947, .539, z, .04, .084, .024, m.iron, .008);
  }
  plate(fixed, -.835, .521, -.454, .23, .018, .406, m.ash, .006);
  rod(fixed, v(-.947, .573, -.677), v(-.947, .573, -.231), .012, m.wood);
  // The outboard end of this transverse pivot sits on the post ferrule.
  rod(fixed, v(.58, .543, -.079), v(.58, .543, 0), .012, m.steel);
  rod(fixed, v(.58, .543, -.083), v(.58, .543, -.074), .008, m.brass, .008, 6);
  rod(fixed, v(.58, .543, -.067), v(.65, .62, -.067), .009, m.iron);
  rod(fixed, v(.65, .62, -.08), v(.65, .62, -.055), .016, m.brass);
  rod(fixed, v(.65, .62, -.246), v(.65, .62, -.062), .014, m.wood);
  ring(fixed, .65, .62, -.228, .013, .003, m.brass);
  // The control handle turns a transverse shaft and a pair of chain wheels.
  rod(fixed, v(.8, .522, -skid), v(.8, .522, skid), .011, m.iron);
  for (const side of sides) {
    const z = side * skid;
    rod(fixed, v(.576, .5, z), v(.811, .517, z), .014, m.wood);
    rod(fixed, v(.8, .522, z - .022), v(.8, .522, z + .022), .026, m.brass);
  }
  ring(fixed, .8, .522, .67, .063, .007, m.iron);
  bake(fixed);

  const cradle = group(parent, .1, .584, -.454);
  cradle.name = "Hip cradle";
  plate(cradle, 0, 0, 0, .113, .021, .46, m.wood, .006);
  for (const side of sides) {
    const z = side * .223;
    plate(cradle, 0, .066, z, .099, .156, .024, m.ash, .008).rotation.x = side * .085;
    plate(cradle, 0, .086, z - side * .01, .1, .135, .026, m.ivory, .012).rotation.x = side * .085;
    for (const y of [.023, .145])
      rod(cradle, v(0, y, z - .018), v(0, y, z + .018), .005, m.steel);
  }
  bake(cradle);

  const lever = group(parent, .8, .522, -.674);
  lever.name = "Elevator lever";
  rod(lever, v(), v(0, .303), .014, m.ash, .011);
  rod(lever, v(0, .161), v(0, .3), .017, m.wood);
  for (const y of [.154, .297]) rod(lever, v(0, y), v(0, y + .008), .018, m.brass);
  for (let i = 0; i < 3; ++i) {
    const angle = i * PI / 3;
    rod(lever, v(.063 * cos(angle), .063 * sin(angle), 1.344),
      v(-.063 * cos(angle), -.063 * sin(angle), 1.344), .004, m.steel);
  }
  bake(lever);
  return { cradle, lever };
}

// Canard ribs, double curvature and laced hems. Unlike the main wings
// these were covered only over the upper face, leaving the spars visible.
function foreplane(parent, m, sign) {
  const width = 72 * inch;
  const h = 13 * inch * sign;
  const ribY = x => h + inch * (1 - ((x + .0762) / .381) ** 2);
  const spar = group(parent);
  const frame = x => v(x, ribY(x) - .014, 0);
  // The last ribs are shorter. Stop the cap strips inside the rolled hem.
  const outline = z => {
    const edge = Math.max(0, (Math.abs(z) - .968) / (width - .968));
    return Math.max(0, 1 - edge ** 1.68) ** .68;
  };
  for (let i = -4; i <= 4; i++) {
    const z = i * 13.5 * inch - .0254;
    const points = [];
    for (let j = -3; j <= 3; ++j) {
      const x = (j * .123 - .0762) * outline(z);
      points.push([x, ribY(x) - .009, z]);
    }
    wire(spar, points, .0061, m.ash);
    if (sign > 0 && i % 2 === 0) {
      const low = -h + .01, high = frame(0).y;
      rod(spar, v(0, low, z), v(0, high, z), .007, m.wood);
      for (const y of [low + .018, high - .008]) {
        rod(spar, v(0, y - .012, z), v(0, y + .012, z), .009, m.bronze);
        rod(spar, v(-.012, y, z), v(.012, y, z), .004, m.alloy, .004, 6);
      }
      if (i < 4) {
        const next = z + 27 * inch;
        rod(spar, v(.003, high, z), v(.003, low, next), .002, m.wire);
        rod(spar, v(-.003, low, z), v(-.003, high, next), .002, m.wire);
      }
    }
  }
  rod(spar, frame(0).add(v(0, 0, -1.81)), frame(0).add(v(0, 0, 1.81)), .008, m.wood);
  for (const x of [-.446, .294]) {
    const border = [];
    for (let i = -36; i <= 36; i += 2) {
      const z = i * width / 36;
      border.push([x * outline(z), ribY(x * outline(z)) - .009, z]);
    }
    wire(spar, border, .004, m.ash);
  }
  bake(spar);
  const cloth = surface(parent, m.cloth, 73, 17, (i, j) => {
    const z = (i - 36) * width / 36;
    const x = lerp(.3048, -.4572, j / 16) * outline(z);
    const t = (z + .0254) / (.3429);
    const sag = sin(PI * t) ** 2;
    const y = ribY(x) - .004 * sag * sin(PI * j / 16) * outline(z);
    const tone = j === 0 || j === 16 || Math.abs(z) > 1.8 ? .69 : sag < .035 ? .78 : .975;
    return [x, y, z, tone, (z + x) / 1.28, z];
  });
  cloth.name = sign > 0 ? "Upper elevator" : "Lower elevator";
}

function elevator(root, m) {
  const assembly = group(root, hinge, 1.022);
  assembly.name = "Forward elevator";
  for (const sign of sides) foreplane(assembly, m, sign);
  const inner = group(assembly);
  rod(inner, v(0, 0, -1.402), v(0, 0, 1.355), .013, m.wood);
  for (const s of sides) {
    const z = s * skid;
    rod(inner, v(0, 0, z - .044), v(0, 0, z + .044), .024, m.brass);
    for (const y of [-.335, .336]) {
      rod(inner, v(.171, 0, z), v(.294, y - .009, z), .009, m.wood);
      rod(inner, v(.171, 0, z), v(-.446, y - .009, z), .0027, m.wire);
    }
    for (const x of [-.387, .171]) {
      rod(inner, v(x, 0, z - .013), v(x, 0, z + .013), .015, m.iron);
      rod(inner, v(x, 0, z - .017), v(x, 0, z + .017), .007, m.brass, .007, 6);
    }
    rod(inner, v(-.387, 0, z), v(.177, 0, z), .009, m.ash);
    rod(inner, v(-.387, 0, z), v(-.449, .33, z), .007, m.ash);
    rod(inner, v(-.387, 0, z), v(-.449, -.33, z), .007, m.ash);
    rod(inner, v(.17, 0, z), v(-.17, 0, -z), .0028, m.wire);
  }
  ring(inner, 0, 0, .669, .063, .007, m.steel);
  for (const a of [0, PI / 3, -PI / 3])
    rod(inner, v(-.063 * cos(a), -.063 * sin(a), .669),
      v(.063 * cos(a), .063 * sin(a), .669), .004, m.steel);
  bake(inner);

  const uprights = sides.map(s => {
    const lower = linkage(root, m.ash, .014);
    const upper = linkage(root, m.ash, .014);
    const foot = v(hinge, .18, s * skid);
    const apex = v(), knee = v();
    return damage => {
      apex.set(0, 0, s * skid).applyMatrix4(assembly.matrix);
      knee.lerpVectors(foot, apex, .55);
      // Fold at the broken support, retaining both pieces of the stick.
      knee.x += damage * (.316 + s * .057);
      knee.z -= damage * .044;
      lower(foot, knee);
      upper(knee, apex);
    };
  });
  const lines = sides.map(s => {
    const connect = linkage(root, m.wire, .0035);
    const start = v(.8, .522 + .064 * s, .669), end = v();
    return () => connect(start, end.set(0, .064 * s, .669).applyMatrix4(assembly.matrix));
  });
  return (pitch, damage) => {
    assembly.position.set(hinge + .087 * damage, 1.022 - .328 * damage, .047 * damage);
    assembly.rotation.set(damage * .039, -.053 * damage, lerp(pitch, -.585, damage));
    assembly.updateMatrix();
    for (const upright of uprights) upright(damage);
    for (const line of lines) line();
  };
}

function rudders(parent, m) {
  const boom = group(parent);
  boom.name = "Rudder outriggers and stays";
  const postX = -2.96225;
  const pivot = group(parent, postX, 0);
  pivot.name = "Double rear rudder";
  const frame = group(pivot);
  const d = 9 * inch;
  const cables = [];
  for (const side of sides) {
    for (const top of [0, 1]) {
      const y = top ? 2.219 : .082;
      // The lower V is pinned to the ends of the skids. On the upper
      // wing its roots are only three feet apart to clear both prop discs.
      const corner = top ? v(-1.363, 2.241, side * .4572) : v(-1.317, .025, side * skid);
      const bearing = v(postX, y, 0);
      rod(boom, corner.clone().lerp(bearing, .01), bearing, .012, m.wood);
      rod(boom, corner, corner.clone().lerp(bearing, .037), .016, m.iron);
      rod(boom, v(rear, top ? 2.351 : .464, side * .372), v(postX, top ? .082 : 2.219, 0), .0027, m.wire);
      rod(frame, v(0, y, 0), v(0, y, side * d), .012, m.wood);
      rod(frame, v(-.28, y + (top ? -.048 : .017), side * d), v(0, y, -side * d), .003, m.wire);
    }

    const section = (t, edge) => {
      const x = lerp(.195, .126, t) - .4572 * edge;
      const y = lerp(.082 + .018 * edge, 2.22 - .051 * edge, t);
      return v(x, y, side * d);
    };
    const skin = surface(pivot, m.cloth, 33, 13, (i, j) => {
      const p = section(i / 32, j / 12);
      const shape = sin(PI * j / 12) * sin(PI * i / 16) ** 2;
      const tone = i % 16 === 0 || j === 0 || j === 12 ? .74 : .986;
      return [p.x, p.y, p.z + side * (.006 + .008 * shape), tone, p.y, p.x];
    });
    skin.name = side > 0 ? "Starboard fin" : "Port fin";
    for (const edge of [0, 1]) {
      rod(frame, section(0, edge), section(1, edge), .009, m.wood);
      for (const t of [0, .5]) rod(frame, section(t, edge), section(t + .5, 1 - edge), .002, m.wire);
    }
    for (const t of [0, .5, 1]) rod(frame, section(t, 0), section(t, 1), .008, m.ash);
    const cable = linkage(parent, m.wire, .0031);
    const start = v(-.604, .485, side * 1.024), end = v();
    cables.push(() => cable(start, end.set(.195, .084, side * d).applyMatrix4(pivot.matrix)));
  }
  for (const y of [.082, 2.218]) {
    rod(boom, v(postX, y - .015), v(postX, y + .015), .023, m.brass);
    for (const side of sides) {
      const x = y < 1 ? .155 : -.286;
      const pin = x + .004 * side;
      rod(frame, v(pin, .089, d * side), v(pin, 2.177, -d * side), .003, m.wire);
    }
  }
  bake(boom);
  bake(frame);
  return angle => {
    pivot.rotation.y = angle;
    pivot.updateMatrix();
    for (const cable of cables) cable();
  };
}

export function createWrightAirframe() {
  const root = new T.Group();
  root.name = "1903 Wright Flyer";
  const m = finishes();
  const warpWings = wings(root, m);
  const roller = carriage(root, m);
  const { cradle, lever } = pilotStation(root, m);
  const setElevator = elevator(root, m);
  const setRudders = rudders(root, m);
  const drive = createWrightDrive(root, m);

  function update(f) {
    const { warp = 0, elevator = 0, rudder = 0, damage = 0, x = 0 } = f;
    drive(f);
    warpWings(warp);
    cradle.position.z = -.454 + warp;
    lever.rotation.z = leverAngle(elevator);
    roller.rotation.z = -Math.min(x, 12.192) / .019;
    setElevator(elevator, damage);
    setRudders(rudder);
  }
  update({});
  return { root, update };
}
