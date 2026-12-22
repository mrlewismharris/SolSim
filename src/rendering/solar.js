import { approachBody, orbitAngles, pairOrbit } from "../camera/view-flight.js";
import * as T from "three";
import { GeoVector, RotateVector, RotationAxis } from "astronomy-engine";
import { ImprovedNoise } from "three/addons/math/ImprovedNoise.js";
import { surfaceFrame } from "./surface.js";
import moons from "../../data/moons.json";
import { radii } from "./planets.js";
import { orbiterByName, orbitalElements } from "../spacecraft/orbiters.js";
import { orbiterModel } from "../spacecraft/orbiter-model.js";

const V = T.Vector3,
  Y = new V(0, 1, 0),
  X = new V(1, 0, 0);
const rad = Math.PI / 180,
  tau = 2 * Math.PI;
const sizes = { Sun: 695700, Earth: 6371, Moon: 1737.4, ...radii, Pluto: 1188 };
const scene = new T.Scene();
scene.add(new T.AmbientLight(0xcad9ff, 0.22));
const loader = new T.TextureLoader(),
  sphere = new T.SphereGeometry(1, 128, 80);
const textures = new Map(),
  models = new Map();
const highResolution = new Set([
  "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Sun", "Moon",
]);
let detail;

// Keep the 2K map visible through loading and on failure. Only the current
// subject owns a large texture, even when a flight is interrupted.
export function updatePlanetDetail(name, projectedRadius) {
  if (detail && name !== detail.mesh.name) {
    detail.controller.abort();
    detail.mesh.material.map = detail.base;
    detail.texture?.dispose();
    detail.texture?.image.close();
    detail = null;
  }
  if (detail || !highResolution.has(name) || 2 * Math.PI * projectedRadius < 2048) return;
  const mesh = models.get(name);
  if (!mesh?.visible) return;
  detail = { mesh, base: mesh.material.map, controller: new AbortController() };
  loadDetail(detail);
}

async function loadDetail(request) {
  const { mesh, controller } = request;
  try {
    const response = await fetch("/planets/detail/" + mesh.name.toLowerCase() + ".jpg", {
      signal: controller.signal,
    });
    if (!response.ok) throw Error(response.status);
    const image = await createImageBitmap(await response.blob(), {
      imageOrientation: "flipY",
      colorSpaceConversion: "none",
    });
    if (request !== detail) {
      image.close();
      return;
    }
    const map = new T.Texture(image);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = T.RepeatWrapping;
    map.anisotropy = 4;
    map.needsUpdate = true;
    request.texture = mesh.material.map = map;
  } catch (error) {
    if (!controller.signal.aborted) console.warn("Using base map for " + mesh.name, error);
  }
}
const colors = {
  Io: 0xffcf65,
  Europa: 0xffe2bf,
  Titan: 0xffac44,
  Triton: 0xffcece,
  Enceladus: 0xeeffff,
  Pluto: 0xe7b89d,
  Ganymede: 0xbda58b,
  Callisto: 0x998579,
};
function texture(path) {
  if (!textures.has(path)) {
    const map = loader.load(path);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = T.RepeatWrapping;
    textures.set(path, map);
  }
  return textures.get(path);
}
// Generate repeatable albedo and relief without implying surveyed surface detail.
// Only retain a high-resolution procedural mesh for the current subject.
let terrainName, terrain;
function surface(name) {
  if (terrainName === name) return terrain;
  if (terrain) {
    models.get(terrainName).geometry = sphere;
    models.get(terrainName).material.vertexColors = false;
    models.get(terrainName).material.needsUpdate = true;
    terrain.dispose();
  }
  terrainName = name;
  terrain = new T.SphereGeometry(1, 256, 160);
  const pos = terrain.attributes.position,
    hues = [];
  const noise = new ImprovedNoise();
  const seed =
    [...name].reduce((v, c) => (v * 31 + c.charCodeAt(0)) % 65521, 0) / 257;
  const small = radius(name) < 150;
  const relief = small ? 0.14 : 0.002;
  for (let j = 0; j < pos.count; j++) {
    const x = pos.getX(j),
      y = pos.getY(j),
      z = pos.getZ(j);
    const sample = (f) => noise.noise(seed + x * f, y * f, z * f);
    const h =
      sample(2) + 0.52 * sample(5) + 0.25 * sample(14) + 0.1 * sample(38);
    const r = 1 + relief * h;
    pos.setXYZ(j, x * r, y * r, z * r);
    const albedo = T.MathUtils.clamp(
      0.62 + h * 0.55 + sample(85) * 0.15,
      0.12,
      1,
    );
    if (name === "Io") hues.push(albedo, albedo ** 2, albedo ** 3);
    else if (name === "Europa" && Math.abs(sample(6)) < 0.03)
      hues.push(0.5, 0.32, 0.21);
    else hues.push(albedo, albedo, albedo);
  }
  terrain.setAttribute("color", new T.Float32BufferAttribute(hues, 3));
  terrain.computeVertexNormals();
  return terrain;
}
function model(name, sky) {
  if (models.has(name)) return models.get(name);
  if (orbiterByName.has(name)) {
    const mesh = orbiterModel(name);
    mesh.name = name;
    models.set(name, mesh);
    scene.add(mesh);
    return mesh;
  }
  const map =
    name === "Earth"
      ? sky.dayMap.value.clone()
      : moons[name] || name === "Pluto"
        ? null
        : name === "Moon"
          ? texture("/2k_moon.jpg")
          : texture("/planets/" + name.toLowerCase() + ".webp");
  if (map) map.colorSpace = T.SRGBColorSpace;
  const material =
    name === "Sun"
      ? new T.MeshBasicMaterial({ map })
      : new T.MeshLambertMaterial({ map, color: colors[name] ?? 0xffffff });
  const mesh = new T.Mesh(sphere, material);
  mesh.name = name;
  if (name !== "Sun") {
    // Each body needs parallel sunlight from its own position. A point light
    // in the rendered scene would be distorted by the depth compression.
    const sunlight = new V();
    const iceGiant = name === "Uranus" || name === "Neptune";
    if (iceGiant) material.defines = { ICE_GIANT: 1 };
    mesh.userData.sunlight = sunlight;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.sunlight = { value: sunlight };
      if (iceGiant) {
        // These worlds have 2K maps. Fade in illustrative fine cloud bands
        // as their texels grow, using the same filtered noise as Earth.
        shader.uniforms.bandNoise = sky.detailNoise;
        shader.fragmentShader = "uniform highp sampler3D bandNoise;\n" +
          shader.fragmentShader.replace("#include <map_fragment>", `
          #include <map_fragment>
          float lat = (vMapUv.y - .5) * PI;
          float lon = vMapUv.x * 2. * PI;
          vec3 globe = vec3(cos(lon)*cos(lat), sin(lat), sin(lon)*cos(lat));
          float fine = 1. - smoothstep(.0007, .003, length(fwidth(globe)));
          float shear = texture(bandNoise, globe * vec3(.22, 2., .22)).r - .5;
          vec3 band = globe * vec3(.7, 13., .7);
          band.y += .015 * shear;
          float wisps = texture(bandNoise, band).r - .5;
          float grain = texture(bandNoise, band * vec3(7., 3., 7.)).r - .5;
          diffuseColor.rgb *= 1. + fine * (.12 * wisps + .06 * grain);
          `);
      }
      shader.fragmentShader =
        "uniform vec3 sunlight;\n" +
        shader.fragmentShader.replace(
          "#include <lights_fragment_begin>",
          `#include <lights_fragment_begin>
         directLight.direction = mat3(viewMatrix) * sunlight;
         directLight.color = vec3(3.0, 2.84, 2.57);
         directLight.visible = true;
         RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);`,
        );
    };
  }
  if (name === "Saturn") {
    const ring = new T.RingGeometry(1.12, 2.4, 192);
    const pos = ring.attributes.position;
    for (let i = 0; i < pos.count; i++)
      ring.attributes.uv.setXY(
        i,
        (Math.hypot(pos.getX(i), pos.getY(i)) - 1.12) / 1.28,
        0.5,
      );
    const band = new T.Mesh(
      ring,
      new T.MeshBasicMaterial({
        map: texture("/planets/ring.png"),
        side: T.DoubleSide,
        transparent: true,
      }),
    );
    band.rotation.x = Math.PI / 2;
    mesh.add(band);
  }
  models.set(name, mesh);
  scene.add(mesh);
  return mesh;
}

// JPL mean elements. Distances are km, epoch and period are in days from J2000.
// Solve Kepler's equation in the satellite's reference plane, then rotate to EQJ.
function moonOffset(row, days, axis) {
  const [, , epoch, a, e, w, m, i, node, period, frame, ra, dec] = row;
  const mean = m * rad + tau * (((days - epoch) / period) % 1);
  let E = mean;
  for (let k = 0; k < 8; k++)
    E -= (E - e * Math.sin(E) - mean) / (1 - e * Math.cos(E));
  const v = new V(
    a * (Math.cos(E) - e),
    0,
    -a * Math.sqrt(1 - e * e) * Math.sin(E),
  )
    .applyAxisAngle(Y, w * rad)
    .applyAxisAngle(X, i * rad)
    .applyAxisAngle(Y, node * rad);
  if (frame === "ecliptic") return v.applyAxisAngle(X, 23.43928 * rad);
  const pole =
    frame === "Laplace"
      ? new V().setFromSphericalCoords(1, (90 - dec) * rad, (90 + ra) * rad)
      : axis;
  const east = new V().crossVectors(Y, pole).normalize();
  return v.applyMatrix4(
    new T.Matrix4().makeBasis(east, pole, east.clone().cross(pole)),
  );
}
const positions = {},
  axes = {},
  spin = {};
let last = -Infinity,
  family;
function update(date, parent, extra) {
  if (parent + "|" + extra === family && Math.abs(+date - last) < 250) return;
  last = +date;
  family = parent + "|" + extra;
  const days = +date / 86400000 - 10957.5;
  for (const name of Object.keys(sizes)) {
    const p = name === "Earth" ? new V() : GeoVector(name, date, true);
    positions[name] = new V(p.x, p.z, -p.y).multiplyScalar(149597871);
    const { north, spin: angle } = RotationAxis(name, date);
    axes[name] = new V(north.x, north.z, -north.y);
    spin[name] = angle * rad;
  }
  for (const [name, row] of Object.entries(moons)) {
    if (row[0] !== parent && name !== extra) continue;
    const offset = moonOffset(row, days, axes[parent]);
    positions[name] = offset.clone().add(positions[parent]);
    axes[name] = axes[parent];
    spin[name] = tau * (((days - row[2]) / row[9]) % 1);
  }
}
function radius(name) {
  return sizes[name] ?? orbiterByName.get(name)?.radius ?? moons[name][1] ?? 2;
}

// Keep the observer and targeting vectors in the same Earth-fixed frame as stars.
export function solarFrame(date, rotation, sidereal, view, camera, sky) {
  const selection = document.getElementById("object").selectedOptions[0];
  const landmark = selection?.surfaceSite;
  const extra = landmark?.world ?? selection?.value;
  const name = view.body ?? "Earth",
    craft = orbiterByName.get(name),
    parent = craft?.parent ?? moons[name]?.[0] ?? name;
  update(date, parent, extra);
  if (craft) {
    const elements = orbitalElements(craft, radius(parent));
    positions[name] = moonOffset(elements, +date / 86400000 - 10957.5, axes[parent])
      .add(positions[parent]);
  }
  function fixed(v) {
    const p = RotateVector(rotation, { x: v.x, y: -v.z, z: v.y });
    return new V(p.x, p.z, -p.y).applyAxisAngle(Y, -sidereal);
  }
  // IAU prime meridians rotate from the ascending node on the J2000 equator.
  function orientation(key) {
    if (key === "Earth") return new T.Quaternion();
    const pole = axes[key];
    const node = new V().crossVectors(Y, pole).normalize();
    const x = fixed(node.applyAxisAngle(pole, spin[key]));
    const y = fixed(pole);
    return new T.Quaternion().setFromRotationMatrix(
      new T.Matrix4().makeBasis(x, y, x.clone().cross(y)),
    );
  }
  const site =
    view.body && view.mode === "ground"
      ? surfaceFrame(view, orientation(name), radius(name))
      : null;
  const up = craft
    ? fixed(positions[name].clone().sub(positions[parent])).normalize()
    : site?.up ?? fixed(axes[name]);
  const towardSun = fixed(
    positions.Sun.clone().sub(positions[name]),
  ).normalize();
  const north =
    site?.north ??
    (name === "Sun" ? X.clone() : towardSun.clone())
      .projectOnPlane(up)
      .normalize();
  const side = site?.side ?? north.clone().cross(up);
  const pitch = view.pitch - (site ? 85 * (view.departure?.remaining ?? 0) : 0);
  const look = north
    .clone()
    .multiplyScalar(Math.cos(view.yaw * rad))
    .addScaledVector(side, Math.sin(view.yaw * rad))
    .multiplyScalar(Math.cos(pitch * rad))
    .addScaledVector(up, Math.sin(pitch * rad));
  const range =
    radius(name) *
    (name === "Saturn" ? 7.6 : 3.55) *
    Math.max(1, 1 / camera.aspect);
  const offset =
    site?.offset ??
    (view.mode === "third" ? look.clone() : north.clone()).multiplyScalar(
      range,
    );
  if (view.body) {
    const center = fixed(positions[name]);
    if (view.orbitSite) {
      const [, lat, lon] = view.orbitSite;
      offset.setFromSphericalCoords(range, (90 - lat) * rad, (90 + lon) * rad)
        .applyQuaternion(orientation(name));
    } else if (view.pair) {
      let nearby = view.pair.nearby;
      if (landmark && extra === name) {
        const [, lat, lon] = landmark.site;
        nearby = new V().setFromSphericalCoords(1, (90 - lat) * rad, (90 + lon) * rad)
          .applyQuaternion(orientation(name));
      }
      const direction = nearby ?? (positions[extra] && extra !== name
        ? fixed(positions[extra].clone().sub(positions[name])).normalize()
        : view.pair.target);
      if (direction) pairOrbit(view.pair, offset, direction, up, north, !!nearby);
    }
    if (view.departure && !site) approachBody(offset, center, view.departure);
    if (view.orbitSite || view.pair)
      orbitAngles(view, offset.clone().normalize(), up, north, side);
    sky.eye.value.copy(center).add(offset);
    camera.up.copy(up);
    camera.lookAt(
      view.mode === "third" ? offset.clone().normalize().negate() : look,
    );
  } else offset.copy(sky.eye.value);
  for (const mesh of models.values()) mesh.visible = false;
  const bodies = {};
  for (const key of Object.keys(positions)) {
    if (orbiterByName.has(key) && key !== name) continue;
    if (!view.body && key !== extra) continue;
    if (moons[key] && moons[key][0] !== parent && key !== extra) continue;
    const dir = fixed(positions[key].clone().sub(positions[name])).sub(offset);
    const distance = dir.length(),
      size = radius(key) / distance;
    dir.normalize();
    bodies[key] = { dir, radius: size, distance };
    if (landmark && key === extra) {
      const [, lat, lon] = landmark.site;
      const point = new V()
        .setFromSphericalCoords(radius(key), (90 - lat) * rad, (90 + lon) * rad)
        .applyQuaternion(orientation(key));
      sky.siteTarget = {
        dir: point.addScaledVector(dir, distance).normalize(),
        radius: size,
      };
      if (!view.body) continue;
    }
    // Earth and its Sun and Moon discs are composited by the ISS sky shader.
    if (view.body === "Earth" && ["Earth", "Sun", "Moon"].includes(key)) continue;
    if (site && key === name) continue;
    if (size * innerHeight * view.zoom < 0.25 && moons[key]) continue;
    const mesh = model(key, sky);
    if (
      key === name &&
      (moons[key] || key === "Pluto") &&
      mesh.geometry === sphere
    ) {
      mesh.geometry = surface(key);
      mesh.material.vertexColors = true;
      mesh.material.needsUpdate = true;
    }
    mesh.visible = true;
    if (key !== "Sun") {
      mesh.userData.sunlight
        .copy(fixed(positions.Sun.clone().sub(positions[key])))
        .normalize();
    }
    // Compress large distances for depth precision while preserving angular size.
    const depth = view.body ? 100 * Math.min(1e4, distance / range) : 40;
    mesh.position.copy(dir).multiplyScalar(depth);
    mesh.scale.setScalar(depth * size);
    if (craft && key === name) {
      mesh.quaternion.setFromRotationMatrix(
        new T.Matrix4().makeBasis(side.clone().negate(), up, north),
      );
      if (craft.wideOrbit) mesh.rotateX(-50 * rad);
      continue;
    }
    if (radius(key) < 150) mesh.scale.multiply(new V(1.16, 0.86, 1));
    mesh.scale.y *=
      { Jupiter: 0.935, Saturn: 0.902, Neptune: 0.983, Uranus: 0.977 }[key] ??
      1;
    if (key === "Earth") mesh.quaternion.identity();
    else mesh.quaternion.copy(orientation(key));
    if (key === name) bodies[key].orientation = mesh.quaternion;
  }
  if (!view.body) {
    sky.extraBody = bodies[extra];
    return;
  }
  sky.surfaceUp = site?.up;
  sky.bodies = bodies;
  sky.sun.value.copy(bodies.Sun.dir);
  sky.moon.value.copy(bodies.Moon.dir);
  sky.moonRadius.value = bodies.Moon.radius;
  return { up, north, side };
}
export function renderSolar(renderer, camera) {
  renderer.render(scene, camera);
}
