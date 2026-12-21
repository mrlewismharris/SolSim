import { normalize, searchCatalogue, satelliteById } from "./subjects.js";
import { showItem } from "./inspect.js";
import { pickFrame } from "../rendering/scene.js";
import { departure, flightDuration } from "../camera/view-flight.js";
import { lockPick, targetResult } from "../camera/targets.js";
import { stars } from "../../data/sky-data.json";
import { missions } from "../spacecraft/missions.js";
import { sites } from "../rendering/surface.js";
import moons from "../../data/moons.json";
import { satelliteModel } from "../spacecraft/satellite-models.js";
import "../styles/global-search.css";

const $ = (id) => document.getElementById(id);
function node(tag, text, cls) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
const key = (s) =>
  normalize(s)
    .replace(/[-·\s]+/g, " ")
    .trim();
function entry(item, badge, color, info = "", aliases = "") {
  const name = key(item.name);
  return {
    item,
    name,
    badge,
    color,
    info,
    terms: key([name, item.key, badge, info, aliases].join(" ")),
  };
}
function catalogue() {
  const rows = [],
    groups = new Map(),
    launches = new Map();
  function group(name, info, aliases = "") {
    const members = [];
    groups.set(name, members);
    rows.push(entry({ name, members, info }, "Program", "group", "", aliases));
    return members;
  }
  const apollo = group(
    "Apollo",
    "NASA’s Apollo program landed astronauts on the Moon. Replay Apollo 11 or choose a landing site to view the lunar surface.",
    "NASA moon landings",
  );
  const starlink = group(
    "Starlink",
    "SpaceX’s Starlink satellites provide internet access from low Earth orbit. Open the 6-2 mission to watch its launch, or browse the current catalogue by satellite or launch group.",
    "SpaceX Starlink missions",
  );
  for (const mission of missions) {
    const row = entry(
      { name: mission.title, mission },
      "Mission",
      "mission",
      mission.vehicle + " · " + mission.name,
      (mission.id === "apollo11"
        ? "NASA moon landing Apollo XI launch "
        : "SpaceX launch ") + mission.id,
    );
    rows.push(row);
    (mission.id === "apollo11" ? apollo : starlink).push(row);
  }
  for (const [world, locations] of Object.entries(sites)) {
    for (const site of locations) {
      const isApollo = site[0].startsWith("Apollo");
      const row = entry(
        { name: site[0], world, site },
        isApollo ? "Mission" : "Landmark",
        isApollo ? "mission" : "place",
        world + " · Surface site",
      );
      rows.push(row);
      if (isApollo) apollo.push(row);
    }
  }
  for (const item of searchCatalogue()) {
    const { body, name, type } = item;
    if (item.tle || name === "ISS") {
      const model = item.tle ? satelliteModel(item) : null;
      const family = name.startsWith("STARLINK-") ? "Starlink" : model?.title;
      const row = entry(
        item,
        "Earth satellite",
        "sat",
        item.tle ? type : "NORAD 25544",
        family,
      );
      rows.push(row);
      if (family) {
        if (!groups.has(family))
          group(
            family,
            "Browse " +
              family +
              " spacecraft in the current Earth satellite catalogue.",
          );
        groups.get(family).push(row);
        // Group Starlink spacecraft by the shared launch part of their
        // international designator. Do not infer flight names or replays.
        if (family === "Starlink") {
          const code = item.tle.split("\n")[1].slice(9, 14);
          if (/^\d{5}$/.test(code)) {
            const launch = "20" + code.slice(0, 2) + "-" + code.slice(2);
            if (!launches.has(launch)) launches.set(launch, []);
            launches.get(launch).push(row);
            row.terms += " " + key(launch);
          }
        }
      }
    } else if (item.lat != null) {
      rows.push(
        entry(
          item,
          type === "Ground receiver"
            ? type
            : type === "Country"
              ? type
              : "Place",
          "place",
          type,
        ),
      );
    } else if (body === "Sun") rows.push(entry(item, "Sun", "sun", "", "Sol"));
    else if (body === "Moon" || moons[body]) {
      const parent = moons[body]?.[0] ?? "Earth";
      rows.push(entry(item, "Moon", "moon", parent, parent + " satellite"));
    } else
      rows.push(
        entry(item, body === "Pluto" ? "Dwarf planet" : "Planet", "planet"),
      );
  }
  const batches = Array.from(launches)
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([code, members]) =>
      entry(
        {
          name: "Starlink " + code,
          members,
          info:
            "Earth satellites sharing launch designator " +
            code +
            ". Positions use the current orbital catalogue.",
        },
        "Launch group",
        "mission",
      ),
    );
  rows.push(...batches);
  if (batches.length) {
    rows.find((row) => row.item.members === starlink).item.batches = batches;
  }
  for (const name of Object.keys(stars))
    rows.push(entry({ name, star: true }, "Star", "sun"));
  return rows;
}
export function setupGlobalSearch(view, choose) {
  const input = $("globalSearch"),
    results = $("globalResults"),
    dialog = $("explorer"),
    filter = $("filterProgram");
  let rows = catalogue(),
    program,
    previous;
  function close() {
    results.hidden = true;
    input.blur();
  }
  function act(item, action) {
    close();
    input.value = "";
    $("closeSky").click();
    $("dismissPick").click();
    if (item.members) {
      previous = dialog.open ? program : null;
      $("programBack").hidden = !previous;
      program = item;
      $("programGroups").hidden = !item.batches;
      $("programGroups").setAttribute("aria-pressed", "false");
      $("programGroups").textContent = "Browse launch groups";
      $("programName").textContent = item.name;
      $("programInfo").textContent = item.info;
      filter.value = "";
      listMembers();
      if (!dialog.open) dialog.showModal();
      filter.focus();
      return;
    }
    if (dialog.open) {
      document.activeElement.blur();
      dialog.close();
    }
    navigate(item, action);
  }
  function navigate(item, action) {
    if (item.mission) {
      if (action === "Go to")
        return $(item.mission.id === "apollo11" ? "apolloLaunch" : "launchButton").click();
      item = satelliteById(item.mission.id);
    }
    if (action === "Go to") {
      if (item.site || item.lat != null) return choose(item);
      if (!item.star) {
        const flight = departure(pickFrame());
        choose(item);
        view.departure = flight;
        return;
      }
      showItem({
        ...item,
        article: item.article || item.name,
        facts: item.facts || "Named star",
      });
      // Stars have a direction but no orbitable model. Centre the star alone.
      lockPick(item, true, flightDuration());
      $("pickLock").textContent = "Unlock";
      return;
    }
    targetResult(item, action === "Zoom to");
  }
  document.addEventListener("view-object", ({ detail: item }) => {
    const star = item.index != null || Object.hasOwn(stars, item.name);
    act({ ...item, star }, "Go to");
  });
  function result(row) {
    const { item, badge, color, info } = row;
    const box = node("div", "", "searchRow");
    const label = node("div", "", "resultName");
    label.append(
      node("strong", item.name),
      node("span", badge, "kind " + color),
    );
    const details = item.members
      ? item.members.length.toLocaleString() + " items"
      : info;
    if (details) label.append(node("small", details));
    box.append(label);
    const self =
      (item.id && item.id === view.subject?.id) ||
      (item.body && view.body === item.body) ||
      (item.site &&
        view.mode === "ground" &&
        view.body === item.world &&
        view.surfaceSite[0] === item.name) ||
      (item.mission && item.mission.id === view.subject?.id);
    const actions = item.members
      ? ["Explore"]
      : self || item.mission?.id === "apollo11"
        ? ["Go to"]
        : ["Go to", "View from current location", "Zoom to"];
    for (const action of actions) {
      const button = node("button", action);
      button.setAttribute("aria-label", action + " " + item.name);
      button.onclick = () => act(item, action);
      if (
        item.mission &&
        item.mission.id !== "apollo11" &&
        !satelliteById(item.mission.id)
      ) {
        button.disabled = true;
        button.title = "Satellite catalogue unavailable";
      }
      if (item.mission)
        button.title =
          action === "Go to"
            ? "Start at T−5"
            : "Target " + item.mission.name + " at simulation time";

      box.append(button);
    }
    return box;
  }
  function display(container, items) {
    container.replaceChildren();
    container.scrollTop = 0;
    if (!items.length) container.append(node("p", "No matches"));
    let count = 0;
    function more() {
      for (const row of items.slice(count, count + 30))
        container.append(result(row));
      count += 30;
      if (count < items.length) {
        const button = node(
          "button",
          "Show more · " +
            (items.length - count).toLocaleString() +
            " remaining",
          "moreResults",
        );
        button.onclick = () => {
          button.remove();
          more();
        };
        container.append(button);
      }
    }
    more();
  }
  function listMembers() {
    const q = key(filter.value);
    const items =
      $("programGroups").getAttribute("aria-pressed") === "true"
        ? program.batches
        : program.members;
    display(
      $("members"),
      items.filter((r) => r.terms.includes(q)),
    );
  }
  function suggest() {
    const q = key(input.value);
    results.hidden = !q;
    if (!q) return;
    const hits = [[], [], [], []];
    for (const row of rows) {
      if (row.terms.includes(q))
        hits[
          row.name === q
            ? 0
            : row.name.startsWith(q)
              ? 1
              : row.name.includes(q)
                ? 2
                : 3
        ].push(row);
    }
    display(results, hits.flat());
  }
  $("programBack").onclick = () => {
    const parent = previous;
    dialog.close();
    act(parent, "Explore");
  };
  $("programGroups").onclick = () => {
    const button = $("programGroups");
    const show = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(show));
    button.textContent = show ? "Browse spacecraft" : "Browse launch groups";
    filter.value = "";
    listMembers();
  };
  filter.oninput = listMembers;
  input.oninput = suggest;
  input.onfocus = () => {
    $("closeSky").click();
    suggest();
  };
  document.addEventListener("pointerdown", (e) => {
    if (!e.target.closest("#globalBox")) close();
  });
  $("globalBox").addEventListener("focusout", (e) => {
    if (e.relatedTarget && !$("globalBox").contains(e.relatedTarget))
      results.hidden = true;
  });
  document.addEventListener("keydown", (e) => {
    if (
      e.key === "/" &&
      !e.ctrlKey &&
      !e.altKey &&
      !e.metaKey &&
      !e.target.closest("input,textarea,select,[contenteditable],dialog[open]")
    ) {
      e.preventDefault();
      $("closeSky").click();
      $("timePanel").hidden = true;
      input.focus();
      input.select();
      return;
    }
    if (!e.target.closest("#globalBox")) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
    if (results.hidden) return;
    if (e.key === "Enter" && e.target === input) {
      e.preventDefault();
      results.querySelector("button:enabled")?.click();
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const buttons = [input, ...results.querySelectorAll("button:enabled")];
      buttons[
        buttons.indexOf(e.target) + (e.key === "ArrowDown" ? 1 : -1)
      ]?.focus();
    }
  });
  return () => {
    rows = catalogue();
    if (!results.hidden) suggest();
  };
}
