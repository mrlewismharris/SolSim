import { clock, flight, times } from "./missions";
import "./replay.css";
const $ = (id) => document.getElementById(id);
export function replayControls(m, exit, at) {
  const dock = $("mission");
  const list = $("events");
  const e = times(m);
  let anchor,
    base,
    speed = 1,
    last = -1,
    previousSpeed = 1;
  const read = () => base + ((performance.now() - anchor) * speed) / 1000;
  function seek(t, rate = speed) {
    base = Math.min(e.end, Math.max(e.countdown, t));
    anchor = performance.now();
    speed = rate;
    if (speed) previousSpeed = speed;
    $("playReplay").textContent = speed ? "Ⅱ" : "▶";
    $("playReplay").title = speed ? "Pause" : "Play";
    $("missionRate").value = String(previousSpeed);
  }
  function jump(i) {
    const event = m.events[Math.max(0, Math.min(m.events.length - 1, i))];
    last = -1;
    seek(event[1], speed ? 1 : 0);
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
  $("playReplay").onclick = () =>
    seek(
      !speed && base >= e.end ? e.countdown : read(),
      speed ? 0 : previousSpeed,
    );
  $("missionRate").onchange = (ev) => seek(read(), +ev.target.value);
  $("previousEvent").onclick = () => jump(last - 1);
  $("nextEvent").onclick = () => jump(last + 1);
  $("restartReplay").onclick = () => seek(e.countdown, 1);
  const scrub = $("missionScrub");
  scrub.min = e.countdown;
  scrub.max = e.end;
  scrub.oninput = () => seek(+scrub.value);
  $("missionTitle").textContent = m.vehicle + " · " + m.title;
  $("missionSite").textContent = m.site + " · " + m.name;
  dock.hidden = false;
  seek(at);
  let first = true;
  return function frame() {
    if (first) {
      anchor = performance.now();
      first = false;
    }
    let t = read();
    if ((speed > 0 && t >= e.end) || (speed < 0 && t <= e.countdown)) {
      seek(t, 0);
      t = base;
    }
    const state = flight(m, t);
    const index = m.events.findLastIndex((row) => row[1] <= t);
    if (index !== last) {
      last = index;
      Array.from(list.children).forEach((b, i) => {
        b.classList.toggle("past", i < index);
        b.setAttribute("aria-current", i === index ? "step" : "false");
      });
      const current = list.children[index];
      list.scrollTo({
        left: current.offsetLeft - list.clientWidth * 0.31,
        behavior: "smooth",
      });
      $("previousEvent").disabled = index === 0;
      $("nextEvent").disabled = index === m.events.length - 1;
    }
    scrub.value = t;
    $("missionTime").textContent = clock(t);
    $("flightStage").textContent = state.booster
      ? "Booster recovery"
      : t < e.split
        ? "Falcon 9"
        : t >= e.deploy
          ? m.name
          : "Upper stage";
    $("flightHeight").textContent = state.altitude.toFixed(2) + " km";
    $("flightSpeed").textContent = (state.speed * 3600).toFixed(0) + " km/h";
    return state;
  };
}
