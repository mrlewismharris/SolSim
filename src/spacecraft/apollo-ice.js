import * as T from "three";
import { events as e } from "./apollo-events.mjs";

// Heights in metres above the F-1 exits. Concentrate ice at the tank
// seams and feed lines, leaving the interstages and markings legible.
export const frostLines = [24.5, 33.6, 38.3, 50, 59.7, 64.3, 75.7, 82.6];
export const tankRadius = (height) => height > 73 ? 3.65 : 5.3;
const smooth = T.MathUtils.smoothstep;

export function launchIce(first, turbulence, {
  lines = frostLines, radius = tankRadius, ignite = e.ignite, releaseTime = e.release,
  skinHeight, tankLimits,
} = {}) {
  const amount = { value: 0 };
  // Shade the existing skin directly, avoiding a second coplanar surface.
  function frost(material) {
    const clip = material.onBeforeCompile;
    material.onBeforeCompile = (shader) => {
      clip(shader);
      shader.uniforms.iceNoise = turbulence;
      shader.uniforms.iceAmount = amount;
      shader.fragmentShader = `
        uniform highp sampler3D iceNoise;
        uniform float iceAmount;
      ` + shader.fragmentShader.replace("#include <color_fragment>", `
        #include <color_fragment>
        if (iceAmount > 0.) {
          float h = ${skinHeight ? `vMapUv.y * ${skinHeight.toFixed(2)}` : "level * 8.53 + 1.2"};
          vec3 p = vec3(${skinHeight ? "vMapUv" : "vBumpMapUv"}.x * 8., h * .115, .2);
          vec3 crust = texture(iceNoise, p).rgb;
          vec3 grain = texture(iceNoise, p * vec3(5., 3., 1.) + crust * .05).rgb;
          float y = h + (crust.x - .5) * 1.4 + (grain.y - .5) * .45;
          float tank = ${tankLimits ?
            `smoothstep(${tankLimits[0] - 2}., ${tankLimits[0]}., y) - smoothstep(${tankLimits[1]}., ${tankLimits[1] + 2}., y)`
            : `max(max(smoothstep(20.,24.,y) - smoothstep(37.,39.,y),
                               smoothstep(48.,50.,y) - smoothstep(64.,66.,y)),
                               smoothstep(74.,76.,y) - smoothstep(82.,84.,y))`};
          float seam = 100.;
          ${lines.map(y => `seam = min(seam, abs(y - ${y.toFixed(2)}));`).join("\n")}
          float cover = tank * (.12 + .4 * crust.y + .31 * grain.x)
                      + .65 * (1. - smoothstep(.02, .68, seam));
          float ice = smoothstep(.23, .88, iceAmount * cover);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.76,.88,1.) + .13 * grain.z, .84 * ice);
        }
      `);
    };
  }

  // Two instanced draws for tapered icicles and brittle plates. The seeded
  // release schedule makes reverse playback retrace every fragment.
  let seed = 19690716;
  const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  const material = new T.MeshStandardMaterial({
    color: 0xd3efff, roughness: 0.29, flatShading: true,
  });
  function batch(geometry, count) {
    const mesh = new T.InstancedMesh(geometry, material, count);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    first.add(mesh);
    return mesh;
  }
  const tips = batch(new T.CylinderGeometry(1, .035, 1, 5), 480);
  const flakes = batch(new T.IcosahedronGeometry(1), 720);
  const pieces = Array.from({ length: 1200 }, (_, i) => {
    const tip = i < 480;
    const cluster = Math.floor(i / 10);
    const angle = cluster * 2.4 + (random() - .5) * .22;
    const y = lines[cluster % lines.length] + (random() - .5) * (tip ? .11 : .65);
    const length = tip ? .13 + .87 * random() ** 3 : .06 + .31 * random() ** 2;
    const width = tip ? .032 + .055 * random() : length * (.35 + random());
    const release = random() < .16 ? ignite + 1 + random() * 5 :
      releaseTime + 9 * random() ** 2;
    return { tip, angle, y, length, width, release, speed: .65 + random() * 4,
      twist: (random() - .5) * 19, life: 2.3 + random() * 2.3 };
  });
  const pose = new T.Object3D();
  function update({ t, altitude }) {
    const frozen = smooth(t, -10800, -3600);
    amount.value = frozen * (1 - smooth(t, -2, 15));
    tips.visible = flakes.visible = frozen > 0 && t < 14;
    if (!tips.visible) return;
    tips.count = flakes.count = 0;
    for (const piece of pieces) {
      const { tip, angle, y, length, width, release, speed, twist, life } = piece;
      const age = Math.max(0, t - release);
      if (age >= life) continue;
      const scale = frozen * (1 - smooth(age, life * .56, life));
      const r = radius(y) + .012 + speed * age;
      // Gravity plus upward acceleration of the rocket in its local frame.
      const height = y - (tip ? length * frozen / 2 : 0) -
        (4.905 + .95 * smooth(t, 0, 4)) * age ** 2;
      if (height < -altitude * 1000) continue;
      pose.position.set(r * Math.sin(angle) - .085, height, r * Math.cos(angle));
      pose.rotation.set(age * twist, angle + age * 3, age * speed, "YXZ");
      pose.scale.set(width, length, tip ? width : .045).multiplyScalar(scale);
      pose.updateMatrix();
      const mesh = tip ? tips : flakes;
      mesh.setMatrixAt(mesh.count++, pose.matrix);
    }
    tips.instanceMatrix.needsUpdate = flakes.instanceMatrix.needsUpdate = true;
  }
  return { frost, update };
}
