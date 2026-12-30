import { soyuz5, soyuz5Planned, events, plannedEvents } from "../spacecraft/soyuz-events.mjs";
import { soyuzGeo } from "../spacecraft/soyuz-orbit.js";
import "../styles/soyuz.css";

const $ = id => document.getElementById(id);
const panel = $("soyuzTrack");
const [title, metric, left, right] = panel.querySelectorAll("strong, span");
const canvas = panel.querySelector("canvas"), ctx = canvas.getContext("2d");
const cyan = "#65e6ff", amber = "#ffc486";
const label = (node, value) => { if (node.textContent !== value) node.textContent = value; };

// Plot both returns on one true time scale from the start of each burn.
// The tracks use the actual simulated heights, independently of the
// phase alignment used by the scenario selector.
const scale = Math.max(events.land - events.retro, plannedEvents.land - plannedEvents.retro);
const x = seconds => 9 + (canvas.width - 18) * Math.min(1, seconds / scale);
const y = height => canvas.height - 9 - (canvas.height - 18) * height / 260;
function descent(mission, e) {
  const path = new Path2D();
  for (let i = 0; i <= 320; i++) {
    const age = (e.land - e.retro) * i / 320;
    path.lineTo(x(age), y(soyuzGeo(e.retro + age, mission).height));
  }
  return path;
}

let paths;
export function updateSoyuzTrack(f) {
  const { t, e, planned, dockingRange } = f;
  const descending = t >= e.retro;
  canvas.hidden = !descending;
  if (!descending) {
    const close = t >= e.handoff && t <= e.undock + 120;
    label(title, planned ? "Planned · What if?" : "Historical");
    label(metric, close ? "Port gap " + (dockingRange < .5 ? Math.round(dockingRange * 1000) + " mm"
        : dockingRange.toFixed(1) + " m")
      : "Inertial " + f.inertialSpeed.toFixed(2) + " km/s");
    label(left, t < e.eva ? "Soyuz 5 · 3 aboard" : t < e.evaEnd ? "Crew transfer" : "Soyuz 5 · Volynov");
    label(right, t < e.dock ? "Target ship" : t < e.latch ? "Captured" : t < e.undock ? "Docked" : "Solo");
    left.style.color = right.style.color = "";
    return;
  }
  label(title, "Altitude");
  label(metric, "Minutes after retrofire");
  label(left, "Historical · " + ((events.land - events.retro) / 60).toFixed(1));
  label(right, "Planned · " + ((plannedEvents.land - plannedEvents.retro) / 60).toFixed(1));
  left.style.color = cyan;
  right.style.color = amber;
  paths ??= [descent(soyuz5, events), descent(soyuz5Planned, plannedEvents)];
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#8bc1e540";
  for (let i = 0; i <= 40; i += 10) ctx.fillRect(x(i * 60), 10, 1, canvas.height - 19);
  for (const i of [Number(!planned), Number(planned)]) {
    const active = i === Number(planned);
    ctx.strokeStyle = ctx.fillStyle = i ? amber : cyan;
    ctx.lineWidth = active ? 4 : 2.5;
    ctx.setLineDash(active ? [] : [8, 6]);
    ctx.stroke(paths[i]);
    if (active) {
      ctx.beginPath();
      ctx.arc(x(Math.min(e.land, t) - e.retro), y(f.altitude), 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

// Illustrative magnetic-wire transport. Both reels use elapsed seconds,
// so pause, reverse and jumping to the hatch-seal event all agree.
const recorder = document.createElement("div");
recorder.id = "wireRecorder";
recorder.hidden = true;
recorder.innerHTML = `<svg viewBox="0 0 112 56" aria-hidden="true">
  <rect x="1" y="1" width="110" height="54" rx="7" fill="#1d3443" stroke="#73939f"/>
  <path d="M14 34L44 49H68L98 34" fill="none" stroke="#f6d69d" stroke-width="1.6"/>
  <rect x="49" y="39" width="14" height="11" rx="2" fill="#78949b" stroke="#c4dfe8"/>
  ${[29,83].map(x => `<g transform="translate(${x} 25)">
    <circle r="20" fill="#162431" stroke="#91acbb" stroke-width="2"/>
    <circle class="winding" r="14" fill="#c09a68" stroke="#eac797"/>
    <g class="spool" fill="#bcd4da">
      ${[0,120,240].map(a => `<path transform="rotate(${a})" d="M-2 0L-4 -18H4L2 0Z"/>`).join("")}
      <circle r="7"/><circle r="3" fill="#1d3443"/>
    </g></g>`).join("")}
  </svg><div><strong>● Wire recorder</strong><span></span><small>Reconstruction · silent</small></div>`;
const reels = [...recorder.querySelectorAll(".spool")];
const windings = recorder.querySelectorAll(".winding");
const reading = recorder.querySelector("span");
export function updateRecorder(f) {
  const visible = f && !f.planned && f.t >= f.e.recorder && f.t < f.e.release;
  if (recorder.hidden === !!visible) recorder.hidden = !visible;
  if (!visible) return;
  const guide = !$("guide").hidden && !$("guideStory").hidden && !$("guide").classList.contains("folded")
    && !$("ui").hasAttribute("data-timeline-pane");
  const anchor = !guide ? $("flightNote")
    : $("guideIssue").hidden ? $("guideCaption") : $("guideIssue");
  if (recorder.previousElementSibling !== anchor) anchor.after(recorder);
  const elapsed = f.t - f.e.recorder;
  const fraction = elapsed / (f.e.release - f.e.recorder);
  reels.forEach((reel, i) => {
    const r = Math.sqrt(60 + 225 * (i ? fraction : 1 - fraction));
    windings[i].setAttribute("r", r);
    const initial = i ? Math.sqrt(60) : Math.sqrt(285);
    reel.setAttribute("transform", "rotate(" + 3200 * elapsed / (initial + r) + ")");
  });
  label(reading, f.t < f.e.seal ? "Load on the harness" : "Burning hatch seal");
}
