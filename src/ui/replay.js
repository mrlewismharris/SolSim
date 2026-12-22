import { clock, times } from "../spacecraft/missions.js";
import {
  broadcastAvailable,
  broadcastCamera,
  broadcastStations,
} from "../camera/apollo-broadcast.mjs";
import "../styles/replay.css";
const $ = (id) => document.getElementById(id);
export function broadcastControls(view, choose) {
  const select = $("broadcastCamera");
  const auto = $("autoBroadcast");
  for (const [id, station] of Object.entries(broadcastStations))
    select.add(new Option(station.label, id));
  select.onchange = () => choose(select.value);
  auto.onchange = () => choose(auto.checked ? "auto" : "");
  return (t) => {
    const id = broadcastCamera(view.broadcast, t);
    const disabled = !broadcastAvailable(t);
    auto.checked = view.broadcast === "auto";
    if (select.disabled !== disabled) select.disabled = disabled;
    if (select.value !== id) select.value = id;
    return id;
  };
}

export function replayControls(m, exit, current, setTime, rate) {
  const list = $("events");
  const e = times(m);
  const apollo = m.id === "apollo11";
  const griffin = m.id === "griffin1";
  const lunar = apollo || griffin;
  $("motionType").textContent = $("motionType").dataset.source = m.motion;
  $("motionType").title =
    m.motion + " trajectory · Event labels describe timing separately";
  $("followBooster").parentElement.hidden = lunar;
  $("flightNote").textContent = griffin
    ? "Scenario only · 6 Jan 2027 UTC · Near Mons Mouton · Times, site and rover paths estimated"
    : apollo
      ? "NASA event times · Reconstructed motion · est. = estimated"
      : "· Estimated flight path and event times";

  const defaultNote = $("flightNote").textContent;
  let last = -2;
  const seek = (t, speed = rate()) =>
    setTime(m.start + Math.round(t * 1000), speed);
  const phases = $("phaseJump");
  phases.hidden = !lunar;
  $("guideStart").hidden = !apollo;
  $("broadcastControls").hidden = !apollo;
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
      "step",
      "flag",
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
  list.onwheel = (ev) => {
    if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX)) {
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
  return function frame(date, state) {
    const t = (+date - m.start) / 1000;
    $("playReplay").textContent = rate() ? "Ⅱ" : "▶";
    $("playReplay").title = rate() ? "Pause" : "Play";
    $("missionRate").value = $("rate").value;
    const index = m.events.findLastIndex((row) => row[1] <= t);
    if (index !== last) {
      last = index;
      if (m.notes)
        $("flightNote").textContent =
          m.notes[m.events[index]?.[0]] ?? defaultNote;
      Array.from(list.children).forEach((b, i) => {
        b.classList.toggle("past", i < index);
        b.setAttribute("aria-current", i === index ? "step" : "false");
      });
      const current = list.children[Math.max(0, index)];
      list.scrollTo({
        left: current.offsetLeft - list.clientWidth * 0.31,
        behavior: lunar ? "instant" : "smooth",
      });
      $("previousEvent").disabled = index <= 0;
      $("nextEvent").disabled = index === m.events.length - 1;
    }
    // Keep the fifty-seven days on the pad from consuming the flight slider.
    if (apollo) {
      const min = t < e.terminal ? e.pad : t < -120 ? e.terminal : -120;
      if (+scrub.min !== min) scrub.min = min;
      scrub.setAttribute("aria-valuetext", clock(t));
    }
    scrub.value = t;
    $("missionTime").textContent = clock(t);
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
    $("flightStage").textContent = lunar
      ? state.stage + (state.local ? " · Moon" : "")
      : state.booster
        ? "Booster recovery"
        : t < e.split
          ? "Falcon 9"
          : t >= e.deploy
            ? m.name
            : "Upper stage";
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
    $("flightHeight").textContent = state.altitude.toFixed(2) + " km";
    $("flightSpeed").textContent = (state.speed * 3600).toFixed(0) + " km/h";
  };
}
