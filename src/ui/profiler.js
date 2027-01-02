import { FrameProfile } from "./frame-timing.mjs";
import { cost, frameLog, summarize } from "./frame-log.mjs";
import { setText } from "./readout.js";

const $ = id => document.getElementById(id);
const canvas = $("space");
const fps = $("fps");
const panel = $("profiler");
const summary = $("frameSummary");
const rows = $("frameRows");
const note = $("frameNote");
const record = $("frameRecord");
const download = $("frameDownload");
const count = $("frameCount");
const limit = 3600;

function cells(row, stage) {
  setText(row.cells[0] ?? row.insertCell(), stage.name);
  let i = 1;
  for (const ms of [stage.cpuMs, stage.cpuPeakMs, stage.gpuMs, stage.gpuPeakMs])
    setText(row.cells[i++] ?? row.insertCell(), ms == null ? "—" : ms.toFixed(2));
}

function publish(frames) {
  if (!frames.length) return;
  const stats = summarize(frames);
  stats.gpuAvailable = !!profile.timer;
  window.solSimProfile = stats;
  setText(summary, stats.frameMs.toFixed(1) + " ms/frame · " +
    stats.framePeakMs.toFixed(1) + " ms peak");
  cells($("frameTotal"), stats);
  const top = stats.stages.slice(0, 8);
  while (rows.rows.length > top.length) rows.deleteRow(-1);
  top.forEach((stage, i) => {
    const row = rows.rows[i] ?? rows.insertRow();
    row.style.setProperty("--share", 100 * cost(stage) / (cost(top[0]) || 1) + "%");
    cells(row, stage);
  });
  setText(note, profile.timer
    ? `GPU samples · ${stats.gpuSamples} totals · ${stats.gpuPassSamples} breakdowns`
    : "GPU timing unavailable");
}

const toggles = ["lowQuality", "fxaa", "lowCloud", "midCloud", "highCloud",
  "cloudShadows", "rayleigh", "windDrift", "aurora", "lightning"].map($);
function graphics() {
  return `Render ${canvas.width}x${canvas.height} | bloom ${$("bloomAmount").value}% | enabled ` +
    (toggles.filter(el => el.checked).map(el => el.id).join(", ") || "none");
}

let profile, start, capture;
let intervals = 0;
let recording = false, finishing = false;

function controls() {
  const n = capture.frames.length;
  record.disabled = finishing;
  record.textContent = recording ? "Stop" : "Record";
  record.setAttribute("aria-pressed", String(recording));
  record.title = recording ? "Stop recording" :
    `Start a new capture of up to ${limit} frames. Replaces the previous log.`;
  download.disabled = !n || recording || finishing;
  count.textContent = finishing ? "Finishing…" :
    n === limit ? limit + " · full" : n + (n === 1 ? " frame" : " frames");
}

function stop(reason) {
  recording = false;
  capture.reason = reason;
  finishing = !!profile && capture.frames.length > 0;
  controls();
}

record.onclick = () => {
  if (recording) return stop("stopped");
  capture = { started: new Date().toISOString(), frames: [] };
  recording = true;
  controls();
};
download.onclick = () => {
  const file = new Blob([frameLog(capture)], { type: "text/plain;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "solsim-frames-" + capture.started.replaceAll(":", "-") + ".txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};

function reset() {
  profile?.discard();
  profile = start = undefined;
  intervals = 0;
  // There may be no next animation callback. Preserve the partial log.
  if (recording || finishing) stop("interrupted");
  delete window.solSimProfile;
  fps.textContent = "— FPS";
  summary.textContent = "Sampling…";
  $("frameTotal").replaceChildren();
  rows.replaceChildren();
  note.textContent = "";
}
document.addEventListener("visibilitychange", reset);
canvas.addEventListener("webglcontextlost", reset);
canvas.addEventListener("webglcontextrestored", reset);
new MutationObserver(reset).observe(panel, { attributeFilter: ["hidden"] });

export function beginFrame(now) {
  if (panel.hidden && fps.hidden) {
    start = undefined;
    intervals = 0;
    return;
  }
  if (!panel.hidden) profile ??= new FrameProfile(canvas.getContext("webgl2"));
  profile?.poll(now);
  if (finishing && !profile.pending.some(batch => batch.frame.number)) {
    finishing = false;
    controls();
  }
  if (start === undefined) start = now;
  else intervals++;
  if (now - start >= 750) {
    const interval = (now - start) / intervals;
    if (!fps.hidden) setText(fps, (1000 / interval).toFixed(1) + " FPS");
    if (profile) publish(profile.takeReady());
    start = now;
    intervals = 0;
  }
  if (!profile) return;
  const frame = profile.begin(now, recording);
  if (recording) {
    frame.settings = graphics();
    frame.number = capture.frames.push(frame);
    if (frame.number === limit) stop("frame limit reached");
    else if (frame.number === 1 || now - capture.updated >= 250) {
      capture.updated = now;
      setText(count, frame.number + (frame.number === 1 ? " frame" : " frames"));
    }
  }
  profile.phase("Frame setup");
  return profile;
}
