import { launchExamples, platformMatches } from "./catalogue-matches.js";
import { catalogueModels } from "./catalogue-models.js";
import { satellitePlatforms } from "./satellite-platforms.js";

// NORAD IDs remain stable when a satellite's catalogue name changes.
const missions = {
  hubble: [20580],
  chandra: [25867],
  terra: [25994],
  aqua: [27424],
  aura: [28376],
  swift: [28485],
  hinode: [29479],
  themis: [30580, 30581, 30582, 30797, 30798],
  fermi: [33053],
  ibex: [33401],
  sdo: [36395],
  suomi: [37849],
  landsat8: [39084],
  gpm: [39574],
  oco2: [40059],
  mms: [40482, 40483, 40484, 40485],
  cygnss: [41884, 41885, 41886, 41887, 41888, 41889, 41890, 41891],
  tess: [43435],
  icesat2: [43613],
  sentinel6: [46984, 66514],
};
const byId = new Map();
for (const [asset, ids] of Object.entries(missions))
  for (const id of ids)
    byId.set(String(id), {
      asset,
      dedicated: true,
      label: "NASA mission model",
    });
for (const [asset, ids] of Object.entries({
  landsat8: [49260],
  grace: [43476, 43477],
  goes: [41866, 43226, 51850, 60133],
  suomi: [43013, 54234],
  tdrs: [19548, 21639, 22314, 23613, 26388, 27389, 27566, 39070, 39504, 42915],
}))
  for (const id of ids)
    byId.set(String(id), { asset, label: "NASA family model" });
// One selector example per variant. Shared buses never imply identical
// antenna fit, instrument layout or flight configuration across a fleet.
const families = [
  [/^STARLINK-4\d{4}$/, "starlink-v3", "Starlink V3"],
  [/^STARLINK-1\d{4} \[DTC\]$/, "starlink-v2mini", "Starlink Direct to Cell", "cell"],
  [/^STARLINK-3\d{4}$/, "starlink-v2mini", "Starlink V2 Mini", "mini"],
  [/^STARLINK-\d{4}$/, "starlink-v1", "Starlink V1 series", "starlink"],
  [/^ONEWEB-\d+$/, "oneweb", "OneWeb", "oneweb"],
  [/^KUIPER-\d+$/, "kuiper", "Amazon Leo", "kuiper"],
  [/^IRIDIUM 1\d\d$/, "iridium-next", "Iridium NEXT", "iridium"],
  [/^FLOCK \S+/, "dove", "Planet Dove", "dove"],
  [/^LEMUR-2-/, "lemur", "Lemur-2", "lemur"],
  [/^AEHF-[1-6]\b/, "aehf", "AEHF"],
  [/^AETHER-2$/, "kepler-aether-2", "Aether-2"],
  [/^AETHER-(?:[3-9]|1[0-2])$/, "kepler-aether", "Kepler Aether"],
  [/^APRIZESAT (?:[1-9]|10)$/, "aprizesat", "AprizeSat"],
  [/^BEIDOU-3 M\d+$/, "beidou-3-meo", "BeiDou-3 MEO"],
  [/^BEIDOU-3 IGSO-[1-3]$/, "beidou-3-igso", "BeiDou-3 IGSO"],
  [/^CAPELLA-\d+ \(ACADIA-/, "capella-acadia", "Capella Acadia"],
  [/^CARTOSAT-2[A-F]$/, "cartosat-2", "Cartosat-2"],
  [/^CARTOSAT-3$/, "cartosat-3", "Cartosat-3"],
  [/^CENTISPACE-1 S[1-6]$/, "centispace-1", "CentiSpace test"],
  [/^CENTISPACE-(?:1 (?:S(?:[7-9]|1\d)|GROUP 05 .*)|2 S\d+)$/, "centispace-2", "CentiSpace production"],
  [/^FENGYUN 2[GH]$/, "fengyun-2", "Fengyun-2"],
  [/^FENGYUN 3[A-D]$/, "fengyun-3", "Fengyun-3 A–D"],
  [/^FENGYUN 3E$/, "fengyun-3e", "Fengyun-3E"],
  [/^FENGYUN 3[FH]$/, "fengyun-3fh", "Fengyun-3 F/H"],
  [/^FENGYUN 3G$/, "fengyun-3g", "Fengyun-3G"],
  [/^FENGYUN 4[A-C]$/, "fengyun-4", "Fengyun-4"],
  [/^FOSSASAT-2E(?:1[89]|2[0-6])\b/, "fossasat-2e", "FOSSASat 3U"],
  [/^GSAT01\d{2} \(GALILEO\b/, "galileo-iov", "Galileo IOV"],
  [/^GSAT02\d{2} \(GALILEO\b/, "galileo-foc", "Galileo FOC"],
  [/^GEESAT-[1-6] \d{2}$/, "geesat", "GeeSAT"],
  [/^GEOSCAN [1-6] \(RS92S[1-6]\)$/, "geoscan-3u", "Geoscan 3U"],
  [/^GHGSAT-C[1-8]$/, "ghgsat-c", "GHGSat-C NEMO"],
  [/^GHGSAT-C1[23]$/, "ghgsat-c12", "GHGSat-C12 / C13"],
  [/^GLOBALSTAR M0(?:66|69|72)$/, "globalstar-1", "Globalstar first generation"],
  [/^GLOBALSTAR M0(?:7[3-9]|8\d|9[0-7])$/, "globalstar-2", "Globalstar second generation"],
  [/^COSMOS \d+ \[GLONASS-M\]$/, "glonass-m", "GLONASS-M"],
  [/^COSMOS \d+ \[GLONASS-K1?\]$/, "glonass-k", "GLONASS-K1"],
  [/^COSMOS \d+ \[GLONASS-K2\]$/, "glonass-k2", "GLONASS-K2"],
  [/^GONETS-M (?:[3-9]|1\d|2[0-5])$/, "gonets-m", "Gonets-M"],
  [/^GRUS-1[A-E]$/, "grus-1", "GRUS-1"],
  [/^GRUS-3(?:ALPHA|[A-G])$/, "grus-3", "GRUS-3"],
  [/^HAIYANG-1B$/, "haiyang-1b", "Haiyang-1B"],
  [/^HAIYANG-1[CD]$/, "haiyang-1c", "Haiyang-1C / D"],
  [/^HAIYANG-2[AB]$/, "haiyang-2a", "Haiyang-2A / B"],
  [/^HAIYANG-2[C-E]$/, "haiyang-2c", "Haiyang-2C–E"],
  [/^HAIYANG-3A$/, "haiyang-3a", "Haiyang-3A"],
  [/^HAIYANG-4 01$/, "haiyang-4", "Haiyang-4"],
  [/^HAWK-[ABC]$/, "hawkeye360-block1", "HawkEye 360 Pathfinder"],
  [/^HAWK-(?:[2-9]|1[0-6])[ABC]$/, "hawkeye360-defiant", "HawkEye 360 DEFIANT"],
  [/^HEAD-1$/, "head-1", "HEAD-1"],
  [/^HEAD-3[A-E]$/, "head-3-form", "HEAD-3"],
  [/^HERMES-[1-6]$/, "hermes-3u", "HERMES Pathfinder"],
  [/^ICEYE-X\d+$/, "iceye", "ICEYE SAR"],
  [/^ION SCV-0(?:0[2-9]|1\d|2[0-6])\b/, "ion-scv", "D-Orbit ION SCV"],
  [/^IRIDE-MS1-EAGLET 2-(?:[1-9]|1[0-6])$/, "iride-eaglet", "IRIDE Eaglet II"],
  [/^IRIDE-MS2-HEO-(?:[1-9]|1[0-5])$/, "iride-hawk", "IRIDE HEO"],
  [/^IRNSS-1[A-I]$/, "irnss", "NavIC IRNSS-1"],
  [/^KINEIS-[1-5][A-E]$/, "kineis", "Kinéis"],
  [/^LEGION [1-6]$/, "worldview-legion", "WorldView Legion"],
  [/^NINGXIA-1 (?:[1-9]|10)$/, "ningxia-1", "Ningxia-1"],
  [/^NUSAT-(?:2[6-9]|[34]\d|5[0-4])\b/, "satellogic-newsat", "Satellogic NewSat"],
  [/^O3B (?:PFM|FM(?:[1-9]|1\d|20))$/, "o3b", "O3b first generation"],
  [/^O3B MPOWER F(?:[1-9]|1[0-3])$/, "o3b-mpower", "O3b mPOWER"],
  [/^QIANFAN-[1-9]\d*$/, "qianfan", "Qianfan"],
];
const illustrativeFamilies = new Set(["starlink-v3", "dove", "lemur", "centispace-1", "centispace-2", "head-3-form"]);
function family(asset, title, design, approximate = illustrativeFamilies.has(asset)) {
  return { asset, title, design, label: title + (approximate ? " · Illustrative model" : " · Family model") };
}
// Similar catalogue names can refer to different designs, particularly
// Gaofen-1 and its follow-ons, and Gaofen-5 01 versus 01A.
for (const [asset, title, ids, approximate] of [
  ...satellitePlatforms,
  ...catalogueModels,
  ...platformMatches,
  ["orbcomm-og1", "ORBCOMM OG1", [25118, 25159, 25415, 25416, 25481, 25982]],
  ["orbcomm-og2", "ORBCOMM OG2", [40086, 41182, 41183, 41184, 41185, 41187, 41188, 41189]],
  ["planet-pelican", "Planet Pelican", [58296, 62631, 65315, 65316, 66667, 66703, 69018, 69019, 69871]],
  ["piesat-1a", "PIESAT primary", [56153, 61869, 62333], true],
  ["piesat-1b", "PIESAT auxiliary", [
    56154, 56155, 56156, 61870, 61871, 61872, 62334, 62335, 62336,
  ], true],
  // Praetorian covers multiple manufacturers. This launch used York spacecraft.
  ["sda-t1tl-york", "Praetorian T1TL · York", [
    65565, 65566, 65567, 65568, 65569, 65570, 65571, 65572, 65573, 65574, 65575,
    65576, 65577, 65578, 65579, 65580, 65581, 65582, 65583, 65584, 65585,
  ]],
  ["formosat5", "FORMOSAT-5", [42920]],
  ["formosat-7", "FORMOSAT-7", [44343, 44349, 44350, 44351, 44353, 44358], true],
  ["formosat7r", "FORMOSAT-7R Triton", [58017], true],
  ["formosat8a", "FORMOSAT-8A", [66666]],
  ["gaofen-1", "Gaofen-1", [39150], true],
  ["gaofen-1b", "Gaofen-1 02–04", [43259, 43260, 43262], true],
  ["gaofen-2", "Gaofen-2", [40118], true],
  ["gaofen-3", "Gaofen-3", [41727, 49495, 52200], true],
  ["gaofen-4", "Gaofen-4", [41194], true],
  ["gaofen-5", "Gaofen-5", [43461, 49122], true],
  ["gaofen-5-01a", "Gaofen-5 01A", [54640], true],
  ["gaofen-6", "Gaofen-6", [43484]],
  ["gaofen-7", "Gaofen-7", [44703]],
  ["gaofen-8", "Gaofen-8", [40701], true],
  ["gaofen-9", "Gaofen-9", [40894, 45625, 45794, 46025, 46232], true],
  ["gaofen-11", "Gaofen-11", [43585, 46396, 49492, 54818, 60249], true],
  ["gaofen-12-form", "Gaofen-10R / 12", [44622, 44819, 48079, 52912, 57654, 61571], true],
  ["gaofen-13", "Gaofen-13", [46610, 55912], true],
  ["gaofen-14", "Gaofen-14", [47231, 66175], true],
  ["gaofen-dm", "Gaofen Duomo", [45856], true],
  // The catalogue drops the final T in FOSSASAT-2E23.
  ["fossasat-2e", "FOSSASat 3U", [66788]],
  // Several operators share platforms. Keep the labels independent of
  // the operator so an Intelsat satellite never appears as a Galaxy.
  ["bus-boeing-702", "Boeing 702", [27445, 38098, 38749], true],
  ["bus-boeing-601", "Galaxy 13 · Boeing 601", [27954], true],
  ["bus-ssl1300", "SSL 1300", [
    28702, 29236, 32951, 33376, 54243, 54244, 54741, 54742, 57493, // Galaxy
    26900, 27380, 27438, 27513, 36097, 37238, 38356, 38740, 40271, 40874, 41581, 41747, 44476, // Intelsat
    41471, 41729, 41903, // JCSAT
  ], true],
  ["bus-spacebus-4000b", "Spacebus 4000B", [31307, 42691, 42984, 61910], true],
  ["bus-geostar-2", "GEOStar-2", [
    46114, 54026, 54027, 32253, 36106, 36397, 37392, 37834, 38867, 37265,
  ], true],
  ["bus-eurostar-e3000", "Eurostar E3000", [28358, 41945, 45920], true],
  ["bus-a2100ax", "JCSAT · A2100AX", [29045, 29272, 35755, 38331], true],
  ["bus-spacebus-4000c", "Koreasat 5 · Spacebus 4000C", [29349], true],
  ["inmarsat-3", "Inmarsat-3", [23839, 24307, 24674, 25153]],
  ["inmarsat-4", "Inmarsat-4", [28628, 28899, 33278]],
  ["inmarsat-5", "Inmarsat-5", [39476, 40384, 40882, 42698]],
  ["inmarsat-gx5", "Inmarsat GX5", [44801]],
  ["inmarsat-6", "Inmarsat-6", [50319]],
  ["intelsat-epic", "Intelsat Epic 35e / 37e", [42818, 42950]],
  ["intelsat-40e", "Intelsat 40e · TEMPO", [56174]],
  ["jcsat-17", "JCSAT-17", [45245]],
  ["jcsat-18", "JCSAT-18 / Kacific1", [44868]],
  // Jilin-1 numbers 03–08 are video satellites and 09–10 are spectral imagers.
  ["jilin1-gxa", "Jilin-1 Optical-A", [40961], true],
  ["jilin1-shipin", "Jilin-1 Shipin 03–08", [41914, 43022, 43023, 43024, 43159, 43160]],
  ["jilin1-guangpu", "Jilin-1 Guangpu", [43943, 43946]],
  ["jilin1-gf02", "Jilin-1 Gaofen-02", [44777, 44836, 49256, 49338]],
  ["jilin1-gf03", "Jilin-1 Gaofen-03", [
    44312, 46458, 54251, 54252, 54253, 54255, 54690, 54692, 54694, 54695,
  ]],
  ["jilin1-gf07", "Jilin-1 Gaofen-07", [68691, 68692, 68693, 68694, 68695, 68696, 68697, 68698], true],
  ["jilin1-kuanfu01", "Jilin-1 Kuanfu-01", [45016, 49003, 52443], true],
  ["jilin1-kuanfu02", "Jilin-1 Kuanfu-02", [57696, 61189, 61190, 61191, 61192, 61193, 61194]],
  ["gsat-6", "GSAT-6", [40880]],
  ["bus-i-2k", "GSAT · I-2K", [39234, 39498, 42695, 43864, 44035], true],
  ["bus-i-3k", "GSAT · I-3K", [37605, 38779, 40332, 41028, 41793, 42747, 42815, 43698, 45026], true],
  ["bus-i-4k", "GSAT-N2 · I-4K", [62028], true],
  ["bus-i-6k", "GSAT-11 · I-6K", [43824], true],
]) {
  const model = family(asset, title, undefined, approximate);
  for (const id of ids) byId.set(String(id).padStart(5, "0"), model);
}
// Each of these NORAD blocks is a single Guowang launch. The DIGUI
// prefix alone does not identify the manufacturer or the satellite shape.
for (const [maker, launches] of [
  ["CAST", [
    [62323, 62332], [62971, 62979], [63687, 63696], [64956, 64960],
    [65164, 65173], [65228, 65232], [65995, 66003], [66915, 66923],
    [66953, 66957], [67236, 67244], [67435, 67443], [68129, 68137],
  ]],
  ["SECM", [
    [64283, 64287], [65043, 65051], [65305, 65313], [65817, 65821],
    [66412, 66420], [67059, 67067], [68656, 68660],
  ]],
  ["Galaxy", [[65106, 65114], [67522, 67530], [69572, 69580]]],
]) {
  const model = family("guowang-" + maker.toLowerCase(), "Guowang " + maker, undefined, true);
  for (const [start, end] of launches)
    for (let id = start; id <= end; id++) byId.set(String(id), model);
}
for (const [id, asset, title] of [
  [48274, "tiangong", "Tiangong station"],
  [53239, "wentian", "Tiangong Wentian"],
  [54216, "mengtian", "Tiangong Mengtian"],
]) byId.set(String(id), { asset, dedicated: true, title: "Tiangong", design: "css", label: title + " · Space Radar" });

// An identified record in a newer feed should no longer show the launch example.
const examplesById = new Map();
for (const [launch, asset, ids] of launchExamples) {
  const title = "Launch " + launch;
  const model = { asset, title, label: title + " · Example only · Object unidentified" };
  for (const id of ids) examplesById.set(String(id), model);
}

export function satelliteModel({ id, name }) {
  if (examplesById.has(id) && (!name || /^(?:20\d{2}-\d{3}[A-Z]+|(?:TRANSPORTER-\d+|BANDWAGON-\d+|KAKUSHIN RISING) OBJECT [A-Z]+)$/.test(name)))
    return examplesById.get(id);
  if (byId.has(id)) return byId.get(id);
  const gps = /^NAVSTAR (\d+)\b/.exec(name);
  if (gps) {
    const number = Number(gps[1]);
    if (number >= 43 && number <= 64) return family("gps-iir", "GPS Block IIR", "gps");
    if (number >= 65 && number <= 76) return family("gps-iif", "GPS Block IIF", "gps");
    if (number >= 77 && number <= 86) return family("gps-iii", "GPS Block III", "gps");
  }
  for (const [pattern, asset, title, design] of families)
    if (pattern.test(name)) return family(asset, title, design);
  return { label: "Generic spacecraft" };
}
