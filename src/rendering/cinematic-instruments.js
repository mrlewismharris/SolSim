import { Activity, Clock3, Globe2, Orbit, Timer } from "lucide";
import { clock } from "../spacecraft/missions.js";
import { navigation } from "../spacecraft/navigation.mjs";
import { lunarReadout } from "../ui/lunar-telemetry.mjs";
import { telemetryValues } from "../ui/telemetry-values.mjs";
import { distanceParts } from "../ui/units.mjs";
import { drawGimbal, gimbalReading } from "./gimbal.mjs";
import { instrumentTrack } from "./instrument-track.mjs";
import { instrumentSizes } from "../camera/cinematic-instruments.mjs";

const cyan = "#55e0ff", white = "#f7fbff", muted = "#b3cadc";
const font = size => '600 ' + size + 'px "Inter Variable", sans-serif';
const mono = size => '500 ' + size + 'px "IBM Plex Mono", monospace';

function text(ctx, value, x, y, face, color, align = "left", width) {
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.font = face;
  ctx.fillText(value, x, y, width);
}

function card(ctx, { width, height }, icon, title, info) {
  ctx.beginPath();
  ctx.roundRect(.5, .5, width - 1, height - 1, 12);
  const surface = ctx.createLinearGradient(0, 0, 0, height);
  surface.addColorStop(0, "#10253cef");
  surface.addColorStop(1, "#050e1de8");
  ctx.fillStyle = surface;
  ctx.fill();
  ctx.strokeStyle = "#94c5e871";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = "#a1d6ff32";
  ctx.fillRect(1, 31, width - 2, 1);
  ctx.save();
  ctx.translate(12, 8);
  ctx.scale(2 / 3, 2 / 3);
  ctx.strokeStyle = cyan;
  ctx.lineWidth = 2;
  ctx.lineCap = ctx.lineJoin = "round";
  for (const [type, el] of icon) {
    if (type === "path") ctx.stroke(new Path2D(el.d));
    else {
      ctx.beginPath();
      if (type === "circle") ctx.arc(+el.cx, +el.cy, +el.r, 0, 2 * Math.PI);
      else {
        ctx.moveTo(+el.x1, +el.y1);
        ctx.lineTo(+el.x2, +el.y2);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.letterSpacing = "1.3px";
  text(ctx, title, 35, 16, font(12), cyan);
  const remaining = width - 58 - ctx.measureText(title).width;
  ctx.letterSpacing = "0px";
  text(ctx, info, width - 13, 16, font(13), muted, "right", remaining);
}

function utcClock(ctx, { date }) {
  const [day, time] = date.toISOString().slice(0, -1).split("T");
  card(ctx, instrumentSizes.clock, Clock3, "UTC", day);
  text(ctx, time, 132, 53, mono(30), white, "center");
}

// Use the capture instant, even when the subject has already switched
// from the launcher to a catalogue orbit with no flight object.
export function missionReading({ date, mission, state }) {
  // The shutter can provide a fractional millisecond. Match the UTC
  // clock's precision without advancing to T+0 before the actual cut.
  const ms = Math.floor(+date) - mission.start;
  const elapsed = clock(Math.abs(ms) / 1000).replace("+", ms < 0 ? "−" : "+")
    + "." + String(Math.abs(ms) % 1000).padStart(3, "0");
  const { flight, absent } = state.pos;
  let stage = flight?.stage;
  if (absent) stage = ms < 0 ? "Before flight" : "Replay ended";
  else if (!flight) stage = "In orbit";
  else if (!stage) stage = flight.booster ? "Booster recovery"
    : flight.t < flight.e.split ? mission.vehicle
    : flight.t >= flight.e.deploy ? flight.payload?.name ?? "In orbit" : "Upper stage";
  if (!absent && flight?.local) stage += " · Moon";
  return { elapsed, stage };
}

function missionClock(ctx, frame) {
  const { elapsed, stage } = missionReading(frame);
  card(ctx, instrumentSizes.mission, Timer, "MISSION", frame.mission.title);
  text(ctx, elapsed, 132, 48, mono(23), white, "center", 238);
  text(ctx, stage, 132, 70, font(13), muted, "center", 238);
}

function telemetry(ctx, { state, subject }) {
  const { pos } = state;
  const lunar = lunarReadout(pos.flight);
  const [earthAltitude, speed, latitude, longitude] = telemetryValues(state, lunar);
  const altitude = !lunar ? earthAltitude : pos.flight.altitude < 1
    ? [lunar.altitude] : distanceParts(pos.flight.altitude, 2);
  card(ctx, instrumentSizes.telemetry, Activity, "TELEMETRY", lunar ? "Moon" : subject?.parent ?? "Earth");
  const speedLabel = pos.wright || pos.sr71 || pos.spirit ? "Ground speed"
    : pos.sts31 || pos.sputnik || pos.soyuz || pos.vostok ? "Earth-fixed speed" : "Velocity";
  const rows = [
    [pos.wright ? "Height" : "Altitude", altitude.slice(0, 2).join(" "), altitude[2]],
    [speedLabel, speed[0] + " " + speed[1], speed[2]],
    ["Latitude", lunar?.latitude ?? latitude.join(" ")],
    ["Longitude", lunar?.longitude ?? longitude.join(" ")],
  ];
  for (const [i, [label, value, metric]] of rows.entries()) {
    const y = 52 + i * 39;
    if (i) {
      ctx.fillStyle = "#a1d6ff24";
      ctx.fillRect(14, y - 20, 252, 1);
    }
    text(ctx, label, 14, y, font(13), muted);
    const available = 258 - 14 - ctx.measureText(label).width;
    text(ctx, value, 266, metric ? y - 6 : y, mono(17), white, "right", available);
    if (metric) text(ctx, metric, 266, y + 10, mono(12), muted, "right", available);
  }
}

function gimbal(ctx, { date, state, subject, sample }) {
  const angles = navigation(date, state, subject?.parent, sample);
  card(ctx, instrumentSizes.gimbal, Orbit, "GIMBAL", angles.body);
  ctx.save();
  ctx.translate(100, 108);
  ctx.scale(.73, .73);
  drawGimbal(ctx, angles);
  ctx.restore();
  text(ctx, "Heading", 118, 190, font(11), muted, "right");
  text(ctx, "Pitch", 186, 190, font(11), muted, "right");
  for (const [label, direction, color, y] of [
    ["Top", angles.top, "#ffc45c", 209], ["Travel", angles.travel, "#69faff", 230],
  ]) {
    const [heading, pitch] = gimbalReading(direction);
    text(ctx, label, 14, y, font(12), color);
    text(ctx, heading, pitch ? 118 : 186, y, mono(14), color, "right");
    if (pitch) text(ctx, pitch, 186, y, mono(14), color, "right");
  }
}

const globe = { latitude: 0, longitude: 0, dx: 2 * Math.PI, dy: Math.PI };
function groundTrack(ctx, frame) {
  const { state: { pos, geo, train }, subject, bodyImage, baseMap, aralCoast } = frame;
  const { samples, middle, region = globe } = instrumentTrack(frame);
  const body = pos.flight?.lunarGeo ? "Moon" : subject?.parent ?? "Earth";
  const label = pos.wright ? "Trial " + pos.flight.wright.trial : body;
  card(ctx, instrumentSizes.map, Globe2, "GROUND TRACK", label);
  ctx.translate(8, 35);
  ctx.beginPath();
  ctx.roundRect(0, 0, 284, 142, 6);
  ctx.clip();
  ctx.fillStyle = "#0c2034";
  ctx.fill();
  const x = p => 142 + (p.longitude - region.longitude) * 284 / region.dx;
  const y = p => 71 - (p.latitude - region.latitude) * 142 / region.dy;
  const width = 284 * globe.dx / region.dx, height = 142 * globe.dy / region.dy;
  const image = body === "Earth" ? baseMap : bodyImage;
  // The launch rail is much smaller than one pixel of the world map.
  if (!pos.wright && image?.width && image.height) {
    ctx.save();
    ctx.translate(x({ longitude: -Math.PI }), y({ latitude: Math.PI / 2 }));
    ctx.scale(width / 660, height / 330);
    if (body !== "Earth") ctx.globalAlpha *= .65;
    ctx.drawImage(image, 0, 0, 660, 330);
    if (aralCoast && (pos.sputnik || pos.vostok || pos.soyuz)) ctx.fill(aralCoast);
    ctx.restore();
  }
  ctx.fillStyle = "#bbecff23";
  for (let i = 1; i < 12; i++) ctx.fillRect(i * 284 / 12, 0, .7, 142);
  for (let i = 1; i < 6; i++) ctx.fillRect(0, i * 142 / 6, 284, .7);

  // Split both sides of an antimeridian crossing, including the segment
  // that ends or begins exactly at the vehicle's current position.
  ctx.lineJoin = ctx.lineCap = "round";
  for (const future of [false, true]) {
    ctx.beginPath();
    let last;
    for (let i = future ? middle : 0; i <= (future ? samples.length - 1 : middle); i++) {
      const p = samples[i];
      if (!p || p.afterEntry) { last = null; continue; }
      if (!last) ctx.moveTo(x(p), y(p));
      else {
        const dx = x(p) - x(last);
        if (Math.abs(dx) > width / 2) {
          const wrap = Math.sign(dx) * width;
          ctx.lineTo(x(p) - wrap, y(p));
          ctx.moveTo(x(last) + wrap, y(last));
        }
        ctx.lineTo(x(p), y(p));
      }
      last = p;
    }
    if (future) ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "#061324a8";
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.strokeStyle = future ? "#c7efff" : cyan;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  function dot(point, radius, color) {
    ctx.beginPath();
    ctx.arc(x(point), y(point), radius, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }
  for (const companion of train ?? []) dot(companion.geo, 2, "#ffc45c");
  const current = pos.flight?.lunarGeo ?? geo;
  dot(current, 8, "#55e0ff52");
  dot(current, 5, "#06213b");
  dot(current, 4, cyan);
  dot(current, 2, white);
}

export function drawInstrument(ctx, id, frame) {
  ctx.save();
  ctx.textBaseline = "middle";
  const pos = frame.state?.pos;
  if (id === "clock") utcClock(ctx, frame);
  else if (id === "mission" && frame.mission && pos) missionClock(ctx, frame);
  else if (pos && !pos.absent && !(pos.sputnik && pos.flight.t >= pos.flight.e.end)) {
    if (id === "telemetry") telemetry(ctx, frame);
    if (id === "gimbal" && (!pos.flight || pos.flight.top)) gimbal(ctx, frame);
    if (id === "map") groundTrack(ctx, frame);
  }
  ctx.restore();
}
