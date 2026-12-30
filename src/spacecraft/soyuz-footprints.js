import * as T from "three";
const { sin, cos, PI } = Math;

// Sample the same two triangles as PlaneGeometry, including the short
// intervals inserted around the touchdown point. A nearest-grid sample
// can leave the shoe floating above one side of a small wind ridge.
export function surfaceHeight(surface) {
  const p = surface.attributes.position;
  const n = Math.sqrt(p.count);
  function interval(value) {
    let a = 0, b = n - 1;
    while (a + 1 < b) {
      const m = (a + b) >> 1;
      if (p.getX(m) <= value) a = m;
      else b = m;
    }
    return [a, (value - p.getX(a)) / (p.getX(b) - p.getX(a))];
  }
  return (x, z) => {
    const [i, u] = interval(x), [j, v] = interval(z);
    const k = i + n * j;
    const b = p.getY(k + n), d = p.getY(k + 1);
    return u + v <= 1 ? p.getY(k) * (1 - u - v) + b * v + d * u
      : p.getY(k + n + 1) * (u + v - 1) + b * (1 - u) + d * (1 - v);
  };
}

// Each print has a rounded toe, a pinched instep and a heel, mirrored
// across the path. Cast a cool shadow into the compressed sole and raise
// an uneven lip of displaced snow. Each trail uses a single draw range.
export function createTrail(parent, height, prints) {
  const positions = [], colors = [], indices = [], ends = [];
  const color = new T.Color();
  for (const [i, { x, z, yaw }] of prints.entries()) {
    const n = 30;
    const centre = positions.length / 3;
    function vertex(a, b, y, tint, light) {
      const east = x + a * cos(yaw) + b * sin(yaw);
      const south = z - a * sin(yaw) + b * cos(yaw);
      positions.push(east, height(east, south) + y, south);
      colors.push(...color.setHex(tint).multiplyScalar(light).toArray());
    }
    vertex(0, 0, .003, 0x7894b1, 1);
    function ring(scale, lift, tint, roughness) {
      const base = positions.length / 3;
      for (let j = 0; j < n; j++) {
        const angle = j * 2 * PI / n;
        const radial = angle * 13 + i * 6.46;
        const r = scale + roughness * (sin(radial) + cos(angle * 9 - i));
        const a = cos(angle), b = sin(angle);
        const width = 1 + .24 * a - .29 * Math.exp(-((a + .22) ** 2) * 15) * Math.max(i % 2 ? -b : b, 0);
        vertex(.145 * r * a, .063 * r * b * width, lift * (1 + .24 * sin(radial)), tint, .93 + .09 * cos(radial));
        const l = base + j, m = base + (j + 1) % n;
        if (base === centre + 1) indices.push(centre, m, l);
        else indices.push(l - n, m, l, l - n, m - n, m);
      }
    }
    ring(.82, .003, 0x617f9f, .026);
    ring(.99, .006, 0x435c7c, .044);
    ring(1.12, .016, 0xc8d8e3, .049);
    ring(1.41, .001, 0xb6c7dc, .079);
    ends.push(indices.length);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({
    vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  }));
  mesh.name = "Footprints in snow";
  mesh.receiveShadow = true;
  parent.add(mesh);

  // The same contact times also drive bursts of loose snow.
  const snow = new T.InstancedMesh(new T.OctahedronGeometry(.0033),
    new T.MeshLambertMaterial({ color: 0xeff6ff }), 38);
  snow.frustumCulled = false;
  parent.add(snow);
  const crystal = new T.Object3D();
  return age => {
    const i = prints.findLastIndex(p => age >= p.age);
    geo.setDrawRange(0, ends[i] ?? 0);
    const centre = prints[i];
    const dt = centre ? age - centre.age : Infinity;
    snow.visible = dt < .36;
    if (!snow.visible) return;
    for (let k = 0; k < snow.count; k++) {
      const a = i + k * 2.4;
      const d = dt * (.47 + .3 * sin(7 * a));
      const x = centre.x + (.133 + d) * cos(a), z = centre.z + (.064 + d) * sin(a);
      const lift = .013 + dt * (1.17 + .45 * cos(3 * a) - 4.905 * dt);
      crystal.position.set(x, height(x, z) + lift, z);
      crystal.scale.setScalar(.84 + .51 * cos(11 * a));
      crystal.updateMatrix();
      snow.setMatrixAt(k, crystal.matrix);
    }
    snow.instanceMatrix.needsUpdate = true;
  };
}
