import { missions, starlink62 } from "../spacecraft/missions.js";
import { soyuz5 } from "../spacecraft/soyuz-events.mjs";
import { soyuzScenarios } from "../spacecraft/soyuz-scenarios.mjs";
import { wrightChapters } from "../spacecraft/wright-guide.mjs";
import { soyuzChapters, plannedChapters } from "../spacecraft/soyuz-guide.mjs";
import { vostokChapters } from "../spacecraft/vostok-guide.mjs";
import { sputnikChapters } from "../spacecraft/sputnik-guide.mjs";
import { chapters } from "../spacecraft/apollo-guide.mjs";
import { normalize, satelliteById } from "./subjects.js";
import "../styles/mission-browser.css";

const $ = (id) => document.getElementById(id);
export const missionDetails = {
  wrightFlyer: {
    program: "Early aviation",
    aliases: "Wilbur Wright Orville Wright Wright brothers Kitty Hawk Kill Devil Hills North Carolina Flyer I first powered flight biplane airplane aeroplane",
    guide: `${wrightChapters.length} chapters with three original photographs and all four flights`,
    image: "/missions/wright.jpg",
    alt: "The Flyer leaving the rail on 17 December 1903. John T. Daniels, Library of Congress.",
    description: "Follow four flights into a North Carolina headwind. Watch the crew steady the wing, see the skids lift off the rail and compare twelve seconds in the air with the final 852-foot run.",
  },
  sputnik1: {
    program: "Sputnik",
    aliases: "Спутник 1 Первый искусственный спутник Земли PS-1 СССР Soviet USSR R7 8K71PS Baikonur Tyuratam Korolev first artificial satellite",
    guide: `${sputnikChapters.length} chapters with archival images and the original radio signal`,
    image: "/missions/sputnik.jpg",
    alt: "Simulated Sputnik 1 in orbit with Earth reflected in its polished shell",
    description: "Watch the R-7 lift off from the Kazakh steppe at night. Follow the four boosters as they fall away, hear Sputnik’s beeps and trace its shrinking orbit to re-entry.",
  },
  vostok1: {
    program: "Vostok",
    aliases: "Восток 1 Юрий Гагарин Yuri Yury Gagarin 3KA 8K72K Vostok-K R7 Kedr Baikonur Tyuratam СССР Soviet USSR first human spaceflight first man in space",
    guide: `${vostokChapters.length} chapters following the first human spaceflight and two separate landings`,
    image: "/missions/vostok.jpg",
    alt: "The spherical Vostok descent module and its instrument compartment above Earth",
    description: "Follow Yuri Gagarin’s flight from Baikonur. Watch the four boosters peel away, see why Vostok began to tumble after retrofire and follow the two parachute descents near the Volga.",
  },
  soyuz5: {
    program: "Soyuz",
    aliases: "Союз 5 Союз-5 Volynov Борис Волынов Baikal Baykal Khrunov Yeliseyev Yeliseev Shatalov Soyuz 4 Soviet USSR 7K-OK 11A511 Baikonur EVA wire recorder nose first crash landing planned return airliner recovery rescue parachutists",
    guide: `${soyuzChapters.length} chapters including the failed separation and wire recorder`,
    image: "/missions/soyuz5.jpg",
    alt: "Soyuz 5 entering hatch first with the service module still attached",
    description: "Dock with Soyuz 4 and watch two cosmonauts cross between ships. Follow Boris Volynov through hatch-first re-entry and a crash landing, then watch the airborne rescue.",
  },
  apollo11: {
    program: "Apollo",
    aliases: "NASA Moon landing lunar landing Apollo XI Saturn 5 launch Neil Armstrong Buzz Aldrin Michael Collins Tranquility Base Sea of Tranquillity moonwalk lunar surface lunar module LM command service module CSM",
    guide: `${chapters.length} chapters with NASA footage, radio and captions`,
    image: "/apollo/guide/AS11-40-5903.jpg",
    alt: "Buzz Aldrin on the Moon, photographed by Neil Armstrong. NASA.",
    description: "Ride Saturn V from Kennedy Space Center, follow Eagle to the Sea of Tranquility and return with Columbia for splashdown in the Pacific.",
  },
  starlink313: {
    program: "Starlink",
    aliases: "SpaceX Super Heavy Starbase Starship Flight 16 Starlink 31-3 Starlink V3 Group 31-3 B23 S43 launch",
    guide: "Written highlights and an optional Flight 16 webcast",
    image: "/missions/starship.jpg",
    alt: "Simulated Starship Flight 16 lifting off beside the Starbase catch tower",
    description: "Fly Starship Flight 16 from Texas. Watch both stages return to the tower and follow any of 24 Starlink V3 satellites from the dispenser into orbit.",
  },
  "56287": {
    program: "Starlink",
    aliases: "SpaceX launch Falcon 9 booster landing drone ship Starlink Group 6-2",
    guide: "Written highlights from launch to satellite deployment",
    image: "/missions/starlink.jpg",
    alt: "Simulated Falcon 9 above Earth at stage separation",
    description: "Follow Falcon 9 back to the drone ship or watch 21 Starlinks deploy. Choose any payload in Mission control and track the group as their orbits spread apart.",
  },
  griffin1: {
    program: "Astrobotic",
    aliases: "Voyager Astrobotic FLIP BEACON CubeRover Moon Base Moon landing lunar landing Mons Mouton SpaceX launch Griffin 1",
    guide: "Written highlights through landing and rover operations",
    image: "/missions/griffin.jpg",
    alt: "Simulation of the FLIP rover beside the Griffin lander",
    description: "Fly a simulated Falcon Heavy launch and lunar landing near Mons Mouton. Watch FLIP and CubeRover explore the surface. The launch date and flight path are estimates.",
  },
};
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
