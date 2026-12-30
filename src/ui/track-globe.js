import { paintRelay } from "./relay.mjs";
import { geoOrthographic, geoPath } from "d3-geo";

const degrees = 180 / Math.PI;
const coordinates = (geo) => [geo.longitude * degrees, geo.latitude * degrees];

// Cache unit vectors for the fixed coastline. Whole polygons on the near
// hemisphere only need a rotation and projection. Keep D3's spherical
// clipping and adaptive subdivision for the limb and long edges.
function prepareLand(land, radius) {
  return land.geometry.coordinates.map((coordinates) => {
    let needsSubdivision = false;
    const rings = coordinates.map((ring) => {
      const points = ring.map(([lon, lat]) => {
        const c = Math.cos(lat / degrees);
        return [c * Math.cos(lon / degrees), c * Math.sin(lon / degrees), Math.sin(lat / degrees)];
      });
      for (let i = 1; i < points.length; i++) {
        const [x, y, z] = points[i];
        const [a, b, c] = points[i - 1];
        // Bound the projected midpoint error by the spherical chord sagitta.
        const error = radius * (1 - Math.sqrt((1 + x * a + y * b + z * c) / 2));
        if (error > 0.7) needsSubdivision = true;
      }
      return points;
    });
    return { rings, needsSubdivision, polygon: { type: "Polygon", coordinates } };
  });
}

export function createTrackGlobe(canvas, land) {
  const ctx = canvas.getContext("2d");
  const size = canvas.width;
  const mid = size / 2;
  const radius = mid - 7;
  const projection = geoOrthographic().translate([mid, mid]).scale(radius);
  const path = geoPath(projection, ctx);
  const surface = document.createElement("canvas");
  surface.width = surface.height = size;
  const paint = surface.getContext("2d");
  const shade = paint.createRadialGradient(125, 72, 10, mid, mid, radius);
  shade.addColorStop(0, "#b4eaff44");
  shade.addColorStop(0.65, "#10233708");
  shade.addColorStop(0.97, "#030c1bb8");
  shade.addColorStop(1, "#80deff55");

  const continents = prepareLand(land, radius);
  const coastline = geoPath(projection, paint);
  function drawLand(lon, lat) {
    const cosLon = Math.cos(lon), sinLon = Math.sin(lon);
    const cosLat = Math.cos(lat), sinLat = Math.sin(lat);
    for (const { rings, polygon, needsSubdivision } of continents) {
      let near = false, far = false;
      for (const ring of rings) {
        for (const [x, y, z] of ring) {
          const depth = (x * cosLon + y * sinLon) * cosLat + z * sinLat;
          if (depth > -0.05) near = true;
          if (depth < 0.05) far = true;
          if (near && far) break;
        }
      }
      if (!near) continue;
      if (far || needsSubdivision) {
        coastline(polygon);
        continue;
      }
      for (const ring of rings) {
        for (let i = 0; i < ring.length - 1; i++) {
          const [x, y, z] = ring[i];
          const east = y * cosLon - x * sinLon;
          const north = z * cosLat - (x * cosLon + y * sinLon) * sinLat;
          const u = mid + radius * east, v = mid - radius * north;
          if (i === 0) paint.moveTo(u, v);
          else paint.lineTo(u, v);
        }
        paint.closePath();
      }
    }
  }

  // Invert the orthographic projection at inset resolution. Only read
  // pixels from the source texture once when switching worlds.
  let texture, pixels, globe;
  function drawPlanet(image, lon, lat) {
    const width = 720, height = width / 2;
    if (texture !== image) {
      const source = document.createElement("canvas");
      source.width = width;
      source.height = height;
      const context = source.getContext("2d");
      context.drawImage(image, 0, 0, width, height);
      pixels = new Uint32Array(context.getImageData(0, 0, width, height).data.buffer);
      texture = image;
    }
    globe ??= paint.createImageData(size, size);
    const out = new Uint32Array(globe.data.buffer);
    const sin = Math.sin(lat), cos = Math.cos(lat);
    for (let y = 0; y < size; y++) {
      const north = (mid - y - 0.5) / radius;
      for (let x = 0; x < size; x++) {
        const east = (x + 0.5 - mid) / radius;
        const z2 = 1 - north * north - east * east;
        if (z2 < 0) continue;
        const z = Math.sqrt(z2);
        const lambda = lon + Math.atan2(east, z * cos - north * sin);
        const phi = Math.asin(north * cos + z * sin);
        const u = Math.floor(width * (1.5 + lambda / (2 * Math.PI))) % width;
        const v = Math.min(height - 1, Math.floor(height * (0.5 - phi / Math.PI)));
        out[y * size + x] = pixels[v * width + u];
      }
    }
    paint.putImageData(globe, 0, 0);
  }

  let orientation, lastImage, lastLake;
  function rotate(lon, lat, image, lake) {
    // Keep the surface and track aligned to within a fraction of a pixel.
    const key = [lon, lat].map((angle) => Math.round(angle * 8) / 8);
    if (orientation === String(key) && lastImage === image && lastLake === lake) return;
    orientation = String(key);
    lastImage = image;
    lastLake = lake;
    projection.rotate([-key[0], -key[1]]);
    paint.clearRect(0, 0, size, size);
    if (image) drawPlanet(image, key[0] / degrees, key[1] / degrees);
    paint.beginPath();
    paint.arc(mid, mid, radius, 0, Math.PI * 2);
    paint.fillStyle = image ? "#07132455" : "#192c40";
    paint.fill();
    paint.strokeStyle = "#91daef";
    paint.lineWidth = 2;
    paint.stroke();
    if (image === undefined) {
      paint.beginPath();
      drawLand(key[0] / degrees, key[1] / degrees);
      paint.fillStyle = "#43576b";
      paint.fill("evenodd");
      if (lake) {
        paint.beginPath();
        coastline(lake);
        paint.fillStyle = "#192c40";
        paint.fill();
      }
    }
    paint.beginPath();
    paint.arc(mid, mid, radius, 0, Math.PI * 2);
    paint.fillStyle = shade;
    paint.fill();
  }

  function drawLink(point, relay) {
    const satellite = [relay.lon, relay.lat];
    const terminal = [relay.terminal.lon, relay.terminal.lat];
    ctx.beginPath();
    path({ type: "LineString", coordinates: [point, satellite, terminal] });
    // Use the same horizon clipping as the line for both markers.
    function marker(coordinates) {
      const [x, y] = path.centroid({ type: "Point", coordinates });
      return Number.isFinite(x) ? [x, y] : null;
    }
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width, rect.height) / size;
    const markers = { rect, satellite: marker(satellite), terminal: marker(terminal) };
    paintRelay(ctx, markers.satellite, markers.terminal, Math.min(4, 1.5 / scale));
    return markers;
  }

  const draw = (geo, samples, relay, body, lake) => {
    const point = coordinates(geo);
    rotate(...point, body ? body.image ?? null : undefined, lake);
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(surface, 0, 0);
    const points = samples.map(coordinates);
    const split = Math.floor(points.length / 2);
    ctx.strokeStyle = "#55e0ff";
    ctx.lineWidth = 4;
    for (const segment of [points.slice(0, split + 1), points.slice(split)]) {
      ctx.beginPath();
      path({ type: "LineString", coordinates: segment });
      ctx.stroke();
      ctx.setLineDash([10, 7]);
    }
    ctx.setLineDash([]);
    const markers = relay && drawLink(point, relay);
    for (const [r, color] of [[17, "#40dcff55"], [10, "#40dcff"], [6, "white"]]) {
      ctx.beginPath();
      ctx.arc(...projection(point), r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
    return markers;
  };
  // The Apollo inset shares the same shaded, clipped Earth at several scales.
  draw.earth = (context, x, y, r, geo) => {
    rotate(...coordinates(geo));
    const half = mid * r / radius;
    context.drawImage(surface, x - half, y - half, 2 * half, 2 * half);
  };
  return draw;
}
