// Reproduce the IGY angular elements and October radio fit. The phase
// fit uses only table 3. Table 2 is reserved for the subsequent check.
import { sputnik1, events } from "../src/spacecraft/sputnik-events.mjs";
import { geocentricLatitude } from "../src/spacecraft/sputnik-orbit.js";
import { northbound, southbound, crossing } from "../src/spacecraft/sputnik-tracking.mjs";

const rad = Math.PI / 180;
const epoch = (d, h, m, s) =>
  (Date.UTC(1957, 9, d, h, m, s) - sputnik1.start - events.cutoff * 1000) / 86400000;

// Table 1. October day and UT, nodal minutes, inclination (degrees),
// perigee altitude (statute miles), argument of perigee (degrees).
const drift = -.27; // degrees/day for all four intervals
const estimates = [
  [5, 13, 30, 1, 96.160, 65.1, 151.5, 50.50],
  [12, 13, 34, 48, 95.920, 65.3, 145.5, 48.62],
  [17, 1, 49, 19, 95.748, 65.2, 143.6, 47.40],
  [21, 1, 29, 38, 95.588, 65.0, 140.3, 46.33],
].map(([d, h, m, s, minutes, i, miles, w]) => {
  const day = epoch(d, h, m, s);
  // Radius of the ellipsoid in the direction of perigee.
  const re = 6378.137, ratio2 = (1 - 1 / 298.257223563) ** 2;
  const sinLat = Math.sin(i * rad) * Math.sin(w * rad);
  const rp = re / Math.sqrt(1 + sinLat ** 2 * (1 / ratio2 - 1)) + miles * 1.609344;
  // Invert the first-order secular rate of mean argument of latitude,
  // iterating because the J2 correction itself depends on a and e.
  const c2 = Math.cos(i * rad) ** 2;
  const kepler = Math.cbrt(398600.4418 * (minutes * 60 / (2 * Math.PI)) ** 2);
  let a = kepler;
  for (let k = 0; k < 4; k++) {
    const e = 1 - rp / a;
    const j2 = .75 * 1.08262668e-3 * (re / (a * (1 - e ** 2))) ** 2;
    const factor = 1 + j2 * (Math.sqrt(1 - e ** 2) * (3 * c2 - 1) + 5 * c2 - 1);
    a = kepler * factor ** (2 / 3);
  }
  return { day, eccentricity: 1 - rp / a, initial: w - day * drift };
});
const mean = fn => estimates.reduce((s, x) => s + fn(x), 0) / estimates.length;
const t0 = mean(x => x.day), e0 = mean(x => x.eccentricity);
const slope = mean(x => (x.day - t0) * (x.eccentricity - e0)) / mean(x => (x.day - t0) ** 2);
const initial = mean(x => x.initial);
console.log("Initial argument (degrees), eccentricity and daily change", initial, e0 - t0 * slope, slope);
const sample = northbound.map(pass => {
  const day = epoch(...pass), age = day * 86400;
  const w = (initial + day * drift) * rad;
  const u = Math.asin(Math.sin(geocentricLatitude(40 * rad)) / Math.sin(65.1 * rad));
  const e = e0 + (day - t0) * slope;
  const anomaly = 2 * Math.atan(Math.sqrt((1 - e) / (1 + e)) * Math.tan((u - w) / 2));
  const mean = anomaly - e * Math.sin(anomaly);
  // The approximate period loss (~2.2 seconds/day) suffices to count
  // whole revolutions. Subsequent fitting uses the observation times.
  const turns = Math.round(age / (5770.2 - 1.1 * day));
  return { day, phase: turns + (mean + w) / (2 * Math.PI) };
});

// Fit in weeks to keep the powers small. Orthogonalise the columns
// and solve the resulting triangular system for phase in turns.
const dot = (x, y) => x.reduce((s, v, i) => s + v * y[i], 0);
function fit(rows, degree) {
  const powers = Array.from({ length: degree + 1 }, (_, i) => i);
  const phases = rows.map(s => s.phase);
  const columns = powers.map(p => rows.map(({ day }) => (day / 7) ** p));
  const result = [], upper = [];
  for (const [i, q] of columns.entries()) {
    upper[i] = [];
    for (let j = 0; j < i; j++) {
      upper[j][i] = dot(q, columns[j]);
      for (let k = 0; k < q.length; k++) q[k] -= upper[j][i] * columns[j][k];
    }
    upper[i][i] = Math.sqrt(dot(q, q));
    for (let k = 0; k < q.length; k++) q[k] /= upper[i][i];
    result[i] = dot(q, phases);
  }
  for (let i = powers.length - 1; i >= 0; i--) {
    for (let j = i + 1; j < powers.length; j++) result[i] -= upper[i][j] * result[j];
    result[i] /= upper[i][i];
  }
  return result.map((v, i) => v / 7 ** i);
}

// Leave each northbound time out once, then predict it from the rest.
// Convert a residual in revolutions to seconds using the local slope.
for (const degree of [3, 4, 5]) {
  const errors = sample.map(({ day, phase }, omit) => {
    const model = fit(sample.filter((_, j) => j !== omit), degree);
    const predicted = model.reduceRight((value, v) => value * day + v, 0);
    const rate = model.slice(1).reduceRight((value, v, i) => value * day + v * (i + 1), 0);
    return (phase - predicted) * 86400 / rate;
  });
  console.log("Northbound leave-one-out RMS (s), degree", degree, Math.sqrt(dot(errors, errors) / errors.length));
}
console.log("Fitted coefficients in days", fit(sample, 4));
for (const passes of [northbound, southbound]) {
  const north = passes === northbound;
  const errors = passes.map(p => crossing(p, north).difference);
  console.log(north ? "Northbound" : "Southbound", "current replay residuals (s)", {
    min: Math.min(...errors), max: Math.max(...errors), rms: Math.sqrt(dot(errors, errors) / errors.length)
  });
}
