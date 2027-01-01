// Anonymous winter search party. Distances are metres in each jumper's
// own frame. The caller owns the position and heading of that frame.
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { group, part, plate, ring, rod, v, wire } from "./griffin-hardware.js";

const { PI, sin, cos, abs } = Math;
const { smoothstep: ease, lerp, clamp } = T.MathUtils;
const sides = [-1, 1];
const leather = 0x392f29, sole = 0x241f1f, web = 0x9b8961, trim = 0x544f38, steel = 0xadb0a7;
const red = 0xad3425, fleece = 0xa99675, wool = 0x494336, piping = 0x766f52;

// The back of the right glove is local +X and the fingers extend along
// −Y. Turn the palm skyward with the thumb outside the offered hand.
const dorsum = v(.24, -.8, -.55).normalize();
const thumb = dorsum.clone().cross(v(.49, .59, -.65)).normalize();
const palmUp = new T.Quaternion().setFromRotationMatrix(
  new T.Matrix4().makeBasis(dorsum, thumb.clone().cross(dorsum), thumb));

// Pack all cloth, leather and webbing colours into a single vertex-colour
// batch for each articulated piece. One small repeat gives the weave.
function finishes() {
  const grain = new Uint8Array(128 * 128);
  let seed = 239;
  for (let i = 0; i < grain.length; i++) {
    seed = Math.imul(1664525, seed) + 1013904223;
    grain[i] = (seed >>> 26) + ((i ^ (i >> 7)) & 1) * 64 + 68;
  }
  const map = new T.DataTexture(grain, 128, 128, T.RedFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  return {
    cloth: new T.MeshStandardMaterial({ vertexColors: true, bumpMap: map, bumpScale: .00048, roughness: .89 }),
    metal: new T.MeshStandardMaterial({ vertexColors: true, metalness: .54, roughness: .37 }),
    // Reflect a cold horizon and the weak winter sun on both curved
    // lenses. Keep the highlight fixed in view as the hood turns.
    glass: new T.ShaderMaterial({
      vertexShader: `
        varying vec3 eye, n;
        void main() {
          n = normalMatrix * normal;
          vec4 p = modelViewMatrix * vec4(position, 1.);
          eye = p.xyz;
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader: `
        varying vec3 eye, n;
        void main() {
          vec3 r = reflect(normalize(eye), normalize(n));
          float h = r.y - .045 + .012 * sin(11. * r.x);
          float snow = 1. - smoothstep(-.01, .024, h);
          vec3 color = mix(vec3(.054,.034,.023), vec3(.027,.038,.058), h * .72 + .3);
          color += snow * vec3(.091,.089,.078) * (1.+h*.82);
          color *= .56 + .44 * smoothstep(.002, .05, abs(h));
          float glint = max(0., dot(r, normalize(vec3(.37,.42,.82))));
          color += vec3(1.,.97,.89) * (3.8 * pow(glint, 940.) + .48 * pow(glint, 119.));
          gl_FragColor = vec4(color, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  };
}

function sew(root, m) {
  const batches = new Map();
  for (const child of root.children) {
    const color = child.material;
    const finish = color === steel ? m.metal : color === lens ? m.glass : m.cloth;
    if (!batches.has(finish)) batches.set(finish, []);
    const g = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry;
    child.updateMatrix();
    g.applyMatrix4(child.matrix);
    const rgb = new T.Color(color);
    const tint = new Float32Array(g.attributes.position.count * 3);
    for (let k = 0; k < tint.length; k += 3) rgb.toArray(tint, k);
    g.setAttribute("color", new T.BufferAttribute(tint, 3));
    batches.get(finish).push(g);
  }
  root.clear();
  for (const [finish, shapes] of batches) {
    const mesh = part(root, mergeGeometries(shapes), finish);
    mesh.castShadow = mesh.receiveShadow = true;
  }
  return root;
}

function oval(p, x, y, z, a, b, c, color, n = 14) {
  const mesh = part(p, new T.SphereGeometry(1, n, Math.ceil(n * .72)), color, x, y, z);
  mesh.scale.set(a, b, c);
  return mesh;
}

// Vary both the radius and the direction of the folds along each panel.
// The cuff pulls in around the ankle or wrist.
function quilt(p, y, length, radius, color, taper, depth = 1) {
  const g = new T.CylinderGeometry(1, 1, 1, 20, 29, true);
  const { position, uv } = g.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = uv.getY(i), a = uv.getX(i) * PI * 2;
    const b = 36 * u + 1.55 * cos(a + u * 6) + .73 * sin(2 * a + 17 * u);
    const r = radius * (1 + .042 * sin(b) - .022 * cos(2 * b) + .027 * sin(a * 9)
      + .066 * sin(PI * u) - u * taper);
    position.setXYZ(i, r * sin(a), y + u * length, r * cos(a) * depth);
  }
  g.computeVertexNormals();
  part(p, g, color);
}

function buckle(p, x, y, z, size) {
  for (const s of sides) {
    plate(p, x, y + s * size * .34, z, size, .006, .009, steel);
    plate(p, x + s * size * .45, y, z, .006, .68 * size - .006, .009, steel);
  }
  plate(p, x, y, z + .004, .006, size * .64, .006, steel);
}

function jacket(body, m, cloth, i) {
  oval(body, 0, 0, 0, .194, .146, .137, cloth);
  quilt(body, -.084, .548, .18, cloth, -.08, .78);
  oval(body, 0, .444, 0, .229, .101, .153, cloth);
  plate(body, 0, .229, .154, .028, .474, .013, trim);
  for (let j = 0; j < 7; j++) oval(body, 0, .045 + .066 * j, .163, .007, .007, .004, leather, 7);
  // Canvas pack, top flap, bundled fabric and reserve pouch.
  plate(body, 0, .282, -.177, .336, .48, .179, trim, .063);
  plate(body, 0, .326, -.262, .305, .282, .044, cloth, .02);
  plate(body, 0, .427, -.285, .316, .104, .016, piping, .008);
  plate(body, 0, .173, .187, .338, .225, .126, piping, .038);
  plate(body, 0, .218, .248, .309, .092, .022, web, .011);
  rod(body, v(0, .018), v(0, .082), .203, leather, .207, 28).scale.z = .86;
  for (const s of sides) {
    const x = s * .129;
    plate(body, x, .34, .144, .054, .331, .022, web).rotation.z = -.18 * s;
    plate(body, s * .154, .493, .01, .049, .037, .25, web, .009);
    plate(body, s * .146, .497, .119, .046, .022, .083, web).rotation.x = .73;
    plate(body, s * .103, .286, -.289, .032, .417, .014, web);
    plate(body, s * .103, .166, .26, .037, .192, .014, trim);
    buckle(body, s * .103, .169, .269, .048);
    buckle(body, s * .142, .417, .161, .055);
    ring(body, s * .17, .534, .026, .025, .006, steel);
    plate(body, s * .17, .506, .025, .037, .05, .024, trim);
    plate(body, s * .183, .042, -.013, .096, .159, .157, trim, .023);
    plate(body, s * .209, .067, -.013, .057, .067, .148, piping, .018);
  }
  plate(body, 0, .373, .169, .251, .039, .019, trim);
  buckle(body, .032, .373, .181, .056);
  wire(body, [[-.108, .398, .176], [-.091, .351, .19], [-.075, .321, .18], [-.045, .332, .174]], .007, red);
  if (i === 1 || i === 3) {
    plate(body, 0, .176, .273, .109, .102, .009, 0xd8d1bf);
    plate(body, 0, .176, .28, .077, .026, .004, red);
    plate(body, 0, .176, .281, .026, .077, .004, red);
  } else {
    plate(body, -.151, .33, .185, .067, .094, .059, sole, .01);
    for (let j = 0; j < 5; j++) plate(body, -.151, .31 + j * .008, .216, .047, .003, .004, piping);
    rod(body, v(-.17, .37, .182), v(-.184, .48, .183), .004, sole);
  }
  // Raised fleece collar and hood base.
  oval(body, 0, .525, -.028, .172, .111, .161, cloth);
  for (let j = 0; j < 3; j++) {
    const band = ring(body, 0, .513 + .022 * j, .004, .128, .024, wool);
    band.rotation.x = PI * .5;
    band.scale.x = 1.15;
  }
  sew(body, m);
}

const lens = 0x4d3927;
function face(head, m, cloth, index) {
  // The jumper is anonymous. Snow goggles and a knitted face wrap leave
  // only a narrow band of wind-reddened skin exposed beneath the lenses.
  oval(head, 0, .063, -.024, .15, .183, .153, cloth, 28);
  oval(head, 0, .07, .043, .116, .143, .103, wool, 24);
  oval(head, 0, .065, .091, .091, .081, .062, 0xb77659);
  oval(head, 0, .067, .148, .016, .035, .021, 0xaf705c);
  for (const s of sides) {
    oval(head, s * .052, .095, .13, .061, .047, .028, sole, 20).rotation.y = s * .27;
    oval(head, s * .052, .095, .141, .055, .04, .024, piping, 20).rotation.y = s * .27;
    oval(head, s * .052, .095, .146, .052, .036, .023, lens, 36).rotation.y = s * .27;
    plate(head, s * .11, .093, .092, .016, .035, .075, leather).rotation.y = -s * .282;
    wire(head, [[s * .102, .063, .083], [s * .078, .056, .132], [s * .033, .052, .153]], .005, trim);
  }
  for (let j = 0; j < 5; j++) {
    oval(head, 0, -.023 + .014 * j, .066 + .009 * j, .118 - j * .004, .033, .073,
      index % 2 ? 0x49453d : 0x3d4136, 20).rotation.z = .07 * sin(j * 2.14);
  }
  // Uneven shearling trim following the opening, with windblown tufts.
  for (let j = 0; j < 54; j++) {
    const a = 2 * PI * j / 54;
    const x = .124 * sin(a), y = .078 + .137 * cos(a), z = .091 + .01 * sin(8 * a);
    const color = [fleece, 0xb8a481, 0x958166, 0x84735c][(j * 17 + index) % 4];
    oval(head, x, y, z, .034 + .002 * sin(j), .02, .037, color, 8).rotation.z = -a;
    oval(head, x, y, z + .027, .031, .008, .013, color, 6).rotation.z = -a + .52 * cos(5 * a);
    for (let k = 0; k < 4; k++) {
      const f = j * 4 + k;
      const dx = .018 * sin(f * 1.71), dy = .013 * sin(f * 1.11);
      const strand = oval(head, x + dx, y + dy, z + .033, .017 + .009 * cos(f), .003, .006,
        k % 2 ? 0xae987a : 0x938063, 5);
      strand.rotation.set(.22 * cos(f), .36 * sin(f), -a + .46 * sin(11 * f));
    }
  }
  plate(head, 0, .173, .118, .069, .028, .022, leather, .006);
  const badge = new T.Shape(Array.from({ length: 10 }, (_, j) => {
    const a = j * PI / 5, r = j % 2 ? .005 : .012;
    return new T.Vector2(r * sin(a), r * cos(a));
  }));
  part(head, new T.ExtrudeGeometry(badge, { depth: .003, bevelEnabled: false }), red, 0, .173, .129);
  return sew(head, m);
}

function limb(root, m, cloth, sign, arm) {
  const upper = group(root), lower = group(root), tip = group(root);
  const a = arm ? .309 : .421, b = arm ? .286 : .425;
  const r = arm ? .076 : .102;
  quilt(upper, 0, a, r, cloth, .124);
  oval(upper, 0, 0, 0, r * 1.08, r * 1.05, r * 1.07, cloth);
  oval(lower, 0, 0, 0, r * .96, r, r, cloth);
  quilt(lower, 0, b, r * .927, cloth, .108);
  if (arm) {
    plate(upper, -sign * .074, .133, 0, .022, .117, .107, trim, .01);
    rod(lower, v(0, b - .07), v(0, b), .063, leather, .055, 16);
    rod(lower, v(0, b - .061), v(0, b - .049), .065, piping, .064, 16);
    oval(tip, 0, 0, 0, .052, .06, .052, leather);
    oval(tip, 0, -.054, .01, .043, .082, .058, leather);
    oval(tip, -.029 * sign, -.031, .062, .024, .053, .028, leather).rotation.x = -.62;
    oval(tip, sign * .021, -.05, .013, .027, .064, .056, wool);
    for (const z of [-.021, .012, .04])
      wire(tip, [[sign * .036, -.014, z], [sign * .046, -.064, z], [sign * .032, -.093, z]], .0021, piping);
  } else {
    rod(upper, v(0, .087), v(0, .128), .107, trim, .107, 20);
    plate(upper, -sign * .089, .236, 0, .052, .15, .146, piping, .021);
    plate(upper, -sign * .111, .204, 0, .019, .063, .149, trim, .008);
    rod(lower, v(0, .176), v(0, b), .092, leather, .068, 20);
    for (const y of [.184, .207, .342])
      rod(lower, v(0, y), v(0, y + .014), y < .3 ? .095 : .08, sole, y < .3 ? .095 : .08, 20);
    oval(tip, 0, -.009, .013, .072, .094, .095, leather);
    plate(tip, 0, -.032, .061, .147, .108, .289, leather, .047);
    plate(tip, 0, -.079, .061, .151, .035, .301, sole, .015);
    for (let j = 0; j < 8; j++) plate(tip, 0, -.098, -.067 + .036 * j, .138, .01, .018, sole);
  }
  for (const piece of [upper, lower, tip]) sew(piece, m);
  let fingers;
  if (arm) {
    fingers = group(tip, 0, -.071, .002);
    for (let j = 0; j < 4; j++) {
      const z = .044 - j * .029;
      const length = [.048, .054, .05, .038][j];
      const finger = oval(fingers, -.004 * sign, -.032, z, .02, length, .015, leather, 12);
      finger.rotation.set(.08 * (j - 1), 0, -.15 * sign);
      oval(fingers, -.011 * sign, -.012 - length, z * 1.14, .017, .021, .014, wool, 10);
    }
    sew(fingers, m);
  }
  function solve(origin, target, pole) {
    const axis = target.clone().sub(origin);
    // A hard stop at full extension makes the elbow snap straight as
    // the hand reaches the snow. Ease out the last part of the reach.
    const length = axis.length();
    const distance = arm && length > .46
      ? .46 + .133 * Math.tanh((length - .46) / .133)
      : clamp(length, .072, a + b - .0001);
    axis.normalize();
    pole.addScaledVector(axis, -axis.dot(pole)).normalize();
    const reach = (a ** 2 - b ** 2 + distance ** 2) / (2 * distance);
    upper.position.copy(origin);
    lower.position.copy(origin).addScaledVector(axis, reach)
      .addScaledVector(pole, Math.sqrt(Math.max(0, a ** 2 - reach ** 2)));
    tip.position.copy(origin).addScaledVector(axis, distance);
    const side = axis.cross(pole).normalize();
    for (const [segment, end] of [[upper, lower], [lower, tip]]) {
      const along = end.position.clone().sub(segment.position).normalize();
      segment.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(side, along, side.clone().cross(along)));
    }
  }
  return { upper, lower, tip, fingers, solve };
}

export function createRescuer(parent, index = 0) {
  const root = group(parent), body = group(root);
  root.name = "Recovery team " + (index + 1);
  const m = finishes(), cloth = [0x72714d, 0x686646, 0x716a4f, 0x525842][index % 4];
  jacket(body, m, cloth, index);
  const head = face(group(body, 0, .595, .027), m, cloth, index);
  const arms = sides.map(s => limb(root, m, cloth, s, true));
  const legs = sides.map(s => limb(root, m, cloth, s, false));
  const anchors = [v(), v()];
  const onBody = (x, y, z) => v(x, y, z).applyQuaternion(body.quaternion).add(body.position);

  function update({ t, age, step = 0, pace = 0, arrive = -1 }) {
    const clock = t + index * 1.827;
    const airborne = 1 - ease(age, -.94, 0);
    const impact = ease(age, -.085, .39) - ease(age, .58, 1.39);
    const down = ease(age, 0, .52) - ease(age, 3.42, 4.97);
    const roll = (index % 2 ? -1 : 1) * (ease(age, .12, .76) - ease(age, .77, 1.8));
    const walk = pace * ease(age, 4.7, 5.2);
    const push = ease(age, 4.61, 4.95) - ease(age, 5.06, 5.27);
    const brake = ease(arrive, -.3, -.04) - ease(arrive, .17, .48);
    const gesture = (a, b, c, d) => ease(arrive, a, b) - ease(arrive, c, d);
    const greet = gesture(-.24, .91, 3.58, 4.9);
    const reach = index === 0 ? gesture(-.24, .97, 3.42, 5.76) : 0;
    const support = index === 0 ? ease(arrive, 3.1, 5.36) : 0;
    const signal = index === 0 ? gesture(4.52, 5.54, 7.58, 8.78) : 0;
    const wipe = index === 1 ? gesture(4.2, 5.03, 6.45, 7.63) : 0;
    const nod = gesture(.31, .8, .87, 1.3) + .56 * gesture(1.5, 1.84, 1.94, 2.57);
    const answer = index === 0 ? gesture(6.78, 7.39, 8.92, 9.7) : 0;
    const phase = step * PI;
    body.position.set(.208 * roll - .034 * sin(phase) * walk + .016 * sin(clock * 1.8) * airborne,
      .915 - .385 * down - .104 * impact - .033 * abs(roll) - walk * (.068 + .028 * cos(phase * 2))
      - .039 * airborne - .031 * greet - .038 * reach - .018 * support + .004 * sin(clock * 3) * (1 - down)
      - .039 * push - .044 * brake,
      -.122 * down - .061 * airborne + .059 * reach + .029 * support);
    body.rotation.set(.031 + .335 * down + .496 * impact + .213 * walk - .175 * airborne
      + .122 * greet + .177 * reach + .097 * support,
      .131 * walk * cos(phase) + .147 * roll - .125 * reach + .104 * signal,
      -.69 * roll + .047 * walk * sin(phase - .22) + .093 * reach - .055 * signal);
    head.rotation.set(-.3 * body.rotation.x + .38 * airborne + .18 * nod + .158 * down
      + .025 * sin(clock * 2.18) - .29 * reach - .061 * support,
      -.76 * body.rotation.y + .37 * airborne * sin(clock * .81) + .08 * sin(clock * 1.16) * (1 - greet)
      + .195 * answer * sin(6.12 * arrive),
      -.38 * body.rotation.z + .047 * sin(clock * 1.32) + .064 * support);
    for (const [i, s] of sides.entries()) {
      anchors[i].copy(onBody(s * .17, .534, .026));
      const u = T.MathUtils.euclideanModulo(step + i, 2);
      const swing = Math.max(0, u - 1);
      // Match 62 cm of ground travel while planted. Swing the boot
      // forward over the snow and bring its speed back to zero at strike.
      const stride = ease(u, 1, 2);
      let soleZ = .62 * (.5 - u + 2 * stride), lateral = .112;
      let lift = sin(swing * PI) ** 2;
      // Both boots stay put through the landing and while the risers
      // come off. The first and last steps are shorter than a full stride.
      if (age < 5) {
        const prep = i ? 0 : ease(age, 4.48, 5);
        lift = .72 * sin(prep * PI) ** 2;
        lateral = lerp(.083, .112, prep);
        soleZ = lerp(i ? .057 : -.06, .31, prep);
      } else if (step < 1 && i) {
        soleZ += .367 * (1 - stride);
        lateral = lerp(.083, .112, stride);
      } else if (arrive >= 0) {
        const settle = ease(arrive, 0, .47);
        soleZ = u < .5 ? -.06 : lerp(-.31, .033, settle);
        lift = u < .5 ? 0 : .5 * sin(settle * PI) ** 2;
      } else if (arrive > -.5) {
        soleZ -= .37 * stride;
      }
      const ankle = v(s * (lateral - .027 * airborne),
        .103 + .159 * lift + airborne * (.124 + .044 * sin(clock * 2.2 + i * PI)),
        soleZ + .281 * airborne);
      legs[i].solve(onBody(s * .098, 0, 0), ankle, v(s * .15 + roll * .39, .05, 1));
      legs[i].tip.rotation.set(lift * (.37 - .66 * swing) + .31 * airborne, .054 * s, 0);

      const shoulder = onBody(s * .203, .446, 0);
      const hand = onBody(s * .292, -.059, .156);
      hand.lerp(onBody(s * .274, .136 + s * .05 * cos(phase),
        .164 + s * .279 * cos(phase - .2)), walk);
      const brace = Math.max(impact, abs(roll));
      hand.lerp(v(s * .29 + .318 * roll, .038, .244 - .149 * s * roll), brace);
      const unclasp = ease(age, .94 + .78 * i, 1.88 + .78 * i) - ease(age, 2.33 + .85 * i, 2.97 + .85 * i);
      hand.lerp(onBody(s * .171, .34, .219), unclasp);
      const hold = 1 - ease(age, -.34, .445);
      hand.lerp(anchors[i].clone().add(v(.052 * s, .218 + .034 * sin(clock * 1.48 + i), .033)), hold);
      // Open the elbows and swing both hands in front of the body to
      // brace for the roll, keeping the wrists clear of the shoulders.
      hand.z += .258 * sin(PI * hold);
      hand.x += .122 * s * sin(PI * hold);
      // The first jumper reaches out to help. Further back, another
      // checks the chest radio while the others signal and steady a bag.
      const wave = greet * Number(index !== 0 && i === (index % 2));
      const offer = i ? reach : 0, help = i ? support : 0, liftPalm = i ? 0 : signal;
      const brush = i ? 0 : wipe;
      hand.lerp(index === 2 ? onBody(-.204, .318, .255)
        : index === 3 ? onBody(.18, .193, .321)
        : onBody(.39 + .082 * sin(5 * arrive), .61 + .091 * sin(2 * arrive), .374), wave);
      hand.lerp(v(.126 + .023 * sin(arrive * 2.45), 1.431 + .032 * sin(arrive * 2.47), .721), offer);
      hand.lerp(v(.164 + .028 * cos(1.36 * arrive), 1.283 + .042 * sin(1.73 * arrive), .658), help);
      hand.lerp(v(-.343 + .095 * sin(5.73 * arrive), 1.579 + .05 * cos(3.37 * arrive), .48), liftPalm);
      hand.lerp(onBody(-.145 + .068 * sin(5 * arrive), .603, .246), brush);
      arms[i].solve(shoulder, hand, v(s * (.472 + .513 * unclasp), -.64, -.883));
      arms[i].fingers.rotation.z = -s * (.66 + .32 * hold - .59 * Math.max(offer, liftPalm, wave, brush));
      arms[i].tip.rotation.set(-hold * 3.19 - wave * [0, 2.83, 3.86, .37][index % 4] + (2.58 + body.rotation.x) * unclasp
        - walk * .685 - brace * (1 - hold) * 1.51 - 1.45 * help - 2.97 * liftPalm - 3.18 * brush,
        .27 * s + .7 * liftPalm, -.15 * s + .27 * liftPalm * sin(arrive * 5.73));
      arms[i].tip.quaternion.slerp(palmUp, offer);
    }
  }
  const release = [2.3, 3.15].map((age, i) => {
    update({ t: 0, age });
    return anchors[i].clone();
  });
  update({ t: 0, age: -1 });
  return { root, anchors, release, update, body, head, arms, legs };
}
