import * as T from "three";
import { bake, group, part, plate, ring, rod, v, wire } from "./griffin-hardware.js";
import { createJets } from "./engine-jets.js";
import { events as e } from "./sputnik-events.mjs";
import { inspect } from "./sputnik-payload.js";
import { sideSteering, sputnikPower } from "./sputnik-power.mjs";

const pi = Math.PI;
const main = [
  [-0.42, -0.42],
  [0.42, -0.42],
  [-0.42, 0.42],
  [0.42, 0.42],
];
const steering = [
  [-0.95, 0],
  [0.95, 0],
  [0, -0.95],
  [0, 0.95],
];
// Radii of the gas path, excluding the cooling jacket.
const mainExit = 0.36;
const steeringExit = 0.155;
const steeringScale = steeringExit / mainExit;
const pivotHeight = 0.465;
const { smoothstep, degToRad } = T.MathUtils;

// The 17 October flight report identifies a probable failed vent on V
// and a slower departure of G. Only the amount of the G delay is estimated.
export function ventAge(t, i) {
  return i === 1 ? -Infinity : t - e.joints - (i === 2 ? 0.28 : 0);
}

function nozzle(parent, { steel, graphite, alloy, copper }) {
  // Converging bell liner and the outer cooling jacket run in opposite
  // winding order, leaving the throat open in views from behind the rocket.
  const profile = [
    [mainExit + 0.013, 0],
    [0.321, 0.21],
    [0.237, 0.43],
    [0.145, 0.57],
    [0.0959, 0.69],
  ];
  const lathe = (points) =>
    new T.LatheGeometry(
      points.map(([r, h]) => new T.Vector2(r, h)),
      32,
    );
  part(parent, lathe(profile), alloy);
  part(parent, lathe(profile.map(([r, h]) => [r - 0.013, h]).reverse()), copper);
  part(
    parent,
    lathe([
      [mainExit, 0],
      [mainExit + 0.013, 0],
    ]),
    steel,
  );
  rod(parent, v(0, 0.67, 0), v(0, 0.7, 0), 0.099, graphite);
  for (const [r, h, size] of [
    [0.371, 0.016, 0.015],
    [0.338, 0.148, 0.01],
    [0.296, 0.289, 0.013],
    [0.241, 0.428, 0.018],
  ])
    ring(parent, 0, h, 0, r, size, steel).rotation.x = pi / 2;
  for (let i = 0; i < 4; i++) {
    const feed = group(parent);
    feed.rotation.y = (i * pi) / 2;
    wire(
      feed,
      [
        [0, 0.015, 0.376],
        [0, 0.062, 0.392],
        [0, 0.21, 0.356],
        [0, 0.46, 0.278],
        [0, 0.55, 0.278],
      ],
      0.014,
      steel,
    );
  }
  return bake(parent);
}

function cluster(parent, side, bell, { steel, graphite, alloy }, gimbal = false, sideJets) {
  const engine = inspect(
    group(parent),
    side ? "RD-107" : "RD-108",
    side ? "Four chambers · Two steering nozzles" : "Four chambers · Four steering nozzles",
    "A single turbopump supplied all four main chambers with liquid oxygen and kerosene. Smaller swivelling nozzles steered the rocket.",
  );
  const plateRadius = side ? 1.295 : 1.145;
  rod(engine, v(0, 0.47, 0), v(0, 0.56, 0), plateRadius, alloy, plateRadius, 64);
  ring(engine, 0, 0.469, 0, plateRadius, 0.03, steel).rotation.x = pi / 2;
  for (let i = 0; i < 12; i++) {
    const frame = group(engine);
    frame.rotation.y = (pi * i) / 6;
    // Stop the radial ribs outside the hub, clear of neighbouring ribs.
    const hub = .03;
    plate(frame, 0, 0.464, (plateRadius + hub) / 2, 0.014, 0.017, plateRadius - hub, graphite);
  }
  const mounts = [...main, ...(side ? sideJets : steering)];
  const pivots = [];
  for (const [i, [x, z]] of mounts.entries()) {
    const size = i < 4 ? 1 : steeringScale;
    const seat = group(engine, x, 0, z);
    rod(seat, v(0, 0.434, 0), v(0, 0.472, 0), 0.35 * size, graphite, 0.35 * size, 32);
    ring(seat, 0, 0.44, 0, 0.313 * size, 0.018, steel).rotation.x = pi / 2;
    const body = bell.clone();
    body.scale.setScalar(size);
    if (gimbal && i >= 4) {
      const pivot = new T.Group();
      pivot.name = "Steering chamber";
      pivot.position.set(x, pivotHeight, z);
      body.position.y = -pivotHeight * size;
      pivot.add(body);
      pivots.push(pivot);
    } else {
      body.position.y = pivotHeight * (1 - size);
      seat.add(body);
    }
  }
  bake(engine);
  for (const pivot of pivots) engine.add(pivot);
  return engine;
}

// A single common kerosene wake behind each four-chamber engine keeps
// the number of overlapping ray-marched volumes low at high altitude.
export function createEngines(parent, core, boosters, materials, turbulence, {
  vent = ventAge, controlsAt = sputnikControls, sideJets = steering.slice(0, 2),
} = {}) {
  const { jet, heat, setTime } = createJets(turbulence);
  const bell = nozzle(new T.Group(), materials);
  const rd107 = cluster(new T.Group(), true, bell, materials, false, sideJets);
  const steering107 = cluster(new T.Group(), true, bell, materials, true, sideJets);
  const mounts = [
    cluster(core, false, bell, materials, true),
    ...boosters.map((booster, i) => {
      const block = group(booster, 0, 0, 2.8);
      const unit = (i % 2 ? steering107 : rd107).clone();
      block.add(unit);
      return unit;
    }),
  ];
  const banks = mounts.map((engine, index) => {
    const sockets = [...main, ...(index ? sideJets : steering)];
    const pivots = engine.getObjectsByProperty("name", "Steering chamber");
    const jets = sockets.map(([x, z], i) => {
      const pivot = pivots[i - 4];
      return jet(
        pivot ?? engine,
        pivot ? 0 : x,
        (pivot ? -pivotHeight * steeringScale : i < 4 ? 0 : pivotHeight * (1 - steeringScale)) + 0.002,
        pivot ? 0 : z,
        i < 4 ? mainExit : steeringExit,
        index * 8 + i,
        {
          r7: true,
          flare: i < 4 ? 0.22 : 0.075,
        },
      );
    });
    const wake = jet(engine, 0, -0.5, 0, 1, 40 + index, { r7: true, merged: true });
    return (power, vacuum, floor, controls) => {
      for (const pivot of pivots) {
        if (index === 0) {
          if (pivot.position.x) pivot.rotation.x = -controls.pitch;
          else pivot.rotation.z = controls.yaw;
        } else pivot.rotation.z = (index === 2 ? -1 : 1) * (controls.sideBlock?.[index - 1] ?? controls.side);
      }
      const vernier = index ? power * controls.vernier : power;
      jets.forEach((run, i) => run(i < 4 ? power : vernier, i < 4 ? 11 : 5, 0.092 + vacuum * 0.22, floor));
      wake(power, 51 + 44 * vacuum, 0.138 + 0.36 * vacuum, floor);
    };
  });
  const distort = heat(parent, 0, 4.2);
  // Tral tank pressure records indicate that the core brake and Block V
  // did not vent. Their nozzles are modelled but emit no visible jets.
  const oxygen = { fringe: v(0.49, 0.67, 0.86), brightness: 0.35 };
  const vents = boosters.map((booster, i) =>
    vent(0, i) === -Infinity ? null : jet(booster, 0, 16.86, 1.357, 0.079, 52 + i, oxygen, v(0, -0.08, -1).normalize()),
  );
  const glow = new T.PointLight(0xffa260, 0, 48, 2);
  glow.position.y = -3;
  parent.add(glow);

  return (t, altitude, correction, engines = sputnikPower(t)) => {
    setTime(t, altitude);
    const vacuum = T.MathUtils.smoothstep(altitude, 0, 48);
    const floor = Math.max(0, altitude) * 1000 + 22;
    const controls = controlsAt(t, correction);
    let total = 0;
    banks.forEach((fire, i) => {
      const power = i ? engines.rd107[4 * (i - 1)] : engines.rd108[0];
      fire(power, vacuum, floor, controls);
      total += power;
    });
    glow.intensity =
      125 * total * (1 - 0.85 * vacuum) * (1 + 0.063 * Math.sin(t * 34) + 0.07 * Math.sin(t * 57));
    distort((0.44 * total) / 5, floor);
    vents.forEach((fire, i) => {
      if (!fire) return;
      const open = vent(t, i);
      const puff = smoothstep(open, 0, 0.17) * (1 - smoothstep(open, 1.25, 3.1));
      fire(puff, 11, 0.31);
    });
  };
}

function sputnikControls(t, correction) {
  // Recorded maxima and frequency bands, with interpolated phase and
  // amplitude where the preliminary flight report gives no waveform.
  const window = (a, b) => smoothstep(t, a, a + 0.25) * (1 - smoothstep(t, b - 0.25, b));
  const ripple = degToRad(2) * window(13, 18) * Math.sin(10 * pi * (t - 13));
  const fine = degToRad(0.3) * Math.sin(2 * pi * 6.75 * t);
  const u = Math.max(0, t - 277);
  const late = degToRad(2.5) * window(277, e.cutoff) * Math.sin(2 * pi * u * (0.7 + (0.3 * u) / 17));
  return {
    pitch: 5.5 * correction + ripple + fine * window(174, 277) + late,
    side: 8 * correction + ripple,
    yaw: fine * window(e.split, 277) + late,
    vernier: sideSteering(t),
  };
}
