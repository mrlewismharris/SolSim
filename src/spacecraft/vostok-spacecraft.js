import * as T from "three";
import { bake, group, part, plate, rod, ring, v, wire } from "./griffin-hardware.js";
import { events as e } from "./vostok-events.mjs";
import { air } from "./vostok-orbit.js";
import { recoveryGear } from "./vostok-recovery.js";
import { aralShader } from "../rendering/sputnik-atlas.js";

const pi = Math.PI, Y = v(0, 1, 0), Z = v(0, 0, 1);
const { smoothstep: smooth, clamp } = T.MathUtils;
const radius = 1.15, hatchRadius = .5;
const lip = Math.sqrt(radius ** 2 - hatchRadius ** 2);
const elevation = Math.acos(.95);
const centre = 33.86;

export function identify(node, name, facts, description) {
  node.name = name;
  node.userData.inspection = { name, facts, description, article: "Vostok 1", viewOnly: true };
  return node;
}

export function collar(body, y, r, width, finish) {
  ring(body, 0, y, 0, r, width, finish).rotation.x = pi / 2;
}

export function lathe(body, profile, finish, start = 0, length = 2 * pi) {
  const path = profile.map(([r, h]) => new T.Vector2(r, h));
  return part(body, new T.LatheGeometry(path, 96, start, length), finish);
}

// Distance per unit exit speed for a constant acceleration, then coasting.
export function travel(age, ramp) {
  const u = clamp(age / ramp, 0, 1);
  return .5 * ramp * u * u + Math.max(0, age - ramp);
}

// Three circular openings in a spherical heat shield. Each patch extends
// from the opening's edge to the edge of a cube projected onto the sphere.
// The open apertures remain visible in shadow and when viewed from inside.
function shieldPatch(hole) {
  const vertices = [], normals = [], uv = [], indices = [];
  const steps = 96, rows = 15;
  for (let i = 0; i <= steps; i++) {
    const angle = 2 * pi * i / steps, x = Math.cos(angle), y = Math.sin(angle);
    const edge = 1 / Math.max(Math.abs(x), Math.abs(y));
    for (let j = 0; j <= rows; j++) {
      const r = T.MathUtils.lerp(hole ? hatchRadius / lip : 0, edge, j / rows);
      const n = v(x * r, y * r, 1).normalize();
      normals.push(...n.toArray());
      vertices.push(...n.multiplyScalar(radius).toArray());
      uv.push(x * r, y * r);
      if (i && j) {
        const d = i * (rows + 1) + j, a = d - rows - 2;
        indices.push(a, a + 1, d, a, d, d - 1);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  return geometry.setIndex(indices);
}

// Trace the moving Earth on the uncharred capsule. Use precomputed UV
// derivatives at the date-line discontinuity, as on the PS-1 mirror.
function skinFinish() {
  const skin = new T.MeshStandardMaterial({ color: 0xc4cecf, roughness: .27, metalness: .68, side: T.DoubleSide });
  const uniforms = {
    saUp: { value: Y.clone() }, saLight: { value: Y.clone() }, saHeight: { value: 1 },
    saLand: { value: null }, saCloud: { value: null }, saAtlas: { value: null },
    saBurn: { value: 0 }, saShine: { value: 0 },
  };
  skin.customProgramCacheKey = () => "3KA-skin";
  skin.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = `
      uniform vec3 saUp, saLight;
      uniform float saHeight, saBurn, saShine;
      uniform sampler2D saLand, saCloud, saAtlas;
      ${aralShader}
      // Isolate UV derivatives from hardwareDetail's position gradients in main().
      vec3 reflectedEarth(vec3 ray) {
        float mu = dot(-ray, saUp);
        float dip = sqrt(max(0.,1.-1./(saHeight*saHeight)));
        float t = saHeight*mu - sqrt(max(0., 1. - saHeight*saHeight*(1.-mu*mu)));
        vec3 p = normalize(saHeight*saUp + t*ray);
        vec2 st = vec2(.5-atan(p.z,p.x)/6.2831853,.5+asin(clamp(p.y,-1.,1.))/3.1415927);
        vec2 dx = dFdx(st), dy = dFdy(st);
        dx.x -= round(dx.x);
        dy.x -= round(dy.x);
        vec4 lake = historicAral(saAtlas,st);
        vec3 land = mix(textureGrad(saLand, st, dx, dy).rgb,lake.rgb,lake.a);
        float cloud = textureGrad(saCloud, st, dx, dy).r;
        float sun = smoothstep(-.11,.48,dot(p,saLight));
        vec3 surface = mix(land*land, vec3(.86,.9,.96), smoothstep(.04,.73,cloud));
        vec3 earth = (.04+.96*sun)*(surface+vec3(.01,.04,.11));
        float width = max(fwidth(mu), .007);
        vec3 limb = (.1+.9*sun)*vec3(.2,.51,.94)*exp(-abs(mu-dip)/max(.022,width));
        return earth*smoothstep(dip-width,dip+width,mu)+limb;
      }
    ` + shader.fragmentShader.replace("#include <opaque_fragment>", `
      vec3 ray = transpose(mat3(viewMatrix))*reflect(-normalize(vViewPosition), normal);
      outgoingLight += saShine*reflectedEarth(ray)*.74;
      outgoingLight *= mix(vec3(1.),vec3(.058,.041,.036),saBurn);
      #include <opaque_fragment>
    `);
  };
  return {
    skin,
    update(t, { altitude = 0, up, sun, dayMap, clouds, atlas }) {
      const burn = smooth(t, e.entry, e.peak + 25);
      uniforms.saBurn.value = burn;
      uniforms.saShine.value = smooth(t, e.fairing1, e.fairing1 + 1) * (1 - burn);
      skin.metalness = .68 - .57 * burn;
      skin.roughness = .27 + .54 * burn;
      uniforms.saHeight.value = 1 + Math.max(0, altitude) / 6371;
      if (up) uniforms.saUp.value.copy(up);
      if (sun) uniforms.saLight.value.copy(sun);
      uniforms.saLand.value = dayMap ?? null;
      uniforms.saCloud.value = clouds ?? null;
      uniforms.saAtlas.value = atlas ?? null;
    },
  };
}

function descentModule(parent, m) {
  const capsule = identify(group(parent), "3KA No. 3 · Descent module", "2.30 m · three 1 m hatches",
    "The entry hatch opens for the ejection seat. The larger white parachute belongs to the empty sphere.");
  // The four retaining bands meet at a pyrotechnic lock at the crown.
  rod(capsule, v(0, 1.144), v(0, 1.184), .072, m.graphite, .067, 32);
  collar(capsule, 1.182, .06, .006, m.steel);
  const { skin, update } = skinFinish();
  const shell = group(capsule);
  shell.rotation.x = -elevation;
  const frame = group(shell);
  const covers = [];
  const glass = new T.MeshStandardMaterial({ color: 0x17324a, metalness: .43, roughness: .1, envMap: m.steel.envMap });
  function port(p, z, r) {
    rod(p, v(0, 0, z - .045), v(0, 0, z), r + .033, m.graphite, r + .033, 48);
    ring(p, 0, 0, z, r, .018, m.steel);
    rod(p, v(0, 0, z), v(0, 0, z + .001), r, glass, r, 48);
  }
  const axes = [Z, Y, v(0, 0, -1), v(1), v(-1), v(0, -1)];
  for (const [i, axis] of axes.entries()) {
    const panel = group(frame);
    panel.quaternion.setFromUnitVectors(Z, axis);
    part(panel, shieldPatch(i < 3), skin);
    if (i === 3) port(panel, 1.17, .119);
    if (i >= 3) continue;
    const hatch = group(shell);
    hatch.quaternion.copy(panel.quaternion);
    hatch.name = ["Ejection hatch", "Parachute cover", "Service hatch"][i];
    covers.push(hatch);
    ring(panel, 0, 0, lip, .5, .018, m.graphite);
    ring(panel, 0, 0, lip + .008, .495, .009, m.steel);
    const sleeve = part(panel, new T.CylinderGeometry(.49, .49, .15, 64, 1, true), m.alloy, 0, 0, lip - .075);
    sleeve.rotation.x = pi / 2;
    for (let k = 0; k < 30; k++) {
      const a = k * pi / 15, x = .523 * Math.sin(a), y = .523 * Math.cos(a);
      rod(panel, v(x, y, lip - .019), v(x, y, lip + .002), .012, m.steel, .011, 6);
    }
    const cap = part(hatch, new T.SphereGeometry(radius, 72, 12, 0, 2 * pi, 0, Math.asin(.489 / radius)), skin);
    cap.rotation.x = pi / 2;
    rod(hatch, v(0, 0, lip - .026), v(0, 0, lip + .004), .486, m.graphite, .486, 64);
    // Eight spokes terminate at one boss on the inside of each hatch.
    rod(hatch, v(0, 0, lip - .051), v(0, 0, lip - .026), .045, m.alloy);
    for (let j = 0; j < 8; j++) {
      const rib = group(hatch);
      rib.rotation.z = j * pi / 4;
      plate(rib, .236, 0, lip - .037, .392, .025, .023, m.alloy);
    }
    if (i !== 1) port(hatch, 1.166, i ? .134 : .112);
    if (i === 2) {
      const vzor = group(hatch);
      plate(vzor, 0, .215, 1.123, .337, .107, .086, m.alloy, .012);
      plate(vzor, 0, .19, 1.194, .332, .024, .128, glass).rotation.x = -.61;
    }
    bake(hatch);
  }
  // Interior seen through the open hatch, with the guide rails extending
  // from the ejection seat towards the inner end of the collar.
  for (const x of [-.305, .305]) rod(frame, v(x, -.18, -.8), v(x, -.18, .92), .019, m.steel);
  plate(frame, 0, -.32, -.42, .84, .45, .18, m.graphite, .033);
  for (let i = 0; i < 5; i++) port(group(frame, (i - 2) * .14, -.22, -.29), 0, .034);
  bake(frame);
  const [hatch, cover] = covers;
  hatch.pivot = v(0, 0, lip);
  cover.pivot = v(0, 0, lip);
  return {
    capsule, hatch, cover,
    update(t, ctx) {
      update(t, ctx);
      const loose = smooth(t, e.reseal, e.reseal + 1.35) * (1 - smooth(t, e.reseal + 25, e.reseal + 26.35));
      // A bounded lateral lift represents the preflight seal inspection.
      const age = Math.max(0, t - e.hatch), gap = travel(age, .035);
      hatch.visible = age < 8;
      hatch.position.set(0, .044 * loose + .8 * gap, .36 * loose + 11 * gap);
      hatch.rotation.x = .18 * loose + 1.65 * gap;
      const open = travel(t - e.eject, .07);
      cover.visible = open < 8;
      cover.position.set(4 * open, lip + 7 * open, -lip);
      cover.rotation.x = -pi / 2 - 1.25 * open;
    },
  };
}

// Thread the four bands between the gas bottles and clear the hatches.
// The replay approximates each cut strip flexing out as a rigid arc.
function restraints(service, m) {
  const strip = new T.BoxGeometry(.026, 1, .006, 1, 80, 1);
  const { position } = strip.attributes;
  const start = .04, end = 2.48;
  const point = (angle, depth) => {
    const r = radius + .007 + depth + .018 * (1 - smooth(angle, .75, .94));
    return v(0, r * Math.cos(angle), r * Math.sin(angle));
  };
  for (let i = 0; i < position.count; i++) {
    const angle = T.MathUtils.lerp(end, start, position.getY(i) + .5);
    const p = point(angle, position.getZ(i));
    position.setXYZ(i, position.getX(i), p.y, p.z);
  }
  strip.computeVertexNormals();
  const hinge = point(end, 0);
  return [5, 11, 21, 27].map(direction => {
    const foot = group(service);
    foot.rotation.y = direction * pi / 16;
    rod(foot, v(0, -1.127, .695), hinge, .031, m.alloy, .021);
    rod(foot, v(-.043, hinge.y, hinge.z), v(.043, hinge.y, hinge.z), .021, m.steel);
    bake(foot);
    const band = part(foot, strip, m.steel);
    band.name = "Retaining band";
    band.pivot = hinge;
    band.castShadow = band.receiveShadow = true;
    return band;
  });
}

function equipment(parent, m, jet) {
  const service = identify(group(parent), "3KA · Equipment module", "TDU-1 · 16 spherical bottles",
    "Two opposed cones housed the instrumentation and the single braking engine. Radiator shutters controlled the heat loss.");
  const body = group(service);
  const green = m.enamel.clone();
  green.color.setHex(0x467360);
  const bands = m.steel.clone();
  bands.color.setHex(0xe7d8ae);
  const straps = restraints(service, m);
  lathe(body, [[.24, -2.94], [.41, -2.84], [1.17, -2.17], [1.175, -2.13],
    [.853, -1.23], [.62, -1.046], [.45, -1.113], [.19, -1.18], [0, -1.18]], m.ivory);
  // Annular bearing pressed against the underside of the sphere.
  collar(body, -1.07, .521, Math.hypot(1.07, .521) - radius, m.graphite);
  for (const [y, r] of [[-2.19, 1.16], [-2.13, 1.174], [-2.07, 1.159], [-1.28, .87], [-1.19, .82]])
    collar(body, y, r, .018, m.steel);
  for (let i = 0; i < 32; i++) {
    const p = group(body);
    p.rotation.y = i * pi / 16;
    rod(p, v(0, -2.84, .41), v(0, -2.17, 1.176), .012, m.alloy);
    plate(p, 0, -1.73, 1.04, .167, .61, .045, m.graphite).rotation.x = -.337;
    for (let j = 0; j < 7; j++)
      plate(p, 0, -1.97 + .08 * j, 1.144 - j * .028, .154, .069, .018, m.alloy).rotation.x = -.65;
    if (i % 2) continue;
    const pod = group(p, 0, -.885, 1.008);
    part(pod, new T.SphereGeometry(.182, 28, 18), green);
    ring(pod, 0, 0, 0, .183, .008, bands).rotation.y = pi / 2;
    ring(pod, 0, 0, 0, .181, .005, m.steel).rotation.x = pi / 2;
    rod(p, v(0, -.89, .99), v(0, -1.38, .906), .032, m.alloy);
    wire(p, [[0, -.89, 1.166], [0, -.89, 1.215], [.115, -.94, 1.18],
      [.17, -1.066, 1.04], [.17, -1.213, .81]], .012, m.copper);
    if (i % 8 !== 0) continue;
    // Two sets of eight attitude jets on four equipment racks.
    plate(p, 0, -1.45, .985, .236, .238, .109, m.enamel, .02);
    for (let j = 0; j < 4; j++) {
      const q = group(p, 0, -1.45, 1.036);
      q.rotation.z = j * pi / 2;
      rod(q, v(0, .045, 0), v(0, .126, .103), .025, m.steel, .047, 16);
      rod(q, v(0, .126, .103), v(0, .128, .105), .042, m.graphite, .042, 16);
    }
  }
  const sensor = group(body, .71, -1.41, .714);
  sensor.rotation.y = pi / 4;
  rod(sensor, v(), v(0, 0, .17), .117, m.enamel, .093, 36);
  rod(sensor, v(0, 0, .164), v(0, 0, .172), .079, m.graphite, .079, 36);
  ring(sensor, 0, 0, .17, .03, .005, m.steel);
  bake(body);

  const thruster = identify(group(service), "TDU-1", "Braking engine · 1,600 kgf",
    "The braking impulse fell short. Timer cutoff inhibited the normal separation sequence.");
  lathe(thruster, [[.236, -3.05], [.139, -2.94], [.118, -2.94], [.218, -3.05], [.236, -3.05]], m.copper);
  collar(thruster, -3.042, .232, .007, m.steel);
  rod(thruster, v(0, -2.942), v(0, -2.926), .247, m.graphite, .247, 48);
  for (let i = 0; i < 4; i++) {
    const p = group(thruster);
    p.rotation.y = i * pi / 2;
    rod(p, v(0, -3.027, .303), v(0, -2.882, .296), .047, m.graphite, .023, 20);
    wire(p, [[0, -2.9, .258], [0, -2.96, .242], [.096, -2.976, .21], [.196, -2.975, 0]], .011, m.steel);
  }
  bake(thruster);
  const brake = jet(thruster, 0, -3.05, 0, .218, 90, { fringe: v(.58, .38, .24), brightness: 1.12, flare: .17 });
  const leak = jet(thruster, 0, -3.027, .303, .047, 91, { fringe: v(.53, .62, .85), brightness: .34 }, v(0, -.85, .527).normalize());

  const antennas = [];
  // Four long whips and short hairpin aerials unfold from the bottle ring.
  for (let i = 0; i < 15; i++) {
    const a = [1, 5, 9, 13, 3, 7, 11, 15, 2, 6, 10, 14, 4, 12, 8.7][i];
    const base = group(service);
    base.rotation.y = a * pi / 8;
    rod(base, v(0, -1.26, .865), v(0, -1.02, 1.209), .022, m.alloy);
    rod(base, v(-.05, -1.02, 1.209), v(.05, -1.02, 1.209), .028, m.steel);
    bake(base);
    const antenna = group(base, 0, -1.02, 1.209);
    antenna.name = i < 4 ? "Zarya whip" : "Telemetry aerial";
    rod(antenna, v(0, -.052, 0), v(0, .074, 0), .036, m.steel, .028);
    if (i < 4 || i > 11)
      rod(antenna, v(0, .07, 0), v(0, i < 4 ? 2.02 : 1.58, 0), .011, m.alloy, .004);
    else wire(antenna, [[-.009, .05, 0], [-.046, .16, 0], [-.046, 1.064, 0],
      [0, 1.115, 0], [.046, 1.064, 0], [.046, .16, 0], [.009, .05, 0]], .009, m.steel);
    bake(antenna);
    antennas.push(antenna);
  }
  return {
    service, antennas,
    update(t, power) {
      brake(power, 10, .27);
      const escaping = smooth(t, e.delay, e.delay + .15) * (1 - smooth(t, e.delay + 2, e.delay + 6));
      leak(escaping, 1.2, .3);
      antennas.forEach((a, i) => {
        const start = e.deploy + .39 + i * .018;
        a.rotation.x = (i < 4 ? 1.28 : i < 8 ? 2.16 : i < 12 ? .67 : .95) * smooth(t, start, start + 1.05);
      });
      const age = travel(t - e.separate, .26);
      for (const band of straps) band.rotation.x = 1.78 * smooth(t, e.separate, e.separate + .56);
      service.visible = age < 36;
      service.position.set(.042 * age, -1.1 * age, 0);
      service.rotation.z = age * .091;
    },
  };
}

export function buildVostok(parent, m, { jet }) {
  const ship = group(parent, 0, centre);
  const sa = descentModule(ship, m);
  const po = equipment(ship, m, jet);
  const gear = recoveryGear(parent, m, centre, elevation);
  // Orient the incandescent gas by the direction of motion rather than the
  // continuously changing attitude of the sphere.
  const wake = group(parent, 0, centre);
  wake.scale.setScalar(radius / 1.94);
  const heat = jet(wake, 0, 2.42, 0, 1.94, 94, { sphere: true });
  const glow = new T.PointLight(0xff7225, 0, 6);
  glow.position.y = 2;
  wake.add(glow);
  return {
    capsule: sa.capsule, hatch: sa.hatch, cover: sa.cover,
    service: po.service, antennas: po.antennas, ...gear,
    update(t, context, power) {
      ship.rotation.y = -pi / 4 * (1 - smooth(t, e.entry, e.hatch - 3));
      const { capsuleOffset, altitude = 0, speed = 0, motion, pose } = context;
      const offset = sa.capsule.position.set(0, 0, 0);
      if (capsuleOffset && t >= e.eject) offset.copy(capsuleOffset);
      const clearance = .35 * smooth(t, e.eject, e.capsuleDrogue);
      if (!context.followCapsule) offset.y += clearance;
      sa.update(t, context);
      po.update(t, power);
      gear.update(t, offset, context.followCapsule ? clearance : 0);
      // Sutton–Graves relative heating. Speed in km/s, density in kg/m³.
      // Scale to the shader's [0,1] intensity, not a heat-flux readout.
      const hot = t < e.separate || t >= e.hatch ? 0
        : Math.min(1, Math.sqrt(air(altitude) / radius) * speed ** 3 / 7.4);
      if (hot && pose && motion) {
        const direction = motion.clone().applyQuaternion(pose.rotation.clone().invert()).normalize();
        wake.quaternion.setFromUnitVectors(Y, direction);
      }
      heat(hot, 46, .24);
      glow.intensity = hot * 6;
    },
  };
}
