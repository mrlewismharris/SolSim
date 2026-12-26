const find = document.querySelector("#find");
const search = document.querySelector("#search");
const query = document.querySelector("#query");
const matches = search.querySelector(".matches");
const picture = document.querySelector("#picture");

function normalize(text) {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g," ").trim();
}
const aliases = {
  auto: "auto follow camera automatic broadcast",
  guided: "guided launch tour", keys: "hotkeys controls keybinds",
  "iss-lock": "auto follow ISS", eva: "moon walk astronauts",
  "low": "slow lag stutter", "ui-size": "resize controls font",
  "through": "transparent earth", "sky": "telescope", "live": "real time",
  "ship-catch": "starship landing", "history": "back forward",
};
const index = window.guides.map(([id, title, path, text]) => ({
  id, title, path, name: normalize(title),
  keywords: normalize([title, aliases[id], id].join(" ")),
  body: normalize(path + " " + text),
}));
function results() {
  const phrase = normalize(query.value);
  const terms = phrase.split(" ");
  const rows = index.map(row => {
    let score = row.name === phrase ? 100 : row.name.startsWith(phrase) ? 30 : 0;
    for (const term of terms) {
      if (row.name.includes(term)) score += 10;
      else if (row.keywords.includes(term)) score += 6;
      else if (!row.body.includes(term)) return null;
    }
    return {row,score};
  }).filter(Boolean).sort((a,b) => b.score - a.score);
  matches.replaceChildren();
  search.querySelector("p").textContent = !phrase ? "Topics" : rows.length
    ? rows.length + (rows.length === 1 ? " guide" : " guides")
    : "No guides found. Try a shorter name or a control label.";
  for (const {row} of rows) {
    if (!phrase && row.path) continue;
    const link = document.createElement("a");
    link.href = row.id + ".html";
    link.textContent = row.title;
    if (row.path) {
      const group = document.createElement("small");
      group.textContent = row.path;
      link.append(group);
    }
    matches.append(link);
  }
  matches.scrollTop = 0;
}
find.hidden = false;
find.onclick = () => {
  query.value = "";
  results();
  search.showModal();
  query.focus();
};
query.oninput = results;
search.onkeydown = e => {
  const current = document.activeElement;
  if (e.key === "Enter" && current === query) {
    e.preventDefault();
    matches.firstElementChild?.click();
  }
  if (!["ArrowDown","ArrowUp"].includes(e.key)) return;
  e.preventDefault();
  if (current === query) matches.firstElementChild?.focus();
  else if (current.matches("a")) {
    if (e.key === "ArrowUp") (current.previousElementSibling || query).focus();
    else current.nextElementSibling?.focus();
  }
};
document.addEventListener("keydown", e => {
  if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey &&
      !search.open && !picture.open && !e.target.closest("input,video")) {
    e.preventDefault();
    find.click();
  }
});
for (const modal of [search, picture]) {
  modal.querySelector("[data-close]").onclick = () => modal.close();
  modal.onclick = event => {
    if (event.target === modal) modal.close();
  };
}
for (const shot of document.querySelectorAll(".shot")) {
  shot.onclick = e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const img = picture.querySelector("img");
    img.src = shot.href;
    img.style.width = Math.min(shot.querySelector("img").naturalWidth * 2, 1700) + "px";
    img.alt = shot.querySelector("img").alt;
    picture.showModal();
  };
}
picture.querySelector("img").onclick = () => picture.close();
const current = document.querySelector(".tree [aria-current]");
if (current) {
  const tree = current.closest(".tree");
  if (current.getBoundingClientRect().bottom > innerHeight - 50)
    tree.scrollTop = current.getBoundingClientRect().top - innerHeight / 2;
}
