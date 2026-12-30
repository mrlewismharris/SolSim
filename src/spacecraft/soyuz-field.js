import * as T from "three";
import { createSearch } from "./soyuz-search.js";
import { landingSites } from "./soyuz-events.mjs";

const { smoothstep: smooth } = T.MathUtils;
const width = 16000;

// East and south metres at the recovery point. A 62.5 m terrain grid
// and ten-metre reflectance image cover the same sixteen kilometres.
// Insert a finer mesh for wind ridges in the last few metres of descent.
export function snowSurface(data) {
  const axis = [0];
  for (let i = 1; i <= 48; i++) axis.push(i / 9 + 22 * (i / 48) ** 4);
  for (let i = 1; i <= 128; i++) axis.push(i * width / 256);
  axis.unshift(...axis.slice(1).reverse().map(x => -x));
  const n = axis.length;
  const mesh = new T.PlaneGeometry(1, 1, n - 1, n - 1);
  const { position, uv } = mesh.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = axis[i % n], z = axis[Math.floor(i / n)];
    const r = Math.hypot(x, z), u = .5 + x / width, v = .5 + z / width;
    const h = data[Math.round(v * 256) * 257 + Math.round(u * 256)] / 100;
    const ridge = Math.sin(x * 3 + z + .5 * Math.sin(z * 3)) * .022
      + Math.cos(x * 1.7 - z * .32) * .047;
    position.setXYZ(i, x, h * smooth(r, 80, 315) - r * r / 12742000
      + ridge * smooth(r, 1.25, 3) * (1 - smooth(r, 10, 22)), z);
    uv.setXY(i, u, 1 - v);
  }
  mesh.computeVertexNormals();
  mesh.computeBoundingSphere();
  return mesh;
}

// The trajectory uses geodetic surface normals on the display sphere.
// Keep the inset fixed on Earth even when wind turns the landing track.
export function fieldFrame(name) {
  const { lat, lon } = landingSites[name];
  const up = new T.Vector3().setFromSphericalCoords(1,
    T.MathUtils.degToRad(90 - lat), T.MathUtils.degToRad(90 + lon));
  const east = new T.Vector3(0, 1, 0).cross(up).normalize();
  const basis = new T.Matrix4().makeBasis(east, up, east.clone().cross(up));
  return { centre: up.multiplyScalar(6371), rotation: new T.Quaternion().setFromRotationMatrix(basis) };
}

function build(ground, name) {
  const path = "/soyuz/" + name;
  const map = new T.TextureLoader().load(path + ".webp");
  map.anisotropy = 8;
  const snow = new T.MeshStandardMaterial({
    map, roughness: .91, transparent: true, opacity: 0, alphaTest: .002,
  });
  // Use the unsaturated red band. The snow in both true-colour products
  // clips to white, hiding the field edges and the frozen river courses.
  const contact = { value: 0 };
  snow.onBeforeCompile = shader => {
    shader.uniforms.contact = contact;
    shader.fragmentShader = "uniform float contact;\n" + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", `
      vec2 p = (vMapUv - .5) * 16000.;
      float r = length(p);
      float albedo = texture2D(map, vMapUv).r;
      // Use explicit gradients at the repeated detail texture edges.
      vec2 grain = p * .028 + .39;
      float grit = textureGrad(map, fract(grain), dFdx(grain), dFdy(grain)).r;
      float footprint = length(fwidth(p));
      vec2 frost = p * .147 + .073 * sin(2.7 * p.yx);
      float crust = textureGrad(map, fract(frost), dFdx(frost), dFdy(frost)).r;
      float ripple = sin(7.*p.x + 1.4*p.y + 1.3*sin(2.*p.y) + 18.*grit);
      float nearSnow = .76 + .52*(grit-.54)
        + .019*ripple*(1.-smoothstep(.08,.29,footprint))
        + .35*(crust-.54)*(1.-smoothstep(.014,.056,footprint));
      float cover = mix(nearSnow,clamp((albedo-.29)*2.75,.14,1.),smoothstep(23.,105.,r));
      diffuseColor.rgb *= mix(vec3(.34,.27,.22),vec3(.9,.95,1.),cover) * (.15+cover);
      float bed = r + .03 * ripple + .07 * (grit - .5);
      diffuseColor.rgb *= 1. - contact * .67 * (1. - smoothstep(.87,1.39,bed));
      diffuseColor.a *= 1.-smoothstep(4600.,7950.,r);
    `);
  };
  let surface, search;
  const loader = new T.FileLoader().setResponseType("arraybuffer");
  loader.load(path + ".bin", buffer => {
    surface = snowSurface(new Int16Array(buffer));
    const field = new T.Mesh(surface, snow);
    field.name = "Kazakh steppe · January";
    field.receiveShadow = true;
    field.renderOrder = -5;
    ground.add(field);
  });

  // Dry stems emerging from the drifts give the capsule a local scale.
  let seed = 19690118;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 2 ** 32;
  const grass = new T.InstancedMesh(new T.ConeGeometry(.005, 1, 4),
    new T.MeshLambertMaterial({ color: 0x906d3f }), 1600);
  const stem = new T.Object3D();
  for (let i = 0; i < grass.count; i += 10) {
    const a = random() * 6.28, d = 3.1 + 18 * random();
    for (let j = 0; j < 10; j++) {
      stem.position.set(d * Math.cos(a) + random() * .22, .02, d * Math.sin(a) + random() * .22);
      stem.rotation.set(random() - .5, random(), random() * .66);
      stem.scale.y = .16 + random() * .32;
      stem.updateMatrix();
      grass.setMatrixAt(i + j, stem.matrix);
    }
  }
  ground.add(grass);
  return {
    snow, contact,
    recovery(t, e) {
      if (surface && t >= e.open) search ??= createSearch(ground, surface);
      search?.(t, e);
    },
  };
}

export function createSnowField(world) {
  const fields = [];
  return {
    update({ t, e, planned, pose }) {
      for (const { ground } of fields) if (ground) ground.visible = false;
      if (t < e.drogue - 90) return;
      const name = planned ? "planned" : "historical";
      let field = fields.find(f => f.name === name);
      if (!field) {
        const ground = new T.Group();
        field = { name, ground, ...fieldFrame(name), ...build(ground, name) };
        ground.quaternion.copy(field.rotation);
        fields.push(field);
        world.add(ground);
      }
      const { ground, snow } = field;
      ground.visible = t >= e.drogue;
      if (!ground.visible) return;
      snow.opacity = smooth(t, e.drogue, e.drogue + 26);
      field.contact.value = smooth(t, e.land - .12, e.land + .08);
      if (!planned) field.recovery(t, e);
      ground.position.copy(field.centre).sub(pose.centre).multiplyScalar(1000);
    },
  };
}
