import { cinematicCapture, directCamera, focusPlane, terrestrialFrame } from "./cinematic-frame.js";
import { alignOrbit, earthAltitude, earthTilt, halfFovTangent, updateApproach } from "../camera/view-flight.js";
import { cameraTime, frameCapture } from "../camera/photo.js";
import { broadcastFrame, pressRight } from "../camera/apollo-broadcast.mjs";
import { falconFrame } from "../camera/falcon-broadcast.mjs";
import { rocketAnchor, starshipFrame } from "../camera/starship-broadcast.mjs";
import { aralShader, sputnikAtlas } from "./sputnik-atlas.js";
import { soyuzSiteHistory } from "./soyuz-site-history.js";
import { drawSpirit } from "../spacecraft/spirit-scene.js";
import { drawSR71 } from "../spacecraft/sr71-scene.js";
import { drawWright } from "../spacecraft/wright-models.js";
import { launchScale } from "../camera/spectator.mjs";
import { orientLandmark } from "../camera/mission-landmarks.mjs";
import { approachPart, focusLandmark } from "../camera/guide-focus.mjs";
import { soyuzFrame, soyuzIssueFrame } from "../camera/soyuz-broadcast.mjs";
import { drawSoyuz } from "../spacecraft/soyuz-models.js";
import { isSoyuz } from "../spacecraft/soyuz-scenarios.mjs";
import { vostokFrame } from "../camera/vostok-broadcast.mjs";
import { drawVostok } from "../spacecraft/vostok-models.js";
import { sts31Frame } from "../camera/sts31-broadcast.mjs";
import { drawSTS31 } from "../spacecraft/sts31-models.js";
import { sputnikFrame } from "../camera/sputnik-broadcast.mjs";
import { drawSputnik } from "../spacecraft/sputnik-models.js";
import { steppeVisibility } from "../spacecraft/sputnik-ground.js";
import { artemisFrame } from "../camera/artemis-broadcast.mjs";
import { artemisPose } from "../spacecraft/artemis-pose.mjs";
import { drawArtemis } from "../spacecraft/artemis-models.js";
import { griffinFrame } from "../camera/griffin-broadcast.mjs";
import { missionNear } from "../camera/mission-depth.js";
import { launchRumble } from "../camera/launch-rumble.mjs";
import moons from "../../data/moons.json";
import { createStarship } from "../spacecraft/starship.js";
import { v3Scale } from "../spacecraft/v3-model.js";
import { createFalcon } from "../spacecraft/falcon.js";
import { renderSurface, renderTransmission } from "./surface.js";
import { airColumns, MoonShadow } from "./rayleigh.js";
import rayleighShader from "../shaders/rayleigh.glsl?raw";
import eclipseShader from "../shaders/eclipse.glsl?raw";
import { solarFrame, renderSolar, updatePlanetDetail } from "./solar.js";
import { fleet } from "../spacecraft/fleet.js";
import { drawDetailedOrbiter } from "../spacecraft/orbiter-model.js";
import { streetTexture } from "../earth/city-lights.js";
import { drawGriffin } from "../spacecraft/griffin-models.js";
import { fitLunarView, lunarViewActive, markLunarView } from "../ui/lunar-view.js";
import { lunarAxes } from "./lunar-axes.js";
import { lunarGlobe } from "./lunar-globe.js";
import { drawApollo } from "../spacecraft/apollo-models.js";
import * as T from "three";
import { markPlanetView } from "../ui/planet-view.js";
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
import { focusedReceiver, isTracking, pointCamera, frameApollo, markApollo, markLandmark, markSkyTarget, markConjunction, selectedRadiant } from "../camera/targets.js";
import { renderStars, updateStarFrame } from "./stars.js";
import { renderMeteors } from "./meteors.js";
import { drawLabels } from "../ui/labels.js";
import { approachBody } from "../camera/view-flight.js";
import { gstime } from "satellite.js";
import { detail, updateTiles } from "../earth/tiles.js";
import { renderFlare } from "./flare.js";
import { mapTexture } from "./map-texture.js";
import { updateModelShadow } from "./model-shadows.js";
import { sizeDisplay, presentFrame } from "./resolution.js";
import { renderEffects } from "./bloom.js";
import { supportsAccumulation } from "./video-accumulator.js";
import { drawTrajectory, earthTrajectory } from "./trajectory.js";
import { drawStationLink } from "./station-link.js";
import { drawStarlinkWeb } from "./starlink-web.js";
import { earthPoint } from "../spacecraft/starlink-links.js";
import { miniScale, updateTrain } from "../spacecraft/starlink-model.js";
import { createSystemView } from "./system-view.js";
import { solarClearance, visibleSun } from "./sunlight.js";
import frag from "../shaders/earth.glsl?raw";
import auroraShader from "../shaders/aurora.glsl?raw";
import surfaceNoise from "../shaders/surface-noise.glsl?raw";
import basinShader from "../shaders/press-basin.glsl?raw";
import { cloudUniforms, updateClouds } from "../earth/clouds.js";
import { lightningUniforms, updateLightning } from "../earth/lightning.js";

const V = T.Vector3,
  rad = Math.PI / 180;
const world = (v) => new V(v.x, v.z, -v.y);
const renderer = new T.WebGLRenderer({
  canvas: document.querySelector("#space"),
  antialias: true,
  stencil: true, // Match the packed depth/stencil texture used for photo focus.
  alpha: false,
});
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
renderer.autoClear = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
const camera = new T.PerspectiveCamera(46, 1, 0.1, 5000000);
const scene = new T.Scene(),
  bg = new T.Scene(),
  loader = new T.TextureLoader();
function texture(name, extension) {
  const url = "/" + name + (extension ?? (name.startsWith("8k_earth") ? ".avif" : ".jpg"));
  // Let Three resize oversized HTML images before applying the WebGL flip.
  const large = name.startsWith("8k_earth") || name === "water";
  const tex = large && renderer.capabilities.maxTextureSize >= 8192 ? mapTexture(url) : loader.load(url);
  tex.wrapS = T.RepeatWrapping;
  tex.anisotropy = 4;
  return { value: tex };
}
const streets = streetTexture();
const aurora = document.getElementById("aurora");
const rayleigh = document.getElementById("rayleigh");
let capeMap, texasMap, steppeMap;
const uniforms = {
  ...cloudUniforms,
  ...lightningUniforms,
  auroraEnabled: { value: true },
  auroraLesson: { value: false },
  lunarLesson: { value: false },
  airColumn: { value: 0 },
  eclipse: { value: new MoonShadow() },
  auroraTime: { value: 0 },
  viewportHeight: { value: 1 },
  ...detail,
  Sun: { value: new V() },
  Moon: { value: new V() },
  waterMap: texture("water", ".webp"),
  dayMap: texture("8k_earth_daymap"),
  surfaceDetail: { value: streets },
  nightMap: texture("8k_earth_nightmap"),
  clouds: texture("8k_earth_clouds"),
  moonMap: texture("2k_moon"),
  sunMap: texture("planets/sun", ".webp"),
  lunarEye: { value: new V() },
  nearMoon: { value: false },
  lunarFace: { value: new V() },
  lunarPole: { value: new V() },
  moonRadius: { value: 0.00455 },
  solarDisc: { value: new T.Vector2(.00465, 0) },
  clearSky: { value: false },
  cam: { value: camera.matrixWorld },
  inv: { value: camera.projectionMatrixInverse },
  eye: { value: new V() },
  sun: { value: new V() },
  moon: { value: new V() },
  ground: { value: false },
  earthHeight: { value: -1 },
  groundOrigin: { value: new V() },
  launchSky: { value: 0 },
  pacific: { value: false },
  pressForeground: { value: false },
  nightExposure: { value: 0 },
  coastalLaunch: { value: false },
  capeReady: { value: false },
  coastWeight: { value: 1 },
  coastEye: { value: new T.Vector2() },
  texas: { value: false },
  baikonur: { value: false },
  soyuzWinter: { value: false },
};
const lunarSurface = lunarGlobe(uniforms);
const skyShader = {
  uniforms,
  depthTest: false,
  depthWrite: false,
  fragmentShader: surfaceNoise + rayleighShader + eclipseShader + aralShader + soyuzSiteHistory +
    frag.replace("#include <aurora>", auroraShader),
  vertexShader:
    "varying vec2 screen;void main(){screen=position.xy;gl_Position=vec4(screen,1.,1.);}",
};
const skyMaterial = {
  ...skyShader,
  // Composite the Earth, sky glow and lunar disc over the star points.
  transparent: true,
  premultipliedAlpha: true,
};
const fullSky = new T.ShaderMaterial(skyMaterial);
const background = new T.Mesh(new T.PlaneGeometry(2, 2), fullSky);
background.frustumCulled = false;
bg.add(background);

// Share deck lighting, wind and projected shadows between nearby pixels.
// Keep the original pixel footprint for noise and atlas filtering.
const cloudBuffer = new T.WebGLRenderTarget(1, 1, {
  count: 2,
  type: T.HalfFloatType,
  depthBuffer: false,
});
cloudBuffer.textures[1].format = T.RGFormat;
cloudBuffer.textures[1].type = T.UnsignedByteType;
const cloudPass = new T.Mesh(background.geometry, new T.ShaderMaterial({
  ...skyShader,
  defines: { CLOUD_PREPASS: 1 },
}));
cloudPass.frustumCulled = false;
const filteredSky = new T.ShaderMaterial({
  ...skyMaterial,
  defines: { FILTERED_CLOUDS: 1 },
  uniforms: {
    ...uniforms,
    cloudLight: { value: cloudBuffer.textures[0] },
    cloudMask: { value: cloudBuffer.textures[1] },
  },
});
const filterClouds = renderer.extensions.has("EXT_color_buffer_float");
// A paused camera can still pan, change its lens or receive new imagery.
// Reuse the cloud target only for identical rays, lighting and weather.
// UTC and the wind grid determine the flash positions at a fixed eye.
let pausedClouds;
renderer.domElement.addEventListener("webglcontextrestored", () => { pausedClouds = null; });
function cloudInputs(date, width, height) {
  const u = uniforms;
  return [
    +date, width, height, ...u.inv.value.elements, ...u.cam.value.elements,
    ...u.eye.value, ...u.sun.value, u.earthHeight.value, u.coastalLaunch.value,
    ...u.layerOpacity.value, u.cloudShadows.value, ...u.windSeeds.value, ...u.windPhase.value,
    u.windMap.value.version, u.clouds.value.version, u.nightMap.value.version,
    u.weather.value?.id, u.weatherMix.value, u.flashCount.value,
    u.currentMap.value?.id, u.currentMap.value?.version,
    ...u.currentOrigin.value, u.currentColumns.value, u.currentLayer.value,
  ];
}
function prepareClouds(profile, date, rate) {
  const { width, height } = renderer.domElement;
  // Panoramas blend two different rays and close lightning needs per-pixel
  // occlusion. Keep small or distant Earth views on the single-pass path.
  const altitude = uniforms.eye.value.length() - 6371;
  const filtered = filterClouds && Math.min(width, height) >= 480 &&
    !uniforms.ground.value && !uniforms.launchSky.value &&
    !uniforms.clearSky.value && !uniforms.pressForeground.value &&
    uniforms.strike.value.w <= 0 && altitude < 18000 &&
    uniforms.layerOpacity.value.lengthSq() > 0;
  background.material = filtered ? filteredSky : fullSky;
  if (!filtered) return;
  // While the atlas fades, cloud glow samples both the old and new maps.
  const inputs = !rate && uniforms.tileMix.value === 1 ? cloudInputs(date, width, height) : null;
  if (inputs && pausedClouds && inputs.every((value, i) => value === pausedClouds[i])) return;
  pausedClouds = inputs;
  profile?.phase("Clouds & shadows", true);
  // Cloud structure becomes much finer once we see entire weather systems.
  const scale = altitude < 60 ? 0.5 : 0.75;
  cloudBuffer.setSize(Math.ceil(width * scale), Math.ceil(height * scale));
  renderer.setRenderTarget(cloudBuffer);
  renderer.render(cloudPass, camera);
  renderer.setRenderTarget(null);
}
function drawBackground(profile, depthTest = false) {
  profile?.phase("Earth & clouds", true);
  background.material.depthTest = depthTest;
  renderer.render(bg, camera);
}
// The turn basin is between the press camera and LC-39A. The launch pass
// clears Earth depth, so composite this foreground after the launch pass.
const basin = new T.Mesh(
  background.geometry,
  new T.ShaderMaterial({
    uniforms: {
      inv: uniforms.inv,
      cam: uniforms.cam,
      eye: uniforms.eye,
      sun: uniforms.sun,
      earthHeight: uniforms.earthHeight,
      pressRight: { value: pressRight },
      seconds: { value: 0 },
    },
    vertexShader: background.material.vertexShader,
    fragmentShader: surfaceNoise + basinShader,
    transparent: true,
    premultipliedAlpha: true,
    depthTest: false,
    depthWrite: false,
  }),
);
basin.frustumCulled = false;
const group = new T.Group();
const train = new T.Group();
scene.add(train);
const sunlight = new T.DirectionalLight();
const earthshine = new T.HemisphereLight(0xadcfff, 0x404b5d, 0);
scene.add(group, sunlight, earthshine);
sunlight.castShadow = true;
const shadow = sunlight.shadow;
shadow.autoUpdate = false;
function drawFleet() {
  if (group.visible) updateModelShadow(renderer, sunlight, group, 70);
  renderer.render(scene, camera);
}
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
const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
const multisampled =
  renderer.getContext().getParameter(renderer.getContext().SAMPLES) > 1;
export const stationReady = new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  .loadAsync("/station.glb")
  .then(({ scene: model }) => {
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
        // The roll-out arrays have separate cell and backing faces. Drawing
        // both double-sided causes z-fighting along the thin blankets.
        side: m.name === "IROSA" ? T.FrontSide : T.DoubleSide,
        roughness: 0.64,
        metalness: 0.08,
        alphaTest: 0.22,
        alphaToCoverage: multisampled,
      });
    });
    shadow.needsUpdate = true;
    station = model;
    group.add(model);
  })
  .catch((error) => {
    console.warn("Station unavailable, using generic spacecraft.", error);
  });
let highResolution, videoViewport, previewAspect = 0;
// Logical pixels keep the system layout and star sizes identical between
// the preview and the full-resolution export. Allow room for narrow crops.
function videoLayout(aspect) {
  const height = Math.max(innerHeight, 160 / aspect);
  return { aspect, width: height * aspect, height };
}
export function previewVideo(width, height) {
  const aspect = width && height ? width / height : 0;
  if (previewAspect === aspect) return;
  previewAspect = aspect;
  resize();
}
function resize() {
  if (videoViewport?.locked) return;
  videoViewport = previewAspect ? videoLayout(previewAspect) : null;
  renderer.shadowMap.enabled = !document.getElementById("lowQuality").checked;
  sizeDisplay(renderer, previewAspect);
  updateViewport();
}
function updateViewport() {
  uniforms.viewportHeight.value = renderer.domElement.height;
  highResolution = renderer.domElement.width * renderer.domElement.height > 4_000_000;
  camera.aspect = videoViewport?.aspect ?? innerWidth / innerHeight;
}
resize();
addEventListener("resize", resize);
document.getElementById("viewMenu").addEventListener("displaychange", resize);

function finishFrame(options, activeCamera = camera) {
  const photo = view.photo ?? view.cinematic ?? view.cinematicPreview;
  renderEffects(renderer, activeCamera, { ...options, photo });
  options.profile?.endDraws();
  if (!videoViewport) presentFrame(renderer);
  else if (videoViewport.locked && renderer.getContext().isContextLost())
    throw new Error("WebGL context lost during rendering.");
}

export function supportsVideoSampling() {
  return supportsAccumulation(renderer);
}

// Ignore window resizes during the export. Refit the preview at the latest
// window size when the encoder finishes, fails or is cancelled.
export function beginVideoRender(width, height) {
  if (videoViewport?.locked) throw new Error("A video render is already in progress.");
  const canvas = renderer.domElement;
  const gl = renderer.getContext();
  if (Math.max(width, height) > renderer.capabilities.maxTextureSize ||
      Math.max(width, height) > gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
    throw new Error("This resolution exceeds the graphics limit. Try a smaller size.");

  const viewport = { ...videoLayout(width / height), locked: true };
  videoViewport = viewport;
  function restore() {
    if (videoViewport !== viewport) return;
    videoViewport = null;
    renderer.setRenderTarget(null);
    resize();
  }
  try {
    renderer.setSize(width, height, false);
    if (gl.drawingBufferWidth !== width || gl.drawingBufferHeight !== height)
      throw new Error("Couldn’t allocate the video frame. Try a smaller size.");
    updateViewport();
    document.getElementById("scaledSpace").hidden = true;
    canvas.style.opacity = "";
    canvas.style.objectFit = "contain";
    return { canvas, renderer, restore };
  } catch (error) {
    restore();
    throw error;
  }
}

// Render once at the requested dimensions. Copy before WebGL discards the
// buffer, then restore the normal resolution for this same frame's preview.
export function renderPhoto(width, height, draw) {
  const canvas = renderer.domElement;
  const previous = [canvas.width, canvas.height];
  const gl = renderer.getContext();
  try {
    renderer.setSize(width, height, false);
    updateViewport();
    if (gl.drawingBufferWidth !== width || gl.drawingBufferHeight !== height)
      throw new Error("Photo exceeds the drawing buffer limit");
    draw();
    const image = document.createElement("canvas");
    image.width = width;
    image.height = height;
    const ctx = image.getContext("2d", { alpha: false });
    ctx.drawImage(canvas, 0, 0);
    return ctx;
  } finally {
    renderer.setRenderTarget(null);
    renderer.setSize(...previous, false);
    updateViewport();
  }
}

let lastSky = -Infinity,
  equatorialRotation;
function sky(date) {
  const exact = videoViewport?.locked || cinematicCapture(view);
  if (exact ? +date === lastSky : Math.abs(+date - lastSky) < 2000) return;
  lastSky = +date;
  equatorialRotation = Rotation_EQJ_EQD(date);
  for (const body of ["Sun", "Moon"]) {
    const vec = RotateVector(equatorialRotation, GeoVector(body, date, true));
    uniforms[body].value.copy(world(vec).multiplyScalar(149597871));
  }
}
export function moonPosition(date, exact = false) {
  // Sampling the path on either side of the displayed instant must not
  // advance the sky cache or quantise the Moon's velocity to two seconds.
  if (!exact) sky(date);
  const moon = exact
    ? world(RotateVector(Rotation_EQJ_EQD(date), GeoVector("Moon", date, true))).multiplyScalar(149597871)
    : uniforms.Moon.value.clone();
  return moon.applyAxisAngle(Y, -SiderealTime(date) * 15 * rad);
}
let launchDraw, starshipDraw;
let orbitModel, inspectionRoot, solarOrbiter, replayLift = 0, replayShift = 0;
const missionPanel = document.getElementById("mission");
const guidePanel = document.getElementById("guide");
const lessonPanel = document.getElementById("learnGuide");
let lessonOffset = 0, lessonLift = 0, lunarFrame = { lift: 0, scale: 1 };
// Centre the view within the space beside the guide or above its mobile drawer.
function frameLesson() {
  const rect = lessonPanel.getBoundingClientRect();
  const drawer = rect.bottom > innerHeight * .8 && rect.left + rect.width * .5 > innerWidth * .43;
  lessonOffset = !drawer && !lessonPanel.classList.contains("compact") ? rect.width / 2 : 0;
  lessonLift = drawer ? Math.max(0, rect.height / 2 - 28) : 0;
  if (!lessonPanel.hidden) lunarFrame = fitLunarView(lessonOffset, drawer ? rect.top : innerHeight);
}
const lessonLayout = new ResizeObserver(frameLesson);
lessonLayout.observe(lessonPanel);
lessonLayout.observe(document.getElementById("zoom"));
addEventListener("resize", frameLesson);
let panelWidth = 0, panelHeight = 0, guideWidth = 0;
new ResizeObserver(() => {
  guideWidth = guidePanel.getBoundingClientRect().width;
}).observe(guidePanel);
new ResizeObserver(() => {
  const rect = missionPanel.getBoundingClientRect();
  panelWidth = rect.width;
  panelHeight = rect.height;
  document.body.style.setProperty("--mission-height", rect.height + "px");
}).observe(missionPanel);
export function pickFrame() {
  return { camera, group, sky: uniforms, orbitModel, solarOrbiter, inspectionRoot, replayLift, replayShift };
}
export const view = {
  get navigatingEarth() {
    return !this.orbitSite && !this.pair && this.body === "Earth" && this.mode === "third";
  },
  get altitude() {
    return earthAltitude(this.zoom);
  },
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
  view.broadcast = "";
  view.departure = null;
  view.orbitSite = null;
  view.lessonShot = null;
  view.orbitRange = null;
  view.orbitPivot = null;
  view.thirdRotation = null;
  view.turn = 0;
  view.pitch = { third: 26, free: -20, ground: 9 }[view.mode] || 0;
  view.yaw = view.mode === "third" ? 32 : 0;
  if (view.mode === "third" && (isSoyuz(view.subject?.mission) || ["sputnik1", "vostok1", "sts31"].includes(view.subject?.mission?.id))) {
    view.yaw = 68;
    view.pitch = 7;
  }
  if (view.mode === "third" && ["wrightFlyer", "sr71", "spirit"].includes(view.subject?.mission?.id)) {
    view.yaw = 51;
    view.pitch = 13;
  }
  if (view.mode === "third" && ["artemis1", "artemis2"].includes(view.subject?.mission?.id)) {
    view.yaw = 129;
    view.pitch = 13;
  }
  if (view.mode === "third" && view.subject?.group === "31-3") {
    view.yaw = 61;
    view.pitch = 16;
  }
  // Keep the near solar wing clear of the ground track panel.
  if (view.mode === "third" && view.subject?.asset === "mro") {
    view.yaw = -26;
    view.pitch = 22;
  }
  // Frame the distant planet diagonally, clear of the bottom controls.
  if (view.mode === "third" && view.subject?.wideOrbit) {
    view.pitch = 73;
    view.yaw = 0;
    view.thirdRotation = new T.Quaternion().setFromAxisAngle(
      new T.Vector3(0, 0, 1), -Math.PI / 4,
    );
  }
  if (view.navigatingEarth) {
    view.earthLat = 23;
    view.earthLon = null;
    view.yaw = view.pitch = 0;
  }
  view.zoom = 1;
  view.offset.set(0, 0);
}
const Y = new V(0, 1, 0);
const cornerRay = new V();
// The disc is convex. If all four corners hit solid Earth, no sky layer
// can contribute, even with an off-centre projection. Leave a limb margin.
function earthFillsFrame(eye) {
  const horizon = Math.sqrt(Math.max(0, eye.lengthSq() - 6371 ** 2));
  for (let x = -1; x <= 1; x += 2) {
    for (let y = -1; y <= 1; y += 2) {
      cornerRay.set(x, y, -1)
        .applyMatrix4(camera.projectionMatrixInverse)
        .transformDirection(camera.matrixWorld);
      if (cornerRay.dot(eye) >= -horizon - 1) return false;
    }
  }
  return true;
}

let systemView;
export function renderSystem(date, state, lines, profile) {
  profile?.phase("System setup");
  profile?.beginDraws(renderer.info);
  systemView ??= createSystemView(uniforms.dayMap.value);
  if (lessonPanel.hidden) delete state.focus;
  const guided = !!state.focus;
  const offset = guided && !videoViewport;
  const systemCamera = systemView(renderer, date, state, lines || guided, profile,
    offset ? lessonOffset : 0, offset ? lunarFrame.lift : 0, view, videoViewport);
  finishFrame({ profile, system: true }, systemCamera);
}
export function render(date, pos, geo, rate, remote, profile) {
  const capture = cinematicCapture(view);
  if (capture) capture.focusPower = undefined;
  let pose, lens, sample, subjectTarget;
  if (view.pair) {
    const pair = view.pair;
    pair.progress = pair.duration
      ? T.MathUtils.smoothstep(cameraTime(view) - pair.time, 0, pair.duration)
      : 1;
  }
  profile?.phase("Cloud updates");
  const frameStep = view.cinematic?.dt;
  updateClouds(date, frameStep);
  const auroraDemo = document.body.dataset.lesson === "aurora" && view.skyEvent?.type === "aurora";
  uniforms.auroraLesson.value = auroraDemo;
  uniforms.auroraEnabled.value = auroraDemo || aurora.checked;
  uniforms.rayleighEnabled = rayleigh.checked;
  // The repeating noise traverses whole periods in 4096 simulation seconds.
  uniforms.auroraTime.value = T.MathUtils.euclideanModulo(+date, 4096000) / 4096000;
  profile?.phase("Scene setup");
  const approach = updateApproach(view, isTracking());
  const { mode, yaw, lat, lon, lock } = view;
  const pitch =
    view.pitch - (mode === "ground" ? 85 * (approach?.remaining ?? 0) : 0);
  const theta = gstime(date);
  profile?.phase("Ephemeris");
  sky(date);
  profile?.phase("Orientation");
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
  const lunarMission = pos.lunarMission && !view.body && (mode !== "ground" || !!capture?.director);
  const baikonur = (pos.sputnik || pos.vostok || pos.soyuz) && !pos.absent && !view.body;
  const shuttle = pos.sts31 && !pos.absent && !view.body;
  const localVehicle = baikonur || shuttle;
  if (localVehicle) {
    const state = pos.flight;
    point.copy(state.pose.centre);
    forward.copy(state.forward);
    right.copy(state.right);
  }
  if (lunarMission) {
    const state = pos.flight;
    up.copy(state.up);
    forward.copy(state.forward);
    right.copy(state.right);
    point.copy(state.point);
  }
  uniforms.lunarEye.value.set(0, 0, 0);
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
  let ground = mode === "ground";
  const earth = view.navigatingEarth;
  const solar = view.body && !earth;
  solarOrbiter = null;
  uniforms.earthHeight.value = -1;
  uniforms.coastalLaunch.value = !ground && !view.body && !!pos.flight;
  uniforms.pacific.value = !!lunarMission && !pos.flight.surface &&
    pos.flight.t >= pos.flight.e.entry && !pos.absent;
  // Blend the orbital view into the Pacific haze during descent, well
  // before the drogues deploy. The Sun is still below the horizon.
  uniforms.launchSky.value =
    uniforms.pacific.value
      ? 1 - T.MathUtils.smoothstep(geo.height, 5, 38)
      : !earth && pos.flight?.booster && !pos.flight.starship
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
  const trackingRemote = !!remote && isTracking() && !view.pair && !capture?.director;
  const spacecraft = trackingRemote ? remote.item : view.subject;
  group.userData.satellite = spacecraft?.tle || spacecraft?.replayOnly ? spacecraft : null;
  profile?.phase("Fleet updates");
  updateFleet(group.userData.satellite, station, trackingRemote);
  group.visible = mode === "third" || ground;
  group.quaternion.setFromRotationMatrix(
    new T.Matrix4().makeBasis(forward, up, right),
  );
  const vehicle = trackingRemote ? remote.pos : pos;
  const flight = vehicle.flight;
  const launch = flight && !vehicle.absent;
  if (launch && pos.artemis) artemisPose(flight, group.quaternion, sun);
  const peers = !trackingRemote && mode === "third" && !view.body && pos.train;
  const trainScale = spacecraft?.group === "31-3" ? v3Scale : miniScale;
  updateTrain(train, !launch && peers, point, group.quaternion);
  if (flight?.payload && !flight.starship && peers) {
    const inverse = group.quaternion.clone().invert();
    flight.offsets = new Map(peers.map(({ item, geo }) => [
      item.index, earthPoint(geo).sub(point).applyQuaternion(inverse).multiplyScalar(1000),
    ]));
  }
  profile?.phase("Camera");
  const landmark = flight?.landmark;
  const uiHidden = !!videoViewport || document.body.classList.contains("ui-hidden");
  const dock = uiHidden ? null : document.body.dataset.missionDock;
  const separateGuide = launch && mode === "third" && !uiHidden && !guidePanel.hidden &&
    !guidePanel.classList.contains("placed") && !guidePanel.parentElement.hasAttribute("data-shared-guide");
  // Aircraft use local metres. Rotate the ephemeris into the same frame
  // as the landscape, independent of the aircraft’s changing heading.
  if ((pos.wright || pos.sr71 || pos.spirit) && launch && !trackingRemote && !ground && !view.body) {
    const east = new V().crossVectors(Y, up).normalize();
    const south = new V().crossVectors(east, up);
    const daylight = pos.sr71 || pos.spirit ? new V(sun.dot(east), sun.dot(up), sun.dot(south))
      : new V(sun.dot(forward), sun.dot(up), sun.dot(right)).normalize();
    const layout = {
      landmark,
      room: videoViewport && { width: camera.aspect, height: 1 },
      left: dock === "left" ? panelWidth + 24 : 0,
      right: (dock === "right" ? panelWidth : 0) + (separateGuide ? guideWidth + 85 : uiHidden ? 0 : 66),
      bottom: dock === "bottom" ? panelHeight : 0,
    };
    document.getElementById("labels").style.visibility = "hidden";
    drawTrajectory(camera);
    drawStationLink(camera);
    drawStarlinkWeb(camera, point);
    profile?.beginDraws(renderer.info);
    profile?.phase(pos.spirit ? "Spirit of St. Louis" : pos.sr71 ? "Blackbird" : "Kill Devil Hills", true);
    const draw = pos.spirit ? drawSpirit : pos.sr71 ? drawSR71 : drawWright;
    const moon = uniforms.moon.value;
    const moonlight = pos.spirit && new V(moon.dot(east), moon.dot(up), moon.dot(south));
    const frame = draw(renderer, camera, flight, view, layout, daylight, moonlight);
    markLandmark(camera, !uiHidden && landmark);
    replayLift = frame.lift;
    replayShift = frame.shift;
    orbitModel = frame.plane;
    inspectionRoot = frame.scene;
    finishFrame({ profile });
    return;
  }
  let shot = mode === "third" && flight?.cameraId && !isTracking()
    ? shuttle ? sts31Frame(flight.cameraId, flight, camera.aspect)
      : pos.soyuz ? soyuzFrame(flight.cameraId, flight, camera.aspect, view.zoom)
      : pos.vostok ? vostokFrame(flight.cameraId, flight, camera.aspect)
      : baikonur ? sputnikFrame(flight.cameraId, flight, camera.aspect)
      : flight.starship ? starshipFrame(flight.cameraId, flight, camera.aspect, point, group.quaternion)
      : flight.payload ? falconFrame(flight.cameraId, flight, camera.aspect, point, group.quaternion, view.broadcast === "auto")
      : pos.artemis ? artemisFrame(flight.cameraId, flight, camera.aspect, view.zoom, dock, separateGuide)
      : flight.surface ? griffinFrame(flight.cameraId, flight, camera.aspect)
      : broadcastFrame(flight.cameraId, flight, camera.aspect, view.broadcast === "auto", separateGuide)
    : null;
  if (shot?.ground && view.broadcast === "auto")
    shot.tangent *= launchScale(pos.mission, flight);
  // A bottom timeline lifts the optical centre. Preserve headroom above it,
  // especially for the vertical pair of boosters and the spinning antennas.
  // A short landscape screen leaves a narrow gap between the engine
  // readout and gimbal. Give wide shots more room above the instruments.
  const compactLift = (dock === "left" || dock === "right") &&
    missionPanel.parentElement.hasAttribute("data-compact-mission") && shot?.compactLift;
  let vehicleFit = 1;
  if (localVehicle && mode === "third" && dock) {
    if (dock === "bottom") {
      const height = T.MathUtils.clamp(1 - panelHeight / innerHeight, .35, .77);
      vehicleFit = Math.min(.92, height / Math.min(1, camera.aspect));
    } else {
      // Allow space for the zoom rail and telemetry along the sides.
      const width = (innerWidth - panelWidth - 155) / innerHeight;
      const fit = Math.min(1, camera.aspect / 1.12);
      const height = T.MathUtils.clamp(1 - 80 / innerHeight, .7, separateGuide ? .86 : .94);
      vehicleFit = Math.min(height, Math.max(.5, width) / fit);
      if (compactLift) vehicleFit *= .87;
    }
  }
  // Use the station's solar direction before ground mode changes the
  // observer for the sky and lens flare.
  if (group.visible && !trackingRemote && !lunarMission)
    lightStation(up, sun, geo.height);
  // Keep the replay's fill light through separation, then fade into
  // the normal eclipse lighting over the first few minutes of free flight.
  if (pos.links?.length || peers) {
    earthshine.intensity = Math.max(earthshine.intensity, .48);
  }
  if (train.visible) {
    const fill = 1 - T.MathUtils.smoothstep(pos.trainAge, 70, 240);
    earthshine.intensity = T.MathUtils.lerp(earthshine.intensity, 1.25, fill);
    earthshine.position.lerp(Y, fill);
  }
  if (spacecraft?.group === "31-3" && pos.trainAge < 2600) {
    earthshine.intensity = Math.max(earthshine.intensity, 2.6);
    earthshine.position.copy(right);
  }
  let elevation;
  uniforms.bodies = null;
  const remoteUp = remote && new V().setFromSphericalCoords(
    1, Math.PI / 2 - remote.geo.latitude, Math.PI / 2 + remote.geo.longitude,
  );
  if (view.pair?.orbit && view.body === "Earth" && remote) {
    const orbit = view.pair.orbit;
    orbit.position = remoteUp.clone().multiplyScalar(6371 + remote.geo.height);
    orbit.normal = orbit.position.clone().cross(fixed(remote.pos.velocity)).normalize();
    orbit.path = () => earthTrajectory(orbit, remote, date, theta);
  }
  if (earth) {
    group.visible = false;
    view.earthLon ??= Math.atan2(-sun.z, sun.x) / rad;
    vertical = new V().setFromSphericalCoords(
      1,
      (90 - view.earthLat) * rad,
      (90 + view.earthLon) * rad,
    );
    const eye = uniforms.eye.value
      .copy(vertical)
      .multiplyScalar(6371 + view.altitude);
    if (approach) approachBody(eye, new V(), approach);
    const height = (uniforms.earthHeight.value = eye.length() - 6371);
    vertical.copy(eye).normalize();
    side = new V().crossVectors(Y, vertical).normalize();
    north = vertical.clone().cross(side);
    const heading = north.clone().applyAxisAngle(vertical, -yaw * rad);
    // Keep north up at nadir, then reveal the horizon on final approach.
    const tilt = earthTilt(height, view.pitch);
    camera.up
      .copy(heading)
      .multiplyScalar(Math.cos(tilt))
      .addScaledVector(vertical, Math.sin(tilt));
    camera.lookAt(
      heading
        .multiplyScalar(Math.sin(tilt))
        .addScaledVector(vertical, -Math.cos(tilt)),
    );
    sun
      .copy(uniforms.Sun.value)
      .applyAxisAngle(Y, -sidereal)
      .sub(eye)
      .normalize();
    uniforms.moon.value
      .copy(uniforms.Moon.value)
      .applyAxisAngle(Y, -sidereal)
      .sub(eye)
      .normalize();
    group.position.copy(point).sub(eye).multiplyScalar(1000);
  } else if (solar) {
    group.visible = false;
    if (capture?.director) camera.fov = 2 * Math.atan(halfFovTangent / view.zoom) / rad;
    const frame = solarFrame(
      date,
      equatorialRotation,
      sidereal,
      view,
      camera,
      uniforms,
      pos,
    );
    solarOrbiter = frame.orbiter;
    pose = frame.pose;
    lens = frame.lens;
    sample = frame.sample;
    vertical = frame.up;
    north = frame.north;
    side = frame.side;
    group.position.copy(point).sub(uniforms.eye.value).multiplyScalar(1000);
  } else if (shot) {
    camera.position.copy(shot.position);
    camera.up.copy(shot.up);
    camera.lookAt(shot.target);
    uniforms.eye.value.copy(shot.eye);
  } else if (mode === "third") {
    let range = 156;
    if (lunarMission) {
      const { t, e } = flight;
      range = flight.range;
      // Use a lower viewing angle to keep the crew and flag in frame.
      const surface = flight.artemis ? 0 :
        T.MathUtils.smoothstep(t, e.touch - 180, e.touch - 90) -
        (flight.surface ? 0 : T.MathUtils.smoothstep(t, e.ascent, e.ascent + 40));
      if (surface > 0 && !flight.eagle) {
        look.applyAxisAngle(side, -surface * 13 * rad * (1 - (flight.surface?.driveView ?? 0)));
      }
      if (flight.surface && lessonPanel.hidden) {
        // See Griffin's braking from the side instead of looking down
        // its flight path. Keep the Moon lesson's own camera angle.
        const broadside = T.MathUtils.smoothstep(t, e.pdi - 90, e.pdi) -
          T.MathUtils.smoothstep(t, e.touch + 15, e.touch + 120);
        look.applyAxisAngle(up, (116 * broadside - flight.surface.azimuth) * rad);
      }
      const chute = flight.chute;
      if (chute > 0) look.applyAxisAngle(side, -chute * 12 * rad);
      const minHeight =
        -(
          flight.altitude * 1000 +
          (flight.surface ? flight.surface.focus.y - 0.1 : flight.local ? 2 : flight.t > flight.e.entry ? 0.7 : 54)
        ) / range;
      if (flight.surface && flight.local && flight.altitude < 0.05 && look.dot(up)<0.015)
        look.projectOnPlane(up).normalize().addScaledVector(up,0.015).normalize();
      if (look.dot(up) < minHeight)
        look.addScaledVector(up, minHeight - look.dot(up)).normalize();
    } else if (localVehicle) {
      range = flight.pose.range / vehicleFit;
    } else if (launch && flight.starship) {
      const { t, e, age, deployed, booster, altitude } = flight;
      const settled = T.MathUtils.smoothstep(t,e.split,e.split+13);
      range = T.MathUtils.lerp(207, booster ? 146 : 108, settled);
      if (deployed) {
        range = T.MathUtils.lerp(range, 40, T.MathUtils.smoothstep(age,0,18));
        range = T.MathUtils.lerp(range, 156 / v3Scale *
          Math.max(1, 1.48 / camera.aspect) / Math.max(1, 1.15 / camera.aspect),
          T.MathUtils.smoothstep(age,20,80));
      }
      const floor = -(altitude * 1000 + 60) / (range * Math.max(1,1.15/camera.aspect));
      if (look.dot(up) < floor) look.addScaledVector(up, floor - look.dot(up)).normalize();
    } else if (launch) {
      const { t, e, booster } = flight;
      range = booster
        ? 95
        : 156 -
          95 * T.MathUtils.smoothstep(t, e.split + 2, e.split + 19) -
          21 * T.MathUtils.smoothstep(t, e.deploy + 12, e.deploy + 60);
      // Match the normalised fleet model's apparent size at handover.
      range = T.MathUtils.lerp(range, 156 * .86 / miniScale *
        Math.max(1, 1.48 / camera.aspect) / Math.max(1, 1.15 / camera.aspect),
        T.MathUtils.smoothstep(t, e.end - 15, e.end));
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
    if (localVehicle || (lunarMission && (flight.padOffset || uniforms.pacific.value))) {
      // A steep orbit angle or a tall viewport can put the eye beneath
      // the launch site or ocean even when the nominal range is safe.
      const floor = shuttle && flight.t < 12 ? flight.pose.pad.dot(up) + .32
        : (shuttle ? flight.pose.floor : null) ?? (6371 - point.length()) * 1000;
      const clearance = camera.position.dot(up) - floor;
      if (clearance < 2) camera.position.addScaledVector(up, 2 - clearance);
    }
    camera.lookAt(0, 0, 0);
    if (!localVehicle) camera.rotateZ(0.095);
    if (view.pair?.apollo) frameApollo(camera, view, flight, group.quaternion);
    if (launch || approach)
      uniforms.eye.value.addScaledVector(camera.position, 0.001);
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
  // The general onboard views normally draw only Earth and sky. At
  // Tyuratam the deck, nearby gantries and terrain fill those views too.
  const overPad = baikonur && !ground && mode !== "third" && !trackingRemote &&
    steppeVisibility(geo.height * 1000) > 0;
  if (overPad) {
    const height = pos.soyuz && flight.t >= flight.e.drogue ? 1.1
      : pos.vostok && flight.t >= flight.e.eject ? 1.6 : 20;
    camera.position.copy(flight.pose.axis).multiplyScalar(height * steppeVisibility(geo.height * 1000));
    uniforms.eye.value.addScaledVector(camera.position, .001);
  }
  if (!pose && view.thirdRotation && mode === "third" && !view.pair)
    camera.quaternion.multiply(view.thirdRotation);
  if (!pose && !(ground && lock)) camera.rotateY(view.turn * rad);
  // Mission time is frozen. Only the inspection camera runs on wall time,
  // starting at the current broadcast or manual third-person framing.
  const focus = launch && (shuttle || pos.soyuz || pos.artemis) && mode === "third" && !trackingRemote && flight.guideFocus;
  const part = focus && (shuttle ? sts31Frame : pos.artemis ? artemisFrame : soyuzIssueFrame)(focus.key, flight, camera.aspect);
  let framing = 1;
  if (part) {
    const now = cameraTime(view);
    focus.start ??= now;
    const progress = reduceMotion.matches ? 1 : T.MathUtils.smootherstep(now - focus.start, 120, 1720);
    shot = approachPart(camera, shot, part, progress, point, halfFovTangent * vehicleFit, view.zoom);
    uniforms.eye.value.copy(shot.eye);
    framing = 1 - progress;
  }
  if (landmark) {
    const focus = baikonur ? landmark : orientLandmark(landmark, group.quaternion);
    // Keep the subject in the gap between the instruments and the guide.
    const side = dock === "left" || dock === "right";
    const reserved = (side ? panelWidth : 0) + (separateGuide ? guideWidth + 100 : 0);
    const room = {
      width: Math.max(.32, camera.aspect - reserved / innerHeight),
      height: uiHidden ? 1 : dock === "bottom" ? Math.max(.32, 1 - panelHeight / innerHeight) : .86,
    };
    const tangent = focusLandmark(camera, focus, (shot?.tangent ?? halfFovTangent) / view.zoom, room);
    uniforms.eye.value.copy(point).addScaledVector(camera.position, .001);
    shot = { tangent: tangent * view.zoom, range: camera.position.distanceTo(focus.target), ground: true };
    framing = 0;
  }
  if (capture && !solar) {
    const tangent = (shot ? shot.tangent / vehicleFit : halfFovTangent) / (earth ? 1 : view.zoom);
    sample = terrestrialFrame(camera, view, date, sidereal, equatorialRotation, uniforms,
      point, vehicle, group.quaternion, 2 * Math.atan(tangent) / rad);
    subjectTarget = sample.targets.get("subject");
    pose = directCamera(capture, camera, sample);
    if (pose) {
      // From here on the terrain, ephemeris, lens and foreground must use
      // the same observer, including when starting from a ground station.
      uniforms.eye.value.copy(pose.position).multiplyScalar(.001);
      sun.copy(sample.targets.get("Sun").position).sub(pose.position).normalize();
      uniforms.moon.value.copy(sample.targets.get("Moon").position).sub(pose.position).normalize();
      if (earth) {
        uniforms.earthHeight.value = uniforms.eye.value.length() - 6371;
        group.position.copy(point).sub(uniforms.eye.value).multiplyScalar(1000);
      } else {
        camera.position.copy(pose.position).sub(sample.modelOrigin);
        group.position.set(0, 0, 0);
        // A camera left at a launch site can lose the vehicle behind
        // Earth. The sky pass writes no depth, so test the segment here.
        const delta = point.clone().sub(uniforms.eye.value);
        const along = T.MathUtils.clamp(-uniforms.eye.value.dot(delta) / (delta.lengthSq() || 1), 0, 1);
        const nearest = uniforms.eye.value.clone().addScaledVector(delta, along);
        group.visible = !vehicle.absent && nearest.length() >= 6370.999;
      }
    }
  }
  if (pose) {
    ground = uniforms.ground.value = uniforms.clearSky.value = false;
    shot = null;
    framing = 0;
  }
  profile?.phase("Sky updates");
  const lunarLesson = uniforms.lunarLesson.value = lunarViewActive(view);
  if (lunarLesson) {
    const axes = lunarAxes(date, sidereal, equatorialRotation);
    uniforms.lunarPole.value.copy(axes.pole);
    uniforms.lunarFace.value.copy(axes.face);
  } else if (lunarMission) {
    const moon = pos.artemis ? flight.moon : moonPosition(date);
    uniforms.lunarEye.value.copy(uniforms.eye.value).sub(moon);
    const axes = pos.flight.axes;
    if (axes) {
      uniforms.lunarPole.value.copy(axes.pole);
      uniforms.lunarFace.value.copy(axes.face);
      const focus = pos.flight.surface?.focus;
      if (focus) uniforms.lunarEye.value.addScaledVector(forward, focus.x * .001)
        .addScaledVector(up, (focus.y - 1.6) * .001).addScaledVector(right, focus.z * .001);
    } else {
      uniforms.lunarPole.value.copy(Y);
      uniforms.lunarFace.value.copy(moon).normalize().negate();
    }
    uniforms.moon.value.copy(uniforms.lunarEye.value).normalize().negate();
    if (pos.flight.local) uniforms.coastalLaunch.value = false;
  }
  if (uniforms.coastalLaunch.value && (!pos.flight.booster || pos.flight.starship)) {
    // Use the actual camera height, including the third-person offset.
    uniforms.earthHeight.value = Math.max(
      0.002,
      uniforms.eye.value.length() - 6371,
    );
    if (pos.flight.starship && !texasMap) {
      texasMap = mapTexture("/boca-chica.jpg");
      texasMap.anisotropy = 8;
    }
    if (!capeMap && !pos.flight.starship && !baikonur) {
      capeMap = renderer.capabilities.maxTextureSize >= 4096
        ? mapTexture("/cape-canaveral.webp") : loader.load("/cape-canaveral.webp");
      capeMap.anisotropy = 8;
    }
  }
  // Stay within WebGL's 16 fragment samplers. Share the street-light slot
  // for full daylight, or for the 1957 scene with street grids suppressed.
  // The chord to the limb bounds the change in dot(normal, sun).
  const eye = uniforms.eye.value;
  profile?.phase("Lightning");
  updateLightning(date, uniforms);
  profile?.phase("Sky uniforms");
  // Wrap in double precision before uploading. All ground noise frequencies
  // repeat an integer number of times in this two-kilometre cube.
  if (earth) uniforms.groundOrigin.value.set(eye.x % 2, eye.y % 2, eye.z % 2);
  const radius = Math.max(6371, eye.length());
  const limbChord = Math.sqrt(2 * (1 - 6371 / radius));
  uniforms.texas.value = !!pos.flight?.starship;
  uniforms.baikonur.value = !!baikonur;
  uniforms.soyuzWinter.value = !!(baikonur && pos.soyuz);
  // The regional photo fades on ascent. The Aral shoreline in the same
  // atlas stays available on every subsequent pass over Central Asia.
  if (baikonur && !steppeMap) steppeMap = sputnikAtlas(loader);
  const coastMap = baikonur ? steppeMap : uniforms.texas.value ? texasMap : capeMap;
  // At dusk the street-light texture takes this slot as the horizon
  // expands. Fade the Cape photograph before giving up its sampler.
  const daylightMargin = eye.dot(sun) / radius - 0.16 - limbChord;
  uniforms.coastWeight.value = baikonur || uniforms.texas.value ? 1 :
    T.MathUtils.smoothstep(daylightMargin, 0, .02);
  uniforms.capeReady.value = uniforms.coastalLaunch.value &&
    !!coastMap?.image && (baikonur || daylightMargin > 0);
  uniforms.surfaceDetail.value = uniforms.capeReady.value ? coastMap : streets;
  if (uniforms.capeReady.value) {
    // Subtract the centre of the regional photo before rounding to GPU
    // floats. Match groundDelta's angular units and north-positive UVs.
    const lon = Math.atan2(-eye.z, eye.x);
    const lat = Math.atan2(eye.y, Math.hypot(eye.x, eye.z));
    if (baikonur) {
      uniforms.coastEye.value.set(lon - 63.46 * rad, lat - 46.16 * rad);
    } else if (uniforms.texas.value) {
      uniforms.coastEye.value.set(lon + 97.154444 * rad,
        Math.asinh(Math.tan(lat)) - Math.asinh(Math.tan(25.996167 * rad)));
    } else {
      uniforms.coastEye.value.set(lon + 80.5774 * rad, lat - 28.5619 * rad);
    }
  }
  updateStarFrame(date, equatorialRotation, sidereal);
  if (!solar)
    updatePlanets(
      date,
      equatorialRotation,
      sidereal,
      uniforms.eye.value,
      uniforms.Sun.value,
      videoViewport?.locked,
    );
  if (!solar)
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
  const radiant = requested === "picked" && selectedRadiant();
  if (radiant) {
    const p = RotateVector(equatorialRotation, radiant);
    radiant.direction.set(p.x, p.z, -p.y).applyAxisAngle(Y, -sidereal);
  }
  if (
    !view.body &&
    (Object.hasOwn(moons, requested) ||
      requested === "Pluto" ||
      document.getElementById("object").selectedOptions[0]?.surfaceSite)
  ) {
    solarFrame(date, equatorialRotation, sidereal, view, camera, uniforms);
  }
  if (!pose && approach) camera.quaternion.slerp(approach.rotation, approach.turn);
  const markerDirection = !pose && pointCamera(
    camera,
    view,
    vertical,
    north,
    side,
    group.position,
    uniforms,
    remote,
  );
  // "See through" bypasses the local atmosphere. The eclipse is intrinsic
  // to the Moon and remains visible from orbit or through a hidden horizon.
  let column = 0;
  if (rayleigh.checked && !uniforms.clearSky.value) {
    if (ground && view.body) column = airColumns[view.body] ?? 0;
    else if ((ground || earth) && radius < 6431)
      column = Math.exp(-(radius - 6371) / 8);
  }
  uniforms.airColumn.value = column;
  uniforms.nightExposure.value = shot?.nightExposure ?? 0;
  const shadow = uniforms.eclipse.value;
  shadow.penumbra = 0;
  // Match the apparent solar radius for close eclipse views. The stylised
  // corona fades as the photosphere emerges from behind the lunar limb.
  const eclipse = view.skyEvent?.type === "eclipse";
  const disc = uniforms.solarDisc.value.set(.00465, 0);
  if (pose && !solar) {
    const star = sample.targets.get("Sun");
    disc.x = Math.min(1, star.radius / star.position.distanceTo(pose.position));
  }
  if (flight?.artemis2 && flight.local && lunarMission) {
    // Use the spacecraft’s apparent limb. A geocentric eclipse test
    // would miss the hour that Integrity spent in the Moon's shadow.
    const radius = Math.asin(1737.4 / uniforms.lunarEye.value.length());
    const exposed = uniforms.moon.value.angleTo(sun) + disc.x - radius;
    disc.y = 1 - T.MathUtils.smoothstep(exposed, -.001, .001);
  } else if (eclipse && requested === "Sun") {
    disc.x = 695700 / uniforms.Sun.value.length();
    const exposed = uniforms.moon.value.distanceTo(sun) + disc.x - uniforms.moonRadius.value;
    if (view.skyEvent.kind === "total") disc.y = 1 - T.MathUtils.smoothstep(exposed, 0, .00008);
  }
  // A calendar eclipse still needs the Moon's shadow in low quality mode.
  if ((rayleigh.checked || eclipse) && (!solar || view.body === "Earth")) {
    shadow.update(uniforms.Moon.value, uniforms.Sun.value, 1737.4, 6371, "Earth");
    if (shadow.penumbra) shadow.offset.applyAxisAngle(Y, -sidereal);
  }
  if (trackingRemote) group.visible = !remote.hidden || uniforms.clearSky.value;
  if (vehicle.absent) group.visible = false;
  const guidedShot = document.body.hasAttribute("data-chaptered") &&
    (lunarMission || view.body || eclipse || view.skyEvent?.type === "zodiac");
  const zoom = pose ? halfFovTangent / Math.tan(pose.fov * rad / 2)
    : (earth || (view.body === "Earth" && view.pair?.orbit) ? 1 : view.zoom)
      * (guidedShot && !videoViewport ? lunarFrame.scale : 1);
  if (!earth && !pose) alignOrbit(view, camera, solarOrbiter ?? group);
  camera.fov = (2 * Math.atan((shot ? shot.tangent / vehicleFit : halfFovTangent) / zoom)) / rad;
  // The editor can request the current shot without taking over. Include
  // tracking and any orbital reframing applied after the initial sample.
  if (sample && !pose) {
    sample.rotation.copy(camera.quaternion);
    if (sample.modelRotation) sample.rotation.premultiply(sample.modelRotation);
    if (!view.body && !ground) sample.position.copy(sample.modelOrigin).add(camera.position);
    sample.fov = camera.fov;
  }
  // The station alone needs only a tight depth range around its ~110 m span.
  const distance = camera.position.distanceTo(group.position);
  camera.near = view.body ? (pose && solar ? .04 : 1) : Math.max(0.1, distance - 80);
  camera.far = view.body ? 2000000 : distance + 80;
  if (train.visible) {
    camera.near = missionNear(distance);
    camera.far = distance + 15000 * trainScale;
  }
  if (overPad) {
    // Only the site is visible in the general onboard views. Above the
    // tallest mast, move the near plane out with the receding terrain.
    const clearance = (eye.length() - 6371) * 1000 - 50;
    camera.near = Math.max(.1, clearance * .25);
    camera.far = 16000;
  }
  if (launch && group.visible) {
    const height = lunarMission && flight.local
      ? uniforms.lunarEye.value.length() - 1737.4
      : eye.length() - 6371;
    camera.near = missionNear(distance, shot, flight.cameraId, height * 1000);
    camera.far = distance + (shuttle && flight.pose.field ? 47000 : 16000);
    if (flight.columbia) camera.far += (flight.eagle ?? flight.columbia).offset.length();
  }
  if (pose && !view.body) {
    // A free camera can move right up to the rig or look back across a
    // launch site that lies well in front of the vehicle.
    const height = lunarMission && flight.local
      ? uniforms.lunarEye.value.length() - 1737.4 : eye.length() - 6371;
    camera.near = Math.max(.04, Math.min((distance - 130) * .1, height * 250), distance - 16000);
    camera.far = Math.max(camera.far, distance + 16000);
    // The cinematic camera can leave the primary Apollo vehicle and
    // approach its companion, kilometres in front of the old near plane.
    if (flight?.columbia) {
      const other = sample.targets.get(flight.eagle ? "Eagle" : "Columbia");
      if (other) camera.near = Math.min(camera.near, Math.max(.04, pose.position.distanceTo(other.position) - 130));
    }
  }
  // Shift the frustum, keeping the station, sky and Earth on the same
  // projection without rotating the camera out of its selected mode.
  replayLift = 0;
  const dockSide = dock === "left" ? 1 : dock === "right" ? -1 : 0;
  replayShift = dockSide * panelWidth / (2 * innerHeight);
  // A docked guide shares the timeline's footprint. Only a separate,
  // automatically positioned guide needs extra room beside the vehicle.
  if (separateGuide) {
    const room = innerWidth - Math.abs(dockSide) * panelWidth;
    const margin = Math.max(0, guideWidth + 90 + innerHeight * .24 - room / 2);
    // A part close-up needs less lateral space than the full vehicle.
    // Keep it between the engine readout and the guide.
    replayShift -= Math.min(margin, room * .17) * (.6 + .4 * framing) / innerHeight;
    if (pos.sputnik && flight.cameraId === "core") {
      // The nose climbs past the guide. As the vehicle levels out,
      // move the bells clear of the telemetry before engine cutoff.
      replayShift += .114 * T.MathUtils.smoothstep(flight.t, 170, 228) - .066;
    }
  }
  if (launch && mode === "third" && dockSide &&
      missionPanel.parentElement.hasAttribute("data-compact-mission")) {
    // The engines and track occupy the left edge of the remaining view.
    if (compactLift) replayLift = compactLift;
    else replayShift += Math.min(localVehicle ? 14 : 65, (innerWidth - panelWidth) * 0.08) / innerHeight;
  }
  if (launch && mode === "third" && dock === "bottom") {
    replayLift = 0.1;
    if (flight.starship && flight.deployed) replayLift *= 1 - T.MathUtils.smoothstep(flight.age, 75, 90);
    else if (flight.payload && !flight.starship) replayLift *= 1 - T.MathUtils.smoothstep(flight.t, flight.e.end - 15, flight.e.end);
    if (view.pair?.apollo) replayLift = .09;
    else if (shot) replayLift = 0.115;
    else if (lunarMission)
      replayLift = 0.123 + 0.08 * (flight.plumeView ?? 0) - 0.245 * flight.chute;
    if (missionPanel.parentElement.hasAttribute("data-compact-mission")) {
      replayLift = Math.max(replayLift, panelHeight / (2 * innerHeight));
      if (innerWidth < 360 && innerHeight < 740)
        replayShift += innerWidth * 0.12 / innerHeight;
    }
  }
  if (!uiHidden && !lessonPanel.hidden) {
    replayShift += lessonOffset / innerHeight;
    replayLift += (lunarLesson || guidedShot ? lunarFrame.lift : lessonLift) / innerHeight;
  }
  const shake = !pose && launch && group.visible && (shot?.ground || ground) && !reduceMotion.matches
    ? launchRumble(flight.t, flight.e.ignite, distance)
    : null;
  camera.setViewOffset(
    camera.aspect,
    1,
    pose ? 0 : -view.offset.x * framing / 2 - replayShift + (shake?.x ?? 0),
    pose ? 0 : view.offset.y * framing / 2 + replayLift + (shake?.y ?? 0),
    camera.aspect,
    1,
  );
  frameCapture(camera, view);
  camera.updateMatrixWorld();
  if (capture?.focusTarget) {
    const key = capture.focusTarget;
    if (lens) capture.focusPower = focusPlane(camera, lens.offset, lens.radius);
    else if (pose && sample.targets.get(key)?.vehicle)
      capture.focusPower = focusPlane(camera, sample.targets.get(key).position.clone().sub(pose.position));
    else if (key === "subject" && subjectTarget)
      capture.focusPower = focusPlane(camera, group.position.clone().sub(camera.position));
    else if (key === "Earth" && (!solar || view.body === "Earth"))
      capture.focusPower = focusPlane(camera, eye.clone().multiplyScalar(-1000), 6371000);
    // Distant bodies in the sky pass have no depth writes.
    else if (key !== "subject") capture.focusPower = 0;
  }
  if (markerDirection) markSkyTarget(camera, markerDirection);
  if (lunarLesson) markLunarView(camera, uniforms);
  markPlanetView(view, camera, uniforms);
  markLandmark(camera, !uiHidden && landmark);
  if (view.pair?.apollo) markApollo(camera, view.pair);
  if (view.skyEvent?.type === "conjunction") markConjunction(camera, view.skyEvent.other, uniforms);
  profile?.phase("Trajectory & links");
  drawTrajectory(camera, view.pair);
  const receiver = !view.body && !pos.flight && !trackingRemote &&
    (view.station ?? focusedReceiver());
  drawStationLink(camera, mode, point, eye, receiver);
  const showWeb = !trackingRemote && !ground && !view.body;
  const rocket = showWeb && pos.rocketLinks?.length
    ? { links: pos.rocketLinks, anchor: rocketAnchor(flight, group.quaternion) } : null;
  drawStarlinkWeb(camera, point, showWeb && pos.links, mode !== "third", launch ? 1 : trainScale, rocket);
  profile?.phase("Labels");
  const earthOrbit = view.body === "Earth";
  const detailBody = view.subject?.parent ?? view.body;
  const subject = uniforms.bodies?.[detailBody];
  if ((lunarMission && pos.flight.local) || uiHidden || (view.body && !earthOrbit && ground) || uniforms.clearSky.value)
    document.getElementById("labels").style.visibility = "hidden";
  else {
    document.getElementById("labels").style.visibility = "";
    drawLabels(camera, uniforms.eye.value, view, group, subject);
  }
  profile?.phase("Terrain tiles");
  updatePlanetDetail(
    subject?.orientation ? detailBody : null,
    (subject?.radius ?? 0) * camera.projectionMatrix.elements[5] * uniforms.viewportHeight.value / 2,
  );
  const missionView =
    pos.flight && !pos.absent && mode === "third" && !view.body;
  updateTiles(
    camera,
    uniforms.eye.value,
    sun,
    // Keep terrain streaming during ascent and accelerated mission replay.
    uniforms.launchSky.value < 1 &&
      (!solar || earthOrbit) &&
      !ground &&
      !uniforms.clearSky.value &&
      (missionView || Math.abs(rate) <= 10),
    missionView && !lunarMission && !localVehicle && !pos.flight.starship
      ? {
          mission: pos.mission,
          state: pos.flight,
          right,
          rate: rate || Number(document.getElementById("rate").value),
          followBooster: document.getElementById("followBooster").checked,
        }
      : null,
    frameStep,
  );
  profile?.phase("Target marker");
  const marker = document.getElementById("target");
  if (ground && !view.body && !trackingRemote) {
    const screen = group.position.clone().project(camera);
    const hidden =
      screen.z > 1 ||
      screen.z < -1 ||
      Math.abs(screen.x) > 0.95 ||
      Math.abs(screen.y) > 0.93 ||
      (elevation < 0 && !lock) ||
      (zoom > 100 && elevation >= 0);
    if (marker.hidden !== hidden) marker.hidden = hidden;
    marker.style.left = 50 + screen.x * 50 + "%";
    marker.style.top = 50 - screen.y * 50 + "%";
    marker.classList.toggle("below", elevation < 0);
    const label = elevation < 0 ? "ISS below horizon" : "ISS";
    if (marker.dataset.label !== label) marker.dataset.label = label;
  } else if (!marker.hidden) marker.hidden = true;
  // Early depth rejection saves cloud shading behind opaque models. The
  // ISS uses alpha-to-coverage, which only paid off at high pixel counts.
  const spacecraftFirst =
    group.visible && !group.userData.needsBackground &&
    (!station?.visible || highResolution) &&
    !ground && !solar && !trackingRemote && !lunarMission && !launch && !uniforms.extraBody;
  const lunarSky = lunarLesson && !!view.skyEvent.field;
  const discPixels = lunarLesson
    ? uniforms.moonRadius.value * camera.projectionMatrix.elements[5] * uniforms.viewportHeight.value : 0;
  uniforms.nearMoon.value = lunarSurface.prepare(lunarMission && pos.flight.local, discPixels, frameStep);
  uniforms.pressForeground.value = !!shot && (flight.cameraId === "press" || !!shot.shoreRight) &&
    group.visible && lunarMission && !uniforms.clearSky.value;
  profile?.beginDraws(renderer.info);
  // Finish the offscreen cloud pass before starting the multisampled
  // canvas. Switching targets mid-scene can force a store and reload.
  if (!solar || earthOrbit) prepareClouds(profile, date, rate);
  profile?.phase("Clear", true);
  renderer.clear();
  const skyOccluded = !solar && !ground && !lunarMission && !uniforms.clearSky.value &&
    !uniforms.launchSky.value && earthFillsFrame(eye);
  if ((solar || mode !== "bird") && !skyOccluded) {
    profile?.phase("Constellations", true);
    const chart = lunarSky || view.skyEvent?.type === "zodiac";
    if (!uiHidden) drawPatterns(renderer, camera, chart ? date : null, chart ? view.skyEvent : null);
    profile?.phase("Stars", true);
    renderStars(renderer, camera, zoom, videoViewport?.width);
    if (radiant && ground && !solar && isTracking())
      renderMeteors(renderer, camera, radiant, vertical, sun, date);
    if (solar) {
      profile?.phase("Solar system", true);
      const planets = renderSolar(renderer, camera);
      if (solarOrbiter?.userData.detail) profile?.phase("Orbiter", true);
      drawDetailedOrbiter(renderer, camera, solarOrbiter);
      if (earthOrbit) {
        drawBackground(profile);
      } else if (view.body !== "Sun") {
        profile?.phase("Lens flare", true);
        renderFlare(renderer, camera, uniforms, planets, {
          bodies: uniforms.bodies,
          orbiter: solarOrbiter?.userData.detail?.scene,
        });
      }
      if (ground && !uniforms.clearSky.value) {
        if (column) profile?.phase("Transmission", true);
        renderTransmission(renderer, camera, vertical, column);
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
        drawFleet();
      }
      if (earthOrbit) {
        profile?.phase("Lens flare", true);
        renderFlare(renderer, camera, uniforms, group.visible ? scene : null);
      }
      finishFrame({ profile, solar: view.body === "Sun", eye: earthOrbit ? eye : null });
      return;
    }
    profile?.phase("Planets", true);
    renderPlanets(renderer, camera, uniforms, videoViewport);
    if (uniforms.extraBody && !uniforms.siteTarget) {
      profile?.phase("Solar system", true);
      renderSolar(renderer, camera);
    }
    if (column) profile?.phase("Transmission", true);
    renderTransmission(renderer, camera, vertical, column);
  }
  if (spacecraftFirst) {
    profile?.phase("Spacecraft", true);
    drawFleet();
  }
  drawBackground(profile, spacecraftFirst);
  if (uniforms.nearMoon.value) {
    profile?.phase("Lunar surface", true);
    lunarSurface.draw(renderer, camera);
  }
  if (!spacecraftFirst) profile?.phase(launch ? "Vehicle updates" : "Spacecraft", !launch);
  if ((ground || trackingRemote) && group.visible) {
    // Keep the shadow projection close to the origin at telescope zoom.
    camera.position.sub(group.position);
    group.position.set(0, 0, 0);
    camera.updateMatrixWorld();
  }
  orbitModel = inspectionRoot = group;
  // A mission replaces the fleet for this frame. Only the scene we drew
  // can eclipse the Sun, including detached stages and fairing halves.
  let foreground = group.visible || train.visible ? scene : null;
  if ((group.visible || overPad) && localVehicle && !trackingRemote) {
    const draw = shuttle ? drawSTS31 : pos.soyuz ? drawSoyuz : pos.vostok ? drawVostok : drawSputnik;
    const model = draw(renderer, camera, flight, uniforms, profile, overPad);
    foreground = model.scene;
    orbitModel = overPad ? null : model.vehicle;
    if (subjectTarget) subjectTarget.model = orbitModel;
    inspectionRoot = model.world;
  } else if (group.visible && lunarMission) {
    if (pos.artemis) {
      const artemis = drawArtemis(renderer, camera, flight, group.quaternion, sun, profile);
      foreground = artemis.scene;
      orbitModel = artemis.vehicle;
      inspectionRoot = artemis.scene;
      if (subjectTarget) subjectTarget.model = orbitModel;
    } else if (flight.surface) {
      foreground = drawGriffin(renderer, camera, flight, group.quaternion, sun, profile, subjectTarget);
      orbitModel = inspectionRoot = null;
    } else {
      const apollo = drawApollo(renderer, camera, flight, group.quaternion, sun, profile);
      foreground = apollo.scene;
      orbitModel = apollo.vehicle;
      if (subjectTarget) subjectTarget.model = orbitModel;
      inspectionRoot = apollo.world;
      if (sample?.targets.has("Eagle")) {
        sample.targets.get("Eagle").model = apollo.lm;
        sample.targets.get("Columbia").model = apollo.csm;
      }
    }
    if (uniforms.pressForeground.value) {
      basin.material.uniforms.pressRight.value = shot.shoreRight || pressRight;
      basin.material.uniforms.seconds.value = flight.t;
      profile?.phase("Press basin", true);
      renderer.render(basin, camera);
    }
  } else if (group.visible && launch) {
    const draw = flight.starship ? (starshipDraw ??= createStarship()) : (launchDraw ??= createFalcon(vehicle.mission));
    foreground = draw(renderer, camera, flight, group.quaternion, sun, profile, subjectTarget);
  } else if (group.visible) {
    if (!spacecraftFirst) drawFleet();
    if (subjectTarget) subjectTarget.model = group;
  }
  profile?.phase("Lens flare", true);
  if (view.skyEvent?.type !== "zodiac") renderFlare(renderer, camera, uniforms, foreground);
  finishFrame({ profile, eye });
  return elevation;
}
