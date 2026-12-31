import * as T from "three";
import {
  basePeriod,
  lunarRelief,
  moonMetres,
} from "../spacecraft/lunar-relief.js";
import {
  landingLatitude,
  landingLongitude,
} from "../spacecraft/apollo-descent.mjs";
import fragmentShader from "../shaders/lunar-globe.glsl?raw";

// The Earth shader already fills WebGL's minimum texture-unit budget.
// When the observer is near the Moon it is always in front of the Earth,
// so render it separately and share the sky camera and lighting.
export function lunarGlobe(sky) {
  const origin = new T.Vector2();
  const east = new T.Vector3(),
    pole = new T.Vector3();
  const uniforms = {
    inv: sky.inv,
    cam: sky.cam,
    sun: sky.sun,
    moonMap: sky.moonMap,
    lunarEye: sky.lunarEye,
    lunarFace: sky.lunarFace,
    lunarPole: sky.lunarPole,
    detailMap: { value: sky.moonMap.value },
    detailMix: { value: 0 },
    reliefMap: { value: null },
    period: { value: basePeriod },
    eyeHeight: { value: 0 },
    groundOrigin: { value: origin },
  };
  const globe = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      fragmentShader,
      vertexShader: `varying vec2 screen;
      void main(){screen=position.xy;gl_Position=vec4(screen,1.,1.);}`,
    }),
  );
  globe.frustumCulled = false;
  const preview = sky.moonMap.value;
  let detail, ready, age;
  function prepare(active, discPixels, frameStep) {
    // Share the 8K map with the Earth telescope without allocating another
    // sampler or constructing near-surface terrain for a distant observer.
    sky.moonMap.value = discPixels && detail?.image ? detail : preview;
    const eye = sky.lunarEye.value;
    const height = eye.length() - moonMetres / 1000;
    if (!discPixels && (!active || height > 5000)) {
      if (detail) {
        detail.dispose();
        detail = null;
        uniforms.detailMap.value = sky.moonMap.value;
        uniforms.detailMix.value = 0;
      }
      return false;
    }
    if (!detail) {
      // The full equirectangular map spans π projected diameters. Keep the
      // small map for wide sky shots, and prefetch before a close approach.
      if (discPixels && Math.PI * discPixels < 1536) return false;
      // Retain the normal map and 2K imagery if the large image is unavailable.
      detail = new T.TextureLoader().load("/planets/detail/moon.jpg", (map) => {
        if (map !== detail) return;
        map.wrapS = T.RepeatWrapping;
        map.anisotropy = 4;
        uniforms.detailMap.value = map;
        ready = performance.now();
        age = 0;
      });
    }
    if (discPixels || height >= 3000) return false;
    uniforms.reliefMap.value ??= lunarRelief().texture;
    east.crossVectors(sky.lunarPole.value, sky.lunarFace.value).normalize();
    pole.crossVectors(sky.lunarFace.value, east);
    const lon = Math.atan2(eye.dot(east), eye.dot(sky.lunarFace.value));
    const lat = Math.asin(
      T.MathUtils.clamp(eye.dot(pole) / eye.length(), -1, 1),
    );
    origin.set(
      (landingLongitude - lon) * moonMetres,
      (lat - landingLatitude) * moonMetres,
    );
    uniforms.eyeHeight.value = Math.max(0.0001, height);
    if (uniforms.detailMap.value === detail) {
      age = frameStep == null ? performance.now() - ready : age + frameStep;
      uniforms.detailMix.value =
        T.MathUtils.smoothstep(age, 0, 850) *
        (1 - T.MathUtils.smoothstep(height, 800, 3000));
    }
    return true;
  }
  return {
    prepare,
    draw: (renderer, camera) => renderer.render(globe, camera),
  };
}
