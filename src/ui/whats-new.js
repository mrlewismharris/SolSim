import { createElement, Rocket, Sparkles, Wrench } from "lucide";
import "../styles/whats-new.css";

// Keep one entry per UTC day, newest first. Bump published for same-day additions too.
const updates = [
  {
    published: "2026-12-30T16:18:52Z",
    Features: [
      "Look for a blue dot beside What's New in the main menu when there are updates you haven’t seen.",
      "Explore the eight planets, Pluto and the Moon in illustrated lessons under Learn.",
      "Jump to a mission time, then choose Resume auto to follow the camera cuts again.",
      "Press B during a replay to see the flight gimbal.",
    ],
    Missions: [
      "Sputnik 1 · Listen to the beacon and follow the satellite’s 92 days in orbit.",
    ],
    Fixes: [
      "The mission clock, guide and camera now stay in sync when you rewind or skip ahead.",
    ],
  },
  {
    published: "2026-12-27T02:19:05Z",
    Features: [
      "Open Calendar to check upcoming launches, set reminders and find sky events.",
      "Try a Jupiter flyby or adjust an orbit in Learn.",
    ],
    Missions: [
      "Apollo 11 · Follow Armstrong and Aldrin on the lunar surface and turn on English subtitles for the radio calls.",
    ],
    Fixes: [
      "The Starlink 6-2 ground camera now clears the hangar.",
    ],
  },
  {
    published: "2026-12-26T16:19:35Z",
    Features: [
      "Open User Guide from the main menu to search illustrated walkthroughs of SolSim’s controls and replays.",
    ],
  },
];

const icons = { Features: Sparkles, Missions: Rocket, Fixes: Wrench };
const cookie = "solsim-whats-new-seen=" + updates[0].published;

function renderUpdates(list) {
  const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });
  for (const { published, ...groups } of updates) {
    const heading = document.createElement("h3");
    const time = document.createElement("time");
    time.dateTime = published;
    time.textContent = date.format(new Date(published));
    heading.append(time);
    list.append(heading);
    for (const [name, items] of Object.entries(groups)) {
      const title = document.createElement("h4");
      if (icons[name]) title.append(createElement(icons[name], { "aria-hidden": "true" }));
      title.append(name);
      const bullets = document.createElement("ul");
      for (const text of items) {
        const item = document.createElement("li");
        item.textContent = text;
        bullets.append(item);
      }
      list.append(title, bullets);
    }
  }
}

export function setupWhatsNew() {
  const dialog = document.getElementById("whatsNewDialog");
  const list = document.getElementById("whatsNewList");
  const dot = document.getElementById("whatsNewDot");
  document.getElementById("closeWhatsNew").onclick = () => dialog.close();

  let seen = false;
  try {
    seen = document.cookie.split(/;\s*/).includes(cookie);
  } catch { /* Cookies may be disabled. */ }
  dot.hidden = seen;

  return () => {
    if (!list.childElementCount) renderUpdates(list);
    dialog.showModal();
    list.scrollTop = 0;
    dot.hidden = true;
    try {
      document.cookie = cookie + "; Path=/; Max-Age=31536000; SameSite=Lax";
    } catch { /* Keep the dot dismissed for this page even without cookies. */ }
  };
}
