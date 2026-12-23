const rad = Math.PI / 180;
const earth = 6378,
  geosynchronous = 42164; // radii in km
const sands = {
  name: "White Sands", lat: 32.35, lon: -106.61,
  title: "White Sands Complex",
  location: "New Mexico, USA",
  description: "The antennas near Las Cruces connect NASA’s Tracking and Data Relay Satellites (TDRS) to mission control. They receive crew voice, video and telemetry from the ISS through the relay network and send commands back to the station.",
};
const guam = {
  name: "Guam", lat: 13.61, lon: 144.86,
  title: "Guam Remote Ground Terminal",
  location: "Guam, western Pacific",
  description: "This NASA terminal extends ISS communications across the Indian Ocean. Its antennas exchange signals with Tracking and Data Relay Satellites (TDRS) beyond the horizon of White Sands, closing a gap in the network’s coverage.",
};
// Nominal regions, not individual spacecraft or scheduled contacts.
// https://nssdc.gsfc.nasa.gov/multi/tdrs.html
const relays = [
  { name: "East", lon: -41, lat: 0, terminal: sands },
  { name: "West", lon: -174, lat: 0, terminal: sands },
  { name: "Z", lon: 85, lat: 0, terminal: guam },
];

export function estimateRelay({ latitude, longitude, height }) {
  // Spherical horizon angles add for two elevated endpoints. The highest
  // visible equatorial relay also has the shortest slant range.
  const horizon = Math.acos(earth / geosynchronous);
  let best = Math.cos(horizon + Math.acos(earth / (earth + height)));
  let route = null;
  for (const relay of relays) {
    const station = relay.terminal;
    const ground =
      Math.cos(station.lat * rad) * Math.cos((station.lon - relay.lon) * rad);
    const alignment =
      Math.cos(latitude) * Math.cos(longitude - relay.lon * rad);
    if (ground > earth / geosynchronous && alignment > best) {
      best = alignment;
      route = relay;
    }
  }
  return route;
}

export function drawRelay(ctx, center, geo, caption, zoom = 1) {
  const relay = estimateRelay(geo);
  const label = relay
    ? "Est. TDRS " + relay.name + " → " + relay.terminal.name
    : "Est. link unavailable";
  if (caption.textContent !== label) caption.textContent = label;
  if (caption.disabled !== !relay) caption.disabled = !relay;
  if (!relay) return;

  const width = ctx.canvas.width;
  const rect = ctx.canvas.getBoundingClientRect();
  const scale = Math.min(rect.width, rect.height * 2) / width;
  const stroke = Math.min(4, 1.5 / scale) / zoom;
  // Unwrap each hop relative to its start, then clip copies at the date line.
  function project(point, start) {
    const x = ((point.lon + 180) * width) / 360;
    return [
      x + width * Math.round((start[0] - x) / width),
      ((90 - point.lat) * width) / 360,
    ];
  }
  const satellite = project(relay, center);
  const [x, y] = project(relay.terminal, satellite);
  // Use the canvas transform to include Centre ISS zoom and the same
  // wrapped copy that falls inside the map at the date line.
  const matrix = ctx.getTransform();
  function marker([u, v]) {
    const point = matrix.transformPoint({ x: u, y: v });
    const period = width * zoom;
    point.x += period * Math.round((width / 2 - point.x) / period);
    return [point.x, point.y];
  }
  for (const shift of [-width, 0, width]) {
    ctx.save();
    ctx.translate(shift, 0);
    ctx.beginPath();
    ctx.moveTo(...center);
    ctx.lineTo(...satellite);
    ctx.lineTo(x, y);
    paintRelay(ctx, satellite, [x, y], stroke, zoom);
    ctx.restore();
  }
  return { relay, rect, satellite: marker(satellite), terminal: marker([x, y]) };
}

// Stroke the projected route, with markers only for visible endpoints.
export function paintRelay(ctx, satellite, terminal, stroke, zoom = 1) {
  ctx.save();
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#101a29";
  ctx.lineWidth = stroke * 2;
  ctx.stroke();
  ctx.strokeStyle = "#ffca70";
  ctx.lineWidth = stroke;
  ctx.stroke();
  if (terminal) {
    const [x, y] = terminal;
    const r = 9 / zoom;
    ctx.fillStyle = "#101a29";
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    ctx.strokeRect(x - r, y - r, 2 * r, 2 * r);
  }
  if (satellite) {
    ctx.translate(...satellite);
    ctx.scale(1 / zoom, 1 / zoom);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = "#ffca70";
    ctx.fillRect(-10, -10, 20, 20);
  }
  ctx.restore();
}
