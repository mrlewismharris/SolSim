// STS-31 press kit, pp.13,17,31. The 1990 blankets unroll in two
// directions from each cassette. Neither pair hinges like the later wings.
import * as T from "three";
import { v, group, part, plate, rod, ring, bake } from "./griffin-hardware.js";
import { events as e } from "./sts31-events.mjs";

const { PI, sin, cos } = Math;
const { smoothstep } = T.MathUtils;
const sides = [-1, 1];
const hub = v(-0.63, 2.09, 0);
const shoulder = v(8.21, -0.28, -2.386);
const axis = v(0, 0, 1);
const n = (2 * PI) / 5830;
export const hstEnd = e.deploy + 3600;

// Hill's equations for a short, local along-track burn. Neglect
// attitude slews and treat the orbiter's body frame as LVLH during departure.
function coast(t, at, duration, speed) {
  const dt = Math.max(0, t - at);
  const a = n * (dt < duration ? (dt * dt) / (2 * duration) : dt - duration / 2);
  return v((speed * (4 * sin(a) - 3 * a)) / n, (2 * speed * (1 - cos(a))) / n, 0);
}

export function blankets(t, side) {
  if (side < 0) return smoothstep(t, e.arrays, e.arrays + 300);
  // The edited film shows about one section when the drive stops.
  // The intermediate gain on the second attempt is an estimate.
  return (
    smoothstep(t, e.second, e.snag) / 6 +
    smoothstep(t, e.retry, e.retry + 12) / 24 +
    (smoothstep(t, e.resume, e.unfurled) * 19) / 24
  );
}

function cassette(t, s) {
  const a = (smoothstep(t, e.masts, e.masts + 96) * PI) / 2;
  return v(0.04 + 1.72 * cos(a), 0, s * (1.73 + 1.72 * sin(a)));
}

export function payloadPose(t) {
  const rise = 0.12 * smoothstep(t, e.unberth, e.unberth + 65) + 0.88 * smoothstep(t, e.unberth, e.unberth + 260);
  const swing = smoothstep(t, e.unberth + 140, e.unberth + 530);
  const place = smoothstep(t, e.deploy - 840, e.deploy - 180);
  const position = v(0.36 + 8.44 * swing, 6.3 * rise + 5.3 * swing + 4.1 * place, 1.45 * place)
    .add(coast(t, e.separate, 3, -0.31))
    .add(coast(t, e.separate2, 4, 0.55));
  const rotation = new T.Quaternion()
    .setFromAxisAngle(axis, ((30 * swing - 12 * place) * PI) / 180)
    .multiply(new T.Quaternion().setFromAxisAngle(v(1, 0, 0), -PI * swing));
  const point = (p) => p.clone().applyQuaternion(rotation).add(position);
  return { position, rotation, grapple: point(hub), snag: point(cassette(t, 1).add(v(-1.18, 0, 0))) };
}

// Solve the two rigid links on a circle perpendicular to the line
// shoulder–wrist. Aim the elbow aft to keep the wrist off the telescope.
export function armPose(t) {
  const { grapple, rotation } = payloadPose(Math.min(t, e.deploy));
  const engage = smoothstep(t, e.grapple - 85, e.grapple);
  const wake = smoothstep(t, e.grapple - 280, e.grapple - 85);
  const rest = smoothstep(t, e.stow - 165, e.stow);
  const withdraw = smoothstep(t, e.deploy, e.deploy + 15);
  const returnArm = smoothstep(t, e.deploy + 17, e.deploy + 43);
  const folded = v(1, 0, 0);
  const outward = v(0, 1, 0).applyQuaternion(rotation);
  const normal = folded
    .clone()
    .lerp(outward, wake * (1 - rest))
    .normalize();
  const tip = v(-6.48, -0.28, -2.386)
    .lerp(grapple.clone().addScaledVector(outward, (1 - engage) * 1.2 + 1.05 * withdraw), wake)
    .lerp(v(-2, 4, -3.2), returnArm)
    .lerp(v(-6.48, -0.28, -2.386), rest);
  if (t < e.grapple) tip.z = -2.386 * (1 - smoothstep(wake, 0.52, 1));
  const wrist = tip.clone().addScaledVector(normal, 1.26);
  const link = wrist.clone().sub(shoulder);
  const d = link.length(),
    radiusA = 6.37,
    radiusB = 7.06;
  const u = (radiusA ** 2 - radiusB ** 2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, radiusA ** 2 - u * u));
  const elbow = shoulder.clone().addScaledVector(link, u / d);
  const bend = v(-1, 1, -0.34).projectOnPlane(link).normalize();
  elbow.addScaledVector(bend, h);
  return { tip, wrist, elbow, shoulder };
}

function telescope(root, m) {
  const g = group(root);
  function shell(from, to, r, finish, end = r) {
    const geometry = new T.CylinderGeometry(end, r, to - from, 72, 1, true);
    part(g, geometry, finish, (from + to) / 2).rotation.z = -PI / 2;
  }
  shell(-6.56, -3.87, 2.05, m.ribbon);
  shell(-3.87, -1.84, 2.05, m.foil);
  shell(-1.84, -1.39, 2.05, m.steel, 1.53);
  shell(-1.39, 6.42, 1.53, m.foil);
  shell(6.42, 6.58, 1.53, m.ribbon);
  for (const [x, r] of [
    [-6.56, 2.05],
    [6.58, 1.53],
  ]) {
    part(g, new T.CircleGeometry(r, 72), m.foil, x).rotation.y = PI / 2;
  }
  for (const x of [-6.55, -4.07, -3.88, -2.03, -1.84, -0.93, 1.21, 3.18, 5.23, 6.39, 6.59]) {
    ring(g, x, 0, 0, x < -1.6 ? 2.05 : 1.53, 0.025, x < 0 ? m.gold : m.steel).rotation.y = PI / 2;
  }
  // Aft shroud, equipment bays, handholds, EVA rails and low-gain antenna.
  for (let i = 0; i < 16; i++) {
    const frame = group(g);
    frame.rotation.x = (i * PI) / 8;
    rod(frame, v(-6.52, 2.047, 0), v(-1.79, 2.047, 0), 0.018, m.steel);
    plate(frame, -2.93, 2.048, 0, 1.65, 0.04, 0.75, i % 4 === 2 ? m.glass : m.foil);
    if (i % 2 === 0) {
      rod(frame, v(-5.27, 2.123, 0), v(-4.33, 2.123, 0), 0.022, m.gold);
      for (const x of [-5.24, -4.37]) rod(frame, v(x, 2, 0), v(x, 2.13, 0), 0.022, m.gold);
      rod(frame, v(-6.585, 0.16, 0), v(-6.585, 2.02, 0), 0.016, m.steel);
    }
    if (i % 2 === 1) {
      rod(frame, v(-0.88, 1.536, 0), v(6.37, 1.536, 0), 0.017, m.gold);
      for (const x of [1.57, 3.61, 5.56]) {
        rod(frame, v(x, 1.52, 0), v(x, 1.612, 0), 0.023, m.steel);
        rod(frame, v(x + 0.51, 1.51, 0), v(x + 0.51, 1.612, 0), 0.023, m.steel);
        rod(frame, v(x - 0.02, 1.605, 0), v(x + 0.54, 1.605, 0), 0.018, m.gold);
      }
    }
  }
  for (const s of sides) {
    for (const y of [-1.12, 1.12]) {
      ring(g, -6.591, y, 1.01 * s, 0.27, 0.023, m.nickel).rotation.y = PI / 2;
    }
    rod(g, v(5.76, 0, s * 1.49), v(5.76, 0, s * 1.65), 0.18, m.gold, 0.28, 28);
    rod(g, v(-0.76, 1.42, s * 0.47), v(hub.x, 1.95, 0), 0.053, m.steel);
  }
  rod(g, v(hub.x, 1.46, 0), hub, 0.214, m.nickel, 0.15, 24);
  ring(g, hub.x, 2.06, 0, 0.151, 0.022, m.gold).rotation.x = PI / 2;
  rod(g, v(-6.648, 0, 0), v(-6.55, 0, 0), 0.16, m.gold);
  // Hinged aperture cover remains latched shut throughout local flight.
  for (const s of sides) {
    plate(g, 6.559, 1.462, s * 0.29, 0.169, 0.147, 0.235, m.nickel, 0.019);
    rod(g, v(6.605, 1.537, s * 0.06), v(6.605, 1.537, s * 0.49), 0.047, m.gold);
    for (const x of [1.82, 3.87]) {
      plate(g, x, s * 1.488, 0.51, 0.48, 0.105, 0.184, m.steel, 0.028);
      for (const d of sides)
        rod(g, v(x + d * 0.19, s * 1.493, 0.51), v(x + d * 0.19, s * 1.548, 0.51), 0.028, m.gold);
    }
  }
  bake(g);
}

// Rigid cartridge, folding mast, two tension bars and four extendible rods.
function solarWing(root, m, s) {
  const pivot = v(0.04, 0, s * 1.73);
  const mast = group(root, ...pivot);
  const drum = group(root);
  const shell = group(drum);
  rod(mast, v(-0.035, 0, 0), v(1.69, 0, 0), 0.11, m.ribbon);
  rod(root, v(0.04, 0, s * 1.5), pivot, 0.155, m.nickel);
  rod(shell, v(-1.18, 0, 0), v(1.18, 0, 0), 0.144, m.gold, 0.144, 28);
  for (const a of sides) {
    plate(shell, a * 1.218, 0, 0, 0.12, 0.37, 0.36, m.nickel, 0.03);
    rod(shell, v(a * 1.22, 0, 0), v(a * 1.32, 0, 0), 0.132, m.steel, 0.091, 20);
    ring(shell, a * 1.315, 0, 0, 0.079, 0.019, m.gold).rotation.y = PI / 2;
    // Offset brackets, gearboxes and the cassette handholds.
    rod(shell, v(a * 1.319, 0, 0), v(a * 1.352, 0, 0), 0.042, m.nickel, 0.042, 12);
    rod(shell, v(a * 1.388, -0.115, 0), v(a * 1.388, 0.115, 0), 0.02, m.steel);
    for (const b of sides) rod(shell, v(a * 1.25, b * 0.101, 0), v(a * 1.395, b * 0.101, 0), 0.017, m.steel);
    for (let i = 0; i < 4; i++) {
      const y = 0.09 * cos((i * PI) / 2),
        z = 0.09 * sin((i * PI) / 2);
      rod(shell, v(a * 1.295, y, z), v(a * 1.332, y, z), 0.011, m.black);
    }
    for (const b of sides) {
      rod(shell, v(a * 1.22, b * 0.14, 0), v(a * 1.22, b * 0.215, 0), 0.048, m.gold);
    }
  }
  bake(shell);
  const halves = sides.map((d) => {
    const cloth = group(drum),
      bar = group(drum);
    plate(cloth, 0, d * 3.025, 0, 2.4, 6.05, 0.007, m.cell);
    for (const a of sides) rod(cloth, v(1.222 * a, 0, 0), v(1.222 * a, d * 6.05, 0), 0.018, m.steel);
    rod(bar, v(-1.24, 0, 0), v(1.24, 0, 0), 0.044, m.gold);
    for (const a of sides) plate(bar, a * 1.225, 0, 0, 0.066, 0.084, 0.085, m.nickel);
    bake(cloth);
    // Let the roller reveal additional rows of cells, keeping pitch fixed.
    const face = cloth.children.find((child) => child.material === m.cell);
    const uv = face.geometry.attributes.uv;
    const source = uv.clone();
    let previous;
    bake(bar);
    return (t) => {
      const amount = blankets(t, s);
      if (amount === previous) return;
      previous = amount;
      for (let i = 0; i < uv.count; i++) {
        const w = source.getY(i);
        uv.setY(i, d > 0 ? 1 - (1 - w) * amount : w * amount);
      }
      uv.needsUpdate = true;
      cloth.visible = amount > 0;
      cloth.position.y = d * 0.12;
      cloth.scale.y = (amount * 5.93) / 6.05;
      bar.position.y = d * (0.154 + 5.9 * amount);
    };
  });
  return (t) => {
    drum.position.copy(cassette(t, s));
    mast.rotation.y = ((-s * PI) / 2) * smoothstep(t, e.masts, e.masts + 96);
    for (const set of halves) set(t);
  };
}

function antenna(root, m, s) {
  const g = group(root, 1.11, s * 1.606, 0);
  rod(root, v(1.11, s * 1.4, 0), v(1.11, s * 1.7, 0), 0.12, m.nickel);
  rod(g, v(-0.036, 0, 0), v(3.72, 0, 0), 0.051, m.ribbon);
  for (const d of sides) {
    rod(g, v(0.194, 0, 0.042 * d), v(3.68, 0, 0.042 * d), 0.013, m.steel);
    rod(g, v(0.145, 0, 0.061 * d), v(0.555, 0, 0.073 * d), 0.033, m.nickel);
  }
  for (const x of [0.16, 1.42, 2.23, 3.56]) rod(g, v(x, 0, 0), v(x + 0.085, 0, 0), 0.069, m.gold);
  const dish = group(g, 3.72);
  dish.rotation.x = s === 1 ? 0 : PI;
  // Shallow parabolic reflector, hub and feed tripod.
  const profile = Array.from({ length: 11 }, (_, i) => new T.Vector2(i * 0.062, 0.0019 * i * i));
  part(dish, new T.LatheGeometry(profile, 48), m.nickel);
  for (let i = 0; i < 3; i++) {
    const a = (i * PI * 2) / 3;
    rod(dish, v(0.56 * cos(a), 0.15, 0.56 * sin(a)), v(0, 0.485, 0), 0.012, m.steel);
  }
  rod(dish, v(0, 0.43, 0), v(0, 0.512, 0), 0.069, m.gold);
  bake(g);
  return (t) => {
    g.rotation.z = ((s * PI) / 2) * smoothstep(t, e.antenna, e.antenna + 105);
  };
}

function robotArm(root, m) {
  const links = [6.37, 7.06, 1.26].map((length, i) => {
    const g = group(root);
    g.name = ["Upper arm", "Forearm", "End effector"][i];
    const r = i === 2 ? 0.173 : 0.146;
    rod(g, v(0, 0.05, 0), v(0, length - 0.065, 0), r, m.white, r, 20);
    for (const x of [0.19, length - 0.21]) {
      rod(g, v(0, x - 0.07, 0), v(0, x + 0.07, 0), r + 0.019, m.steel, r + 0.019, 24);
      ring(g, 0, x, 0, r + 0.022, 0.016, m.black).rotation.x = PI / 2;
    }
    part(g, new T.SphereGeometry(0.204, 20, 12), m.nickel);
    if (i === 2) {
      plate(g, 0.174, 0.58, 0, 0.16, 0.26, 0.18, m.nickel, 0.018);
      rod(g, v(0.197, 0.65, 0), v(0.197, 0.78, 0), 0.074, m.glass);
      part(g, new T.CylinderGeometry(0.16, 0.172, 0.134, 24, 1, true), m.steel, 0, length - 0.067);
    }
    bake(g);
    return (a, b) => {
      g.position.copy(a);
      g.quaternion.setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize());
    };
  });
  return (t) => {
    const { tip, wrist, elbow, shoulder } = armPose(t);
    links[0](shoulder, elbow);
    links[1](elbow, wrist);
    links[2](wrist, tip);
  };
}

export function buildHubble(root, m) {
  const hst = group(root);
  hst.name = "Hubble";
  telescope(hst, m);
  const wings = sides.map((s) => solarWing(hst, m, s));
  const dishes = sides.map((s) => antenna(hst, m, s));
  const arm = robotArm(root, m);
  function update(t) {
    arm(t);
    hst.visible = t < hstEnd;
    const { position, rotation } = payloadPose(t);
    hst.position.copy(position);
    hst.quaternion.copy(rotation);
    for (const set of wings) set(t);
    for (const set of dishes) set(t);
  }
  return { hst, update };
}
