import { setText } from "./readout.js";
import { trials, wrightFlyer } from "../spacecraft/wright-events.mjs";
import { wrightFlight } from "../spacecraft/wright-flight.js";
import "../styles/wright.css";

const panel = document.getElementById("wrightTrack");
const canvas = panel.querySelector("canvas"), ctx = canvas.getContext("2d");
const fields = panel.querySelectorAll("strong, span");
const { width, height } = canvas;
const x = u => 12 + (width - 24) * u;
const y = h => height - 12 - (height - 22) * h / 4.5;
const profiles = new Map();
const picks = document.createElement("div");
picks.setAttribute("role", "group");
picks.setAttribute("aria-label", "Jump to a trial");
panel.append(picks);

// At this scale a whole flight fits in a single pixel of the main timeline.
// The four shortcuts keep the exact UTC spacing without a long wait.
export function setupWrightTrack(seek) {
  for (const run of trials) {
    const button = document.createElement("button");
    button.textContent = "Flight " + run.trial;
    button.title = "Watch flight " + run.trial + " from the rail";
    button.onclick = () => seek(wrightFlyer.start + run.start * 1000);
    picks.append(button);
  }
}

// Each trial fills the same width. The ordinate always spans 4.5 metres.
function profile(run) {
  if (!profiles.has(run)) {
    const path = new Path2D();
    for (let i = 0; i <= 300; i++) {
      const f = wrightFlight(run.lift + run.duration * i / 300);
      path.lineTo(x(f.range / run.distance), y(f.height));
    }
    profiles.set(run, path);
  }
  return profiles.get(run);
}

export function updateWrightTrack(f) {
  const { run, range, height: h, rpm, airspeed } = f;
  const elapsed = Math.max(0, Math.min(run.duration, f.airborneTime));
  for (const run of trials) {
    const button = picks.children[run.trial - 1];
    const current = run === f.run ? "step" : "false";
    if (button.getAttribute("aria-current") !== current) button.setAttribute("aria-current", current);
  }
  const labels = [
    "Flight " + f.trial + " / 4", (Math.round(elapsed*10)/10).toFixed(1) + " s  ·  " + Math.round(range/.3048) + " / " + run.feet + " ft",
    "Wind ≈ " + run.wind + " mph", "Airspeed ≈ " + (airspeed/.44704).toFixed(1) + " mph",
    rpm ? "Engine ≈ " + Math.round(rpm) + " rpm" : "Engine stopped",
    "Propellers ≈ " + Math.round(rpm * 8/23) + " rpm",
  ];
  fields.forEach((node, i) => {
    setText(node, labels[i]);
  });
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#bbd9e52e";
  for (let i = 0; i <= 4; i++) ctx.fillRect(0, y(i), width, 2);
  const path = profile(run);
  const progress = x(range/run.distance);
  ctx.strokeStyle = "#d6e7ec93";
  ctx.setLineDash([9,8]);
  ctx.lineWidth = 3;
  ctx.stroke(path);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, progress, height);
  ctx.clip();
  ctx.strokeStyle = "#60e5ff";
  ctx.setLineDash([]);
  ctx.lineWidth = 4;
  ctx.stroke(path);
  ctx.restore();
  ctx.fillStyle = "#ffcc83";
  ctx.beginPath();
  ctx.arc(progress, y(h), 8, 0, 2*Math.PI);
  ctx.fill();
}
