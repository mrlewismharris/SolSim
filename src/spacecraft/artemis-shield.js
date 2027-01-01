import * as T from "three";
import { plasmaField } from "../shaders/engine-exhaust.js";
import { group, part, texture, v } from "./griffin-hardware.js";
import { assembly, lathe, radial } from "./artemis-hardware.js";
import { air } from "./earth-flight.js";

const { smoothstep: smooth } = T.MathUtils;
const radius = 2.515, tau = 2 * Math.PI;
const shieldY = r => 83.5 + .065 * r * r;
const charcoal = new T.Color(0x696460);

// Sutton–Graves scaling for a fixed nose radius. Earth-fixed speed in
// km/s and model density in kg/m³ give a relative light curve, not a
// heat flux. Suppress the dim skip and compress the display range.
export function artemisHeating({ t, e, speed, altitude, artemis2 }) {
  if (t <= e.entry || t >= e.cover) return 0;
  const heating = Math.sqrt(air(altitude)) * speed ** 3;
  // Full scale follows each reconstruction's peak. The steeper second
  // flight otherwise saturates the plasma for more than ten seconds.
  const peak = artemis2 ? 15.05 : 14.8;
  return T.MathUtils.clamp((heating - 1.8) / (peak - 1.8), 0, 1) ** .69;
}

// Project a seven-ring reconstruction of the 186 billets onto the convex
// surface. IG-24-011, figures 3–4. The scar locations are illustrative.
function avcoat(spots) {
  if (!globalThis.document) return null;
  return texture(1024, 1024, c => {
    c.translate(512, 512);
    c.scale(512 / radius, -512 / radius);
    c.fillStyle = "#5a4338";
    c.fillRect(-3, -3, 6, 6);
    const counts = [6, 12, 18, 24, 30, 42, 54];
    for (const [j, n] of counts.entries()) {
      const r = radius * j / counts.length, outer = radius * (j + 1) / counts.length;
      for (let k = 0; k < n; k++) {
        const a = tau * (k + .5) / n, b = a + tau / n;
        c.fillStyle = ["#f3e4d2", "#e2cdbb", "#ecdeca", "#f1d8bf"][(k + 5 * j) % 4];
        c.beginPath();
        c.arc(0, 0, outer - .003, a + .003, b - .003);
        c.arc(0, 0, r + .003, b - .003, a + .003, true);
        c.fill();
        const theta = (a + b) * .5;
        c.fillStyle = "#776253";
        c.fillRect((r + .18) * Math.cos(theta), (r + .18) * Math.sin(theta), .019, .019);
      }
    }
    if (!spots) return;
    let seed = 5236;
    const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < spots; i++) {
      const a = i ? i * 2.4 : Math.PI / 4;
      const r = i ? .1 + 2.16 * Math.sqrt(i / spots) : 1.405;
      const size = i || spots === 9 ? .031 + .09 * random() ** 2 : .197;
      c.save();
      c.translate(r * Math.cos(a), r * Math.sin(a));
      c.rotate(a + random());
      c.scale(size, size * (.51 + random() * .37));
      for (const [j, color] of ["#9c846f", "#1d1d19", "#524b41", "#817469"].entries()) {
        c.fillStyle = color;
        c.beginPath();
        for (let k = 0; k < 32; k++) {
          const theta = tau * k / 32, scale = 1.05 + .4 * random() - .21 * j;
          c.lineTo(scale * Math.cos(theta), scale * Math.sin(theta));
        }
        c.fill();
      }
      c.restore();
    }
  });
}

// Integrate the shock and wake in the capsule's own frame. Clip each ray
// at Orion's actual curved shield so the close-up never sees hot gas
// through the back of the vehicle. y=0 is 0.42 m ahead of the shield.
function shockLayer(parent, turbulence) {
  const time = { value: 0 }, strength = { value: 0 };
  const material = new T.ShaderMaterial({
    uniforms: { turbulence, seconds: time, strength },
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `
      varying vec3 start, ray;
      void main() {
        start = position + vec3(0.,12.,0.);
        vec4 eye = modelViewMatrix * vec4(position, 1.);
        ray = transpose(mat3(modelViewMatrix)) * eye.xyz;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      varying vec3 start, ray;
      uniform highp sampler3D turbulence;
      uniform float seconds, strength;
      ${plasmaField}
      void main() {
        vec3 d = normalize(ray);
        float axial = (d.y > 0. ? 24. - start.y : start.y) / max(.00001, abs(d.y));
        float a = max(.00001, dot(d.xz,d.xz));
        float b = dot(start.xz, d.xz);
        float c = min(0., dot(start.xz,start.xz) - 49.);
        float path = min(axial, (sqrt(b*b-a*c)-b)/a);
        float A = .065 * a, B = d.y - .13*b;
        float C = .42 + .065*dot(start.xz,start.xz) - start.y;
        float disc = B*B - 4.*A*C;
        if (disc >= 0. && B > 0. && C >= 0.) {
          float hit = 2.*C / (B + sqrt(disc));
          if (length(start.xz + d.xz*hit) <= 2.515) path = min(path, hit);
        }
        vec3 light = vec3(0.);
        float ds = path / 36.;
        for (int i=0; i<36; i++) {
          vec3 p = start + d * ((float(i) + .5)*ds);
          float r = length(p.xz);
          if (p.y > .82 && r < max(0., 2.515 - .49 * (p.y - .82))) break;
          float h = max(0.,p.y-.055);
          float edge = 2.78 * sqrt(max(0.,1. - pow(max(0.,1. - h/1.09),2.))) + h*.111;
          float fade = smoothstep(.0,.18,p.y) * (1.-smoothstep(8.,24.,p.y));
          light += fade * ds * plasmaEmission(p, h, r, edge);
        }
        gl_FragColor = vec4(1. - exp(-light * strength), 1.);
      }`,
  });
  const plasma = part(parent, new T.CylinderGeometry(7, 7, 24, 64), material, 0, 95.08);
  return (t, heat) => {
    plasma.visible = heat > .001;
    strength.value = heat;
    time.value = t % 32;
  };
}

export function heatShield(parent, m, turbulence, crewed) {
  const plasma = shockLayer(parent, turbulence);
  const shield = assembly(parent, "Avcoat heat shield", "Orion · 5.03 m diameter",
    crewed ? "NASA found nine spots of char loss on Integrity’s 186-block heat shield. Locations and appearance are illustrative." :
      "Gas trapped in the ablative layer caused unexpected loss of char between heating pulses. The damage pattern is illustrative.");
  const profile = Array.from({ length: 25 }, (_, i) => {
    const r = i * radius / 24;
    return [r, shieldY(r)];
  });
  const tiles = [avcoat(0), avcoat(crewed ? 9 : 106)];
  m.shield.map = tiles[0];
  const skin = lathe(shield, profile.concat([[radius, 83.9835]]), m.shield);
  const { position, uv } = skin.geometry.attributes;
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, .5 + position.getX(i) / (2 * radius), .5 + position.getZ(i) / (2 * radius));
  const bolts = [];
  radial(shield, 4, (mount, i) => {
    const bolt = assembly(mount, "Separation bolt", "Orion · Heat shield interface",
      crewed ? "The service module separates at four points on the heat shield. Avcoat protects the exposed interface during entry." :
        "Three of four exposed bolts experienced more erosion than expected. Hot gas could have reached the structure behind the shield.");
    bolt.position.set(0, shieldY(1.86), 1.86);
    bolt.rotation.x = -.237;
    // A recessed floor stays visible around each eroding head. Do not
    // extend it under the copper ring, which has its own exposed face.
    lathe(bolt, [[0, -.004], [.068, -.004], [.068, -.011]], m.black);
    lathe(bolt, [[.068, -.011], [.119, -.012], [.137, -.01]], m.copper);
    lathe(bolt, [[.137, -.01], [.143, -.009], [.16, 0], [.16, .004]], m.black);
    const head = group(bolt);
    lathe(head, [[0, -.013], [.033, -.013], [.041, -.017], [.047, -.017],
      [.051, -.013], [.064, -.013], [.066, -.009], [.066, .012]], m.alloy);
    if (!crewed && i !== 2) bolts.push(head);
  });
  return flight => {
    const { t, e } = flight;
    const heat = artemisHeating(flight);
    plasma(t, heat);
    m.shield.color.setHex(0xe3c8ae).lerp(charcoal, smooth(t, e.entry, crewed ? e.contact : e.skip));
    m.shield.emissive.setHex(0xe53810).multiplyScalar(.19 * heat);
    m.shield.map = tiles[Number(t >= (crewed ? e.contact : e.damage))];
    for (const head of bolts) {
      const erosion = smooth(t, e.bolts - 4, e.bolts);
      head.scale.set(1 - .52 * erosion, 1 - .26 * erosion, 1 - .58 * erosion);
      head.rotation.x = .17 * erosion;
      head.children[0].material = t >= e.bolts ? m.nozzle : m.alloy;
    }
    return heat;
  };
}
