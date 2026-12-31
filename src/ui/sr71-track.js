import { events as e, gateDistance, recordKmh } from "../spacecraft/sr71-events.mjs";
import { sr71Flight } from "../spacecraft/sr71-flight.js";
import "../styles/sr71.css";

const panel = document.getElementById("sr71Track");
const [mach, heading, first, second, label, value] = panel.querySelectorAll("strong, span");
const ctx = panel.querySelector("canvas").getContext("2d");
const degrees = 180 / Math.PI;
const project = f => [310 + 26 * (degrees*f.longitude + 118), 102 - 33.4 * (degrees*f.latitude - 36.68)];
let chart;
function prepareChart() {
  const map = new Image();
  map.src = "/sr71/california.webp";
  const path = [];
  for (let t = e.roll; t < e.end; t += 5) path.push([t,...project(sr71Flight(t))]);
  const beale = project(sr71Flight(0)), gates = project(sr71Flight(e.first));
  return { map, path, beale, gates };
}

function draw(f) {
  const { map, path, beale, gates } = chart ??= prepareChart();
  ctx.clearRect(0,0,620,204);
  if (map.naturalWidth) {
    // Same bounds as the regional terrain. Keep north up during turns.
    const [x,y] = project({longitude:-130.5/degrees, latitude:45/degrees});
    ctx.globalAlpha = .39;
    ctx.drawImage(map,x,y,22.5*26,18*33.4);
    ctx.globalAlpha = 1;
  }
  ctx.lineJoin = "round";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.strokeStyle = "#54e8ff";
  let future = false;
  const point = project(f);
  for (const [t,x,y] of path) {
    if (!future && t > f.t) {
      ctx.lineTo(...point);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(...point);
      ctx.setLineDash([6,6]);
      ctx.strokeStyle = "#c9dfea";
      future = true;
    }
    ctx.lineTo(x,y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = "bold 21px system-ui";
  ctx.fillStyle = "#f0faff";
  ctx.textAlign = "right";
  for (const [name,[x,y]] of [["Beale",beale],["Edwards",gates]]) {
    ctx.fillRect(x-4,y-4,8,8);
    ctx.fillText(name,x-19,Math.max(22,Math.min(192,y+7)));
  }
  ctx.save();
  ctx.translate(...point);
  ctx.rotate(f.heading);
  ctx.fillStyle = "#ffc267";
  ctx.strokeStyle = "#172a36";
  ctx.beginPath();
  ctx.moveTo(0,-14);
  ctx.lineTo(10,11);
  ctx.lineTo(0,6);
  ctx.lineTo(-10,11);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

function text(node, content) {
  if (node.textContent !== content) node.textContent = content;
}
export function updateSR71Track(f) {
  draw(f);
  text(mach, "Mach " + f.mach.toFixed(2) + " · est.");
  text(heading, f.unstart > 0 ? "Inlet unstart" : "Heading " + String(Math.round(f.heading*degrees)%360).padStart(3,"0") + "°");
  function pass(n, start, end) {
    if (f.t < start) return "Pass " + n + " · —";
    const seconds = Math.min(f.t,end) - start;
    return "Pass " + n + " · " + seconds.toFixed(3) + " s";
  }
  text(first, pass(1,e.first,e.firstEnd));
  text(second, pass(2,e.second,e.record));
  const done = f.t >= e.record;
  text(label, done ? "Two-pass average" : f.pass ? "Pass " + f.pass : "Timed course");
  text(value, done ? recordKmh.toLocaleString("en-US") + " km/h" :
    (f.pass ? (f.course/1000).toFixed(2) + " / " : "") + gateDistance/1000 + " km");
}
