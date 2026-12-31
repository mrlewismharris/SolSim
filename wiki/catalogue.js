const views = {
  missions: {
    columns: ["Mission", "Program", "Launch date", "Vehicle & site", "Replay", "Milestones"],
    sort: 2,
    filters: [[1, "All programs"], [4, "All replay types"]],
    search: "Search missions, vehicles or sites",
    scope: "Select a milestone count to see the flight timeline. Griffin-1 uses an estimated launch date.",
  },
  milestones: {
    columns: ["Milestone", "Mission", "Date & time (UTC)", "Mission time", "Timing"],
    sort: 2,
    filters: [[1, "All missions"], [4, "All timings"]],
    search: "Search milestones or missions",
    scope: "Times follow each mission’s default replay. Mission time counts from liftoff or the first takeoff.",
  },
  satellites: {
    columns: ["Satellite", "Catalogue ID", "Orbits", "Launch year", "Model", "Launch replay"],
    sort: 4,
    filters: [[2, "All bodies"], [4, "All models"], [5, "All launches"]],
    search: "Search satellites by name or ID",
    scope: "This list includes bundled orbits and replay payloads. Live tracking can differ. IDs are NORAD numbers unless marked SupGP (temporary). A launch example represents an unidentified object from the same launch.",
  },
  ideas: {
    columns: ["Mission", "Destination", "Status", "Mission profile"],
    sort: 1,
    filters: [[1, "All destinations"], [2, "All statuses"]],
    search: "Search mission ideas",
    scope: "These ideas for future replays include failed flights, shelved designs and proposals. Status describes the real project. Select a mission name to read its source.",
  },
};

const $ = selector => document.querySelector(selector);
const input = $(".lookup input");
const header = $("thead tr");
const body = $("tbody");
const sheet = $(".sheet");
const reset = $(".clear");
const pager = $(".pager");
const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const pageSize = 50;
const count = n => n.toLocaleString("en-US");
const normalize = text => text.normalize("NFD").toLowerCase().replace(/\p{M}/gu, "")
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
let key, view, filters, rows, matches, sort, descending, page;

function element(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}

function searchText(row) {
  if (key === "ideas") return normalize(row.slice(0, view.columns.length).join(" "));
  if (key === "missions") {
    const { site, aliases } = row[6];
    const compact = normalize(row[0]).replaceAll(" ", "");
    return normalize([...row.slice(0, 5), site, aliases, compact].join(" "));
  }
  if (key === "satellites" && /^\d+$/.test(row[1]))
    return normalize("NORAD " + Number(row[1]) + " " + row.join(" "));
  return normalize(row.join(" "));
}

function filterValues(row, column) {
  // A single mission idea can cover several moons.
  return key === "ideas" && column === 1 ? row[column].split(", ") : [row[column]];
}

function showList() {
  const [name, query] = location.hash.slice(1).split("?");
  const params = new URLSearchParams(query);
  key = Object.hasOwn(views, name) ? name : "missions";
  view = views[key];
  for (const link of document.querySelectorAll(".lists a")) {
    if (link.hash === "#" + key) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  sheet.hidden = $(".tools").hidden = false;
  sheet.scrollLeft = 0;
  $("table").setAttribute("aria-label", key);
  $(".scope").textContent = view.scope;
  input.placeholder = view.search;
  input.setAttribute("aria-label", view.search);
  input.value = params.get("q") || "";
  const data = window.catalogue[key];
  rows = data.map(row => ({ row, search: searchText(row) }));
  filters = view.filters.map(([column, label]) => {
    const select = element("select");
    const field = view.columns[column].toLowerCase();
    select.name = field;
    select.setAttribute("aria-label", view.columns[column]);
    select.add(new Option(label, ""));
    const values = new Set(data.flatMap(row => filterValues(row, column)).filter(Boolean));
    for (const value of [...values].sort(collator.compare)) select.add(new Option(value));
    if (values.has(params.get(field))) select.value = params.get(field);
    select.onchange = update;
    return { select, column };
  });
  $(".filters").replaceChildren(...filters.map(filter => filter.select));
  sort = view.columns.indexOf(params.get("sort"));
  if (sort < 0) sort = view.sort;
  descending = params.has("desc");
  header.replaceChildren(...view.columns.map((label, i) => {
    const th = element("th");
    th.scope = "col";
    const button = element("button", label);
    button.append($("#sort").content.cloneNode(true));
    button.onclick = () => {
      descending = sort === i && !descending;
      sort = i;
      update();
    };
    th.append(button);
    return th;
  }));
  update();
  if ($(".lists").getBoundingClientRect().top < 0) $(".lists").scrollIntoView();
}

function update() {
  const params = new URLSearchParams();
  if (input.value) params.set("q", input.value);
  for (const { select } of filters) if (select.value) params.set(select.name, select.value);
  if (sort !== view.sort) params.set("sort", view.columns[sort]);
  if (descending) params.set("desc", "1");
  reset.hidden = !params.size;
  // Preserve the current filters when returning from a mission’s timeline.
  history.replaceState(null, "", "#" + key + (params.size ? "?" + params : ""));
  for (const th of header.cells) {
    if (th.cellIndex === sort) th.setAttribute("aria-sort", descending ? "descending" : "ascending");
    else th.removeAttribute("aria-sort");
  }
  // In a phrase, match whole numbers so "Falcon 9" doesn't match pad 39A.
  const terms = normalize(input.value).split(" ");
  const criteria = filters.map(({ select, column }) => [column, select.value]).filter(([, value]) => value);
  matches = rows.filter(({ row, search }) =>
    criteria.every(([column, value]) => filterValues(row, column).includes(value))
    && terms.every(term => terms.length > 1 && /^\d+$/.test(term)
      ? search.split(" ").includes(term) : search.includes(term)));
  // Compare elapsed seconds numerically, including preflight events and fractional seconds.
  const field = key === "milestones" && sort === 3 ? 5 : sort;
  matches.sort(({ row: a }, { row: b }) => {
    const left = a[field], right = b[field];
    if (left === "" || right === "") return (left === "") - (right === "");
    return (descending ? -1 : 1) * (typeof left === "number" ? left - right : collator.compare(left, right));
  });
  render(0);
}

function cell(row, i) {
  const value = row[i];
  const td = element("td", value || "—");
  if (key === "ideas") {
    if (i === 0) {
      const link = element("a", value);
      link.href = row[4];
      td.replaceChildren(link);
    }
  } else if (key === "missions" && i === 0) {
    const img = new Image();
    img.src = row[6].photo;
    img.alt = row[6].alt;
    const title = element("div", value);
    title.prepend(img);
    td.replaceChildren(title);
  } else if (key === "missions" && i === 3) {
    td.append(element("small", row[6].site));
  } else if (key !== "satellites" && i === 2) {
    td.textContent = date.format(new Date(value));
    if (key === "milestones") td.append(element("small", value.slice(11, -1).replace(/\.000$/, "")));
  } else if (key !== "satellites" && i === 4) {
    td.className = "timing " + value.toLowerCase();
  } else if (i === 5 && value) {
    const mission = key === "missions" ? row[0] : value;
    const link = element("a", value);
    link.href = "#milestones?" + new URLSearchParams({ mission });
    link.setAttribute("aria-label", key === "missions" ? value + " milestones for " + mission : mission + " milestones");
    link.append($("#arrow").content.cloneNode(true));
    td.replaceChildren(link);
  }
  return td;
}

function render(index) {
  page = index;
  const start = page * pageSize;
  const total = matches.length;
  const pages = Math.ceil(total / pageSize);
  const visible = matches.slice(start, start + pageSize);
  body.replaceChildren(...visible.map(({ row }) => {
    const tr = element("tr");
    tr.append(...view.columns.map((_, i) => cell(row, i)));
    return tr;
  }));
  sheet.scrollTop = 0;
  if (!total) {
    const message = body.insertRow().insertCell();
    message.colSpan = view.columns.length;
    message.textContent = "No matches. Try another search or reset the filters.";
  }
  const range = pages > 1 ? count(start + 1) + "–" + count(start + visible.length) + " of " : "";
  $('[role="status"]').textContent = range + count(total) + (total === 1 ? " result" : " results");
  pager.hidden = pages <= 1;
  $(".pager span").textContent = "Page " + (page + 1) + " of " + pages;
  const targets = [0, page - 1, page + 1, pages - 1];
  pager.querySelectorAll("button").forEach((button, i) => {
    button.disabled = targets[i] === page || targets[i] < 0 || targets[i] >= pages;
    button.onclick = () => render(targets[i]);
  });
}

input.oninput = update;
reset.onclick = () => {
  input.value = "";
  for (const { select } of filters) select.value = "";
  sort = view.sort;
  descending = false;
  input.focus();
  update();
};
$(".skip").onclick = event => {
  event.preventDefault();
  $("#content").tabIndex = -1;
  $("#content").focus();
};
window.addEventListener("hashchange", showList);
showList();
