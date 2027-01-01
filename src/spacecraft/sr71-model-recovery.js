import * as T from "three";
import { bake, group, part, plate, rod, ring, v } from "./griffin-hardware.js";

const { smoothstep } = T.MathUtils;
const { PI, sin, cos } = Math;
const sides = [-1, 1];

// The 37.9 ft wheelbase is dimension D in USACE TSC 13-2, p. 363.
// Main struts fold inboard. The twin nose wheels swing forward.
export function landingGear(root, m, side = 0) {
  const main = side !== 0;
  const x = -4.7 + (main ? 0 : 37.9 * 0.3048);
  const radius = (0.0254 * (main ? 27.5 : 25)) / 2;
  const width = 0.0254 * (main ? 7.5 : 6.75);
  const z = (side * 13.5 * 0.3048) / 2;
  const hinge = group(root, x, 0, z);
  hinge.name = main ? (side > 0 ? "Starboard main gear" : "Port main gear") : "Nose gear";
  const strut = group(hinge);
  const axle = group(hinge, 0, -2.02 + radius);
  axle.name = "Axle";
  rod(strut, v(), v(0, -1.09, 0), 0.096, m.strut, 0.075, 16);
  rod(strut, v(0, -1.08, 0), v(0, -1.57, 0), 0.059, m.platinum);
  rod(strut, v(0, -1.4, 0), v(0, axle.position.y, 0), 0.073, m.strut);
  rod(strut, v(0, -1.02, 0), v(0, -1.12, 0), 0.095, m.seam);
  const d = main ? 0.265 : 0.15;
  rod(strut, v(0, axle.position.y, -d), v(0, axle.position.y, d), 0.078, m.alloy);
  for (const s of sides) {
    rod(strut, v(0, -1.42, 0), v(0, axle.position.y, d * s), 0.037, m.strut, 0.033);
    const elbow = v(-0.16, -1.245, s * 0.044);
    rod(strut, v(0, -1.08, s * 0.052), elbow, 0.021, m.strut);
    rod(strut, elbow, v(0, -1.42, s * 0.052), 0.021, m.strut);
  }
  let brace;
  const pivot = v(0, -0.015, -0.75 * side);
  const end = v(),
    axis = v(0, 1, 0);
  if (main) {
    brace = part(hinge, new T.CylinderGeometry(0.048, 0.055, 1, 10), m.strut);
    plate(strut, 0, -0.72, -0.106 * side, 0.81, 1.17, 0.036, m.edge, 0.012);
    plate(strut, 0, -0.71, -0.076 * side, 0.735, 1.08, 0.028, m.strut, 0.009);
    for (const x of [-0.18, 0, 0.18]) plate(strut, x, -0.7, -0.053 * side, 0.029, 1, 0.028, m.alloy);
  } else {
    const lamps = new T.MeshBasicMaterial({ color: 0xfff3c9 });
    for (const s of sides) {
      rod(strut, v(0.03, -1.01, 0.092 * s), v(0.21, -1.01, 0.092 * s), 0.08, m.strut);
      rod(strut, v(0.2, -1.01, 0.092 * s), v(0.22, -1.01, 0.092 * s), 0.065, lamps);
      plate(strut, -0.146, -0.88, 0.243 * s, 0.82, 0.266, 0.031, m.panel);
    }
  }
  bake(strut);

  for (const offset of main ? [-0.266, 0, 0.266] : [-0.128, 0.128]) {
    // The graphite-grey main tyres have an aluminium-impregnated casing.
    const tire = ring(axle, 0, 0, offset, radius - width * 0.45, width * 0.45, main ? m.wheel : m.seam);
    tire.scale.z = 1.11;
    for (const d of [-0.031, 0.031]) ring(axle, 0, 0, offset + d, radius - 0.009, 0.0065, m.seam);
    const h = width * 0.46;
    rod(axle, v(0, 0, offset - h), v(0, 0, offset + h), 0.208, m.strut, 0.208, 20);
    for (const s of sides) {
      const f = offset + s * h;
      ring(axle, 0, 0, f, 0.195, 0.014, m.alloy);
      ring(axle, 0, 0, f, 0.07, 0.017, m.trim);
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4;
        const hole = part(
          axle,
          new T.CircleGeometry(0.032, 8),
          m.seam,
          0.132 * sin(a),
          0.132 * cos(a),
          f + 0.003 * s,
        );
        hole.scale.x = 0.76;
      }
    }
  }
  bake(axle);
  return ({ gear = 0, distance = 0 }) => {
    hinge.visible = gear > 0;
    const angle = ((1 - gear) * PI) / 2;
    if (main) {
      hinge.rotation.x = side * angle;
      // Transform the wing fitting into the moving strut's frame.
      const fixed = pivot.clone().applyAxisAngle(end.set(1, 0, 0), -hinge.rotation.x);
      end.set(0, -0.93, 0);
      brace.position.lerpVectors(fixed, end, 0.5);
      brace.scale.y = end.sub(fixed).length();
      brace.quaternion.setFromUnitVectors(axis, end.normalize());
    } else hinge.rotation.z = angle;
    axle.rotation.z = -distance / radius;
  };
}

// A nominal 40 ft laid-out diameter spans about 7.76 m if the fabric
// forms a hemisphere. Each ribbon is a separate strip with open gaps,
// tied to the same skirt points as the suspension lines.
export function dragChute(root) {
  const pack = group(root, -10.26, 1.05, 0);
  pack.name = "Ribbon chute";
  const canopy = group(pack),
    risers = group(pack),
    lines = group(pack);
  const orange = new T.MeshStandardMaterial({ color: 0xec5321, roughness: 0.92, side: T.DoubleSide });
  const vermilion = orange.clone();
  vermilion.color.set(0xbe340c);
  const seam = new T.MeshStandardMaterial({ color: 0xc7a97c, roughness: 0.88 });
  const radius = (40 * 0.3048) / PI;
  const length = 16,
    bridle = 7;
  const count = 32;
  const bands = 23;
  for (let i = 0; i < bands; i++) {
    const start = (i * 1.405) / bands;
    const strip = new T.SphereGeometry(
      radius,
      4 * count,
      2,
      0,
      2 * PI,
      PI / 2 + start,
      (1.405 * 0.91) / bands,
    );
    strip.rotateZ(-PI / 2);
    const p = strip.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const billow = 0.025 * (1 - cos(count * Math.atan2(p.getZ(k), p.getY(k))));
      p.setXYZ(k, p.getX(k) * (1 + billow), p.getY(k) * (1 + billow), p.getZ(k) * (1 + billow));
    }
    strip.computeVertexNormals();
    part(canopy, strip, i % 5 === 0 ? vermilion : orange);
  }
  for (let i = 0; i < count; i++) {
    const a = (i * 2 * PI) / count;
    const edge = v(0, radius * cos(a), radius * sin(a));
    const anchor = v(0, .054 * cos(a), .054 * sin(a));
    rod(lines, anchor, edge.clone().setX(-length), 0.013, seam, 0.013, 5);
    // One continuous seam follows each gore. Separate capped rods
    // exposed coincident patches wherever two segments met.
    const gore = [edge];
    for (let j = 1; j <= 12; j++) {
      const b = (j * 1.405) / 12;
      const next = edge
        .clone()
        .multiplyScalar(cos(b))
        .setX(-radius * sin(b));
      gore.push(next);
    }
    part(canopy, new T.TubeGeometry(new T.CatmullRomCurve3(gore), 12, 0.017, 5), seam);
  }
  rod(risers, v(), v(-bridle, 0, 0), 0.063, seam);
  bake(risers);
  bake(lines);
  bake(canopy);
  return ({ chute = 0, pitch = 0, t = 0, releaseTime = -1, releaseDistance = 0 }) => {
    pack.visible = chute > 0;
    if (!pack.visible) return;
    const dt = Math.max(0, releaseTime);
    // At jettison the whole canopy inherits the rollout speed. Aerodynamic
    // braking acts on the canopy while the aeroplane carries on downfield.
    const travel = (41 / 1.85) * (1 - Math.exp(-1.85 * dt));
    pack.position.x = -10.26 + travel - Math.max(0, releaseDistance);
    pack.position.y = 1.05 - 2.968 * smoothstep(dt, 0, 0.91);
    const stretch = smoothstep(chute, 0, 0.72);
    const fill = 0.02 + 0.98 * smoothstep(chute, 0.34, 1);
    const collapse = smoothstep(dt, 0, 1.25);
    const angle = (1 - collapse) * (0.111 + 0.016 * sin(t * 2.38) + pitch);
    const lift = stretch * Math.tan(angle);
    const weave = (1 - collapse) * stretch * 0.032 * sin(t * 2.15);
    risers.rotation.z = -angle;
    risers.rotation.y = weave;
    risers.scale.x = stretch;
    lines.position.set(-bridle * stretch, bridle * lift, bridle * weave);
    canopy.position.set(-(length + bridle) * stretch, (length + bridle) * lift, (length + bridle) * weave);
    const r = fill * (1 - 0.85 * collapse);
    const clearance = 2.02 + pack.position.y + canopy.position.y;
    const h = Math.min(r, clearance / (radius * 1.06));
    // Shear the suspension lines upwards toward the inflated skirt.
    lines.matrixAutoUpdate = false;
    lines.matrix.set(
      stretch,
      0,
      0,
      lines.position.x,
      -lift,
      h,
      0,
      lines.position.y,
      -weave,
      0,
      r,
      lines.position.z,
      0,
      0,
      0,
      1,
    );
    lines.matrixWorldNeedsUpdate = true;
    canopy.scale.set(fill, h, r);
  };
}
