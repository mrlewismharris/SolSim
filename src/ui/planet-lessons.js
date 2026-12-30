import moons from "../../data/moons.json";
import { learnPhotos } from "./learn-photos.js";
import { moonLesson } from "./moon-lesson.js";
import { courses } from "./planet-lessons/index.js";
import { planetSky } from "./planet-lessons/sky.mjs";
import { orbiterByName } from "../spacecraft/orbiters.js";

// Earth’s Moon is modelled separately. Keep Pluto and its moons alongside
// the eight planets, as in SolSim’s search catalogue.
const byPlanet = { Earth: ["Moon"], Mercury: [], Venus: [] };

// JPL’s discovery list includes a ring moon missing from the orbital elements
// and gives the full IAU spellings for two of the simulator’s Jupiter keys.
// https://ssd.jpl.nasa.gov/sats/discovery.html
byPlanet.Saturn = ["S/2009 S 1"];
const names = { Magaclite: "Megaclite", Philophrosyn: "Philophrosyne" };
for (const [moon, [planet]] of Object.entries(moons)) {
  (byPlanet[planet] ??= []).push(names[moon] ?? moon);
}

// Sort provisional numbers naturally, e.g. S/2023 S 9 before S/2023 S 10.
const order = new Intl.Collator("en", { numeric: true });

function planetView(host, scene = {}) {
  if (scene.sky) return planetSky(host);
  const body = scene.body ?? host;
  return {
    type: "camera", body, time: Date.UTC(2026, 2, 20, 12),
    speed: body === "Earth" ? 1000 : 100, ...scene,
    orbiter: orbiterByName.get(body), planet: host, parent: moons[body]?.[0],
  };
}

function makeLesson(host, course) {
  const steps = course.chapters.flatMap(({ title, slides }) => slides.map(slide => ({
    ...slide, chapter: title, view: slide.view ?? (() => planetView(host, slide.scene)),
  })));
  const kind = host === "Pluto" ? "Dwarf planet" : "Planet";
  return { ...course, id: host, title: host, host, detail: kind + " · " + steps.length + " slides", steps };
}

// Reuse the same objects when jumping directly from another lesson.
export const planetLessons = Object.entries(courses).map(([host, course]) => makeLesson(host, course));
planetLessons.push(moonLesson);

function system(host) {
  const moons = [...new Set(byPlanet[host])].sort(order.compare);
  const title = host + " Moons";
  const count = moons.length + " moons";
  const planet = planetLessons.find(lesson => lesson.id === host);
  if (!moons.length) return [planet];
  if (host === "Earth") return [planet, moonLesson];

  return [planet, {
    id: title, title, host, cover: planet.cover, detail: count, search: "Search moons",
    intro: "Browse the " + count + " of " + host + " by name or designation.",
    children: () => moons.map(name => ({
      id: name, title: name, badge: host + " Moon", host,
      intro: name + " is one of " + host + "’s " + moons.length + " known moons.",
    })),
  }];
}

export const planetFolder = {
  id: "planets", title: "Planets and Moons", cover: learnPhotos.planets,
  detail: planetLessons.length + " lessons available", search: "Search this menu",
  intro: "Visit all eight planets, Earth’s Moon and the dwarf planet Pluto. Follow spacecraft, explore each world in 3D and see where the planets appear among the stars.",
  children: () => Object.keys(byPlanet).sort().flatMap(system),
};
