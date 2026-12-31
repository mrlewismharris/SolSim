import * as T from "three";
import { beale } from "./sr71-site.mjs";
import { bealeAirfield } from "./sr71-terrain-airfield.js";
import { surfaceGrain } from "./sr71-terrain-grain.js";

const { smoothstep, lerp, DEG2RAD: rad } = T.MathUtils;
const { latitude, longitude, elevation, heading } = beale;
const runway = new T.Quaternion().setFromAxisAngle(
  new T.Vector3(0, 1, 0), Math.PI / 2 - heading,
);

// WGS84 normals and prime vertical radius. Subtract the threshold before
// storing float vertices. At the runway this retains millimetre precision.
function axes(lat, lon) {
  const east = new T.Vector3(-Math.sin(lon), Math.cos(lon), 0);
  const up = new T.Vector3(
    Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat),
  );
  return new T.Matrix4().makeBasis(east, up, east.clone().cross(up));
}
const frame = axes(latitude, longitude);
const inverse = frame.clone().transpose();
function ecef(lat, lon, height) {
  const s = Math.sin(lat);
  const n = 6378137 / Math.sqrt(1 - .00669437999014 * s * s);
  const rho = (n + height) * Math.cos(lat);
  return new T.Vector3(
    rho * Math.cos(lon), rho * Math.sin(lon), (n * .99330562000986 + height) * s,
  );
}
const origin = ecef(latitude, longitude, elevation);

// The ground is static in Beale's frame. Turn that frame under the
// aircraft and translate it to express it in local east, up and south.
export function placeTerrain(group, f) {
  const rotation = axes(f.latitude, f.longitude).transpose();
  group.position.copy(origin).sub(ecef(f.latitude, f.longitude, f.altitude * 1000))
    .applyMatrix4(rotation);
  group.quaternion.setFromRotationMatrix(rotation.multiply(frame));
  if (Number.isFinite(f.runwayX)) {
    const d = Math.hypot(f.runwayX - beale.length / 2, f.runwayZ);
    const near = 1 - smoothstep(d, 2800, 9000);
    const local = new T.Vector3(-f.runwayX, elevation - f.altitude * 1000, -f.runwayZ);
    group.position.lerp(local.applyQuaternion(runway), near);
    group.quaternion.slerp(new T.Quaternion(), near);
  }
}

// Bounds are west, south, east, north in degrees. The nested grids share
// edges. Each child inserts vertices exactly on its parent's boundary.
const layers = [
  { box: [-130.5, 27, -108, 45], samples: 769, step: .05, bounds: [-130.5, 27, -108, 45] },
  { box: [-121.64, 38.98, -121.24, 39.29], samples: 257, step: .002, bounds: [-121.6, 39, -121.3, 39.25] },
  { box: [-121.473, 39.106, -121.393, 39.166], samples: 257, step: .00025, bounds: [-121.468, 39.11, -121.404, 39.16] },
];

function heightAt(samples, layer, lon, lat) {
  const { box: [west, south, east, north], samples: n } = layer;
  const x = (lon - west) * (n - 1) / (east - west);
  const y = (north - lat) * (n - 1) / (north - south);
  const i = Math.max(0, Math.min(n - 2, Math.floor(x)));
  const j = Math.max(0, Math.min(n - 2, Math.floor(y)));
  const k = j * n + i;
  return lerp(
    lerp(samples[k], samples[k + 1], x - i),
    lerp(samples[k + n], samples[k + n + 1], x - i),
    y - j,
  );
}

export function terrainGrids(buffer) {
  const grids = [];
  let offset = 0;
  for (const layer of layers) {
    const { bounds: [west, south, east, north], step, samples } = layer;
    const data = new Int16Array(buffer, offset, samples * samples);
    offset += data.byteLength;
    const w = Math.round((east - west) / step);
    const h = Math.round((north - south) / step);
    const geo = new T.PlaneGeometry(1, 1, w, h);
    const { position, uv } = geo.attributes;
    const inner = layers[grids.length + 1]?.bounds;
    const parent = layers[grids.length - 1];
    const outer = grids.at(-1);
    const indices = [];
    for (let j = 0; j <= h; j++) {
      const lat = north - j * step;
      for (let i = 0; i <= w; i++) {
        const lon = west + i * step, k = j * (w + 1) + i;
        const height = heightAt(data, layer, lon, lat);
        const p = ecef(lat * rad, lon * rad, height).sub(origin).applyMatrix4(inverse);
        if (layer === layers[2]) {
          const along = p.x * Math.sin(heading) - p.z * Math.cos(heading);
          const right = p.x * Math.cos(heading) + p.z * Math.sin(heading);
          const border = Math.max(-along - 400, along - 4050, right - 160, -right - 1130);
          p.y = lerp(-.50, p.y, smoothstep(border, 0, 235));
        }
        const edge = Math.min(i, j, w - i, h - j);
        if (parent && edge < 10) {
          const u = (lon - parent.bounds[0]) / parent.step;
          const v = (parent.bounds[3] - lat) / parent.step;
          const row = outer.parameters.widthSegments + 1;
          const first = Math.floor(v) * row + Math.floor(u);
          const vec = n => new T.Vector3().fromBufferAttribute(outer.attributes.position, n);
          const line = n => vec(n).lerp(vec(n + 1), u % 1);
          const coarse = line(first).lerp(line(first + row), v % 1);
          p.lerp(coarse, 1 - smoothstep(edge, 0, 10));
        }
        position.setXYZ(k, p.x, p.y, p.z);
        uv.setXY(k, (lon + 130.5) / 22.5, (lat - 27) / 18);
        if (i === w || j === h) continue;
        // Leave a window for the finer grid, with no overlapping soil.
        if (inner && lon + step / 2 > inner[0] && lon + step / 2 < inner[2]
          && lat - step / 2 > inner[1] && lat - step / 2 < inner[3]) continue;
        const next = k + w + 1;
        indices.push(k, next, k + 1, next, next + 1, k + 1);
      }
    }
    geo.setIndex(indices);
    geo.computeVertexNormals();
    grids.push(geo);
  }
  return grids;
}

function terrainMaterial([map, local, apron, edwards]) {
  for (const texture of [map, local, apron, edwards]) {
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 8;
  }
  const ground = new T.MeshLambertMaterial({ map });
  ground.onBeforeCompile = shader => {
    shader.uniforms.localMap = { value: local };
    shader.uniforms.apronMap = { value: apron };
    shader.uniforms.edwardsMap = { value: edwards };
    shader.uniforms.grain = { value: surfaceGrain() };
    shader.vertexShader = "varying vec2 land;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\nland = position.xz;",
    );
    shader.fragmentShader = `
      varying vec2 land;
      uniform sampler2D localMap, apronMap, edwardsMap, grain;
      float coverage(vec2 uv) {
        vec2 edge = min(uv, 1. - uv);
        return smoothstep(0., .20, min(edge.x, edge.y));
      }
    ` + shader.fragmentShader.replace("#include <map_fragment>", `
      vec2 degreesXY = vMapUv * vec2(22.5, 18.);
      vec2 localUV = (degreesXY - vec2(8.7, 11.78)) / vec2(.8, .62);
      vec2 apronUV = (degreesXY - vec2(9.027, 12.106)) / vec2(.08, .06);
      vec2 edwardsUV = (degreesXY - vec2(12.43, 7.65)) / vec2(.68, .56);
      vec3 wide = texture2D(map, vMapUv).rgb;
      vec3 desert = texture2D(edwardsMap, edwardsUV).rgb;
      vec3 valley = texture2D(localMap, localUV).rgb;
      // Reduce the strong red bias of the Sentinel true-colour composite.
      valley = valley * vec3(.84, 1.12, 1.31) + vec3(.014, .016, .025);
      vec3 field = texture2D(apronMap, apronUV).rgb;
      vec3 terrain = mix(wide, valley, coverage(localUV));
      terrain = mix(terrain, desert * .71, coverage(edwardsUV));
      terrain = mix(terrain, field, coverage(apronUV));
      // Add sub-pixel surface variation below the resolution of each
      // image. Reduce contrast over water and on the airfield itself.
      float rock = texture2D(grain, land / 13060.).r - .5;
      rock += .78 * (texture2D(grain, land / 2480.).r - .5);
      rock += .61 * (texture2D(grain, land / 391.).r - .5);
      float fine = texture2D(grain, land / 51.).r - .5;
      fine += .69 * (texture2D(grain, land / 8.7).r - .5);
      float detail = smoothstep(.015, .14, terrain.r) * (1. - .75 * coverage(apronUV));
      diffuseColor.rgb *= terrain * (1. + .56 * detail * rock + .36 * fine);
    `);
  };
  return ground;
}

export function createSR71Terrain() {
  const group = new T.Group();
  const field = bealeAirfield();
  field.quaternion.copy(runway);
  group.add(field);
  const textures = new T.TextureLoader();
  const assets = ["california", "local", "apron", "edwards"].map(name =>
    textures.loadAsync(`/sr71/${name}.webp`));
  const relief = new T.FileLoader().setResponseType("arraybuffer")
    .loadAsync("/sr71/relief.bin").then(terrainGrids);
  const ready = Promise.all([relief, ...assets]).then(([grids, ...maps]) => {
    const ground = terrainMaterial(maps);
    for (const grid of grids) {
      const land = new T.Mesh(grid, ground);
      land.receiveShadow = true;
      group.add(land);
    }
  });
  return {
    group, ready,
    update(f) {
      placeTerrain(group, f);
      field.visible = group.position.length() < 27000;
    },
  };
}

// Start the imagery and DEM while the mission card is open. A direct
// search launch and a restart share the same loaded meshes.
let landscape;
export function prepareSR71Terrain() {
  if (!landscape) {
    landscape = createSR71Terrain();
    landscape.ready.catch(error => console.warn("Blackbird terrain unavailable", error));
  }
  return landscape;
}
