import { clock, times } from "../spacecraft/missions.js";
import {
  broadcastAvailable,
  broadcastCamera,
  broadcastStations,
} from "../camera/apollo-broadcast.mjs";
import { griffinAvailable, griffinCamera, griffinCameras } from "../camera/griffin-broadcast.mjs";
import { falconAvailable, falconCamera, falconCameras } from "../camera/falcon-broadcast.mjs";
import { flight16Available, flight16Camera, flight16Cameras } from "../camera/starship-broadcast.mjs";
import "../styles/replay.css";
const $ = (id) => document.getElementById(id);
function setText(element, value) {
  if (element.textContent !== value) element.textContent = value;
}
// Starlink shots also depend on which stage the replay is following.
const broadcasts = {
  "56287": { camera: falconCamera, available: falconAvailable, options: falconCameras },
  starlink313: { camera: flight16Camera, available: flight16Available, options: flight16Cameras },
  griffin1: { camera: griffinCamera, available: griffinAvailable },
  apollo11: { camera: broadcastCamera, available: broadcastAvailable },
};
function cameraOptions(mission) {
  const { options } = broadcasts[mission.id];
  const griffin = mission.id === "griffin1";
  const select = $("broadcastCamera");
  select.replaceChildren(new Option("Third person", ""));
  const label = $("broadcastLabel");
  if (options) {
    label.parentElement.title = mission.id === "56287" ? "Follow the Starlink 6-2 launch and drone ship landing" :
      "Follow estimated Flight 16 broadcast cuts through both catches";
    select.title = "Choose a camera for this flight phase";
    for (const [id, name] of Object.entries(options))
      select.add(new Option(name, id));
    return;
  }
  label.parentElement.title = griffin
    ? "Follow estimated ground and onboard shots through Griffin separation"
    : "Follow the Apollo 11 launch and lunar EVA";
  select.title = griffin
    ? "Select an estimated camera. Available angles change with the flight phase."
    : "Choose a launch camera or follow the astronauts during the moonwalk";
  if (!griffin) {
    for (const [id, station] of Object.entries(broadcastStations))
      select.add(new Option(station.label, id));
    select.add(new Option("Lunar EVA · follow crew", "eva"));
    return;
  }
  const ground = document.createElement("optgroup"), onboard = document.createElement("optgroup");
  ground.label = "Ground · estimated";
  onboard.label = "Onboard · estimated";
  for (const [id, camera] of Object.entries(griffinCameras)) {
    const option = new Option(camera.label, id);
    option.title = clock(camera.start) + " – " + clock(camera.end);
    (camera.eye ? ground : onboard).append(option);
  }
  select.append(ground, onboard);
}

export function broadcastControls(view, choose) {
  const select = $("broadcastCamera");
  const auto = $("autoBroadcast");
  select.onchange = () => choose(select.value);
  auto.onchange = () => choose(auto.checked ? "auto" : "");
  return (mission, flight) => {
    const { camera, available, options } = broadcasts[mission.id];
    // A lunar EVA camera needs the local Eagle frame, unavailable while
    // tracking Columbia in orbit.
    const state = options ? flight : flight?.eagle ? undefined : flight?.t;
    const id = camera(view.broadcast, state);
    let disabled = true;
    for (const option of select.options) {
      if (!option.value) continue;
      const enabled = available(state, option.value);
      if (enabled) disabled = false;
      if (option.disabled === enabled) option.disabled = !enabled;
    }
    auto.checked = view.broadcast === "auto" || view.broadcast === "staging";
    if (select.disabled !== disabled) select.disabled = disabled;
    if (select.value !== id) select.value = id;
    return id;
  };
}

// A timeline jump to either catch should frame the returning vehicle.
export function followEvent(mission, key) {
  if (mission.id !== "starlink313") return;
  if (["boostback", "boostEnd", "landing", "touch"].includes(key)) $("followBooster").checked = true;
  $("followShip").checked = ["lastDeploy", "deorbit", "entry", "heating", "transonic", "flip", "shipCatch"].includes(key);
}

export function replayControls(m, exit, current, setTime, rate) {
  const list = $("events");
  const e = times(m);
  const apollo = m.id === "apollo11";
  const griffin = m.id === "griffin1";
  const lunar = apollo || griffin;
  const starship = m.id === "starlink313";
  $("rocketLinks").parentElement.hidden = $("watchStaging").hidden = !starship;
  $("followShip").parentElement.hidden = $("payloadRelease").hidden = !starship;
  $("motionType").textContent = $("motionType").dataset.source = m.motion;
  $("motionType").title =
    m.motion + " trajectory · Event labels describe timing separately";
  $("followBooster").parentElement.hidden = lunar;
  $("starlinkPayload").hidden = lunar;
  $("flightNote").textContent = griffin
    ? "Scenario only · 6 Jan 2027 UTC · Near Mons Mouton · Times, site and rover paths estimated"
    : apollo
      ? "NASA event times · Reconstructed motion · est. = estimated"
      : starship ? "Estimated trajectory, engine states and releases" : "· Estimated flight path and event times";

  const defaultNote = $("flightNote").textContent;
  let last = -2;
  const seek = (t, speed = rate()) =>
    setTime(m.start + Math.round(t * 1000), speed);
  const phases = $("phaseJump");
  phases.hidden = !lunar;
  $("guideStart").hidden = $("broadcastControls").hidden = false;
  cameraOptions(m);
  phases.replaceChildren(new Option("Jump to phase…", ""));
  if (lunar) {
    for (const key of m.phases ?? [
      "pad",
      "arrive",
      "terminal",
      "ignite",
      "lift",
      "split",
      "park",
      "tli",
      "detach",
      "dock",
      "extract",
      "mcc",
      "loi",
      "circ",
      "undock",
      "doi",
      "pdi",
      "touch",
      "porch",
      "ladder",
      "step",
      "sample",
      "secondStep",
      "plaque",
      "tripod",
      "wind",
      "flag",
      "mobility",
      "seismic",
      "laser",
      "littleWest",
      "windEnd",
      "inside",
      "ascent",
      "tpi",
      "redock",
      "tei",
      "homeTrim",
      "sm",
      "entry",
      "drogue",
      "mains",
      "splash",
      "hornet",
    ]) {
      const event = m.events.find((row) => row[0] === key);
      phases.add(new Option(event[2], key));
    }
    phases.onchange = () => {
      if (phases.value) seek(e[phases.value]);
      phases.value = "";
      phases.blur();
    };
  }
  function jump(i) {
    const event = m.events[Math.max(0, Math.min(m.events.length - 1, i))];
    last = -2;
    followEvent(m, event[0]);
    seek(event[1]);
  }
  list.replaceChildren();
  for (const [key, t, label, source = m.motion] of m.events) {
    const b = document.createElement("button");
    b.dataset.event = key;
    b.title =
      source +
      " event time · " +
      new Date(m.start + Math.round(t * 1000))
        .toISOString()
        .replace("T", " ")
        .replace("Z", " UTC");
    const time = document.createElement("time");
    time.textContent = clock(t);
    const badge = document.createElement("small");
    badge.textContent = badge.dataset.source = source;
    time.append(badge);
    b.append(time, label);
    b.onclick = () => jump(m.events.findIndex((row) => row[0] === key));
    list.append(b);
  }
  const horizontal = () => $("missionDock").value === "bottom";
  let previousDock;
  list.onwheel = (ev) => {
    if (horizontal() && Math.abs(ev.deltaY) > Math.abs(ev.deltaX)) {
      ev.preventDefault();
      list.scrollLeft += ev.deltaY;
    }
  };
  $("exitReplay").onclick = exit;
  $("playReplay").onclick = () => $("pause").click();
  $("missionRate").onchange = (ev) => setTime(current(), +ev.target.value);
  $("previousEvent").onclick = () => jump(last - 1);
  $("nextEvent").onclick = () => jump(last + 1);
  $("restartReplay").onclick = () => seek(e.countdown, 1);
  const scrub = $("missionScrub");
  scrub.step = lunar ? "any" : "0.1";
  scrub.removeAttribute("aria-valuetext");
  scrub.min = e.pad;
  scrub.max = e.end;
  scrub.oninput = () => seek(+scrub.value);
  $("missionTitle").textContent = m.vehicle + " · " + m.title;
  $("missionSite").textContent = m.site + " · " + m.name;
  return function frame(date, state, orbit) {
    const t = (+date - m.start) / 1000;
    const playing = !!rate();
    const play = $("playReplay");
    setText(play, playing ? "Ⅱ" : "▶");
    const title = playing ? "Pause" : "Play";
    if (play.title !== title) play.title = title;
    const time = clock(t);
    const index = m.events.findLastIndex((row) => row[1] <= t);
    if (index !== last || previousDock !== $("missionDock").value) {
      previousDock = $("missionDock").value;
      last = index;
      if (lunar && m.notes)
        $("flightNote").textContent =
          m.notes[m.events[index]?.[0]] ?? defaultNote;
      Array.from(list.children).forEach((b, i) => {
        b.classList.toggle("past", i < index);
        b.setAttribute("aria-current", i === index ? "step" : "false");
      });
      const current = list.children[Math.max(0, index)];
      list.scrollTo({
        left: horizontal() ? current.offsetLeft - list.clientWidth * 0.31 : 0,
        top: horizontal() ? 0 : current.offsetTop - list.clientHeight * 0.31,
        behavior: lunar ? "instant" : "smooth",
      });
      $("previousEvent").disabled = index <= 0;
      $("nextEvent").disabled = index === m.events.length - 1;
    }
    // Keep the fifty-seven days on the pad from consuming the flight slider.
    if (apollo) {
      const min = t < e.terminal ? e.pad : t < -120 ? e.terminal : -120;
      if (+scrub.min !== min) scrub.min = min;
      if (scrub.getAttribute("aria-valuetext") !== time) scrub.setAttribute("aria-valuetext", time);
    }
    // Keep fine launch scrubbing until the payloads have cleared the rocket.
    if (!lunar) {
      const max = t > e.end ? e.catalogue : e.end;
      if (+scrub.max !== max) scrub.max = max;
    }
    scrub.value = t;
    setText($("missionTime"), time);
    if (!lunar && t > e.end && orbit && !state) {
      const ended = orbit.pos.absent;
      $("flightStage").textContent = ended ? "Replay ended" : "In orbit";
      $("flightHeight").textContent = ended ? "" : orbit.geo.height.toFixed(2) + " km";
      const { x, y, z } = orbit.pos.velocity;
      $("flightSpeed").textContent = ended ? "" : Math.round(Math.hypot(x, y, z) * 3600) + " km/h";
      $("flightNote").textContent = ended ? "Replay-only path ends at 24 h" :
        t < e.catalogue ? "Estimated paths · gold dots show other payloads" : starship ? "24 catalogue orbits · extrapolated" : "18 catalogue orbits · extrapolated";
      return;
    }
    if (!lunar) $("flightNote").textContent = starship && t >= e.deploy && t <= e.end
      ? (orbit.train?.length ?? 0) + (state?.deployed || !state ? 1 : 0) + " / 24 released · order and timing estimated"
      : defaultNote;
    if (starship && !state && t >= e.deploy) {
      $("flightStage").textContent = "In orbit";
      $("flightHeight").textContent = orbit.geo.height.toFixed(2) + " km";
      $("flightSpeed").textContent = Math.round(orbit.pos.velocity.length() * 3600) + " km/h";
      return;
    }
    if (!state || t < e.pad || (lunar && t > e.end)) {
      $("flightStage").textContent =
        t < e.pad
          ? "Before rollout"
          : griffin
            ? "Scenario complete"
            : apollo
              ? "Recovered"
              : "In orbit";
      $("flightHeight").textContent = $("flightSpeed").textContent = "";
      return;
    }
    setText($("flightStage"), starship ? state.stage : lunar
      ? state.stage + (state.local ? " · Moon" : "")
      : state.booster
        ? "Booster recovery"
        : t < e.split
          ? "Falcon 9"
          : t >= e.deploy
            ? state.payload.name
            : "Upper stage");
    if (state.landingMotion && state.altitude < 1) {
      const rover =
        state.stage === "FLIP"
          ? state.surface.flip
          : state.stage === "CubeRover"
            ? state.surface.cube
            : null;
      $("flightHeight").textContent = rover
        ? Math.hypot(rover.x, rover.z).toFixed(2) + " m from lander"
        : (state.altitude * 1000).toFixed(1) + " m";
      $("flightSpeed").textContent =
        (state.speed * 1000).toFixed(rover ? 3 : 2) + " m/s";
      return;
    }
    setText($("flightHeight"), state.altitude.toFixed(2) + " km");
    setText($("flightSpeed"), (state.speed * 3600).toFixed(0) + " km/h");
  };
}
