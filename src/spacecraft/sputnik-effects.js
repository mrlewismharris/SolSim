import * as T from "three";
import { grade, sputnik1, trenchFloor } from "./sputnik-events.mjs";
import { launchClouds } from "./launch-clouds.js";
import { createJets } from "./engine-jets.js";
import { entrySphere } from "../shaders/engine-exhaust.js";
import smoke from "../shaders/sputnik-smoke.glsl?raw";

const { smoothstep: smooth, euclideanModulo: mod } = T.MathUtils;
const random = i => mod(Math.sin(917.47 * i + 312.21) * 18265.31, 1);

// Evaluate every parcel at its age in simulation time. Positive X runs
// down the single eastward exhaust channel, with the mouth below grade.
export function sputnikExhaust(turbulence, heading = sputnik1.heading) {
  const { begin, puff, draw } = launchClouds(350, turbulence, smoke, -trenchFloor);
  const nozzle = new T.Vector3();
  return (site, vehicle, camera, light, { t, e, engines }) => {
    const power = engines.rd108[0] * (1 - smooth(t, 4, 12));
    if (!begin(site, camera, light, vehicle.getWorldPosition(nozzle), power, t < 46)) return;
    const drain = e.drain ?? e.start;
    // Oxygen boil-off from the four side tanks and the higher core tank.
    for (let i = 0; i < 60; i++) {
      const age = mod(t * .23 + random(i), 1);
      const release = t - age / .23;
      const vent = i % 5;
      const angle = Math.PI * (heading / 180 - .5 + .5 * vent);
      const radius = vent === 4 ? 1.4 : 3;
      puff(Math.cos(angle) * radius + age * 6, (vent === 4 ? 22.6 : 15.7) - age * 7,
        Math.sin(angle) * radius + age * (2 + 4 * random(i+3)), .39 + 2.45 * age,
        i * 3 + age, .45 * smooth(age, 0, .14) * (1-age) * (1-smooth(release, drain, drain + 1)), 0, 1);
    }
    // The first eddies turn outward off the deflector, well below deck.
    // Sample this fast, hot stretch separately from the drifting plume.
    for (let i = 0; i < 60 && t > e.ignite; i++) {
      const age = mod(t * .71 + random(400 + i), 1);
      const flow = smooth(t - age / .71, e.ignite + .3, Math.max(-8, e.ignite + .7)) * power;
      const x = age * (55 + 27 * random(i + 641));
      const roll = random(i + 274);
      puff(3 + x, -23 + age * (18 + 19 * roll),
        (random(i + 315) - .5) * (8 + 18 * age), 5 + age * (9 + 7 * roll),
        i * 4 + age * 1.8, Math.sqrt(flow) * .55 * smooth(age, 0, .16) * (1 - smooth(age, .62, 1)),
        flow * (1.48 - age), .32);
    }
    for (let i = 0; i < 180 && t > e.ignite; i++) {
      const life = 10 + random(i+20)*16;
      const age = mod(t + random(i+114)*life, life);
      const release = t-age;
      const flow = smooth(release, e.ignite, e.ignite+4) * (1-smooth(release, 5, 15));
      if (!flow) continue;
      const surge = smooth(release, -7, 1);
      const run = (73 + 103*random(i+6)) * (1-Math.exp(-age*.77));
      const rise = smooth(run, 19, 89);
      const r = 6 + rise*13 + age*2.16;
      puff(6 + run + age*2, -23 + rise*(23 + age*(2.4 + 1.9*random(i+900))),
        (random(i+35)-.5)*(5 + 38*rise + age*2.7), r,
        i*2.8 + age*.57, flow*(.33 + surge*.36)*(1-smooth(age/life,.28,1)),
        (.61+.43*surge)*Math.exp(-age*.61)*power, .3);
    }
    // Small banks curl out around the ring as the exhaust clears the pit.
    for (let i = 0; i < 50 && t > -6; i++) {
      const age = mod(t + random(i+350)*6, 6);
      const release = t-age;
      const angle = i*2.4;
      const radius = 5+age*(4+random(i)*6);
      const size = 2.4 + age*1.82;
      puff(Math.cos(angle)*radius, grade + .92*size, Math.sin(angle)*radius,
        size, i+age, .57*smooth(release,-5,.3)*(1-smooth(release,2,9))*(1-age/6),
        power*Math.exp(-age*.4), .36);
    }
    draw(camera);
  };
}

// Incandescent flecks are shed into the wake and decelerate rapidly.
// Use elapsed time for both ends of each streak, even when scrubbing.
function ablation(flow) {
  const count = 76;
  const geometry = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(6 * count), 3);
  const colors = new T.BufferAttribute(new Float32Array(6 * count), 3);
  geometry.setAttribute("position", positions);
  geometry.setAttribute("color", colors);
  const streaks = new T.LineSegments(geometry, new T.LineBasicMaterial({
    vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false,
  }));
  streaks.frustumCulled = false;
  flow.add(streaks);
  const particles = Array.from({ length: count }, (_, i) => {
    const angle = i * 2.4;
    const speed = 2 + 10 * random(3*i);
    return { x: Math.cos(angle), z: Math.sin(angle), speed, phase: random(3*i+1),
      period: .28 + .5 * random(3*i+2) };
  });
  return (t, power) => {
    streaks.visible = power > .01;
    if (!streaks.visible) return;
    for (let i = 0; i < count; i++) {
      const { x, z, speed, phase, period } = particles[i];
      const age = mod(t/period + phase, 1);
      const intensity = power * (1-age) * (1-age) * smooth(age, 0, .12);
      for (let j = 0; j < 2; j++) {
        const a = age - j * .046;
        const radius = 1.95 + a * speed;
        positions.setXYZ(2*i+j, x*radius, -a*(9 + 55*a), z*radius);
        const brightness = intensity * (j ? .14 : 1);
        colors.setXYZ(2*i+j, 2.2*brightness, .5*brightness, .12*brightness);
      }
    }
    positions.needsUpdate = colors.needsUpdate = true;
  };
}

// Reuse the volumetric bow shock at the scale of a 29 cm radius sphere.
// Its axis follows the airflow even while the satellite itself spins.
export function sputnikEntry(world, turbulence) {
  const { jet, setTime, clock } = createJets(turbulence);
  const flow = new T.Group();
  const scale = .29 / entrySphere.radius;
  flow.scale.setScalar(scale);
  const shock = new T.Group();
  flow.add(shock);
  const plasma = jet(shock, 0, entrySphere.centre, 0, entrySphere.radius, 0, { sphere: true, reflective: true });
  const particles = ablation(flow);
  const glow = new T.PointLight(0xff7028, 0, 4);
  glow.position.y = 3;
  shock.add(glow);
  world.add(flow);
  const Y = new T.Vector3(0, 1, 0);
  const field = { turbulence: turbulence.value, worldToFlow: new T.Matrix4() };
  return ({ t, e, forward, up, altitude, pose }, satellite) => {
    flow.visible = t >= e.entry;
    const size = 1 - smooth(t, e.end-10, e.end);
    satellite.scale.setScalar(Math.max(.0001, size));
    if (!flow.visible) return;
    // The standoff distance of the shock shrinks with the ablating body.
    // Leave already shed particles in the wake at their original scale.
    const heat = (1 - smooth(altitude, 78, 116)) * (1 - smooth(t, e.end-3, e.end));
    shock.scale.setScalar(Math.max(.001, size));
    flow.position.copy(pose.offset);
    const slope = (t - e.entry) / (e.end - e.entry);
    flow.quaternion.setFromUnitVectors(Y, forward.clone().addScaledVector(up, -.13 * slope).normalize());
    setTime(t, altitude);
    plasma(heat, 39, .22);
    particles(t - e.entry, heat * smooth(t, e.end-65, e.end-19));
    glow.intensity = 2.6 * heat * size * size;
    // Reflect the gas in the same frame and at the same phase as the jet.
    // The sphere and shock shrink together, so only rotation is needed.
    field.worldToFlow.makeRotationFromQuaternion(flow.quaternion).transpose();
    field.heat = heat;
    field.seconds = clock.value;
    return field;
  };
}
