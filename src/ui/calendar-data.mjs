export const day = 86400000;
const start = Date.UTC(1900, 0, 1), end = Date.UTC(2300, 0, 1);

export function safeLink(url) {
  try {
    const link = new URL(url);
    if (link.protocol === "https:" && !link.username && !link.password) return link.href;
  } catch { /* Optional coverage link. */ }
}

// Never assign a simulation to a real launch just because the names are similar.
// A predicted scenario has no confirmed launch time and stays separate.
export function launchEvents(rows, missions, prior = []) {
  const events = [];
  const matched = new Set();
  for (const row of rows) {
    if (!row?.id || typeof row.title !== "string" || !row.title || !Number.isFinite(row.time) || row.time < start || row.time >= end) continue;
    const mission = missions.find(m => m.motion === "Reconstructed" &&
      Math.abs(m.start - row.time) < 60000 &&
      (row.title.includes(m.title) || (m.id === "starlink313" && /flight 16|31-3/i.test(row.title))));
    if (mission) matched.add(mission.id);
    const id = "launch:" + row.id;
    const previous = prior.find(e => e.id === id);
    events.push({
      ...row, id, type: "launch", feed: true, missionId: mission?.id,
      motion: mission?.motion, status: row.status || "Scheduled",
      previousTime: previous && previous.time !== row.time
        ? previous.time : row.previousTime || previous?.previousTime,
    });
  }
  for (const m of missions) {
    if (matched.has(m.id)) continue;
    events.push({
      id: "mission:" + m.id, type: "launch", time: m.start,
      title: m.title, missionId: m.id, motion: m.motion,
      location: m.site, status: m.motion === "Predicted" ? "Scenario" : "Replay",
      vehicle: m.vehicle,
    });
  }
  return events;
}

export const flown = e => /^(Success|Failure|Partial Failure|Deployed)$/i.test(e.status);
export const finished = e => flown(e) || /^(Cancelled|Canceled|Scrubbed)$/i.test(e.status);
export const inFlight = e => e.status === "In Flight";
export const timePending = e => ["Day", "Morning", "Afternoon"].includes(e.precision);
export const uncertain = e => timePending(e) || /^(Hold|TBD)$/i.test(e.status);
export function upcoming(e, now) {
  if (e.type !== "launch") return e.time >= now;
  if (!e.feed || finished(e)) return false;
  return inFlight(e) || (e.windowEnd ?? e.time) > now - day;
}

const digits = n => String(n).padStart(2, "0");
export function countdown(e, now) {
  if (e.type === "launch") {
    if (!e.feed) return "";
    if (finished(e)) return e.status;
    if (e.status === "Hold") return "On hold";
    if (inFlight(e)) return "In flight";
    if (uncertain(e)) return "Time unconfirmed";
    if (e.time <= now) return "Awaiting update";
  }
  const seconds = Math.ceil((e.time - now) / 1000);
  if (seconds <= 0) return "";
  const days = Math.floor(seconds / 86400);
  const clock = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
  return (e.type === "launch" ? "T− " : "") + (days ? days + "d " : "") + clock.map(digits).join(":");
}

// Saved reminders use real UTC, independent of SolSim's playback clock.
// A new target time re-arms a reminder that already fired for an earlier slot.
export function updateReminders(reminders, events, now, notify, refreshing = false) {
  let changed = false;
  for (const [id, saved] of reminders) {
    // A saved liftoff may have been postponed while the tab was closed.
    if (saved.event.feed && refreshing) continue;
    const event = events.find(e => e.id === id) ?? saved.event;
    const moved = saved.event.time !== event.time;
    const statusChanged = saved.event.status !== event.status;
    if (moved || statusChanged || saved.event.precision !== event.precision) {
      if (moved) saved.fired = false;
      saved.event = event;
      notify(event, moved || !statusChanged ? "Schedule changed" : event.status);
      changed = true;
    }
    const done = finished(event) || inFlight(event);
    const expired = done || event.time < now - 60000;
    if (!expired && !uncertain(event) && !saved.fired && now >= event.time - saved.lead) {
      saved.fired = true;
      notify(event, "Reminder");
      changed = true;
    }
    if (done || (expired && !uncertain(event)) || event.time < now - day) {
      reminders.delete(id);
      changed = true;
    }
  }
  return changed;
}
