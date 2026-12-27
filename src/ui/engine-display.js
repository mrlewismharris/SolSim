import { boosterBells, shipBells } from "../spacecraft/raptors.js";
import { bells } from "../spacecraft/apollo-launch.mjs";
import { griffinMounts, merlinMounts } from "../spacecraft/falcon-flight.js";
import "../styles/engines.css";

const panel = document.getElementById("engineStatus");

// The ground track shares this corner and disappears on small screens.
export let trackVisible = false;
new ResizeObserver(([entry]) => {
  const height = entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height;
  trackVisible = height > 0;
  panel.style.setProperty("--track-height", height + "px");
}).observe(document.getElementById("map"));

// Keep each dot in the nozzle order used by its stage. For attitude jets
// the rows show aft, forward and (on Eagle) lateral thrusters.
const face = (mounts, scale, r) => mounts.map(([x, z]) => ({ u: z * scale, v: x * scale, r }));
const single = [{ u: 0, v: 0, r: 21 }];
const merlin = face(merlinMounts, 24, 8);
const saturn = face(bells, 5.65, 11);
const jets = Array.from({ length: 8 }, (_, i) => ({ u: ((i % 4) - 1.5) * 16, v: i < 4 ? -10 : 10, r: 6.5 }));
const layouts = {
  booster: ["Booster", boosterBells.map(({ u, v }) => ({ u: u * 9.1, v: v * 9.1, r: 4.1 }))],
  ship: ["Ship", shipBells.map(({ u, v, r }) => ({ u: u * 8.8, v: v * 8.8, r: r * 8 }))],
  left: ["Left", merlin],
  core: ["Core", merlin],
  right: ["Right", merlin],
  upper: ["MVac", single],
  lander: ["Griffin", face(griffinMounts, 37, 10)],
  first: ["S-IC", saturn],
  second: ["S-II", saturn],
  third: ["S-IVB", single],
  service: ["SPS", single],
  descent: ["Descent", single],
  ascent: ["Ascent", single],
  columbia: ["CSM RCS", jets],
  eagle: [
    "LM RCS",
    [...jets.map((p) => ({ ...p, v: p.v - 7 })), { u: -8, v: 22, r: 6.5 }, { u: 8, v: 22, r: 6.5 }],
  ],
};

function stages({ engines, t, e }) {
  if (engines.booster) return "booster ship";
  if (engines.lander) {
    if (t < e.sideSep + 5) return "left core right";
    if (t < e.split + 8) return "core upper";
    return t < e.detach ? "upper lander" : "lander";
  }
  if (engines.core) return "core upper";
  if (t < e.split + 5) return "first second";
  if (t < e.split2 + 5) return "second third";
  if (t < e.detach) return "third service";
  if (t >= e.undock && t < e.redock) {
    return t < e.ascent ? "service columbia descent eagle" : "service columbia ascent eagle";
  }
  return t < e.sm ? "service columbia" : "";
}

function dial(key) {
  const [stage, bells] = layouts[key];
  const card = document.createElement("div");
  card.dataset.stage = key;
  card.setAttribute("role", "img");
  card.innerHTML = `<svg viewBox="-50 -50 100 100" aria-hidden="true">
    <circle r="45" class="face" />
    <path d="M-38 24 A45 45 0 1 1 38 24" class="rim" pathLength="1" />
    <g>${bells.map(({ u, v, r }) => `<circle cx="${u}" cy="${v}" r="${r}" />`).join("")}</g>
    </svg>
    <div><strong>${stage}</strong><span></span><small> / ${bells.length}</small></div>`;
  panel.append(card);
  const points = card.querySelectorAll("g circle");
  const rim = card.querySelector(".rim");
  const count = card.querySelector("span");
  let previous = -1;
  return (engines) => {
    const power = engines[key];
    let lit = 0;
    for (let i = 0; i < points.length; i++) {
      const firing = power[i] > 0.001;
      if (firing) lit++;
      points[i].classList.toggle("lit", firing);
    }
    if (previous === lit) return;
    previous = lit;
    count.textContent = lit;
    rim.style.strokeDasharray = `${lit / bells.length} 1`;
    card.setAttribute("aria-label", `${stage}, ${lit} of ${bells.length} engines firing`);
  };
}

let visible = "",
  dials = [];
export function updateEngineDisplay(flight) {
  const next = flight?.engines ? stages(flight) : "";
  if (next !== visible) {
    visible = next;
    panel.hidden = !next;
    panel.replaceChildren();
    dials = next ? next.split(" ").map(dial) : [];
  }
  for (const update of dials) update(flight.engines);
}
