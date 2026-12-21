// Entries contain only the parts changed by an action. Capture the inverse
// on undo/redo so that a live clock isn't rewound by a camera gesture.
const undo = [], redo = [];
const back = document.getElementById("undo");
const forward = document.getElementById("redo");
const limit = document.getElementById("historyLimit");
const key = "solsim-history-limit";
let batch, restoring = false, previousGroup;
function update() {
  back.disabled = !undo.length;
  forward.disabled = !redo.length;
}
function resize(value) {
  const size = Math.max(1, Math.min(200, Math.round(value) || 30));
  limit.value = size;
  // Retain the nearest undo and redo steps within a single shared budget.
  while (undo.length + redo.length > size)
    (undo.length >= redo.length ? undo : redo).shift();
  update();
}
try { resize(Number(localStorage.getItem(key))); } catch { resize(30); }
limit.onchange = () => {
  resize(limit.valueAsNumber);
  try { localStorage.setItem(key, limit.value); } catch {}
};
document.getElementById("restore").addEventListener("click", () => {
  limit.value = 30;
  limit.onchange();
});

export function record(snapshot, group) {
  if (restoring || batch?.has(snapshot)) return;
  if (!batch) {
    if (group && previousGroup === group) return;
    previousGroup = group;
    batch = new Map();
    queueMicrotask(() => { batch = null; });
    redo.length = 0;
    undo.push(batch);
    if (undo.length > limit.valueAsNumber) undo.shift();
    update();
  }
  batch.set(snapshot, snapshot());
}

function step(from, to) {
  if (!from.length) return;
  restoring = true;
  previousGroup = null;
  try {
    const entry = from.pop();
    const inverse = new Map();
    for (const snapshot of entry.keys()) inverse.set(snapshot, snapshot());
    for (const restore of entry.values()) restore();
    to.push(inverse);
  } finally {
    restoring = false;
    update();
  }
}
back.onclick = () => step(undo, redo);
forward.onclick = () => step(redo, undo);
update();
