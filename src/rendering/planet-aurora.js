import * as T from "three";
import emission from "../shaders/planet-aurora.glsl?raw";

// Approximate centred dipoles for illustrative auroras. Oval radius and
// shell height are expressed in equatorial radii.
function profile(colour, tilt, longitude, oval, height) {
  return {
    tint: new T.Color(colour).convertLinearToSRGB(),
    axis: new T.Vector3().setFromSphericalCoords(
      1, T.MathUtils.degToRad(tilt), T.MathUtils.degToRad(90 + longitude),
    ),
    oval,
    height,
  };
}

const profiles = {
  // Zero height marks surface X-ray fluorescence. Venus and Mars have
  // no global magnetic oval. Earth uses this profile only as a distant globe.
  Mercury: profile(0xc981ff, 0, 0, .44, 0),
  Venus: profile(0x8ef7ac, 0, 0, 0, .025),
  Earth: profile(0x36ff85, 9.21, -72.76, .35, .05),
  Mars: profile(0x5dff98, 0, 0, 0, .045),
  Jupiter: profile(0x977aff, 10, -160, .25, .018),
  Saturn: profile(0x52ffe1, 0, 0, .24, .023),
  Uranus: profile(0x8bb0ff, 59, 53, .21, .04),
  Neptune: profile(0x4dfff5, 47, -72, .23, .04),
};

const dark = profile(0, 0, 0, 0, 0);

export function auroraUniforms(name, sky) {
  return {
    aurora: { value: profiles[name] ?? dark },
    crustal: { value: name === "Mars" },
    nightOnly: { value: name === "Earth" },
    auroraTime: sky.auroraTime,
    auroraEnabled: sky.auroraEnabled,
    auroraNoise: sky.cloudNoise,
  };
}

export function auroraShell(mesh, sky) {
  if (!profiles[mesh.name]) return;
  const shell = new T.Mesh(mesh.geometry, new T.ShaderMaterial({
    uniforms: {
      ...auroraUniforms(mesh.name, sky),
      sunlight: { value: mesh.userData.sunlight },
    },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      uniform vec3 sunlight;
      varying vec3 point, sight, localSun;
      void main() {
        point = position;
        vec4 eye = modelViewMatrix * vec4(position, 1.);
        sight = inverse(mat3(modelViewMatrix)) * eye.xyz;
        localSun = normalize(inverse(mat3(modelMatrix)) * sunlight);
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: emission + `
      varying vec3 point, sight, localSun;
      void main() {
        vec3 p = normalize(point), d = normalize(sight);
        float r = 1. + aurora.height;
        float b = -dot(p, d) * r;
        // Stop at the opaque globe, or cross the far limb on grazing rays.
        float disc = b*b - (r*r - 1.);
        float span = disc > 0. ? b - sqrt(disc) : 2.*b;
        vec3 glow = aurora.height == 0. ? emissionAt(p, localSun)
          : curtain(p*r, d, span, localSun);
        gl_FragColor = vec4(glow, 1.);
      }`,
  }));
  shell.scale.setScalar(1 + profiles[mesh.name].height);
  shell.renderOrder = -1; // Saturn's foreground rings cover the emission.
  mesh.add(shell);
  return shell;
}
