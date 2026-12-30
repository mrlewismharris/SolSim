// Outside transfer through the two side hatches. Each crew member leaves
// head first, turns to face the rails and enters Soyuz 4 feet first.
import * as T from "three";
import { bake, group, part, plate, ring, rod, texture, v, wire } from "./griffin-hardware.js";
import { evaPose, fanSwitch, handPlacement, handrail } from "./soyuz-eva.mjs";
import { inspect, lockY, portY } from "./soyuz-hardware.js";

const pi = Math.PI, Y = v(0, 1), { lerp, smoothstep: smooth } = T.MathUtils;
function oval(parent, m, x, y, z, a, b, c, segments = 20) {
  part(parent, new T.SphereGeometry(1, segments, Math.ceil(.7 * segments)), m, x, y, z).scale.set(a, b, c);
}

function visor(m) {
  const glass = m.glass.clone();
  glass.color.setHex(0x422f23);
  glass.metalness = .72;
  glass.roughness = .096;
  glass.envMapIntensity = 2.2;
  return glass;
}

function garment(m) {
  const cloth = m.ivory.clone();
  cloth.metalness = .045;
  cloth.roughness = .74;
  cloth.map = cloth.bumpMap = texture(512, 512, c => {
    c.fillStyle = "#faf9f8";
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = "#8f939213";
    for (let i = 0; i < 512; i += 4) {
      c.fillRect(i, 0, 1, 512);
      c.fillRect(0, i, 512, 1);
    }
    for (const x of [0, 127, 255, 383, 510]) {
      c.fillStyle = "#b7bab5";
      c.fillRect(x, 0, 1, 512);
      c.fillStyle = "#d7d5cc";
      for (let y = 0; y < 512; y += 7) c.fillRect(x + 3, y, 2, 4);
    }
  });
  cloth.bumpScale = .0006;
  return { ...m, shell: m.ivory, ivory: cloth };
}

// Bellows below the shoulder and knee joints. Creases run around the
// pressure garment, but open up on the stretched side of each fold.
function sleeve(parent, m, length, radius, cuff) {
  const limb = group(parent);
  const skin = new T.CylinderGeometry(1, 1, 1, 22, 38, true);
  const { position, uv } = skin.attributes;
  for (let j = 0; j < position.count; j++) {
    const a = 2 * pi * uv.getX(j), t = uv.getY(j);
    const pleat = 2 * pi * (6 * t + .13 * Math.sin(2 * a + 13 * t) + .07 * Math.cos(a - 9 * t));
    const profile = 1 - .124 * t + .076 * Math.sin(t * pi) + .058 * Math.cos(pleat)
      - .022 * Math.cos(2 * pleat) + .014 * Math.sin(7 * a + t);
    position.setXYZ(j, radius * profile * Math.sin(a), t * length, radius * profile * Math.cos(a));
  }
  skin.computeVertexNormals();
  part(limb, skin, m.ivory);
  for (const f of [.085, .895]) {
    const r = radius * (1.025 - .084 * f);
    rod(limb, v(0, length * f - .007), v(0, length * f + .007), r, m.ivory, r, 22);
  }
  if (cuff) {
    rod(limb, v(0, length - .026), v(0, length), radius, m.alloy, radius * .97, 20);
    rod(limb, v(0, length - .023), v(0, length - .016), radius * 1.008, m.graphite, radius * 1.008, 20);
  }
  return bake(limb);
}

// Palm centre lies 48 mm outside the rail axis. Group the four fingers
// at their knuckles, with an opposed thumb. The whole hand aligns to the
// tangent before the fingers close. Open them before releasing a hold.
function glove(parent, m, sign) {
  const hand = group(parent);
  oval(hand, m.ivory, 0, -.012, .007, .064, .062, .036);
  oval(hand, m.tape, 0, -.005, -.014, .057, .048, .012);
  for (const u of [-.027, 0, .027]) plate(hand, u, -.003, .038, .012, .052, .009, m.ivory, .004);
  bake(hand);
  const fingers = group(hand, 0, .031, .006);
  for (let i = 0; i < 4; i++) {
    const x = sign * (i - 1.5) * .028;
    const y = .021 + .004 * Math.sin(i);
    oval(fingers, m.ivory, x, .007, -.022, .015, .019, .031);
    oval(fingers, m.ivory, x, y - .014, -.057, .014, .016, .025);
    oval(fingers, m.tape, x, -.009, -.082, .014, .026, .013);
  }
  bake(fingers);
  const thumb = group(hand, -.037 * sign, -.034, .004);
  oval(thumb, m.ivory, -.014 * sign, -.011, -.024, .021, .023, .034);
  oval(thumb, m.tape, -.01 * sign, -.008, -.063, .018, .019, .023);
  bake(thumb);
  return { hand, curl(amount, flat) {
    fingers.rotation.x = 1.07 * (1 - amount) + flat * .47;
    thumb.rotation.x = -.62 * (1 - amount) - flat * .56;
  } };
}

function arm(parent, m, i) {
  const sign = i ? 1 : -1;
  const shoulder = v(.204 * sign, .345), humerus = .316, forearm = .324;
  const upper = sleeve(parent, m, humerus, .069);
  const lower = sleeve(parent, m, forearm - .04, .061, true);
  const joint = group(parent);
  oval(joint, m.ivory, 0, 0, 0, .072, .076, .07);
  bake(joint);
  const { hand, curl } = glove(parent, m, sign);
  const contact = group(hand, 0, 0, -.048);
  return {
    upper, lower, hand, contact,
    update(pose, inverse) {
      const { point, tangent, reach, lift, closed, brace } = handPlacement(pose, i);
      const { age, coast } = pose;
      const fan = i ? pose.fan : 0;
      const normal = v(0, -tangent.z, tangent.y).normalize();
      // Roll the wrists around the moving crossbar as it rises. A
      // palm fixed to the top would put the cuffs through the tube.
      const pivot = pose.first ? smooth(age, i ? 173 : 175.5, 179.2) - smooth(age, 188, 190) : 0;
      if (pivot) normal.applyAxisAngle(tangent, -1.2 * pivot);
      // The rail is held at its centreline. On the sill the flat palm
      // presses the outside of the lip, with the fingers spread.
      contact.position.z = brace ? -.029 : -.048;
      const palm = point.clone().addScaledVector(normal, -contact.position.z).sub(pose.position).applyQuaternion(inverse);
      const gloveFrame = new T.Matrix4().makeBasis(tangent, normal.clone().cross(tangent), normal);
      const grip = new T.Quaternion().setFromRotationMatrix(gloveFrame).premultiply(inverse);
      const goal = v(.169 * sign, -.274, .096);
      if (brace) {
        // Bring the wrist up inside the sleeve before spreading the
        // fingers over the rim. Reverse that path on the way in.
        goal.lerp(v(.175 * sign, .04, .097), smooth(reach, 0, .66));
        goal.lerp(palm, smooth(reach, .48, 1));
        goal.y += .018 * Math.sin(pi * reach);
      } else {
        goal.lerp(palm, reach);
        goal.x += sign * .154 * Math.sin(pi * reach);
      }
      // Carry the arms forward after the push. The gloves stay clear
      // of the knee pack as the body turns and the feet sweep past.
      const trail = i * .61;
      const push = pose.first
        ? smooth(age, 22 + trail, 26 + trail) - smooth(age, 49, 56)
        : smooth(age, 11.8 + trail, 15.7 + trail) - smooth(age, 21, 26);
      const settle = pose.first
        ? smooth(age, 182 + trail, 188 + trail) - smooth(age, 202, 207)
        : smooth(age, 196 + trail, 204 + trail) - smooth(age, 215 + trail, 221 + trail);
      const free = (push + settle) * (1 - reach);
      const flex = .5 + .5 * Math.sin(age * .42 + sign);
      goal.lerp(v(sign * (.298 + .053 * flex), -.084 + .125 * flex, .37 + .075 * flex), free);
      // Swivel away from the helmet as the tethered suit coasts. The
      // ventilation switch is directly below the right helmet bearing.
      goal.lerp(v(sign * (.537 + .048 * Math.sin(age * .38)), .19 + sign * .16, .321), coast);
      goal.lerp(v(.061, .324, .218), fan);
      const distance = T.MathUtils.clamp(goal.distanceTo(shoulder), .08, humerus + forearm - .0001);
      const axis = goal.sub(shoulder).normalize();
      const bend = brace
        ? v(sign * (.11 + 1.3 * reach), .13 * reach, -1 + .24 * reach)
        : v(sign * (.11 + .72 * reach + fan - .3 * pivot), -.69 * reach - .42 * fan, -1 + .66 * reach);
      bend.lerp(v(sign, -.6, -.72), free);
      bend.addScaledVector(axis, -bend.dot(axis)).normalize();
      const a = (distance * distance + humerus ** 2 - forearm ** 2) / (2 * distance);
      const elbow = joint.position.copy(shoulder).addScaledVector(axis, a)
        .addScaledVector(bend, Math.sqrt(Math.max(0, humerus ** 2 - a ** 2)));
      hand.position.copy(shoulder).addScaledVector(axis, distance);
      hand.quaternion.identity().slerp(grip, reach * (1 - coast));
      hand.rotateX(-.29 * lift + .34 * coast - free * (.58 + .28 * flex));
      hand.rotateY(sign * (.62 * coast - .38 * fan));
      curl(lerp(.43, brace ? 0 : closed, reach) + .23 * fan, brace ? reach : 0);
      // Use the elbow hinge as the sleeve's lateral axis. A shortest
      // arc from +Y flips the sleeve when a tucked arm points down.
      const hinge = axis.cross(bend).normalize();
      for (const [limb, start, end] of [[upper, shoulder, elbow], [lower, elbow, hand.position]]) {
        limb.position.copy(start);
        const direction = end.clone().sub(start).normalize();
        limb.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(hinge, direction, hinge.clone().cross(direction)));
      }
    },
  };
}

// Sweep the cloth sleeve along the moving umbilical. Keep the geometry
// and buffers between frames so the snag is visible even in close-up.
function umbilical(parent, m, lifeline = false) {
  const sleeve = m.tape.clone();
  sleeve.color.setHex(lifeline ? 0xd1d7c7 : 0xffbf62);
  const steps = lifeline ? 20 : 96, sides = 8;
  const radius = lifeline ? .0065 : .011;
  const tube = new T.CylinderGeometry(1, 1, 1, sides, steps, true);
  const tether = part(parent, tube, sleeve);
  tether.name = lifeline ? "Safety line" : "Yastreb · electrical umbilical";
  const { position, normal } = tube.attributes;
  const x = v(), z = v(), point = v(), tangent = v(), n = v();
  const rim = Array.from({ length: sides + 1 }, (_, i) =>
    [Math.sin(i * 2 * pi / sides), Math.cos(i * 2 * pi / sides)]);
  function bend(path) {
    for (let i = 0; i <= steps; i++) {
      const u = 1 - i / steps;
      path.getPoint(u, point);
      path.getTangent(u, tangent);
      // Transport the previous frame along the tube, avoiding the
      // sudden half turn of a fixed up vector near parallel tangents.
      if (!i) x.set(1, 0, 0);
      x.addScaledVector(tangent, -x.dot(tangent));
      if (x.lengthSq() < .0001) x.crossVectors(tangent, Y);
      x.normalize();
      z.crossVectors(x, tangent);
      for (let j = 0; j <= sides; j++) {
        const k = i * (sides + 1) + j;
        n.copy(x).multiplyScalar(rim[j][0]).addScaledVector(z, rim[j][1]);
        normal.setXYZ(k, n.x, n.y, n.z);
        position.setXYZ(k, point.x + radius * n.x, point.y + radius * n.y, point.z + radius * n.z);
      }
    }
    normal.needsUpdate = position.needsUpdate = true;
    tube.computeBoundingSphere();
  }
  return { tether, bend };
}

// A pair of short lanyards keeps the waist secured during the second
// crossing's free float. At the gap the leading clip goes over first,
// leaving the trailing line attached to the old ship until it closes.
function safetyLine(parent, m, sign) {
  const line = umbilical(parent, m, true);
  const clip = group(parent);
  ring(clip, 0, 0, 0, .037, .007, m.steel).rotation.x = pi / 2;
  rod(clip, v(-.033, 0, .019), v(-.012, 0, .054), .008, m.copper);
  rod(clip, v(.033, 0, .019), v(-.012, 0, .054), .008, m.steel);
  bake(clip);
  return {
    clip,
    update(pose) {
      const { position, quaternion, first, age, turn } = pose;
      line.tether.visible = clip.visible = pose.active && age > (first ? 47 : 16) && age < (first ? 197 : 211);
      if (!clip.visible) return;
      const y = position.y + sign * .314;
      const u = smooth(y, portY - .241, portY + .241);
      const before = handrail(Math.min(y, portY - .218));
      const after = handrail(Math.max(y, portY + .218));
      const a = v(sign * .155, .017, .12).applyQuaternion(quaternion).add(position);
      const b = before.point.lerp(after.point, u);
      b.z += .198 * Math.sin(pi * u);
      clip.position.copy(a).lerp(b, turn);
      clip.quaternion.setFromUnitVectors(Y, before.tangent.lerp(after.tangent, u).normalize());
      const end = v(-.012, 0, .054).applyQuaternion(clip.quaternion).add(clip.position);
      const mid = a.clone().lerp(end, .49);
      mid.y += sign * .127 * turn;
      mid.z += .066 * turn * Math.cos(age * .28 + sign);
      line.bend(new T.CatmullRomCurve3([a, mid, end]));
    },
  };
}

// The electrical lead runs back to ship 5 on the first crossing. Once
// plugged into ship 4 the same lead feeds the second suit from ahead.
function suitCable(pose) {
  const { age, first, caught, position, quaternion } = pose;
  const home = first ? lockY : 2 * portY - lockY;
  const plug = v(0, .182, -.211).applyQuaternion(quaternion).add(position);
  const sleeve = v(0, .182, -.283).applyQuaternion(quaternion).add(position);
  const swing = .071 * Math.sin(age * .23) + .035 * Math.sin(age * .44);
  const span = position.y - home;
  const near = smooth(plug.z, .75, 1.53);
  const guide = v(-.282, position.y, Math.max(1.225, sleeve.z + .137));
  const palm = v(-.54, position.y, Math.max(1.4, sleeve.z + .085));
  const points = [
    v(-.36, home, .74), v(-.263, home, .937), v(-.265, home, 1.057), v(-.29, home, 1.183),
    v(-.409, home, lerp(1.327, 1.217, caught)),
    v(-.51, home, 1.413), v(-.616, home + span * .134, 1.507),
    v(-.711, home + span * .293, 1.569 + swing),
    v(-.753, home + span * .469, 1.58 + swing),
    v(-.73, home + span * .693, 1.573 + swing),
    v(-.665, home + span * .856, 1.53 + swing),
    palm, guide,
    v(-.273, position.y, 1.057).lerp(sleeve.clone().lerp(guide, .63), near),
    v(-.265, position.y, .945).lerp(sleeve.clone().lerp(guide, .29), near),
    sleeve, plug,
  ];
  // Feed the leading loop around the outside of the sweeping boots.
  // The free end is on the trailing side for the first crossing and
  // ahead of the suit after changing sockets in the other airlock.
  const spread = smooth(age, first ? 41 : 12, first ? 53 : 22) - smooth(age, first ? 184 : 206, first ? 196 : 214);
  const side = spread * (first ? -1 : 1);
  const radius = .43 + .09 * Math.sin(age * .155);
  points[2].x += spread * .042;
  points[2].y += side * .105;
  points[3].x += spread * .026;
  points[3].y += side * .267;
  points[4].y += side * .319;
  for (let i = 5; i <= 11; i++) points[i].y += side * (.365 + radius * .37 * Math.sin(pi * (i - 5) / 6));
  points[12].y += side * .203;
  if (near < 1 && Math.abs(span) < .01) {
    // Both ends are in the same lock during the first departure and
    // the second arrival. Haul the slack in as the suit goes inside.
    for (let i = 1; i < 15; i++) {
      const p = points[i].lerp(points[0].clone().lerp(sleeve, i / 15), 1 - near);
      // Feed the lead through the opening before letting the loop
      // widen outside. Interpolating along a chord cuts the hatch wall.
      const throat = smooth(p.z, .8, .94) * (1 - smooth(p.z, 1.155, 1.315));
      p.x = lerp(p.x, Math.max(p.x, -.274), throat);
    }
  }
  if (caught) {
    // Take a bight around the leg pack as it clears the aperture. It
    // stays on its forward lip as the wearer backs into the lock.
    const h = Math.max(1.154, position.z - .426);
    const loop = [
      [-.302, -.174, 1.236], [-.061, -.242, h + .024], [.199, -.206, h],
      [.249, -.116, h], [.233, .058, h], [.234, .154, h + .02],
      [.275, .041, h + .071], [.248, -.174, h + .083],
      [.014, -.249, h + .105], [-.215, -.228, h + .217],
    ];
    // Slide around the pack on an arc instead of taking the chord
    // through the legs as the slack first catches, then runs free.
    loop.forEach(([x, y, z], j) => {
      const p = points[5 + j];
      const angle = lerp(-pi + Math.atan2(home - p.y, -p.x), Math.atan2(y, x), caught);
      const r = lerp(Math.hypot(p.x, p.y - home), Math.hypot(x, y), caught);
      p.set(r * Math.cos(angle), home + r * Math.sin(angle), lerp(p.z, z, caught));
    });
  }
  return new T.CatmullRomCurve3(points);
}

function yastreb(parent, m, first) {
  const suit = inspect(parent, first ? "Khrunov · Yastreb" : "Yeliseyev · Yastreb",
    "Spacewalk · self-contained air supply", "A life-support unit at the legs allows the wearer to squeeze through the hatch. An electrical umbilical supplies power and communications.");
  const fabric = group(suit);
  const helmet = group(suit, 0, .544);
  oval(helmet, m.shell, 0, 0, 0, .172, .193, .188, 44);
  oval(helmet, m.alloy, 0, -.018, .089, .162, .151, .135, 40);
  oval(helmet, visor(m), 0, -.022, .107, .154, .132, .133, 48);
  ring(helmet, 0, -.022, .16, .142, .006, m.graphite).scale.y = .86;
  ring(helmet, 0, -.022, .153, .15, .004, m.alloy).scale.y = .876;
  for (let j = 0; j < 14; j++) {
    const a = pi * j / 7;
    const x = .15 * Math.cos(a), y = .13 * Math.sin(a) - .022;
    rod(helmet, v(x, y, .152), v(x, y, .159), .0035, m.steel, .0035, 6);
  }
  ring(helmet, 0, -.128, 0, .138, .01, m.shell).rotation.x = pi / 2;
  const badge = texture(192, 48, c => {
    c.fillStyle = "#eeeae2";
    c.fillRect(0, 0, 192, 48);
    c.fillStyle = "#ae3328";
    c.font = "bold 44px sans-serif";
    c.fillText("СССР", 24, 40);
  });
  part(helmet, new T.PlaneGeometry(.139, .036), new T.MeshStandardMaterial({ map: badge }),
    0, .124, .145).rotation.x = -.697;
  for (const s of [-1, 1]) {
    rod(helmet, v(s * .151), v(s * .178), .059, m.steel, .055, 18);
    rod(helmet, v(s * .176), v(s * .182), .038, m.graphite, .038, 18);
    rod(helmet, v(s * .18), v(s * .185), .021, m.alloy, .019, 12);
    for (const y of [-.039, .039])
      rod(helmet, v(s * .173, y, .023), v(s * .181, y, .023), .006, m.graphite, .006, 6);
    wire(helmet, [[s * .159, -.01, .014], [s * .148, -.068, -.066],
      [s * .095, -.079, -.133], [0, -.082, -.166]], .006, m.tape);
    oval(fabric, m.ivory, s * .184, .343, 0, .098, .099, .101);
  }
  bake(helmet);
  oval(fabric, m.ivory, 0, .143, 0, .223, .343, .148);
  oval(fabric, m.ivory, 0, -.071, -.004, .201, .167, .144);
  rod(fabric, v(0, .371), v(0, .418), .15, m.steel, .152, 28);
  rod(fabric, v(0, -.015), v(0, .034), .215, m.tape, .216, 24).scale.z = .68;
  for (const s of [-1, 1]) {
    const x = s * .097;
    rod(fabric, v(x, .324, .118), v(x, .335, .156), .032, m.alloy);
    wire(fabric, [[x, .33, .14], [x * .7, .25, .173], [2 * x, .076, .126],
      [2.05 * x, -.13, .086], [2 * x, -.33, .114], [1.46 * x, -.45, .144]], .018, m.tape);
    plate(fabric, x, .189, .123, .037, .341, .021, m.tape).rotation.z = -.138 * s;
    plate(fabric, x, .26, .147, .043, .047, .018, m.steel);
  }
  plate(fabric, 0, .074, .151, .103, .058, .029, m.graphite, .008);
  plate(fabric, 0, .076, .168, .084, .042, .008, m.alloy);
  // The garment carries the fixed socket. Only the toggle moves.
  const socket = group(fabric);
  socket.position.copy(fanSwitch);
  plate(socket, 0, 0, -.012, .037, .052, .024, m.graphite, .004);
  ring(socket, 0, 0, .001, .011, .003, m.alloy);
  const toggle = group(suit);
  toggle.position.copy(fanSwitch);
  rod(toggle, v(0, 0, 0), v(0, 0, .019), .006, m.steel);
  plate(toggle, 0, 0, .02, .019, .013, .013, m.copper, .003);
  // Shoulder webbing crosses behind the suit. The two tension cables
  // run from the helmet ring to the waist to limit suit expansion.
  for (const s of [-1, 1]) {
    wire(fabric, [[s * .126, .287, .128], [s * .133, .4, .069], [s * .119, .415, -.053],
      [s * .093, .336, -.116], [0, .184, -.147], [-s * .122, .016, -.125]], .013, m.tape);
    wire(fabric, [[s * .13, .397, -.018], [s * .187, .281, -.079],
      [s * .178, .159, -.098], [s * .173, 0, -.077]], .007, m.graphite);
    plate(fabric, s * .086, .318, -.116, .049, .052, .022, m.steel, .005).rotation.z = -.48 * s;
  }
  plate(fabric, 0, .182, -.153, .069, .073, .015, m.tape, .012);
  ring(fabric, 0, .182, -.174, .024, .005, m.steel);
  rod(fabric, v(0, .182, -.174), v(0, .182, -.199), .024, m.copper, .019, 16);
  rod(fabric, v(0, .182, -.199), v(0, .182, -.214), .019, m.graphite, .013, 16);
  for (const s of [-1, 1]) ring(fabric, .155 * s, .017, .12, .014, .005, m.steel);
  bake(fabric);
  const legs = group(suit, 0, -.133);
  const boots = [], feet = [];
  for (const s of [-1, 1]) {
    const x = s * .101;
    const thigh = sleeve(legs, m, .37, .088);
    thigh.position.x = x;
    thigh.rotation.x = pi;
    oval(legs, m.ivory, x, -.376, 0, .087, .088, .085);
    const calf = group(legs, x, -.376);
    sleeve(calf, m, .355, .079, true).rotation.x = pi;
    boots.push(bake(calf));
    const foot = group(calf, 0, -.338);
    plate(foot, 0, -.032, .046, .158, .149, .254, m.ivory, .048);
    plate(foot, 0, -.103, .046, .164, .036, .264, m.tape, .017);
    for (let j = 0; j < 8; j++) plate(foot, 0, -.122, -.056 + .029 * j, .129, .007, .011, m.graphite);
    for (const y of [-.045, -.009])
      wire(foot, [[-.077, y, .005], [-.074, y + .004, .126], [0, y + .008, .173],
        [.074, y + .004, .126], [.077, y, .005]], .006, m.tape);
    feet.push(bake(foot));
  }
  // The flight suit carried its portable life-support unit in front of
  // the lower body. A backpack would obstruct the 64 cm hatch.
  plate(legs, 0, -.31, .124, .318, .29, .134, m.tape, .028);
  plate(legs, 0, -.31, .197, .279, .237, .021, m.ivory, .013);
  plate(legs, 0, -.31, .211, .152, .161, .01, m.tape, .003);
  for (let j = 0; j < 6; j++)
    plate(legs, 0, -.36 + .019 * j, .217, .123, .007, .005, m.alloy);
  for (const s of [-1, 1]) {
    plate(legs, s * .112, -.318, .209, .022, .279, .026, m.alloy);
    rod(legs, v(s * .132, -.173, .12), v(s * .132, -.137, .12), .026, m.steel);
    wire(legs, [[s * .132, -.137, .12], [s * .164, -.098, .129],
      [s * .169, -.016, .112], [s * .134, .051, .095]], .011, m.graphite);
  }
  for (const y of [-.198, -.39])
    plate(legs, 0, y, -.082, .36, .038, .016, m.tape, .007);
  const arms = [0, 1].map(i => arm(suit, m, i));

  const { tether, bend } = umbilical(parent, m);
  const safety = [-1, 1].map(s => safetyLine(parent, m, s));
  return {
    suit, tether, arms, legs, boots, feet, helmet, safety, toggle,
    update(t, e) {
      const pose = evaPose(t, e, first);
      for (const line of safety) line.update(pose);
      suit.visible = pose.active;
      tether.visible = pose.active && !pose.observing;
      if (!pose.active) return;
      const { age, turn, step, coast, fan, squeeze, sweep, glance, drift } = pose;
      // The precise cause and time of the interruption are unknown.
      const off = first && e.fan != null
        ? smooth(t, e.fan - .4, e.fan) - smooth(t, e.fan + 5, e.fan + 5.45) : 0;
      toggle.rotation.x = .98 * off - .49;
      suit.position.copy(pose.position);
      suit.quaternion.copy(pose.quaternion);
      const inverse = pose.quaternion.clone().invert();
      const watch = pose.watch;
      const look = smooth(age, 172, 181) - smooth(age, 182, 191);
      helmet.rotation.set(-.25 * turn - .11 * Math.sin(age * .223) - .23 * fan - .24 * squeeze + .18 * drift
          + watch * (.23 + .093 * Math.sin(t * .24)),
        turn * (.335 + .163 * Math.cos(step * pi - .9) - .69 * look)
          + .49 * squeeze - .95 * glance + .32 * drift
          + watch * (.53 + .09 * Math.sin(t * .19)),
        -.09 * turn * Math.sin(age * .252 + .34));
      // The portable air supply couples the thighs. Bent calves and
      // ankles trail each pull by different amounts in weightlessness.
      legs.rotation.x = -turn * (.46 - .097 * Math.cos(step * pi - 1.2) + .14 * coast) - .15 * sweep;
      legs.rotation.z = turn * (.086 * Math.sin(step * pi - .8) - .143 * coast);
      for (const [i, boot] of boots.entries()) {
        const phase = .165 * age + i * pi - .82;
        boot.rotation.x = turn * (.92 + .185 * Math.cos(phase) + .28 * coast)
          + (.27 + .11 * i) * sweep;
        boot.rotation.z = turn * ((i ? 1 : -1) * .12 - .085 * Math.cos(step * pi - 1.95));
        feet[i].rotation.x = turn * (.164 * Math.sin(phase - .58) - .123);
        feet[i].rotation.y = turn * ((i ? 1 : -1) * .13 + .087 * Math.cos(phase));
        arms[i].update(pose, inverse);
      }
      if (tether.visible) bend(suitCable(pose));
    },
  };
}

export function crewTransfer(ship, m) {
  const gear = garment(m);
  const crew = [true, false].map(first => yastreb(ship, gear, first));
  // After the first suit disconnects the cable remains strung between
  // the airlocks. The next wearer connects to its opposite end.
  const bridge = umbilical(ship, gear);
  let handover;
  const camera = inspect(ship, "Film camera", "Lost during the transfer",
    "The loose camera floated out of the airlock. The television pictures made it back to Earth.");
  plate(camera, 0, 0, 0, .184, .148, .109, m.alloy, .019);
  plate(camera, 0, 0, .057, .144, .114, .009, m.graphite);
  rod(camera, v(.089), v(.199), .048, m.graphite, .06, 20);
  rod(camera, v(.196), v(.205), .049, m.glass, .049, 20);
  plate(camera, -.016, -.126, 0, .062, .127, .043, m.graphite, .01);
  bake(camera);
  return {
    camera, crew, bridge: bridge.tether,
    update(t, e) {
      for (const member of crew) member.update(t, e);
      const inside = e.khrunov + 240;
      bridge.tether.visible = t > inside && t < e.yeliseyev;
      if (bridge.tether.visible) {
        if (!handover) {
          const from = suitCable(evaPose(inside, e, true)).points;
          const to = suitCable(evaPose(e.yeliseyev, e, false)).points.reverse();
          handover = { from, to, path: new T.CatmullRomCurve3(from.map(p => p.clone())) };
        }
        const { from, to, path } = handover;
        const u = .5 * (smooth(t, inside, inside + 12) + smooth(t, e.yeliseyev - 12, e.yeliseyev));
        path.points.forEach((p, i) => p.lerpVectors(from[i], to[i], u));
        bridge.bend(path);
      }
      const age = t - e.camera;
      camera.visible = age >= 0 && age < 100;
      if (camera.visible) {
        camera.position.set(-.132 * age, lockY - .098 * age, .978 + .115 * age);
        camera.rotation.set(.566 * age, .113 * age, .271 * age);
      }
    },
  };
}
