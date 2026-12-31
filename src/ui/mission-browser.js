import { missions, starlink62 } from "../spacecraft/missions.js";
import { soyuz5 } from "../spacecraft/soyuz-events.mjs";
import { soyuzScenarios } from "../spacecraft/soyuz-scenarios.mjs";
import { plannedChapters } from "../spacecraft/soyuz-guide.mjs";
import { prepareSpiritTerrain } from "../spacecraft/spirit-terrain.js";
import { prepareSR71Terrain } from "../spacecraft/sr71-terrain.js";
import { missionDetails } from "./mission-details.mjs";
import { normalize, satelliteById } from "./subjects.js";
import "../styles/mission-browser.css";

export { missionDetails };

const $ = (id) => document.getElementById(id);
const compact = text => text.replace(/[-‐‑–—\s]+/g, "");
// Keep global search focused on names and mission-specific phrases.
// Full descriptions, years and eras belong in Explore Missions only.
export function missionAliases(mission) {
  return [missionDetails[mission.id].aliases, mission.id, compact(mission.title),
    compact(mission.vehicle)].join(" ");
}
const clean = text => normalize(text).replace(/[-‐‑–—\s]+/g, " ").replace(/([a-z])(?=\d)/g, "$1 ").trim();
export function namedMission(mission, query) {
  const name = compact(clean(query));
  return [mission.title, mission.id].some(text => compact(clean(text)) === name);
}
// Match e.g. "flight16" and "Starlink 31‑3" in either search. Whole
// numbers prevent "Falcon 9" from matching Griffin's pad number 39A.
export function matchesMission(terms, query) {
  const haystack = clean(terms);
  return clean(query).split(" ").every(word => /^\d+$/.test(word)
    ? haystack.split(" ").includes(word)
    : haystack.includes(word));
}
const entries = missions.map((mission) => {
  const year = new Date(mission.start).getUTCFullYear();
  const era = Math.floor(year / 10) * 10 + "s";
  const info = missionDetails[mission.id];
  const terms = clean([info.program, mission.title, mission.name, mission.vehicle,
    mission.motion, mission.site, missionAliases(mission), info.description, year, era].join(" "));
  return { mission, ...info, year, era, terms };
}).sort((a, b) => a.mission.start - b.mission.start);

export function setupMissionBrowser(launch) {
  const dialog = $("missionBrowser"), input = $("missionQuery"), list = $("missionList");
  $("guidedLaunch").setAttribute("aria-describedby", "guidePreview");
  const scenario = $("launchScenario");
  let selected;
  const flight = () => selected.mission === soyuz5
    ? soyuzScenarios.find(m => m.id === scenario.value) ?? soyuz5 : selected.mission;
  function preview() {
    const mission = flight();
    const { planned } = mission;
    if (mission.id === "spirit") prepareSpiritTerrain();
    if (mission.id === "sr71") prepareSR71Terrain();
    $("missionPicture").src = planned ? `/missions/${mission.id}.jpg` : selected.image;
    $("missionPicture").alt = planned ? "Simulated heat-shield-first entry in the Planned scenario" : selected.alt;
    const guide = planned ? `${plannedChapters.length} chapters with a simulated first-window return` : selected.guide;
    $("missionMeta").textContent = [selected.program, selected.year, mission.motion].join(" · ");
    $("missionDescription").textContent = planned
      ? "What if the return went to plan? Fly the same launch, docking and spacewalk, then align in time for the first window, separate cleanly and make a soft landing near Karaganda."
      : selected.description;
    $("guidePreview").textContent = $("guidedLaunch").title =
      `Guided mission · ${guide} · Automatic cameras`;
  }
  scenario.onchange = preview;
  function refresh() {
    const unavailable = selected?.mission === starlink62 && !satelliteById(starlink62.id);
    $("standardLaunch").disabled = $("guidedLaunch").disabled = unavailable;
    $("launchUnavailable").hidden = !unavailable;
  }
  function select(entry) {
    if (entry !== selected) scenario.value = soyuz5.id;
    selected = entry;
    $("missionDetail").hidden = !entry;
    if (!entry) return;
    const { mission } = entry;
    for (const button of list.children) {
      const active = button.value === mission.id;
      button.setAttribute("aria-pressed", String(active));
      button.tabIndex = active ? 0 : -1;
    }
    $("selectedMission").textContent = mission.title;
    scenario.hidden = mission !== soyuz5;
    preview();
    refresh();
  }
  function search() {
    const query = clean(input.value);
    // A mission number can also match digits in another flight's year.
    const exact = entries.find(entry => namedMission(entry.mission, query));
    const results = exact ? [exact] : entries.filter(({ terms }) => matchesMission(terms, query));
    list.replaceChildren();
    for (const entry of results) {
      const button = document.createElement("button");
      button.value = entry.mission.id;
      const label = document.createElement("small");
      label.textContent = entry.year + " · " + entry.mission.vehicle;
      button.append(entry.mission.title, label);
      button.onclick = () => select(entry);
      list.append(button);
    }
    if (!results.length) {
      const reset = document.createElement("button");
      reset.textContent = "Show all missions";
      reset.onclick = () => {
        input.value = "";
        search();
        input.focus();
      };
      list.append("No matching missions", reset);
    }
    select(results.includes(selected) ? selected : results[0]);
  }
  const groups = {
    Program: entries.map((entry) => entry.program),
    Mission: entries.map((entry) => entry.mission.title),
    Era: entries.map((entry) => entry.era),
  };
  for (const [label, values] of Object.entries(groups)) {
    const row = document.createElement("div");
    const heading = document.createElement("span");
    heading.textContent = label;
    row.append(heading);
    for (const value of new Set(values)) {
      const button = document.createElement("button");
      button.textContent = value;
      button.onclick = () => {
        input.value = value;
        input.focus();
        input.select();
        search();
      };
      row.append(button);
    }
    $("missionSuggestions").append(row);
  }
  input.oninput = search;
  // Reach the results directly from the query. Selecting a mission does
  // not commit to either launch mode.
  input.onkeydown = event => {
    if (event.isComposing || !["ArrowDown", "Enter"].includes(event.key)) return;
    event.preventDefault();
    list.querySelector("button[aria-pressed=true],button:not([value])")?.focus();
  };
  list.onkeydown = event => {
    const button = event.target.closest("button");
    if (!button || event.altKey || event.ctrlKey || event.metaKey) return;
    let next;
    switch (event.key) {
      case "ArrowUp": next = button.previousElementSibling || input; break;
      case "ArrowDown": next = button.nextElementSibling; break;
      case "Home": next = list.firstElementChild; break;
      case "End": next = list.lastElementChild; break;
      default: return;
    }
    event.preventDefault();
    if (!next) return;
    if (next.value && next !== input) next.click();
    next.focus();
  };
  $("closeMissions").onclick = () => dialog.close();
  function start(guided) {
    dialog.close();
    launch(flight(), guided);
  }
  $("standardLaunch").onclick = () => start(false);
  $("guidedLaunch").onclick = () => start(true);
  return {
    open() {
      input.value = "";
      scenario.value = soyuz5.id;
      search();
      dialog.showModal();
      input.focus();
    },
    refresh,
  };
}
