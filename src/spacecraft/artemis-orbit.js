import { MathUtils as M } from "three";
import { Rotation_EQJ_EQD } from "astronomy-engine";
import { eciToGeodetic } from "satellite.js";
import { artemis1, events as e } from "./artemis-events.mjs";
import { orionStates, moonStates } from "./artemis-ephemeris.mjs";
import { advance, chart, gravityJ2, interpolate, row } from "./earth-flight.js";
import { artemisClock, artemisSite, createArtemisOrbit, ofDate, surfacePoint } from "./artemis-state.js";

const { at, angle } = artemisClock(artemis1.start);
const { padOffset: artemisPadOffset, padBasis: artemisPadBasis } = artemisSite(artemis1);
export { artemisPadOffset, artemisPadBasis };
const rad = Math.PI / 180, smooth = M.smoothstep;
const orion = orionStates.map(r => row(...r));
const luna = moonStates.map(r => row(...r));

function injectionTurn(t) {
  return M.lerp(1.723448224, -.792288182, M.clamp((t - e.tli) / (e.cutoff - e.tli), 0, 1));
}

// Fit the two finite RL10 burns between the measured SLS insertion
// elements and JSC's first Orion vector. See docs/artemis-orbit.md.
function icpsPath() {
  const frames = [row(e.meco, -247.6322387416, 5641.7219741768, 3287.5257717606,
    -8.16596812661, -.21831731132, .786553148373)];
  const coast = (_, p) => gravityJ2(p);
  const raise = (_, p, v) => gravityJ2(p).addScaledVector(v,
    .0428 / ((e.raiseEnd - e.raise) * v.length()));
  const duration = e.cutoff - e.tli;
  // Approximate constant thrust and mass flow. Invert the rocket
  // equation to get the initial mass in seconds of propellant flow.
  const exhaust = 4.55, deltaV = 2.83213932163;
  const mass = duration / (1 - Math.exp(-deltaV / exhaust));
  function inject(t, p, v) {
    const dt = t - e.tli;
    const turn = rad * injectionTurn(t);
    const normal = p.clone().cross(v).normalize();
    const thrust = v.clone().normalize().applyAxisAngle(normal, -turn);
    return gravityJ2(p).addScaledVector(thrust, exhaust / (mass - dt));
  }
  for (const [stop, step, acceleration] of [[e.raise, 12, coast],
    [e.raiseEnd, 1, raise], [e.tli, 12, coast], [e.cutoff, 5, inject]]) {
    while (frames.at(-1).t < stop) {
      const prev = frames.at(-1);
      frames.push(advance(prev, Math.min(stop, prev.t + step), acceleration));
    }
  }
  // The first postflight vector is a data boundary 134.15 s after
  // estimated spring release. Propagate back from its own epoch.
  const { t, p, v } = orion[0];
  const rotation = Rotation_EQJ_EQD(at(t));
  const post = [{ t, p: ofDate(rotation, p), v: ofDate(rotation, v) }];
  while (post.at(-1).t > e.cutoff) {
    const prev = post.at(-1);
    post.push(advance(prev, Math.max(e.cutoff, prev.t - 10), coast));
  }
  // Use the backward solution for the common cutoff sample.
  frames.pop();
  return frames.concat(post.reverse());
}

let icps, ascent;
function icpsPoint(t) {
  return interpolate(icps ??= icpsPath(), t);
}

// Seconds, downrange, WGS84 height, crossrange, then their slopes.
// The final tangent matches the propagated orbit at core cutoff.
function launchPath() {
  const pad = chart(artemis1.lat, artemis1.lon, artemis1.heading,
    t => eciToGeodetic(icpsPoint(t), angle(t)));
  const rows = [
    row(0, 0, 0, 0, 0, 0, 0),
    row(e.pitch, 0, .1580141, 0, 0, .0389086, 0),
    row(25, .086692, 1.5268625, .0000928, .0144017, .125066, .0000197),
    row(45, .9131982, 5.1695651, .0018807, .0793349, .2396823, .0002088),
    row(55, 1.9776246, 7.8359337, .005048, .1360676, .2917811, .0004438),
    row(e.maxq, 5.2821275, 13.2998883, .0177138, .2963692, .4037862, .00127),
    row(90, 13.2558188, 22.2043631, .0574008, .5410842, .5159381, .0029939),
    row(105, 23.0808675, 30.5097267, .1165924, .7852839, .6018177, .0050688),
    row(116, 32.9156049, 37.5780692, .1835028, 1.0040932, .6822516, .0071528),
    row(123, 40.3965225, 42.483066, .2383927, 1.127676, .7138256, .0085035),
    row(e.boosters, 49.6045429, 48.0676074, .3099159, 1.2189194, .707365, .0097311),
    row(141, 62.4922166, 55.1127087, .4163062, 1.3160861, .6787998, .011203),
    row(e.fairing, 138.2388023, 84.7007221, 1.1481629, 1.8513579, .5424456, .0196484),
    row(250, 272.3250464, 110.5893398, 2.7306212, 2.5592861, .3133829, .0327911),
    row(320, 486.0538127, 125.9829447, 5.7246878, 3.6007542, .148345, .0541906),
    row(375, 712.5113818, 133.037643, 9.332627, 4.6783933, .127148, .0783018),
    row(415, 918.613574, 139.2364079, 12.9121246, 5.660312, .1975754, .1016642),
    row(442, 1081.6152942, 145.8611504, 15.9090699, 6.4251391, .3021844, .1207584),
    row(466, 1244.317139, 154.5908968, 19.0287157, 7.132499, .4285191, .1393744),
    pad.boundary(e.meco),
  ];
  return t => pad.geography(interpolate(rows, Math.max(0, t)));
}

// Elevation of non-gravitational acceleration above the flight path,
// in degrees. Smooth through the short transients at booster separation.
// The attitude estimate changes the hardware, never the velocity vector.
const trim = [
  [70, 0], [110, 4], [e.boosters, 3.4], [149, 6.2], [e.fairing, 6.3],
  [235, 12], [286, 14.8], [320, 14.7], [375, 13], [415, 10.9],
  [442, 9.7], [e.meco, 6.2], [e.split, 6.2], [e.split + 60, 0],
];
function steering(t) {
  if (t > e.tli - 60 && t < e.cutoff + 60)
    return injectionTurn(t) * smooth(Math.min(t - e.tli, e.cutoff - t), -60, 0);
  if (t <= trim[0][0] || t >= trim.at(-1)[0]) return 0;
  const i = trim.findIndex(([stop]) => stop >= t);
  const [a, from] = trim[i - 1], [b, to] = trim[i];
  return M.lerp(from, to, smooth(t, a, b));
}

// Rea et al., AAS 24-174, tables 1–4 and figures 10–16. The offline
// fit in scripts/artemis-entry.py emits a clamped cubic spline through
// forward cover release, including derivatives to preserve its curvature.
// Latitude and longitude in degrees, height in km, rates per second.
const entry = [
  row(e.entry, -25.82847, 121.92, -120.08071, 0.096553534, -1.08477706, 0.004507646),
  row(e.entry + 15, -24.37650104365, 106.66178298651, -120.0143226059, 0.09703193391, -0.94950131958, 0.00434543836),
  row(e.entry + 28, -23.1127139852, 95.08583872357, -119.95870274665, 0.09738550371, -0.83118432355, 0.00421290404),
  row(e.entry + 38, -22.13779330759, 87.23625688397, -119.9170451003, 0.0975822928, -0.73827650962, 0.0041207979),
  row(e.entry + 46, -21.35686768425, 81.63732329864, -119.88433652242, 0.09762341432, -0.66075684254, 0.00405835614),
  row(e.entry + 54, -20.57640411363, 76.68068813283, -119.85208007836, 0.09744499765, -0.57703440189, 0.00400766076),
  row(e.entry + 62, -19.79865220508, 72.43076615062, -119.82021239937, 0.09692739978, -0.48356448039, 0.00395754698),
  row(e.entry + 69, -19.12275135917, 69.35688487231, -119.79272935334, 0.096129514, -0.393611438, 0.00388752614),
  row(e.entry + 76, -18.45366635862, 66.92567353501, -119.7659370415, 0.09497704985, -0.30131517431, 0.00375321611),
  row(e.entry + 83.475, -17.74955252886, 65.01841683808, -119.73874983076, 0.09334575887, -0.21163124727, 0.00349928662),
  row(e.entry + 90, -17.14602488466, 63.84989411462, -119.71692884144, 0.09159459308, -0.14967084649, 0.00317326478),
  row(e.entry + 96, -16.60189631417, 63.08197185427, -119.69898025472, 0.08974776973, -0.10878393064, 0.0027995547),
  row(e.entry + 102.475, -16.02773554693, 62.48160118236, -119.68230406281, 0.08757616636, -0.07864243744, 0.00234521601),
  row(e.entry + 109, -15.46363486408, 62.04126824522, -119.66855237141, 0.08533328451, -0.05735566193, 0.0018704447),
  row(e.entry + 115.475, -14.91811881355, 61.72654179082, -119.65792188954, 0.08318754504, -0.04013632893, 0.00141912937),
  row(e.entry + 123, -14.30092072227, 61.49774438525, -119.64901909205, 0.08089303373, -0.02046139349, 0.00096277263),
  row(e.entry + 132, -13.58399804876, 61.42824075482, -119.64225857876, 0.07848634241, 0.00560844247, 0.00057267951),
  row(e.entry + 145, -12.58294525212, 61.76982176739, -119.63653318981, 0.07564067426, 0.04749797067, 0.00038586748),
  row(e.entry + 160, -11.46805690772, 62.82801827522, -119.62957495208, 0.07313227371, 0.09151490297, 0.00059317697),
  row(e.entry + 181, -9.96023242846, 65.19982087234, -119.61203453694, 0.07064037571, 0.12935527142, 0.00106661623),
  row(e.entry + 205, -8.28837924597, 68.52875206456, -119.5815180173, 0.06883286428, 0.1443812809, 0.00142917724),
  row(e.entry + 230, -6.58272224668, 72.14552174381, -119.54356579618, 0.06771680253, 0.14316497241, 0.00158090604),
  row(e.entry + 256.45, -4.80152683878, 75.81214021956, -119.50108923969, 0.06702862718, 0.13303620796, 0.00161709208),
  row(e.entry + 280, -3.22789093892, 78.78978636199, -119.46332592316, 0.06663018777, 0.11915413239, 0.0015788037),
  row(e.entry + 310, -1.23483427828, 82.04258277677, -119.41711739937, 0.06626716217, 0.09712871071, 0.00150899543),
  row(e.entry + 340, 0.74943365578, 84.59231694216, -119.37239896326, 0.06603362301, 0.07258408278, 0.00147791059),
  row(e.entry + 380, 3.38647529459, 86.809041604, -119.31342443598, 0.06583405718, 0.03798823778, 0.00147663772),
  row(e.entry + 421, 6.08283627893, 87.59952000707, -119.25219303633, 0.06570488699, -0.00000045633, 0.00151877199),
  row(e.entry + 462, 8.77484552472, 86.75343921189, -119.18830393359, 0.06561738729, -0.04205488017, 0.00160343302),
  row(e.entry + 500, 11.26686187499, 84.36941298237, -119.12535208505, 0.06553730317, -0.08352549767, 0.00171591004),
  row(e.entry + 525, 12.9043628456, 81.93736416226, -119.08128547339, 0.06545586491, -0.11104928514, 0.00181316652),
  row(e.second, 14.63119333155, 78.61799964971, -119.03152750904, 0.0651873537, -0.1401815155, 0.00196528977),
  row(e.entry + 580, 16.48522356114, 74.16763173843, -118.97200045879, 0.06450610509, -0.17111319245, 0.0022164866),
  row(e.entry + 610, 18.40053757766, 68.59807051025, -118.8998946945, 0.06299087557, -0.19879517258, 0.00262148367),
  row(e.entry + 635, 19.94773891199, 63.44751651579, -118.82854488713, 0.06055203015, -0.21068662186, 0.0031116116),
  row(e.entry + 660, 21.41464264692, 58.23077437349, -118.74350893834, 0.05649361214, -0.20253387639, 0.00369836065),
  row(e.entry + 685, 22.75660225498, 53.5221095867, -118.64439714428, 0.05053712247, -0.17022670408, 0.00419267494),
  row(e.entry + 700, 23.48200685405, 51.17520039972, -118.58034701053, 0.04608705242, -0.14215992317, 0.00431049972),
  row(e.entry + 713.425, 24.07174706005, 49.43557113677, -118.52299791472, 0.04173229086, -0.1177017049, 0.00419117632),
  row(e.entry + 730, 24.7186108497, 47.6598152455, -118.45695405776, 0.03637287619, -0.09980439739, 0.00372263833),
  row(e.entry + 749, 25.35514251998, 45.76410099187, -118.39364064773, 0.03074121731, -0.10440665618, 0.00291516967),
  row(e.entry + 766, 25.83866419264, 43.80869474659, -118.35045107097, 0.02621569443, -0.12794233001, 0.00218850336),
  row(e.entry + 782, 26.22623526841, 41.52179135574, -118.31960554627, 0.02226618581, -0.158585372, 0.00171665964),
  row(e.entry + 793.425, 26.46500792819, 39.57630623306, -118.30097498876, 0.01953712322, -0.18202617786, 0.00157420419),
  row(e.entry + 805, 26.67520213241, 37.33290233659, -118.28280928943, 0.01677853294, -0.20544840715, 0.00158710058),
  row(e.entry + 817, 26.85929637025, 34.73317852077, -118.26319367713, 0.01390109271, -0.22713343881, 0.00168799197),
  row(e.entry + 827.425, 26.99121165509, 32.28740119645, -118.24515487276, 0.01141251582, -0.24105379773, 0.00176362502),
  row(e.entry + 836, 27.08047181523, 30.18946687927, -118.22995437303, 0.00941894145, -0.24740523455, 0.00177078775),
  row(e.entry + 845, 27.15622751939, 27.95321904449, -118.21425086829, 0.00744011886, -0.24861857268, 0.001706317),
  row(e.entry + 855, 27.2204741406, 25.48495688225, -118.19787312874, 0.00545232887, -0.24410102, 0.00155744324),
  row(e.entry + 864.4, 27.26397149422, 23.22726372208, -118.18409513091, 0.00385093358, -0.23577688411, 0.00136893815),
  row(e.entry + 874, 27.29436926489, 21.01127754765, -118.17195682148, 0.00254086234, -0.22593144189, 0.00115942757),
  row(e.entry + 882.4, 27.31193509261, 19.14583045041, -118.16297530326, 0.00168759967, -0.21861714505, 0.00098107978),
  row(e.entry + 895, 27.32751905438, 16.43765656543, -118.1521211528, 0.00087144006, -0.21216707708, 0.00075130891),
  row(e.entry + 910, 27.33669307419, 13.3178555447, -118.14236745461, 0.00042524205, -0.20183081989, 0.00056791222),
  row(e.entry + 929, 27.34283524828, 9.84179829684, -118.13264930267, 0.00026231394, -0.15548938852, 0.00047918856),
  row(e.cover, 27.3475, 7.23, -118.1235, 0.00016, -0.1, 0.00035),
  // Estimated reefing and wind drift between the surveyed positions.
  // Treat the IAC report's 17 mph as the final vertical rate.
  row(e.drogue, 27.34817, 22273.99 * .0003048, -118.12188, .00012, -.09, .00028),
  row(e.drogue + 12, 27.3492, 5.84, -118.1193, .000066, -.069, .00014),
  row(e.mains, 27.35166, 6352.48 * .0003048, -118.11144, -.00001, -.055, .000079),
  row(e.mains + 8, 27.35156, 1.55, -118.11083, -.000016, -.038, .000072),
  row(e.mains + 15, 27.35144, 1.31, -118.11034, -.000018, -.031, .000068),
  row(e.mains + 20, 27.35135, 1.199, -118.11001, -.00002, -.009, .000064),
  row(e.splash, 27.34852, 0, -118.10181, -.000015, -17 * .00044704, .000035),
];
function entryGeo(t) {
  const p = interpolate(entry, M.clamp(t, e.entry, e.splash));
  return { latitude: p.x * rad, longitude: p.z * rad, height: p.y };
}

// Match position and velocity at EI. The OEM usable interval ends
// 18.383 s earlier. Extrapolate just that final cubic for the mismatch.
function entryCorrection() {
  const rotation = Rotation_EQJ_EQD(at(e.entry));
  const difference = t => surfacePoint(entryGeo(t), angle(t)).sub(ofDate(rotation, interpolate(orion, t)));
  const p = difference(e.entry);
  const v = difference(e.entry + .01).sub(p).multiplyScalar(100);
  return [row(e.entry - 1200, 0, 0, 0, 0, 0, 0), { t: e.entry, p, v }];
}

let correction;
function inertialPoint(t, rotation) {
  if (t < e.meco || t >= e.entry) {
    const geo = t < e.meco ? (ascent ??= launchPath())(t) : entryGeo(t);
    return surfacePoint(geo, angle(t));
  }
  if (t < orion[0].t) return icpsPoint(t);
  const p = ofDate(rotation, interpolate(orion, t));
  if (t > e.entry - 1200) p.add(interpolate(correction ??= entryCorrection(), t));
  return p;
}

const earthFixed = t => t < e.tli || t >= e.entry + 1;

export function artemisSpeedLabel({ t, local, earthFixed: fixed }) {
  return local ? "Lunar velocity" : (fixed ?? earthFixed(t)) ? "Earth-fixed speed" : "Inertial speed";
}

export const artemisOrbit = createArtemisOrbit(artemis1, e, luna, inertialPoint, steering);
