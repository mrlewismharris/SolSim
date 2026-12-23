import * as T from "three";
import { events as e } from "./apollo-events.mjs";
import dust from "../shaders/apollo-dust.glsl?raw";

const smooth = T.MathUtils.smoothstep;

// Two shallow sheets give parallax from a low camera without a cloud of
// smoke hanging in vacuum. The origin follows the engine over the terrain.
export function lunarDust(surface, turbulence) {
  const seconds = { value: 0 },
    strength = { value: 0 },
    clearance = { value: 0 };
  const spray = new T.Group();
  surface.add(spray);
  const geometry = new T.RingGeometry(0.05, 22, 96, 24).rotateX(-Math.PI / 2);
  for (const layer of [0, 1]) {
    const material = new T.ShaderMaterial({
      uniforms: {
        turbulence,
        seconds,
        strength,
        clearance,
        layer: { value: layer },
      },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: `
        varying vec2 ground;
        uniform float layer;
        void main() {
          ground = position.xz;
          float r = length(ground);
          float height = .045 + r * (.05 + .115*layer) * (1. - r/23.);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(ground.x,height,ground.y,1.);
        }`,
      fragmentShader: dust,
    });
    const fan = new T.Mesh(geometry, material);
    fan.renderOrder = layer + 1;
    spray.add(fan);
  }
  return (t, height) => {
    const landing =
      smooth(t, e.dust, e.dust + 9) *
      (1 - smooth(t, e.shutdown, e.shutdown + 1.1));
    const launch =
      smooth(t, e.ascent, e.ascent + 0.35) *
      (1 - smooth(t, e.ascent + 1, e.ascent + 5));
    strength.value =
      landing * (0.25 + 0.75 * (1 - smooth(height, 0, 22))) + 0.64 * launch;
    spray.visible = strength.value > 0.001;
    seconds.value = t - (t >= e.ascent ? e.ascent : e.dust);
    clearance.value = Math.max(0, height);
  };
}
