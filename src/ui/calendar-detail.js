import {
  ArrowUpRight, Bell, BellRing, CalendarDays, Check, Eclipse, MapPin,
  Orbit, Play, Radio, Rocket, Sparkles, Telescope, createElement,
} from "lucide";
import { missionDetails } from "./mission-browser.js";
import { satelliteById } from "./subjects.js";
import { countdown, day, finished, flown, inFlight, safeLink, timePending, uncertain } from "./calendar-data.mjs";
import { eventArt } from "./calendar-art.js";

export const categories = {
  launch: ["Launches", Rocket, "Launch"],
  eclipse: ["Eclipses", Eclipse, "Eclipse"],
  conjunction: ["Conjunctions", Orbit, "Conjunction"],
  meteor: ["Meteor showers", Sparkles, "Meteor shower"],
};
export const icon = shape => createElement(shape, { "aria-hidden": "true" });
export function el(tag, cls, ...children) {
  const node = document.createElement(tag);
  node.className = cls;
  node.append(...children);
  return node;
}
export function button(cls, action, ...children) {
  const node = el("button", cls, ...children);
  node.onclick = action;
  return node;
}
const date = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC", year: "numeric", month: "short", day: "numeric",
});
export const timeText = e => {
  if (timePending(e)) return "TBD";
  const text = new Date(e.time).toISOString().slice(11, 16);
  return e.precision === "Hour" ? "≈" + text : text;
};
export function dateText(e) {
  const time = timeText(e);
  return date.format(e.time) + (time === "TBD" ? " · Time TBD" : " · " + time + " UTC");
}
function coordinates(e) {
  const axis = (n, positive, negative) => Math.abs(n).toFixed(2) + "° " + (n < 0 ? negative : positive);
  return axis(e.lat, "N", "S") + ", " + axis(e.lon, "E", "W");
}
function link(url, label, cls = "") {
  const a = el("a", cls, label, icon(ArrowUpRight));
  a.href = safeLink(url);
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}

export function eventDetails(e, state, actions) {
  const now = Date.now(), launch = e.type === "launch";
  const content = el("div", "calEvent");
  content.dataset.type = e.type;
  const mission = e.missionId && missionDetails[e.missionId];
  const art = el("div", "calArt");
  if (mission) {
    const img = el("img", "");
    img.src = mission.image;
    img.alt = mission.alt;
    art.append(img);
  } else art.append(eventArt(e));
  const [, symbol, name] = categories[e.type];
  const cached = state.stale || e.cached;
  const label = launch ? e.feed ? (cached ? "Cached schedule" : "Launch Library 2") + " · " + e.status
    : e.motion + " flight" : name;
  const counter = el("strong", "calCountdown", countdown(e, now));
  if (inFlight(e) || finished(e)) counter.hidden = true;
  art.append(el("div", "calArtLabel", icon(symbol), label), counter);
  const title = el("h3", "", e.title.replace(" | ", " · "));
  const meta = el("div", "calFacts", el("div", "", icon(CalendarDays), dateText(e)));
  if (e.windowEnd > e.time && !timePending(e) && !finished(e) && !inFlight(e)) {
    const end = new Date(e.windowEnd);
    const sameDay = Math.floor(e.time / day) === Math.floor(e.windowEnd / day);
    const until = sameDay ? timeText({ time: +end }) + " UTC" : dateText({ time: +end });
    meta.firstChild.append(el("small", "", "Window closes " + until));
  }
  const hasSite = Number.isFinite(e.lat) && Number.isFinite(e.lon);
  if (e.location) {
    const site = el("span", "", e.location);
    if (hasSite && !launch) site.append(el("small", "", coordinates(e)));
    meta.append(el("div", "", icon(MapPin), site));
  }
  content.append(art, title, meta);
  if (e.previousTime && e.previousTime !== e.time) {
    content.append(el("div", "calChange", "Rescheduled from " + dateText({time: e.previousTime})));
  }
  const primary = el("div", "calActions");
  const replayable = mission && (e.missionId !== "56287" || satelliteById("56287"));
  if (mission) {
    const replay = button("calPrimary", () => actions.replay(e), icon(Play),
      e.motion === "Predicted" ? "Play scenario" : "Replay mission");
    replay.disabled = !replayable;
    if (!replayable) replay.textContent = "Waiting for satellite catalogue";
    primary.append(replay);
  }
  if (e.feed) {
    const followed = state.followed?.id === e.id;
    if ((!finished(e) && !mission) || followed) {
      const follow = button(followed ? "calActive" : "calPrimary", () => actions.follow(e),
        icon(followed ? Check : Radio), followed ? "Following" : "Follow launch");
      follow.setAttribute("aria-pressed", String(followed));
      primary.append(follow);
    }
    if (safeLink(e.videoUrl)) {
      const text = e.webcastLive && !cached ? "Watch live" : flown(e) ? "Watch replay" : "Webcast";
      primary.append(link(e.videoUrl, text, primary.childElementCount ? "" : "calPrimary"));
    }
    if (hasSite && !mission) primary.append(button("", () => actions.visit(e), icon(MapPin), "View launch site"));
  }
  if (!launch) primary.append(button("calPrimary", () => actions.visit(e), icon(Telescope), "View in sky"));
  content.append(primary);
  const description = mission?.description || e.description;
  if (description) {
    const p = el("p", "", description);
    if (description.length > 300) {
      p.textContent = description.slice(0, 290).trimEnd() + "… ";
      p.append(button("calMore", () => { p.textContent = description; }, "Read more"));
    }
    content.append(p);
  }
  if (e.update) content.append(el("p", "calUpdate", e.update));
  const note = e.feed ? (cached ? "Last known launch status. " : "") +
    (mission ? "This replay uses a reconstructed trajectory. " : "") +
    "Launch Library 2 supplies schedule and status updates. Live vehicle telemetry is unavailable."
    : mission ? (e.motion === "Predicted" ? "Estimated launch date and trajectory." : "Reconstructed trajectory.") +
      " This flight is a simulation."
    : e.type === "meteor" ? "Press Play to see simulated meteors at 1×." : "Opens a paused view from the suggested location.";
  const sources = el("div", "calNotes", note);
  if (safeLink(e.sourceUrl)) sources.append(link(e.sourceUrl, launch ? "Launch details" : e.source));
  if (safeLink(e.trajectoryUrl)) sources.append(link(e.trajectoryUrl, "Estimated trajectory"));
  if (launch && e.feed && !mission && !hasSite && !safeLink(e.videoUrl)) {
    sources.append(el("span", "", "No webcast or pad coordinates available."));
  }
  const saved = state.reminders.get(e.id);
  if (saved || ((!launch || e.feed) && !finished(e) && !uncertain(e) && !inFlight(e) && e.time > now)) {
    const lead = el("select", "");
    lead.setAttribute("aria-label", "Reminder time");
    for (const [text, ms] of [["At event time", 0], ["10 min before", 600000], ["1 hour before", 3600000], ["1 day before", day]]) {
      if (ms < e.time - now || saved?.lead === ms) lead.add(new Option(text, ms));
    }
    lead.value = String(saved?.lead ?? (e.time - now > 600000 ? 600000 : 0));
    lead.onchange = () => { if (saved) actions.remind(e, +lead.value); };
    const toggle = button(saved ? "calActive" : "", () => actions.remind(e, saved ? null : +lead.value),
      icon(saved ? BellRing : Bell), saved ? "Remove reminder" : "Remind me");
    toggle.setAttribute("aria-pressed", String(!!saved));
    content.append(el("div", "calRemind", toggle, lead,
      el("small", "", saved?.fired ? "Reminder sent." : "In-app alerts use real time. Keep SolSim open.")));
  }
  content.append(sources);
  return content;
}
