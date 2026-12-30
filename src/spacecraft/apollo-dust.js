import * as T from "three";
import { descent } from "./apollo-descent.mjs";
import { events as e } from "./apollo-events.mjs";
import dust from "../shaders/apollo-dust.glsl?raw";

const smooth = T.MathUtils.smoothstep;

// Reuse the actual triangles under the approach, including the nonuniform
// grid over the crater. Positive lift at all three vertices keeps the whole
// sheet clear of the floor, even where it slopes steeply.
function dustPatch(floor) {
  const points = floor.getAttribute("position");
  const source = floor.index.array;
  const indices = [];
  const approach = descent(e.dust).along * 1000;
  const margin = 30; // 22 m fan plus lateral drift and boundary cells
  for (let i = 0; i < source.length; i += 3) {
    const a = source[i];
    const x = points.getX(a);
    if (x < -approach - margin || x > margin || Math.abs(points.getZ(a)) > margin)
      continue;
    indices.push(a, source[i + 1], source[i + 2]);
  }
  return new T.BufferGeometry().setAttribute("position", points).setIndex(indices);
}

// Two shallow sheets give parallax from a low camera without a cloud of
// smoke hanging in vacuum. The origin follows the engine over the terrain.
export function lunarDust(surface, turbulence, floor) {
  const inverse = new T.Quaternion();
  const origin = { value: new T.Vector3() };
  const seconds = { value: 0 },
    strength = { value: 0 },
    clearance = { value: 0 };
  const spray = new T.Group();
  surface.add(spray);
  const geometry = dustPatch(floor);
  for (const layer of [0, 1]) {
    const material = new T.ShaderMaterial({
      uniforms: {
        turbulence,
        origin,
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
        uniform vec3 origin;
        uniform float layer;
        void main() {
          ground = position.xz - origin.xz;
          float r = length(ground);
          float lift = .045 + r * (.05 + .115*layer) * max(0., 1. - r/23.);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(0.,lift,0.),1.);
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
    if (!spray.visible) return;
    // Eagle stays at the parent origin as the landing site moves beneath it.
    origin.value.copy(surface.position).negate()
      .applyQuaternion(inverse.copy(surface.quaternion).invert());
    seconds.value = t - (t >= e.ascent ? e.ascent : e.dust);
    clearance.value = Math.max(0, height);
  };
}
