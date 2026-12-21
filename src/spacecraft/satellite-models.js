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
const designs = [
  [/^STARLINK-1\d{4} \[DTC\]$/, "cell", "Starlink Direct to Cell"],
  [/^STARLINK-3\d{4}$/, "mini", "Starlink V2 Mini"],
  [/^STARLINK-\d{4}$/, "starlink", "Starlink V1 series"],
  [/^ONEWEB-\d+$/, "oneweb", "OneWeb"],
  [/^KUIPER-\d+$/, "kuiper", "Amazon Leo"],
  [/^IRIDIUM 1\d\d$/, "iridium", "Iridium NEXT"],
  [/^NAVSTAR \d+\b/, "gps", "GPS"],
  [/^FLOCK \S+/, "dove", "Planet Dove"],
  [/^LEMUR-2-/, "lemur", "Lemur-2"],
  [/^CSS \((TIANHE|WENTIAN|MENGTIAN)\)$/, "css", "Tiangong"],
];
export function satelliteModel({ id, name }) {
  if (byId.has(id)) return byId.get(id);
  for (const [pattern, design, title] of designs)
    if (pattern.test(name))
      return { design, title, label: title + " · Approximation" };
  return { label: "Generic spacecraft" };
}
