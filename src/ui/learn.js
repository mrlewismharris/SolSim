import { lessons, demonstration } from "./lessons.js";
import { learnPhotos } from "./learn-photos.js";
import { lessonDiagram } from "./learn-diagrams.js";
import { orbitLab } from "./orbit-labs.js";
import { showCulture } from "../rendering/patterns.js";
import { photograph, setupLessonMenu } from "./lesson-menu.js";
import { planetLessons } from "./planet-lessons.js";
import { orbiterByName } from "../spacecraft/orbiters.js";
import { endLunarView } from "./lunar-view.js";
import "../styles/learn.css";

const $ = id => document.getElementById(id);
const topics = Object.entries(lessons).map(([id, lesson]) => ({
  id, ...lesson, cover: learnPhotos[id],
  steps: lesson.steps.map(([title, text, prompt], index) => ({
    title, text, prompt, photo: learnPhotos[id], view: () => demonstration(id, index),
  })),
}));

const byId = new Map([...topics, ...planetLessons].map(lesson => [lesson.id, lesson]));

// Keep the unit on the same line as its number without changing the copied text.
function lessonText(element, text) {
  const measurement = /([−-]?\d[\d,.–]*(?: (?:million|billion))? (?:mi|miles|mph|km|°C|°F)\b)/;
  element.replaceChildren(...text.split(measurement).map((part, index) => {
    if (index % 2 === 0) return part;
    const span = document.createElement("span");
    span.className = "measurement";
    span.textContent = part;
    return span;
  }));
}

// Keep the chapter menu usable even when a lesson has dozens of slides.
function slideMenu(lesson, index, show) {
  const label = document.createElement("label"), menu = document.createElement("select");
  label.append(lesson.steps[index].chapter, " ▾", menu);
  menu.setAttribute("aria-label", "Jump to slide");
  let n = 0;
  for (const chapter of lesson.chapters) {
    const group = document.createElement("optgroup");
    group.label = chapter.title;
    for (const slide of chapter.slides) {
      group.append(new Option(++n + " · " + slide.title));
    }
    menu.append(group);
  }
  menu.selectedIndex = index;
  menu.onchange = () => {
    show(menu.selectedIndex);
    $("learnSteps").querySelector("select").focus({ preventScroll: true });
  };
  return label;
}

export function setupLearn(demonstrate, replayMission, visitSubject) {
  const guide = $("learnGuide");
  const menu = setupLessonMenu(topics, begin);
  const modern = $("cultureList").querySelector('input[value="modern"]');
  let active, step, savedPatterns, addedModern;

  function media(photo) {
    $("learnVisual").hidden = photo;
    $("learnPicture").hidden = !photo;
    $("learnDiagram").setAttribute("aria-pressed", String(!photo));
    $("learnPhoto").setAttribute("aria-pressed", String(photo));
  }
  function reset(replay = false) {
    const example = active.steps[step].view();
    if (example.type === "zodiac" || example.field) {
      if (!modern.checked) addedModern = true;
      showCulture("modern");
    } else $("patterns").checked = false;
    if (replay && example.planet) example.reset = true;
    demonstrate(example);
    const caption = $("lessonView");
    caption.textContent = example.system ? "Solar system · Distances compressed, sizes enlarged"
      : example.orbiter ? example.body + " · Illustrative orbit"
      : example.constellation ? example.location + " · " + example.target + " in " + example.constellation
      : example.satellites ? "Jupiter’s moons · Simulated positions"
      : example.parent ? example.body + " · Moon of " + example.parent
      : example.planet && example.body !== example.planet ? example.body
      : "";
    caption.hidden = !caption.textContent;
    $("learnTools").hidden = !!active.chapters;
    if (active.chapters) {
      $("learnVisual").replaceChildren();
      media(true);
      return;
    }
    const lab = active.id === "assist" || active.id === "orbit";
    $("learnVisual").replaceChildren(lab ? orbitLab(active.id, step) : lessonDiagram(active.id, step));
    $("learnDiagram").textContent = lab ? "Experiment" : "Diagram";
    media(false);
  }
  function relatedLinks(related) {
    const area = $("learnRelated");
    area.hidden = !related;
    area.replaceChildren();
    if (!related) return;
    function group(name, entries, action) {
      if (!entries?.length) return;
      const heading = document.createElement("h4");
      heading.textContent = name;
      area.append(heading);
      for (const entry of entries) {
        const button = document.createElement("button");
        button.textContent = entry.title ?? entry.name;
        button.onclick = () => action(entry);
        area.append(button);
      }
    }
    group("Related lessons", related.lessons.map(id => byId.get(id)), begin);
    group("Missions", related.missions, mission => replayMission(mission.id));
    group("Explore spacecraft in 3D", related.spacecraft?.map(name => orbiterByName.get(name)), craft => {
      close();
      visitSubject(craft);
    });
  }
  function show(index) {
    step = index;
    const { title, steps, chapters } = active;
    const slide = steps[index];
    $("learnLibrary").querySelector("span").textContent = title;
    const nav = $("learnSteps");
    if (chapters) nav.replaceChildren(slideMenu(active, index, show));
    else nav.replaceChildren(...steps.map(({ title }, n) => {
      const button = document.createElement("button");
      button.title = title;
      button.setAttribute("aria-label", "Step " + (n + 1) + " · " + title);
      if (n === index) button.setAttribute("aria-current", "step");
      button.onclick = () => show(n);
      return button;
    }));
    $("learnStepTitle").textContent = slide.title;
    lessonText($("learnText"), slide.text);
    const facts = $("learnFacts");
    facts.hidden = !slide.facts;
    facts.replaceChildren();
    for (const [name, value] of slide.facts ?? []) {
      const term = document.createElement("dt"), detail = document.createElement("dd");
      term.textContent = name;
      lessonText(detail, value);
      facts.append(term, detail);
    }
    const prompt = $("learnTry");
    // Both Moon introductions put their quick facts above the photograph.
    (slide.facts || slide.promptBeforePhoto ? facts : $("learnPicture")).after(prompt);
    lessonText(prompt, slide.prompt ?? "");
    prompt.hidden = !slide.prompt;
    $("repeatDemo").hidden = !!slide.related;
    relatedLinks(slide.related);
    $("learnProgress").textContent = (index + 1) + " / " + steps.length;
    $("lessonBack").disabled = !index;
    $("lessonNext").querySelector("span").textContent = index === steps.length - 1 ? "Finish" : "Next";
    photograph(slide.photo, $("learnPicture"), !!chapters);
    reset();
    $("learnBody").scrollTop = 0;
  }
  function fold(compact) {
    guide.classList.toggle("compact", compact);
    $("foldLesson").setAttribute("aria-expanded", String(!compact));
    $("foldLesson").setAttribute("aria-label", compact ? "Expand lesson" : "Collapse lesson");
  }
  function close() {
    if (!active) return;
    endLunarView();
    delete document.body.dataset.lesson;
    delete document.body.dataset.chaptered;
    guide.hidden = true;
    if (addedModern && modern.checked) modern.click();
    addedModern = false;
    $("patterns").checked = savedPatterns;
    active = null;
  }
  function begin(lesson, index = 0) {
    if (!lesson.steps) return;
    menu.launch(lesson);
    if (!active) savedPatterns = $("patterns").checked;
    active = lesson;
    document.body.dataset.lesson = lesson.id;
    document.body.toggleAttribute("data-chaptered", !!lesson.chapters);
    guide.hidden = false;
    fold(false);
    show(index);
    $("lessonNext").focus({ preventScroll: true });
  }
  const lightbox = $("lessonImage");
  lightbox.querySelector("button").onclick = () => lightbox.close();
  lightbox.onclick = e => { if (e.target === lightbox) lightbox.close(); };
  $("foldLesson").onclick = () => fold(!guide.classList.contains("compact"));
  $("exitLesson").onclick = close;
  $("learnLibrary").onclick = menu.open;
  $("lessonBack").onclick = () => show(step - 1);
  $("lessonNext").onclick = () => step + 1 === active.steps.length ? close() : show(step + 1);
  $("repeatDemo").onclick = () => reset(true);
  $("learnPhoto").onclick = () => media(true);
  $("learnDiagram").onclick = () => media(false);
  return { open: menu.open, close };
}
