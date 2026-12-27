import assert from "node:assert/strict";
import { FrameProfile } from "../src/ui/frame-timing.mjs";
import { frameLog, summarize } from "../src/ui/frame-log.mjs";

// Simulate delayed results even on browsers without hardware timer support.
const queries = [];
let active, disjoint = false;
const gl = {
  QUERY_RESULT_AVAILABLE: 1,
  QUERY_RESULT: 2,
  getExtension: () => ({ TIME_ELAPSED_EXT: 3, GPU_DISJOINT_EXT: 4 }),
  createQuery() {
    const query = { ready: false };
    queries.push(query);
    return query;
  },
  beginQuery(type, query) {
    assert.equal(type, 3);
    assert.ok(!active, "nested elapsed query");
    active = query;
  },
  endQuery() {
    assert.ok(active);
    active = null;
  },
  getParameter(type) {
    assert.equal(type, 4);
    return disjoint;
  },
  getQueryParameter(query, type) {
    assert.ok(!query.deleted);
    if (type === this.QUERY_RESULT_AVAILABLE) return query.ready;
    assert.ok(query.ready, "blocking query read");
    return query.ns;
  },
  deleteQuery(query) {
    assert.ok(!query.deleted);
    query.deleted = true;
  },
};
const info = {
  autoReset: true,
  memory: { textures: 4, geometries: 9 },
  programs: [],
  reset() { this.render = { calls: 0, triangles: 0, points: 0, lines: 0 }; },
};
const profile = new FrameProfile(gl);
function render(now) {
  profile.poll(now);
  const frame = profile.begin(now, true);
  profile.beginDraws(info);
  profile.phase("Sky", true);
  info.render.calls += 2;
  profile.phase("Earth", true);
  info.render.calls++;
  profile.endDraws();
  assert.ok(!active);
  assert.ok(info.autoReset);
  profile.end(new Date(0), { mode: "third", zoom: 1 }, 1);
  assert.equal(frame.stages[1].calls, 2);
  assert.equal(frame.stages[2].calls, 1);
  return frame;
}
const total = render(0);
const passes = render(47);
assert.equal(queries.length, 3);
assert.equal(total.frameMs, 47);
assert.equal(profile.takeReady().length, 0);
Object.assign(queries[0], { ready: true, ns: 12e6 });
Object.assign(queries[2], { ready: true, ns: 8e6 });
const next = render(63);
assert.deepEqual(profile.takeReady(), [total]);
assert.equal(total.gpuMs, 12);
assert.ok(total.stages.every(s => s.gpuMs === null));
assert.equal(passes.stages[2].gpuMs, null);
Object.assign(queries[1], { ready: true, ns: 7e6 });
Object.assign(queries[3], { ready: true, ns: 6e6 });
profile.poll(80);
assert.deepEqual(profile.takeReady(), [passes, next]);
assert.equal(passes.gpuMs, null);
assert.equal(passes.stages[1].gpuMs, 7);
assert.equal(passes.stages[2].gpuMs, 8);
const stats = summarize([total, passes, next]);
assert.equal(stats.gpuMs, 9);
assert.equal(stats.gpuPeakMs, 12);
assert.equal(stats.gpuSamples, 2);
assert.equal(stats.gpuPassSamples, 1);
assert.equal(stats.framePeakMs, 47);
assert.equal(stats.stages.find(s => s.name === "Earth").gpuPeakMs, 8);

const invalid = [render(80), render(100)];
disjoint = true;
profile.poll(120);
disjoint = false;
assert.ok(invalid.every(f => f.gpuStatus === "disjoint" && f.gpuMs === null));
assert.ok(queries.every(q => q.deleted));

const stalled = Array.from({ length: 12 }, (_, i) => render(120 + 20 * i));
assert.ok(stalled.some(f => f.gpuStatus === "queue full"));
profile.poll(3000);
assert.equal(stalled[0].gpuStatus, "timeout");
assert.ok(queries.every(q => q.deleted));

const last = render(3000);
profile.discard();
assert.ok(queries.every(q => q.deleted));
assert.equal(last.gpuStatus, "interrupted");
last.number = 1;
last.settings = "test";
const log = frameLog({ frames: [last], started: "test", reason: "interrupted" });
assert.match(log, /interval -/);
assert.doesNotMatch(log, /NaN|Infinity|undefined/);
