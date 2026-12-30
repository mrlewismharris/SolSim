import { northbound, southbound, crossing } from "../spacecraft/sputnik-tracking.mjs";
import { sputnik1 } from "../spacecraft/sputnik-events.mjs";
import { optical } from "../spacecraft/sputnik-optical.mjs";
import { sputnikLaunch } from "../spacecraft/sputnik-orbit.js";
import { distance } from "./units.mjs";
import "../styles/sputnik.css";

const panel = document.getElementById("sputnikTrack");
const [turn, elements, inertial, low, high] = panel.querySelectorAll("strong, span");
const open = document.getElementById("sputnikLogOpen");
const canvas = panel.querySelector("canvas");
const ctx = canvas.getContext("2d");
const set = (el, text) => { if (el.textContent !== text) el.textContent = text; };
let lastSamples, lastHeight;

// Match the two projections above the profile. Use a fixed 1,000 km scale
// so the diminishing height of each peak is visible through December.
export function updateSputnikTrack({ orbit, t, e, altitude, inertialSpeed }, samples) {
  // The two optical series report Earth-relative velocity. Keep the
  // inertial readout separate so a change of frame never looks like thrust.
  set(open, orbit ? "Radio log" : "Range log");
  set(inertial, t < e.end ? "Inertial speed " + inertialSpeed.toFixed(2) + " km/s" : "");
  panel.classList.toggle("ascent", !orbit);
  if (!orbit) {
    lastSamples = null;
    return;
  }
  if (samples === lastSamples && Math.abs(altitude-lastHeight) < .5) return;
  lastSamples = samples;
  lastHeight = altitude;
  const { number, perigee, apogee, period, inclination } = orbit;
  const entry = t >= e.entry;
  set(turn, entry ? "Final descent" : "Model orbit " + number);
  set(elements, entry ? "Illustrative" : inclination.toFixed(1) + "° · " + (period / 60).toFixed(2) + " min");
  set(low, entry ? "4 Jan 1958" : "Perigee " + distance(perigee));
  set(high, entry ? (t >= e.end ? "Burn-up" : distance(altitude)) : "Apogee " + distance(apogee));

  const w = canvas.width, h = canvas.height;
  const y = km => h - 6 - km * (h-12) / 1000;
  ctx.clearRect(0, 0, w, h);
  ctx.lineWidth = 1;
  ctx.fillStyle = "#8bc1e540";
  for (let km=0; km<=1000; km+=250) ctx.fillRect(0,y(km),w,1);
  ctx.strokeStyle = "#69e6ff";
  ctx.lineWidth = 3;
  const mid = Math.floor(samples.length / 2);
  for (const first of [0, mid]) {
    ctx.beginPath();
    for (let i=first; i<=first+mid; i++) {
      if (samples[i].afterEntry) break;
      ctx.lineTo(i*w/(mid*2),y(samples[i].height));
    }
    ctx.stroke();
    ctx.setLineDash(first ? [] : [9,7]);
  }
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(w/2,y(altitude),5,0,Math.PI*2);
  ctx.fill();
}

export function setupSputnikLog(visit) {
  const dialog = document.getElementById("sputnikLog");
  const direction = document.getElementById("sputnikDirection");
  const body = dialog.querySelector("tbody");
  const head = dialog.querySelector("thead tr");
  function headings(labels, caption, source) {
    head.replaceChildren();
    for (const label of labels) {
      const cell = document.createElement("th");
      cell.textContent = label;
      cell.scope = "col";
      head.append(cell);
    }
    dialog.querySelector("p").textContent = caption + " Select a time to pause the replay.";
    dialog.querySelector("small").textContent = source;
  }
  function append(time, label, ...values) {
    const row = body.insertRow();
    const go = document.createElement("button");
    go.textContent = label;
    go.title = "Pause at " + new Date(time).toISOString().replace("T", " ").replace("Z", " UTC");
    go.onclick = () => {
      dialog.close();
      visit(time);
    };
    row.insertCell().append(go);
    for (const value of values) row.insertCell().textContent = value;
  }
  function radio(north) {
    const passes = (north ? northbound : southbound).map(pass => crossing(pass, north));
    const errors = passes.map(({ difference }) => Math.abs(difference));
    const rms = Math.sqrt(errors.reduce((sum, x) => sum + x * x, 0) / passes.length);
    headings(["Observed UTC", "Model UTC", "Difference"],
      "40° N · October 1957 · RMS error " + rms.toFixed(2) + " s · Largest error " +
        Math.max(...errors).toFixed(2) + " s.",
      "IGY Satellite Report 8 · Part I, table " + (north ? 3 : 2));
    for (const { recorded, model, difference } of passes) {
      const observed = new Date(recorded).toISOString();
      const diff = Math.abs(difference).toFixed(2);
      append(recorded, observed.slice(8, 10) + " Oct " + observed.slice(11, 19),
        new Date(Math.round(model / 10) * 10).toISOString().slice(11, 22),
        diff === "0.00" ? "0.00 s" : diff + (difference < 0 ? " s early" : " s late"));
    }
  }
  function range(speed) {
    const description = speed
      ? "Compare the R-7’s speed relative to the rotating Earth in metres per second."
      : "Altitude in kilometres includes Earth’s curvature. The last column measures the full distance between the recorded and simulated positions.";
    headings(["Time (s)", "Observed", "Model", speed ? "Difference" : "Offset"],
      description, "Tyuratam range report · 17 October 1957 · Tables 1 and 2 · Selected measurements constrain the trajectory.");
    const height = (x, y, z) => ((Math.hypot(x, 6371000 + y, z) - 6371000) / 1000).toFixed(3);
    for (const [t, x, y, z, v] of optical) {
      if (speed && v == null) continue;
      const [mx, my, mz, mv] = sputnikLaunch(t);
      const time = sputnik1.start + Math.round(t * 1000);
      if (speed) {
        const diff = Math.round(mv) - v;
        append(time, "T+" + t, v, Math.round(mv), (diff > 0 ? "+" : "") + diff + " m/s");
      } else {
        append(time, "T+" + t, height(x, y, z), height(mx, my, mz),
          Math.round(Math.hypot(mx - x, my - y, mz - z)) + " m");
      }
    }
  }
  function showRows() {
    body.replaceChildren();
    const value = direction.value;
    if (value === "height" || value === "speed") range(value === "speed");
    else radio(value === "north");
    body.parentElement.parentElement.scrollTop = 0;
  }
  direction.onchange = showRows;
  dialog.onbeforetoggle = event => {
    if (event.newState === "open") showRows();
  };
  open.onclick = () => {
    direction.value = panel.classList.contains("ascent") ? "height" : "north";
    dialog.showModal();
  };
}
