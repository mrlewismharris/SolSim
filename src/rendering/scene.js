import { alignOrbit, halfFovTangent, updateApproach } from "../camera/view-flight.js";
import moons from "../../data/moons.json";
import { createFalcon } from "../spacecraft/falcon.js";
import { renderSurface } from "./surface.js";
import { solarFrame, renderSolar, updatePlanetDetail } from "./solar.js";
import { fleet } from "../spacecraft/fleet.js";
import { streetTexture } from "../earth/city-lights.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import {
  GeoVector,
  Rotation_EQJ_EQD,
  RotateVector,
  SiderealTime,
} from "astronomy-engine";
import { updatePlanets, renderPlanets } from "./planets.js";
import { drawPatterns } from "./patterns.js";
import { isTracking, pointCamera } from "../camera/targets.js";
import { renderStars, updateStarFrame } from "./stars.js";
import { drawLabels } from "../ui/labels.js";
import { gstime } from "satellite.js";
import { detail, updateTiles } from "../earth/tiles.js";
import { renderFlare } from "./flare.js";
import { solarClearance, visibleSun } from "./sunlight.js";
import frag from "../shaders/earth.glsl?raw";
import { cloudUniforms, updateClouds } from "../earth/clouds.js";

const V = T.Vector3,
  rad = Math.PI / 180;
const world = (v) => new V(v.x, v.z, -v.y);
const renderer = new T.WebGLRenderer({
  canvas: document.querySelector("#space"),
  antialias: true,
  alpha: false,
});
renderer.autoClear = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
const camera = new T.PerspectiveCamera(46, 1, 0.1, 5000000);
const scene = new T.Scene(),
  bg = new T.Scene(),
  loader = new T.TextureLoader();
function texture(name, extension) {
  const tex = loader.load(
    "/" +
      name +
      (extension ?? (name.startsWith("8k_earth") ? ".avif" : ".jpg")),
  );
  tex.wrapS = T.RepeatWrapping;
  tex.anisotropy = 4;
  return { value: tex };
}
const uniforms = {
  ...cloudUniforms,
  viewportHeight: { value: 1 },
  ...detail,
  Sun: { value: new V() },
  Moon: { value: new V() },
  waterMap: texture("water", ".webp"),
  dayMap: texture("8k_earth_daymap"),
  streets: { value: streetTexture() },
  nightMap: texture("8k_earth_nightmap"),
  clouds: texture("8k_earth_clouds"),
  moonMap: texture("2k_moon"),
  sunMap: texture("planets/sun", ".webp"),
  moonRadius: { value: 0.00455 },
  clearSky: { value: false },
  cam: { value: camera.matrixWorld },
  inv: { value: camera.projectionMatrixInverse },
  eye: { value: new V() },
  sun: { value: new V() },
  moon: { value: new V() },
  ground: { value: false },
  launchSky: { value: 0 },
};
bg.add(
  new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      // Composite the Earth, sky glow and lunar disc over the star points.
      transparent: true,
      premultipliedAlpha: true,
      fragmentShader: frag,
      vertexShader:
        "varying vec2 screen;void main(){screen=position.xy;gl_Position=vec4(screen,0.,1.);}",
    }),
  ),
);
bg.children[0].frustumCulled = false;
const group = new T.Group();
const sunlight = new T.DirectionalLight();
const earthshine = new T.HemisphereLight(0xadcfff, 0x404b5d, 0);
scene.add(group, sunlight, earthshine);
sunlight.castShadow = true;
const shadow = sunlight.shadow;
shadow.autoUpdate = false;
shadow.mapSize.set(2048, 2048);
// Enclose the full station at any attitude. All distances here are metres.
Object.assign(shadow.camera, {
  left: -69,
  right: 69,
  bottom: -69,
  top: 69,
  near: 25,
  far: 175,
});
shadow.camera.updateProjectionMatrix();
shadow.bias = -0.00008;
shadow.normalBias = 0.045;
shadow.radius = 1.45;
const sunset = new T.Color(0xff8f49);
const daylight = new T.Color(0xfff7ed);
const lastShadowSun = new V();
const modelSun = new V();

function lightStation(up, sun, altitudeKm) {
  const incidence = up.dot(sun);
  const clearance = solarClearance(altitudeKm, incidence);
  const fraction = visibleSun(clearance);
  sunlight.position.copy(sun).multiplyScalar(100);
  sunlight.color
    .copy(sunset)
    .lerp(daylight, T.MathUtils.smoothstep(clearance, 0, 0.065));
  sunlight.intensity = 4.6 * fraction;
  // Earth-facing surfaces receive diffuse blue light from the lit planet.
  // Leave only a faint exposure floor in total eclipse.
  earthshine.position.copy(up).negate();
  earthshine.intensity =
    0.012 + 0.93 * T.MathUtils.smoothstep(incidence, -0.3, 0.88);

  // Camera drags and the flare visibility pass don't change the shadow map.
  // Compare directions in the station frame, which rotates with the orbit.
  modelSun.copy(sun).applyQuaternion(group.quaternion.clone().invert());
  if (
    group.children.length &&
    (!shadow.map ||
      (fraction > 0 && modelSun.distanceToSquared(lastShadowSun) > 1e-8))
  ) {
    shadow.needsUpdate = true;
    lastShadowSun.copy(modelSun);
  }
}
const updateFleet = fleet(group, shadow);
let station;
const loading = document.querySelector("#loading");
const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
const multisampled =
  renderer.getContext().getParameter(renderer.getContext().SAMPLES) > 1;
new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(
  "/station.glb",
  ({ scene: model }) => {
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      const m = o.material;
      // Override the truss's nearest-neighbour sampler, including between mip levels.
      if (m.map) {
        m.map.magFilter = T.LinearFilter;
        m.map.minFilter = T.LinearMipmapLinearFilter;
        m.map.generateMipmaps = true;
        m.map.anisotropy = anisotropy;
        m.map.needsUpdate = true;
      }
      o.material = new T.MeshStandardMaterial({
        map: m.map,
        side: T.DoubleSide,
        roughness: 0.64,
        metalness: 0.08,
        alphaTest: 0.22,
        alphaToCoverage: multisampled,
      });
    });
    shadow.needsUpdate = true;
    station = model;
    group.add(model);
    loading.remove();
  },
  undefined,
  () => {
    loading.remove();
    console.warn("Station unavailable, using generic spacecraft.");
  },
);
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  uniforms.viewportHeight.value = renderer.domElement.height;
  camera.aspect = innerWidth / innerHeight;
}
resize();
addEventListener("resize", resize);

let lastSky = -Infinity,
  equatorialRotation;
function sky(date) {
  if (Math.abs(+date - lastSky) < 2000) return;
  lastSky = +date;
  equatorialRotation = Rotation_EQJ_EQD(date);
  for (const body of ["Sun", "Moon"]) {
    const vec = RotateVector(equatorialRotation, GeoVector(body, date, true));
    uniforms[body].value.copy(world(vec).multiplyScalar(149597871));
  }
}
let launchDraw, launchMission;
export function pickFrame() {
  return { camera, group, sky: uniforms };
}
export const view = {
  mode: "third",
  yaw: 0,
  turn: 0,
  pitch: 0,
  zoom: 1,
  // Offset of the optical centre in half-viewport heights, positive up.
  offset: new T.Vector2(),
  lock: false,
  lat: 51.507,
  lon: -0.128,
};
export function reset() {
  view.departure = null;
  view.orbitSite = null;
  view.orbitPivot = null;
  view.thirdRotation = null;
  view.turn = 0;
  view.pitch = { third: 26, free: -20, ground: 9 }[view.mode] || 0;
  view.yaw = view.mode === "third" ? 32 : 0;
  view.zoom = 1;
  view.offset.set(0, 0);
}
const Y = new V(0, 1, 0);
export function render(date, pos, geo, rate, remote, profile) {
  if (view.pair) {
    const pair = view.pair;
    pair.progress = pair.duration
      ? T.MathUtils.smoothstep(performance.now() - pair.time, 0, pair.duration)
      : 1;
  }
  profile?.phase("Cloud updates");
  updateClouds(date);
  profile?.phase("Scene setup");
  const approach = updateApproach(view, isTracking());
  const { mode, yaw, lat, lon, lock } = view;
  const pitch =
    view.pitch - (mode === "ground" ? 85 * (approach?.remaining ?? 0) : 0);
  const theta = gstime(date);
  profile?.phase("Ephemeris");
  sky(date);
  profile?.phase("Camera & fleet");
  const sidereal = SiderealTime(date) * 15 * rad;
  function fixed(v) {
    return world(v).applyAxisAngle(Y, -theta);
  }
  const up = new V().setFromSphericalCoords(
      1,
      Math.PI / 2 - geo.latitude,
      Math.PI / 2 + geo.longitude,
    ),
    right = fixed(pos.velocity).cross(up).normalize();
  const forward = up.clone().cross(right);
  const point = up.clone().multiplyScalar(6371 + geo.height);
  const sun = uniforms.sun.value
    .copy(uniforms.Sun.value)
    .applyAxisAngle(Y, -sidereal)
    .sub(point)
    .normalize();
  uniforms.moon.value
    .copy(uniforms.Moon.value)
    .applyAxisAngle(Y, -sidereal)
    .sub(point)
    .normalize();
  uniforms.ground.value = mode === "ground";
  let vertical = up,
    north = forward,
    side = right;
  const ground = mode === "ground";
  uniforms.launchSky.value = pos.flight
    ? 1 - T.MathUtils.smoothstep(geo.height, 0.35, 5)
    : 0;
  if (ground) {
    vertical = new V().setFromSphericalCoords(
      1,
      (90 - lat) * rad,
      (90 + lon) * rad,
    );
    side = new V(-Math.sin(lon * rad), 0, -Math.cos(lon * rad));
    north = vertical.clone().cross(side);
  }
  const horizontal = north
    .clone()
    .multiplyScalar(Math.cos(yaw * rad))
    .addScaledVector(side, Math.sin(yaw * rad));
  const look = horizontal
    .multiplyScalar(Math.cos(pitch * rad))
    .addScaledVector(vertical, Math.sin(pitch * rad));
  camera.up.copy(vertical);
  camera.position.set(0, 0, 0);
  uniforms.eye.value.copy(point);
  group.position.set(0, 0, 0);
  const trackingRemote = !!remote && isTracking() && !view.pair;
  const spacecraft = trackingRemote ? remote.item : view.subject;
  group.userData.satellite = spacecraft?.tle ? spacecraft : null;
  updateFleet(group.userData.satellite, station, trackingRemote);
  group.visible = mode === "third" || ground;
  group.quaternion.setFromRotationMatrix(
    new T.Matrix4().makeBasis(forward, up, right),
  );
  const vehicle = trackingRemote ? remote.pos : pos;
  const flight = vehicle.flight;
  const launch = flight && !vehicle.absent;
  // Use the station's solar direction before ground mode changes the
  // observer for the sky and lens flare.
  if (group.visible && !trackingRemote) lightStation(up, sun, geo.height);
  let elevation;
  uniforms.bodies = null;
  const remoteUp = remote && new V().setFromSphericalCoords(
    1, Math.PI / 2 - remote.geo.latitude, Math.PI / 2 + remote.geo.longitude,
  );
  if (view.pair && view.body === "Earth" && remote) view.pair.nearby = remoteUp;
  if (view.body) {
    group.visible = false;
    const frame = solarFrame(
      date,
      equatorialRotation,
      sidereal,
      view,
      camera,
      uniforms,
    );
    vertical = frame.up;
    north = frame.north;
    side = frame.side;
    group.position.copy(point).sub(uniforms.eye.value).multiplyScalar(1000);
  } else if (mode === "third") {
    let range = 156;
    if (launch) {
      const { t, e, booster } = flight;
      range = booster
        ? 95
        : 156 -
          95 * T.MathUtils.smoothstep(t, e.split + 2, e.split + 19) -
          21 * T.MathUtils.smoothstep(t, e.deploy + 12, e.deploy + 60);
      look
        .addScaledVector(
          up,
          Math.max(
            0,
            (-0.26 - look.dot(up)) *
              (1 - T.MathUtils.smoothstep(flight.altitude, 0, 0.4)),
          ),
        )
        .normalize();
    }
    camera.position
      .copy(look)
      .multiplyScalar(
        range * Math.max(1, (launch ? 1.15 : 1.48) / camera.aspect),
      );
    if (approach)
      camera.position.multiplyScalar(
        Math.pow(launch ? 3 : 80, approach.remaining),
      );
    if (launch || approach)
      uniforms.eye.value.addScaledVector(camera.position, 0.001);
    camera.lookAt(0, 0, 0);
    camera.rotateZ(0.095);
  } else if (ground) {
    const height = approach?.remaining ?? 0;
    const site = vertical.clone().multiplyScalar(6371.002 + 450 * height ** 4);
    if (approach) {
      uniforms.ground.value = false;
      uniforms.launchSky.value = 1 - T.MathUtils.smoothstep(height, 0.18, 0.43);
    }
    uniforms.eye.value.copy(site);
    sun
      .copy(uniforms.Sun.value)
      .applyAxisAngle(Y, -sidereal)
      .sub(site)
      .normalize();
    group.position.copy(point).sub(site).multiplyScalar(1000);
    const dir = group.position.clone().normalize();
    elevation = Math.asin(T.MathUtils.clamp(dir.dot(vertical), -1, 1)) / rad;
    if (lock && elevation > 89.99) camera.up.copy(north);
    uniforms.moon.value
      .copy(uniforms.Moon.value)
      .applyAxisAngle(Y, -sidereal)
      .sub(site)
      .normalize();
    group.visible = elevation >= 0;
    camera.lookAt(lock ? dir : look);
  } else if (mode === "bird") {
    camera.up.copy(forward);
    camera.lookAt(up.clone().negate());
    camera.rotateZ(yaw * rad);
  } else {
    if (mode === "horizon")
      look
        .multiplyScalar(6371 / point.length())
        .addScaledVector(up, -Math.sqrt(1 - (6371 / point.length()) ** 2));
    camera.lookAt(look);
  }
  if (view.thirdRotation && mode === "third" && !view.pair)
    camera.quaternion.multiply(view.thirdRotation);
  if (!(ground && lock)) camera.rotateY(view.turn * rad);
  profile?.phase("Sky updates");
  updateStarFrame(date, equatorialRotation, sidereal);
  if (!view.body)
    updatePlanets(
      date,
      equatorialRotation,
      sidereal,
      uniforms.eye.value,
      uniforms.Sun.value,
    );
  if (!view.body)
    uniforms.moonRadius.value =
      1737.4 /
      uniforms.Moon.value
        .clone()
        .applyAxisAngle(Y, -sidereal)
        .sub(uniforms.eye.value)
        .length();
  profile?.phase("Tracking");
  if (remote) {
    const g = remote.geo;
    const localUp = remoteUp;
    const location = localUp.clone().multiplyScalar(6371 + g.height);
    const eye = uniforms.eye.value;
    const delta = (remote.delta = location.clone().sub(eye));
    // Test the finite observer-to-target segment, not an infinite sky ray.
    const nearest = T.MathUtils.clamp(-eye.dot(delta) / delta.lengthSq(), 0, 1);
    remote.hidden =
      eye.clone().addScaledVector(delta, nearest).length() < 6371 ||
      (ground && vertical.dot(delta) < 0);
    if (trackingRemote) {
      const across = fixed(remote.pos.velocity).cross(localUp).normalize();
      group.quaternion.setFromRotationMatrix(
        new T.Matrix4().makeBasis(
          localUp.clone().cross(across),
          localUp,
          across,
        ),
      );
      group.position.copy(delta).multiplyScalar(1000);
      lightStation(
        localUp,
        uniforms.Sun.value
          .clone()
          .applyAxisAngle(Y, -sidereal)
          .sub(location)
          .normalize(),
        g.height,
      );
      if (ground && !view.body)
        elevation =
          Math.asin(
            T.MathUtils.clamp(vertical.dot(delta) / delta.length(), -1, 1),
          ) / rad;
    }
  }
  uniforms.extraBody = null;
  uniforms.siteTarget = null;
  const requested = document.getElementById("object").value;
  if (
    !view.body &&
    (Object.hasOwn(moons, requested) ||
      requested === "Pluto" ||
      document.getElementById("object").selectedOptions[0]?.surfaceSite)
  ) {
    solarFrame(date, equatorialRotation, sidereal, view, camera, uniforms);
  }
  if (approach) camera.quaternion.slerp(approach.rotation, approach.turn);
  pointCamera(
    camera,
    view,
    vertical,
    north,
    side,
    group.position,
    uniforms,
    remote,
  );
  if (trackingRemote) group.visible = !remote.hidden || uniforms.clearSky.value;
  if (vehicle.absent) group.visible = false;
  const zoom = view.zoom;
  alignOrbit(view, camera, group);
  camera.fov = (2 * Math.atan(halfFovTangent / zoom)) / rad;
  // The station is the only depth-tested object. Keep the depth range tight
  // around its ~110 m span, even when the observer is hundreds of km away.
  const distance = camera.position.distanceTo(group.position);
  camera.near = view.body ? 1 : Math.max(0.1, distance - 80);
  camera.far = view.body ? 2000000 : distance + 80;
  if (launch && group.visible) {
    camera.near = Math.max(0.18, distance - 16000);
    camera.far = distance + 16000;
  }
  // Shift the frustum, keeping the station, sky and Earth on the same
  // projection without rotating the camera out of its selected mode.
  camera.setViewOffset(
    camera.aspect,
    1,
    -view.offset.x / 2,
    view.offset.y / 2 +
      (launch &&
      document.body.classList.contains("mission-open") &&
      mode === "third"
        ? 0.1
        : 0),
    camera.aspect,
    1,
  );
  camera.updateMatrixWorld();
  profile?.phase("Labels");
  const uiHidden = document.body.classList.contains("ui-hidden");
  const earthOrbit = view.body === "Earth";
  if (uiHidden || (view.body && !earthOrbit && ground) || uniforms.clearSky.value)
    document.getElementById("labels").style.visibility = "hidden";
  else {
    document.getElementById("labels").style.visibility = "";
    drawLabels(camera, uniforms.eye.value, view, group, uniforms.bodies?.[view.body]);
  }
  profile?.phase("Terrain tiles");
  const subject = uniforms.bodies?.[view.body];
  updatePlanetDetail(
    subject?.orientation ? view.body : null,
    (subject?.radius ?? 0) * camera.projectionMatrix.elements[5] * uniforms.viewportHeight.value / 2,
  );
  updateTiles(
    camera,
    uniforms.eye.value,
    sun,
    // Use the continuous globe texture while following the fast-changing
    // launch footprint. Stream local imagery when the observer zooms in.
    (!pos.flight || zoom > 2) &&
      (!view.body || earthOrbit) &&
      !ground &&
      !uniforms.clearSky.value &&
      Math.abs(rate) <= 10,
  );
  profile?.phase("Target marker");
  const marker = document.getElementById("target");
  marker.hidden = true;
  if (ground && !view.body && !trackingRemote) {
    const screen = group.position.clone().project(camera);
    marker.hidden =
      screen.z > 1 ||
      screen.z < -1 ||
      Math.abs(screen.x) > 0.95 ||
      Math.abs(screen.y) > 0.93 ||
      (elevation < 0 && !lock) ||
      (zoom > 100 && elevation >= 0);
    marker.style.left = 50 + screen.x * 50 + "%";
    marker.style.top = 50 - screen.y * 50 + "%";
    marker.classList.toggle("below", elevation < 0);
    marker.dataset.label = elevation < 0 ? "ISS below horizon" : "ISS";
  }
  profile?.phase("Clear", true);
  renderer.clear();
  if (mode !== "bird") {
    profile?.phase("Constellations", true);
    if (!uiHidden) drawPatterns(renderer, camera);
    profile?.phase("Stars", true);
    renderStars(renderer, camera, zoom);
    if (view.body) {
      profile?.phase("Solar system", true);
      renderSolar(renderer, camera);
      if (earthOrbit) {
        profile?.phase("Earth & clouds", true);
        renderer.render(bg, camera);
        profile?.phase("Lens flare", true);
        renderFlare(renderer, camera, scene, group, uniforms);
      }
      if (ground && !uniforms.clearSky.value) {
        profile?.phase("Surface", true);
        renderSurface(renderer, camera, sun);
      }
      if (trackingRemote && group.visible) {
        profile?.phase("Spacecraft", true);
        renderer.clearDepth();
        camera.near = Math.max(0.1, distance - 80);
        camera.far = distance + 80;
        camera.updateProjectionMatrix();
        camera.position.sub(group.position);
        group.position.set(0, 0, 0);
        camera.updateMatrixWorld();
        renderer.render(scene, camera);
      }
      return;
    }
    profile?.phase("Planets", true);
    renderPlanets(renderer, camera);
    if (uniforms.extraBody && !uniforms.siteTarget) {
      profile?.phase("Solar system", true);
      renderSolar(renderer, camera);
    }
  }
  profile?.phase("Earth & clouds", true);
  renderer.render(bg, camera);
  profile?.phase(launch ? "Launch" : "Spacecraft", true);
  if ((ground || trackingRemote) && group.visible) {
    // Keep the shadow projection close to the origin at telescope zoom.
    camera.position.sub(group.position);
    group.position.set(0, 0, 0);
    camera.updateMatrixWorld();
  }
  if (group.visible && launch) {
    if (launchMission !== vehicle.mission) {
      launchMission = vehicle.mission;
      launchDraw = createFalcon(launchMission);
    }
    launchDraw(renderer, camera, flight, group.quaternion, sun);
  } else if (group.visible) renderer.render(scene, camera);
  profile?.phase("Lens flare", true);
  renderFlare(renderer, camera, scene, group, uniforms);
  return elevation;
}
