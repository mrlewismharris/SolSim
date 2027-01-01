import { cinematicCapture, directCamera, target } from "./cinematic-frame.js";
import { approachBody, orbitAngles, pairOrbit } from "../camera/view-flight.js";
import * as T from "three";
import { GeoVector, RotateVector, RotationAxis } from "astronomy-engine";
import { plutoFromEarth } from "./pluto.mjs";
import { ImprovedNoise } from "three/addons/math/ImprovedNoise.js";
import { auroraShell } from "./planet-aurora.js";
import { MoonShadow } from "./rayleigh.js";
import rayleighShader from "../shaders/rayleigh.glsl?raw";
import eclipseShader from "../shaders/eclipse.glsl?raw";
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
const mappedMoons = new Set([
  "Io", "Europa", "Ganymede", "Callisto",
  "Mimas", "Enceladus", "Tethys", "Dione", "Rhea", "Titan", "Iapetus",
]);
// These NASA model maps already have their full resolution.
const modelMaps = new Set(["Charon", "Triton", "Ariel", "Miranda"]);
const highResolution = new Set([
  ...mappedMoons,
  "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Sun", "Moon",
]);
let detail;

// Keep the preview visible through loading and on failure. Only the current
// subject owns a large texture, even when a flight is interrupted.
export function updatePlanetDetail(name, projectedRadius) {
  if (detail && name !== detail.mesh.name) {
    detail.controller.abort();
    detail.mesh.material.map = detail.base;
    detail.texture?.dispose();
    detail.texture?.image.close();
    detail = null;
  }
  const previewWidth = mappedMoons.has(name) ? 512 : 2048;
  if (detail || !highResolution.has(name) || 2 * Math.PI * projectedRadius < previewWidth) return;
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
export function texture(path) {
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
  terrain = generatedSurface(name, 256, 160);
  return terrain;
}
function generatedSurface(name, width, height) {
  const terrain = new T.SphereGeometry(1, width, height);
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
    hues.push(albedo, albedo, albedo);
  }
  terrain.setAttribute("color", new T.Float32BufferAttribute(hues, 3));
  terrain.computeVertexNormals();
  return terrain;
}
function usesGeneratedSurface(name) {
  return moons[name] && !mappedMoons.has(name) && !modelMaps.has(name);
}
function model(name, sky) {
  if (models.has(name)) return models.get(name);
  if (orbiterByName.has(name)) {
    const mesh = orbiterModel(orbiterByName.get(name));
    mesh.name = name;
    models.set(name, mesh);
    scene.add(mesh);
    return mesh;
  }
  const map =
    name === "Earth"
      ? sky.dayMap.value.clone()
      : usesGeneratedSurface(name)
        ? null
        : name === "Moon"
          ? texture("/2k_moon.jpg")
          : texture("/planets/" + name.toLowerCase() + ".webp");
  if (map) map.colorSpace = T.SRGBColorSpace;
  const material =
    name === "Sun"
      ? new T.MeshBasicMaterial({ map })
      : new T.MeshLambertMaterial({ map });
  const mesh = new T.Mesh(sphere, material);
  mesh.name = name;
  if (name !== "Sun") {
    // Each body needs parallel sunlight from its own position. A point light
    // in the rendered scene would be distorted by the depth compression.
    const sunlight = new V();
    const iceGiant = name === "Uranus" || name === "Neptune";
    if (iceGiant) material.defines = { ICE_GIANT: 1 };
    const host = name === "Moon" ? "Earth" : moons[name]?.[0];
    if (host) {
      material.defines = { LUNAR_ECLIPSE: 1 };
      mesh.userData.host = host;
      mesh.userData.eclipse = new MoonShadow();
    }
    mesh.userData.sunlight = sunlight;
    mesh.userData.aurora = auroraShell(mesh, sky);
    material.onBeforeCompile = (shader) => {
      shader.uniforms.sunlight = { value: sunlight };
      if (host) {
        shader.uniforms.eclipse = { value: mesh.userData.eclipse };
        shader.fragmentShader = rayleighShader + eclipseShader +
          shader.fragmentShader.replace("#include <colorspace_fragment>", `
          #include <colorspace_fragment>
          vec3 outward = transformNormalByInverseViewMatrix(normal, viewMatrix);
          gl_FragColor.rgb *= eclipseLight(outward, sunlight);
          `);
      }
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
function orbitalVector(row, days, anomaly, velocity) {
  const [, , epoch, a, e, w, m, i, node, period] = row;
  const mean = T.MathUtils.euclideanModulo(m * rad + tau * (((days - epoch) / period) % 1), tau);
  // Starting at pi prevents Newton steps from overshooting near Juno's periapsis.
  let E = anomaly ?? (e > 0.8 ? Math.PI : mean);
  if (anomaly == null)
    for (let k = 0; k < 14; k++) {
      const delta = (E - e * Math.sin(E) - mean) / (1 - e * Math.cos(E));
      E -= delta;
      if (Math.abs(delta) < 1e-12) break;
    }
  const b = a * Math.sqrt(1 - e * e);
  function orient(v) {
    return v.applyAxisAngle(Y, w * rad)
      .applyAxisAngle(X, i * rad)
      .applyAxisAngle(Y, node * rad);
  }
  if (velocity) {
    const rate = tau / (period * 86400 * (1 - e * Math.cos(E)));
    orient(velocity.set(-a * Math.sin(E), 0, -b * Math.cos(E)).multiplyScalar(rate));
  }
  return orient(new V(a * (Math.cos(E) - e), 0, -b * Math.sin(E)));
}
function moonOffset(row, days, axis, anomaly) {
  const v = orbitalVector(row, days, anomaly);
  const [, , , , , , , , , , frame, ra, dec] = row;
  if (frame === "ecliptic") return v.applyAxisAngle(X, 23.43928 * rad);
  const pole =
    frame === "Laplace"
      ? new V().setFromSphericalCoords(1, (90 - dec) * rad, (90 + ra) * rad)
      : axis;
  return toEquatorial(v, pole);
}
function toEquatorial(v, pole) {
  const east = new V().crossVectors(Y, pole).normalize();
  return v.applyMatrix4(
    new T.Matrix4().makeBasis(east, pole, east.clone().cross(pole)),
  );
}
// The readout, both ground tracks and the camera share the same orbit.
// Longitude is measured from the rotating parent's prime meridian.
export function orbiterState(date, craft) {
  const bodyRadius = radius(craft.parent);
  const row = orbitalElements(craft, bodyRadius);
  const velocity = new V();
  const position = orbitalVector(row, +date / 86400000 - 10957.5, null, velocity);
  const distance = position.length();
  const angle = RotationAxis(craft.parent, date).spin * rad;
  const lon = Math.atan2(-position.z, position.x) - angle;
  const geo = {
    latitude: Math.asin(T.MathUtils.clamp(position.y / distance, -1, 1)),
    longitude: T.MathUtils.euclideanModulo(lon + Math.PI, tau) - Math.PI,
    height: distance - bodyRadius,
  };
  return { pos: { position, velocity, bodyRadius }, geo, period: row[9] * 86400000 };
}
const positions = {},
  axes = {},
  spin = {};
let last = -Infinity,
  family;
function update(date, parent, extra, exact) {
  if (parent + "|" + extra === family && (exact ? +date === last : Math.abs(+date - last) < 250)) return;
  last = +date;
  family = parent + "|" + extra;
  const days = +date / 86400000 - 10957.5;
  for (const name of Object.keys(sizes)) {
    const p = name === "Earth" ? new V() : name === "Pluto" ? plutoFromEarth(date) : GeoVector(name, date, true);
    positions[name] = new V(p.x, p.z, -p.y).multiplyScalar(149597871);
    const { north, spin: angle } = RotationAxis(name, date);
    axes[name] = new V(north.x, north.z, -north.y);
    spin[name] = angle * rad;
  }
  for (const [name, row] of Object.entries(moons)) {
    if (row[0] !== parent && name !== extra) continue;
    const host = row[0];
    const offset = moonOffset(row, days, axes[host]);
    positions[name] = offset.add(positions[host]);
    axes[name] = axes[host];
    spin[name] = tau * (((days - row[2]) / row[9]) % 1);
  }
}
function radius(name) {
  return sizes[name] ?? orbiterByName.get(name)?.radius ?? moons[name][1] ?? 2;
}

// Keep the observer and targeting vectors in the same Earth-fixed frame as stars.
export function solarFrame(date, rotation, sidereal, view, camera, sky, pos) {
  const selection = document.getElementById("object").selectedOptions[0];
  const landmark = selection?.surfaceSite;
  const extra = landmark?.world ?? selection?.value;
  const name = view.body ?? "Earth",
    craft = orbiterByName.get(name),
    parent = craft?.parent ?? moons[name]?.[0] ?? name;
  const capture = view.body && cinematicCapture(view);
  update(date, parent, extra, view.cinematic || capture?.director);
  const height = view.cinematic ? sky.viewportHeight.value : innerHeight;
  const onboard = craft && view.mode !== "third";
  const radial = craft && toEquatorial(pos.position.clone(), axes[parent]);
  if (craft) positions[name] = radial.clone().add(positions[parent]);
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
      ? surfaceFrame(view, orientation(name), radius(name), sky)
      : null;
  const up = craft
    ? fixed(radial).normalize()
    : site?.up ?? fixed(axes[name]);
  const towardSun = fixed(
    positions.Sun.clone().sub(positions[name]),
  ).normalize();
  const reference = onboard ? fixed(toEquatorial(pos.velocity.clone(), axes[parent]))
    : name === "Sun" ? X.clone() : towardSun;
  const north = site?.north ?? reference.projectOnPlane(up).normalize();
  const side = site?.side ?? north.clone().cross(up);
  const pitch = view.pitch - (site ? 85 * (view.departure?.remaining ?? 0) : 0);
  const look = north
    .clone()
    .multiplyScalar(Math.cos(view.yaw * rad))
    .addScaledVector(side, Math.sin(view.yaw * rad))
    .multiplyScalar(Math.cos(pitch * rad))
    .addScaledVector(up, Math.sin(pitch * rad));
  // The long antenna booms on Mars Express and Cassini extend well
  // beyond the spacecraft bus and would dominate a full-bounds fit.
  const framing = craft ? ({ mex: 1.5, cassini: 2.35 }[craft.asset] ?? 2.8)
    : name === "Saturn" ? 7.6 : 3.55;
  const range = view.orbitRange ??
    radius(name) *
    framing *
    Math.max(1, 1 / camera.aspect);
  const offset =
    site?.offset ??
    (view.mode === "third" ? look.clone() : north.clone()).multiplyScalar(
      range,
    );
  if (onboard) offset.set(0, 0, 0);
  if (view.body) {
    const center = fixed(positions[name]);
    const pair = view.pair;
    if (pair?.orbit) {
      const orbit = pair.orbit;
      orbit.radius = radius(name);
      if (orbit.craft) {
        const row = orbitalElements(orbit.craft, orbit.radius);
        orbit.position = fixed(moonOffset(row, +date / 86400000 - 10957.5, axes[name]));
        // Project the orbital axes once. Uniform eccentric anomaly resolves
        // even the tight periapsis of Juno without solving Kepler per vertex.
        const e = row[4];
        const major = fixed(moonOffset(row, 0, axes[name], 0)).divideScalar(1 - e);
        const minor = fixed(moonOffset(row, 0, axes[name], Math.PI / 2)).addScaledVector(major, e);
        orbit.normal = major.clone().cross(minor).normalize();
        orbit.path = () => Array.from({ length: 256 }, (_, i) => {
          const angle = i * tau / 256;
          return major.clone().multiplyScalar(Math.cos(angle) - e).addScaledVector(minor, Math.sin(angle));
        });
      }
      pair.from ??= offset.clone().normalize();
      pair.startRange ??= range;
      // Look slightly across the orbital plane so the arc has a visible
      // curve. Keep the satellite on the near side even at high apoapsis.
      const fit = Math.max(orbit.radius * (name === "Saturn" ? 7.6 : 3.55),
        orbit.position.length() * 2.55) * Math.max(1, 1 / camera.aspect);
      const direction = orbit.position.clone().normalize().addScaledVector(orbit.normal, -.46).normalize();
      const arc = new T.Quaternion().setFromUnitVectors(pair.from, direction);
      offset.copy(pair.from).applyQuaternion(new T.Quaternion().slerp(arc, pair.progress));
      offset.multiplyScalar(T.MathUtils.lerp(pair.startRange, fit, pair.progress));
      orbit.eye = offset;
      if (name !== "Earth") view.orbitRange = offset.length();
    } else if (view.orbitSite && !craft) {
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
    if (onboard && view.mode === "bird") {
      camera.up.copy(north);
      camera.lookAt(up.clone().negate());
      camera.rotateZ(view.yaw * rad);
    } else {
      if (onboard && view.mode === "horizon") {
        const ratio = radius(parent) / radial.length();
        look.multiplyScalar(ratio).addScaledVector(up, -Math.sqrt(1 - ratio * ratio));
      }
      camera.up.copy(up);
      camera.lookAt(view.mode === "third" ? offset.clone().normalize().negate() : look);
    }
  } else offset.copy(sky.eye.value);
  for (const mesh of models.values()) mesh.visible = false;
  const bodies = {};
  function visible(key) {
    return !(onboard && key === name) && (!orbiterByName.has(key) || key === name)
      && (view.body || key === extra) && (!moons[key] || moons[key][0] === parent || key === extra);
  }
  const keys = Object.keys(positions).filter(visible);
  function craftAttitude() {
    const q = new T.Quaternion().setFromRotationMatrix(
      new T.Matrix4().makeBasis(side.clone().negate(), up, north),
    );
    if (craft.wideOrbit) q.multiply(new T.Quaternion().setFromAxisAngle(X, -50 * rad));
    return q;
  }
  let pose, lens, sample;
  if (capture?.director) {
    // A still camera near Mars stays with Mars. Remove the observer's
    // sidereal turn while retaining the body's own axial rotation.
    const origin = positions[craft?.parent ?? name];
    const axes = new T.Quaternion().setFromAxisAngle(Y, name === "Earth" ? 0 : sidereal);
    const relative = key => fixed(positions[key].clone().sub(origin));
    const ordered = [name, ...keys.filter(key => key !== name)];
    const targets = new Map(ordered.map(key => {
      const q = craft && key === name ? craftAttitude() : orientation(key);
      return [key, target(relative(key).applyQuaternion(axes).multiplyScalar(1000),
        q.premultiply(axes), radius(key) * 1000)];
    }));
    const centre = relative(name);
    const rotation = axes.clone().multiply(camera.quaternion);
    if (view.thirdRotation && view.mode === "third" && !view.pair) rotation.multiply(view.thirdRotation);
    if (!(view.mode === "ground" && view.lock))
      rotation.multiply(new T.Quaternion().setFromAxisAngle(Y, view.turn * rad));
    sample = {
      targets, modelRotation: axes, modelOrigin: new V(),
      position: offset.clone().add(centre).applyQuaternion(axes).multiplyScalar(1000),
      rotation, fov: camera.fov,
    };
    pose = directCamera(capture, camera, sample);
    if (pose) {
      offset.copy(pose.position).multiplyScalar(.001).applyQuaternion(axes.clone().invert()).sub(centre);
      sky.eye.value.copy(fixed(positions[name])).add(offset);
    }
  }
  // A placed shot can be beside a different moon or planet. Keep that
  // surface clear of the near plane even when the original subject is far.
  let depthScale = range;
  if (pose) {
    let nearest = Infinity;
    for (const body of sample.targets.values()) {
      const distance = body.position.distanceTo(pose.position);
      nearest = Math.min(nearest, distance, 25 * Math.abs(distance - body.radius));
    }
    depthScale = Math.max(1e-9, nearest * .001);
  }
  for (const key of keys) {
    const dir = fixed(positions[key].clone().sub(positions[name])).sub(offset);
    const distance = Math.max(1e-12, dir.length()),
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
    if (site && !pose && key === name) continue;
    if (size * height * view.zoom < 0.25 && moons[key]) continue;
    const mesh = model(key, sky);
    if (
      key === name &&
      usesGeneratedSurface(key) &&
      mesh.geometry === sphere
    ) {
      mesh.geometry = surface(key);
      mesh.material.vertexColors = true;
      mesh.material.needsUpdate = true;
    }
    mesh.visible = true;
    if (mesh.userData.aurora)
      mesh.userData.aurora.visible = sky.auroraEnabled.value && size * height * view.zoom > 4;
    if (key !== "Sun") {
      mesh.userData.sunlight
        .copy(fixed(positions.Sun.clone().sub(positions[key])))
        .normalize();
      const { host, eclipse } = mesh.userData;
      if (eclipse) {
        eclipse.penumbra = 0;
        if (sky.rayleighEnabled) {
          eclipse.update(
            fixed(positions[key].clone().sub(positions[host])),
            fixed(positions.Sun.clone().sub(positions[host])),
            radius(key), radius(host), host,
          );
        }
      }
    }
    // Compress large distances for depth precision while preserving angular size.
    const depth = view.body ? 100 * Math.min(1e4, distance / depthScale) : 40;
    mesh.position.copy(dir).multiplyScalar(depth);
    mesh.scale.setScalar(depth * size);
    if (sample) {
      // Uncompress surface picks against the actual model, including
      // spacecraft appendages and the flattened poles of gas giants.
      const body = sample.targets.get(key);
      body.model = mesh;
      body.modelScale = depth / (distance * 1000);
    }
    if (capture?.focusTarget === key)
      lens = { offset: mesh.position.clone(), radius: orbiterByName.has(key) ? 0 : mesh.scale.x };
    if (craft && key === name) {
      mesh.quaternion.copy(craftAttitude());
      if (craft.wideOrbit) {
        pos.top = new V(0, 1, 0).applyQuaternion(mesh.quaternion).applyQuaternion(orientation(parent).invert());
      }
      continue;
    }
    if (radius(key) < 150) mesh.scale.multiply(new V(1.16, 0.86, 1));
    mesh.scale.y *=
      { Jupiter: 0.935, Saturn: 0.902, Neptune: 0.983, Uranus: 0.977 }[key] ??
      1;
    if (key === "Earth") mesh.quaternion.identity();
    else mesh.quaternion.copy(orientation(key));
    if (key === name) bodies[key].orientation = mesh.quaternion;
    if (craft && key === parent) {
      bodies[key].orientation = mesh.quaternion;
      // The inset needs the original, north-up map even when the 3D view
      // has switched to a flipped high-resolution bitmap.
      bodies[key].image = (detail?.mesh === mesh ? detail.base : mesh.material.map)?.image;
    }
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
  return { up, north, side, pose, lens, sample, orbiter: craft && !onboard ? models.get(name) : null };
}
export function renderSolar(renderer, camera) {
  renderer.render(scene, camera);
  return scene;
}
