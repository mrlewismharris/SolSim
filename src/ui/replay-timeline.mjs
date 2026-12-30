import { soyuz5Planned } from "../spacecraft/soyuz-events.mjs";
import { clock, missions } from "../spacecraft/missions.js";

// Starlink payloads can continue on catalogue orbits after the replay.
const limits = new Map([...missions, soyuz5Planned].filter(m => !m.payloads).map(mission => [mission.id, {
  start: mission.start + mission.events[0][1] * 1000,
  end: mission.start + mission.events.at(-1)[1] * 1000,
}]));
export const replayBounds = mission => limits.get(mission?.id) ?? null;

// Allow both signed seconds and the elapsed-time display, including its
// typographic minus sign. Hours can run into the thousands before liftoff.
export function parseElapsed(text) {
  const match = /^T?([+−-]?)(?:(\d+):([0-5]\d):([0-5]\d)|([0-9]+))(\.\d{1,3})?$/i.exec(text.trim());
  if (!match) return NaN;
  const [, sign, h, m, s, seconds, fraction = ""] = match;
  // Parse the decimal once. Adding 1:00 and 56.71 in floating point
  // otherwise places a seek just after the requested event.
  const value = Number((seconds ?? String(h * 3600 + m * 60 + Number(s))) + fraction);
  return sign === "-" || sign === "−" ? -value : value;
}

function preciseTime(t, digits) {
  const whole = clock(Math.abs(t)).replace("+", t < 0 ? "−" : "+");
  const ms = Math.round(Math.abs(t) * 1000) % 1000;
  return whole + "." + String(ms).padStart(3, "0").slice(0, digits);
}

// Keep the running clock legible, but retain the exact instant the viewer
// paused on. In particular −0.100 seconds is still before range zero.
export function elapsedClock(t) {
  const seconds = Math.round(t * 1000) / 1000;
  return Number.isInteger(seconds) ? clock(seconds) : preciseTime(seconds, 3).replace(/0+$/, "");
}

export function eventClock(events, i) {
  const t = events[i][1];
  const adjacent = [events[i - 1], events[i + 1]];
  if (Math.round(t * 1000) % 10 === 0 && adjacent.some(row => row && Math.floor(row[1]) === Math.floor(t)))
    return preciseTime(t, 2);
  return elapsedClock(t);
}

export function setupSeek(form, min, max, elapsed, seek) {
  form.innerHTML = `
    <label for="seekTime">Go to mission time</label>
    <input id="seekTime" required autofocus aria-describedby="seekRange" autocomplete="off" spellcheck="false">
    <small id="seekRange">Enter hours:minutes:seconds or seconds<br>${clock(min)} – ${clock(max)}</small>
    <div><button type="button">Cancel</button> <button type="submit">Go</button></div>`;
  const field = form.querySelector("input");
  form.onbeforetoggle = event => {
    if (event.newState !== "open") return;
    field.value = elapsedClock(elapsed());
    field.setCustomValidity("");
  };
  field.onfocus = () => field.select();
  field.oninput = () => field.setCustomValidity("");
  form.onkeydown = event => {
    if (event.key === "Escape") event.stopPropagation();
  };
  form.querySelector("button").onclick = () => form.hidePopover();
  form.onsubmit = event => {
    event.preventDefault();
    const t = parseElapsed(field.value);
    if (!(t >= min && t <= max)) {
      field.setCustomValidity(Number.isFinite(t)
        ? `Choose a time between ${clock(min)} and ${clock(max)}.`
        : "Use hours:minutes:seconds or seconds, for example 102:46:03 or −5.");
      field.reportValidity();
      return;
    }
    form.hidePopover();
    seek(t);
  };
}

export function setupScrubber(scrub, hint, e, elapsed, seek) {
  const finite = e.catalogue === undefined;
  const end = e.catalogue ?? e.end;
  scrub.step = "0.001";
  // Don't rescale under a moving pointer. On Apollo, crossing the
  // countdown boundary can otherwise move a drag by several days.
  let dragging = false;
  scrub.onpointerdown = event => { dragging = event.button === 0; };
  scrub.onpointerup = scrub.onpointercancel = scrub.onlostpointercapture = () => { dragging = false; };
  scrub.oninput = () => seek(+scrub.value);
  scrub.onfocus = () => {
    hint.textContent = scrub.title;
    hint.hidden = !scrub.matches(":focus-visible");
  };
  scrub.onblur = () => { hint.hidden = true; dragging = false; };
  scrub.onkeydown = event => {
    if (event.metaKey || event.altKey || event.ctrlKey) return;
    let t;
    const step = event.shiftKey ? 10 : finite ? 1 : 0.1;
    switch (event.key) {
      case "ArrowUp": case "ArrowRight": t = elapsed() + step; break;
      case "ArrowDown": case "ArrowLeft": t = elapsed() - step; break;
      case "PageUp": t = elapsed() + 60; break;
      case "PageDown": t = elapsed() - 60; break;
      case "Home": t = e.pad; break;
      case "End": t = end; break;
      default: return;
    }
    event.preventDefault();
    seek(Math.min(end, Math.max(e.pad, t)));
  };
  // Keep fine launch scrubbing without spending most of the track on
  // Apollo's 57 days on the pad or the Starlink catalogue orbits.
  let start, stop;
  return (t, time) => {
    let min = e.terminal === undefined || t < e.terminal ? e.pad : t < -120 ? e.terminal : -120;
    let max = t > e.end ? end : e.end;
    // An entire season would give the launch less than a pixel. Overlap
    // adjacent windows so the thumb can cross a boundary in either direction.
    if (e.silent !== undefined) {
      if (t < -120) max = e.deploy + 60;
      else if (t < e.deploy + 45) [min, max] = [-180, e.deploy + 60];
      else if (t < e.return) [min, max] = [e.deploy, e.return + 120];
      else if (t >= e.entry) min = e.entry - 60;
    }
    if (!dragging && (start !== min || stop !== max)) {
      scrub.min = start = min;
      scrub.max = stop = max;
      scrub.title = `${clock(min)} – ${clock(max)} · Arrows ±${finite ? 1 : 0.1} s · Shift ±10 s · Page Up / Down ±1 min · Home / End for full replay`;
      if (document.activeElement === scrub) hint.textContent = scrub.title;
    }
    scrub.value = t;
    if (scrub.getAttribute("aria-valuetext") !== time) scrub.setAttribute("aria-valuetext", time);
  };
}

function destination(button, action, events, i) {
  const row = events[i];
  button.disabled = !row;
  button.title = row ? `${action} · ${row[2]} · ${eventClock(events, i)}` : action;
  button.setAttribute("aria-label", button.title);
}

export function setupEvents(list, hint, mission, jump) {
  const { events, start, motion } = mission;
  const prev = document.getElementById("previousEvent");
  const next = document.getElementById("nextEvent");
  let active, tabStop, tapTimer;
  const focusable = button => {
    if (tabStop) tabStop.tabIndex = -1;
    tabStop = button;
    button.tabIndex = 0;
  };
  function revealActive(behavior) {
    const horizontal = list.getAttribute("aria-orientation") === "horizontal";
    list.scrollTo({
      left: horizontal ? active.offsetLeft - list.clientWidth * 0.31 : 0,
      top: horizontal ? 0 : active.offsetTop - list.clientHeight * 0.31,
      behavior,
    });
  }
  list.replaceChildren();
  hint.hidden = true;
  for (const [i, [key, t, label, source = motion]] of events.entries()) {
    const b = document.createElement("button");
    b.dataset.event = key;
    b.tabIndex = -1;
    const time = document.createElement("time");
    time.dateTime = new Date(start + Math.round(t * 1000)).toISOString();
    const utc = time.dateTime.replace("T", " ").replace("Z", " UTC");
    b.title = source + " event time · " + utc;
    time.textContent = eventClock(events, i);
    const badge = document.createElement("small");
    badge.textContent = badge.dataset.source = source;
    time.append(badge);
    b.append(time, label);
    b.onfocus = () => {
      focusable(b);
      hint.textContent = utc + " · Arrows browse · Enter jumps · Tab leaves events";
      hint.hidden = false;
    };
    b.onblur = event => {
      clearTimeout(tapTimer);
      hint.hidden = true;
      if (!list.contains(event.relatedTarget) && active) {
        focusable(active);
        // Browsing with Home / End may have scrolled thousands of pixels
        // away from the selected event. Return to it when leaving the list.
        if (active !== b) revealActive("instant");
      }
    };
    b.onkeydown = event => {
      if (event.metaKey || event.altKey || event.ctrlKey) return;
      let target;
      switch (event.key) {
        case "ArrowUp": case "ArrowLeft": target = i - 1; break;
        case "ArrowDown": case "ArrowRight": target = i + 1; break;
        case "Home": target = 0; break;
        case "End": target = events.length - 1; break;
        default: return;
      }
      event.preventDefault();
      list.children[target]?.focus();
    };
    b.onclick = event => {
      b.focus({ preventScroll: true });
      if (event.detail) {
        // Show the timestamp on tap without leaving keyboard help over the scene.
        hint.textContent = utc;
        hint.hidden = false;
        clearTimeout(tapTimer);
        tapTimer = setTimeout(() => { hint.hidden = true; }, 4000);
      }
      jump(i);
    };
    list.append(b);
  }
  return (index, horizontal) => {
    list.setAttribute("aria-orientation", horizontal ? "horizontal" : "vertical");
    Array.from(list.children).forEach((b, i) => {
      b.classList.toggle("past", i < index);
      b.setAttribute("aria-current", i === index ? "step" : "false");
    });
    destination(prev, "Previous event", events, index - 1);
    destination(next, "Next event", events, index + 1);
    active = list.children[Math.max(0, index)];
    // Playback can cross an event while the user is browsing elsewhere.
    // Preserve their keyboard focus and scroll position until they leave.
    if (list.contains(document.activeElement) && active !== document.activeElement &&
        document.activeElement.matches(":focus-visible")) return;
    focusable(active);
    revealActive(mission.payloads && !matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "smooth" : "instant");
  };
}
