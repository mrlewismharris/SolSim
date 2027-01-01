import * as T from "three";
import { assemblyBuilding } from "./apollo-vab.js";
import { deckHardware, serviceArms, umbilicalTower } from "./apollo-tower.js";
import { apolloPart } from "./apollo-inspection.js";
import {
  crawlerHeight,
  padDeparture,
  stackCentre,
  trenchDepth,
} from "./apollo-launch.mjs";
import {
  bake,
  part,
  plate,
  rod,
  texture,
  v,
  wire,
} from "./griffin-hardware.js";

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

export function mobileLauncher(parent, camera) {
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
    red = paint(0xcd4527),
    oxide = paint(0x922d1c),
    steel = paint(0xa9b3b9, 0.48),
    dark = paint(0x313942),
    ivory = paint(0xede7d9),
    yellow = paint(0xf1b947);

  // The white cryogenic tanks mark opposite corners of the north
  // perimeter in long shots. Keep these out of the central shadow bounds.
  const tanks = [];
  for (const [x, z] of [
    [-440, -266],
    [382, -312],
  ]) {
    const tank = new T.Group();
    tanks.push(tank);
    const y = -trenchDepth;
    panel(tank, x, y + 0.3, z, 42, 0.6, 37, concrete);
    part(tank, new T.SphereGeometry(10.4, 24, 16), ivory, x, y + 13.5, z);
    rod(tank, v(x, y + 23, z), v(x, y + 25, z), 2.1, steel);
    for (let i = 0; i < 10; i++) {
      const angle = (i * Math.PI) / 5;
      const foot = v(x + 7.7 * Math.cos(angle), y + 0.6, z + 7.7 * Math.sin(angle));
      rod(tank, foot, foot.clone().add(v(0, 7.4, 0)), 0.47, steel);
    }
    panel(tank, x - 15, y + 3, z + 7, 7, 5, 16, siding);
    wire(
      tank,
      [
        [x, y + 25, z],
        [x + 8, y + 23, z],
        [x + 12, y + 17, z],
        [x + 12, y + 1, z],
      ],
      0.36,
      steel,
    );
  }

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
  const trench = 8.84; // half the 58 ft clear width
  const profile = [
    [0, -11.1],
    [1.2, -11.7],
    [3, -14.6],
    [5, -19.1],
    [7.5, -21.9],
    [11, -23.1],
    [14, -23.3],
  ];
  for (const s of [-1, 1]) {
    plate(frame, 0, -3.8, s * opening, 2 * opening + 0.22, 7.8, 0.22, dark);
    plate(frame, s * opening, -3.8, 0, 0.22, 7.8, 2 * opening - 0.22, dark);
    for (const y of [-7.4, -3.8, -0.5]) {
      plate(frame, -5.5, y, s * 20.55, 49.38, 0.28, 0.28, dark);
      plate(frame, -5.5 + s * 24.55, y, 0, 0.28, 0.28, 40.82, dark);
    }
    for (let i = -6; i <= 6; i++) {
      plate(frame, -5.5 + 4 * i, -3.8, s * 20.6, 0.22, 7.4, 0.36, steel);
      if (Math.abs(i) <= 5)
        plate(frame, -5.5 + s * 24.6, -3.8, 4 * i, 0.36, 7.4, 0.22, steel);
    }
    // Side galleries and ventilated service bays.
    plate(frame, -5.5, -3.8, s * 21, 49.6, 0.18, 1.2, steel);
    plate(frame, -5.5, -2.75, s * 21.5, 49, 0.09, 0.09, yellow);
    for (let i = 0; i <= 24; i++)
      plate(frame, -29.5 + i * 2, -3.25, s * 21.5, 0.08, 1, 0.08, yellow);
    for (const x of [-27.5, -23.5, -11.5, 0.5, 4.5, 16.5]) {
      plate(frame, x, -5.6, s * 20.54, 2.8, 1.8, 0.17, dark);
      for (let i = 0; i < 5; i++)
        plate(frame, x, -6.3 + 0.33 * i, s * 20.65, 2.7, 0.13, 0.18, steel);
    }
    // Perimeter walkway, feed lines and equipment enclosures.
    plate(frame, -5.5, 0.02, s * 18.8, 46.15, 0.04, 0.15, yellow);
    plate(frame, -5.5 + s * 23, 0.02, 0, 0.15, 0.04, 37.45, yellow);
    // One saddle under each bank of pipes. Stagger the elbows so
    // adjacent return legs run parallel all the way round the bend.
    for (let x = -27; x <= 10; x += 5)
      plate(frame, x, 0.22, s * 10.99, 0.3, 0.48, 2.67, dark);
    for (let i = 0; i < 4; i++) {
      const z = s * (10 + i * 0.66);
      const elbow = 11 + i * 0.66;
      rod(
        frame,
        v(-29, 0.51, z),
        v(elbow, 0.51, z),
        i ? 0.18 : 0.31,
        i ? steel : ivory,
      );
      rod(
        frame,
        v(elbow, 0.51, z),
        v(elbow, 0.51, z - s * 2),
        i ? 0.18 : 0.31,
        i ? steel : ivory,
      );
      plate(frame, -25 + i * 8, 0.75, s * 15.4, 4.3, 1.5, 2.5, steel);
      plate(frame, -25 + i * 8, 1.55, s * 15.4, 4.5, 0.17, 2.7, ivory);
    }
    // Steel cable trays feed the mast bases along the sides of the well.
    for (let i = 0; i < 3; i++) {
      const z = s * (8.1 + 0.38 * i);
      rod(frame, v(-14, 0.32, z), v(7.5, 0.32, z), 0.15, steel);
      wire(
        frame,
        [
          [7.5, 0.32, z],
          [8.1, 0.33, z],
          [8.6, 0.42, z + 0.5 * s],
          [8.6, 0.5, z + 1.9 * s],
        ],
        0.15,
        steel,
      );
      for (const x of [-11, -4, 3, 7])
        rod(frame, v(x, 0.32, z), v(x + 0.15, 0.32, z), 0.185, dark);
    }

    // The pad remains behind during rollout. Six pedestals straddle
    // the trench once the crawler has lowered the launcher.
    // The apron is raised above grade. Close the space under each slab
    // with a sloping bank, leaving both ends of the trench open.
    const depth = trenchDepth - 14.3;
    const bank = panel(
      pad,
      (s * (49.5 + trench)) / 2,
      -14.3 - depth / 2,
      0,
      49.5 - trench,
      depth,
      119,
      concrete,
    );
    const { position } = bank.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) >= 0) continue;
      if (position.getX(i) * s > 0) position.setX(i, position.getX(i) + s * 25);
      position.setZ(i, (position.getZ(i) * 68.6) / 59.5);
    }
    bank.geometry.computeVertexNormals();
    panel(pad, s * (trench + 0.29), -19.31, 0, 0.64, 9.98, 119, deck);
    // Only the pedestals at x = 10.5 cross the trench stripe.
    const stripes = s > 0 ? [[-35, 49], [0, 15], [35, 49]] : [[0, 119]];
    for (const [z, length] of stripes)
      plate(pad, s * 9.64, -14.23, z, 0.18, 0.14, length, yellow);
    plate(pad, s * 7.9, -23.62, -16, 0.36, 0.34, 105, steel);
    // A rolling, refractory-faced flame deflector splits the exhaust
    // north and south. Fit both skirts to the rails at the trench floor.
    for (let i = 1; i < profile.length; i++) {
      const [z, y] = profile[i - 1],
        [end, bottom] = profile[i];
      // Shear each panel to the two profile heights. Vertical end
      // faces meet exactly, including at the crest of the deflector.
      const skirt = plate(pad, 0, (y + bottom) / 2, s * (z + end) / 2, 17.3, 0.62, end - z, dark);
      skirt.geometry.applyMatrix4(new T.Matrix4().makeShear(0, 0, 0, 0, 0, s * (bottom - y) / (end - z)));
    }
    // Pipe galleries and feed risers on both sides of the trench.
    for (const t of [-1, 1]) {
      const z = t * 42,
        gallery = t < 0 ? 26 : 32;
      panel(pad, s * gallery, -13.1, z, 12.4, 2.4, 7, siding);
      plate(pad, s * gallery, -11.8, z, 12.9, 0.24, 7.5, ivory);
      for (let i = 0; i < 4; i++) {
        const x = s * (gallery - 4.5 + i * 2.65),
          r = i ? 0.22 : 0.46;
        const feedX = s * (11.1 + 2.1 * i);
        wire(
          pad,
          [
            [x, -13.45, z],
            [x, -13.45, t * 30],
            [x, -13.45, t * 25],
            [feedX, -13.45, t * 22.5],
            [feedX, -12.5, t * 22],
            [feedX, -6.4, t * 22],
            [feedX, -5.7, t * 21.5],
            [feedX, -5.7, t * 20],
          ],
          r,
          i ? steel : ivory,
        );
        plate(pad, x, -12.85, z + 3.53, 1.9, 1.38, 0.16, dark);
      }
      for (let j = 0; j < 3; j++)
        plate(
          pad,
          s * (gallery - 0.5),
          -13.95,
          t * (24 + j * 5),
          11,
          0.7,
          0.5,
          steel,
        );
    }
    for (let z = -56; z <= 56; z += 7) {
      plate(pad, s * 11, -14.25, z, 0.86, 0.13, 6.6, dark);
      plate(pad, s * 44, -13.8, z, 5, 1, 0.5, steel);
    }
    for (let i = 0; i < 3; i++) {
      const x = s * (42.5 + i * 1.5);
      for (const t of [-1, 1]) {
        rod(pad, v(x, -12.8, 0), v(x, -12.8, t * 56), 0.47, i ? steel : ivory);
        rod(
          pad,
          v(x, -12.8, t * 56),
          v(x, -23.5, t * 73),
          0.45,
          i ? steel : ivory,
        );
      }
    }
    for (const z of [-9, 9]) {
      const x = -5.5 + s * 16;
      plate(pad, x, -13.84, z, 3, 0.92, 3, dark);
      rod(pad, v(x, -13.4, z), v(x, -7.6, z), 0.92, steel, 0.67);
    }
    for (const z of [-16, 0, 16]) {
      const x = -5.5 + s * 19;
      plate(pad, x, -13.9, z, 5, 0.8, 5, dark);
      // Seat the column inside its cap instead of sharing the bearing face.
      rod(pad, v(x, -13.5, z), v(x, -8, z), 1.8, steel, 1.28);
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
        const rim = axle.clone().add(v(s * 0.32, 0, 0));
        rod(crawler, axle, rim, 1.09, steel);
        rod(crawler, rim, axle.clone().add(v(s * 0.42, 0, 0)), 0.59, dark);
      }
      plate(crawler, x, -8.3, z, 9, 1.4, 13, steel);
    }
  }
  plate(pad, 0, 0.25 - trenchDepth, 0, trench * 2, 0.5, 137.2, dark);
  // The trench rises to meet the southern crawlerway. Its north end
  // stays open to grade. Both lanes descend the 5% ramp to the perimeter.
  panel(pad, 0, -19, 52.6, trench * 2 + 0.2, 0.5, 33.4, deck).rotation.x =
    -Math.atan2(9.45, 32);
  const ramp = panel(pad, 0, -19.275, 168.6, 50, 9.95, 200, concrete);
  const vertices = ramp.geometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    if (vertices.getZ(i) > 0 && vertices.getY(i) > 0) vertices.setY(i, -4.91);
    else if (vertices.getY(i) < 0 && vertices.getZ(i) < 0)
      vertices.setX(i, vertices.getX(i) * 1.8);
  }
  ramp.geometry.computeVertexNormals();
  for (const x of [-16, 16]) {
    panel(pad, x, -19.16, 168.6, 13, 0.12, 200.24, deck).rotation.x =
      Math.atan2(9.885, 200);
    panel(pad, Math.sign(x) * 16.94, -19.29, 64.05, 16.12, 9.93, 9.1, concrete);
    panel(pad, x, -14.21, 44.55, 13.04, 0.15, 48.1, deck);
  }
  // Recessed west-side equipment rooms and air intake beneath the apron.
  panel(pad, -63.2, -21.33, 0, 19.5, 5.76, 42, concrete);
  panel(pad, -63.2, -18.42, 0, 20.5, 0.3, 43, ivory);
  for (let z = -16; z <= 16; z += 8) {
    plate(pad, -73, -21.3, z, 0.4, 3.6, 6, dark);
    for (let j = 0; j < 6; j++)
      plate(pad, -73.3, -22.7 + j * 0.55, z, 0.42, 0.18, 5.8, steel);
  }
  plate(crawler, -5.5, -9.3, 0, 36, 3.3, 30, siding);
  bake(crawler);
  bake(pad);
  for (const tank of tanks) pad.add(bake(tank));
  contactShadow(pad, 149, 137, trenchDepth);
  contactShadow(crawler, 41, 40, crawlerHeight).position.x = -5.5;

  const finishes = { red, oxide, steel, dark, ivory, siding, concrete, deck };
  umbilicalTower(frame, finishes);
  const updateArms = serviceArms(mobile, frame, finishes);
  const updateDeck = deckHardware(mobile, frame, finishes);
  const updateBuildings = assemblyBuilding(parent, finishes, camera);
  bake(frame);

  return (state) => {
    const { t, altitude, crawl, padOffset } = state;
    updateBuildings(state);
    mobile.visible = t < padDeparture;
    mobile.position.set(0, -stackCentre - altitude * 1000, 0);
    if (padOffset) mobile.position.add(padOffset);
    crawler.visible = crawl < 1;
    pad.visible = !crawler.visible;
    updateArms(t, crawl);
    updateDeck(t);
    return mobile;
  };
}
