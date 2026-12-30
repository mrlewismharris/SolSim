import { planetFolder } from "./planet-lessons.js";
import { normalize } from "./subjects.js";

const $ = id => document.getElementById(id);

function image(photo) {
  const img = new Image();
  img.src = photo.src;
  img.alt = photo.alt;
  img.style.objectPosition = photo.position;
  return img;
}
export function photograph(photo, container, enlarge = false) {
  const link = document.createElement("a");
  link.href = photo.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = photo.credit + " ↗";
  const img = image(photo);
  if (!enlarge) return container.replaceChildren(img, link);
  const button = document.createElement("button");
  button.setAttribute("aria-label", "Enlarge image · " + photo.alt);
  button.title = "Enlarge image";
  button.append(img);
  button.onclick = () => {
    const dialog = $("lessonImage"), caption = document.createElement("figcaption");
    caption.append(photo.alt, " ", link.cloneNode(true));
    dialog.querySelector("figure").replaceChildren(image(photo), caption);
    dialog.showModal();
  };
  container.replaceChildren(button, link);
}

function lessonLabel({ title, badge }) {
  const label = document.createDocumentFragment();
  if (badge) {
    const tag = document.createElement("span");
    tag.className = "moonBadge";
    tag.textContent = badge;
    label.append(tag, " ");
  }
  label.append(title);
  return label;
}

function lessonButton(lesson) {
  const button = document.createElement("button");
  button.dataset.lesson = lesson.id;
  if (lesson.badge && !lesson.steps) {
    button.className = "moonRow";
    button.append(lessonLabel(lesson));
    return button;
  }
  const info = document.createElement("span"), detail = document.createElement("small");
  detail.textContent = lesson.detail ?? lesson.steps.length + (lesson.chapters ? " slides" : " steps");
  info.append(lessonLabel(lesson), detail);
  if (lesson.host && lesson.children) {
    button.className = "moonCollection";
  } else if (lesson.cover) {
    const thumbnail = image(lesson.cover);
    thumbnail.alt = "";
    button.append(thumbnail);
  } else {
    const icon = document.createElement("span");
    icon.dataset.planet = lesson.host;
    button.append(icon);
  }
  button.append(info);
  return button;
}

export function setupLessonMenu(topics, begin) {
  const dialog = $("learnDialog"), list = $("learnTopics"), rows = $("lessonList");
  const search = $("findPlanetLesson"), back = $("learnBack");
  const preview = $("learnPreview"), start = $("startLesson"), guide = $("startHitchhiker");
  const empty = document.createElement("p");
  empty.textContent = "No matches. Try another name.";
  empty.setAttribute("role", "status");
  const root = { title: "Learn", children: () => [planetFolder, ...topics] };
  let page = menu(root), entries;

  // Only the current menu needs DOM nodes. Its parents remember both scroll panes.
  function menu(folder, parent) {
    const items = folder.children();
    return {
      folder, parent, items, query: "", listTop: 0, previewTop: 0,
      selected: items.find(item => item.steps || item.children) ?? items[0],
    };
  }
  function showPreview(lesson) {
    const hero = $("learnHero");
    if (lesson.cover) {
      delete hero.dataset.planet;
      photograph(lesson.cover, hero);
    } else {
      hero.replaceChildren();
      hero.dataset.planet = lesson.host;
    }
    $("lessonTitle").replaceChildren(lessonLabel(lesson));
    $("lessonSummary").textContent = lesson.intro;
    start.disabled = !lesson.steps && !lesson.children;
    start.classList.toggle("explore", !!lesson.children);
    start.querySelector("span").textContent = lesson.children ? "Explore Lessons"
      : lesson.steps ? "Start Lesson" : "Coming Soon...";
    guide.hidden = !lesson.hitchhiker;
    guide.title = lesson.hitchhiker?.title ?? "";
    const outline = $("lessonOutline"), starts = $("lessonStarts");
    if (lesson.chapters) starts.after(outline);
    else starts.before(outline);
    outline.replaceChildren();
    let index = 0;
    for (const part of lesson.chapters ?? lesson.steps ?? []) {
      const item = document.createElement("li");
      if (part.slides) {
        const button = document.createElement("button"), first = index;
        button.textContent = part.title;
        button.title = "Start at slide " + (first + 1);
        button.onclick = () => begin(lesson, first);
        item.append(button);
        index += part.slides.length;
      } else item.textContent = part.title;
      outline.append(item);
    }
  }
  function choose({ lesson, button }) {
    page.selected = lesson;
    page.previewTop = 0;
    rows.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-pressed", "true");
    showPreview(lesson);
    preview.scrollTop = 0;
  }
  function filter() {
    const terms = normalize(page.query).trim().split(/\s+/);
    let first;
    for (const entry of entries) {
      entry.button.hidden = !terms.every(term => entry.key.includes(term));
      if (!entry.button.hidden) first ??= entry;
    }
    empty.hidden = !!first;
    preview.hidden = !first;
    if (first && rows.querySelector('[aria-pressed="true"]').hidden) choose(first);
  }
  function focusSelection() {
    const entry = rows.querySelector('[aria-pressed="true"]');
    const target = !list.offsetWidth ? back : entry.hidden ? search : entry;
    target.focus({ preventScroll: true });
  }
  function render(reading = false) {
    dialog.classList.toggle("inFolder", !!page.parent);
    dialog.classList.toggle("readingLesson", reading);
    $("learnTitle").querySelector("span").textContent = page.folder.title;
    search.parentElement.hidden = !page.folder.search || page.items.length === 1;
    search.value = page.query;
    search.placeholder = page.folder.search ?? "";
    search.setAttribute("aria-label", search.placeholder);
    entries = page.items.map(lesson => {
      const button = lessonButton(lesson);
      if (page.folder === planetFolder && lesson.badge) button.classList.add("directMoon");
      const entry = { lesson, button, key: normalize([lesson.badge, lesson.title].join(" ")) };
      button.setAttribute("aria-pressed", String(lesson === page.selected));
      button.onclick = () => {
        page.listTop = list.scrollTop;
        choose(entry);
        dialog.classList.add("readingLesson");
        if (!list.offsetWidth) back.focus({ preventScroll: true });
        else if (lesson.chapters || lesson.children) start.focus({ preventScroll: true });
      };
      return entry;
    });
    rows.replaceChildren(...entries.map(entry => entry.button), empty);
    showPreview(page.selected);
    filter();
    list.scrollTop = page.listTop;
    preview.scrollTop = page.previewTop;
    if (page.reveal && list.offsetWidth) {
      rows.querySelector('[aria-pressed="true"]').scrollIntoView({ block: "nearest" });
      page.reveal = false;
    }
    focusSelection();
  }
  search.oninput = () => {
    page.query = search.value;
    filter();
    list.scrollTop = page.listTop = 0;
  };
  guide.onclick = () => begin(page.selected.hitchhiker);
  start.onclick = () => {
    if (!page.selected.children) return begin(page.selected);
    if (list.offsetWidth) page.listTop = list.scrollTop;
    page.previewTop = preview.scrollTop;
    page = menu(page.selected, page);
    render();
  };
  back.onclick = () => {
    // Narrow layouts show the preview in place of the list.
    if (!list.offsetWidth) {
      dialog.classList.remove("readingLesson");
      list.scrollTop = page.listTop;
      focusSelection();
    } else if (page.parent) {
      page = page.parent;
      render(true);
    }
  };
  $("closeLearn").onclick = () => dialog.close();
  dialog.onclick = e => {
    if (e.target !== dialog) return;
    const b = dialog.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dialog.close();
  };
  function open() {
    dialog.showModal();
    render();
  }
  function launch(lesson) {
    dialog.close();
    // Related lessons can be started directly from the last slide.
    // Both readings of the Moon share a single entry in the library.
    if (page.selected.id === lesson.id) return;
    if (topics.includes(lesson)) page = menu(root);
    else {
      const parent = page.folder === planetFolder ? page.parent : menu(root);
      page = menu(planetFolder, parent);
    }
    page.selected = lesson;
    // A related lesson may be below the fold or excluded by the old search.
    page.reveal = true;
  }
  return { open, launch };
}
