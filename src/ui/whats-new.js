import { createElement, Rocket, Sparkles, Wrench } from "lucide";
import "../styles/whats-new.css";

// Keep one entry per UTC day, newest first. Bump published for same-day additions too.
const updates = [
  {
    published: "2026-12-30T21:30:46Z",
    Features: [
      "Look for a blue dot beside What's New in the main menu when there are updates you haven’t seen.",
      "Explore the eight planets, Pluto and the Moon in illustrated lessons under Learn.",
      "Jump to a mission time, then choose Resume auto to follow the camera cuts again.",
      "The flight gimbal now opens in the lower-right corner of spacecraft views. Press B to hide or show it.",
    ],
    Missions: [
      "Wright Flyer · Watch all four flights at Kill Devil Hills and compare them with the original photographs.",
      "Sputnik 1 · Listen to the beacon and follow the satellite’s 92 days in orbit.",
      "Vostok 1 · Follow Yuri Gagarin around Earth, then track the pilot and capsule to their separate landings.",
      "Soyuz 5 · Follow the crew transfer, nose-first return, wire recorder and crash landing, or switch to Planned for a soft landing one orbit earlier.",
      "Soyuz 5 · Watch Khrunov swing his feet through the hatch, look back at Yeliseyev and make room for him to float inside.",
      "After the crash, climb through the scorched hatch, watch a passenger plane fly overhead and see four rescuers parachute in.",
      "The Soyuz 5 Historical guide pauses and zooms in on seven equipment problems. Look for the orange exclamation mark and choose Continue when you’re ready.",
    ],
    Fixes: [
      "Object descriptions stay on screen when you tap near an edge.",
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
