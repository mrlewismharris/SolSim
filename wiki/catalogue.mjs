import { readFileSync } from "node:fs";
import { missions } from "../src/spacecraft/missions.js";
import { missionDetails } from "../src/ui/mission-details.mjs";
import { satellites } from "./satellites.mjs";

// Read each roadmap table at build time so the catalogue follows the Markdown.
function table(lines, file, prefix, width) {
  const header = lines.findIndex(line => line.startsWith(prefix));
  if (header < 0) throw Error("Missing " + prefix + " table in " + file);
  const rows = [];
  for (const line of lines.slice(header + 2)) {
    if (!line.trim()) break;
    const fields = line.split("|").slice(1, -1).map(part => part.trim());
    if (fields.length !== width) throw Error("Invalid row in " + file + " — " + line);
    rows.push(fields);
  }
  if (!rows.length) throw Error("Empty table in " + file);
  return rows;
}

function roadmap(file, playable, tests = false) {
  const path = new URL("../docs/roadmap/" + file, import.meta.url);
  const lines = readFileSync(path, "utf8").split(/\r?\n/);
  const flights = table(lines, file, "| Program | Mission |", tests ? 10 : 8).map(fields => {
    const [program, mission, ...rest] = fields;
    const type = tests ? rest.shift() : "";
    const [date, implemented, full, models, guided, broadcast, outcome] = rest;
    const text = mission.replaceAll("**", "");
    const link = text.match(/^\[(.+?)\]\((\S+)\)(?: · (.*))?$/);
    const title = link ? link[1] : text;
    // Keep the description but leave internal audit links out of the public list.
    const note = link?.[3]?.split(" · ").filter(part => !part.startsWith("[")).join(" · ");
    const source = link?.[2].startsWith("https://") ? link[2] : "";
    const features = [full && "Full mission", models && "HQ models", guided && "Guided"].filter(Boolean);
    const replay = implemented === "✓" ? "Playable" : "Not available";
    if (broadcast && (broadcast !== "✓" || !guided || !implemented))
      throw Error("Invalid guide broadcast status for " + title);
    const coverage = guided ? (broadcast ? "Yes" : "No") : "";
    // Some roadmap titles include an event subtitle, e.g. the SR-71 speed record.
    if (implemented) playable.set(date + " " + title.split(" · ")[0], { coverage, category: tests ? "tests" : "main" });
    return [title, program, date, replay, ...(tests ? [type, coverage, outcome] : [coverage]),
      { source, note, features: features.join(" · ") }];
  });
  const ideas = table(lines, file, "| Mission | Destination |", 4).map(([mission, destination, status, profile]) => {
    const link = mission.match(/^\[(.+)\]\((https:\/\/\S+)\)$/);
    if (!link || !destination || !status || !profile) throw Error("Invalid mission idea in " + file + " — " + mission);
    return [link[1], destination, status, profile, { source: link[2] }];
  });
  return { flights, ideas };
}

export function buildCatalogue({ layout, icon, image, copy, write }) {
  const playable = new Map();
  const main = roadmap("missions.md", playable);
  const tests = roadmap("test-flights.md", playable, true);
  const flights = [];
  for (const mission of missions) {
    const { id, title, start, vehicle, site, motion } = mission;
    const details = missionDetails[id];
    const photo = "images/flight-" + id + ".jpg";
    copy("../public" + details.image, photo);
    const date = new Date(start).toISOString().slice(0, 10);
    const entry = playable.get(date + " " + title);
    if (!entry) throw Error("Missing playable roadmap entry for " + title);
    flights.push([title, details.program, date,
      id === "wrightFlyer" ? "1903 Flyer" : vehicle, motion, entry.coverage,
      { category: entry.category, site, photo, alt: details.alt, aliases: details.aliases }]);
  }

  const data = { missions: flights, satellites: satellites(), roadmap: main.flights,
    tests: tests.flights, ideas: [...main.ideas, ...tests.ideas] };
  write("catalogue-data.js", "window.catalogue = " + JSON.stringify(data) + ";");
  copy("catalogue.css");
  copy("catalogue.js");
  const tab = (key, label, symbol, total = data[key].length) => `<a href="#${key}">${symbol ? icon(symbol, 20) : ""}${label}
    <span>${total.toLocaleString("en-US")}</span></a>`;
  const categories = [["main", "Main missions"], ["tests", "Test flights &amp; events"], ["ideas", "Concept Missions"]];
  const summary = "Browse playable missions and satellites, or explore the mission roadmap.";
  write("catalogue.html", layout("catalogue", "Flight catalogue", summary, `
    <section class="hero"><img src="${image("clean")}" alt="">
      <div><h1>Flight catalogue</h1><p>${summary}</p></div>
    </section>
    <nav class="lists" aria-label="Catalogue lists">
      ${tab("missions", "Missions", "Rocket")}
      ${tab("satellites", "Satellites", "Satellite")}
      ${tab("roadmap", "Mission roadmap", "Map", data.roadmap.length + data.tests.length + data.ideas.length)}
    </nav>
    <nav class="sections playable" aria-label="Playable mission categories" hidden>
      ${tab("missions", "All")}
      ${categories.map(([key, label]) => tab("missions?category=" + key, label, null,
        flights.filter(row => row.at(-1).category === key).length)).join("")}
    </nav>
    <nav class="sections roadmap" aria-label="Mission roadmap" hidden>
      ${categories.map(([key, label]) => tab(key === "main" ? "roadmap" : key, label)).join("")}
    </nav>
    <p class="roadmap-note"></p>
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
