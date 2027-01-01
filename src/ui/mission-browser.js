import { ChevronLeft, ChevronRight, Flag, Moon, Orbit, Plane, Satellite, createElement } from "lucide";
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
  const words = clean(query).split(" ");
  return words.every((word, i) => {
    // Keep short designators such as PS-1 distinct from ICPS.
    const code = word.length <= 2 && /^\d+$/.test(words[i + 1]);
    return code || /^\d+$/.test(word) ? haystack.split(" ").includes(word) : haystack.includes(word);
  });
}
// Unranked additions follow the curated picks in launch order.
const recommended = [
  "griffin1", "apollo11", "starlink313", "artemis2", "artemis1", "sputnik1", "vostok1",
  "wrightFlyer", "soyuz5", "sr71", "spirit", "56287",
];
const entries = missions.map((mission) => {
  const year = new Date(mission.start).getUTCFullYear();
  const era = Math.floor(year / 10) * 10 + "s";
  const info = missionDetails[mission.id];
  const terms = clean([info.program, mission.title, mission.name, mission.vehicle,
    mission.motion, mission.site, missionAliases(mission), info.description, year, era].join(" "));
  const rank = recommended.indexOf(mission.id);
  return { mission, ...info, year, era, terms, rank: rank < 0 ? recommended.length : rank };
});
const oldest = (a, b) => a.mission.start - b.mission.start;
const sortBy = {
  recommended: (a, b) => a.rank - b.rank || oldest(a, b),
  recent: (a, b) => b.added - a.added || a.mission.title.localeCompare(b.mission.title, "en"),
  oldest,
  newest: (a, b) => oldest(b, a),
};

const pageSizes = { split: 50, gallery: 6, timeline: Infinity };
const missionKey = "solsim-last-mission";
const viewKey = "solsim-mission-view";
const orderKey = "solsim-mission-order";
const typeIcons = {
  Aviation: Plane, Satellite, "Earth orbit": Orbit, "Lunar landing": Flag, "Lunar orbit": Moon, "Lunar flyby": Moon,
};
const icon = shape => createElement(shape, { "aria-hidden": "true" });
function badge(type) {
  const label = document.createElement("span");
  label.className = "missionType";
  label.dataset.type = type;
  label.append(icon(typeIcons[type] ?? Orbit), type);
  return label;
}

function missionButton(entry, layout) {
  const button = document.createElement("button");
  button.value = entry.mission.id;
  const title = document.createElement("span");
  title.className = "missionName";
  title.textContent = entry.mission.title;
  const year = document.createElement("span");
  year.className = "missionYear";
  year.textContent = entry.year;
  const tag = badge(entry.type);
  if (layout === "split") {
    button.append(title, year, tag);
  } else {
    const photo = document.createElement("span");
    photo.className = "missionThumb";
    const image = new Image();
    image.alt = "";
    image.loading = "lazy";
    image.src = entry.image;
    photo.append(image, tag);
    button.append(photo, title, year);
  }
  return button;
}

function setupFilter(control, values, onChange) {
  const summary = control.querySelector("summary span");
  const label = summary.textContent;
  const menu = control.querySelector('[role="group"]');
  const reset = document.createElement("button");
  reset.textContent = "Clear selection";
  const options = document.createElement("div");
  menu.append(reset, options);
  function selectedValues() {
    const values = [...menu.querySelectorAll(":checked")].map(box => box.value);
    reset.disabled = !values.length;
    summary.textContent = values.length > 1 ? label.replace("All", values.length) : values[0] ?? label;
    return new Set(values);
  }
  menu.onchange = onChange;
  for (const value of [...new Set(values)].sort()) {
    const row = document.createElement("label");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.value = value;
    // Space is reserved globally for playback.
    box.onkeydown = event => {
      if (event.key === "Enter") {
        event.preventDefault();
        box.click();
      }
    };
    row.append(box, value);
    options.append(row);
  }
  function clear() {
    for (const box of menu.querySelectorAll(":checked")) box.checked = false;
  }
  reset.onclick = () => {
    clear();
    onChange();
    control.open = false;
    control.querySelector("summary").focus();
  };
  return { selectedValues, clear };
}

export function setupMissionBrowser(launch) {
  const dialog = $("missionBrowser"), input = $("missionQuery"), list = $("missionList");
  const view = $("missionView"), order = $("missionOrder"), page = $("missionPage");
  const filters = ["program", "era", "type"].map(key => {
    const control = $("mission" + key[0].toUpperCase() + key.slice(1));
    return { key, ...setupFilter(control, entries.map(entry => entry[key]), search) };
  });
  function closeFilters(event) {
    const open = dialog.querySelector(".missionFilters details[open]");
    if (open && !open.contains(event.target)) open.open = false;
  }
  dialog.addEventListener("click", closeFilters);
  dialog.addEventListener("focusin", closeFilters);
  dialog.addEventListener("keydown", event => {
    const open = event.target.closest(".missionFilters details[open]");
    if (event.key === "Escape" && open) {
      event.preventDefault();
      open.open = false;
      open.querySelector("summary").focus();
    }
  });
  const scenario = $("launchScenario"), back = $("backToGallery");
  const prev = $("prevMission"), next = $("nextMission");
  const prevPage = $("prevMissionPage"), nextPage = $("nextMissionPage");
  for (const button of [prev, prevPage]) button.append(icon(ChevronLeft));
  for (const button of [next, nextPage]) button.append(icon(ChevronRight));
  let lastPicked;
  try {
    for (const [control, key] of [[view, viewKey], [order, orderKey]]) {
      const saved = localStorage.getItem(key);
      if ([...control.options].some(option => option.value === saved)) control.value = saved;
    }
    const id = localStorage.getItem(missionKey);
    lastPicked = entries.find(entry => entry.mission.id === id);
  } catch {}

  let results = [], selected, galleryPreview = false;
  const layout = () => galleryPreview ? "timeline" : view.value;
  const pageSize = () => pageSizes[layout()];
  const pageOf = index => Math.floor(index / pageSize());
  // Automatic previews while searching or paging aren't user selections.
  function remember(entry) {
    lastPicked = entry;
    try { localStorage.setItem(missionKey, entry.mission.id); } catch {}
  }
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
    $("selectedMission").textContent = mission.title;
    $("missionBadge").replaceChildren(badge(selected.type));
    scenario.hidden = selected.mission !== soyuz5;
    const meta = [selected.program, selected.year];
    if (mission.vehicle !== String(selected.year)) meta.push(mission.vehicle);
    $("missionMeta").textContent = [...meta, mission.motion].join(" · ");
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

  // Scroll only the results pane. The dialog and its launch buttons stay put.
  function reveal() {
    const active = list.querySelector('[aria-pressed="true"]');
    if (!active) return;
    if (layout() === "timeline") {
      // On even-width strips align whole thumbnails instead of clipping both ends.
      const visible = Number(getComputedStyle(list).getPropertyValue("--visible"));
      const first = Math.max(0, results.indexOf(selected) - Math.floor(visible / 2));
      list.scrollLeft = list.children[first].offsetLeft;
    } else if (active.offsetTop < list.scrollTop) {
      list.scrollTop = active.offsetTop;
    } else if (active.offsetTop + active.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = active.offsetTop + active.offsetHeight - list.clientHeight;
    }
  }
  new ResizeObserver(reveal).observe(list);

  function select(entry, focus = false) {
    if (entry !== selected) scenario.value = soyuz5.id;
    selected = entry;
    const index = results.indexOf(entry);
    const timeline = layout() === "timeline";
    prev.disabled = index === 0;
    next.disabled = index === results.length - 1;
    $("missionCount").textContent = timeline ? `${index + 1} of ${results.length}` :
      `${results.length} mission${results.length === 1 ? "" : "s"}`;
    const active = list.children[index % pageSize()];
    for (const button of list.children) {
      button.setAttribute("aria-pressed", String(button === active));
      button.tabIndex = button === active ? 0 : -1;
    }
    if (layout() !== "gallery") {
      preview();
      refresh();
    }
    reveal();
    if (focus) active.focus({ preventScroll: true });
  }

  function render(entry, focus = false) {
    const mode = layout();
    dialog.dataset.layout = mode;
    back.hidden = !galleryPreview;
    $("missionEmpty").hidden = !!entry;
    dialog.querySelector(".missionColumns").hidden = !entry;
    $("missionDetail").hidden = !entry || mode === "gallery";
    prev.hidden = next.hidden = mode !== "timeline";
    const size = pageSize();
    const pages = Math.ceil(results.length / size);
    $("missionPages").hidden = pages <= 1;
    list.replaceChildren();
    if (!entry) {
      selected = undefined;
      return;
    }
    let visible = results;
    if (pages > 1) {
      const current = pageOf(results.indexOf(entry));
      visible = results.slice(current * size, (current + 1) * size);
      page.replaceChildren();
      for (let i = 0; i < pages; i++) page.add(new Option(`Page ${i + 1} of ${pages}`, i));
      page.selectedIndex = current;
      prevPage.disabled = current === 0;
      nextPage.disabled = current === pages - 1;
    }
    for (const item of visible) {
      const button = missionButton(item, mode);
      button.onclick = () => {
        remember(item);
        if (mode === "gallery") {
          galleryPreview = true;
          render(item, true);
        } else select(item);
      };
      list.append(button);
    }
    select(entry, focus);
  }

  function search() {
    galleryPreview = false;
    const query = clean(input.value);
    const active = filters.map(({ key, selectedValues }) => [key, selectedValues()])
      .filter(([, values]) => values.size);
    $("clearMissionFilters").hidden = !query && !active.length;
    // A mission number can also match digits in another flight's year.
    const exact = entries.find(entry => namedMission(entry.mission, query));
    // Keep type labels separate so "Lunar Module" doesn't match a lunar
    // orbit mission merely because it has a service module.
    results = entries.filter(entry =>
      (exact ? entry === exact : matchesMission(entry.terms, query) || matchesMission(entry.type, query)) &&
      active.every(([key, values]) => values.has(entry[key]))).sort(sortBy[order.value]);
    render(results.includes(selected) ? selected : results[0]);
  }
  function reset() {
    input.value = "";
    for (const filter of filters) filter.clear();
    search();
    input.focus();
  }
  $("clearMissionFilters").onclick = $("showAllMissions").onclick = reset;
  input.oninput = search;
  order.onchange = () => {
    try { localStorage.setItem(orderKey, order.value); } catch {}
    results.sort(sortBy[order.value]);
    // Bring new releases into view even if the previous selection was far down the list.
    render(layout() === "gallery" || order.value === "recent" ? results[0] : selected);
  };
  view.onchange = () => {
    galleryPreview = false;
    try { localStorage.setItem(viewKey, view.value); } catch {}
    render(selected);
  };
  back.onclick = () => {
    galleryPreview = false;
    render(selected, true);
  };
  page.onchange = () => render(results[page.selectedIndex * pageSize()]);
  prevPage.onclick = () => render(results[(page.selectedIndex - 1) * pageSize()], true);
  nextPage.onclick = () => render(results[(page.selectedIndex + 1) * pageSize()], true);
  function navigate(index, focus) {
    const entry = results[index];
    remember(entry);
    if (pageOf(index) !== pageOf(results.indexOf(selected))) render(entry, focus);
    else select(entry, focus);
  }
  prev.onclick = () => navigate(results.indexOf(selected) - 1, false);
  next.onclick = () => navigate(results.indexOf(selected) + 1, false);

  // Roving focus follows selection. Enter on a gallery card opens its preview.
  input.onkeydown = event => {
    if (event.isComposing || !["ArrowDown", "Enter"].includes(event.key)) return;
    event.preventDefault();
    (list.querySelector('[aria-pressed="true"]') ?? $("showAllMissions")).focus();
  };
  list.onkeydown = event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const index = results.indexOf(selected);
    const gallery = layout() === "gallery";
    const columns = gallery ? getComputedStyle(list).gridTemplateColumns.split(" ").length : 1;
    let target;
    switch (event.key) {
      case "ArrowUp": target = index - columns; break;
      case "ArrowDown": target = index + columns; break;
      case "ArrowLeft": target = index - 1; break;
      case "ArrowRight": target = index + 1; break;
      case "Home": target = 0; break;
      case "End": target = results.length - 1; break;
      default: return;
    }
    event.preventDefault();
    if (target < 0) input.focus();
    else if (target < results.length) navigate(target, true);
  };
  $("closeMissions").onclick = () => dialog.close();
  function start(guided) {
    remember(selected);
    dialog.close();
    launch(flight(), guided);
  }
  $("standardLaunch").onclick = () => start(false);
  $("guidedLaunch").onclick = () => start(true);
  return {
    open() {
      selected = lastPicked;
      scenario.value = soyuz5.id;
      dialog.showModal();
      reset();
      dialog.scrollTop = 0;
    },
    refresh,
  };
}
