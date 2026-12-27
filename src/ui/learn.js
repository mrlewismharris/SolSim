import { lessons, demonstration } from "./lessons.js";
import { learnPhotos } from "./learn-photos.js";
import { lessonDiagram } from "./learn-diagrams.js";
import { orbitLab } from "./orbit-labs.js";
import { showCulture } from "../rendering/patterns.js";
import "../styles/learn.css";

const $ = id => document.getElementById(id);
function image(id) {
  const photo = learnPhotos[id], img = new Image();
  img.src = photo.src;
  img.alt = photo.alt;
  img.style.objectPosition = photo.position;
  return img;
}
function photograph(id, container) {
  const photo = learnPhotos[id], link = document.createElement("a");
  link.href = photo.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = photo.credit + " ↗";
  container.replaceChildren(image(id), link);
}

export function setupLearn(demonstrate) {
  const dialog = $("learnDialog"), guide = $("learnGuide"), topics = $("learnTopics");
  const preview = $("learnPreview");
  let selected = "aurora", active, step, savedPatterns;
  function select(id, reading) {
    selected = id;
    const lesson = lessons[id];
    for (const entry of topics.children)
      entry.setAttribute("aria-pressed", String(entry.dataset.lesson === id));
    photograph(id, $("learnHero"));
    $("lessonTitle").textContent = lesson.title;
    $("lessonSummary").textContent = lesson.intro;
    $("lessonOutline").replaceChildren(...lesson.steps.map(([title]) => {
      const item = document.createElement("li");
      item.textContent = title;
      return item;
    }));
    dialog.classList.toggle("readingLesson", reading);
    preview.scrollTop = 0;
    if (reading && $("learnAll").offsetWidth) $("learnAll").focus({ preventScroll: true });
  }
  function open() {
    if (!topics.childElementCount) {
      for (const [id, lesson] of Object.entries(lessons)) {
        const button = document.createElement("button");
        button.dataset.lesson = id;
        const info = document.createElement("span"), count = document.createElement("small");
        count.textContent = lesson.steps.length + " steps";
        info.append(lesson.title, count);
        const thumbnail = image(id);
        thumbnail.alt = "";
        button.append(thumbnail, info);
        button.onclick = () => select(id, true);
        topics.append(button);
      }
    }
    select(active || selected, false);
    dialog.showModal();
    topics.querySelector('[aria-pressed="true"]').focus();
  }
  function media(photo) {
    $("learnVisual").hidden = photo;
    $("learnPicture").hidden = !photo;
    $("learnDiagram").setAttribute("aria-pressed", String(!photo));
    $("learnPhoto").setAttribute("aria-pressed", String(photo));
  }
  function reset() {
    const example = demonstration(active, step);
    if (example.type === "zodiac") showCulture("modern");
    else $("patterns").checked = false;
    demonstrate(example);
    const lab = active === "assist" || active === "orbit";
    $("learnVisual").replaceChildren(lab ? orbitLab(active, step) : lessonDiagram(active, step));
    $("learnDiagram").textContent = lab ? "Experiment" : "Diagram";
    media(false);
  }
  function show(index) {
    step = index;
    const { title, steps } = lessons[active];
    const [heading, text, prompt] = steps[index];
    $("learnLibrary").querySelector("span").textContent = title;
    $("learnSteps").replaceChildren(...steps.map(([label], n) => {
      const button = document.createElement("button");
      button.title = label;
      button.setAttribute("aria-label", "Step " + (n + 1) + " · " + label);
      if (n === index) button.setAttribute("aria-current", "step");
      button.onclick = () => show(n);
      return button;
    }));
    $("learnStepTitle").textContent = heading;
    $("learnText").textContent = text;
    $("learnTry").textContent = prompt;
    $("learnProgress").textContent = (index + 1) + " / " + steps.length;
    $("lessonBack").disabled = !index;
    $("lessonNext").textContent = index === steps.length - 1 ? "Finish" : "Next";
    photograph(active, $("learnPicture"));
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
    delete document.body.dataset.lesson;
    guide.hidden = true;
    if (!$("patterns").checked && savedPatterns) $("patterns").checked = true;
    active = null;
  }
  $("learnAll").onclick = () => {
    dialog.classList.remove("readingLesson");
    topics.querySelector('[aria-pressed="true"]').focus();
  };
  $("closeLearn").onclick = () => dialog.close();
  dialog.onclick = e => {
    if (e.target !== dialog) return;
    const b = dialog.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dialog.close();
  };
  $("startLesson").onclick = () => {
    dialog.close();
    if (!active) savedPatterns = $("patterns").checked;
    document.body.dataset.lesson = active = selected;
    guide.hidden = false;
    fold(false);
    show(0);
    $("lessonNext").focus({ preventScroll: true });
  };
  $("foldLesson").onclick = () => fold(!guide.classList.contains("compact"));
  $("exitLesson").onclick = close;
  $("learnLibrary").onclick = open;
  $("lessonBack").onclick = () => show(step - 1);
  $("lessonNext").onclick = () => step + 1 === lessons[active].steps.length ? close() : show(step + 1);
  $("repeatDemo").onclick = reset;
  $("learnPhoto").onclick = () => media(true);
  $("learnDiagram").onclick = () => media(false);
  return { open, close };
}
