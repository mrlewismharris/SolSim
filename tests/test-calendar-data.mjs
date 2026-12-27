import assert from "node:assert/strict";
import {
  countdown, day, finished, flown, inFlight, launchEvents, safeLink, uncertain, upcoming, updateReminders,
} from "../src/ui/calendar-data.mjs";

const now = Date.UTC(2026, 11, 27);
const row = { id: "rocket", time: now + 3600000, title: "Rocket", status: "Go", precision: "Minute" };
const [launch] = launchEvents([row, null, {}, { ...row, time: NaN }], []);
assert.equal(launch.id, "launch:rocket");
assert.equal(countdown(launch, now), "T− 01:00:00");
assert.equal(countdown(launch, now - day + 1), "T− 1d 01:00:00");
assert.equal(countdown({ type: "meteor", time: now + 1 }, now), "00:00:01");
assert.equal(countdown(launch, launch.time), "Awaiting update");
assert.ok(upcoming(launch, launch.time + 60_000));
assert.ok(!upcoming(launch, launch.time + day));
assert.ok(!inFlight({ ...launch, webcastLive: true }));
assert.equal(countdown({ ...launch, status: "In Flight" }, now), "In flight");
for (const precision of ["Day", "Morning", "Afternoon"]) {
  assert.ok(uncertain({ ...launch, precision }));
  assert.equal(countdown({ ...launch, precision }, now), "Time unconfirmed");
}
for (const status of ["Success", "Partial Failure", "Failure", "Cancelled", "Scrubbed"]) {
  const event = { ...launch, status };
  assert.ok(finished(event));
  assert.ok(!upcoming(event, now));
  assert.equal(flown(event), !["Cancelled", "Scrubbed"].includes(status));
  assert.equal(countdown(event, now), status);
}
for (const url of ["javascript:alert(1)", "https://user:pass@example.org", "http://example.org", "bad", null])
  assert.equal(safeLink(url), undefined);
assert.equal(safeLink("https://example.org/live"), "https://example.org/live");

// Only the reconstructed flight can be paired with an actual launch.
const missions = [
  { id: "starlink313", title: "Starlink Group 31-3", start: row.time, motion: "Reconstructed" },
  { id: "griffin1", title: "Griffin-1", start: row.time, motion: "Predicted" },
];
const rows = launchEvents([
  { ...row, title: "Starship | Flight 16", time: row.time + 1000 },
  { ...row, id: "griffin", title: "Falcon Heavy | Griffin-1" },
], missions, [launch]);
assert.equal(rows.length, 3);
assert.equal(rows[0].missionId, "starlink313");
assert.equal(rows[0].previousTime, row.time);
assert.equal(rows[1].missionId, undefined);
assert.equal(rows[2].missionId, "griffin1");
assert.ok(!upcoming(rows[2], now));
assert.equal(countdown(rows[2], now), "");
assert.equal(launchEvents([{ ...row, title: "Flight 16", time: now }], missions).length, 3);

const lead = 600000;
const saved = new Map([[launch.id, { event: launch, lead, fired: false }]]);
const messages = [];
const check = (time, event = launch) => updateReminders(saved, [event], time, (e, text) => messages.push(text));
assert.equal(check(launch.time - lead - 1), false);
assert.equal(check(launch.time - lead), true);
assert.equal(check(launch.time - lead), false);
const later = { ...launch, time: launch.time + day };
check(launch.time, later);
assert.equal(saved.get(launch.id).fired, false);
check(later.time - lead, { ...later, status: "Hold" });
check(later.time, { ...later, status: "Hold" });
assert.deepEqual(messages, ["Reminder", "Schedule changed", "Hold"]);
check(later.time, later);
assert.deepEqual(messages.slice(-2), ["Go", "Reminder"]);
check(later.time, { ...later, status: "In Flight" });
assert.equal(saved.size, 0);
for (const status of ["Cancelled", "Success"]) {
  saved.set(launch.id, { event: launch, lead, fired: false });
  check(launch.time, { ...launch, status });
  assert.equal(messages.at(-1), status);
  assert.equal(saved.size, 0);
}
saved.set(launch.id, { event: launch, lead, fired: false });
assert.ok(check(launch.time + 60001));
assert.equal(saved.size, 0);
assert.equal(messages.at(-1), "Success");
