import { createElement, Rocket, Sparkles, Wrench } from "lucide";
import "../styles/whats-new.css";

// Keep one entry per UTC day, newest first. Bump published for same-day additions too.
const updates = [
  {
    published: "2027-01-02T01:32:59Z",
    Features: [
      "Filter playable missions in the Catalogue by Main missions, Test flights & events or Concept Missions.",
      "Open Hubble’s entry in the satellite catalogue and follow its launch replay link to STS-31.",
    ],
    Missions: [
      "Fly Discovery on STS-31. Watch Hubble’s solar array stall, see Canadarm release the telescope and glide back to Edwards. Guided includes NASA TV footage.",
    ],
    Fixes: [
      "The blue focus ring stays centred on the selected object when you move Mission control.",
      "Mission clocks and instruments update more smoothly during liftoff.",
      "Artemis and STS-31 replays prepare booster flames during countdown to reduce the pause at ignition.",
      "Pausing over Earth reduces graphics load while the view stays still.",
    ],
  },
  {
    published: "2027-01-01T23:24:48Z",
    Features: [
      "In Advanced cinematic mode, animate where the camera moves and what it looks at on separate tracks. Keep looking at Earth as you travel to Eagle or turn towards the lander.",
      "Add keyframes for orbit, zoom, pan, tilt and tracking. Drag the timing curves and adjust the camera path in Overview.",
      "Save a resolution and frame rate together for any scene. Open Cameras & scenes to reuse a shot or a whole timeline.",
      "Choose With broadcast in the Catalogue to find mission guides with TV or webcast footage.",
      "Open Mission roadmap in the User Guide’s Catalogue to find playable missions, test flights, failures, cancellations and shelved concepts.",
      "Explore Missions remembers your sort order. Choose Recently Added to see the latest additions to SolSim first.",
    ],
    Missions: [
      "Follow FLIP and CubeRover through seven lunar drives in Griffin-1. Watch the wheels turn and leave tracks, or rewind to replay a manoeuvre.",
      "Watch Apollo 11 TV from Columbia and the lunar surface. Auto-Switch Cameras follows the view as the astronauts move the camera from Eagle to the tripod.",
      "Use Jump to recording in Guided to find Vostok 1 cabin footage and the Soyuz 5 spacewalk. Both excerpts have approximate timing.",
      "Watch the Starlink 6-2 webcast from countdown to booster landing. Both Starlink replays follow the broadcast cameras more closely.",
      "Fly Artemis II from Kennedy to splashdown. Approach the upper stage, watch Earth set behind the Moon and see a solar eclipse from Orion.",
      "Watch NASA’s Artemis II coverage in Guided at 1×. Follow the broadcast with Auto-Switch Cameras or choose from 44 views.",
    ],
    Fixes: [
      "Griffin now stays tilted while braking. Watch it turn upright as horizontal motion stops 20 seconds before touchdown.",
      "Reduced flicker on aircraft, launch pads, spacecraft and rovers across all twelve missions.",
      "The Falcon 9 payload camera now sits inside the fairing. Apollo 11’s tower railings stay in view as the camera tilts up.",
      "Ground track names the object you’re following and shows Centre selected object during replays.",
      "In Cinematic render mode, the arrows now count in whole steps after you clear a duration, distance or field of view.",
    ],
  },
  {
    published: "2026-12-31T23:50:36Z",
    Features: [
      "Explore Missions starts in Split view with Recommended picks. Switch to Gallery or Timeline and return to your last view and mission when you reopen it.",
      "Select multiple programs, eras and mission types together. Split view shows up to 50 missions per page.",
      "Choose Advanced in Cinematic render mode to place cameras, attach them to moving objects or orbit a subject. Drag shots to reorder them and save a camera or a whole scene in this browser.",
      "Choose Auto-switch cameras in Cinematic render mode to follow the mission’s camera cuts and changes of vehicle.",
      "Add telemetry, a ground track map, a gimbal or clocks to your video. Drag panels in the viewer, adjust their size and save the layout with a scene.",
      "Use + between timeline segments to insert a camera or time action. Duplicate a segment to try a variation.",
      "Add text to a shot and choose its font, colour, corner, margins and fades. The text appears in previews and the finished video.",
      "Set the start time over the viewer. Step by seconds or minutes, jump between mission stages, or enter a UTC or mission time.",
      "Add time actions between shots to jump to a new time, change speed, freeze the scene or resume it at the next camera cut.",
      "Preview one shot or the full timeline. Press Space to pause or resume, and drag the slider to scrub across camera cuts.",
      "Under Lens settings, keep a moving object in focus while you aim elsewhere.",
      "The loading screen now shows SolSim’s tagline, “Exploration for Everyone”.",
      "The User Guide now shows how to save photos, render videos and follow the Wright Flyer, Spirit of St. Louis, Vostok 1, Soyuz 5 and SR-71 replays.",
      "Open Concept Missions in the User Guide’s Catalogue to explore shelved Europa missions, lunar launch rails and more. Filter by destination or status and select a name to read its source.",
    ],
    Missions: [
      "Watch NASA’s Artemis I broadcasts in the guided mission. Auto-Switch Cameras follows the launch broadcast from the pad to the tracking cameras.",
      "Fly Artemis I from Kennedy to the Pacific. Look along Orion’s solar wings, skim the Moon twice and jump to the moments when Earth disappears and reappears behind the Moon.",
      "Guided missions now focus on landmarks as they come up. On the Spirit of St. Louis, look over the tail as the camera zooms in on Plymouth and the Eiffel Tower.",
      "Watch ground cameras zoom in as you launch or take off. Try Ground spectator on the Wright Flyer, Spirit of St. Louis and SR-71.",
      "The SR-71’s afterburners now flicker and ripple independently.",
    ],
    Fixes: [
      "Orion’s folded solar wings stay clear as the protective panels come off during Uncovering Orion.",
      "You can type spaces in searches and other text fields without pausing or resuming the simulation.",
      "Cinematic editing and export turn off Low quality and restore your settings when you close the panel.",
      "The Explore Missions image no longer shows through the bottom edge of the tile.",
    ],
  },
  {
    published: "2026-12-30T23:57:48Z",
    Features: [
      "Save an MP4 or WebM with Cinematic render mode. Choose the resolution and frame rate, and SolSim renders every frame even when playback runs slowly.",
      "Smooth fine edges with supersampling and add motion blur to your videos. Adjust the sample counts and shutter angle before rendering.",
      "Press P for Photo mode. Frame a shot, tap to focus and save a high-resolution PNG with optional subject and time labels.",
      "Open Catalogue at the top of the User Guide to search and sort missions, flight milestones and satellites.",
      "Look for a blue dot beside What's New in the main menu when there are updates you haven’t seen.",
      "Explore the eight planets and Pluto in Learn. The Moon/Luna now has a single Start Lesson button for the 26-slide documentary.",
      "Jump to a mission time, then choose Resume auto to follow the camera cuts again.",
      "The flight gimbal now opens in the lower-right corner of spacecraft views. Press B to hide or show it.",
    ],
    Missions: [
      "Spirit of St. Louis · Fly from New York to Paris. Inspect ice on the wing in Guided mode and follow the lights to Le Bourget.",
      "SR-71 Blackbird · Fly both speed record passes over Edwards. Guided mode pauses at the inlet unstart before the crew return to Beale.",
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
