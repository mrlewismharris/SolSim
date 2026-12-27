import { Bell, CalendarDays, ChevronLeft, ChevronRight, Radio, RefreshCw, X } from "lucide";
import { missions } from "../spacecraft/missions.js";
import { astronomicalEvents } from "./astronomical-events.mjs";
import { countdown, day, finished, flown, launchEvents, safeLink, upcoming, updateReminders } from "./calendar-data.mjs";
import { button, categories, dateText, el, eventDetails, icon, timeText } from "./calendar-detail.js";
import "../styles/calendar.css";

const $ = id => document.getElementById(id);
const storage = "solsim-calendar-v1";
const shortMonth = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });
const monthName = new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" });
const dateOf = ms => new Date(ms).toISOString().slice(0, 10);
const byTime = (a, b) => a.time - b.time;

export function setupCalendar(visit, replay) {
  const dialog = $("calendarDialog"), grid = $("calendarGrid"), list = $("calendarEvents");
  const detail = $("calendarDetail"), filters = $("calendarFilters"), alerts = $("calendarAlerts");
  const months = new Map();
  const notifications = new Map();
  const state = { reminders: new Map(), followed: null, stale: true };
  let view = "upcoming", filter = "all", selected, selectedDay, month;
  let launches = launchEvents([], missions), updated, loading = false, nextRefresh = 0;
  let messageTimer, explicitSelection = false;
  const today = new Date();
  month = Date.UTC(today.getUTCFullYear(), today.getUTCMonth());

  try {
    const saved = JSON.parse(localStorage.getItem(storage));
    if (saved?.followed?.feed && Number.isFinite(saved.followed.time)) state.followed = saved.followed;
    for (const item of saved?.reminders ?? []) {
      if (item.event?.id && categories[item.event.type] && Number.isFinite(item.event.time))
        state.reminders.set(item.event.id, item);
    }
  } catch { /* Local storage may be unavailable. */ }

  function persist() {
    try {
      localStorage.setItem(storage, JSON.stringify({
        followed: state.followed, reminders: [...state.reminders.values()],
      }));
    } catch { message("Calendar alerts will last until this tab closes."); }
  }
  function message(text) {
    const note = $("calendarMessage");
    note.textContent = text;
    note.hidden = false;
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => { note.hidden = true; }, 4500);
  }
  function notify(event, text) {
    notifications.set(event.id, { event, text });
    if (dialog.open) message(text + " · " + event.title + " · " + dateText(event));
    else drawAlerts();
  }
  // Keep a saved launch accessible after a restart or if it falls out of
  // the rolling feed. Only the latest response can confirm its status.
  function current(event) {
    if (!event.feed) return event;
    return launches.find(e => e.id === event.id) ?? { ...event, cached: true };
  }
  function drawAlerts() {
    alerts.replaceChildren();
    function card(e, label, dismiss, follow) {
      const info = el("span", "", label, el("strong", "", e.title));
      const openEvent = button("calAlertOpen", () => {
        notifications.delete(e.id);
        open(current(e));
      }, icon(follow ? Radio : Bell), info);
      const close = button("calIcon", dismiss, icon(X));
      close.setAttribute("aria-label", follow ? "Stop following launch" : "Dismiss reminder");
      alerts.append(el("div", "calAlert", openEvent, close));
    }
    for (const { event, text } of notifications.values()) {
      card(event, text + " · " + dateText(event), () => { notifications.delete(event.id); drawAlerts(); });
    }
    if (state.followed) {
      const e = current(state.followed);
      const timer = el("span", "calFollowTime", countdown(e, Date.now()));
      const label = el("span", "", state.stale || e.cached ? "Cached · " : "Launch · ", timer);
      card(e, label, () => actions.follow(e), true);
    }
  }
  const actions = {
    replay(e) {
      if (replay(e.missionId)) dialog.close();
      else message("The satellite catalogue is still loading.");
    },
    visit(e) {
      if (visit(e)) dialog.close();
      else message("Viewing coordinates are unavailable for this event.");
    },
    follow(e) {
      state.followed = state.followed?.id === e.id ? null : e;
      persist();
      drawAlerts();
      if (dialog.open) {
        explicitSelection = true;
        render();
        message(state.followed ? "Following this launch outside Calendar." : "Stopped following this launch.");
      }
    },
    remind(event, lead) {
      if (lead == null) {
        state.reminders.delete(event.id);
        notifications.delete(event.id);
      } else {
        if (event.time <= Date.now()) {
          showDetails();
          return message("This event has already started.");
        }
        explicitSelection = true;
        state.reminders.set(event.id, { event, lead, fired: false });
      }
      render();
      message(lead == null ? "Reminder removed." : "Reminder saved. Keep SolSim open to see the alert.");
      persist();
    },
  };

  function skyEvents(start) {
    if (!months.has(start)) {
      const date = new Date(start);
      if (months.size >= 24) months.delete(months.keys().next().value);
      months.set(start, astronomicalEvents(date.getUTCFullYear(), date.getUTCMonth() + 1));
    }
    return months.get(start);
  }
  function next(start, delta) {
    const d = new Date(start);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + delta);
  }
  function events() {
    const now = Date.now();
    if (view === "reminders") return [...state.reminders.values()].map(r => current(r.event)).sort(byTime);
    if (view === "replays") {
      return launches.filter(e => e.missionId || (flown(e) && safeLink(e.videoUrl)))
        .sort((a, b) => Number(!!b.missionId) - Number(!!a.missionId) || b.time - a.time);
    }
    let rows;
    if (view === "month") {
      rows = launches.filter(e => e.time >= month && e.time < next(month, 1)).concat(skyEvents(month));
      if (explicitSelection && selected?.feed && !launches.some(e => e.id === selected.id))
        rows.push(current(selected));
    } else {
      const until = now + (filter === "all" ? 90 : 365) * day;
      rows = launches.filter(e => upcoming(e, now));
      const d = new Date(now);
      for (let start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth()); filter !== "launch" && start <= until; start = next(start, 1)) {
        rows.push(...skyEvents(start).filter(e => e.time >= now && e.time < until));
      }
    }
    return rows.filter(e => filter === "all" || e.type === filter).sort(byTime);
  }

  function changeView(mode) {
    view = mode;
    filter = "all";
    selectedDay = null;
    render(true);
  }
  function setMonth(value) {
    month = Math.max(Date.UTC(1900, 0), Math.min(Date.UTC(2299, 11), value));
    selectedDay = null;
    render(true);
  }
  function drawMonth(rows) {
    const d = new Date(month), today = dateOf(Date.now());
    $("calMonth").value = d.getUTCMonth();
    $("calYear").value = d.getUTCFullYear();
    $("prevMonth").disabled = month === Date.UTC(1900, 0);
    $("nextMonth").disabled = month === Date.UTC(2299, 11);
    grid.replaceChildren();
    for (const name of ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]) grid.append(el("span", "", name));
    for (let time = month; time < next(month, 1); time += day) {
      const key = dateOf(time);
      const daily = rows.filter(e => dateOf(e.time) === key);
      const dots = el("div", "calDots");
      for (const type of new Set(daily.map(e => e.type))) {
        const dot = el("i", "");
        dot.dataset.type = type;
        dots.append(dot);
      }
      const cell = button("", () => {
        selectedDay = selectedDay === key ? null : key;
        render(true);
        grid.querySelector('[data-date="' + key + '"]').focus({ preventScroll: true });
      }, String(new Date(time).getUTCDate()), dots);
      cell.dataset.date = key;
      if (time === month) cell.style.gridColumnStart = (d.getUTCDay() + 6) % 7 + 1;
      if (key === today) cell.setAttribute("aria-current", "date");
      cell.setAttribute("aria-label", key + " · " + daily.length + " events");
      cell.setAttribute("aria-pressed", String(selectedDay === key));
      grid.append(cell);
    }
  }
  for (let i = 0; i < 12; i++) $("calMonth").add(new Option(monthName.format(Date.UTC(2000, i)), i));
  $("calMonth").onchange = () => setMonth(Date.UTC(new Date(month).getUTCFullYear(), +$("calMonth").value));
  $("calYear").onchange = () => {
    const year = $("calYear").valueAsNumber;
    if (Number.isInteger(year) && year >= 1900 && year <= 2299) setMonth(Date.UTC(year, new Date(month).getUTCMonth()));
    else $("calYear").value = new Date(month).getUTCFullYear();
  };
  $("calYear").onkeydown = ev => { if (ev.key === "Enter") ev.target.blur(); };
  $("prevMonth").append(icon(ChevronLeft));
  $("nextMonth").append(icon(ChevronRight));
  $("prevMonth").onclick = () => setMonth(next(month, -1));
  $("nextMonth").onclick = () => setMonth(next(month, 1));
  $("calToday").onclick = () => {
    const d = new Date();
    month = Date.UTC(d.getUTCFullYear(), d.getUTCMonth());
    selectedDay = dateOf(+d);
    render(true);
  };
  $("clearDay").onclick = () => setMonth(month);
  for (const control of dialog.querySelectorAll("[data-view]")) control.onclick = () => changeView(control.dataset.view);
  for (const [type, [name, shape]] of Object.entries({ all: ["All events"], ...categories })) {
    const control = button("", () => {
      filter = type;
      selectedDay = null;
      render(true);
    }, name);
    if (shape) control.prepend(icon(shape));
    control.dataset.type = type;
    filters.append(control);
  }

  function showDetails() {
    if (selected) detail.replaceChildren(eventDetails(selected, state, actions));
    else detail.replaceChildren();
    for (const option of list.querySelectorAll("[data-event]"))
      option.setAttribute("aria-pressed", String(option.dataset.event === selected?.id));
  }
  function emptyState() {
    const reminders = view === "reminders";
    const text = reminders ? "Choose Remind me on a future event to save it here."
      : view === "month" ? "No matching events. Try another date or event type."
      : filter === "launch" ? "No upcoming launches in the available schedule."
      : "No matching events in this period.";
    const empty = el("div", "calEmpty", icon(reminders ? Bell : CalendarDays),
      el("strong", "", reminders ? "No reminders yet" : "No events"), el("p", "", text));
    empty.append(button("", () => changeView("upcoming"), "Browse upcoming events", icon(ChevronRight)));
    return empty;
  }
  function entry(e) {
    const [, shape, name] = categories[e.type];
    const date = new Date(e.time);
    const stamp = el("span", "calStamp", shortMonth.format(date), el("b", "", String(date.getUTCDate())));
    const subtitle = e.type === "launch" ? (e.missionId ? e.motion : e.status) : name;
    const line = el("span", "calRowInfo", el("strong", "", e.title.replace(" | ", " · ")),
      el("small", "", view === "replays" ? date.getUTCFullYear() + " · " : "", timeText(e), " · ", subtitle));
    const row = button("calRow", () => {
      selected = e;
      explicitSelection = true;
      showDetails();
      dialog.classList.add("calReading");
      detail.scrollTop = 0;
      if ($("backToEvents").offsetWidth) $("backToEvents").focus({preventScroll:true});
    }, stamp, el("span", "calSymbol", icon(shape)), line);
    if (state.reminders.has(e.id)) row.append(icon(Bell));
    else if (state.followed?.id === e.id) row.append(icon(Radio));
    else if (e.previousTime && e.time !== e.previousTime) row.append(el("small", "calMoved", "Moved"));
    else row.append(icon(ChevronRight));
    row.dataset.type = e.type;
    row.dataset.event = e.id;
    return row;
  }
  function render(reset = false) {
    if (reset) {
      explicitSelection = false;
      selected = null;
      dialog.classList.remove("calReading");
      detail.scrollTop = list.scrollTop = 0;
    }
    for (const control of dialog.querySelectorAll("[data-view]"))
      control.setAttribute("aria-pressed", String(view === control.dataset.view));
    filters.hidden = view === "replays" || view === "reminders";
    for (const control of filters.children) control.setAttribute("aria-pressed", String(filter === control.dataset.type));
    $("calendarMonth").hidden = view !== "month";
    $("clearDay").hidden = !selectedDay;
    $("reminderCount").hidden = !state.reminders.size;
    $("reminderCount").textContent = state.reminders.size;
    let rows = events();
    if (view === "month") {
      drawMonth(rows);
      if (selectedDay) rows = rows.filter(e => dateOf(e.time) === selectedDay);
    }
    const label = {
      upcoming: filter === "all" ? "Upcoming events" : filter === "launch" ? "Launch schedule" : "Next 365 days",
      replays: "Simulations & recordings", reminders: "Saved reminders",
      month: selectedDay || monthName.format(month),
    }[view];
    $("calendarRange").textContent = label + " · " + rows.length;
    selected = rows.find(e => e.id === selected?.id) ?? rows[0];
    list.replaceChildren(...rows.map(entry));
    dialog.classList.toggle("calBlank", !rows.length && view !== "month");
    showDetails();
    if (!rows.length) {
      dialog.classList.remove("calReading");
      if (view === "month") {
        list.append(el("p", "calMissing", "No matching events. Try another date or event type."));
        detail.append(emptyState());
      } else list.append(emptyState());
    }
    if (reset || !explicitSelection) list.scrollTop = 0;
  }

  function feedLabel() {
    const label = $("calendarFeed");
    label.dataset.stale = String(state.stale);
    label.textContent = loading ? "Checking launch schedule…"
      : updated ? (state.stale ? "Cached launches · " : "Launch Library 2 · ") + dateText({time: updated})
      : "Launch feed offline · Simulations available";
    $("refreshLaunches").disabled = loading;
  }
  async function loadLaunches() {
    if (loading) return;
    loading = true;
    feedLabel();
    try {
      const response = await fetch("/api/launches", { cache: "no-store", signal: AbortSignal.timeout(12000) });
      if (!response.ok) throw Error(response.status);
      const data = await response.json();
      if (!Array.isArray(data.launches)) throw Error("Missing launch feed");
      nextRefresh = Math.max(Date.now() + 30000, data.next || Date.now() + 300000);
      state.stale = !!data.stale || !data.updated;
      if (data.updated) {
        launches = launchEvents(data.launches, missions, launches);
        updated = data.updated;
        if (explicitSelection && selected?.feed) {
          const event = current(selected);
          // Follow a selected launch across a UTC day change or into its replay.
          if ((view === "month" && event.time !== selected.time) ||
              (view === "upcoming" && finished(event) && state.followed?.id === event.id)) {
            view = "month";
            const date = new Date(event.time);
            month = Date.UTC(date.getUTCFullYear(), date.getUTCMonth());
            selectedDay = dateOf(event.time);
          }
        }
        const old = state.followed;
        const fresh = old && launches.find(e => e.id === old.id);
        if (fresh) {
          state.followed = fresh;
          if (fresh.time !== old.time || fresh.status !== old.status)
            notify(fresh, fresh.time !== old.time ? "Schedule changed" : fresh.status);
          persist();
        }
      }
    } catch {
      state.stale = true;
      nextRefresh = Date.now() + 60000;
    } finally {
      loading = false;
      feedLabel();
      tick();
      drawAlerts();
      if (dialog.open) {
        if (!explicitSelection && view === "upcoming") selected = null;
        render();
      }
    }
  }
  function tick() {
    if (!dialog.open && !state.reminders.size && !state.followed) return;
    const now = Date.now();
    if (!loading && now >= nextRefresh && (dialog.open || state.followed ||
        [...state.reminders.values()].some(r => r.event.feed))) loadLaunches();
    if (state.reminders.size && updateReminders(state.reminders, launches, now, notify, loading)) {
      persist();
      if (dialog.open) render();
    }
    if (state.followed) {
      const node = alerts.querySelector(".calFollowTime");
      if (node) node.textContent = countdown(state.followed, now);
    }
    if (dialog.open && selected) {
      const node = detail.querySelector(".calCountdown");
      if (node) node.textContent = countdown(selected, now);
    }
  }
  function open(event) {
    if (event) {
      const date = new Date(event.time);
      view = "month";
      month = Date.UTC(date.getUTCFullYear(), date.getUTCMonth());
      selectedDay = dateOf(event.time);
      selected = event;
      explicitSelection = true;
      filter = "all";
      detail.scrollTop = 0;
      dialog.classList.add("calReading");
    }
    dialog.showModal();
    render();
    if (event) list.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest" });
    tick();
  }
  $("refreshLaunches").append(icon(RefreshCw));
  $("refreshLaunches").onclick = loadLaunches;
  $("backToEvents").prepend(icon(ChevronLeft));
  $("backToEvents").onclick = () => {
    dialog.classList.remove("calReading");
    list.querySelector('[aria-pressed="true"]')?.focus();
  };
  $("closeCalendar").onclick = () => dialog.close();
  dialog.onclose = () => {
    dialog.classList.remove("calReading");
    $("calendarMessage").hidden = true;
    drawAlerts();
  };
  dialog.onclick = e => {
    if (e.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
  };
  drawAlerts();
  setInterval(tick, 1000);
  return { open, refresh() { if (dialog.open && selected?.missionId === "56287") showDetails(); } };
}
