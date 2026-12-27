import * as T from "three";
import moons from "../../data/moons.json";
import { auroraUniforms } from "./planet-aurora.js";
import emission from "../shaders/planet-aurora.glsl?raw";
import shader from "../shaders/surface.glsl?raw";
import rayleigh from "../shaders/rayleigh.glsl?raw";

// Planetocentric latitude and east longitude, in degrees.
export const sites = {
  Mars: [
    ["Pathfinder · Sojourner", 19.13, -33.22],
    ["Jezero Crater", 18.44, 77.45],
    ["Gale Crater", -4.59, 137.44],
    ["Olympus Mons", 18.65, -133.8],
  ],
  Moon: [
    ["Apollo 11 · Tranquility Base", 0.67416, 23.47314],
    ["Apollo 12", -3.0128, -23.4219],
    ["Apollo 15", 26.13239, 3.6333],
    ["Apollo 17", 20.19, 30.77],
  ],
};
const clouds = ["Jupiter", "Saturn", "Uranus", "Neptune"];
export function defaultSite(body) {
  return (
    sites[body]?.[0] ?? [
      clouds.includes(body)
        ? "Cloud tops"
        : body === "Sun"
          ? "Photosphere"
          : "Prime meridian",
      0,
      0,
    ]
  );
}
export function localTargets(body) {
  const family = moons[body]?.[0] || body;
  return [
    "Earth",
    "Pluto",
    ...Object.keys(moons).filter((key) => moons[key][0] === family),
  ].filter((key) => key !== body);
}

// Display-space zenith, horizon, surface and haze strength.
const palettes = {
  Mars: [0xa96949, 0xffcd99, 0xc0744b, 0.92],
  Venus: [0xb47b26, 0xffdc85, 0x975326, 1],
  Titan: [0x9b591f, 0xefaf55, 0x86542d, 1],
  Jupiter: [0x614539, 0xffe3b4, 0xd8a580, 0.91],
  Saturn: [0x987340, 0xffebae, 0xe4c07f, 0.94],
  Uranus: [0x307486, 0xb6f3f7, 0x6fc6cb, 0.95],
  Neptune: [0x173b92, 0xa9d0fa, 0x4e70c6, 0.9],
  Sun: [0x822400, 0xffb441, 0xff8722, 1],
  Pluto: [0x040916, 0x779ae0, 0xd5b69f, 0.12],
  Triton: [0x010206, 0x6787bc, 0xe4c5bd, 0.05],
  Io: [0, 0, 0xffc153, 0],
  Europa: [0, 0, 0xe5cfb8, 0],
};
const uniforms = Object.fromEntries(
  ["up", "north", "east", "sun", "zenith", "rim", "soil", "params"].map((k) => [
    k,
    { value: new T.Vector3() },
  ]),
);
uniforms.planetFrame = { value: new T.Matrix3() };
uniforms.eyeHeight = { value: 2 };
const overlay = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec3 ray;
 void main(){
 gl_Position=vec4(position.xy,0.,1.);
 ray=transpose(mat3(viewMatrix))*(inverse(projectionMatrix)*vec4(position.xy,0.,1.)).xyz;
 }`,
    fragmentShader: emission + rayleigh + shader,
  }),
);
overlay.frustumCulled = false;

// Attenuate the sky behind the surface in one pass, including stars, rings
// and telescope discs. Terrain, clouds and the UI keep their own colours.
const column = { value: 0 };
const zenith = { value: new T.Vector3() };
const extinction = new T.Mesh(overlay.geometry, new T.ShaderMaterial({
  uniforms: { column, zenith },
  transparent: true,
  blending: T.MultiplyBlending,
  premultipliedAlpha: true,
  depthTest: false,
  depthWrite: false,
  vertexShader: overlay.material.vertexShader,
  fragmentShader: rayleigh + `
    varying vec3 ray;
    uniform float column;
    uniform vec3 zenith;
    void main() {
      float h = dot(normalize(ray), zenith);
      gl_FragColor = vec4(transmission(column * extraAirMass(h)), 1.);
    }`,
}));
extinction.frustumCulled = false;

export function renderTransmission(renderer, camera, up, strength) {
  if (!strength) return;
  column.value = strength;
  zenith.value.copy(up);
  renderer.render(extinction, camera);
}

let surfaceBody;
export function surfaceFrame(view, orientation, radius, sky) {
  if (surfaceBody !== view.body) {
    surfaceBody = view.body;
    Object.assign(uniforms, auroraUniforms(surfaceBody, sky));
    uniforms.airColumn = sky.airColumn;
  }
  uniforms.planetFrame.value.setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(orientation)).transpose();
  const [, lat, lon] = view.surfaceSite;
  uniforms.eyeHeight.value = 2 + 250 * (view.departure?.remaining ?? 0) ** 3;
  const up = new T.Vector3()
    .setFromSphericalCoords(
      1,
      ((90 - lat) * Math.PI) / 180,
      ((90 + lon) * Math.PI) / 180,
    )
    .applyQuaternion(orientation);
  const east = new T.Vector3(
    -Math.sin((lon * Math.PI) / 180),
    0,
    -Math.cos((lon * Math.PI) / 180),
  ).applyQuaternion(orientation);
  const north = up.clone().cross(east);
  const body = view.body;
  const [top, horizon, base, density] = palettes[body] ?? [0, 0, 0xaea9a4, 0];
  for (const [key, value] of Object.entries({
    zenith: top,
    rim: horizon,
    soil: base,
  }))
    uniforms[key].value.fromArray(
      new T.Color(value).convertLinearToSRGB().toArray(),
    );
  uniforms.up.value = up;
  uniforms.east.value = east;
  uniforms.north.value = north;
  const seed =
    [...body].reduce((a, c) => a + c.charCodeAt(0), 0) + lat * 1.7 + lon * 0.6;
  uniforms.params.value.set(
    density,
    seed,
    body === "Sun" ? 2 : clouds.includes(body) ? 1 : 0,
  );
  return {
    up,
    north,
    side: east,
    offset: up.clone().multiplyScalar(radius + uniforms.eyeHeight.value / 1000),
  };
}
export function renderSurface(renderer, camera, sun) {
  uniforms.sun.value.copy(sun);
  renderer.render(overlay, camera);
}
