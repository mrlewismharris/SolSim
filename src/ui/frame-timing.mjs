// TIME_ELAPSED queries cannot nest. Alternate one query around the entire
// WebGL frame with individual passes. Some drivers include overlapping work
// in pass timings, so adding them would overstate the frame cost.
const maxPending = 6;
const timeoutMs = 2000;

export class FrameProfile {
  pending = [];
  frames = [];
  nextSample = 0;
  wholeFrame = true;

  constructor(gl) {
    this.gl = gl;
    this.timer = gl?.getExtension("EXT_disjoint_timer_query_webgl2");
  }

  release(batch, status) {
    batch.frame.gpuStatus = status;
    for (const { query } of batch.queries) this.gl.deleteQuery(query);
  }

  discard(status = "interrupted") {
    for (const batch of this.pending) this.release(batch, status);
    this.pending.length = 0;
  }

  poll(now) {
    this.entered = performance.now();
    // The next animation callback closes the interval for the work just done.
    // Using the previous interval would put spikes one frame too late.
    const previous = this.frames.at(-1);
    if (previous?.frameMs === null) {
      previous.frameMs = now - previous.now;
      previous.gapMs = this.entered - this.mark;
    }
    const { gl, timer, pending } = this;
    while (pending.length) {
      const batch = pending[0];
      const { queries, frame } = batch;
      const ready = queries.every(({ query }) =>
        gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE));
      if (gl.getParameter(timer.GPU_DISJOINT_EXT)) {
        this.discard("disjoint");
        return;
      }
      if (!ready && now - frame.now < timeoutMs) break;
      pending.shift();
      if (!ready) {
        this.release(batch, "timeout");
        continue;
      }
      const results = queries.map(({ query }) => gl.getQueryParameter(query, gl.QUERY_RESULT));
      if (results.some(ns => !Number.isFinite(ns) || ns < 0)) {
        this.release(batch, "invalid result");
        continue;
      }
      queries.forEach(({ target }, i) => target.gpuMs = results[i] / 1e6);
      this.release(batch, batch.scope);
    }
  }

  // Keep a pending tail for the next live update instead of mixing a late
  // GPU result with another frame's CPU timings.
  takeReady() {
    const first = this.pending[0]?.frame;
    return this.frames.splice(0, first ? this.frames.indexOf(first) : this.frames.length);
  }

  begin(now, recording) {
    const frame = this.frame = {
      now, frameMs: null, gapMs: null, gpuMs: null, stages: [],
      gpuStatus: this.timer ? "not sampled" : "unavailable",
    };
    this.recording = recording;
    if (this.timer && (recording || now >= this.nextSample)) {
      if (this.pending.length < maxPending) {
        this.batch = { frame, queries: [], scope: this.wholeFrame ? "frame" : "passes" };
        this.wholeFrame = !this.wholeFrame;
        this.nextSample = now + 100;
      } else frame.gpuStatus = "queue full";
    }
    this.start = this.mark = this.entered;
    this.stage = { name: "Profiler", gpuMs: null };
    return frame;
  }

  // Three normally resets these counts on every renderer.render(), but
  // one pass can render several scenes. Count all draws until the next phase.
  beginDraws(info) {
    if (!this.recording) return;
    this.info = info;
    this.autoReset = info.autoReset;
    info.autoReset = false;
  }

  endDraws() {
    this.endQuery();
    this.phase("Presentation");
    if (this.info) {
      const { memory, programs } = this.info;
      this.info.autoReset = this.autoReset;
      this.info = null;
      this.frame.resources = { ...memory, programs: programs.length };
    }
  }

  endQuery() {
    if (!this.query) return;
    this.gl.endQuery(this.timer.TIME_ELAPSED_EXT);
    this.query = null;
  }

  phase(name, draw = false) {
    const { gl, timer, stage, info, batch } = this;
    if (batch?.scope === "passes") this.endQuery();
    const now = performance.now();
    stage.cpuMs = now - this.mark;
    this.frame.stages.push(stage);
    if (stage.draw && info) {
      const { calls, triangles, lines, points } = info.render;
      Object.assign(stage, { calls, triangles, lines, points });
    }
    this.mark = now;
    if (!name) return;
    this.stage = { name, draw, gpuMs: null };
    if (!draw) return;
    info?.reset();
    if (batch && !this.query) {
      this.query = gl.createQuery();
      if (this.query) {
        const target = batch.scope === "frame" ? this.frame : this.stage;
        batch.queries.push({ query: this.query, target });
        gl.beginQuery(timer.TIME_ELAPSED_EXT, this.query);
      } else {
        this.release(batch, "query failed");
        this.batch = null;
      }
    }
  }

  end(date, view, rate, flight) {
    this.phase(null);
    const { frame, batch } = this;
    frame.cpuMs = this.mark - this.start;
    if (batch?.queries.length) {
      frame.gpuStatus = "pending";
      this.pending.push(batch);
    }
    this.batch = null;
    if (this.recording) {
      frame.simTime = date.toISOString();
      frame.subject = view.system ? "Solar system" : view.subject?.name ?? "ISS";
      frame.camera = view.system ? "overview" : flight?.cameraId || view.mode;
      frame.flightSeconds = flight?.t;
      frame.zoom = (view.system ?? view).zoom;
      frame.rate = rate;
    }
    this.frames.push(frame);
  }
}
