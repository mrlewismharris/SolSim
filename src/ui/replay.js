import { setText } from "./readout.js";
import { clock, times } from "../spacecraft/missions.js";
import { distance, speedPerHour, surfaceSpeedParts, useSurfaceSpeed } from "./units.mjs";
import { createMissionCamera } from "./mission-camera.mjs";
import {
  broadcastAvailable,
  broadcastCamera,
  broadcastStations,
} from "../camera/apollo-broadcast.mjs";
import { artemisSpeedLabel } from "../spacecraft/artemis-orbit.js";
import { artemis2Available, artemis2Camera, artemis2Cameras } from "../camera/artemis2-broadcast.mjs";
import { artemisAvailable, artemisCamera, artemisCameras } from "../camera/artemis-broadcast.mjs";
import { griffinAvailable, griffinCamera, griffinCameras } from "../camera/griffin-broadcast.mjs";
import { falconAvailable, falconCamera, falconCameras } from "../camera/falcon-broadcast.mjs";
import { flight16Available, flight16Camera, flight16Cameras } from "../camera/starship-broadcast.mjs";
import { elapsedClock, setupEvents, setupScrubber, setupSeek } from "./replay-timeline.mjs";
import { spiritAvailable, spiritCamera, spiritCameras } from "../camera/spirit-broadcast.mjs";
import { sr71Available, sr71Camera, sr71Cameras } from "../camera/sr71-broadcast.mjs";
import { wrightAvailable, wrightCamera, wrightCameras } from "../camera/wright-broadcast.mjs";
import { soyuzAvailable, soyuzCamera, soyuzCameras } from "../camera/soyuz-broadcast.mjs";
import { isSoyuz, soyuzScenarios } from "../spacecraft/soyuz-scenarios.mjs";
import { vostokAvailable, vostokCamera, vostokCameras } from "../camera/vostok-broadcast.mjs";
import { sts31Available, sts31Camera, sts31Cameras } from "../camera/sts31-broadcast.mjs";
import { sputnikAvailable, sputnikCamera, sputnikCameras } from "../camera/sputnik-broadcast.mjs";
import "../styles/replay.css";
const $ = (id) => document.getElementById(id);
// Starlink shots also depend on which stage the replay is following.
const broadcasts = {
  ...Object.fromEntries(soyuzScenarios.map(({ id }) => [id,
    { camera: soyuzCamera, available: soyuzAvailable, options: soyuzCameras }])),
  spirit: { camera: spiritCamera, available: spiritAvailable, options: spiritCameras },
  sr71: { camera: sr71Camera, available: sr71Available, options: sr71Cameras },
  wrightFlyer: { camera: wrightCamera, available: wrightAvailable, options: wrightCameras },
  vostok1: { camera: vostokCamera, available: vostokAvailable, options: vostokCameras },
  sts31: { camera: sts31Camera, available: sts31Available, options: sts31Cameras },
  sputnik1: { camera: sputnikCamera, available: sputnikAvailable, options: sputnikCameras },
  "56287": { camera: falconCamera, available: falconAvailable, options: falconCameras },
  starlink313: { camera: flight16Camera, available: flight16Available, options: flight16Cameras },
  artemis2: { camera: artemis2Camera, available: artemis2Available, options: artemis2Cameras },
  artemis1: { camera: artemisCamera, available: artemisAvailable, options: artemisCameras },
  griffin1: { camera: griffinCamera, available: griffinAvailable },
  apollo11: { camera: broadcastCamera, available: broadcastAvailable },
};
function cameraOptions(mission) {
  const { options } = broadcasts[mission.id];
  const griffin = mission.id === "griffin1";
  const select = $("broadcastCamera");
  select.replaceChildren(new Option("Third person", ""));
  const label = $("broadcastLabel");
  if (options) {
    label.parentElement.title = mission.id === "sputnik1" ? "Follow virtual views from Baikonur through satellite release and orbital decay" :
      mission.id === "artemis1" || mission.id === "artemis2" ? "Follow SLS and Orion from Kennedy to the Moon and back" :
      mission.id === "sts31" ? "Follow Discovery from Kennedy through Hubble deployment to Edwards" :
      mission.id === "spirit" ? "Follow the Ryan NYP from Roosevelt Field to Le Bourget" :
      mission.id === "sr71" ? "Follow the Blackbird from Beale through both passes and back" :
      mission.id === "wrightFlyer" ? "Follow all four trials from the launch rail to the sand" :
      isSoyuz(mission) ? "Follow Soyuz 5 from Baikonur through docking and return" :
      mission.id === "vostok1" ? "Follow Vostok from Site 1 through orbit, re-entry and both parachute landings" :
      mission.id === "56287" ? "Follow the Starlink 6-2 launch and drone ship landing" :
      "Follow estimated Flight 16 broadcast cuts through both catches";
    select.title = "Choose a camera for this flight phase";
    for (const [id, name] of Object.entries(options)) {
      if (mission.planned && (id === "hatch" || id === "egress")) continue;
      select.add(new Option(name, id));
    }
    return;
  }
  label.parentElement.title = griffin
    ? "Follow estimated ground and onboard shots through Griffin separation"
    : "Follow the Apollo 11 launch, spacecraft TV, lunar EVA and recovery";
  select.title = griffin
    ? "Select an estimated camera. Available angles change with the flight phase."
    : "Choose a launch camera, Columbia TV, lunar EVA or recovery view";
  if (!griffin) {
    for (const [id, station] of Object.entries(broadcastStations))
      select.add(new Option(station.label, id));
    select.add(new Option("Columbia TV · Earth & Moon", "apolloTV"));
    select.add(new Option("Lunar EVA · follow crew", "eva"));
    select.add(new Option("USS Hornet · recovery", "hornet"));
    return;
  }
  const ground = document.createElement("optgroup"), onboard = document.createElement("optgroup");
  ground.label = "Ground · estimated";
  onboard.label = "Onboard · estimated";
  for (const [id, camera] of Object.entries(griffinCameras)) {
    const option = new Option(camera.label, id);
    option.title = clock(camera.start) + " – " + clock(camera.end);
    (camera.eye ? ground : onboard).append(option);
  }
  select.append(ground, onboard);
}

// Guide navigation and the event list share the same camera preferences.
let tracking;
export const followEvent = (mission, key) => tracking.jump(mission, key);
export const manualCamera = (reason) => tracking.override(reason);

export function broadcastControls(view, choose, apollo) {
  const select = $("broadcastCamera");
  const auto = $("autoBroadcast");
  tracking = createMissionCamera(view, choose, apollo, $);
  function manual(mode) {
    tracking.override("camera");
    choose(mode);
  }
  select.onchange = () => manual(select.value);
  auto.onchange = () => auto.checked ? tracking.enableAuto() : manual("");
  function update(mission, flight, date) {
    const { camera, available, options } = broadcasts[mission.id];
    // A lunar EVA camera needs the local Eagle frame, unavailable while
    // tracking Columbia in orbit.
    const state = options ? flight : flight?.eagle ? undefined : flight?.t;
    const id = camera(view.broadcast, state);
    // The private broadcast uses the live cut rules, but must not change
    // which manual controls or event shortcuts the paused replay offers.
    if (view.cinematic?.cameraMode === "auto") {
      if (select.value !== id) select.value = id;
      return id;
    }
    let disabled = true;
    for (const option of select.options) {
      if (!option.value) continue;
      const enabled = available(state, option.value);
      if (enabled) disabled = false;
      if (option.disabled === enabled) option.disabled = !enabled;
    }
    auto.checked = view.broadcast === "auto" || view.broadcast === "staging";
    if (select.disabled !== disabled) select.disabled = disabled;
    if (select.value !== id) select.value = id;
    tracking.update(mission, flight, id, date);
    return id;
  }
  update.follow = tracking.follow;
  update.snapshot = tracking.snapshot;
  update.vostokSubject = tracking.vostokSubject;
  update.recoveryFeed = tracking.recoveryFeed;
  return update;
}

export function replayControls(m, exit, current, setTime, rate, inspectIssue) {
  const list = $("events");
  const e = times(m);
  const artemis = m.id === "artemis1" || m.id === "artemis2";
  const apollo = m.id === "apollo11";
  const griffin = m.id === "griffin1";
  const sputnik = m.id === "sputnik1";
  const vostok = m.id === "vostok1";
  const soyuz = isSoyuz(m);
  const scenario = $("replayScenario");
  scenario.hidden = !soyuz;
  if (soyuz) scenario.value = m.id;
  const blackbird = m.id === "sr71";
  const spirit = m.id === "spirit";
  const aircraft = blackbird || spirit;
  const wright = m.id === "wrightFlyer";
  const finite = !m.payloads;
  const starship = m.id === "starlink313";
  $("rocketLinks").parentElement.hidden = $("watchStaging").hidden = !starship;
  $("followShip").parentElement.hidden = $("payloadRelease").hidden = !starship;
  $("motionType").textContent = $("motionType").dataset.source = m.motion;
  $("motionType").title =
    m.motion + " trajectory · Event labels describe timing separately";
  $("followBooster").parentElement.hidden = finite;
  $("starlinkPayload").hidden = finite;
  $("flightNote").textContent = blackbird ? "Estimated times and flight path · Modern terrain"
    : m.sts31 ? "Reconstructed trajectory · Modern terrain · NASA event times where recorded"
    : spirit ? "Reconstructed route, weather and fuel · Times between takeoff and landing estimated"
    : wright ? "Reconstructed flight · Estimated intervals and control movements" : sputnik || vostok || soyuz
    ? m.motion + " path · Virtual cameras · Modern imagery"
    : m.id === "artemis2" ? "NASA tracking in space · Reconstructed ascent, proximity operations and descent"
    : artemis ? "NASA postflight vectors in space · Estimated ascent, entry and attitude"
    : griffin
    ? "Scenario only · 6 Jan 2027 UTC · Near Mons Mouton · Times, site and rover paths estimated"
    : apollo
      ? "NASA event times · Reconstructed motion · est. = estimated"
      : starship ? "Estimated trajectory, engine states and releases" : "· Estimated flight path and event times";

  const defaultNote = $("flightNote").textContent;
  let last = -2;
  const seek = (t, speed = rate()) =>
    setTime(m.start + Math.round(t * 1000), speed);
  const phases = $("phaseJump");
  phases.hidden = !finite;
  $("guideStart").hidden = $("broadcastControls").hidden = false;
  tracking.reset(m, e);
  cameraOptions(m);
  phases.replaceChildren(new Option("Jump to phase…", ""));
  if (finite) {
    for (const key of m.phases ?? [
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
      "porch",
      "ladder",
      "step",
      "sample",
      "secondStep",
      "plaque",
      "tripod",
      "wind",
      "flag",
      "mobility",
      "seismic",
      "laser",
      "littleWest",
      "windEnd",
      "inside",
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
      "end",
    ]) {
      const event = m.events.find((row) => row[0] === key);
      phases.add(new Option(event[2], key));
    }
    if (sputnik) {
      phases.add(new Option("Range log · Ascent…", "range"));
      phases.add(new Option("Radio log · 40° N…", "log"));
    }
    phases.onchange = () => {
      if (sputnik && (phases.value === "log" || phases.value === "range")) {
        $("sputnikDirection").value = phases.value === "range" ? "height" : "north";
        phases.value = "";
        $("sputnikLog").showModal();
        return;
      }
      if (phases.value) jump(m.events.findIndex(([key]) => key === phases.value));
    };
    phases.onblur = () => { phases.value = ""; };
  }
  function jump(i) {
    const event = m.events[Math.max(0, Math.min(m.events.length - 1, i))];
    last = -2;
    followEvent(m, event[0]);
    if (!inspectIssue?.(event[0])) seek(event[1]);
  }
  const hint = $("timelineHint");
  const updateEvents = setupEvents(list, hint, m, jump);
  const horizontal = () => $("missionDock").value === "bottom";
  let previousDock;
  list.onwheel = (ev) => {
    if (horizontal() && Math.abs(ev.deltaY) > Math.abs(ev.deltaX)) {
      ev.preventDefault();
      list.scrollLeft += ev.deltaY;
    }
  };
  $("exitReplay").onclick = exit;
  $("playReplay").onclick = () => $("pause").click();
  const elapsed = () => (current() - m.start) / 1000;
  const indexAt = t => m.events.findLastIndex((row) => row[1] <= t);
  $("previousEvent").onclick = () => jump(indexAt(elapsed()) - 1);
  $("nextEvent").onclick = () => jump(indexAt(elapsed()) + 1);
  $("restartReplay").onclick = () => seek(e.countdown, 1);
  const updateScrubber = setupScrubber($("missionScrub"), hint, e, elapsed, seek);
  setupSeek($("replaySeek"), e.pad, e.catalogue ?? e.end, elapsed, seek);
  $("flightHeight").title = aircraft ? "Altitude above mean sea level" : wright ? "Height above the resting skid position" : "";
  $("flightSpeed").title = wright || aircraft ? "Ground speed" : m.sts31 || sputnik || vostok || soyuz ? "Speed relative to the rotating Earth" : "";
  $("missionTitle").textContent = blackbird ? m.title + " · 61-7958" : m.vehicle + " · " + m.title;
  $("cameraCue").dataset.mission = m.title;
  $("missionSite").textContent = m.site + " · " + m.name;
  return function frame(date, state, orbit) {
    const t = (+date - m.start) / 1000;
    const playing = !!rate();
    const play = $("playReplay");
    setText(play, playing ? "Ⅱ" : "▶");
    const title = playing ? "Pause" : "Play";
    if (play.getAttribute("aria-label") !== title) {
      play.title = title;
      play.setAttribute("aria-label", title);
    }
    const time = playing ? clock(t) : elapsedClock(t);
    const index = indexAt(t);
    if (index !== last || previousDock !== $("missionDock").value) {
      previousDock = $("missionDock").value;
      last = index;
      if (finite && m.notes)
        $("flightNote").textContent =
          m.notes[m.events[index]?.[0]] ?? defaultNote;
      updateEvents(index, horizontal());
    }
    updateScrubber(t, time);
    const timer = $("missionTime");
    if (timer.textContent !== time) {
      setText(timer, time);
      timer.classList.toggle("fractional", time.includes("."));
      timer.setAttribute("aria-label", "Go to mission time · " + time);
    }
    if (!finite && t > e.end && orbit && !state) {
      const ended = orbit.pos.absent;
      setText($("flightStage"), ended ? "Replay ended" : "In orbit");
      setText($("flightHeight"), ended ? "" : distance(orbit.geo.height, 2));
      const { x, y, z } = orbit.pos.velocity;
      setText($("flightSpeed"), ended ? "" : speedPerHour(Math.hypot(x, y, z) * 3600));
      setText($("flightNote"), ended ? "Replay-only path ends at 24 h" :
        t < e.catalogue ? "Estimated paths · gold dots show other payloads" : starship ? "24 catalogue orbits · extrapolated" : "18 catalogue orbits · extrapolated");
      return;
    }
    if (!finite) setText($("flightNote"), starship && t >= e.deploy && t <= e.end
      ? (orbit.train?.length ?? 0) + (state?.deployed || !state ? 1 : 0) + " / 24 released · order and timing estimated"
      : defaultNote);
    if (starship && !state && t >= e.deploy) {
      setText($("flightStage"), "In orbit");
      setText($("flightHeight"), distance(orbit.geo.height, 2));
      setText($("flightSpeed"), speedPerHour(orbit.pos.velocity.length() * 3600));
      return;
    }
    if (!state || t < e.pad || (finite && t > e.end)) {
      setText($("flightStage"),
        t < e.pad
          ? aircraft ? "Before the flight" : wright ? "Before the trials" : m.sts31 || artemis || sputnik || vostok || soyuz ? "Before launch preparations" : "Before rollout"
          : griffin
            ? "Scenario complete"
            : artemis ? "Afloat" : m.sts31 || apollo || vostok || soyuz
              ? "Recovered"
              : aircraft ? "Flight ended" : wright ? "Trials ended" : sputnik ? "Re-entered" : "In orbit");
      setText($("flightHeight"), "");
      setText($("flightSpeed"), "");
      return;
    }
    if (sputnik && t === e.end) {
      setText($("flightStage"), state.stage);
      setText($("flightHeight"), "");
      setText($("flightSpeed"), "");
      return;
    }
    setText($("flightStage"), starship ? state.stage : finite
      ? state.stage + (state.local ? " · Moon" : "")
      : state.booster
        ? "Booster recovery"
        : t < e.split
          ? "Falcon 9"
          : t >= e.deploy
            ? state.payload.name
            : "Upper stage");
    if (aircraft) {
      setText($("flightHeight"), Math.round(state.altitude / .0003048).toLocaleString("en-US") + " ft");
      setText($("flightSpeed"), (state.speed * 3600).toFixed(1) + " km/h");
      return;
    }
    if (wright) {
      setText($("flightHeight"), state.wright.height.toFixed(2) + " m");
      setText($("flightSpeed"), (state.wright.speed / .44704).toFixed(1) + " mph");
      return;
    }
    if (state.landingMotion && state.altitude < 1) {
      const rover =
        state.stage === "FLIP"
          ? state.surface.flip
          : state.stage === "CubeRover"
            ? state.surface.cube
            : null;
      setText($("flightHeight"), rover
        ? Math.hypot(rover.x, rover.z).toFixed(2) + " m from lander"
        : (state.altitude * 1000).toFixed(1) + " m");
    } else setText($("flightHeight"), distance(state.altitude, 2));
    if (artemis) $("flightSpeed").title = artemisSpeedLabel(state);
    setText($("flightSpeed"), useSurfaceSpeed(state)
      ? surfaceSpeedParts(state.speed).join(" ")
      : speedPerHour(state.speed * 3600));
  };
}
