import { Color, MathUtils } from "three";
import { solarClearance, visibleSun } from "./sunlight.js";

const earth = new Color(0xadcaff);
const moon = new Color(0xbcb5ab);
const space = new Color(0x0c1018);

// Keep the pad's sky and ground light in the atmosphere. In space the
// illuminated planet fills only part of the ground-facing hemisphere.
export function missionLighting(light, fill) {
  const skyColor = fill.color.clone();
  const groundColor = fill.groundColor.clone();
  const ambient = fill.intensity;
  const direct = light.intensity;
  return (altitude, lunar, incidence, night, recovery = false) => {
    const radius = lunar ? 1737.4 : 6371;
    const height = Math.max(0, altitude);
    const vacuum = lunar ? 1 : MathUtils.smoothstep(height, 0.05, 35);
    const clearance = solarClearance(height, incidence, radius);
    const sunlight = visibleSun(clearance);
    // The pad spotlights fade with distance even during a night launch.
    // Beyond the pad, use the actual horizon for direct light and skylight.
    const airborne = lunar || recovery ? 1 : MathUtils.smoothstep(height, 0, 0.05);
    const beam = MathUtils.lerp(1 - night, sunlight, airborne);
    light.intensity = direct * beam;
    // Splashdown has no pad floodlights. Only diffuse skylight reaches
    // Columbia before sunrise, including the last 50 metres and the sea.
    const day = recovery ? MathUtils.smoothstep(incidence, -0.2, 0.1) : beam;

    const phase = MathUtils.smoothstep(incidence, -0.25, 0.95);
    const bounce = phase * (radius / (radius + height)) ** 2;
    fill.color.copy(skyColor).lerp(space, vacuum);
    fill.groundColor.copy(lunar ? moon : earth)
      .multiplyScalar(0.015 + (lunar ? 0.18 : 0.38) * bounce)
      .lerp(groundColor, 1 - vacuum);
    fill.intensity = MathUtils.lerp(MathUtils.lerp(0.04, ambient, day), 1, vacuum);

    // The surface reflection texture includes a bright sky and buildings.
    // Retain faint material detail without lighting the entire shaded hull.
    return MathUtils.lerp(0.05 + 0.95 * day, 0.006 + 0.018 * sunlight + 0.08 * bounce, vacuum);
  };
}
