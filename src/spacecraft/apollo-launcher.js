import * as T from "three";
import { apolloPart } from "./apollo-inspection.js";
import {
  crawlerHeight,
  padDeparture,
  stackCentre,
  trenchDepth,
} from "./apollo-launch.mjs";
import { bake, plate, rod, texture, v } from "./griffin-hardware.js";

// One tile covers a 4 m bay. Mottling, runoff and fasteners are baked once.
function cladding(color, concrete = false) {
  let seed = 506;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const map = texture(512, 512, (c) => {
    c.fillStyle = color;
    c.fillRect(0, 0, 512, 512);
    for (const size of [64, 12, 2]) {
      for (let i = 0; i < 512 ** 2 / (size * size); i++) {
        c.fillStyle = random() < 0.5 ? "#180e0810" : "#fff5df0d";
        c.fillRect(random() * 512, random() * 512, size, size);
      }
    }
    const rows = concrete ? 1 : 2;
    for (let i = 0; i < rows; i++) {
      const y = (i * 512) / rows;
      c.fillStyle = "#11162199";
      c.fillRect(0, y, 512, 4);
      c.fillRect(0, 0, 3, 512);
      c.fillStyle = "#fff6dc70";
      c.fillRect(0, y + 4, 512, 2);
      if (concrete) continue;
      for (let x = 16; x < 512; x += 32) {
        c.fillStyle = "#29180320";
        c.fillRect(x, y + 9, 3 + random() * 7, random() * 100);
        c.fillStyle = "#18222b";
        c.fillRect(x, y + 9, 5, 5);
        c.fillStyle = "#ddd4c5";
        c.fillRect(x, y + 8, 4, 3);
      }
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.018,
    roughness: concrete ? 0.94 : 0.65,
    metalness: concrete ? 0 : 0.28,
  });
}

// Project in launcher metres so seams continue across the exhaust cutout.
function panel(parent, x, y, z, w, h, d, finish) {
  const o = plate(parent, x, y, z, w, h, d, finish);
  const { position, normal, uv } = o.geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = normal.getX(i) ? position.getZ(i) + z : position.getX(i) + x;
    const t = normal.getY(i) ? position.getZ(i) + z : position.getY(i) + y;
    uv.setXY(i, u / 4, t / 4);
  }
  return o;
}

// Earth is a separate render pass, so it cannot receive the local shadow
// map. Feather a contact shadow into the aerial imagery at grade.
function contactShadow(parent, width, length, depth) {
  const map = texture(128, 128, (c) => {
    c.filter = "blur(5px)";
    c.fillStyle = "#0d101a";
    c.fillRect(12, 12, 104, 104);
  });
  const shadow = new T.Mesh(
    new T.PlaneGeometry(width * 1.24, length * 1.24).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    }),
  );
  shadow.position.y = -depth;
  shadow.renderOrder = -1;
  parent.add(shadow);
  return shadow;
}

export function mobileLauncher(parent) {
  const mobile = new T.Group(),
    frame = new T.Group(),
    crawler = new T.Group(),
    pad = new T.Group();
  parent.add(mobile);
  mobile.add(frame, crawler, pad);
  apolloPart(mobile, "mobile");
  apolloPart(crawler, "crawler");
  apolloPart(pad, "pad");
  const paint = (color, metalness = 0.22) =>
    new T.MeshStandardMaterial({ color, metalness, roughness: 0.57 });
  const deck = cladding("#747a7b"),
    siding = cladding("#969da0"),
    concrete = cladding("#a79f90", true),
    red = cladding("#b5452c"),
    oxide = paint(0x96321f),
    steel = paint(0xa9b3b9, 0.48),
    dark = paint(0x313942),
    ivory = paint(0xede7d9),
    yellow = paint(0xf1b947);

  // Mobile launcher base and blast shield. The four slab sections leave
  // a 45 ft square path through both decks down to the flame trench.
  const opening = 6.86;
  for (const [x, z, w, d] of [
    [(-30 - opening) / 2, 0, 30 - opening, 41],
    [(19 + opening) / 2, 0, 19 - opening, 41],
    ...[-1, 1].map((s) => [
      0,
      (s * (20.5 + opening)) / 2,
      2 * opening,
      20.5 - opening,
    ]),
  ]) {
    panel(frame, x, -4, z, w, 7.2, d, siding);
    panel(frame, x, -0.2, z, w, 0.4, d, deck);
  }
  for (const s of [-1, 1]) {
    plate(frame, 0, -3.8, s * opening, 13.8, 7.8, 0.22, dark);
    plate(frame, s * opening, -3.8, 0, 0.22, 7.8, 13.8, dark);
    for (const y of [-7.4, -3.8, -0.5]) {
      plate(frame, -5.5, y, s * 20.55, 49, 0.28, 0.28, dark);
      plate(frame, -5.5 + s * 24.55, y, 0, 0.28, 0.28, 41, dark);
    }
    for (let i = -6; i <= 6; i++) {
      plate(frame, -5.5 + 4 * i, -3.8, s * 20.6, 0.22, 7.6, 0.36, steel);
      if (Math.abs(i) <= 5)
        plate(frame, -5.5 + s * 24.6, -3.8, 4 * i, 0.36, 7.6, 0.22, steel);
    }
    // Side galleries and ventilated service bays.
    plate(frame, -5.5, -3.8, s * 21, 49, 0.18, 1.2, steel);
    plate(frame, -5.5, -2.75, s * 21.5, 49, 0.09, 0.09, yellow);
    for (let i = 0; i <= 24; i++)
      plate(frame, -29.5 + i * 2, -3.25, s * 21.5, 0.08, 1, 0.08, yellow);
    for (const x of [-27.5, -23.5, -11.5, 0.5, 4.5, 16.5]) {
      plate(frame, x, -5.6, s * 20.54, 2.8, 1.8, 0.17, dark);
      for (let i = 0; i < 5; i++)
        plate(frame, x, -6.3 + 0.33 * i, s * 20.65, 2.7, 0.13, 0.18, steel);
    }
    // Perimeter walkway, feed lines, equipment enclosures and hold-downs.
    plate(frame, -5.5, 0.02, s * 18.8, 46, 0.04, 0.15, yellow);
    plate(frame, -5.5 + s * 23, 0.02, 0, 0.15, 0.04, 37.6, yellow);
    for (let i = 0; i < 4; i++) {
      const z = s * (10 + i * 0.66);
      rod(
        frame,
        v(-29, 0.51, z),
        v(11, 0.51, z),
        i ? 0.18 : 0.31,
        i ? steel : ivory,
      );
      rod(
        frame,
        v(11, 0.51, z),
        v(11, 0.51, z - s * 2),
        i ? 0.18 : 0.31,
        i ? steel : ivory,
      );
      for (let x = -27; x <= 10; x += 5)
        plate(frame, x, 0.23, z, 0.3, 0.46, 0.69, dark);
      plate(frame, -25 + i * 8, 0.75, s * 15.4, 4.3, 1.5, 2.5, steel);
      plate(frame, -25 + i * 8, 1.55, s * 15.4, 4.5, 0.17, 2.7, ivory);
    }
    panel(frame, 11, 1.1, s * 8.7, 2.6, 2.2, 3.2, siding);
    rod(frame, v(11, 1.9, s * 8.7), v(7.2, 2.3, s * 4), 0.36, ivory);
    for (const t of [-1, 1]) {
      const x = s * 5.8,
        z = t * 5.8;
      plate(frame, x, 0.42, z, 2.8, 0.84, 2.8, dark);
      rod(frame, v(x, 0.8, z), v(s * 4.2, 3.6, t * 4.2), 0.9, oxide, 0.51);
      rod(frame, v(x, 0.8, z), v(s * 7.6, 0.6, t * 7.6), 0.53, steel);
    }

    // The pad remains behind during rollout. Six pedestals straddle
    // the trench once the crawler has lowered the launcher.
    // The apron is raised above grade. Close the space under each slab
    // with a sloping bank, leaving both ends of the trench open.
    const depth = trenchDepth - 14.3;
    const bank = panel(
      pad,
      s * 29.5,
      -14.3 - depth / 2,
      0,
      39,
      depth,
      82,
      concrete,
    );
    const { position } = bank.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) < 0 && position.getX(i) * s > 0)
        position.setX(i, position.getX(i) + s * 16);
    }
    bank.geometry.computeVertexNormals();
    plate(pad, s * 10, -19.3, 0, 0.6, 10, 82, dark);
    plate(pad, s * 10.6, -14.25, 0, 0.2, 0.1, 82, yellow);
    // Drainage grates, service road and pipe racks along the apron.
    plate(pad, s * 36, -14.26, 0, 7.5, 0.08, 82, dark);
    for (const x of [32.5, 39.5])
      plate(pad, s * x, -14.19, 0, 0.16, 0.06, 82, ivory);
    for (let z = -38; z < 41; z += 6) {
      plate(pad, s * 36, -14.2, z, 0.16, 0.06, 2.6, yellow);
      plate(pad, s * 12, -14.26, z, 0.86, 0.1, 5.6, dark);
      plate(pad, s * 44, -13.8, z, 5, 1, 0.5, steel);
    }
    for (let i = 0; i < 3; i++) {
      const x = s * (42.5 + i * 1.5);
      rod(pad, v(x, -12.8, -41), v(x, -12.8, 41), 0.49, i ? steel : ivory);
    }
    for (const z of [-31, 31]) {
      panel(pad, s * 25, -12.9, z, 8.4, 2.8, 6, siding);
      plate(pad, s * 25, -11.4, z, 8.8, 0.24, 6.4, ivory);
      for (let i = 0; i < 3; i++)
        rod(
          pad,
          v(s * (22 + i * 2.5), -13.7, z),
          v(s * (22 + i * 2.5), -13.7, 0),
          0.35,
          steel,
        );
    }
    panel(pad, 0, -18.5, s * 6, 19.5, 0.8, 16.3, deck).rotation.x = s * 0.74;
    for (const z of [-16, 0, 16]) {
      const x = -5.5 + s * 19;
      plate(pad, x, -13.9, z, 5, 0.8, 5, dark);
      rod(pad, v(x, -13.5, z), v(x, -7.6, z), 1.8, steel, 1.28);
      plate(pad, x, -8, z, 3.6, 0.8, 3.6, oxide);
    }
    for (const t of [-1, 1]) {
      const x = -5.5 + s * 16,
        z = t * 14;
      plate(crawler, x, -10.9, z, 8, 5, 12, dark);
      for (let i = -6; i <= 6; i++)
        plate(crawler, x, 0.225 - crawlerHeight, z + i, 8.3, 0.45, 0.82, deck);
      for (let i = -2; i <= 2; i++) {
        const axle = v(x + s * 4.1, -11.3, z + i * 2.3);
        rod(crawler, axle, axle.clone().add(v(s * 0.32, 0, 0)), 1.09, steel);
        rod(crawler, axle, axle.clone().add(v(s * 0.42, 0, 0)), 0.59, dark);
      }
      plate(crawler, x, -8.3, z, 9, 1.4, 13, steel);
    }
  }
  plate(pad, 0, 0.25 - trenchDepth, 0, 20, 0.5, 82, dark);
  plate(crawler, -5.5, -9.3, 0, 36, 3.3, 30, siding);
  bake(crawler);
  bake(pad);
  contactShadow(pad, 130, 82, trenchDepth);
  contactShadow(crawler, 41, 40, crawlerHeight).position.x = -5.5;

  // Open tower, elevator shaft, vertical umbilicals and hammerhead crane.
  panel(frame, -17, 58, 0, 3.5, 116, 3.5, siding);
  for (let i = 0; i < 17; i++) {
    const y = i * 6.8;
    plate(frame, -15, y + 0.2, 0, 10.4, 0.4, 10.4, oxide);
    for (const s of [-1, 1]) {
      for (const t of [-1, 1])
        panel(frame, -15 + s * 4.5, y + 3.4, t * 4.5, 0.62, 6.8, 0.62, red);
      const a = i % 2 ? 4.5 : -4.5;
      rod(
        frame,
        v(-15 + a, y, s * 4.5),
        v(-15 - a, y + 6.8, s * 4.5),
        0.21,
        oxide,
      );
      rod(
        frame,
        v(-15 + s * 4.5, y, a),
        v(-15 + s * 4.5, y + 6.8, -a),
        0.21,
        oxide,
      );
      plate(frame, -15, y + 1.4, s * 5, 10, 0.1, 0.1, ivory);
      for (let x = -20; x <= -10; x += 2)
        plate(frame, x, y + 0.9, s * 5, 0.09, 1, 0.09, ivory);
    }
  }
  for (let i = 0; i < 6; i++) {
    const z = i - 2.5;
    rod(
      frame,
      v(-12.5, 0, z),
      v(-12.5, 116, z),
      i % 2 ? 0.21 : 0.38,
      i < 3 ? steel : ivory,
    );
  }
  panel(frame, -15, 116, 0, 11, 1, 11, red);
  plate(frame, -15, 118, 0, 4, 3, 4, ivory);
  plate(frame, -19, 120, 0, 26, 1.1, 1.5, oxide);
  rod(frame, v(-15, 120, 0), v(-15, 128, 0), 0.2, ivory, 0.08);
  bake(frame);

  // Separate pivots keep each truss and its lines together on retraction.
  const retraction = [0, -16.5, 0, 0, 0, -30, 0, -1800, -2580];
  const arms = [13, 38, 46, 63, 72, 78, 87, 94, 99].map((y, i) => {
    const arm = new T.Group();
    mobile.add(arm);
    arm.position.set(-10.4, y, 0);
    const length = i < 5 ? 5.2 : i < 7 ? 6.8 : 8.4;
    plate(arm, length / 2, 0, 0, length, 0.34, 2.2, oxide);
    for (const z of [-1, 1]) {
      plate(arm, length / 2, 1.4, z, length, 0.18, 0.18, oxide);
      rod(arm, v(0, 0.5, z), v(length, 0.5, z), 0.15, steel);
      for (let j = 0; j < 4; j++)
        rod(
          arm,
          v((j * length) / 4, (j % 2) * 1.4, z),
          v(((j + 1) * length) / 4, (1 - (j % 2)) * 1.4, z),
          0.11,
          oxide,
        );
    }
    if (i === 8) plate(arm, length - 1.5, 1.4, 0, 3, 2.8, 3, ivory);
    return bake(arm);
  });
  return ({ t, altitude, crawl, padOffset }) => {
    mobile.visible = t < padDeparture;
    mobile.position.set(0, -stackCentre - altitude * 1000, 0);
    if (padOffset) mobile.position.add(padOffset);
    crawler.visible = crawl < 1;
    pad.visible = !crawler.visible;
    arms.forEach((arm, i) => {
      const start = retraction[i];
      arm.rotation.y = 1.52 * T.MathUtils.smoothstep(t, start, start + 2);
    });
    return mobile;
  };
}
