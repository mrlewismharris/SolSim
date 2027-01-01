import * as T from "three";
import { beale } from "./sr71-site.mjs";
import { surfaceGrain } from "./sr71-terrain-grain.js";

const { length, width, towerX, towerZ } = beale;

// Metres in runway coordinates. Keep a level contact strip under the
// tyres and introduce the historical 1% crown out to the shoulders.
export function concreteGeometry() {
  const geometry = new T.PlaneGeometry(width, length / 2, 24, 1)
    .rotateX(-Math.PI / 2).rotateY(-Math.PI / 2);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, -.01 * Math.max(0, Math.abs(pos.getZ(i)) - 3.81));
  }
  geometry.computeVertexNormals();
  return geometry;
}

// Markings, repair slabs and the long tyre deposits are all mipmapped in
// the same layer. That keeps distant paint from flickering during rotation.
function pavement(end) {
  let seed = end;
  const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 8192;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width / 2, canvas.height);
  ctx.scale(canvas.width / width, canvas.height / (length / 2));
  ctx.fillStyle = "#bcb8ab";
  ctx.fillRect(-width / 2, -length / 2, width, length / 2);
  const paint = "#edece3";
  for (let slab = 0; slab < 200; slab++) {
    for (let row = -6; row < 6; row++) {
      const shade = Math.floor(171 + random() * 18);
      const x = row * 7.62, y = -slab * 9.144;
      ctx.fillStyle = `rgb(${shade + 3},${shade},${shade - 10})`;
      ctx.fillRect(x, y, 7.62, -9.144);
      ctx.fillStyle = "#514e47";
      ctx.fillRect(x, y, .046, -9.144);
      ctx.fillRect(x, y, 7.62, -.094);
      if (random() < .15) {
        ctx.strokeStyle = "rgba(88,80,75,.5)";
        ctx.lineWidth = .08;
        ctx.beginPath();
        ctx.moveTo(x, y - 3);
        for (let k = 1; k <= 8; k++) ctx.lineTo(x + k * .95, y - 3 - random());
        ctx.stroke();
      }
    }
  }
  ctx.fillStyle = paint;
  for (const sign of [-1, 1]) {
    ctx.fillRect(sign * 30.18 - .29, 0, .58, -length / 2);
    for (let i = 0; i < 8; i++) {
      ctx.fillRect(sign * (2.55 + i * 3.6) - .89, -6, 1.78, -30.48);
    }
    for (const [distance, stripes] of [[152, 3], [457, 2], [609, 2], [762, 1], [914, 1]]) {
      for (let i = 0; i < stripes; ++i) {
        ctx.fillRect(sign * (12 + i * 2.8) - .68, -distance, 1.36, -22.9);
      }
    }
    ctx.fillRect(sign * 12.2 - 3.05, -305, 6.1, -45.7);
  }
  for (let m = 80; m < length / 2; m += 61) ctx.fillRect(-.45, -m, .9, -36.6);

  const numerals = {
    1: [[1, 4], [4, 0], [4, 18]],
    2: [[0, 4], [0, 0], [6, 0], [6, 6], [0, 15], [0, 18], [6, 18]],
    3: [[0, 0], [6, 0], [6, 9], [2, 9], [6, 9], [6, 18], [0, 18]],
    4: [[6, 12], [0, 12], [4, 0], [4, 18]],
  };
  ctx.lineWidth = 1.45;
  ctx.strokeStyle = paint;
  [...String(end)].forEach((number, index) => {
    ctx.beginPath();
    for (const [x, y] of numerals[number]) ctx.lineTo(x - 8 + index * 10, y - 65);
    ctx.stroke();
  });
  for (let i = 0; i < 1240; i++) {
    const sign = random() < .5 ? -1 : 1;
    const track = sign * (random() * 7.5 + random() * 4 - 2.5);
    const d = 74 + random() * 640;
    ctx.fillStyle = "rgba(36,32,31,.093)";
    ctx.fillRect(track, -d, .15 + random() * .36, -20 - random() * 480);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  const material = new T.MeshLambertMaterial({ map: texture, polygonOffset: true, polygonOffsetUnits: -2 });
  // Transverse grooves cut into the central 140 ft in 1967. Filter
  // both grooves and grain out as their footprints shrink below a pixel.
  material.onBeforeCompile = shader => {
    shader.uniforms.grain = { value: surfaceGrain() };
    shader.fragmentShader = "uniform sampler2D grain;\n" + shader.fragmentShader.replace("#include <map_fragment>", `
      #include <map_fragment>
      vec2 metres = (vMapUv - vec2(.5, 0.)) * vec2(91.44, 1828.8);
      float grit = fract(52.982 * fract(dot(floor(metres * 32.),vec2(.0671,.0058))));
      float footprint = length(fwidth(metres));
      float wear = texture2D(grain, metres * vec2(.04, .027)).r - .5;
      wear += .62 * (texture2D(grain, metres / 4.7).r - .5);
      diffuseColor.rgb *= 1. + .33 * wear;
      diffuseColor.rgb *= 1. + (grit - .5) * .24 * (1. - smoothstep(.01,.08,footprint));
      float grooves = 1. - smoothstep(.003,.013,fwidth(metres.y));
      if (abs(metres.x) < 21.336 && metres.y > 182.88) {
        diffuseColor.rgb *= .955 - .08 * grooves * cos(metres.y * 247.37);
      }
    `);
  };
  return material;
}

// Reproduce the east apron silhouette with rows of service bays. Group
// fittings by shape to keep draw calls independent of the fixture count.
function structures(field) {
  const parts = new Map();
  const box = new T.BoxGeometry();
  const cab = new T.CylinderGeometry(.57, .45, 1, 8);
  const post = new T.CylinderGeometry(.5, .5, 1, 12);
  function part(geo, color, x, y, z, w, h, d, slope = 0) {
    const transform = new T.Matrix4().makeRotationZ(slope)
      .scale(new T.Vector3(w, h, d)).setPosition(x, y, z);
    if (!parts.has(geo)) parts.set(geo, []);
    parts.get(geo).push({ color, transform });
  }
  const cream = 0xc5bfb1, steel = 0x858686, shadow = 0x474b4b;
  // Share the ridge vertex. Two rectangular slabs cut into one another
  // and left coplanar triangles at both gable ends of every hangar.
  const roof = new T.BoxGeometry(1, 1, 1, 2, 1, 1).toNonIndexed();
  const p = roof.attributes.position;
  for (let i = 0; i < p.count; i++)
    p.setY(i, p.getY(i) > 0 ? .03 * (1 - 2 * Math.abs(p.getX(i))) : -.012);
  roof.computeVertexNormals();
  function hangar(x, z, w, h, d) {
    part(box, cream, x, h / 2 - .5, z, w, h, d);
    part(roof, steel, x, h, z, w * 1.04, w, d + 2);
    part(box, shadow, x, h * .39, z + d / 2, w - 4, h * .82, .9);
    for (let i = 0; i < 6; ++i) {
      part(box, 0xa2a299, x + (i - 2.5) * (w - 5) / 6, h * .39,
        z + d / 2 + .55, (w - 5) / 6 - .5, h * .78, .44);
    }
    part(box, 0x869498, x, h * .88, z + d / 2, w - 5, 1.1, .4);
  }
  for (let i = 0; i < 7; i++) hangar(1120 + i * 65, -711, 61, 13, 76);
  for (let i = 0; i < 4; i++) hangar(767, -765 - i * 76, 63, 14, 69);
  hangar(550, -891, 172, 24, 128);
  hangar(936, -711, 75, 17, 94);
  hangar(1595, -948, 102, 16, 90);
  for (const [x, z] of [[147, -873], [301, -983], [1590, -722], [2280, -802]]) {
    part(box, cream, x, 4, z, 62, 9, 47);
    part(box, steel, x, 8.5, z, 63, .9, 48);
  }
  // Estimated control tower silhouette, with a flared glass cab,
  // gallery, aerials and a low operations annex.
  part(box, cream, towerX, 14, towerZ, 9, 29, 9);
  part(box, steel, towerX - 1, 13, towerZ + 4.6, 2, 26.8, .35);
  part(box, cream, towerX - 26, 4, towerZ, 41, 9, 22);
  part(box, shadow, towerX - 26, 6, towerZ + 11, 38, 1.4, .4);
  part(post, cream, towerX, 29, towerZ, 14, 5, 14);
  part(post, shadow, towerX, 31.5, towerZ, 19, .7, 19);
  part(cab, 0x295164, towerX, 34, towerZ, 14, 4.5, 14);
  part(post, cream, towerX, 36.5, towerZ, 17, .9, 17);
  for (let i = -1; i <= 1; i++) {
    part(post, 0x996141, towerX + i * 3, 40, towerZ, .24, i ? 7 : 13, .24);
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i <= 60; i++) {
      const x = i * length / 60;
      part(post, 0xbe8947, x, -.17, sign * 46.2, .3, .68, .3);
      part(post, 0xfaf6cc, x, .22, sign * 46.2, .25, .19, .25);
    }
    for (let i = 1; i < 12; ++i) {
      const x = i * 304.8;
      part(box, shadow, x, .34, sign * 55, .22, 1.3, 1.31);
    }
  }
  for (const [geo, instances] of parts) {
    const batch = new T.InstancedMesh(geo, new T.MeshLambertMaterial(), instances.length);
    instances.forEach(({ color, transform }, i) => {
      batch.setMatrixAt(i, transform);
      batch.setColorAt(i, new T.Color(color));
    });
    field.add(batch);
  }
}

export function bealeAirfield() {
  const field = new T.Group();
  for (const end of [14, 32]) {
    // Quantise both halves in runway coordinates so the two painted
    // edges at the midpoint transform to exactly the same vertices.
    const concrete = concreteGeometry();
    if (end === 32) concrete.rotateY(Math.PI);
    const p = concrete.attributes.position;
    for (let i = 0; i < p.count; i++)
      p.setX(i, (end === 14 ? 0 : length / 2) + (p.getX(i) > 0 ? length / 2 : 0));
    const deck = new T.Mesh(concrete, pavement(end));
    deck.receiveShadow = true;
    field.add(deck);
  }
  structures(field);
  return field;
}
