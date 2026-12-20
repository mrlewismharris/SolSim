import * as T from "three";

// A generic bus with paired solar arrays for catalogue objects without a GLB.
export function spacecraft() {
  const model = new T.Group();
  function box(x, y, z, w, h, d, color) {
    const mesh = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshStandardMaterial({ color }),
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    model.add(mesh);
  }
  box(0, 0, 0, 14, 14, 18, 0xe8b362);
  box(0, 0, 9, 10, 10, 3, 0xabb5c5);
  box(0, 0, 11, 7, 7, 2, 0x20334b);
  box(0, 0, 0, 88, 1, 1, 0xbbbbbb);
  for (const side of [-1, 1]) {
    box(side * 30, 0, 0, 36, 0.6, 17, 0xbbbbbb);
    for (let i = 0; i < 6; i++)
      for (let j = -1; j <= 1; j++)
        box(side * (15 + i * 6), 0, j * 5.5, 5.65, 0.8, 5.2, 0x284b99);
  }
  return model;
}

// Representative deployed configurations. Dimensions are relative to each bus.
export function constellation(key) {
  const root = new T.Group();
  const metal = 0xb6bdc5,
    white = 0xe2e1d7,
    gold = 0xc38b42,
    dark = 0x293344;
  function part(geometry, color, x, y, z, parent = root) {
    const mesh = new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({ color, metalness: 0.18, roughness: 0.52 }),
    );
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  const box = (x, y, z, w, h, d, color, parent) =>
    part(new T.BoxGeometry(w, h, d), color, x, y, z, parent);
  const drum = (x, y, z, r, h, color) =>
    part(new T.CylinderGeometry(r, r, h, 32), color, x, y, z);
  function wing(x, y, z, sign, length, width, n, tilt = 0) {
    const hinge = new T.Group();
    root.add(hinge);
    hinge.position.set(x, y, z);
    hinge.rotation.z = sign * tilt;
    const step = length / n;
    box((sign * length) / 2, 0, 0, length, 0.035, 0.05, metal, hinge);
    for (let i = 0; i < n; i++) {
      const cx = sign * (i + 0.5) * step;
      box(cx, 0, 0, step * 0.985, 0.022, width, metal, hinge);
      for (let j = 0; j < 4; j++) {
        box(
          cx,
          0,
          ((j - 1.5) * width) / 4,
          step * 0.96,
          0.032,
          width * 0.242,
          j % 2 ? 0x213a76 : 0x162c62,
          hinge,
        );
      }
    }
    return hinge;
  }
  const signs = [-1, 1];
  if (key === "css") {
    for (const s of signs) {
      drum(s * 1.85, 0, 0, 0.49, 3.65, white).rotation.z = Math.PI / 2;
      for (const i of [1, 2.8, 3.6])
        drum(s * i, 0, 0, 0.5, 0.12, dark).rotation.z = Math.PI / 2;
      for (const t of signs)
        wing(s * 3.32, 0, 0, t, 5.1, 1.35, 8).rotation.y = Math.PI / 2;
    }
    drum(0, 0, 1.7, 0.5, 4.1, white).rotation.x = Math.PI / 2;
    for (const z of [0.42, 1, 2.5, 3.7])
      drum(0, 0, z, 0.52, 0.14, dark).rotation.x = Math.PI / 2;
    drum(0, 0, 4.1, 0.36, 0.8, metal).rotation.x = Math.PI / 2;
  } else if (key === "dove" || key === "lemur") {
    box(0, 0, 0, 1, 1, 3, gold);
    for (const s of signs) {
      box(0.49 * s, 0.5, 0, 0.06, 0.07, 3, metal);
      wing(
        s * 0.5,
        0,
        0,
        s,
        key === "dove" ? 1 : 2,
        2.9,
        key === "dove" ? 1 : 2,
        0.32,
      );
    }
    if (key === "dove") {
      drum(0, 0, 1.55, 0.41, 0.22, dark).rotation.x = Math.PI / 2;
      drum(0, 0, 1.67, 0.32, 0.02, 0x153655).rotation.x = Math.PI / 2;
    } else
      for (const s of signs) box(s * 0.38, 0, -2.4, 0.018, 0.018, 2, white);
  } else if (["starlink", "mini", "cell"].includes(key)) {
    const v1 = key === "starlink",
      w = v1 ? 1.1 : 2.7,
      d = v1 ? 2.8 : 4.1;
    box(0, 0, 0, w, 0.2, d, metal);
    box(0, 0.11, 0, w * 0.96, 0.04, d * 0.97, white);
    for (const s of signs) {
      box(0, 0.17, s * d * 0.39, w * 0.84, 0.09, 0.31, dark);
      for (const t of signs)
        box(
          t * w * 0.25,
          -0.12,
          s * d * 0.23,
          w * 0.47,
          0.05,
          d * 0.43,
          0x596170,
        );
      if (!v1 || s === 1)
        wing(
          (s * w) / 2,
          0.08,
          0,
          s,
          v1 ? 8 : 13,
          d * 0.98,
          v1 ? 8 : 12,
          v1 ? 1.12 : 0.12,
        );
    }
    if (key === "cell") box(0, -0.24, d * 0.68, w * 0.9, 0.1, d * 0.42, white);
  } else {
    const gps = key === "gps",
      iridium = key === "iridium",
      leo = key === "kuiper";
    const h = gps ? 2.1 : iridium ? 1.3 : 1;
    const bus = box(0, 0, 0, 1, h, iridium ? 2.2 : 1.35, gps ? gold : metal);
    if (leo) {
      const p = bus.geometry.attributes.position;
      for (let i = 0; i < p.count; i++)
        if (p.getY(i) > 0) p.setX(i, p.getX(i) * 0.64);
      bus.geometry.computeVertexNormals();
    }
    for (const s of signs) {
      box(0.58 * s, 0, 0, 0.22, 0.09, 0.09, dark);
      wing(
        0.68 * s,
        0,
        0,
        s,
        gps ? 3.7 : iridium ? 2.2 : leo ? 3.4 : 2.65,
        iridium ? 1.8 : 1.2,
        gps ? 3 : 4,
        0.15,
      );
      box(0.47 * s, 0.1, 0.68, 0.06, h * 0.8, 0.07, gold);
      if (!gps)
        box(s * 0.245, -h / 2, 0, 0.46, 0.14, iridium ? 2.1 : 1.25, white);
      if (key === "oneweb" || iridium)
        drum(s * 0.26, h / 2 + 0.14, 0, 0.21, 0.32, white);
    }
    if (gps) {
      drum(0, -1.19, 0, 0.48, 0.32, white);
      for (let i = 0; i < 12; i++)
        drum(
          0.35 * Math.sin((i * Math.PI) / 6),
          -1.45,
          0.35 * Math.cos((i * Math.PI) / 6),
          0.058,
          0.23,
          metal,
        );
    }
  }
  return root;
}
