import * as T from "three";
import { launchClouds as cloudLayers } from "./launch-clouds.js";
export { launchNoise } from "./launch-clouds.js";
import { createJets } from "./engine-jets.js";
import smokeShader from "../shaders/apollo-smoke.glsl?raw";
import { events as e } from "./apollo-events.mjs";
import { bells, trenchDepth } from "./apollo-launch.mjs";
import { spacecraftBurns } from "./apollo-burns.js";
import { frostLines, tankRadius } from "./apollo-ice.js";

const smooth = T.MathUtils.smoothstep;
const random = (i) =>
  T.MathUtils.euclideanModulo(Math.sin(i * 125.61 + 37.78) * 43758.54, 1);

export function apolloExhaust(mounts, turbulence) {
  const { first } = mounts;
  const { jet, heat, setTime } = createJets(turbulence);
  const shimmer = heat(first, .1, 6.6);
  let flicker;
  const f1 = bells.map(([x, z], i) => jet(first, x, 0.1, z, 1.88, i));
  const glow = new T.PointLight(0xff832c, 0, 52, 2);
  function illuminate(parent, y, color, intensity, range) {
    if (glow.parent !== parent) parent.add(glow);
    glow.position.y = y;
    glow.color.setHex(color);
    glow.distance = range;
    glow.intensity = intensity * flicker;
  }
  const burns = spacecraftBurns(mounts, jet, illuminate);
  const clouds = padClouds(turbulence, first);
  return (state, site, camera, sun) => {
    const { t, altitude } = state;
    setTime(t, altitude);
    flicker = 1 + 0.09 * Math.sin(39 * t) + 0.06 * Math.sin(23 * t);
    const vacuum = smooth(altitude, 0, 36);
    const height = altitude * 1000;
    let thrust = 0;
    for (let i = 0; i < 5; i++) {
      const ignition = e.ignite + Math.ceil(i / 2) * 0.28;
      const cutoff = i ? e.meco : e.centre;
      const power =
        smooth(t, ignition, ignition + 2.6) *
        (1 - smooth(t, cutoff - 0.24, cutoff));
      thrust += power;
      // The trench deflects the jets until the rocket clears the pad.
      f1[i](
        power,
        119 + vacuum * 127,
        0.18 + 0.22 * vacuum,
        height + 13,
        0.021 + 0.15 * vacuum,
      );
    }
    shimmer(thrust / f1.length, height + 13);
    glow.intensity = 0;
    if (t <= e.meco)
      illuminate(
        first,
        -4,
        0xffc18a,
        610 *
          smooth(t, e.ignite, e.ignite + 2) *
          (1 - smooth(t, e.meco - 0.3, e.meco)),
        52,
      );
    burns(t, height);
    clouds(t, site, camera, sun, height);
  };
}

// Derive parcel age from mission time, never from frame deltas. Scrubbing,
// reverse playback and jumping into the middle of ignition give the same field.
export function padClouds(turbulence, first, {
  deluge = false, ignite = e.ignite, depth = trenchDepth, lines = frostLines, radiusAt = tankRadius,
  ventLevels = [37, 63, 79], surge = -4.65, rampEnd = -3.5, deckEnd = -3,
  banks = [
    // Trench exit (east, south), delay, rise rate and steam content.
    [-25, 88, 0, 13.2, 0.49],
    [-46, -66, 0.35, 11.9, 0.29],
    [74, 32, 1.1, 8.3, 0.38],
  ],
} = {}) {
  const vents = 48,
    mist = 152,
    trench = 144,
    deck = 24;
  const perBank = 42;
  const sprays = deluge ? 92 : 0;
  const count = vents + mist + trench + deck + banks.length * perBank + sprays;
  const { begin, puff, draw } = cloudLayers(count, turbulence, smokeShader, depth);
  const nozzle = new T.Vector3();
  return (t, site, camera, sun, height, landingStage = null) => {
    const landing = !!landingStage;
    if (!begin(site, camera, sun, (landingStage ?? first).getWorldPosition(nozzle),
      smooth(t, ignite, -2) * (landing ? 1 - smooth(t, 0, 1.5) : 1), t > -180 && t < 63)) return;

    // Condensation drifting from the cryogenic stages and service lines.
    for (let i = 0; !landing && i < vents; i++) {
      const age = T.MathUtils.euclideanModulo(t * 0.19 + random(i), 1);
      const release = t - age / 0.19;
      const opacity =
        smooth(release, -180, -140) * (1 - smooth(release, -2, 1));
      const vent = i % 3;
      puff(
        -2 + age * (17 + 7 * random(i + 1)),
        ventLevels[vent] - age * (4 + 8 * random(i + 6)),
        5 + age * (12 * random(i + 3) + 2),
        1.8 + age * 7,
        i * 2 + age,
        opacity * 0.65 * smooth(age, 0, 0.06) * (1 - age),
        0,
        1,
      );
    }

    // Cold condensate spills down the walls, then lags behind the moving
    // stack. In site coordinates the rocket is displaced by the pad offset.
    if (!landing && t < 16) {
      const base = first.getWorldPosition(nozzle);
      site.worldToLocal(base);
      for (let i = 0; i < mist; i++) {
        const k = i + 1200;
        const life = 2.4 + random(k) * 2;
        const age = T.MathUtils.euclideanModulo(t / life + random(k + 2), 1);
        const seconds = age * life, release = t - seconds;
        const strength = smooth(release, -180, -150) *
          (.38 + .62 * smooth(release, ignite, 1)) * (1 - smooth(release, 4, 11));
        const y = lines[i % lines.length];
        const angle = Math.floor(i / 4) * 2.4 + .23 * Math.sin(release + i);
        const r = radiusAt(y) + .32 + age * (1 + random(k + 4) * 3);
        const drop = seconds * (1.8 + random(k + 5) * 2) +
          Math.min(height, seconds * seconds * (1 + .16 * Math.max(0, release)));
        puff(base.x + r * Math.sin(angle) + age ** 2 * 6,
          base.y + y - drop, base.z + r * Math.cos(angle) + age ** 2 * 3,
          .78 + age * 3.7, i * 1.7 + age * 2,
          strength * .71 * smooth(age, 0, .09) * (1 - smooth(age, .24, 1)), 0, 1);
      }
    }

    // Pad 2 sprays start before ignition. The engine flow drives the
    // water from both ends of the trench into a low bank along the apron.
    for (let i = 0; i < sprays; i++) {
      const life = 3 + random(i + 500) * 3;
      const age = T.MathUtils.euclideanModulo(t / life + random(i + 602), 1);
      const release = t - age * life;
      const flow = smooth(release, landing ? -3 : -9, -2) *
        (1 - (landing ? smooth(release, 0, 1.5) : smooth(release, 6, 11)));
      const pressure = smooth(release, ignite, rampEnd);
      const distance = (35 + 91 * random(i + 100)) * pressure;
      const rise = (1 - pressure) * 20 * Math.sin(Math.PI * age);
      puff((random(i + 110) - .5) * (16 + 82 * pressure) + age * 8,
        -depth + 3 + rise + age * 10, (i % 2 ? -1 : 1) * (23 + age * (distance + 28)),
        3 + age * (9 + 22 * pressure), i + age * 2.4,
        flow * (1 - smooth(age, .55, 1)) * (.32 + .63 * pressure), 0, 1);
    }
    // Two fans of steam and entrained soot rushing out of the flame trench.
    for (let i = 0; i < trench; i++) {
      const life = 11 + 9 * random(i + 9);
      const age = T.MathUtils.euclideanModulo(t + life * random(i + 10), life);
      const release = t - age;
      const flow = smooth(release, ignite + 0.1, rampEnd) *
        (1 - (landing ? smooth(release, 0, 1.5) : smooth(release, 8, 18)));
      if (!flow) continue;
      const side = i % 2 ? 1 : -1;
      const along = (60 + 90 * random(i + 22)) * (1 - Math.exp(-age * 0.54));
      const rise = smooth(along, 14, 65);
      const radius = 6 + rise * 10 + age * 2.35;
      puff(
        (random(i + 7) - 0.5) * along * 0.88 + age * 2.4,
        -16 +
          rise * (6 + age * (0.87 + random(i + 5) * 2.1) + random(i + 17) * 9),
        side * (8 + along),
        radius,
        i * 2.37 + age * 0.45,
        0.84 *
          flow *
          smooth(age, 0, 0.22) *
          (1 - smooth(age, life * 0.44, life)),
        Math.exp(-age * 0.5) * flow * (1 - smooth(t, 4, 11)),
        (deluge ? .36 : .13) + random(i + 31) * .62,
      );
    }
    // Exhaust recirculates around the deck before the vehicle climbs clear.
    for (let i = 0; i < deck; i++) {
      const age = T.MathUtils.euclideanModulo(t + random(i) * 5, 5);
      const release = t - age;
      const flow = smooth(release, ignite, deckEnd) *
        (1 - (landing ? smooth(release, 0, 1.5) : smooth(release, 4, 12)));
      const angle = i * 2.4;
      const r = 5 + age * (4 + random(i + 6) * 5);
      puff(
        Math.cos(angle) * r,
        age * (1 + 5 * random(i + 3)),
        Math.sin(angle) * r,
        5 + age * 5,
        i + age * 0.6,
        flow * 0.88 * smooth(age, 0, 0.16) * (1 - age / 5),
        flow * Math.exp(-age * 0.45) * (1 - smooth(t, 3, 9)),
        0.34,
      );
    }
    // Hot gas turns upwards beyond the trench. The first surge rolls over
    // into a broad crown, fed from below by progressively younger billows.
    // The tip clears the southern crown around T+17 in the Cape shot.
    for (const [index, [x, z, delay, lift, steam]] of banks.entries()) {
      const elapsed = t - surge - delay;
      if (elapsed <= 0) continue;
      for (let j = 0; j < perBank; j++) {
        const k = 1000 + index * 500 + j * 9;
        const head = j < 12;
        const lag = head ? random(k) * 1.25 : (j - 11) * 0.7;
        if (landing && lag > 3) continue;
        const age = elapsed - lag;
        if (age <= 0) continue;
        const fade =
          smooth(age, 0, 1.4) *
          (1 - smooth(age, 23, 40)) *
          (1 - smooth(lag, 14, 21));
        // The cooling column loses buoyancy as the stack clears the cloud.
        const rise =
          Math.min(age, 20) + 2 * Math.log1p(Math.max(0, age - 20) / 2);
        // The initial curl slows as it expands. Avoid spinning the whole
        // column and repeatedly swapping the depth order of large lobes.
        const roll =
          2.32 * (1 - Math.exp(-age / 6)) + random(k + 1) * Math.PI * 2;
        const radius = (17 + 3.25 * rise) * (0.78 + 0.39 * random(k + 2));
        const spread = (head ? 0.74 : 0.55) * radius;
        const height =
          (deluge ? -16 : -8) + rise * lift + radius * (random(k + 3) - 0.55) * 0.48;
        const heat = (1 - smooth(t, 5, 16)) * Math.exp(-age * 0.23);
        puff(
          x + 1.25 * age + spread * Math.cos(roll),
          height,
          z + spread * Math.sin(roll),
          radius,
          random(k + 4) * 32 + 0.22 * age,
          fade * 0.97,
          heat * (deluge ? .084 : index === 1 ? 0.15 : 0.68),
          steam + random(k + 5) * 0.12 - (head ? 0 : 0.14),
        );
      }
    }
    draw(camera);
  };
}
