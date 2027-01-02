import * as T from "three";
import { group, bake, part, plate, rod, v, texture } from "./griffin-hardware.js";
import { metresPerRadian } from "./earth-flight.js";
import { surfaceGrain } from "./sr71-terrain-grain.js";
import { landingSite } from "./sts31-events.mjs";

const { DEG2RAD: rad, smoothstep, lerp } = T.MathUtils;
const width = 91.44, length = 4572, threshold = -1176 * .3048;

// Texture the single concrete surface, including weathering and paint.
// The runway datum is the main gear contact point, not the threshold.
function pavement(c) {
  c.scale(c.canvas.width / width, c.canvas.height / length);
  c.translate(width / 2, length);
  c.scale(1, -1);
  c.fillStyle = "#a69d91";
  c.fillRect(-width / 2, 0, width, length);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 500; j++) {
    const value = (i * 3 + j * 5 + i * j) % 13;
    c.fillStyle = "hsl(32 11% " + (59 + value * .57) + "%)";
    c.fillRect((i - 6) * 7.62, j * 9.144, 7.55, 9.02);
  }
  c.fillStyle = "#ecebe4";
  for (let i = 125; i < length - 110; i += 61) c.fillRect(-.47, i, .94, 37);
  for (const s of [-1, 1]) {
    c.fillRect(s * (width / 2 - 1), 0, .64, length);
    for (let j = 0; j < 8; j++) c.fillRect(s * (2.7 + j * 4.4) - 1.2, 6, 2.4, 46);
    for (let j = 1; j <= 6; j++) c.fillRect(12 * s - 1.5, 150 * j, j === 2 ? 6 : 2.2, 43);
    c.save();
    c.translate(8 * s, 106);
    c.scale(1, -2.1);
    c.font = "bold 24px sans-serif";
    c.fillText("2", -7, 20);
    c.restore();
    for (let i = 0; i < 190; i++) {
      c.fillStyle = "rgba(38,32,31,.065)";
      c.fillRect(s * (1.1 + i * 1.8 % 7.1), 192 + (i * 67 % 532), .44, 131 + i * 37 % 690);
    }
  }
}

// WGS84 tangent chart at Edwards. Sample the same regional relief grid
// as the Blackbird replay. Flatten the centre strip to the landing datum.
export function desertGeometry(buffer) {
  const dem = new Int16Array(buffer, 0, 769 ** 2);
  const { lat, lon, heading, altitude } = landingSite;
  const { north, east } = metresPerRadian(lat * rad);
  const a = Math.sin(heading * rad), b = Math.cos(heading * rad);
  const mesh = new T.PlaneGeometry(1, 1, 160, 160);
  const { position, uv } = mesh.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i), w = uv.getY(i);
    const longitude = -118.07 + u * .68, latitude = 34.65 + w * .56;
    const dx = (longitude - lon) * east * rad, dy = (latitude - lat) * north * rad;
    const x = a * dx + b * dy, z = b * dx - a * dy;
    const gx = (longitude + 130.5) * 768 / 22.5, gy = (45 - latitude) * 768 / 18;
    const k = Math.floor(gy) * 769 + Math.floor(gx);
    const row = i => lerp(dem[i], dem[i + 1], gx % 1);
    const relief = lerp(row(k), row(k + 769), gy % 1) - altitude * 1000;
    const edge = Math.max(-x - 1100, x - 4830, Math.abs(z) - 680);
    const y = lerp(-.44, relief - (x * x + z * z) / 12742000, smoothstep(edge, 0, 2400));
    position.setXYZ(i, x, y, z);
  }
  mesh.computeVertexNormals();
  return mesh;
}

export function edwards(root) {
  const material = new T.MeshStandardMaterial({ color: 0xbab2a7, roughness: .97 });
  if (globalThis.document) {
    material.map = texture(512, 8192, pavement);
    material.bumpMap = surfaceGrain();
    material.bumpScale = .023;
  }
  const strip = part(root, new T.PlaneGeometry(length, width).rotateX(-Math.PI / 2), material,
    threshold + length / 2, 0, 0);
  strip.name = "Edwards · Runway 22";
  const uv = strip.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - uv.getY(i), uv.getX(i));
  strip.receiveShadow = true;

  const structures = group(root);
  const walls = new T.MeshStandardMaterial({ color: 0xa39b8d });
  const roof = new T.MeshStandardMaterial({ color: 0xcfcabe });
  const windows = new T.MeshStandardMaterial({ color: 0x393d42 });
  for (let i = 0; i < 17; i++) {
    const x = 410 + i * 166, z = 816 + 170 * Math.sin(i * 2.1), h = 13 + i * 11 % 19;
    plate(structures, x, h / 2 - 1.5, z, 113, h + 3, 55, walls);
    plate(structures, x, h + .82, z, 116, 1.65, 58, roof);
    for (const s of [-1, 1]) plate(structures, x + 26 * s, h * .42, z - 28, 44, h * .83, 1.15, windows);
  }
  rod(structures, v(2080, -.6, 575), v(2080, 40, 575), 6, walls, 5, 12);
  rod(structures, v(2080, 39.75, 575), v(2080, 47.22, 575), 8, windows, 11, 8);
  rod(structures, v(2080, 47, 575), v(2080, 48, 575), 12, roof);
  for (let x = threshold; x <= threshold + length; x += 60.96) for (const s of [-1,1]) {
    plate(structures, x, -.05, 47 * s, .35, .79, .37, windows);
    plate(structures, x, .46, 47 * s, .42, .25, .45, roof);
  }
  bake(structures);
  if (!globalThis.document) return;
  const map = new T.TextureLoader().load("/sr71/edwards.webp");
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  // Blend the edge of the 62 km inset into the planetary surface.
  // The runway is opaque and sits above the flattened central strip.
  const sand = new T.MeshLambertMaterial({ map, color: 0xbab3a7, transparent: true });
  const visibility = { value: 0 };

  sand.onBeforeCompile = shader => {
    shader.uniforms.approach = visibility;
    shader.uniforms.grain = { value: surfaceGrain() };
    shader.fragmentShader = "uniform float approach; uniform sampler2D grain;\n" + shader.fragmentShader.replace(
      "#include <map_fragment>", `#include <map_fragment>
      vec2 margin = min(vMapUv, 1. - vMapUv);
      diffuseColor.a *= approach * smoothstep(0., .135, min(margin.x, margin.y));
      vec2 local = vMapUv * 62000.;
      float gravel = texture2D(grain, local / 54.).r - .5;
      float scrub = texture2D(grain, local / 290.).r - .5;
      diffuseColor.rgb *= 1. + gravel * .37 + scrub * .38;`);
  };
  new T.FileLoader().setResponseType("arraybuffer").load("/sr71/relief.bin", data => {
    const desert = part(root, desertGeometry(data), sand);
    desert.receiveShadow = true;
    desert.renderOrder = -3;
    desert.onBeforeRender = () => {
      visibility.value = 1 - smoothstep(root.position.length(), 19500, 39000);
    };
  });
}
