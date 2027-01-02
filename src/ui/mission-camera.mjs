import { vostokCamera } from "../camera/vostok-broadcast.mjs";
import { release313 } from "../spacecraft/starship-flight.js";

// Use the same subject windows for an event jump and a scrub into that event.
// The four-second lead-in lets highlights frame the vehicle before ignition.
function subjectAt(id, t, e) {
  if (id.startsWith("soyuz5")) {
    if (t >= e.open && t <= e.end) return "egress";
    if (t >= e.eva && t <= e.evaEnd) return "transfer";
  }
  if (id === "vostok1" && t >= e.eject && t <= e.end) {
    return vostokCamera("auto", { t }) === "capsule" ? "capsule" : "canopy";
  }
  if (id === "56287") {
    if (t >= e.entry - 5 && t < e.touch + 5) return "booster";
    if (Math.abs(t - e.ses) <= 4 || Math.abs(t - e.fairing) <= 4) return "upper";
  }
  if (id === "starlink313") {
    if (t >= e.boostback - 4 && t < e.seco) return "booster";
    if (t >= e.deorbit - 10 && t < e.shipCatch + 20) return "ship";
    if (t >= e.lastDeploy - 4 && t < e.end) return "ship";
    if (t >= e.deploy && t < release313(1)) return "first";
    if (t >= e.deploy && t < e.deorbit - 10) return "payload";
  }
  if (id === "apollo11" && t >= e.undock && t < e.redock) {
    if (t >= e.porch && t < e.inside2) return "eva";
    if (t >= e.sep && t < e.sepEnd + 5) return "columbia";
    return "eagle";
  }
}

const labels = {
  transfer: "spacewalk", egress: "recovery",
  capsule: "empty capsule", canopy: "recovery harness",
  booster: "booster", ship: "Ship 43", payload: "payload",
  upper: "upper stage", first: "first V3",
  eagle: "Eagle", columbia: "Columbia", eva: "lunar EVA",
};

function viewing(flight, camera, fallback) {
  if (!flight) return fallback;
  if (camera === "eva") return "Lunar EVA";
  if (flight.mission?.sts31 && ["hubble", "array"].includes(camera)) return "Hubble · Discovery telemetry";
  if (camera === "reflector") return "Block A";
  if (flight.stage) return flight.stage;
  if (flight.booster) return "Booster";
  if (flight.t < flight.e.split) return "Falcon 9";
  return flight.t < flight.e.deploy ? "Upper stage" : flight.payload.name;
}

function matches(subject, flight, camera) {
  switch (subject) {
    case "capsule": return flight?.followCapsule;
    case "canopy": return !flight?.followCapsule;
    case "booster": return flight?.booster;
    case "upper": return !flight?.booster;
    case "ship": return flight?.stage === "Ship 43";
    case "first": return !flight || (flight.deployed && flight.payload.index === 0);
    case "payload": return !flight?.ship;
    case "columbia": return !!flight?.eagle;
    case "eagle": return !flight?.eagle;
    case "egress":
    case "transfer":
    case "eva": return camera === subject;
    default: return true;
  }
}

export function createMissionCamera(view, choose, { isColumbia, setColumbia }, $) {
  const booster = $("followBooster"), ship = $("followShip");
  const show = $("showEventSubject"), resume = $("resumeCamera"), status = $("cameraSubject");
  let mission, events, subject, manual, requested, resumeUntil, broadcastBooster, capsule;
  const automatic = () => view.broadcast === "auto" || view.broadcast === "staging";

  function apply(target) {
    if (target === "booster") booster.checked = true;
    if (target === "upper") broadcastBooster = false;
    if (target === "ship" || target === "payload" || target === "first") ship.checked = target === "ship";
    if (target === "eagle" || target === "eva" || target === "columbia")
      setColumbia(target === "columbia");
  }
  function override(reason) {
    if (reason === "drag" && automatic()) resumeUntil = performance.now() + 6000;
    if (reason !== "drag") capsule = false;
    if (reason === "apollo") view.broadcast = "";
    manual = true;
    requested = undefined;
  }
  function enableAuto() {
    choose("auto");
    manual = false;
    resumeUntil = 0;
    requested = subject;
    apply(subject);
  }
  show.onclick = () => {
    if (!subject) return;
    // A later satellite is still inside Ship 43 during the first release.
    // Change the user's selection only on explicit request.
    if (subject === "first") {
      const picker = $("starlinkPayload");
      if (picker.value !== mission.payloads[0].id) {
        picker.value = mission.payloads[0].id;
        picker.dispatchEvent(new Event("change"));
        return;
      }
    }
    choose(["eva", "capsule", "canopy", "egress", "transfer"].includes(subject) ? subject : "");
    apply(subject);
    manual = true;
  };
  resume.onclick = enableAuto;

  return {
    override, enableAuto,
    // Falcon's grid-fin and deck shots extend beyond the manual recovery
    // window. Keep the same vehicle when the user drags out of a shot.
    recoveryFeed: () => !!view.broadcast || broadcastBooster,
    // The capsule may already be on the ground when the harness is
    // kilometres above it. Dragging the view must keep the same subject.
    vostokSubject: () => view.broadcast || (manual && capsule ? "capsule" : ""),
    snapshot() {
      const savedManual = manual, savedTarget = requested, savedBooster = broadcastBooster, savedCapsule = capsule;
      return () => {
        manual = savedManual;
        requested = savedTarget;
        broadcastBooster = savedBooster;
        capsule = savedCapsule;
      };
    },
    reset(m, e) {
      mission = m;
      events = e;
      manual = false;
      broadcastBooster = capsule = false;
      requested = subject = undefined;
      resumeUntil = 0;
    },
    jump(m, key) {
      if (m !== mission || (manual && !automatic()) || view.pair?.apollo) return;
      requested = subjectAt(m.id, events[key], events);
      apply(requested);
    },
    // Run before orbit calculation. The track, camera, engines and telemetry
    // must all use the same vehicle on the first frame after a seek.
    follow(m, date) {
      if (!m || m !== mission) return;
      const t = (+date - m.start) / 1000;
      const auto = automatic();
      if (auto) manual = false;
      if (manual || view.pair?.apollo) return;
      if (m.id.startsWith("soyuz5") && !auto) {
        // After landing the action leaves the vehicle. Follow it in
        // Standard too, unless the viewer has taken the controls.
        const target = subjectAt(m.id, t, events);
        if (target === "egress" || (target === "transfer" && requested === target))
          view.broadcast = target;
        else if (view.broadcast === "transfer" || view.broadcast === "egress") view.broadcast = "";
      }
      if (m.id === "vostok1" && !auto) {
        // Keep the standard third-person view except when a requested
        // event belongs to the other descent. Honour manual overrides.
        const target = subjectAt(m.id, t, events);
        if (requested === "capsule" && target === "capsule") view.broadcast = "capsule";
        else if (view.broadcast === "capsule") view.broadcast = "";
      }
      if (m.id === "apollo11") {
        const target = subjectAt(m.id, t, events);
        const columbia = target === "columbia";
        if (isColumbia() !== columbia) setColumbia(columbia);
        if (!auto && requested === "eva" && target === "eva") view.broadcast = "eva";
        else if (view.broadcast === "eva") view.broadcast = "";
      }
      // The broadcast can still be on the upper stage during a highlight's
      // lead-in. Follow the requested burn while retaining other live cuts.
      if (requested === "booster") {
        if (m.id === "starlink313" && t >= events.boostback - 4 && t < events.boostEnd)
          booster.checked = true;
        if (m.id === "56287" && t >= events.landing - 4 && t < events.landing)
          booster.checked = true;
      }
    },
    update(m, flight, camera, date) {
      if (m !== mission) return;
      capsule = !!flight?.followCapsule;
      broadcastBooster = m.id === "56287" && !!flight?.booster &&
        (flight.t < events.entry - 5 || flight.t >= events.touch + 5);
      subject = subjectAt(m.id, (+date - m.start) / 1000, events);
      const mode = automatic() ? "Auto" : manual ? "Manual" : "Viewing";
      const active = flight?.landmark ? "Focus · " + flight.landmark.name
        : mode + " · " + viewing(flight, camera, view.subject?.name ?? m.vehicle);
      if (status.textContent !== active) status.textContent = active;
      const action = matches(subject, flight, camera) ? "" : "Show " + labels[subject];
      if (show.textContent !== action) show.textContent = action;
      if (show.hidden !== !action) show.hidden = !action;
      const hideResume = automatic() || performance.now() >= resumeUntil;
      if (resume.hidden !== hideResume) resume.hidden = hideResume;
    },
  };
}
