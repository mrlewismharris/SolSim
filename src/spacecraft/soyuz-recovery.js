import * as T from "three";
import { bake, group, part, ring, texture, v, wire } from "./griffin-hardware.js";

const pi = Math.PI, { lerp, smoothstep: smooth } = T.MathUtils;
const cloth = color => new T.MeshStandardMaterial({ color, roughness: .82, side: T.DoubleSide });

// Integral of a rate ramp. Use the same signed winding angle for the
// capsule and the four straps, including on direct seeks past reversal.
export function integratedRamp(t, start, duration) {
  const dt = Math.max(0, t - start);
  return dt < duration ? dt * dt / (2 * duration) : dt - duration / 2;
}

export function windingDegrees(t, e) {
  if (e.twist == null || t <= e.main) return 0;
  if (t < e.twist) return 180 * (t - e.main - integratedRamp(t, e.main, e.twist - e.main));
  const initial = 90 * (e.twist - e.main);
  const dt = integratedRamp(t, e.twist + 1, 4) - integratedRamp(t, e.land - .25, .5);
  const w = 2 * pi / 230;
  const quadrature = (-12 + initial / 400) / w;
  return (initial * Math.cos(w * dt) + quadrature * Math.sin(w * dt)) * Math.exp(-dt / 400);
}

function silk() {
  return texture(128, 1024, c => {
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, 128, 1024);
    for (let y = 0; y < 1024; y += 128) {
      c.fillStyle = "#ad9575";
      c.fillRect(0, y, 128, 2);
      c.fillStyle = "#ddd4c9";
      c.fillRect(0, y + 2, 128, 3);
    }
    for (let x = 0; x < 128; x++) {
      const band = (Math.sin(x * .62) + Math.cos(x * .33) + 2) * .04;
      c.fillStyle = "rgba(86,70,51," + band + ")";
      c.fillRect(x, 0, 1, 1024);
    }
    for (const x of [2, 124]) {
      c.fillStyle = "#9a866e";
      for (let y = 0; y < 1024; y += 5) c.fillRect(x, y, 1, 2);
    }
    c.fillStyle = "#967b53";
    c.fillRect(0, 1011, 128, 3);
  });
}

// The gathered fabric and every line end use the same collapsed perimeter.
const gather = a => .86 + .084 * Math.sin(7 * a) + .046 * Math.cos(19 * a);
function gatheredFabric(mesh) {
  const { position } = mesh.geometry.attributes;
  const rest = position.array.slice(), folded = rest.slice();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const a = Math.atan2(x, z);
    const factor = gather(a) + .068 * Math.sin(18 * y);
    folded[3 * i] = factor * x;
    folded[3 * i + 1] = y * (.42 + .39 * Math.sin(19 * a + y * 4) + .18 * Math.cos(14 * y));
    folded[3 * i + 2] = factor * z;
  }
  return down => {
    for (let i = 0; i < rest.length; i++) position.array[i] = lerp(rest[i], folded[i], down);
    position.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  };
}

// Vented hemispherical approximation from the quoted fabric area.
// The moving skirt remains connected to the suspension lines even as
// it streams out or blows downwind after contact.
function parachute(parent, area, gores, height, main = false) {
  const chute = group(parent);
  chute.name = (main ? "Main" : "Extraction") + " parachute · " + area + " m²";
  const dome = group(chute);
  const palette = [cloth(0xfffaeb), cloth(0xebe3d7), cloth(0xf1521d), cloth(0xff7127)];
  if (main) {
    const weave = silk();
    for (const material of palette) material.map = weave;
  }
  const seam = cloth(main ? 0xb09e85 : 0xe4c798);
  for (let i = 0; i < gores; i++) {
    const gore = group(dome);
    gore.rotation.y = i * 2 * pi / gores;
    const panel = new T.PlaneGeometry(1, 1, 6, 15);
    const { uv, position } = panel.attributes;
    for (let j = 0; j < position.count; j++) {
      const a = uv.getX(j) * 2 * pi / gores, b = 1.49 * uv.getY(j);
      const slack = Math.sin(pi * uv.getX(j)) ** 2 * (.041 + .012 * Math.sin(14 * b + i));
      const r = Math.cos(b) * (1 + slack);
      position.setXYZ(j, Math.sin(a) * r, Math.sin(b) + slack, Math.cos(a) * r);
    }
    panel.computeVertexNormals();
    const orange = main && i % 8 < 3;
    part(gore, panel, palette[(orange ? 2 : 0) + (i % 2)]);
    wire(gore, Array.from({ length: 12 }, (_, j) => {
      const b = 1.49 * j / 11;
      return [0, Math.sin(b), Math.cos(b)];
    }), .0033, seam);
  }
  for (const b of [0, .219, .819, 1.49]) {
    ring(dome, 0, Math.sin(b), 0, Math.cos(b), .004, seam).rotation.x = pi / 2;
  }
  bake(dome);
  const folds = main ? dome.children.map(gatheredFabric) : [];
  let gathered = 0;
  const lines = new T.BufferGeometry();
  const vertices = new T.BufferAttribute(new Float32Array(gores * 3 * 4), 3);
  lines.setAttribute("position", vertices);
  const suspension = new T.LineSegments(lines, new T.LineBasicMaterial({
    color: 0xe4d0a7, depthWrite: false, transparent: true, opacity: .73,
  }));
  suspension.frustumCulled = false;
  chute.add(suspension);

  const radius = Math.sqrt(area / (2 * pi));
  function set(open, fill, knot, sway, down = 0, twist = 0) {
    chute.visible = open > 0;
    if (!chute.visible) return;
    const r = radius * open * (.048 + .952 * fill) * (1 - .36 * down);
    const y = lerp(knot.y + (height - 3) * open, -.874, down);
    const drift = height * (.822 * down + sway * open * (1 - down));
    const narrowed = 1 - .96 * twist;
    dome.scale.set(r, radius * open * (1.4 - .4 * fill) * (1 - .953 * down), r);
    dome.position.set(-drift, y, 0);
    if (down !== gathered) {
      for (const fold of folds) fold(down);
      gathered = down;
    }
    for (let i = 0; i < gores; i++) {
      const a = i * 2 * pi / gores;
      const reach = r * lerp(1, gather(a), down);
      const x = Math.sin(a) * reach, z = Math.cos(a) * reach;
      const fraction = lerp(.28, .13, twist);
      const b = 4 * i;
      const middle = Math.max(-.94, lerp(knot.y, y, fraction) - 3 * down);
      const bow = lerp(knot.x, -drift, fraction);
      vertices.setXYZ(b, knot.x, knot.y, knot.z);
      vertices.setXYZ(b + 1, fraction * x * narrowed + bow, middle, fraction * z * narrowed);
      vertices.setXYZ(b + 2, fraction * x * narrowed + bow, middle, fraction * z * narrowed);
      vertices.setXYZ(b + 3, x - drift, y, z);
    }
    vertices.needsUpdate = true;
  }
  return { chute, dome, suspension, set };
}

// The twist appears first in the short bridle close to the capsule.
// On release, the canopy pulls it straight while Volynov rotates back.
function bridle(parent, capsule, m) {
  const lines = [];
  const swivel = group(parent);
  ring(swivel, 0, 0, 0, .071, .022, m.steel).rotation.x = pi / 2;
  for (const sign of [-1, 1]) {
    for (const direction of [-1, 1]) {
      const strand = new T.CylinderGeometry(.017, .017, 1, 6, 60, true);
      const mesh = part(parent, strand, sign < 0 ? m.tape : m.ivory);
      mesh.frustumCulled = false;
      lines.push({ strand, sign, direction });
    }
  }
  return function set(knot, frame, twist, slack) {
    swivel.position.copy(knot).applyQuaternion(frame);
    swivel.quaternion.copy(frame);
    const wind = v(-1.54, lerp(1.67, -.918, smooth(slack, .55, 1))).applyQuaternion(frame);
    for (const { strand, sign, direction } of lines) {
      const { position, uv } = strand.attributes;
      const start = v(.383 * sign, .801, .716 * direction).applyQuaternion(capsule.quaternion).add(capsule.position);
      start.y += .7 * smooth(slack, 0, .3);
      // Each strap attaches to its own quadrant of the swivel. Spread
      // the loose ends across the snow as the wind pulls the canopy away.
      const tail = v(0, 0, (2 * direction + sign) * .05).applyQuaternion(frame).add(wind);
      start.lerp(tail, smooth(slack, .25, .61));
      const z = .045 * direction + .021 * sign;
      const end = v(sign * Math.sqrt(.071 ** 2 - z ** 2), 0, z).applyQuaternion(frame).add(swivel.position);
      for (let i = 0; i < position.count; i++) {
        const f = uv.getY(i), az = 2 * pi * uv.getX(i);
        const h = smooth(f, .254, .86);
        const rotation = 4 * pi * h * twist;
        const d = lerp(1, .052, smooth(f, .049, .238 + .762 * (1 - Math.abs(twist)))) * (1 - f);
        const a = start.x * d, b = start.z * d;
        const x = a * Math.cos(rotation) - b * Math.sin(rotation);
        const z = a * Math.sin(rotation) + b * Math.cos(rotation);
        const y = lerp(start.y, end.y, f);
        position.setXYZ(i, lerp(x, start.x * (1 - f), slack) + end.x * f + .016 * Math.sin(az),
          y + .014 * slack * Math.sin(az), lerp(z, start.z * (1 - f), slack) + end.z * f + .016 * Math.cos(az));
      }
      position.needsUpdate = true;
      strand.computeVertexNormals();
    }
  };
}

// The snow is integrated analytically from contact (or from the planned
// motor firing), so the exact same plume appears after a backwards seek.
function snow(parent) {
  let seed = 19690118;
  const random = () => (seed = (48271 * seed) % 2147483647) / 2147483647;
  const particles = Array.from({ length: 478 }, () => {
    const a = random() * 2 * pi;
    return [Math.cos(a), Math.sin(a), 2 + 7 * random(), 1.65 + 4 * random(), random() * .21];
  });
  const geometry = new T.BufferGeometry();
  const position = new T.BufferAttribute(new Float32Array(particles.length * 3), 3);
  geometry.setAttribute("position", position);
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { opacity: { value: 0 } },
    vertexShader: `
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        gl_PointSize = clamp(201. * projectionMatrix[1][1] / max(.1,-p.z), 1., 96.);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      uniform float opacity;
      void main() {
        float r = length(gl_PointCoord - .5);
        gl_FragColor = vec4(.84, .901, 1., opacity * (1. - smoothstep(.03,.5,r)));
      }`,
  });
  const points = new T.Points(geometry, material);
  points.frustumCulled = false;
  parent.add(points);
  return (age, planned, altitude) => {
    points.visible = age >= 0 && age < 1.6;
    if (!points.visible) return;
    material.uniforms.opacity.value = .46 * (1 - smooth(age, .27, 1.57));
    for (let i = 0; i < particles.length; i++) {
      const [dx, dz, drift, lift, delay] = particles[i];
      const a = Math.max(0, age - delay * (planned ? 2.1 : 1));
      const d = .38 + Math.log1p(2.5 * a) * drift * (planned ? .55 : .31);
      const h = Math.max(0, a * (lift - 4.9 * a));
      position.setXYZ(i, dx * d - .71 * a, -1 - 1000 * altitude + h, dz * d);
    }
    position.needsUpdate = true;
  };
}

export function recoverySystem(parent, capsule, m) {
  const gear = group(parent), sails = group(gear);
  const pilot = parachute(sails, .62, 8, 6);
  const extractor = parachute(sails, 4.5, 12, 8);
  const drogue = parachute(sails, 24, 16, 12.5);
  const main = parachute(sails, 1000, 48, 29.36, true);
  const slings = bridle(gear, capsule, m);
  const spray = snow(parent);
  function update(t, e, { planned = false, altitude = 0, pose, forward, up, right }) {
    gear.visible = t > e.drogue;
    const age = Math.max(0, t - e.land);
    const impact = planned ? .18 : 1;
    const rock = .29 * impact * Math.sin(8.1 * age) * Math.exp(-1.69 * age);
    capsule.rotation.z = rock;
    // Keep the lower rim in contact while the SA rocks on a compressed
    // patch of snow. A small first rebound is visible on the hard landing.
    const bounce = (dt, flight) => Math.max(0, 4.905 * dt * (flight - dt));
    const first = .225 * impact, second = first * .36;
    const rebound = bounce(age, first) + bounce(age - first, second);
    capsule.position.y = rebound + .873 * Math.abs(Math.sin(rock)) + Math.cos(rock) - 1;
    spray(t - (planned ? e.rockets : e.land), planned, altitude);
    if (!gear.visible) return;

    const open = (start, interval) => smooth(t, start, start + interval);
    const flutter = .027 * Math.sin(t * .76) + .011 * Math.sin(t * 2.84);
    const down = open(e.land + .22, 7.1);
    const twist = windingDegrees(t, e) / 720 * (1 - down);
    const deployed = open(e.drogue, .34);
    const extraction = open(e.drogue + .31, .44);
    const brake = open(e.drogue + .65, .83);
    const full = open(e.main, 2.34);
    // The canopy stays nearly fixed in azimuth while the capsule spins.
    // All four straps and every cord meet at the same swivel in this frame.
    if (pose && forward && right && up) {
      const frame = new T.Matrix4().makeBasis(forward, up, right);
      sails.quaternion.setFromRotationMatrix(frame).premultiply(pose.rotation.clone().invert());
    } else sails.quaternion.identity();
    const slack = open(e.land + .24, 1.17);
    const knot = v(-4.73 * open(e.land + .22, 2.06), lerp(1.16 + 1.84 * deployed, -.918, smooth(slack, .61, 1)));
    pilot.set(deployed * (1 - extraction), open(e.drogue + .16, .24), knot, flutter + .21);
    extractor.set(extraction * (1 - brake), open(e.drogue + .4, .32), knot, flutter - .15);
    drogue.set(brake * (1 - full), open(e.drogue + 1, .56), knot, flutter);
    const fill = open(e.main + 1.08, planned ? 3.2 : 6.05);
    main.set(full, fill, knot, flutter, down, Math.abs(twist));
    slings(knot, sails.quaternion, twist, slack);
  }
  return { main, drogue, gear, update };
}
