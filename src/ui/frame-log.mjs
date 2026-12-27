function totals(name) {
  return { name, cpuMs: 0, cpuPeakMs: 0, gpuMs: 0, gpuPeakMs: 0, gpuSamples: 0 };
}

function add(total, { cpuMs, gpuMs }) {
  total.cpuMs += cpuMs;
  total.cpuPeakMs = Math.max(total.cpuPeakMs, cpuMs);
  if (gpuMs != null) {
    total.gpuMs += gpuMs;
    total.gpuPeakMs = Math.max(total.gpuPeakMs, gpuMs);
    total.gpuSamples++;
  }
}

export const cost = s => Math.max(s.cpuMs, s.gpuMs ?? 0);

export function summarize(frames) {
  const result = { ...totals("Total"), frames: frames.length, frameMs: 0, framePeakMs: 0, gpuPassSamples: 0 };
  const stages = new Map();
  let intervals = 0;
  for (const frame of frames) {
    if (frame.frameMs != null) {
      result.frameMs += frame.frameMs;
      result.framePeakMs = Math.max(result.framePeakMs, frame.frameMs);
      intervals++;
    }
    add(result, frame);
    if (frame.gpuStatus === "passes") result.gpuPassSamples++;
    for (const stage of frame.stages) {
      if (!stages.has(stage.name)) stages.set(stage.name, totals(stage.name));
      add(stages.get(stage.name), stage);
    }
  }
  if (intervals) result.frameMs /= intervals;
  else result.frameMs = result.framePeakMs = null;
  result.stages = [...stages.values()];
  for (const item of [result, ...result.stages]) {
    item.cpuMs /= frames.length;
    if (item.gpuSamples) item.gpuMs /= item.gpuSamples;
    else item.gpuMs = item.gpuPeakMs = null;
  }
  // CPU and GPU can overlap. Rank by the larger cost.
  result.stages.sort((a, b) => cost(b) - cost(a));
  return result;
}

const ms = n => n == null ? "-" : n.toFixed(2);
const row = (name, ...values) =>
  name.padEnd(21) + values.map(v => String(v).padStart(10)).join(" ");

function heaviest(frame, field) {
  if (field === "gpuMs" && frame.gpuMs != null) return "frame " + ms(frame.gpuMs) + " ms";
  const top = frame.stages.reduce((a, b) => (b[field] ?? -1) > (a[field] ?? -1) ? b : a);
  return top[field] == null ? "-" : top.name + " " + ms(top[field]) + " ms";
}

// Format only on download. During capture we retain numbers and references to
// the original stages so that delayed GPU timings land on the right line.
export function frameLog({ started, frames, reason }) {
  const stats = summarize(frames);
  const sorted = frames.filter(f => f.frameMs != null).sort((a, b) => b.frameMs - a.frameMs);
  const percentile = p => ms(sorted[sorted.length - Math.ceil(p * sorted.length)]?.frameMs);
  const lines = [
    "SolSim frame profile | " + started,
    `Recorded ${frames.length} frames | ${reason}`,
    `Frame interval (ms) | avg ${ms(stats.frameMs)} | p50 ${percentile(.50)} | p95 ${percentile(.95)} | p99 ${percentile(.99)} | max ${ms(stats.framePeakMs)}`,
    `Average FPS ${stats.frameMs ? ms(1000 / stats.frameMs) : "-"} | intervals over 16.67 ms: ${sorted.filter(f => f.frameMs > 1000 / 60).length} | over 33.33 ms: ${sorted.filter(f => f.frameMs > 1000 / 30).length}`,
    `GPU timing | ${stats.gpuSamples} whole frames | ${stats.gpuPassSamples} pass breakdowns` +
      (frames.every(f => f.gpuStatus === "unavailable") ? " (unavailable)" : ""),
    "",
    "Interval is the difference between this and the next animation frame timestamp.",
    "Gap is wall time from the end of measured CPU work to the next callback. It can include pacing, other tasks and GPU waits.",
    "CPU is elapsed time in the frame handler, including WebGL submission and any stalls.",
    "GPU queries alternate between the whole WebGL frame and individual passes. Canvas 2D and browser compositing are excluded.",
    "CPU and GPU can overlap. Drivers may include overlapping work in pass timings. Use the whole-frame timer for totals.",
    "A dash means no measurement. The GPU status on each frame explains missing samples.",
    "",
    "Slowest intervals | gap | CPU total (largest stage) | GPU frame or largest measured pass",
    ...sorted.slice(0, 10).map(f =>
      `#${f.number}  ${ms(f.frameMs)} ms | gap ${ms(f.gapMs)} ms | CPU ${ms(f.cpuMs)} ms (${heaviest(f, "cpuMs")}) | GPU ${heaviest(f, "gpuMs")}`),
    "",
    "Summary (ms) | CPU averages per frame, GPU averages per measured sample",
    row("Stage", "CPU avg", "CPU peak", "GPU avg", "GPU peak", "GPU count"),
    ...[stats, ...stats.stages].map(s =>
      row(s.name, ms(s.cpuMs), ms(s.cpuPeakMs), ms(s.gpuMs), ms(s.gpuPeakMs), s.gpuSamples)),
    "",
    "Frames in render order | times in ms | graphics settings shown when changed",
  ];
  let settings;
  for (const f of frames) {
    const flight = f.flightSeconds == null ? "" :
      " | T" + (f.flightSeconds >= 0 ? "+" : "") + ms(f.flightSeconds) + " s";
    lines.push("", `#${f.number}  +${ms(f.now - frames[0].now)} ms | interval ${ms(f.frameMs)} | gap ${ms(f.gapMs)} | CPU ${ms(f.cpuMs)} | GPU ${ms(f.gpuMs)} (${f.gpuStatus})`,
      `${f.simTime} | ${f.rate}x | ${f.subject}${flight} | ${f.camera} | zoom ${ms(f.zoom)}`);
    if (settings !== f.settings) {
      settings = f.settings;
      lines.push(settings);
    }
    const { geometries, textures, programs } = f.resources;
    lines.push(`WebGL resources | ${geometries} geometries | ${textures} textures | ${programs} programs`,
      row("Stage", "CPU", "GPU", "Calls", "Triangles", "Lines", "Points"));
    for (const s of f.stages) {
      const draws = s.draw ? [s.calls, s.triangles, s.lines, s.points] : [];
      lines.push(row(s.name, ms(s.cpuMs), ms(s.gpuMs), ...draws));
    }
  }
  return lines.join("\n") + "\n";
}
