import { readFileSync } from "node:fs";
import { missions } from "../src/spacecraft/missions.js";
import { missionDetails } from "../src/ui/mission-details.mjs";
import { eventClock } from "../src/ui/replay-timeline.mjs";
import { satellites } from "./satellites.mjs";

// Only the two mission idea tables are public here. Keep replay availability
// and implementation checklists separate from these real-world statuses.
function missionIdeas(file) {
  const path = new URL("../docs/roadmap/" + file, import.meta.url);
  const lines = readFileSync(path, "utf8").split(/\r?\n/);
  const header = lines.indexOf("| Mission | Destination | Status | Mission profile |");
  if (header < 0) throw Error("Missing mission ideas table in " + file);
  const rows = [];
  for (const line of lines.slice(header + 2)) {
    if (!line.trim()) break;
    const fields = line.split("|").map(part => part.trim());
    const [, mission, destination, status, profile] = fields;
    const link = mission?.match(/^\[(.+)\]\((https:\/\/\S+)\)$/);
    if (fields.length !== 6 || !link || !destination || !status || !profile)
      throw Error("Invalid mission idea in " + file + " — " + line);
    rows.push([link[1], destination, status, profile, link[2]]);
  }
  if (!rows.length) throw Error("Empty mission ideas table in " + file);
  return rows;
}

export function buildCatalogue({ layout, icon, image, copy, write }) {
  const flights = [];
  const milestones = [];
  // Each mission has one launch. Use the default timeline for flights with alternate endings.
  for (const mission of missions) {
    const { id, title, start, vehicle, site, motion, events } = mission;
    const details = missionDetails[id];
    const photo = "images/flight-" + id + ".jpg";
    copy("../public" + details.image, photo);
    flights.push([title, details.program, new Date(start).toISOString().slice(0, 10),
      id === "wrightFlyer" ? "1903 Flyer" : vehicle, motion, events.length,
      { site, photo, alt: details.alt, aliases: details.aliases }]);
    for (const [i, [, t, label, source = motion]] of events.entries()) {
      const utc = new Date(start + Math.round(t * 1000)).toISOString();
      milestones.push([label, title, utc, eventClock(events, i), source, t]);
    }
  }

  const ideas = [...missionIdeas("missions.md"), ...missionIdeas("test-flights.md")];
  const data = { missions: flights, milestones, satellites: satellites(), ideas };
  write("catalogue-data.js", "window.catalogue = " + JSON.stringify(data) + ";");
  copy("catalogue.css");
  copy("catalogue.js");
  const tab = (key, label, symbol) => `<a href="#${key}">${icon(symbol, 20)}${label}
    <span>${data[key].length.toLocaleString("en-US")}</span></a>`;
  const summary = "Browse SolSim replays, flight milestones and satellites, or explore ideas for future missions.";
  write("catalogue.html", layout("catalogue", "Flight catalogue", summary, `
    <section class="hero"><img src="${image("clean")}" alt="">
      <div><h1>Flight catalogue</h1><p>${summary}</p></div>
    </section>
    <nav class="lists" aria-label="Catalogue lists">
      ${tab("missions", "Missions", "Rocket")}
      ${tab("milestones", "Milestones", "Flag")}
      ${tab("satellites", "Satellites", "Satellite")}
      ${tab("ideas", "Mission ideas", "Lightbulb")}
    </nav>
    <noscript>Enable JavaScript to search and sort the catalogue.</noscript>
    <div class="tools" hidden>
      <label class="lookup">${icon("Search")}<input type="search" autocomplete="off"></label>
      <div class="filters"></div>
      <button class="clear" hidden>Reset</button>
    </div>
    <div class="sheet" tabindex="0" role="region" aria-label="Catalogue results" hidden>
      <table><thead><tr></tr></thead><tbody></tbody></table>
    </div>
    <div class="results">
      <p role="status"></p>
      <div class="pager" hidden>
        <button aria-label="First page">${icon("ChevronsLeft")}</button>
        <button aria-label="Previous page">${icon("ChevronLeft")}</button>
        <span></span>
        <button aria-label="Next page">${icon("ChevronRight")}</button>
        <button aria-label="Last page">${icon("ChevronsRight")}</button>
      </div>
    </div>
    <p class="scope"></p>
    <template id="sort">${icon("ArrowUpDown", 14)}${icon("ArrowUp", 15)}</template>
    <template id="arrow">${icon("ArrowRight", 16)}</template>`));
}
