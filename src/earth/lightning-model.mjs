// NASA OTD/LIS climatology: ~44 total flashes/s, ~90% over land.
// Mach et al. (2010) measured 2.2/min per electrified land storm and
// 0.8/min over water. Count a sequence of return strokes as one flash.
const populations = [
  { count: 1080, perMinute: 2.2 },
  { count: 330, perMinute: 0.8 },
];
const rad = Math.PI / 180;

// Independent of render cadence, camera position and playback direction.
function random(seed) {
  let n = Math.imul(seed ^ (seed >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

// Half-degree RGBA samples, north first. GFS starts at Greenwich,
// whereas both image maps start at the date line.
export function stormCells(layers, clouds, water) {
  const groups = [[], []];
  for (let y = 36; y < 324; y++) {
    const lat = 90 - (y + .5) / 2;
    const area = Math.cos(lat * rad);
    for (let x = 0; x < 720; x++) {
      const lon = (x + .5) / 2 - 180;
      const i = y * 720 + x;
      const j = (90 - Math.round(lat)) * 360 + (Math.round(lon) + 360) % 360;
      const low = layers[0].cover[j] / 100;
      const mid = layers[1].cover[j] / 100;
      const high = layers[2].cover[j] / 100;
      // Look for a deep column, not just bright cirrus or low stratus.
      const depth = .2 * low + .4 * mid + .4 * high;
      const cloud = clouds[4 * i] / 255;
      if (mid < .35 || high < .35 || depth < .55 || cloud < .22) continue;
      const strength = depth * (.4 + .6 * cloud);
      const weight = area ** 7 * strength ** 4;
      // Weighted sampling without replacement favours tropical convection.
      const key = -Math.log(1 - random(i + 1)) / weight;
      groups[water[4 * i] >= 128 ? 1 : 0].push({ i, j, lat, lon, key, strength });
    }
  }
  const cells = [];
  groups.forEach((group, index) => {
    const { count, perMinute } = populations[index];
    group.sort((a, b) => a.key - b.key);
    const storms = group.slice(0, count);
    let total = 0;
    for (const cell of storms) {
      // Most cells flash infrequently. A few intense cores dominate.
      cell.rate = cell.strength ** 2 * (.25 + 5 * random(cell.i + 71093) ** 6);
      total += cell.rate;
    }
    for (const cell of storms) {
      cell.rate = Math.min(.4, cell.rate * storms.length * perMinute / (60 * total));
      cells.push(cell);
    }
  });
  return cells;
}

export function flashesAt(cells, second) {
  const events = [];
  for (const cell of cells) {
    const key = Math.imul(second, 0x9e3779b1) ^ cell.i;
    if (random(key) >= cell.rate) continue;
    const draw = (k) => random(key + Math.imul(k, 0x632be5ab));
    events.push({
      j: cell.j,
      lat: cell.lat * rad,
      lon: cell.lon * rad,
      north: 20 * (draw(1) - .5),
      east: 20 * (draw(2) - .5),
      start: second + draw(3),
      power: .45 + .9 * draw(4),
      interval: .055 + .045 * draw(5),
      strokes: draw(6) < .45 ? 1 : draw(7) < .7 ? 2 : 3,
      // A ground channel belongs to the flash, not to each return stroke.
      ground: draw(8) < .22,
      seed: key,
    });
  }
  return events;
}

// Kilometres east, north and up from the contact point. Subdivide in
// three dimensions so a change of viewpoint preserves the same forks.
export function boltPath(seed) {
  const draw = () => random(seed = (seed + 0x632be5ab) | 0);
  const offset = (scale) => (draw() - .5) * scale;
  const points = [];
  function channel(start, end, steps, width, strength) {
    const path = [start];
    path[steps] = end;
    for (let step = steps / 2; step >= 1; step /= 2) {
      for (let i = step; i < steps; i += 2 * step) {
        const a = path[i - step], b = path[i + step];
        path[i] = {
          x: (a.x + b.x) / 2 + offset(width),
          y: (a.y + b.y) / 2 + offset(width),
          z: (a.z + b.z) / 2 + offset(.24 * (a.z - b.z)),
        };
      }
      width *= .58;
    }
    // Zero marks a pen lift between separate branches.
    path.forEach((p, i) => points.push({
      ...p, power: i === 0 ? 0 : strength * (strength === 1 ? 1 : 1 - .95 * i / steps),
    }));
    return path;
  }
  const main = channel(
    { x: offset(2.6), y: offset(2.6), z: 3.8 },
    { x: 0, y: 0, z: 0 }, 64, 1.4, 1,
  );
  for (let i = 0; i < 4; i++) {
    const root = main[12 + 11 * i + Math.floor(draw() * 9)];
    const reach = Math.min(root.z, .7 + .8 * draw());
    const angle = Math.PI * 2 * draw();
    const branch = channel(root, {
      x: root.x + reach * Math.cos(angle),
      y: root.y + reach * Math.sin(angle),
      z: root.z - reach * (.28 + .56 * draw()),
    }, 8, .43 * reach, .35 + .38 * draw());
    if (i % 2 === 0) {
      const tip = branch[3];
      channel(tip, {
        x: tip.x + offset(reach), y: tip.y + offset(reach), z: tip.z - .2 * reach,
      }, 4, .23 * reach, .26);
    }
  }
  return points;
}

export function flashLight(event, time) {
  const age = time - event.start;
  if (age < 0 || age > .32) return 0;
  let light = 0;
  for (let i = 0; i < event.strokes; i++) {
    const t = age - i * event.interval;
    if (t >= 0 && t < .12)
      light += (1 - i * .22) * Math.min(1, t * 120) * Math.exp(-t * 32);
  }
  return light * event.power;
}
