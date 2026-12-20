import { clock, times } from "./missions";
import "./replay.css";
const $ = (id) => document.getElementById(id);
export function replayControls(m, exit, current, setTime, rate) {
  const list = $("events");
  const e = times(m);
  let last = -2;
  const seek = (t, speed = rate()) => setTime(m.start + t * 1000, speed);
  function jump(i) {
    const event = m.events[Math.max(0, Math.min(m.events.length - 1, i))];
    last = -2;
    seek(event[1]);
  }
  list.replaceChildren();
  for (const [key, t, label] of m.events) {
    const b = document.createElement("button");
    b.dataset.event = key;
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
  $("missionRate").replaceChildren(
    ...Array.from($("rate").options, (o) => o.cloneNode(true)),
  );
  $("missionRate").onchange = (ev) => setTime(current(), +ev.target.value);
  $("previousEvent").onclick = () => jump(last - 1);
  $("nextEvent").onclick = () => jump(last + 1);
  $("restartReplay").onclick = () => seek(e.countdown, 1);
  const scrub = $("missionScrub");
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
        behavior: "smooth",
      });
      $("previousEvent").disabled = index <= 0;
      $("nextEvent").disabled = index === m.events.length - 1;
    }
    scrub.value = t;
    $("missionTime").textContent = clock(t);
    if (!state || t < e.pad) {
      $("flightStage").textContent = t < e.pad ? "Before rollout" : "In orbit";
      $("flightHeight").textContent = $("flightSpeed").textContent = "";
      return;
    }
    $("flightStage").textContent = state.booster
      ? "Booster recovery"
      : t < e.split
        ? "Falcon 9"
        : t >= e.deploy
          ? m.name
          : "Upper stage";
    $("flightHeight").textContent = state.altitude.toFixed(2) + " km";
    $("flightSpeed").textContent = (state.speed * 3600).toFixed(0) + " km/h";
  };
}
