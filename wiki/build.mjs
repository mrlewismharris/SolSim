import { copyFileSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as icons from "lucide";
import explore from "./guides/explore.mjs";
import missions from "./guides/missions.mjs";
import flights from "./guides/flights.mjs";
import controls from "./guides/controls.mjs";
import display from "./guides/display.mjs";
import { diagrams, clips, extra } from "./media.mjs";
import { buildCatalogue } from "./catalogue.mjs";

process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const output = "dist";
const root = "https://github.com/mrlewismharris/SolSim";
const sections = {
  start: "Compass", missions: "Rocket", camera: "Camera", search: "Orbit",
  sky: "Telescope", ground: "MapPin", time: "Clock3", tracking: "Satellite",
  atmosphere: "CloudSun", settings: "SlidersHorizontal", graphics: "Monitor",
};
const pages = new Map();
for (const [id, parent, title, summary, photo, steps, more = {}] of
  [...explore, ...missions, ...flights, ...controls, ...display]) {
  if (pages.has(id) || !/^[a-z-]+$/.test(id)) throw Error("Invalid guide id " + id);
  pages.set(id, { id, parent, title, summary, photo, steps, more, children: [] });
}
function page(id) {
  if (!pages.has(id)) throw Error("Missing guide " + id);
  return pages.get(id);
}
const topics = Object.keys(sections).map(page);
for (const p of pages.values()) {
  p.path = [];
  for (let parent = p.parent; parent; parent = page(parent).parent) {
    if (p.path.includes(parent)) throw Error("Circular guide link " + parent);
    p.path.unshift(parent);
  }
  p.topic = p.path[0] || p.id;
  if (!sections[p.topic]) throw Error("Missing topic " + p.topic);
  if (p.parent) page(p.parent).children.push(p);
}

rmSync(output, { recursive: true, force: true });
for (const dir of ["images", "videos"]) mkdirSync(output + "/" + dir, { recursive: true });
const copy = (from, to = from) => copyFileSync(from, output + "/" + to);
const write = (to, content) => writeFileSync(output + "/" + to, content);
for (const file of ["style.css", "site.js", "orbit.svg"]) copy(file);
copy("../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2", "inter.woff2");
copy("../node_modules/@fontsource-variable/inter/LICENSE", "inter-license.txt");
copy("../node_modules/lucide/LICENSE", "lucide-license.txt");
for (const name of ["mission-launches", "drone-ship-landing", "spirit", "sr71", "soyuz-returns"])
  copy("../docs/media/" + name + ".mp4", "videos/" + name + ".mp4");
for (const name of ["ground", "cameras", "search", "launch", "lightning"]) copy("videos/" + name + ".mp4");

const assets = { "sr71-inlet": "sr71-inlet", "spirit-ice": "spirit-ice", aurora: "iss-aurora", clouds: "iss-clouds", burn: "starship-t-plus-25", flare: "solar-flare" };
const used = new Set();
function image(name) {
  const path = "images/" + name + ".jpg";
  if (!used.has(name)) copy(assets[name] ? "../docs/media/" + assets[name] + ".jpg" : path, path);
  used.add(name);
  return path;
}
const escape = text => text.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
function icon(name, size = 19) {
  const shapes = icons[name].map(([tag, attrs]) => {
    const values = Object.entries(attrs).map(([key, value]) => `${key}="${value}"`).join(" ");
    return `<${tag} ${values}/>`;
  });
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${shapes.join("")}</svg>`;
}
const link = (id, label = page(id).title) => `<a href="${page(id).id}.html">${escape(label)}</a>`;
function inline(text) {
  // Format text nodes only. Guide text cannot inject HTML.
  return text.split(/(\[[a-z-]+(?:\|[^\]]+)?\]|\*[^*]+\*|`[^`]+`)/g).map(part => {
    const value = part.slice(1,-1);
    if (part.startsWith("[")) return link(...value.split("|"));
    if (part.startsWith("*")) return "<strong>" + inline(value) + "</strong>";
    if (part.startsWith("`")) return "<kbd>" + escape(value) + "</kbd>";
    return escape(part);
  }).join("");
}
function list(items) {
  return "<ul>" + items.map(line => "<li>" + inline(line) + "</li>").join("") + "</ul>";
}
function layout(id, title, summary, body) {
  const catalogue = id === "catalogue";
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} · SolSim${catalogue ? "" : " user guide"}</title>
<meta name="description" content="${escape(summary)}">
<link rel="icon" href="orbit.svg"><link rel="stylesheet" href="style.css">
${catalogue
    ? '<link rel="stylesheet" href="catalogue.css"><script src="catalogue-data.js" defer></script><script src="catalogue.js" defer></script>'
    : '<script src="search-index.js" defer></script><script src="site.js" defer></script>'}
</head><body class="${id}">
<a class="skip" href="#content">Skip to content</a>
<header><div class="wrap top">
<a class="brand" href="index.html"><img src="orbit.svg" alt="" width="35" height="35">SolSim${catalogue ? "" : " <span>User guide</span>"}</a>
${catalogue ? `<a class="browse" href="index.html">${icon("BookOpen")}User guide</a>` : `
<button id="find" type="button" aria-label="Search guides" hidden>${icon("Search")}<span>Search guides</span><kbd>/</kbd></button>
<a class="browse all-guides" href="guides.html" aria-label="All guides">${icon("BookOpen")}<span>All guides</span></a>`}
<a class="browse catalogue-link" href="catalogue.html"${catalogue ? ' aria-current="page"' : ""}>${icon("LibraryBig")}Catalogue</a>
</div></header>
<main id="content" class="wrap">${body}</main>
<footer class="wrap"><a href="index.html">SolSim user guide</a><a href="guides.html">All guides</a>
<a href="${root}">SolSim on GitHub ${icon("ArrowUpRight",15)}</a></footer>
${catalogue ? "" : `<dialog id="search" aria-label="Search guides">
<div class="input">${icon("Search")}<input autofocus type="search" id="query" aria-label="Search guides" placeholder="Search guides" autocomplete="off">
<button data-close aria-label="Close search">${icon("X")}</button></div>
<p role="status"></p><div class="matches"></div></dialog>
<dialog id="picture" aria-label="Enlarged screenshot"><button data-close aria-label="Close image">${icon("X",24)}</button><img alt=""></dialog>`}
</body></html>`;
}
function row(p) {
  return `<a class="row" href="${p.id}.html"><span>${icon(sections[p.topic],22)}</span><div><b>${escape(p.title)}</b><small>${escape(p.summary)}</small></div>${icon("ChevronRight",17)}</a>`;
}
function home() {
  const photos = { missions: "burn", camera: "clouds", search: "rings" };
  const cards = topics.slice(1,4).map(p => `<a href="${p.id}.html" class="feature ${p.id}">
    <img src="${image(photos[p.id])}" alt=""><div><b>${escape(p.title)}${icon("ArrowRight")}</b><small>${escape(p.summary)}</small></div></a>`);
  return `<section class="hero"><img src="${image("aurora")}" alt="">
    <div><h1>Explore SolSim</h1><p>Start aboard the ISS. Learn the controls, then choose your next flight.</p>
    <a href="start.html">First steps ${icon("ArrowRight")}</a></div></section>
    <div class="heading"><h2>Browse by topic</h2><a href="guides.html">All ${pages.size} guides ${icon("ArrowRight",16)}</a></div>
    <div class="features">${cards.join("")}</div>
    <div class="topics">${topics.slice(4).map(row).join("")}</div>`;
}
function branch(p, current) {
  const active = p.id === current?.id;
  const open = active || current?.path.includes(p.id);
  const label = `<a ${active ? 'aria-current="page"' : ""} href="${p.id}.html">${!p.parent ? icon(sections[p.id],18) : ""}${escape(p.title)}</a>`;
  if (!p.children.length) return label;
  return `<details ${open || !current ? "open" : ""}><summary>${label}${icon("ChevronRight",16)}</summary>
    <div>${p.children.map(child => branch(child, current)).join("")}</div></details>`;
}
function index() {
  return `<section class="directory"><h1>All guides</h1>
    <nav class="jump" aria-label="Jump to topic">${topics.map(p => `<a href="#topic-${p.id}">${escape(p.title)}</a>`).join("")}</nav>
    ${topics.map(p => `<section id="topic-${p.id}"><h2>${icon(sections[p.id],24)}${link(p.id)}</h2>
    <div class="outline">${p.children.map(child => branch(child)).join("")}</div></section>`).join("")}</section>`;
}
function picture(name, caption, secondary = false) {
  const marks = diagrams[name] || [];
  const pins = marks.map(([x,y], i) => `<i style="left:${x}%;top:${y}%">${i+1}</i>`);
  const key = marks.map(([, ,id,label], i) => `<span><i>${i+1}</i>${link(id,label)}</span>`);
  return `<figure><a class="shot" href="${image(name)}" aria-label="Enlarge image. ${escape(caption)}">
    <img src="${image(name)}" alt="${escape(caption)}" ${secondary ? 'loading="lazy"' : ''}>
    <span class="pins" aria-hidden="true">${pins.join("")}</span></a>
    <figcaption>${key.length ? `<div class="legend">${key.join("")}</div>` : ""}
    ${secondary ? escape(caption) : ""}</figcaption></figure>`;
}
function video([name, text, poster]) {
  return `<section class="video"><h2>${escape(text)}</h2>
    <video controls playsinline preload="none" poster="${image(poster)}" aria-label="${escape(text)} (silent)">
    <source src="videos/${name}.mp4" type="video/mp4"></video>
    <a href="videos/${name}.mp4">Open silent video ${icon("ArrowUpRight",14)}</a></section>`;
}
const compact = new Set("about apollo-program fixed archive atmosphere auto buttons centre clock controls coords cultures engines fps gold graphics groups guided imagery inspect interface keys live manual map menu mission-map motion observer panels payload performance phase places profiler program radio results search sky station target telemetry through time timeline toolbar traffic viewing views visibility webcast zoom-bar sites low".split(" "));
function article(p) {
  const side = topics.map(topic => branch(topic, p)).join("");
  const crumbs = p.path.map(id => icon("ChevronRight",14) + link(id)).join("");
  const visual = picture(p.photo, descriptions[p.photo] || p.title + " in SolSim");
  const text = list(p.steps);
  const detail = Object.entries(p.more).map(([label,items]) => `<section><h2>${escape(label)}</h2>${list(items)}</section>`).join("");
  const children = p.children.length ? `<section><h2>In this guide</h2><div class="children">${p.children.map(row).join("")}</div></section>` : "";
  const preview = ["eva","experiments","subtitles"].includes(p.id) ? '<p class="note">Available in builds with the new Apollo EVA and subtitles update.</p>' : "";
  return `<div class="reader">
    <nav class="tree" aria-label="Topics"><a href="guides.html">All guides</a>${side}</nav>
    <article><nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a>${crumbs}</nav>
    <h1>${escape(p.title)}</h1><p class="lead">${escape(p.summary)}</p>${preview}
    ${compact.has(p.photo) ? `<div class="split"><div>${text}${detail}</div>${visual}</div>` : `${text}${visual}${detail}`}
    ${clips[p.id] ? video(clips[p.id]) : ""}
    ${extra[p.id] ? picture(...extra[p.id],true) : ""}
    ${children}
    <div class="up">${icon("ArrowLeft",16)}${p.parent ? link(p.parent,"Back to " + page(p.parent).title) : '<a href="index.html">Back to topics</a>'}</div>
    </article></div>`;
}
const descriptions = {
  start: "ISS over Earth, with the main controls marked around the edges",
  map: "ISS ground track with the camera wedge, relay path and globe",
  sky: "Viewing and Camera target fields above Focus and Zoom to",
  wrightFlyer: "First takeoff beside the original photograph and flight profile",
  vostok1: "Two orange parachutes above the harness, with both descent tracks on the map",
  soyuz5: "Twisted parachute lines, the Continue button and the two Soyuz descent curves",
  sts31: "Guided view of Hubble’s stalled solar array beside NASA TV and the Continue button",
  "sr71-inlet": "Guided close-up of the Blackbird’s inlet on desktop and mobile",
  photo: "Apollo 11 in Photo mode with the thirds grid and subject label enabled",
  cinematic: "Apollo 11 during ascent with a caption, telemetry, map, gimbal and UTC clock beside a timeline with a mission time jump",
  "spirit-ice": "Guided wing icing inspection on desktop and mobile",
  guided: "Guided mission with Highlights and event arrows",
  missions: "Explore Missions with Apollo 11 and both launch buttons",
  phase: "Mission control with time, phase and camera controls",
  engines: "All 33 booster engines firing, six ship engines idle",
  "mission-map": "Eagle and Columbia controls above the Moon and radio path",
  visibility: "Orion behind Earth with See through Earth enabled",
  time: "UTC date, ten-minute jumps, playback and Return to live",
};
write("index.html",layout("home","Explore","Learn SolSim with short illustrated guides.",home()));
write("guides.html",layout("all","All guides","Browse every SolSim feature by topic.",index()));
buildCatalogue({ layout, icon, image, copy, write });
const search = [];
for (const p of pages.values()) {
  write(p.id + ".html", layout("reader-page",p.title,p.summary,article(p)));
  search.push([p.id,p.title,p.path.map(id => page(id).title).join(" › "),
    [p.summary,...p.steps,...Object.values(p.more).flat()].join(" ")]);
}
write("search-index.js","window.guides = " + JSON.stringify(search) + ";");
console.log(`Built ${pages.size} guides with ${used.size} images in wiki/dist`);
