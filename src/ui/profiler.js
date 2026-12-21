const fps = document.getElementById("fps");
const panel = document.getElementById("profiler");
const summary = document.getElementById("frameSummary");
const rows = document.getElementById("frameRows");
const note = document.getElementById("frameNote");

class FrameProfile {
  gl = document.getElementById("space").getContext("webgl2");
  timer = this.gl.getExtension("EXT_disjoint_timer_query_webgl2");
  pending = [];
  nextSample = 0;
  stages = new Map();
  cpu = 0;
  count = 0;

  stage(name) {
    if (!this.stages.has(name))
      this.stages.set(name, { name, total: 0, peak: 0, gpu: 0, samples: 0 });
    return this.stages.get(name);
  }

  discard() {
    for (const { query } of this.pending) this.gl.deleteQuery(query);
    this.pending.length = 0;
  }

  begin(now) {
    // Sample complete sets of passes. Never wait for the GPU or build a backlog.
    const { gl, timer, pending } = this;
    if (timer && pending.length) {
      const last = pending.at(-1).query;
      const ready = gl.getQueryParameter(last, gl.QUERY_RESULT_AVAILABLE);
      if (gl.getParameter(timer.GPU_DISJOINT_EXT)) this.discard();
      else if (ready) {
        for (const { name, query } of pending) {
          const stage = this.stage(name);
          stage.gpu += gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
          stage.samples++;
        }
        this.discard();
      }
    }
    this.sample = timer && !pending.length && now >= this.nextSample;
    if (this.sample) this.nextSample = now + 100;
    this.start = this.mark = performance.now();
    this.name = "Orbit & mission";
  }

  phase(name, draw = false) {
    const { gl, timer } = this;
    if (this.query) {
      gl.endQuery(timer.TIME_ELAPSED_EXT);
      this.pending.push({ name: this.name, query: this.query });
      this.query = null;
    }
    const now = performance.now();
    const stage = this.stage(this.name);
    const elapsed = now - this.mark;
    stage.total += elapsed;
    stage.peak = Math.max(stage.peak, elapsed);
    this.name = name;
    this.mark = now;
    if (draw && this.sample) {
      this.query = gl.createQuery();
      if (this.query) gl.beginQuery(timer.TIME_ELAPSED_EXT, this.query);
    }
  }

  end() {
    this.phase(null);
    this.cpu += this.mark - this.start;
    this.count++;
  }

  publish(interval) {
    const stages = [...this.stages.values()];
    for (const s of stages) {
      s.avg = s.total / this.count;
      s.gpuAvg = s.samples ? s.gpu / s.samples : 0;
      // CPU and GPU can overlap, so rank by the larger cost.
      s.cost = Math.max(s.avg, s.gpuAvg);
    }
    stages.sort((a, b) => b.cost - a.cost);
    summary.textContent =
      interval.toFixed(1) +
      " ms/frame · " +
      (this.cpu / this.count).toFixed(1) +
      " ms CPU";
    rows.replaceChildren(
      ...stages.slice(0, 8).map((s) => {
        const row = document.createElement("tr");
        row.style.setProperty(
          "--share",
          (100 * s.cost) / (stages[0].cost || 1) + "%",
        );
        for (const value of [
          s.name,
          s.avg.toFixed(2),
          s.peak.toFixed(2),
          s.samples ? s.gpuAvg.toFixed(2) : "—",
        ]) {
          row.insertCell().textContent = value;
        }
        return row;
      }),
    );
    note.textContent =
      "CPU avg / peak · " +
      (this.timer ? "GPU sampled avg" : "GPU timing unavailable");
    window.solSimProfile = {
      frameMs: interval,
      cpuMs: this.cpu / this.count,
      frames: this.count,
      stages: stages.map((s) => ({
        name: s.name,
        cpuMs: s.avg,
        cpuPeakMs: s.peak,
        gpuMs: s.samples ? s.gpuAvg : null,
        gpuSamples: s.samples,
      })),
    };
    this.stages.clear();
    this.cpu = this.count = 0;
  }
}

let profile,
  start,
  intervals = 0;
function reset() {
  profile?.discard();
  profile = start = undefined;
  intervals = 0;
  delete window.solSimProfile;
  fps.textContent = "— FPS";
  summary.textContent = "Sampling…";
  rows.replaceChildren();
  note.textContent = "";
}
document.addEventListener("visibilitychange", reset);
const observer = new MutationObserver(reset);
for (const element of [fps, panel])
  observer.observe(element, { attributeFilter: ["hidden"] });

export function beginFrame(now) {
  if (panel.hidden && fps.hidden) return;
  if (!panel.hidden) profile ??= new FrameProfile();
  if (start === undefined) start = now;
  else {
    intervals++;
    if (now - start >= 750) {
      const interval = (now - start) / intervals;
      if (!fps.hidden) fps.textContent = (1000 / interval).toFixed(1) + " FPS";
      profile?.publish(interval);
      start = now;
      intervals = 0;
    }
  }
  profile?.begin(now);
  return profile;
}
