import { MathUtils } from "three";
import { distanceParts } from "./units.mjs";
import { events as e } from "../spacecraft/apollo-events.mjs";
import { apolloLinks, houston } from "../spacecraft/apollo-network.js";
import {
  coordinates,
  localCourse,
  spentStages,
  trackView,
  transferCourse,
} from "../spacecraft/apollo-track.js";
const { lerp, clamp, smoothstep } = MathUtils;
const cyan = "#55e0ff",
  violet = "#d3b0ff",
  amber = "#ffcb75",
  dim = "#bdc9d9";
const tilt = -0.38;
const tau = 2 * Math.PI;

// Inverse orthographic projection of the same lunar albedo as the sky.
// Latitude and shading are fixed, so a rotation is just a row offset.
function lunarDisc() {
  const n = 256,
    w = 1024,
    h = w / 2;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext("2d");
  const pixels = ctx.createImageData(n, n);
  const uv = new Uint32Array(n * n),
    light = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) {
    const x = (2 * ((i % n) + 0.5)) / n - 1,
      y = 1 - (2 * (Math.floor(i / n) + 0.5)) / n;
    const z = Math.sqrt(1 - x * x - y * y);
    if (!Number.isFinite(z)) continue;
    const lat = Math.asin(y * Math.cos(tilt) + z * Math.sin(tilt));
    const lon = Math.atan2(x, z * Math.cos(tilt) - y * Math.sin(tilt));
    uv[i] =
      Math.min(h - 1, Math.floor(h * (0.5 - lat / Math.PI))) * w +
      (Math.floor(w * (0.5 + lon / tau)) % w);
    light[i] = 0.19 + 0.95 * Math.max(0, 0.76 * z + 0.46 * y - 0.46 * x);
    pixels.data[i * 4 + 3] = 255;
  }
  let texture, previous;
  const image = new Image();
  image.onload = () => {
    const source = document.createElement("canvas");
    source.width = w;
    source.height = h;
    const paint = source.getContext("2d");
    paint.drawImage(image, 0, 0, w, h);
    texture = paint.getImageData(0, 0, w, h).data;
    previous = null;
  };
  image.src = "/2k_moon.jpg";
  return (longitude) => {
    const offset = Math.round((w * longitude) / tau);
    if (offset !== previous) {
      previous = offset;
      for (let i = 0; i < uv.length; i++) {
        if (!light[i]) continue;
        const j = (uv[i] & ~(w - 1)) + ((uv[i] + offset) & (w - 1));
        const value = (texture ? texture[j * 4] : 110) * light[i];
        pixels.data[i * 4] = value * 0.85 + 7;
        pixels.data[i * 4 + 1] = value * 0.93 + 12;
        pixels.data[i * 4 + 2] = value + 21;
      }
      ctx.putImageData(pixels, 0, 0);
    }
    return canvas;
  };
}

function project(disc, geo) {
  const { latitude, longitude } = disc.centre;
  const a = geo.longitude - longitude;
  const u = Math.cos(geo.latitude) * Math.cos(a),
    v = Math.sin(geo.latitude);
  const east = Math.cos(geo.latitude) * Math.sin(a);
  const north = v * Math.cos(latitude) - u * Math.sin(latitude);
  const depth = u * Math.cos(latitude) + v * Math.sin(latitude);
  const scale = disc.r * (1 + Math.min(0.1, Math.max(0, geo.altitude || 0) / disc.radius));
  return { x: disc.x + east * scale, y: disc.y - north * scale, depth };
}
const mix = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
function diagram({ fraction: f, miss = 0 }, home) {
  return {
    x: lerp(53, 257, f),
    y: lerp(87, 67, f) + (home ? 49 : -49) * 4 * f * (1 - f) + miss * 31,
  };
}

export function createApolloGlobe(panel, earth) {
  const canvas = panel.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const status = panel.querySelector("output");
  const route = panel.querySelector(".radioRoute");
  const detail = panel.querySelector(".radioDetail");
  const tvRoute = panel.querySelector(".tvRoute");
  const buttons = panel.querySelectorAll("button");
  let moon, previous;
  ctx.scale(canvas.width / 300, canvas.height / 158);
  ctx.lineJoin = ctx.lineCap = "round";
  function line(a, b, color, width = 1.5, broken = false) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    if (broken) ctx.setLineDash([2, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function path(points, color, dashed = false) {
    ctx.beginPath();
    for (const [i, p] of points.entries()) {
      if (!i || p.depth < 0 || points[i - 1].depth < 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.85;
    if (dashed) ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function circle({ x, y }, r, color, stroke = false) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    if (stroke) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.fill();
    }
  }
  function label(p, text, color = dim, align = "center") {
    ctx.font = '600 11px "Inter Variable", sans-serif';
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.strokeStyle = "#071524eb";
    ctx.lineWidth = 3;
    ctx.strokeText(text, p.x, p.y);
    ctx.fillStyle = color;
    ctx.fillText(text, p.x, p.y);
  }
  function node(p, color, diamond) {
    ctx.save();
    ctx.translate(p.x, p.y);
    if (diamond) ctx.rotate(Math.PI / 4);
    ctx.fillStyle = diamond ? color : "#081524";
    ctx.fillRect(-3, -3, 6, 6);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-3, -3, 6, 6);
    ctx.restore();
  }
  function marker(p, color, active) {
    if (active) circle(p, 9, "#42deff38");
    circle(p, active ? 5 : 4, color);
    circle(p, 2, active ? "white" : "#112133");
  }
  function set(el, text) {
    if (el.textContent !== text) el.textContent = text;
  }
  return (flight, now) => {
    const { t } = flight;
    if (previous && previous.t === t && previous.csm === !!flight.eagle && now - previous.now < 500)
      return;
    if (
      previous &&
      now - previous.now < 50 &&
      Math.abs(t - previous.t) < 1 &&
      previous.csm === !!flight.eagle
    )
      return;
    previous = { t, csm: !!flight.eagle, now };
    const view = trackView(t);
    const links = apolloLinks(flight);
    const { primary, other, receiver, relay, tv } = links;
    const geo = coordinates(flight.point);
    const earthDisc = {
      centre: geo,
      x: lerp(53, 150, view.earth),
      y: lerp(87, 79, view.earth),
      r: 68 * view.earth + 37 * view.transfer,
      radius: 6371,
    };
    const lunar = {
      centre: { longitude: flight.lunarGeo?.longitude ?? 0, latitude: tilt },
      x: lerp(257, 150, view.lunar),
      y: lerp(67, 79, view.lunar),
      r: 68 * view.lunar + 22 * view.transfer,
      radius: 1737.4,
    };
    const disc = flight.local ? lunar : earthDisc;
    ctx.clearRect(0, 0, 300, 158);
    if (earthDisc.r > 0.5) earth(ctx, earthDisc.x, earthDisc.y, earthDisc.r, geo);
    if (lunar.r > 0.5) {
      moon ??= lunarDisc();
      const r = lunar.r;
      ctx.drawImage(moon(lunar.centre.longitude), lunar.x - r, lunar.y - r, 2 * r, 2 * r);
      circle(lunar, r, "#bad3ee", true);
    }
    const positions = [];
    const transfer = view.transfer > 0 ? transferCourse(flight, view.home) : null;
    const along = transfer && diagram(transfer, view.home);
    if (view.transfer < 1) {
      ctx.globalAlpha = 1 - view.transfer;
      for (const link of [primary, other].filter(Boolean)) {
        const course = localCourse(flight, link.body);
        const here = project(disc, course.now);
        const point = transfer ? mix(here, along, view.transfer) : here;
        const draw = (items, future) => {
          const projected = items.map((p) => project(disc, p));
          projected[0] = point;
          path(projected, link === primary ? cyan : violet, future);
        };
        draw(course.past, false);
        draw(course.future, true);
        positions.push(point);
      }
      ctx.globalAlpha = 1;
    }
    if (transfer) {
      // Pin both trails to the same moving marker throughout the zoom.
      const ship = positions[0] ?? along;
      positions[0] = ship;
      const plot = (p) => {
        const q = diagram(p, view.home);
        const weight = 1 - Math.abs(p.fraction - transfer.fraction);
        return { x: q.x + weight * (ship.x - along.x), y: q.y + weight * (ship.y - along.y) };
      };
      ctx.globalAlpha = view.transfer;
      path(transfer.past.map(plot), cyan);
      path(transfer.future.map(plot), cyan, true);
      if (view.transfer > 0.7) {
        label({ x: earthDisc.x, y: earthDisc.y + earthDisc.r + 14 }, "Earth");
        label({ x: lunar.x, y: Math.min(144, lunar.y + lunar.r + 27) }, "Moon");
      }
      if ((t >= e.detach && t < e.dock) || (t >= e.extract && t < e.balance)) {
        // Formation distances and the disposal branch are exaggerated.
        const spread =
          t < e.dock
            ? Math.sin((Math.PI * (t - e.detach)) / (e.dock - e.detach))
            : smoothstep(t, e.extract, e.extract + 90);
        const drift = smoothstep(t, e.sling, e.balance);
        const stage = {
          x: ship.x - (7 + drift * 9) * spread,
          y: ship.y + spread * (14 + 20 * drift),
        };
        line(ship, stage, "#9faeca", 1, true);
        circle(stage, 3, dim);
        label(
          { x: stage.x + 8, y: stage.y + 12 },
          t < e.dock ? "S-IVB + LM" : "S-IVB",
          dim,
          "left",
        );
      }
      ctx.globalAlpha = 1;
    }
    const [craft, companion] = positions;
    // In lunar close-up the ground end is off-frame. Leave a labelled
    // continuation to Earth and the full network chain beneath the globe.
    const endpoint = (site) => {
      if (!site.up) return { x: earthDisc.x - 39, y: earthDisc.y - 38 };
      const p = project(earthDisc, site);
      // Terminate off-hemisphere links at the rim, never on the wrong continent.
      if (p.depth < 0) {
        const angle = Math.atan2(p.y - earthDisc.y, p.x - earthDisc.x);
        return {
          x: earthDisc.x + earthDisc.r * Math.cos(angle),
          y: earthDisc.y + earthDisc.r * Math.sin(angle),
        };
      }
      return p;
    };
    const ground = mix(endpoint(receiver), { x: 17, y: 74 }, view.lunar);
    const control = mix(endpoint(houston), { x: 17, y: 115 }, view.lunar);
    if (view.lunar > 0.6) label({ x: 17, y: 58 }, "Earth", amber);
    // Keep the diamond and square readable even directly over a receiver.
    const apart = (p, q, d, dx, dy) => {
      if (Math.hypot(p.x - q.x, p.y - q.y) < d) {
        p.x = clamp(q.x + dx, 6, 294);
        p.y = clamp(q.y + dy, 6, 152);
      }
    };
    apart(ground, craft, 12, -11, 12);
    apart(control, ground, 12, -16, 12);
    apart(control, craft, 10, -21, 0);
    if (other) apart(companion, craft, 11, 11, -8);
    line(ground, control, "#f3b65e", 1.35);
    const linkLine = (link, p) => {
      line(
        p,
        ground,
        link.loss ? "#ff9787" : link === primary ? amber : "#ffc777b8",
        1.6,
        !!link.loss,
      );
    };
    linkLine(primary, craft);
    if (other) {
      linkLine(other, companion);
      if (relay) line(craft, companion, amber, 2.25);
      else if (links.vhf) line(craft, companion, violet, 1.5, true);
      marker(companion, violet, false);
      const p = { x: 237, y: companion.y > 82 ? 118 : 35 };
      line(companion, p, "#cfaffe91", 1);
      label({ x: p.x + 4, y: p.y }, other.name, violet, "left");
      if (other.loss) label({ x: 266, y: p.y + 14 }, relay ? "Relay" : "LOS", "#ffac97");
    }
    if (tv) {
      const television = { x: 17, y: 17 };
      line(flight.eagle ? companion : craft, television, "#85e8c0", 1.3);
      node(television, "#85e8c0", true);
      label({ x: 17, y: 32 }, "TV", "#85e8c0", "left");
    }
    node(control, amber, false);
    node(ground, amber, true);
    for (const [i, stage] of spentStages(t).entries()) {
      const p = project(earthDisc, stage);
      apart(p, craft, 10, -12, -9 - i * 12);
      apart(p, ground, 8, -8, -9);
      ctx.globalAlpha = stage.alpha;
      const tag = { x: 64, y: 38 + i * 55 };
      line(p, tag, violet, 1);
      circle(p, 4, violet, true);
      label({ x: 58, y: tag.y }, stage.name, violet, "right");
      if (stage.impact) {
        label({ x: 58, y: tag.y + 14 }, "Impact", dim, "right");
      } else {
        const [value, unit, metric] = distanceParts(stage.altitude);
        label({ x: 58, y: tag.y + 14 }, value + " " + unit, dim, "right");
        label({ x: 58, y: tag.y + 28 }, metric, dim, "right");
      }
      ctx.globalAlpha = 1;
    }
    marker(craft, cyan, true);
    const mode = view.transfer > 0.5 ? "Earth – Moon" : flight.local ? "Moon" : "Earth";
    set(status, mode);
    for (const button of buttons) {
      if (button.hidden !== !other) button.hidden = !other;
      if (button.dataset.focus) continue;
      const selected = String(button.value === primary.name);
      if (button.getAttribute("aria-pressed") !== selected)
        button.setAttribute("aria-pressed", selected);
    }
    const ship = relay ? "LM ↔ CSM" : primary.name;
    const broken = !!primary.loss && !relay;
    const trail = ship + (broken ? "  ×  " : "  →  ") + receiver.name + "  →  Houston";
    set(route, trail);
    route.classList.toggle("interrupted", broken);
    const info = relay ? "Voice relay · LM data lost" : primary.loss || links.source;
    const note = links.vhf && !relay ? "VHF in sight" : links.eva ? "Suit → LM" : "NASCOM";
    if (tvRoute.hidden !== !tv) tvRoute.hidden = !tv;
    set(tvRoute, tv ? "TV · " + links.tvRoute : "");
    set(detail, info + "  ·  " + note);
    const secondary = other
      ? " " + other.name + (other.loss ? " · " + other.loss : " → " + receiver.name) + "."
      : "";
    const summary =
      mode +
      ". " +
      route.textContent +
      ". " +
      detail.textContent +
      "." +
      secondary +
      (tv ? " " + tvRoute.textContent + "." : "");
    if (route.title !== summary) route.title = summary;
    const description =
      "Diamond · receiver. Square · Houston. Gold · network route. Broken red · interrupted link. Dotted violet · VHF line of sight. " +
      (transfer
        ? "Transfer arc and course corrections shown schematically."
        : "Solid · flown. Dashed · projected. Overlapping markers are offset.");
    if (detail.title !== description) detail.title = description;
    if (canvas.getAttribute("aria-label") !== summary) canvas.setAttribute("aria-label", summary);
  };
}
