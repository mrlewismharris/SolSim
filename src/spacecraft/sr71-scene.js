import { directAircraft } from "../rendering/cinematic-frame.js";
import { aimAircraft } from "../camera/guide-focus.mjs";
import * as T from "three";
import { cameraTime, frameCapture } from "../camera/photo.js";
import { airframeRotation, sr71Frame } from "../camera/sr71-broadcast.mjs";
import { createSR71Model } from "./sr71-model.js";
import { prepareSR71Terrain } from "./sr71-terrain.js";
import { createTanker } from "./sr71-tanker.js";
import { fieldLight } from "./wright-daylight.js";

// The visible horizon dips almost five degrees below horizontal at
// 80,600 feet. Thin the overhead air column independently of the limb.
// Colours are linear RGB. The fog and the sky share the same horizon.
function skyDome() {
  const material = new T.ShaderMaterial({
    depthTest: false, depthWrite: false, side: T.BackSide,
    uniforms: {
      sun: { value: new T.Vector3() }, horizon: { value: new T.Color() },
      altitude: { value: 0 },
    },
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        // Put every sky vertex on the far plane. At a four-centimetre
        // camera near limit the usual z/w can round outside the frustum.
        gl_Position.z = gl_Position.w;
      }`,
    fragmentShader: `
      uniform vec3 sun, horizon;
      uniform float altitude;
      varying vec3 ray;
      void main() {
        vec3 d = normalize(ray);
        float mu = clamp(dot(d,sun),0.,1.);
        float dip = sqrt(max(0.,1.-pow(6371./(6371.+altitude),2.)));
        float a = max(0., d.y+dip);
        float density = exp(-altitude/7.4);
        float slant = exp(-a*(5.+18.*(1.-density)));
        vec3 zenith = mix(vec3(.001,.003,.012),vec3(.042,.173,.423),density);
        vec3 blue = mix(vec3(.015,.14,.401),vec3(.21,.432,.74),density);
        vec3 color = mix(zenith,blue,sqrt(slant));
        color = mix(color,horizon,pow(slant,2.5));
        float glow = .035*pow(mu,5.)+.16*pow(mu,32.)+.63*pow(mu,530.);
        color += vec3(1.,.91,.79)*(glow*(.35+density)+2.8*smoothstep(.999978,.99999,mu));
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new T.Mesh(new T.SphereGeometry(790000,64,32), material);
  sky.renderOrder = -100;
  return sky;
}

function setup() {
  const scene = new T.Scene();
  const plane = createSR71Model(), tanker = createTanker(), terrain = prepareSR71Terrain();
  const sky = skyDome();
  const sun = fieldLight(scene);
  Object.assign(sun.shadow.camera, { left:-24, right:24, bottom:-24, top:24, near:2, far:125 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = .019;
  scene.fog = new T.FogExp2(0xc8d6e5);
  scene.add(plane.group, tanker.body, terrain.group, sky);
  const source = { label: "FAI pilot interview", url: "https://old.fai.org/records/news-of-records/41655-eldon-joersz-meet-the-fastest-man-in-the-air" };
  plane.group.userData.inspection = {
    name: "Lockheed SR-71A", facts: "61-7958 · 28 July 1976", source, viewOnly: true,
    description: "Eldon Joersz flew in front and George Morgan navigated from the rear cockpit. Their two passes averaged 3,529.56 km/h over the Edwards course.",
  };
  plane.group.traverse(node => {
    if (node.name.endsWith("spike")) node.userData.inspection = {
      name: node.name, facts: "Variable geometry inlet", source, viewOnly: true,
      description: "The cone moves aft as the aircraft accelerates. If the inlet loses its shock pattern, airflow to the engine drops and the aircraft can yaw abruptly.",
    };
  });
  return { scene, plane, tanker, terrain, sky, sun };
}

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let model;
export function drawSR71(renderer, camera, f, view, layout, daylight) {
  model ??= setup();
  const { scene, plane, terrain, tanker, sky, sun } = model;
  plane.update(f);
  plane.group.rotation.copy(airframeRotation(f));
  tanker.update(f);
  tanker.body.position.applyQuaternion(plane.group.quaternion);
  tanker.body.quaternion.copy(plane.group.quaternion);
  const { bottom } = layout;
  // The instruments occupy the lower left. The guide sits above the
  // right wing on a wide screen, so share part of its column horizontally.
  const extra = T.MathUtils.smoothstep(innerWidth-layout.left-layout.right, 400, 660);
  const left = layout.left + (layout.left && !bottom ? 154*extra : 0);
  const right = Math.max(0,layout.right - (layout.right > 360 ? 56*extra : 0));
  const room = layout.room ?? {
    width: Math.max(.26,(innerWidth-left-right)/innerHeight),
    height: Math.max(.22,1-(bottom+139)/innerHeight),
  };
  let progress = 0;
  const focus = f.guideFocus;
  if (focus?.key === "unstart" && view.mode === "third") {
    const now = cameraTime(view);
    focus.start ??= now;
    progress = reduced.matches ? 1 : T.MathUtils.smootherstep(now-focus.start, 120, 1720);
  }
  const shot = sr71Frame(f, view, room, progress);
  const framing = aimAircraft(camera, shot, view, room, layout.landmark, progress);
  const shift = (left-right)/(2*innerHeight);
  const lift = (bottom + (layout.left ? 62*extra : 0))/(2*innerHeight);
  camera.setViewOffset(camera.aspect, 1, -view.offset.x*framing/2-shift,
    view.offset.y*framing/2+lift, camera.aspect, 1);
  directAircraft(camera, view, plane.group, f, 17);
  frameCapture(camera, view);
  camera.updateMatrixWorld();
  terrain.update(f, camera);
  sun.position.copy(daylight).multiplyScalar(60);
  const high = T.MathUtils.smoothstep(f.altitude, 0, 24);
  sun.intensity = 2.49 + .62*high;
  scene.environmentRotation.y = -Math.atan2(daylight.z,daylight.x);
  scene.environmentIntensity = .49 - .16*high;
  scene.fog.color.setRGB(.73-.21*high, .776-.085*high, .826+.075*high);
  scene.fog.density = 1.93 / (42000 + 15000*f.altitude);
  sky.position.copy(camera.position);
  const u = sky.material.uniforms;
  u.altitude.value = f.altitude;
  u.sun.value.copy(daylight);
  u.horizon.value.copy(scene.fog.color);
  renderer.clear();
  renderer.render(scene, camera);
  return { shift, lift, plane: plane.group, scene };
}
