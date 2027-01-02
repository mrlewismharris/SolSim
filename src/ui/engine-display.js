import { setText } from "./readout.js";
import { boosterBells, shipBells } from "../spacecraft/raptors.js";
import { bells } from "../spacecraft/apollo-launch.mjs";
import { griffinMounts, merlinMounts } from "../spacecraft/falcon-flight.js";
import { engineLevels, fuelBudget } from "../spacecraft/engine-levels.js";
import "../styles/engines.css";

const panel = document.getElementById("engineStatus");
const ui = document.getElementById("ui");
const legend = document.createElement("span");
legend.className = "engineKey";
legend.setAttribute("aria-hidden", "true");
legend.innerHTML = '<span class="throttle">Throttle</span><span class="fuel">Fuel remaining</span>';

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
// Each RD-107 and RD-108 has four main combustion chambers.
const chambers = [[-1,-1], [-1,1], [1,-1], [1,1]];
const strapOns = [[-19,-19], [19,-19], [19,19], [-19,19]].flatMap(([u, v]) =>
  chambers.map(([x, z]) => ({ u: u + x * 6, v: v + z * 6, r: 5 })));
const twins = [{ u: -19, v: 0, r: 15 }, { u: 19, v: 0, r: 15 }];
const layouts = {
  rcs: ["RCS", "Discovery · Selected reaction control jets, including failed L3A",
    [...jets.slice(0, 6).map((p, i) => ({ ...p, u: (i % 3 - 1) * 18, v: i < 3 ? -16 : 0 })), {u: 0, v: 18, r: 6.5}]],
  ssme: ["SSME", "Discovery · Space Shuttle main engines", face([[-1, 0], [.8, -1], [.8, 1]], 18, 14)],
  shuttleSrb: ["Boosters", "Discovery · Solid rocket boosters", twins],
  shuttleOms: ["OMS", "Discovery · Orbital manoeuvring system", twins],
  rs25: ["RS-25", "Space Launch System · Core stage", face(chambers, 15, 12)],
  srb: ["Boosters", "Space Launch System · Solid rocket boosters", twins],
  icps: ["RL10", "Interim Cryogenic Propulsion Stage · RL10B-2", single],
  oms: ["OMS-E", "European Service Module · Main engine", single],
  aux: ["Aux", "European Service Module · Auxiliary engines", jets],
  cmRcs: ["CM RCS", "Crew module · Raise burn", Array.from({ length: 12 }, (_, i) =>
    ({ u: (i % 4 - 1.5) * 16, v: (Math.floor(i / 4) - 1) * 16, r: 5 }))],
  orionRcs: ["ESM RCS", "Service module · Translation pulses only", Array.from({ length: 24 }, (_, i) =>
    ({ u: (i % 6 - 2.5) * 11, v: (Math.floor(i / 6) - 1.5) * 13, r: 4.5 }))],
  j5: ["J-5C", "Wright Whirlwind · Estimated power and fuel", single],
  j58: ["J58", "Pratt & Whitney J58 · Estimated power and JP-7", [{ u: -19, v: 0, r: 15 }, { u: 19, v: 0, r: 15 }]],
  rd0110: ["RD-0110", "Block I engine · Main chambers", face(chambers, 15, 12)],
  skd: ["SKD", "Service module · Main engine", single],
  soft: ["Landing", "Soft-landing rockets", face(chambers, 15, 12)],
  rd0109: ["RD-0109", "Block E · Main engine", single],
  tdu: ["TDU-1", "Instrument module · Braking engine", single],
  rd107: ["RD-107", "Four side engines · Main chambers", strapOns],
  rd108: ["RD-108", "Block A engine · Main chambers", face(chambers, 15, 12)],
  booster: [
    "Booster", "Super Heavy booster · Raptor engines",
    boosterBells.map(({ u, v }) => ({ u: u * 9.1, v: v * 9.1, r: 4.1 })),
  ],
  ship: [
    "Ship", "Starship upper stage · Raptor engines",
    shipBells.map(({ u, v, r }) => ({ u: u * 8.8, v: v * 8.8, r: r * 8 })),
  ],
  left: ["Left", "Falcon Heavy left booster · Merlin engines", merlin],
  heavyCore: ["Core", "Falcon Heavy centre core · Merlin engines", merlin],
  right: ["Right", "Falcon Heavy right booster · Merlin engines", merlin],
  core: ["Core", "Falcon 9 first stage · Merlin engines", merlin],
  upper: ["MVac", "Merlin Vacuum Engine", single],
  lander: ["Griffin", "Griffin-1 lunar lander · Main engines", face(griffinMounts, 37, 10)],
  first: ["S-IC", "Saturn V first stage · F-1 engines", saturn],
  second: ["S-II", "Saturn V second stage · J-2 engines", saturn],
  third: ["S-IVB", "Saturn V third stage · J-2 engine", single],
  service: ["SPS", "Service Propulsion System", single],
  descent: ["Descent", "Lunar Module Descent Propulsion System", single],
  ascent: ["Ascent", "Lunar Module Ascent Propulsion System", single],
  columbia: ["CSM RCS", "Command and Service Module Reaction Control System", jets],
  eagle: [
    "LM RCS", "Lunar Module Reaction Control System",
    [...jets.map((p) => ({ ...p, v: p.v - 7 })), { u: -8, v: 22, r: 6.5 }, { u: 8, v: 22, r: 6.5 }],
  ],
};

function stages({ engines, t, e }) {
  if (engines.ssme) {
    if (t < e.split + 2) return "shuttleSrb ssme";
    if (t < e.tank) return "ssme shuttleOms";
    return t < e.entry ? "shuttleOms rcs" : "";
  }
  if (engines.rs25) {
    if (t < e.boosters) return "srb rs25";
    if (t < e.split) return "rs25 icps";
    if (t < e.detach) return "icps oms";
    if (engines.cmRcs && t >= e.disposal - 25 && t < e.disposal + 60) return "icps oms";
    if (t < e.sm) return "oms aux orionRcs";
    return engines.cmRcs && t < e.entry ? "cmRcs" : "";
  }
  if (engines.j5) return "j5";
  if (engines.j58) return "j58";
  if (engines.rd0110) {
    if (t < e.free + 6) return "rd107 rd108";
    if (t < e.core + 5) return "rd108 rd0110";
    if (t < e.deploy) return "rd0110";
    if (t < e.release) return "skd";
    return t >= e.shield ? "soft" : "";
  }
  if (engines.rd0109) {
    if (t < e.free + 6) return "rd107 rd108";
    if (t < e.core + 5) return "rd108 rd0109";
    if (t < e.deploy) return "rd0109";
    return t < e.separate ? "tdu" : "";
  }
  if (engines.rd107) return t < e.split + 6 ? "rd107 rd108" : t < e.deploy ? "rd108" : "";
  if (engines.booster) return "booster ship";
  if (engines.lander) {
    if (t < e.sideSep + 5) return "left heavyCore right";
    if (t < e.split + 8) return "heavyCore upper";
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

// Keep the last fraction of the planned burn visible until actual cutoff.
function percent(value) {
  return value > 0 && value < 0.01 ? "<1%" : Math.round(value * 100) + "%";
}

function precise(value) {
  const pct = value * 100;
  return Number(pct > 0 && pct < 0.01 ? pct.toPrecision(2) : pct.toFixed(2)) + "%";
}

// One tooltip across all groups. Dismiss a pinned reading before a tap
// elsewhere, or before Escape can close Mission Control.
let active;
document.addEventListener("pointerdown", (event) => {
  if (active && !active.card.contains(event.target)) active.close();
}, true);
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !active || event.target.closest("dialog")) return;
  active.close();
  event.preventDefault();
  event.stopPropagation();
}, true);

function engineTooltip(target, label, beforeShow) {
  const card = target.closest("[data-stage]");
  const detail = card === target;
  const tip = document.createElement("span");
  tip.setAttribute("role", "tooltip");
  tip.textContent = label;
  // Keep the tooltip above the entire panel, aligned with this engine group.
  // Clamp in viewport pixels before converting back to the scaled panel.
  function align() {
    if (!tip.isConnected) return bounds.disconnect();
    const area = ui.getBoundingClientRect();
    const group = card.getBoundingClientRect();
    const frame = panel.getBoundingClientRect();
    if (!frame.width) return;
    const scale = panel.currentCSSZoom || frame.width / panel.offsetWidth;
    const margin = tip.getBoundingClientRect().width / 2 + 4;
    const centre = Math.max(area.left + margin, Math.min(group.left + group.width / 2, area.right - margin));
    tip.style.left = (centre - frame.left) / scale - panel.clientLeft + "px";
  }
  const bounds = new ResizeObserver(align);
  function open() {
    if (tip.isConnected) return;
    active?.close();
    active = { card, close, detail, align };
    beforeShow?.();
    panel.append(tip);
    if (detail) {
      card.setAttribute("aria-expanded", "true");
      card.setAttribute("aria-describedby", tip.id);
    }
    align();
    bounds.observe(tip);
    bounds.observe(panel);
    bounds.observe(ui);
  }
  function close() {
    if (!tip.isConnected) return;
    active = undefined;
    if (detail) {
      card.setAttribute("aria-expanded", "false");
      card.removeAttribute("aria-describedby");
    }
    bounds.disconnect();
    tip.remove();
  }
  if (detail) {
    tip.id = "engineDetail";
    card.setAttribute("aria-expanded", "false");
    card.onfocus = open;
    card.onblur = close;
    // Pointer focus precedes click. Remember whether this was a second tap.
    let dismiss;
    card.onpointerdown = () => { dismiss = tip.isConnected; };
    card.onclick = (event) => {
      if (event.detail ? dismiss : tip.isConnected) close();
      else open();
    };
    card.onkeydown = (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat) card.click();
    };
  } else {
    target.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "touch" && !active?.detail) open();
    });
    target.addEventListener("pointerleave", close);
  }
  return tip;
}

// Keep the raw reading for the tooltip even when the rounded bar hasn't moved.
function gaugeReading(gauge, label) {
  const tip = engineTooltip(gauge, label, showValue);
  tip.className = gauge.classList.contains("fuel") ? "fuel" : "throttle";
  const number = document.createElement("b");
  tip.append(number);
  let value, level;
  function showValue() {
    const text = precise(value);
    setText(number, text);
  }
  return (next) => {
    if (next === value) return level;
    value = next;
    if (tip.isConnected) showValue();
    const rounded = percent(value);
    if (rounded !== level) {
      level = rounded;
      gauge.style.setProperty("--level", level === "<1%" ? "1%" : level);
    }
    return level;
  };
}

function dial(layout, index) {
  const [stage, fullName, bells] = layouts[layout];
  const unit = layout === "rd107" || layout === "rd108" || layout === "rd0110" ? "chambers" : "engines";
  // Both Falcon vehicles report their central Merlin bank as "core".
  const key = layout === "heavyCore" ? "core"
    : layout === "shuttleSrb" ? "srb" : layout === "shuttleOms" ? "oms" : layout;
  const card = document.createElement("div");
  card.dataset.stage = key;
  card.setAttribute("role", "button");
  card.tabIndex = 0;
  card.innerHTML = `<svg viewBox="-50 -50 100 100" aria-hidden="true">
    <circle r="45" class="face" />
    <g>${bells.map(({ u, v, r }) => `<circle cx="${u}" cy="${v}" r="${r}" />`).join("")}</g>
    </svg>
    <div>
      <div class="engineName"><strong>${stage}</strong><span></span><small>/${bells.length}</small></div>
      <div class="engineGauge throttle"></div>
      <div class="engineGauge fuel"></div>
    </div>`;
  panel.insertBefore(card, panel.children[index] ?? null);
  const points = card.querySelectorAll("g circle");
  const count = card.querySelector("span");
  engineTooltip(card.querySelector(".engineName"), fullName);
  const throttleGauge = gaugeReading(card.querySelector(".throttle"), "Throttle");
  const fuelGauge = gaugeReading(card.querySelector(".fuel"), "Fuel remaining");
  const detail = engineTooltip(card, "", refresh);
  detail.innerHTML = `<span>${fullName}</span><span></span>
    <span class="throttle">Throttle <b></b></span>
    <span class="fuel">Fuel remaining <b></b></span>`;
  const [throttleText, fuelText] = detail.querySelectorAll("b");
  let rawThrottle, rawFuel;
  function refresh() {
    const firing = count.textContent + " of " + bells.length + " firing";
    setText(detail.children[1], firing);
    const power = precise(rawThrottle), fuel = precise(rawFuel);
    setText(throttleText, power);
    setText(fuelText, fuel);
  }
  let lastLit = -1, lastThrottle, lastFuel;
  function update({ engines, t }, remaining) {
    const power = engines[key];
    const { lit, throttle } = engineLevels(power);
    for (let i = 0; i < points.length; i++) {
      points[i].classList.toggle("lit", power[i] > 0.001);
    }
    rawThrottle = throttle;
    rawFuel = remaining(key, t);
    const level = throttleGauge(rawThrottle), left = fuelGauge(rawFuel);
    if (lastLit !== lit) count.textContent = lit;
    if (detail.isConnected) refresh();
    if (lastLit === lit && level === lastThrottle && left === lastFuel) return;
    lastLit = lit;
    lastThrottle = level;
    lastFuel = left;
    card.setAttribute("aria-label", `${stage}, ${fullName}, ${lit} of ${bells.length} ${unit} firing, ` +
      `estimated throttle ${level}, ${left} of planned fuel budget remaining`);
  }
  return { card, update };
}

let visible = "";
const dials = new Map();
export function updateEngineDisplay(flight) {
  const next = flight?.engines ? stages(flight) : "";
  if (next !== visible) {
    visible = next;
    panel.hidden = !next;
    // Surviving groups keep their order, keyboard focus and pinned readings
    // when a neighbouring stage separates or returns during rewind.
    const groups = next ? next.split(" ") : [];
    for (const [layout, { card }] of dials) {
      if (groups.includes(layout)) continue;
      if (active?.card === card) active.close();
      card.remove();
      dials.delete(layout);
    }
    groups.forEach((layout, index) => {
      if (!dials.has(layout)) dials.set(layout, dial(layout, index));
    });
    if (!next) legend.remove();
    else if (!legend.isConnected) panel.append(legend);
    active?.align();
  }
  if (!next) return;
  const remaining = fuelBudget(flight);
  for (const { update } of dials.values()) update(flight, remaining);
}
