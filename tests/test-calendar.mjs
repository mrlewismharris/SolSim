import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
import { astronomicalEvents } from "../src/ui/astronomical-events.mjs";

// Start near a UTC month boundary in a browser that is still on the previous
// day at liftoff. Freeze Date only, leaving the renderer and timers running.
const now = Date.parse("2026-07-31T23:30:00Z");
const launch = {
  id: "example", title: "Rocket | Test flight", time: now + 1800000,
  status: "Go", precision: "Minute", location: "Test site", lat: 25, lon: -80,
  videoUrl: "https://example.org/stream", trajectoryUrl: "https://example.org/trajectory",
};
const server = await createServer({ server: { host: "127.0.0.1", watch: null } });
await server.listen();
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: process.platform === "darwin"
    ? ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu"]
    : ["--enable-unsafe-swiftshader"],
});
try {
  const desktop = { width: 1280, height: 820 };
  const p = await browser.newPage({ viewport: desktop, timezoneId: "America/Los_Angeles" });
  const errors = [];
  p.on("pageerror", e => errors.push(e.message));
  await p.clock.setFixedTime(new Date(now));
  await p.route("https://**", route => route.abort());
  let online = false;
  await p.route("**/api/**", route => {
    switch (new URL(route.request().url()).pathname) {
      case "/api/tle":
      case "/api/satellites":
        return route.fulfill({ path: "data/fallback.txt" });
      case "/api/launches":
        if (online) return route.fulfill({ json: { launches: [launch], updated: now, stale: false } });
    }
    return route.fulfill({ status: 503 });
  });
  await p.goto(server.resolvedUrls.local[0]);
  await p.waitForSelector("#loading", { state: "detached" });
  const dialog = p.locator("#calendarDialog");
  const rows = p.locator("#calendarEvents [data-event]");
  const detail = p.locator("#calendarDetail");
  const open = async () => {
    await p.click("#menuBtn");
    await p.click("#openCalendar");
    await dialog.waitFor();
    assert.ok(await p.isHidden("#mainMenu"));
  };
  const tab = name => dialog.locator(`[data-view="${name}"]`).click();
  const filter = name => p.click(`#calendarFilters [data-type="${name}"]`);
  const action = name => detail.getByRole("button", { name, exact: true }).click();
  const feed = text => p.locator("#calendarFeed").filter({ hasText: text }).waitFor();
  await open();
  await feed("offline");
  assert.ok(await rows.filter({ hasText: "Perseids" }).isVisible());
  online = true;
  await p.click("#refreshLaunches");
  await feed("Launch Library 2");
  await filter("launch");
  await rows.filter({ hasText: "Test flight" }).click();
  assert.equal(await detail.locator(".calCountdown").textContent(), "T− 00:30:00");
  assert.equal(await detail.getByText("Estimated trajectory").getAttribute("href"), launch.trajectoryUrl);
  await detail.getByLabel("Reminder time").selectOption("600000");
  await action("Remind me");
  await action("Follow launch");
  await p.keyboard.press("Escape");
  await p.waitForSelector(".calFollowTime");

  // Both the follow and the reminder survive reload and follow schedule changes.
  online = false;
  await p.reload();
  await p.waitForSelector("#loading", { state: "detached" });
  await p.click(".calFollowTime");
  await feed("offline");
  assert.match(await detail.textContent(), /Cached schedule/);
  assert.match(await detail.textContent(), /Test flight/);
  online = true;
  await p.click("#refreshLaunches");
  await feed("Launch Library 2");
  assert.equal(await p.getAttribute("#calendarGrid [aria-pressed=true]", "data-date"), "2026-08-01");
  await tab("reminders");
  assert.equal(await rows.count(), 1);
  assert.equal(await detail.getByLabel("Reminder time").inputValue(), "600000");
  launch.time += 3600000;
  await p.click("#refreshLaunches");
  await detail.locator(".calChange").waitFor();
  assert.match(await detail.locator(".calChange").textContent(), /1 Aug 2026 · 00:00 UTC/);
  await p.click("#closeCalendar");
  const alerts = p.locator("#calendarAlerts");
  await alerts.getByText(/Schedule changed/).waitFor();
  assert.equal(await alerts.locator(".calFollowTime").textContent(), "T− 01:30:00");
  await alerts.getByLabel("Dismiss reminder").click();
  await p.clock.setFixedTime(new Date(launch.time - 600000));
  await alerts.getByText(/^Reminder ·/).click();
  assert.match(await detail.textContent(), /Reminder sent/);
  online = false;
  await p.click("#refreshLaunches");
  await feed("Cached launches");
  await action("Remove reminder");
  await action("Following");
  await action("View launch site");
  assert.ok(await dialog.isHidden());
  assert.equal(await p.locator("#calendarAlerts button").count(), 0);
  assert.equal(+await p.inputValue("#lat"), launch.lat);
  assert.equal(+await p.inputValue("#lon"), launch.lon);

  // A filter applies to both the dots and the list. Opening each event must
  // change the actual observer, playback time and tracked object.
  await p.click("#systemButton");
  await p.waitForSelector("#systemPanel");
  await p.selectOption("#quickRate", String(1e14));
  const month = astronomicalEvents(2026, 8);
  for (const [type, title, date] of [
    ["eclipse", "Total solar eclipse", "2026-08-12"],
    ["conjunction", "Moon and Mars", "2026-08-09"],
    ["meteor", "Perseids meteor shower", "2026-08-13"],
  ]) {
    const event = month.find(e => e.title === title);
    if (type === "meteor") await p.setViewportSize({ width: 390, height: 844 });
    await open();
    await tab("month");
    await p.selectOption("#calMonth", { label: "August" });
    await filter(type);
    assert.equal(await rows.count(), month.filter(e => e.type === type).length);
    const day = p.locator(`#calendarGrid [data-date="${date}"]`);
    assert.equal(await day.locator("i").getAttribute("data-type"), type);
    await day.click();
    assert.equal(await rows.count(), 1);
    await rows.click();
    if (type === "meteor") {
      assert.ok(await rows.isHidden());
      assert.ok(await dialog.evaluate(d => d.scrollWidth <= d.clientWidth));
      await p.click("#backToEvents");
      assert.ok(await detail.isHidden());
      await rows.click();
    }
    assert.equal(await detail.locator("h3").textContent(), title);
    await action("View in sky");
    assert.ok(await dialog.isHidden());
    assert.equal(await p.innerText("#live"), "PAUSED");
    assert.equal(await p.inputValue("#quickRate"), "1");
    assert.ok(await p.isVisible('[data-mode="ground"].active'));
    assert.equal(await p.inputValue("#when"), new Date(event.time).toISOString().slice(0, 19));
    // Browser and Node ephemeris calculations can differ slightly.
    assert.ok(Math.abs(+await p.inputValue("#lat") - event.lat) < 1e-6);
    assert.ok(Math.abs(+await p.inputValue("#lon") - event.lon) < 1e-6);
    await p.waitForFunction(target => document.querySelector("#visibility").textContent
      .includes("Tracking " + target + " · Above horizon"), event.target || event.title);
    if (type === "eclipse") {
      await p.click("#undo");
      await p.waitForSelector("#systemPanel");
      assert.equal(await p.inputValue("#quickRate"), String(1e14));
      await p.click("#redo");
      assert.ok(await p.isHidden("#systemPanel"));
      assert.equal(await p.inputValue("#when"), new Date(event.time).toISOString().slice(0, 19));
      assert.equal(await p.inputValue("#quickRate"), "1");
    }
  }

  // Coverage changes from a live broadcast to an archived video. Neither
  // should open a mission simulation for this unrelated flight.
  await p.setViewportSize(desktop);
  online = true;
  launch.status = "In Flight";
  launch.webcastLive = true;
  await p.clock.setFixedTime(new Date(launch.time + 1000));
  await open();
  await tab("upcoming");
  await filter("launch");
  await feed("Launch Library 2");
  const flight = rows.filter({ hasText: "Test flight" });
  await flight.click();
  assert.equal(await detail.getByRole("link", { name: "Watch live" }).getAttribute("href"), launch.videoUrl);
  await action("Follow launch");
  launch.status = "Success";
  launch.webcastLive = false;
  await p.click("#refreshLaunches");
  await detail.getByRole("link", { name: "Watch replay" }).waitFor();
  await action("Following");
  await tab("upcoming");
  assert.equal(await flight.count(), 0);
  await tab("replays");
  await flight.click();
  assert.equal(await detail.getByRole("link", { name: "Watch replay" }).getAttribute("href"), launch.videoUrl);
  assert.ok(await detail.getByRole("button", { name: "Replay mission" }).isHidden());
  await rows.filter({ hasText: "Apollo 11" }).click();
  await action("Replay mission");
  await p.waitForSelector("#mission");
  assert.ok(await dialog.isHidden());
  assert.equal(await p.inputValue("#subject"), "apollo11");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
