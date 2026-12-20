// Seconds from liftoff. The launch clock is published to the minute.
// https://spaceflightnow.com/2023/04/19/falcon-9-starlink-6-2-coverage/
// https://spacex.com.pl/files/2023-04/starlink-group-6-2-press-kit.pdf
export const starlink62 = {
  id: "56287",
  name: "STARLINK-30107",
  title: "Starlink 6-2",
  vehicle: "Falcon 9",
  site: "Cape Canaveral · SLC-40",
  start: Date.parse("2023-04-19T14:31:00Z"),
  lat: 28.5619,
  lon: -80.5774,
  heading: 124,
  count: 21,
  events: [
    ["countdown", -5, "Countdown"],
    ["ignite", -3, "Ignition"],
    ["lift", 0, "Liftoff"],
    ["maxq", 72, "Max Q"],
    ["meco", 145, "Main engine cutoff"],
    ["split", 148, "Stage separation"],
    ["ses", 154, "Stage 2 ignition"],
    ["fairing", 186, "Fairing release"],
    ["entry", 368, "Booster entry burn"],
    ["entryEnd", 391, "Entry cutoff"],
    ["landing", 483, "Landing burn"],
    ["touch", 506, "Drone ship landing"],
    ["seco", 516, "Stage 2 cutoff"],
    ["restart", 3263, "Orbit trim burn"],
    ["cutoff", 3266, "Final cutoff"],
    ["deploy", 3913, "Payload release"],
    ["arrays", 3943, "Solar arrays · est."],
    ["end", 3983, "Satellite in orbit"],
  ],
  // Cinematic interpolation keys: elapsed seconds, altitude (km), downrange
  // speed (km/s), pitch from vertical (degrees). Not recovered telemetry.
  ascent: [
    [-5, 0, 0, 0],
    [0, 0, 0, 0],
    [10, 0.16, 0.005, 0],
    [30, 1.65, 0.055, 7],
    [72, 12, 0.34, 25],
    [112, 36, 1.03, 49],
    [145, 68, 1.91, 65],
    [154, 76, 1.92, 66],
    [186, 100, 2.18, 69],
    [300, 172, 3.46, 79],
    [410, 222, 5.2, 85],
    [516, 265, 7.42, 90],
    [3263, 351, 7.32, 90],
    [3266, 351, 7.37, 90],
    [3983, 350, 7.37, 90],
  ],
  recovery: [
    [148, 71, 1.91, 65],
    [175, 92, 1.88, 55],
    [217, 108, 1.85, 7],
    [258, 101, 1.8, -25],
    [325, 71, 1.68, -52],
    [368, 45, 1.55, -45],
    [391, 30, 0.88, -37],
    [450, 7, 0.18, -14],
    [483, 1.7, 0.025, -3],
    [495, 0.4, 0.009, 0],
    [503, 0.028, 0.001, 0],
    [506, 0, 0, 0],
    [515, 0, 0, 0],
  ],
};
export const missions = [starlink62];
export const times = (m) =>
  Object.fromEntries(m.events.map(([key, t]) => [key, t]));
export function clock(t) {
  const n = Math.abs(Math.floor(t));
  return (
    "T" +
    (t < 0 ? "−" : "+") +
    [Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60]
      .map((x) => String(x).padStart(2, "0"))
      .join(":")
  );
}
// Shape-preserving cubic interpolation avoids overshoot on the pad and at touchdown.
function sample(keys, t, k) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i],
    b = keys[i + 1],
    dt = b[0] - a[0],
    u = Math.max(0, Math.min(1, (t - a[0]) / dt));
  const slope = (j) =>
    (keys[j + 1][k] - keys[j][k]) / (keys[j + 1][0] - keys[j][0]);
  function tangent(j) {
    if (!j || j === keys.length - 1) return 0;
    const l = slope(j - 1),
      r = slope(j);
    return l * r > 0 ? (2 * l * r) / (l + r) : 0;
  }
  return (
    a[k] +
    (b[k] - a[k]) * u * u * (3 - 2 * u) +
    dt * u * (1 - u) * ((1 - u) * tangent(i) - u * tangent(i + 1))
  );
}
function distance(keys, t) {
  let km = 0;
  for (let i = 1; i < keys.length && keys[i - 1][0] < t; i++) {
    const a = keys[i - 1],
      b = keys[i],
      dt = Math.min(b[0], t) - a[0];
    km += dt * (a[2] + (dt * (b[2] - a[2])) / (2 * (b[0] - a[0])));
  }
  return km;
}
export function flight(m, t) {
  const e = times(m),
    booster = t >= e.entry - 5 && t < e.touch + 5;
  const keys = booster ? m.recovery : m.ascent;
  const altitude = sample(keys, t, 1),
    pitch = sample(keys, t, 3);
  const vertical = (sample(keys, t + 0.05, 1) - sample(keys, t - 0.05, 1)) * 10;
  const speed = Math.hypot(vertical, sample(keys, t, 2));
  const km = booster
    ? distance(m.ascent, e.split) + distance(keys, t)
    : distance(keys, t);
  return { e, t, booster, altitude, pitch, speed, km };
}
