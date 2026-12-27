// Regenerate with node scripts/pluto.mjs using the locked Astronomy Engine.
// Outside its ±730000 TT day cache the integrator starts over for each call.
// Sample barycentric positions to isolate Pluto's slow orbit from the Sun's
// faster motion around the barycentre. Include at least half an orbit beyond
// the clock limits for the 240 vertices of the Solar system path.
import { availableParallelism } from "node:os";
import { writeFileSync } from "node:fs";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { AstroTime, BaryState } from "astronomy-engine";

const edge = 730000, interval = 1825, scale = 1e7;
if (isMainThread) {
  const past = 1245, future = 845;
  const count = Math.min(6, availableParallelism());
  const data = { edge, interval, scale, past: [], future: [] };
  await Promise.all(Array.from({ length: count }, (_, index) => new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { index, count, past, future } });
    worker.on("message", ([side, i, vector]) => { data[side][i] = vector; });
    worker.on("error", reject);
    worker.on("exit", code => code === 0 ? resolve() : reject(Error("Worker failed")));
  })));
  writeFileSync(new URL("../data/pluto.json", import.meta.url), JSON.stringify(data) + "\n");
} else {
  for (const side of ["past", "future"]) {
    for (let i = workerData.index; i < workerData[side]; i += workerData.count) {
      const step = side === "past" ? -interval : interval;
      const time = AstroTime.FromTerrestrialTime(Math.sign(step) * edge + i * step);
      const { x, y, z, vx, vy, vz } = BaryState("Pluto", time);
      const vector = [x, y, z, vx * step, vy * step, vz * step].map(v => Math.round(v * scale));
      parentPort.postMessage([side, i, vector]);
    }
  }
}
