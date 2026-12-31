import { geoAzimuthalEquidistant, geoGraticule10, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import land from "world-atlas/land-110m.json";
import { spiritFlight } from "../spacecraft/spirit-flight.js";
import { events as e } from "../spacecraft/spirit-events.mjs";

const panel = document.getElementById("spiritTrack");
const [range, heading, engine, fuel, label, remaining] = panel.querySelectorAll("strong, span");
const canvas = panel.querySelector("canvas");
const ctx = canvas.getContext("2d");
const deg = 180 / Math.PI;
// Centre on the ocean so the short northern route and both landfalls fit.
const map = geoAzimuthalEquidistant().rotate([36, -48]).translate([310, 132]).scale(564);
const project = f => map([deg*f.longitude, deg*f.latitude]);
let chart;

function prepareChart() {
  const background = document.createElement("canvas");
  background.width = canvas.width;
  background.height = canvas.height;
  const g = background.getContext("2d");
  const path = geoPath(map, g);
  g.fillStyle = "#112636";
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.beginPath();
  path(geoGraticule10());
  g.strokeStyle = "#244557";
  g.stroke();
  g.beginPath();
  path(feature(land, land.objects.land));
  g.fillStyle = "#345665";
  g.fill();
  g.strokeStyle = "#71909c";
  g.stroke();

  // Sample in time, including the point at which the route ends. Neither
  // the progress marker nor the counter assumes a constant groundspeed.
  const track = [];
  for (let t = 0; t <= e.touch; t += 120) track.push([t, ...project(spiritFlight(t))]);
  g.font = "600 22px system-ui";
  g.fillStyle = "#edf7ff";
  for (const [name, t, dx, dy] of [
    ["New York", 0, 0, 34], ["St. John’s", e.johns, 0, -21],
    ["Ireland", e.ireland, -36, 40], ["Paris", e.touch, 42, 42],
  ]) {
    const [x, y] = project(spiritFlight(t));
    g.textAlign = t === e.touch ? "right" : t === 0 ? "left" : "center";
    g.fillText(name, x+dx, y+dy);
    g.beginPath();
    g.arc(x, y, 5, 0, 2*Math.PI);
    g.fill();
  }
  return { background, track };
}

function setText(el, value) {
  if (el.textContent !== value) el.textContent = value;
}

export function updateSpiritTrack(f) {
  const { background, track } = chart ??= prepareChart();
  ctx.drawImage(background, 0, 0);
  const [x, y] = project(f);
  ctx.save();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#5ee8ff";
  ctx.beginPath();
  let i = 0;
  while (i < track.length && track[i][0] <= f.t) {
    ctx.lineTo(track[i][1], track[i][2]);
    i++;
  }
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.strokeStyle = "#c9dfea";
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (; i < track.length; i++) ctx.lineTo(track[i][1], track[i][2]);
  ctx.stroke();

  // Rotate by local grid convergence too. North is vertical only on
  // the central meridian of this projection.
  const [nx, ny] = map([deg*f.longitude, deg*f.latitude+.01]);
  ctx.translate(x, y);
  const headingAngle = f.heading+f.yaw;
  ctx.rotate(headingAngle+Math.atan2(nx-x, y-ny));
  ctx.setLineDash([]);
  ctx.fillStyle = "#ffd080";
  ctx.strokeStyle = "#0b1b29";
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.lineTo(10, 12);
  ctx.lineTo(0, 7);
  ctx.lineTo(-10, 12);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.restore();

  const round = n => Math.round(n).toLocaleString("en-US");
  setText(range, round(f.range/1609.344) + " mi · est.");
  setText(heading, "Heading " + String(Math.round(deg*headingAngle+360)%360).padStart(3, "0") + "°");
  setText(engine, round(f.rpm) + " rpm");
  setText(fuel, round(f.fuel*450) + " US gal · est.");
  const minutes = Math.ceil(Math.max(0, e.touch - Math.max(0, f.t))/60);
  setText(label, f.t < 0 ? "Flight duration" : f.t < e.touch ? "To touchdown" : "Time airborne");
  setText(remaining, f.t >= e.touch ? "33 h 30 min" : Math.floor(minutes/60)+" h "+minutes%60+" min");
}
