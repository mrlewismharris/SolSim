import { clock, times } from "../spacecraft/missions.js";
import "../styles/replay.css";
const $ = (id) => document.getElementById(id);
export function replayControls(m, exit, current, setTime, rate) {
  const list = $("events");
  const e = times(m);
  const apollo = m.id === "apollo11";
  $("followBooster").parentElement.hidden = apollo;
  $("flightNote").textContent = apollo
    ? "NASA event times · Reconstructed motion · est. = estimated"
    : "· Estimated flight path and event times";

  let last = -2;
  const seek = (t, speed = rate()) =>
    setTime(m.start + Math.round(t * 1000), speed);
  const phases = $("phaseJump");
  phases.hidden = !apollo;
  phases.replaceChildren(new Option("Jump to phase…", ""));
  if (apollo) {
    for (const key of [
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
  for (const [key, t, label] of m.events) {
    const b = document.createElement("button");
    b.dataset.event = key;
    if (apollo)
      b.title = new Date(m.start + Math.round(t * 1000))
        .toISOString()
        .replace("T", " ")
        .replace("Z", " UTC");
    const time = document.createElement("time");
    time.textContent = clock(t);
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
  scrub.step = apollo ? "any" : "0.1";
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
      Array.from(list.children).forEach((b, i) => {
        b.classList.toggle("past", i < index);
        b.setAttribute("aria-current", i === index ? "step" : "false");
      });
      const current = list.children[Math.max(0, index)];
      list.scrollTo({
        left: current.offsetLeft - list.clientWidth * 0.31,
        behavior: apollo ? "instant" : "smooth",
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
    if (!state || t < e.pad || (apollo && t > e.end)) {
      $("flightStage").textContent =
        t < e.pad ? "Before rollout" : apollo ? "Recovered" : "In orbit";
      $("flightHeight").textContent = $("flightSpeed").textContent = "";
      return;
    }
    $("flightStage").textContent = apollo
      ? state.stage + (state.local ? " · Moon" : "")
      : state.booster
        ? "Booster recovery"
        : t < e.split
          ? "Falcon 9"
          : t >= e.deploy
            ? m.name
            : "Upper stage";
    if (state.landingMotion && state.altitude < 1) {
      $("flightHeight").textContent = (state.altitude * 1000).toFixed(1) + " m";
      $("flightSpeed").textContent = (state.speed * 1000).toFixed(2) + " m/s";
      return;
    }
    $("flightHeight").textContent = state.altitude.toFixed(2) + " km";
    $("flightSpeed").textContent = (state.speed * 3600).toFixed(0) + " km/h";
  };
}
