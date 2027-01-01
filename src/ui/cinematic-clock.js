import { ChevronDown, ChevronUp, FastForward, Minus, Pause, Play, Plus, Rewind, SkipBack, SkipForward, createElement } from "lucide";
import { elapsedClock, parseElapsed } from "./replay-timeline.mjs";
import { speedLabel } from "./playback.mjs";
import "../styles/cinematic-clock.css";

const $ = id => document.getElementById(id);
const icon = shape => createElement(shape, { "aria-hidden": "true" });

export function formatUtc(ms) {
  return new Date(ms).toISOString().slice(0, -1).replace("T", " ");
}

// A time without a date stays on the reference UTC day, even around
// midnight in the browser's local time zone. Preserve ISO extended years.
export function parseUtc(text, referenceMs) {
  const match = /^(?:((?:\d{4}|[+-]\d{6})-\d\d-\d\d)[ T])?(\d\d:\d\d)(?::(\d\d)(?:\.(\d{1,3}))?)?(?:\s*(?:Z|UTC))?$/i.exec(text.trim());
  if (!match || (!match[1] && !Number.isFinite(referenceMs))) return NaN;
  const [, date = formatUtc(referenceMs).split(" ")[0], hm, seconds = "00", fraction = ""] = match;
  const value = date + "T" + hm + ":" + seconds + "." + fraction.padEnd(3, "0") + "Z";
  const ms = Date.parse(value);
  // Date.parse can silently advance impossible dates such as 31 February.
  return Number.isFinite(ms) && new Date(ms).toISOString() === value ? ms : NaN;
}

export function setupCinematicClock(dialog, getTime, onChange) {
  const bar = document.createElement("form");
  bar.id = "cinematicClock";
  bar.className = "glass";
  bar.hidden = bar.noValidate = true;
  bar.setAttribute("aria-label", "Cinematic start time");
  bar.innerHTML = `
    <div class="clockHeading">
      <strong>Start time</strong>
      <span id="cinematicStage"></span>
      <span id="cinematicClockRate"></span>
      <button id="foldCinematicClock" type="button" aria-controls="cinematicClockBody"></button>
    </div>
    <div id="cinematicClockBody">
      <div class="clockFields">
        <label>UTC<input id="cinematicUtc" type="text" autocomplete="off" spellcheck="false"
          title="Set the UTC date and time, or enter a time on this UTC day. Press Enter to apply."></label>
        <label>Mission<input id="cinematicElapsed" type="text" autocomplete="off" spellcheck="false"
          title="Enter mission hours, minutes and seconds or signed seconds from launch. Press Enter to apply."></label>
      </div>
      <button type="submit" title="Set the start time" hidden>Set start time</button>
      <div class="clockTransport">
        <button type="button" id="cinematicPrevStage" aria-label="Previous mission stage"></button>
        <button type="button" id="cinematicRewind" aria-label="Rewind at 5×" title="Rewind continuously at 5×"></button>
        <button type="button" id="cinematicClockPlay"></button>
        <button type="button" id="cinematicFastForward" aria-label="Fast forward at 5×" title="Fast forward continuously at 5×"></button>
        <button type="button" id="cinematicNextStage" aria-label="Next mission stage"></button>
        <button type="button" id="cinematicBack" aria-label="Step back"></button>
        <label>Step
          <select id="cinematicStep" aria-label="Time step" title="Choose how far to step with − and +">
            <option value="30">30 s</option><option value="60">1 min</option>
            <option value="300">5 min</option><option value="600">10 min</option>
          </select>
        </label>
        <button type="button" id="cinematicForward" aria-label="Step forward"></button>
      </div>
    </div>`;
  dialog.append(bar);
  const utc = $("cinematicUtc"), elapsed = $("cinematicElapsed"), stage = $("cinematicStage");
  const play = $("cinematicClockPlay"), step = $("cinematicStep"), rate = $("cinematicRate");
  const back = $("cinematicBack"), forward = $("cinematicForward");
  const rewind = $("cinematicRewind"), fastForward = $("cinematicFastForward");
  const previous = $("cinematicPrevStage"), next = $("cinematicNextStage");
  const fold = $("foldCinematicClock"), body = $("cinematicClockBody");
  previous.append(icon(SkipBack));
  next.append(icon(SkipForward));
  rewind.append(icon(Rewind));
  fastForward.append(icon(FastForward));
  back.append(icon(Minus));
  forward.append(icon(Plus));
  for (const option of step.options) option.title = "Jump " + option.text + " in either direction";
  let clock, events, playing = false, request, position, last, editing, override = 0;

  function showPlay() {
    play.replaceChildren(icon(playing ? Pause : Play));
    play.ariaLabel = playing ? "Pause start time" : "Play start time";
    rewind.ariaPressed = String(override < 0);
    fastForward.ariaPressed = String(override > 0);
  }
  // The shared tooltip temporarily removes title. Rewriting it (or disabled)
  // on every animation frame would dismiss the hint while the clock runs.
  const titles = new Map();
  function control(button, disabled, title) {
    if (button.disabled !== disabled) button.disabled = disabled;
    if (titles.get(button) !== title) {
      titles.set(button, title);
      button.title = title;
    }
  }
  function update() {
    if (!clock) return;
    const time = getTime(), speed = rate.valueAsNumber;
    const { mission, bounds } = clock;
    const stamp = formatUtc(time);
    if (editing !== utc) utc.value = stamp;
    if (mission && editing !== elapsed) elapsed.value = elapsedClock((time - mission.start) / 1000);
    const active = events.findLast(event => event.time <= time);
    const caption = body.hidden ? stamp + " UTC" : active?.name ?? (mission ? "Before first stage" : "");
    if (stage.textContent !== caption) stage.textContent = stage.title = caption;
    const earlier = events.findLast(event => event.time < time);
    const later = events.find(event => event.time > time);
    for (const [button, event] of [[previous, earlier], [next, later]])
      control(button, !event, button.ariaLabel + (event ? " · " + event.name + " · " + event.label : ""));
    const span = step.selectedOptions[0].text;
    control(back, time <= bounds.start, "Step back " + span);
    control(forward, time >= bounds.end, "Step forward " + span);
    control(rewind, back.disabled || !speed);
    control(fastForward, forward.disabled || !speed);
    const pace = playing ? speedLabel(override || speed) : "";
    if ($("cinematicClockRate").textContent !== pace) $("cinematicClockRate").textContent = pace;
    const limit = speed < 0 ? back.disabled : forward.disabled;
    const title = playing ? "Pause here and use this start time"
      : !speed ? "Set a nonzero simulation speed to play"
      : limit ? "Reached the end in this direction"
      : "Advance the start time at " + speedLabel(speed);
    control(play, !playing && (!speed || limit), title);
  }

  function stop() {
    cancelAnimationFrame(request);
    playing = false;
    override = 0;
    showPlay();
  }
  function pause(refresh = true) {
    if (!playing) return;
    stop();
    if (refresh) onChange(getTime(), false);
    update();
  }
  function seek(time) {
    if (playing) stop();
    const { start, end } = clock.bounds;
    onChange(Math.max(start, Math.min(end, Math.round(time))), false);
    update();
  }
  // Accumulate fractional milliseconds so slow speeds work independently
  // of frame rate. Only the instant sent to the editor is quantised.
  function tick(now) {
    if (!rate.valueAsNumber) return pause();
    const speed = override || rate.valueAsNumber;
    position += Math.max(0, now - last) * speed;
    last = now;
    const time = Math.round(position);
    if (speed < 0 ? time <= clock.bounds.start : time >= clock.bounds.end) return seek(time);
    if (time !== getTime()) {
      onChange(time, true);
      update();
    }
    if (playing) request = requestAnimationFrame(tick);
  }
  function run(speed) {
    if (!clock) return;
    if (playing && (!speed || speed === override)) return pause();
    update();
    if ((speed < 0 ? rewind : speed > 0 ? fastForward : play).disabled) return;
    cancelAnimationFrame(request);
    override = speed;
    position = getTime();
    last = performance.now();
    playing = true;
    showPlay();
    onChange(position, true);
    update();
    request = requestAnimationFrame(tick);
  }
  const toggle = () => run(0);
  play.onclick = toggle;
  rewind.onclick = () => run(-5);
  fastForward.onclick = () => run(5);
  rate.addEventListener("input", () => {
    if (!rate.valueAsNumber) pause();
    update();
  });
  step.onchange = update;
  back.onclick = () => seek(getTime() - step.value * 1000);
  forward.onclick = () => seek(getTime() + step.value * 1000);
  previous.onclick = () => seek(events.findLast(event => event.time < getTime()).time);
  next.onclick = () => seek(events.find(event => event.time > getTime()).time);

  function commit(input) {
    if (!clock) return;
    const time = input === utc ? parseUtc(input.value, getTime())
      : clock.mission.start + parseElapsed(input.value) * 1000;
    if (!Number.isFinite(time)) {
      if (document.activeElement === input) {
        input.setCustomValidity(input === utc ? "Use YYYY-MM-DD HH:MM:SS.sss or HH:MM:SS."
          : "Use hours:minutes:seconds or signed seconds, for example 00:01:15 or −5.");
        return input.reportValidity();
      }
      // Leaving an invalid field discards its draft. A subsequent step or
      // stage jump should always show the actual start time in both fields.
      input.setCustomValidity("");
      editing = null;
      return update();
    }
    editing = null;
    seek(time);
  }
  for (const input of [utc, elapsed]) {
    input.onfocus = () => {
      pause();
      input.select();
    };
    input.oninput = () => {
      editing = input;
      input.setCustomValidity("");
    };
    input.onblur = () => { if (editing === input) commit(input); };
  }
  bar.onsubmit = event => {
    event.preventDefault();
    if (editing) commit(editing);
    if (!editing) document.activeElement.blur();
  };

  function collapse(hidden) {
    body.hidden = hidden;
    fold.ariaExpanded = String(!hidden);
    fold.ariaLabel = fold.title = hidden ? "Show start time controls" : "Hide start time controls";
    fold.replaceChildren(icon(hidden ? ChevronUp : ChevronDown));
    update();
  }
  fold.onclick = () => collapse(!body.hidden);
  return {
    open(capture) {
      clock = capture;
      editing = null;
      stop();
      const { mission, bounds } = clock;
      events = (mission?.events ?? []).map(([, t, name]) => ({
        time: mission.start + Math.round(t * 1000), name, label: elapsedClock(t),
      })).filter(event => event.time >= bounds.start && event.time <= bounds.end);
      elapsed.parentElement.hidden = previous.hidden = next.hidden = !mission;
      utc.setCustomValidity("");
      elapsed.setCustomValidity("");
      bar.hidden = false;
      collapse(false);
    },
    update, toggle, pause,
    close() {
      stop();
      clock = null;
      bar.hidden = true;
    },
    get playing() { return playing; },
  };
}
