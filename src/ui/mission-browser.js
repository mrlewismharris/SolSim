import { missions, starlink62 } from "../spacecraft/missions.js";
import { normalize, satelliteById } from "./subjects.js";
import "../styles/mission-browser.css";

const $ = (id) => document.getElementById(id);
export const missionDetails = {
  apollo11: {
    program: "Apollo",
    image: "/apollo/guide/AS11-40-5903.jpg",
    alt: "Buzz Aldrin on the Moon, photographed by Neil Armstrong. NASA.",
    description: "Ride Saturn V from Kennedy Space Center, follow Eagle to the Sea of Tranquility and return with Columbia for splashdown in the Pacific.",
  },
  starlink313: {
    program: "Starlink",
    image: "/missions/starship.jpg",
    alt: "Simulated Starship Flight 16 lifting off beside the Starbase catch tower",
    description: "Fly Starship Flight 16 from Texas. Watch both stages return to the tower and follow any of 24 Starlink V3 satellites from the dispenser into orbit.",
  },
  "56287": {
    program: "Starlink",
    image: "/missions/starlink.jpg",
    alt: "Simulated Falcon 9 above Earth at stage separation",
    description: "Follow Falcon 9 back to the drone ship or watch 21 Starlinks deploy. Choose any payload in Mission control and track the group as their orbits spread apart.",
  },
  griffin1: {
    program: "Astrobotic",
    image: "/missions/griffin.jpg",
    alt: "Simulation of the FLIP rover beside the Griffin lander",
    description: "Fly a simulated Falcon Heavy launch and lunar landing near Mons Mouton. Watch FLIP and CubeRover explore the surface. The launch date and flight path are estimates.",
  },
};
const clean = (text) => normalize(text).replace(/[-–]/g, " ").trim();
const entries = missions.map((mission) => {
  const year = new Date(mission.start).getUTCFullYear();
  const era = Math.floor(year / 10) * 10 + "s";
  const info = missionDetails[mission.id];
  const terms = clean([info.program, mission.title, mission.name, mission.vehicle,
    mission.motion, mission.site, mission.id === "starlink313" ? "Super Heavy B23 S43 Starlink 31-3 SpaceX" : "", year, era].join(" "));
  return { mission, ...info, year, era, terms };
}).sort((a, b) => a.year - b.year);

export function setupMissionBrowser(launch) {
  const dialog = $("missionBrowser"), input = $("missionQuery"), list = $("missionList");
  let selected;
  function refresh() {
    const unavailable = selected?.mission === starlink62 && !satelliteById(starlink62.id);
    $("standardLaunch").disabled = $("guidedLaunch").disabled = unavailable;
    $("launchUnavailable").hidden = !unavailable;
  }
  function select(entry) {
    selected = entry;
    $("missionDetail").hidden = !entry;
    if (!entry) return;
    const { mission, image, alt, program, year, description } = entry;
    for (const button of list.children)
      button.setAttribute("aria-pressed", String(button.value === mission.id));
    $("missionPicture").src = image;
    $("missionPicture").alt = alt;
    $("missionMeta").textContent = [program, year, mission.motion].join(" · ");
    $("selectedMission").textContent = mission.title;
    $("missionDescription").textContent = description;
    $("guidedLaunch").title = mission.id === "apollo11"
      ? "Follow key moments with NASA footage and audio."
      : mission.id === "starlink313"
        ? "Follow automatic camera cuts with an optional Flight 16 webcast."
        : "Follow key moments with short explanations.";
    refresh();
  }
  function search() {
    const query = clean(input.value);
    const words = query.split(/\s+/);
    // A mission number can also match digits in another flight's year.
    const exact = entries.find(entry => clean(entry.mission.title) === query);
    const results = exact ? [exact] : entries.filter(({ terms }) => words.every((word) => terms.includes(word)));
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
    if (!results.length) list.textContent = "No matching missions";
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
  $("closeMissions").onclick = () => dialog.close();
  function start(guided) {
    dialog.close();
    launch(selected.mission, guided);
  }
  $("standardLaunch").onclick = () => start(false);
  $("guidedLaunch").onclick = () => start(true);
  return {
    open() {
      input.value = "";
      search();
      dialog.showModal();
      input.focus();
    },
    refresh,
  };
}
