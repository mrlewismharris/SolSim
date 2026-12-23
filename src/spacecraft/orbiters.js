// Representative science orbits, not telemetry. Altitudes and model radii
// are in km, inclinations in degrees. Phase and node are illustrative.
// https://science.nasa.gov/wp-content/uploads/2024/03/44745_mro-arrival.pdf
// https://discovery.larc.nasa.gov/PDF_FILES/28Mars_Relay_Description.pdf
// https://explorationscience.esa.int/project/exomars-trace-gas-orbiter-tgo/
// https://science.nasa.gov/mission/juno/juno-orbits/
// https://www.esa.int/articles/about-us/directorates/operations/venus-express-operations
export const orbiters = [
  ["Mars Reconnaissance Orbiter", "Mars", "MRO", 255, 320, 93, 0.007, "mro"],
  ["Mars Odyssey", "Mars", "2001 Mars Odyssey", 400, 400, 93, 0.003, "odyssey"],
  ["Mars Express", "Mars", "MEX", 300, 10100, 86, 0.006, "mex"],
  ["MAVEN", "Mars", "Mars Atmosphere and Volatile Evolution", 150, 6200, 75, 0.006, "maven"],
  ["ExoMars Trace Gas Orbiter", "Mars", "TGO", 400, 400, 74, 0.009, "tgo"],
  ["Venus Express", "Venus", "VEX", 250, 66000, 90, 0.004, "vex"],
  ["Juno", "Jupiter", "Juno spacecraft", 4200, 7980000, 90, 0.01, "juno"],
  ["Cassini", "Saturn", "Cassini-Huygens", 110000, 2300000, 15, 0.004, "cassini"],
  ["Lunar Reconnaissance Orbiter", "Moon", "LRO lunar", 50, 50, 90, 0.003, "lro"],
].map(([name, parent, alias, low, high, inclination, radius, asset], index) => ({
  name, body: name, parent, low, high, inclination, radius, alias, asset,
  wideOrbit: high > 1000,
  node: index * 47,
  type: parent + " orbiter · Illustrative orbit · " +
    (["mex", "vex"].includes(asset) ? "ESA" : "NASA") + " 3D model",
  keywords: [alias, ...["satellites", "artificial satellites", "man-made satellites", "spacecraft", "probes", "orbiters"].map(
    (kind) => parent + " " + kind,
  )].join(" "),
}));

export const orbiterByName = new Map(orbiters.map((item) => [item.name, item]));

const mu = { Mars: 42828, Venus: 324859, Jupiter: 126686534, Saturn: 37931207, Moon: 4902.8 };
export function orbitalElements(item, parentRadius) {
  const { parent, low, high, inclination, node } = item;
  const a = parentRadius + (low + high) / 2;
  const e = (high - low) / (2 * a);
  const period = 2 * Math.PI * Math.sqrt(a ** 3 / mu[parent]) / 86400;
  return [parent, item.radius, 0, a, e, 90, node, inclination, node, period];
}
