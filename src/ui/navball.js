import "../styles/navball.css";
import { navigation } from "../spacecraft/navigation.mjs";

const panel = document.getElementById("navball");
const primary = document.getElementById("navBody");
const topRow = document.getElementById("navTop");
const travelRow = document.getElementById("navTravel");
const canvas = panel.querySelector("canvas");
const ctx = canvas.getContext("2d");
const pi = Math.PI, rad = pi / 180, radius = 87;
const amber = "#ffc45c", cyan = "#69faff";

function circle(x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * pi);
}
function stroke(color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}
function marker(color) {
  stroke("#061423", 5);
  stroke(color, 2.6);
}

// Orthographic projection centred on the spacecraft's +Y axis. The local
// horizon stays level, so moving the camera never rotates the instrument.
function draw({ top, travel }) {
  const yaw = top.heading ?? 0;
  const sin = Math.sin(top.pitch), cos = Math.cos(top.pitch);
  function project(bearing, pitch) {
    const x = Math.cos(pitch) * Math.sin(bearing - yaw);
    const y = Math.sin(pitch), z = Math.cos(pitch) * Math.cos(bearing - yaw);
    return [radius * x, radius * (z * sin - y * cos), z * cos + y * sin];
  }
  ctx.setTransform(2, 0, 0, 2, 200, 200);
  ctx.clearRect(-100, -100, 200, 200);
  ctx.lineJoin = ctx.lineCap = "round";
  ctx.save();
  circle(0, 0, radius);
  ctx.clip();
  ctx.fillStyle = "#206893";
  ctx.fillRect(-90, -90, 180, 180);
  // The visible half of the equator projects to a half ellipse.
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, pi);
  ctx.ellipse(0, 0, radius, Math.abs(sin) * radius, 0, pi, sin > 0 ? 0 : 2*pi, sin > 0);
  ctx.fillStyle = "#985631";
  ctx.fill();
  const shade = ctx.createRadialGradient(-20, -22, 3, 0, 0, radius);
  shade.addColorStop(0, "#e3f4ff28");
  shade.addColorStop(.7, "#03152730");
  shade.addColorStop(1, "#000b1cbd");
  ctx.fillStyle = shade;
  ctx.fillRect(-90, -90, 180, 180);

  function gridLine(meridian, angle, extent) {
    let pen = false;
    for (let i = -extent; i <= extent; i += 3) {
      const [x, y, z] = meridian ? project(angle, i * rad) : project(i * rad, angle);
      if (z >= -1e-6) {
        if (pen) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      pen = z >= -1e-6;
    }
  }
  ctx.beginPath();
  for (let h = 0; h < 360; h += 30) gridLine(true, h * rad, 90);
  for (let p = -75; p <= 75; p += 15) if (p) gridLine(false, p * rad, 180);
  stroke("#d6eeff57", .8);
  ctx.beginPath();
  gridLine(false, 0, 180);
  stroke("#fff4d8", 2.1);
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#062036";
  // Keep the compass visible during vertical launches and landings.
  const labelPitch = (12 * cos + 42 * sin) * rad;
  for (let h = 0; h < 12; h++) {
    if (Math.abs(sin) > .6 && h % 3) continue;
    const [x, y, z] = project(h * 30 * rad, labelPitch);
    if (z < .44) continue;
    const label = h % 3 ? String(h * 30) : "NESW"[h / 3];
    ctx.fillStyle = h ? "#e8f4ff" : "#ffe29b";
    ctx.strokeText(label, x, y);
    ctx.fillText(label, x, y);
  }
  ctx.restore();

  circle(0, 0, radius);
  stroke("#adcbde9e", 1.2);
  for (let i = 0; i < 36; i++) {
    const angle = i * pi / 18;
    const x = Math.sin(angle), y = -Math.cos(angle);
    ctx.beginPath();
    ctx.moveTo(91*x, 91*y);
    ctx.lineTo((i % 3 ? 94 : 98) * x, (i % 3 ? 94 : 98) * y);
    stroke(i % 3 ? "#86aac3a3" : "#c4deed", i % 3 ? 1.2 : 2);
  }

  ctx.beginPath();
  ctx.moveTo(-32, 0);
  ctx.lineTo(-15, 0);
  ctx.lineTo(-9, 6);
  ctx.moveTo(9, 6);
  ctx.lineTo(15, 0);
  ctx.lineTo(32, 0);
  marker(amber);
  circle(0, 0, 3.5);
  ctx.fillStyle = amber;
  ctx.fill();
  stroke("#181a20", 1.5);
  if (!travel) return;

  const [x, y, z] = project(travel.heading ?? 0, travel.pitch);
  if (z < 0) {
    // Behind the craft. Point around the rim towards the velocity and
    // flag the back hemisphere. At 180° no turn direction is preferred.
    if (Math.hypot(x, y) > 1) {
      ctx.save();
      ctx.rotate(Math.atan2(y, x) - pi/2);
      ctx.beginPath();
      ctx.moveTo(-8, 76);
      ctx.lineTo(0, 86);
      ctx.lineTo(8, 76);
      marker(cyan);
      ctx.restore();
    } else {
      circle(0, 0, 11);
      for (const side of [-1, 1]) {
        ctx.moveTo(-7, side * 7);
        ctx.lineTo(7, -side * 7);
      }
      marker(cyan);
    }
    ctx.fillStyle = "#031426";
    ctx.fillRect(-16, 25, 32, 16);
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = cyan;
    ctx.fillText("AFT", 0, 33);
  } else {
    circle(x, y, 9);
    ctx.moveTo(x, y - 9);
    ctx.lineTo(x, y - 16);
    ctx.moveTo(x - 9, y);
    ctx.lineTo(x - 15, y);
    ctx.moveTo(x + 9, y);
    ctx.lineTo(x + 15, y);
    marker(cyan);
  }
}

function write(cell, text) {
  if (cell.textContent !== text) cell.textContent = text;
}
function reading(row, angles) {
  const [, bearing, elevation] = row.cells;
  if (elevation.hidden !== !angles) {
    elevation.hidden = !angles;
    if (!angles) elevation.textContent = "";
    bearing.colSpan = angles ? 1 : 2;
  }
  if (!angles) return write(bearing, "Stationary");
  const { heading, pitch } = angles;
  write(bearing, heading == null ? "—" : String(Math.round(heading / rad) % 360).padStart(3, "0") + "°");
  const degrees = Math.round(pitch / rad);
  write(elevation, (degrees > 0 ? "+" : "") + degrees + "°");
}

export function updateGimbal(view, date, state, sample) {
  const unavailable = !state || state.pos.absent || view.mode === "ground" ||
    (view.body && !view.subject?.parent) || (state.pos.flight && !state.pos.flight.top);
  if (panel.hidden !== !!unavailable) panel.hidden = !!unavailable;
  if (panel.hidden || panel.classList.contains("suppressed")) return;
  const frame = navigation(date, state, view.subject?.parent, sample);
  write(primary, frame.body);
  reading(topRow, frame.top);
  reading(travelRow, frame.travel);
  draw(frame);
}
