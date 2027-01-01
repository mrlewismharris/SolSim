import { spirit } from "../spacecraft/spirit-events.mjs";
import { spiritChapters, spiritIssues } from "../spacecraft/spirit-guide.mjs";
import { artemis2 } from "../spacecraft/artemis2-events.mjs";
import { artemis2Chapters, artemis2Issues } from "../spacecraft/artemis2-guide.mjs";
import { artemis2Video } from "../spacecraft/artemis2-archive.mjs";
import { artemis1 } from "../spacecraft/artemis-events.mjs";
import { artemisChapters, artemisIssues } from "../spacecraft/artemis-guide.mjs";
import { artemisVideo } from "../spacecraft/artemis-archive.mjs";
import { sr71 } from "../spacecraft/sr71-events.mjs";
import { sr71Chapters, sr71Issues } from "../spacecraft/sr71-guide.mjs";
import { wrightFlyer } from "../spacecraft/wright-events.mjs";
import { wrightChapters } from "../spacecraft/wright-guide.mjs";
import { soyuz5, soyuz5Planned } from "../spacecraft/soyuz-events.mjs";
import { soyuzChapters, plannedChapters, soyuzIssues } from "../spacecraft/soyuz-guide.mjs";
import { vostok1 } from "../spacecraft/vostok-events.mjs";
import { vostokChapters } from "../spacecraft/vostok-guide.mjs";
import { sputnik1, events as sputnikEvents } from "../spacecraft/sputnik-events.mjs";
import { sputnikChapters, beaconCue } from "../spacecraft/sputnik-guide.mjs";
import { beaconDisplay } from "./sputnik-beacon.js";
import { apollo11 } from "../spacecraft/apollo-events.mjs";
import {
  archive,
  chapters,
  countdownSpeakerAt,
  countdownSubtitleAt,
  radioAt,
  radioChannelAt,
  radioVoicesAt,
} from "../spacecraft/apollo-guide.mjs";
import { flight16Video } from "../camera/starship-broadcast.mjs";
import { followEvent } from "./replay.js";
import { clock } from "../spacecraft/missions.js";
import "../styles/mission-guide.css";

const $ = (id) => document.getElementById(id);
const guides = new Map([
  [spirit, spiritChapters], [sr71, sr71Chapters], [soyuz5, soyuzChapters], [soyuz5Planned, plannedChapters],
  [artemis1, artemisChapters], [artemis2, artemis2Chapters], [apollo11, chapters], [sputnik1, sputnikChapters], [vostok1, vostokChapters], [wrightFlyer, wrightChapters]]);
const criticalIssues = new Map([[artemis1, artemisIssues], [artemis2, artemis2Issues], [soyuz5, soyuzIssues], [sr71, sr71Issues], [spirit, spiritIssues]]);
const elapsed = (ms) => (ms - apollo11.start) / 1000;

// Text tours use the replay's own event times, including the predicted
// Griffin timeline. Leave time before each event to see it happen.
function eventTour(mission) {
  const notes = {
    countdown: "Watch the engines light before liftoff. The rocket starts to turn as it climbs away from the pad.",
    maxq: "The rocket is passing through its highest aerodynamic load. The air thins rapidly as it climbs.",
    sideSep: "Watch the two side boosters peel away. The centre core continues accelerating Griffin.",
    split: "The spent stage falls away. The upper stage engine takes over for the climb to orbit.",
    fairing: "The two halves of the protective shell open, exposing the payload above the dense atmosphere.",
    seco: "The upper stage shuts down its engine and coasts with the satellites still attached.",
    restart: "A short second burn adjusts the orbit before the satellites separate.",
    deploy: "Watch the stack of Starlink satellites separate from the upper stage.",
    arrays: "The satellites unfold their solar arrays to generate power in orbit.",
    train: "The 21 payloads drift apart. Choose a satellite in Mission control to follow it.",
    raising: "Watch the gold markers spread across the ground track as the estimated orbits diverge.",
    catalogue: "The 18 surviving payloads now follow their individual catalogue orbits. The three replay-only paths end here.",
    tli: "The upper stage fires again to stretch the orbit out towards the Moon.",
    detach: "Griffin separates from the upper stage and begins flying independently.",
    ...mission.notes,
  };
  return mission.events.filter(([key]) => notes[key]).map(([key, t, title], i) => ({
    key, title, caption: notes[key],
    start: i ? t - 4 : mission.id === "starlink313" ? -60 : t,
    end: t + 20,
  }));
}

function guideArrow(button, action, destination) {
  button.disabled = !destination;
  button.title = destination
    ? `${action} · ${destination.title} · ${clock(destination.start)}`
    : action;
  button.setAttribute("aria-label", button.title);
}

// Use the simulation clock even after a scrub, a dropped frame or a slow load.
// Avoid replacing an in-flight seek with another seek every animation frame.
function track(element, { playingTolerance = .32, pausedTolerance = .08 } = {}) {
  let source, stop,
    blocked = false;
  function sync(src, offset, playing, end) {
    if (src !== source || stop !== end) {
      element.pause();
      blocked = false;
      source = src;
      stop = end;
      // Start a long NASA recording at the requested byte range even
      // when the browser ignores currentTime until metadata arrives.
      if (src) element.src = end == null ? src : src + "#t=" + offset.toFixed(3) + "," + end.toFixed(3);
      else {
        element.removeAttribute("src");
        element.load();
      }
    }
    if (!src) return;
    if (!playing && !element.paused) element.pause();
    if (
      !element.seeking &&
      Math.abs(offset - element.currentTime) > (playing ? playingTolerance : pausedTolerance)
    )
      element.currentTime = offset;
    if (
      playing &&
      !blocked &&
      element.paused &&
      !element.ended &&
      !element.error
    )
      element.play().catch((error) => {
        if (source === src && error.name !== "AbortError") blocked = true;
      });
  }
  return {
    sync,
    clear: () => sync(undefined, 0, false),
    failed: () => source && (element.error || blocked),
    active: () =>
      source && !element.error && !blocked &&
      !element.paused &&
      !element.ended &&
      !element.seeking &&
      element.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA,
  };
}

// Share the guide clock with the film, including between chapters in
// continuous mode. Avoid repeated range requests during fast playback.
function artemisReplay() {
  const panel = $("artemisBroadcast"), film = $("artemisFilm"), source = $("artemisSource");
  const sound = $("artemisSound"), toggle = $("artemisToggle"), status = $("artemisStatus");
  const movie = track(film, { playingTolerance: .14, pausedTolerance: .025 });
  let enabled = true, recording;
  function mute(value) {
    film.muted = value;
    sound.textContent = value ? "Unmute" : "Mute";
  }
  function close() {
    movie.clear();
    panel.hidden = true;
    recording = undefined;
    mute(true);
  }
  sound.onclick = () => mute(!film.muted);
  toggle.onclick = () => {
    if (movie.failed()) movie.clear();
    else enabled = !enabled;
  };
  function sync(clip, speed, mission) {
    if (!clip) {
      if (!panel.hidden) {
        movie.clear();
        panel.hidden = true;
        recording = undefined;
      }
      return;
    }
    if (panel.hidden) panel.hidden = false;
    const label = (clip.source ?? "NASA TV") + " · " + clip.title + " ↗";
    if (recording !== clip.id || source.textContent !== label) {
      recording = clip.id;
      film.setAttribute("aria-label", "NASA " + mission.title + " · " + clip.title);
      source.href = "https://images.nasa.gov/details/" + clip.id;
      source.textContent = label;
    }
    const fast = speed !== 0 && speed !== 1;
    if (enabled && !fast) {
      movie.sync(clip.src, clip.seconds, speed === 1, clip.end);
      // Correct smaller decoding delays without flushing the video
      // buffer at every cut. A scrub still goes straight to the frame.
      const lag = clip.seconds - film.currentTime;
      const nudge = speed === 1 && film.readyState >= 3 && Math.abs(lag) > .04 ? Math.sign(lag) * .04 : 0;
      const rate = clip.rate + nudge;
      if (Math.abs(film.playbackRate - rate) > .00001) film.playbackRate = rate;
    } else movie.clear();
    const failed = movie.failed();
    const control = failed ? "Retry video" : enabled ? "Hide video" : "Show video";
    const note = !enabled ? "" : fast ? "NASA video follows playback at 1×."
      : failed ? "Video unavailable. Retry or open the NASA archive."
      : film.readyState < 2 ? "Loading NASA video…" : "";
    if (status.textContent !== note) status.textContent = note;
    if (toggle.textContent !== control) toggle.textContent = control;
    const hide = !enabled || fast || !!failed;
    if (film.hidden !== hide || sound.hidden !== hide) film.hidden = sound.hidden = hide;
    if (toggle.getAttribute("aria-expanded") !== String(!hide))
      toggle.setAttribute("aria-expanded", String(!hide));
  }
  return { sync, close, pause: () => film.pause() };
}

// Only contact YouTube after the viewer explicitly opens a video.
let youtube;
function loadYouTube() {
  return (youtube ??= new Promise((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    const timer = setTimeout(fail, 10000);
    function fail() {
      clearTimeout(timer);
      script.onerror = null;
      script.remove();
      youtube = undefined;
      reject();
    }
    script.onerror = fail;
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timer);
      resolve(window.YT);
    };
    document.head.append(script);
  }));
}

// The guide owns the simulation clock. Loading a recording never delays a
// highlight or changes the viewer's replay speed.
function flight16Replay(rate) {
  const panel = $("flight16Replay"), button = $("flight16Watch");
  const host = $("flight16Player"), link = $("flight16Link"), status = $("flight16Status");
  let player, source, time, playing, lastSeek, readyTimer, ready = false;
  function close() {
    clearTimeout(readyTimer);
    host.hidden = true;
    ready = false;
    player?.destroy();
    player = source = playing = undefined;
    host.replaceChildren();
    status.textContent = "";
    button.textContent = "Watch webcast";
    button.setAttribute("aria-expanded", "false");
  }
  function failed() {
    close();
    status.textContent = "Player unavailable. Open the recording on YouTube.";
  }
  button.onclick = async () => {
    if (!host.hidden) return close();
    host.hidden = false;
    button.setAttribute("aria-expanded", "true");
    button.textContent = "Close webcast";
    status.textContent = "Loading YouTube…";
    const mount = document.createElement("div");
    host.replaceChildren(mount);
    try {
      const YT = await loadYouTube();
      if (!mount.isConnected) return;
      // A working API script does not guarantee that the iframe can load.
      readyTimer = setTimeout(failed, 10000);
      source = time.id;
      player = new YT.Player(mount, {
        videoId: source,
        playerVars: { playsinline: 1, start: time.seconds },
        events: {
          onReady: ({ target }) => {
            if (player !== target) return;
            clearTimeout(readyTimer);
            target.mute();
            ready = true;
            lastSeek = -Infinity;
          },
          onError: ({ target }) => { if (player === target) failed(); },
          onAutoplayBlocked: ({ target }) => { if (player === target) failed(); },
        },
      });
    } catch { if (mount.isConnected) failed(); }
  };
  function sync(t) {
    const next = flight16Video(t);
    if (!next.available) {
      if (!host.hidden || status.textContent) close();
      panel.hidden = true;
      return;
    }
    panel.hidden = false;
    if (next.seconds !== time?.seconds || next.id !== time?.id)
      link.href = "https://www.youtube.com/watch?v=" + next.id + "&t=" + next.seconds + "s";
    time = next;
    if (!ready) return;
    const run = rate() === 1;
    const now = performance.now();
    if (source !== time.id) {
      source = time.id;
      player.cueVideoById(source, time.seconds);
      playing = undefined;
      lastSeek = now;
    } else if (now - lastSeek > 1200 && Math.abs(player.getCurrentTime() - time.seconds) > (run ? 2 : .9)) {
      player.seekTo(time.seconds, true);
      lastSeek = now;
      if (!run) player.pauseVideo();
    }
    if (run !== playing) {
      playing = run;
      if (run) player.playVideo();
      else player.pauseVideo();
      status.textContent = run ? "Flight 16 replay · approximate sync" : "Video follows the mission at 1×";
    }
  }
  return { panel, sync, close };
}

export function missionGuide(current, setTime, rate, clockAnchor) {
  const webcast = flight16Replay(rate);
  const nasa = artemisReplay();
  const panel = $("guide"),
    highlights = $("guideHighlights"),
    gap = $("guideGap"),
    nextInfo = $("guideNextInfo"),
    audioStatus = $("guideAudioStatus");
  const film = $("guideFilm"),
    photo = $("guidePhoto"),
    retryMedia = $("guideRetryMedia"),
    voice = $("guideVoice"),
    speakers = $("guideSpeakers"),
    cc = $("guideCC"),
    subtitle = $("guideSubtitles");
  const radio = new Audio(),
    commentary = new Audio();
  const loop = track(radio),
    narration = track(commentary),
    video = track(film);
  const interview = $("guideInterview");
  const highlightChoices = new Map();
  let steps, activeMission, select, back, forward, continuousUntil, guideEnd;
  let index, inWindow, complete, previousTime, previousRate, previousAnchor;
  let calls,
    subtitles,
    captionsOn = false,
    loadingSubtitles = false,
    muted = false,
    shown,
    player, interviewTimeout, interviewReady = false,
    speaking = false,
    restart = false;
  const issuePanel = $("guideIssue");
  let issues = [], nextIssue, focus, releasedChapter;

  // The clock stops at the next event, even if a frame would jump past
  // several of them. A seek or resume starts a new interval, open on the
  // left so that resuming at the very same millisecond is safe.
  function seek(time) {
    focus = undefined;
    releasedChapter = undefined;
    if (!issuePanel.hidden) issuePanel.hidden = true;
    nextIssue = time == null ? undefined : issues.find(issue => issue.time > time);
  }
  function showIssue(issue) {
    focus = { key: issue.key };
    $("guideIssueTitle").textContent = issue.title;
    $("guideIssueText").textContent = issue.text;
    issuePanel.hidden = false;
    $("guideBody").scrollTop = 0;
  }
  $("guideIssueContinue").onclick = () => {
    const play = $("playReplay");
    play.click();
    play.focus({ preventScroll: true });
  };

  function playStep(i) {
    const step = steps[i];
    if (!step) return;
    if (!interview.hidden) stopInterview();
    const key = step.key ?? apollo11.events.findLast(([, time]) => time <= step.start)?.[0];
    followEvent(activeMission, key);
    previousTime = undefined;
    setTime(activeMission.start + step.start * 1000, 1);
  }
  function setHighlights(checked) {
    highlights.checked = checked;
    highlightChoices.set(activeMission, highlights.checked);
  }
  highlights.onchange = () => setHighlights(highlights.checked);
  $("guideRestart").onclick = () => playStep(complete ? 0 : index);
  $("guideResume").onclick = () => {
    setHighlights(true);
    playStep(index + 1);
  };
  $("guideContinuous").onclick = () => {
    setHighlights(false);
    setTime(current(), 1);
  };

  function setupNavigation(mission) {
    const chaptered = guides.has(mission);
    steps = guides.get(mission) ?? eventTour(mission);
    const notes = criticalIssues.get(mission);
    issues = notes ? mission.events.filter(([key]) => notes[key]).map(([key, t]) => ({
      key, time: mission.start + Math.round(1000 * t), ...notes[key],
    })) : [];
    guideEnd = mission.payloads ? steps.at(-1).end : mission.events.at(-1)[1];
    // Preserve the uninterrupted webcast through the upper stage cutoff.
    continuousUntil = mission.payloads ? steps.find(step => step.key === "seco").end : -Infinity;
    select = $(chaptered ? "guideChapters" : "guidedEvents");
    back = $(chaptered ? "guidePrev" : "eventBack");
    forward = $(chaptered ? "guideNext" : "eventForward");
    select.replaceChildren(...steps.map(({ title, start }, i) =>
      new Option(`${i + 1}. ${title} · ${clock(start)}`, i),
    ));
    select.onchange = () => playStep(select.selectedIndex);
    back.onclick = () => playStep(inWindow ? index - 1 : index);
    forward.onclick = () => playStep(index + 1);
    index = previousRate = undefined;
  }

  function navigation(t, i, active) {
    const step = steps[i], next = steps[i + 1];
    const finished = t >= guideEnd;
    if (i !== index || inWindow !== active || complete !== finished) {
      $("guideBody").scrollTop = 0;
      index = i;
      inWindow = active;
      complete = finished;
      const chaptered = guides.has(activeMission);
      const unit = chaptered ? "chapter" : "highlight";
      const label = active ? (chaptered ? "Chapter" : "Highlight") : "Previous " + unit;
      $("guideProgress").textContent = finished
        ? `Guide complete · ${steps.length} of ${steps.length}`
        : step
        ? `${label} ${i + 1} of ${steps.length}`
        : `Before the first ${unit}`;
      $("guideRestart").hidden = !active;
      $("guideRestart").textContent = finished ? "Replay guide" : "Restart " + unit;
      select.selectedIndex = i;
      guideArrow(back, "Previous " + unit, steps[active ? i - 1 : i]);
      guideArrow(forward, "Next " + unit, next);
      gap.hidden = active || !next;
      $("eventExplanation").hidden = chaptered || !active;
      if (!chaptered && active) $("eventExplanation").textContent = step.caption;
    }
    if (!gap.hidden) {
      const remaining = clock(Math.ceil(next.start - t)).slice(2);
      const text = `Next · ${next.title} at ${clock(next.start)} (in ${remaining})`;
      if (nextInfo.textContent !== text) nextInfo.textContent = text;
    }
  }

  function stopInterview() {
    clearTimeout(interviewTimeout);
    interviewTimeout = undefined;
    const old = player;
    player = null;
    old?.destroy();
    interviewReady = false;
    speaking = restart = false;
    interview.replaceChildren();
    interview.hidden = true;
    $("guideLink").hidden = true;
    $("guideWatch").textContent = "Watch Jay Foster · NASA on YouTube";
    shown = undefined;
  }
  function failedInterview() {
    stopInterview();
    $("guideLink").hidden = false;
    $("guideWatch").textContent = "Interview unavailable · Retry";
  }
  function pauseInterview() {
    restart = true;
    clearTimeout(interviewTimeout);
    interviewTimeout = undefined;
    player.pauseVideo();
  }
  function finishInterview() {
    const next = chapters.indexOf(shown) + 1;
    stopInterview();
    if (highlights.checked && rate() === 1 && elapsed(current()) >= chapters[next].start)
      playStep(next);
  }
  $("guideWatch").onclick = async () => {
    if (!interview.hidden) return finishInterview();
    $("guideInclude").checked = false;
    film.hidden = true;
    retryMedia.hidden = true;
    if (rate() !== 1) setTime(current(), 1);
    interview.hidden = $("guideLink").hidden = false;
    $("guideWatch").textContent = "Close interview";
    const mount = document.createElement("div");
    interview.replaceChildren(mount);
    interviewTimeout = setTimeout(failedInterview, 12000);
    try {
      const YT = await loadYouTube();
      if (!mount.isConnected) return;
      player = new YT.Player(mount, {
        videoId: "EBnZZw3Ko7c",
        playerVars: { playsinline: 1, autoplay: 1 },
        events: {
          onReady: ({ target }) => {
            if (player !== target) return;
            interviewReady = true;
            if (muted) target.mute();
            if (rate() !== 1) pauseInterview();
          },
          onStateChange: ({ data, target }) => {
            if (target !== player) return;
            speaking = data === YT.PlayerState.PLAYING;
            if (speaking) {
              interviewReady = true;
              clearTimeout(interviewTimeout);
              interviewTimeout = undefined;
            } else if (data === YT.PlayerState.BUFFERING && !restart && !interviewTimeout)
              interviewTimeout = setTimeout(failedInterview, 12000);
            if (data === YT.PlayerState.ENDED) finishInterview();
          },
          onError: ({ target }) => { if (player === target) failedInterview(); },
          onAutoplayBlocked: ({ target }) => { if (player === target) failedInterview(); },
        },
      });
    } catch {
      if (mount.isConnected) failedInterview();
    }
  };

  // The system view hides the guide and doesn't run its frame loop. Release
  // embedded players, then resync local media when the guide returns.
  function suspend() {
    if (panel.hidden) return;
    if (!interview.hidden) stopInterview();
    webcast.close();
    nasa.pause();
    film.pause();
    radio.pause();
    commentary.pause();
    previousTime = previousRate = undefined;
    seek();
  }

  function close() {
    suspend();
    panel.hidden = true;
    steps = activeMission = null;
    issues = [];
    webcast.panel.hidden = true;
    nasa.close();
    $("guideInclude").checked = false;
    $("guideStart").setAttribute("aria-pressed", "false");
    shown = undefined;
    $("guideStory").hidden = true;
    beaconDisplay(false);
    $("guideLink").hidden = true;
    $("guideWatch").textContent = "Watch Jay Foster · NASA on YouTube";
    photo.removeAttribute("src");
    video.clear();
    narration.clear();
    loop.clear();
  }
  $("guideClose").onclick = () => {
    const returnFocus = panel.contains(document.activeElement);
    close();
    if (returnFocus) $("guideStart").focus({ preventScroll: true });
  };
  cc.onclick = async () => {
    captionsOn = !captionsOn;
    cc.setAttribute("aria-pressed", String(captionsOn));
    cc.title = captionsOn ? "Hide comms subtitles" : "Show comms subtitles";
    subtitle.hidden = !captionsOn;
    subtitle.textContent = "";
    if (!captionsOn) return;
    if (calls === null) loadRadioIndex();
    if (subtitles || loadingSubtitles) return;
    loadingSubtitles = true;
    try {
      const response = await fetch(archive + "subtitles.json");
      if (!response.ok) throw new Error(response.statusText);
      subtitles = await response.json();
    } catch {
      // The audio and speaker index remain usable. Toggle CC to retry.
      subtitles = null;
    } finally {
      loadingSubtitles = false;
    }
  };

  async function loadRadioIndex() {
    calls = undefined;
    try {
      const response = await fetch(archive + "radio.json");
      if (!response.ok) throw new Error(response.statusText);
      calls = await response.json();
    } catch {
      calls = null;
    }
  }
  function startApollo(fresh) {
    if (!calls) loadRadioIndex();
    if (fresh) playStep(0);
    frame(current(), apollo11, false);
  }
  $("guideSound").onclick = () => {
    muted = !muted;
    $("guideSound").title = muted ? "Unmute guide audio" : "Mute guide audio";
    $("guideSound").setAttribute("aria-label", $("guideSound").title);
    $("guideSound").classList.toggle("muted", muted);
    if (muted) player?.mute?.();
    else player?.unMute?.();
    radio.muted = commentary.muted = muted;
    if (!muted) {
      loop.clear();
      narration.clear();
      frame(current(), activeMission, false);
    }
  };

  function unavailableMedia(element) {
    if (!shown?.media || element.hidden || !interview.hidden) return;
    element.hidden = true;
    retryMedia.textContent = (element === film ? "Film" : "Photo") + " unavailable · Retry";
    retryMedia.hidden = false;
  }
  photo.onerror = () => unavailableMedia(photo);
  film.onerror = () => unavailableMedia(film);
  retryMedia.onclick = () => {
    const chapter = shown;
    video.clear();
    photo.removeAttribute("src");
    shown = undefined;
    story(chapter);
  };

  function story(chapter) {
    if (shown === chapter) return;
    shown = chapter;
    retryMedia.hidden = true;
    $("guideStory").hidden = !chapter;
    film.hidden = photo.hidden = true;
    if (!chapter) return;
    const { media, title, caption } = chapter;
    $("guideTitle").textContent = title;
    $("guideCaption").textContent = caption;
    $("guideQueue").hidden = media !== "launch.mp4";
    $("guideWatch").hidden = media !== "spectators.mp4";
    if ($("guideWatch").hidden) {
      $("guideLink").hidden = true;
      $("guideWatch").textContent = "Watch Jay Foster · NASA on YouTube";
    }
    const still = media && !media.endsWith(".mp4");
    $("guideCredit").textContent = chapter.credit ?? (still
      ? "NASA · " + media
      : media === "step.mp4"
        ? "NASA TV"
        : media
          ? "NASA film"
          : "Flight log");
    if (still) {
      photo.src = activeMission === wrightFlyer ? "/missions/" + media
        : activeMission === sputnik1 ? "/sputnik/" + media : archive + media + ".jpg";
      photo.alt = chapter.alt ?? title;
      photo.hidden = false;
    } else if (media) film.hidden = false;
  }

  function showSpeakers(voices, channel, status) {
    const rows = speakers.children;
    const count = Math.max(1, voices.length);
    while (rows.length > count) speakers.lastElementChild.remove();
    while (rows.length < count) {
      const row = document.createElement("div");
      row.append(document.createElement("small"), document.createElement("span"));
      speakers.append(row);
    }
    for (let i = 0; i < count; i++) {
      const [source, name] = rows[i].children;
      const current = voices[i]?.channel ?? channel;
      const heading = current === voices[i - 1]?.channel ? "" : current;
      const label = voices[i]?.speaker ?? status;
      if (source.textContent !== heading) source.textContent = heading;
      if (name.textContent !== label) name.textContent = label;
    }
    voice.classList.toggle("speaking", voices.length > 0);
  }

  function sputnikStory(t, chapter, speed) {
    story(chapter);
    const cue = beaconCue(t);
    if (cue == null) loop.clear();
    else loop.sync("/sputnik/beacon.mp3", cue, speed === 1 && !muted);
    const transmitting = t >= sputnikEvents.deploy && t < sputnikEvents.silent;
    const waveform = ["deploy", "return", "tracking"].includes(chapter?.key);
    beaconDisplay(waveform, cue ?? (waveform && t >= sputnikEvents[chapter.key] ? 4.392 : 0));
    const status = !transmitting ? (t < sputnikEvents.deploy ? "Awaiting release" : "Radio silent")
      : muted ? "Muted" : cue == null ? "20 / 40 MHz" : loop.failed() ? "Unavailable"
      : !speed ? "Paused" : speed !== 1 ? "Listen at 1×" : "Receiving";
    const voices = !muted && speed === 1 && loop.active() ? [{ channel: "PS-1", speaker: status }] : [];
    showSpeakers(voices, "PS-1", status);
  }

  function frame(date, mission, live) {
    if (panel.hidden) return;
    if (mission !== activeMission || live) return close();
    // Rejoin the current interval on returning from the system view.
    if (previousTime == null && !nextIssue && issuePanel.hidden && issues.length) seek(+date);
    const t = (+date - mission.start) / 1000,
      speed = rate(),
      playing = speed === 1;
    const i = steps.findLastIndex(step => step.start <= t);
    const active = i >= 0 && (t < steps[i].end || t >= guideEnd);
    // setTime changes the clock anchor. Frame delays do not, even if the tab
    // was in the background for several seconds. A simple pause keeps its time.
    const anchor = clockAnchor();
    const jump = previousTime != null && previousAnchor !== anchor &&
      (speed === previousRate || Math.abs(t - previousTime) > 2);
    previousAnchor = anchor;
    // A manual seek during playback stays put, even deep in a gap. Only
    // skip on crossing the window boundary or resuming at normal speed.
    const crossed = i >= 0 && !jump && previousTime < steps[i].end;
    const resumed = !jump && previousRate != null && previousRate !== 1 && playing;
    previousTime = t;
    previousRate = speed;
    if (!interview.hidden && (jump || (speed && !playing))) stopInterview();
    if (interviewTimeout && t >= shown.end) failedInterview();
    if (!playing && interviewReady && !restart && (speaking || interviewTimeout)) {
      pauseInterview();
    } else if (playing && restart) {
      restart = false;
      interviewTimeout = setTimeout(failedInterview, 12000);
      player.playVideo();
    }
    if (interview.hidden && !active && playing && highlights.checked && t >= continuousUntil) {
      if ((crossed || resumed) && steps[i + 1]) return playStep(i + 1);
    }
    if (interview.hidden) navigation(t, i, active);
    if (mission === artemis1) nasa.sync(artemisVideo(t), speed, mission);
    else if (mission === artemis2) nasa.sync(artemis2Video(t), speed, mission);
    if (guides.has(mission) && mission !== apollo11 && mission !== sputnik1) return story(active ? steps[i] : null);
    if (mission === sputnik1) return sputnikStory(t, active ? steps[i] : null, speed);
    if (mission !== apollo11) {
      if (mission.id === "starlink313") webcast.sync(t);
      return;
    }
    const chapter = active ? chapters[i] : null;
    if (interview.hidden) story(chapter);
    // Show the launch-day crowd first, then bring in the optional oral history.
    if (
      playing &&
      interview.hidden &&
      $("guideInclude").checked &&
      chapter?.media === "spectators.mp4" &&
      t >= chapter.start + 8
    ) {
      $("guideWatch").click();
    }
    const movie = !film.hidden && chapter?.media?.endsWith(".mp4");
    video.sync(
      movie ? archive + chapter.media : undefined,
      movie ? t - chapter.start : 0,
      playing,
    );
    if (movie && video.failed()) unavailableMedia(film);
    const audio = radioAt(t, chapter);
    const countdown = t >= -30 && t < 12;
    const audible = playing && !muted;
    narration.sync(
      countdown ? archive + "countdown.mp3" : undefined,
      t + 30,
      audible,
    );
    // Voice-over gets priority. Bring up the radio again as soon as it ends.
    const narrating = narration.active();
    const volume = speaking || narrating ? 0.16 : 1;
    if (radio.volume !== volume) radio.volume = volume;
    if (audio && (audible || radio.getAttribute("src") === audio.src))
      loop.sync(audio.src, t - audio.start, audible);
    else loop.clear();

    // Prefer each recording's clock while synchronised. Local captions
    // remain readable during a seek, outage or muted/paused playback.
    const readAlong = captionsOn && (playing || !speed);
    const interviewing = speaking || restart;
    const receiving = audible && loop.active();
    const radioTime = receiving ? audio.start + radio.currentTime : t;
    const unavailable = loop.failed() || narration.failed();
    const fallback = readAlong && audible && !interviewing &&
      ((audio && !receiving && calls && subtitles) || (countdown && !narrating));
    const notice = fallback
      ? (unavailable ? "Audio unavailable · " : "") + "Captions follow replay time"
      : "";
    if (audioStatus.textContent !== notice) {
      audioStatus.textContent = notice;
      audioStatus.hidden = !notice;
    }
    const voices = [];
    let channel = audio ? radioChannelAt(radioTime) : "";
    if (interviewing) {
      channel = "Interview";
      if (audible && speaking) voices.push({ channel, speaker: "Jay Foster" });
    }
    if (countdown && !interviewing) {
      channel = "NASA PAO";
      if (narrating || readAlong) {
        const position = narrating ? commentary.currentTime : t + 30;
        const speaker = countdownSpeakerAt(position);
        if (speaker) voices.push({
          channel,
          speaker,
          subtitle: countdownSubtitleAt(position),
        });
      }
    }
    if (audio && (receiving || readAlong)) {
      voices.push(...radioVoicesAt(calls, radioTime, captionsOn ? subtitles : undefined));
    }

    if (captionsOn) {
      const lines = voices.filter((v) => v.subtitle);
      const hide = interviewing && !lines.length;
      if (subtitle.hidden !== hide) subtitle.hidden = hide;
      let text = lines.map((v) =>
        voices.length > 1 ? v.speaker + " — " + v.subtitle : v.subtitle,
      ).join("\n");
      if (!text && audio && !countdown && !hide) {
        if (subtitles === null || calls === null) text = "Subtitles unavailable · Toggle CC to retry";
        else if (loadingSubtitles || !calls) text = "Loading subtitles…";
      }
      if (subtitle.textContent !== text) subtitle.textContent = text;
    }
    const status = muted
      ? "Muted"
      : !speed
        ? "Paused"
        : !playing
          ? "Audio at 1×"
          : unavailable
            ? "Audio unavailable"
            : channel
              ? "Listening"
              : "Radio quiet";
    showSpeakers(voices, channel, status);
  }
  function start(mission, { fresh = false } = {}) {
    if (!panel.hidden) {
      close();
      if (!fresh) return;
    }
    activeMission = mission;
    highlights.checked = highlightChoices.get(mission) ?? true;
    const apollo = mission === apollo11;
    const chaptered = guides.has(mission);
    $("guideCC").hidden = !apollo;
    voice.title = apollo ? "Audio channels and estimated speakers or call signs" : "Sputnik radio beacon";
    subtitle.hidden = !apollo || !captionsOn;
    audioStatus.hidden = true;
    audioStatus.textContent = "";
    for (const id of [
      "apolloGuide", "apolloNavigation",
    ])
      $(id).hidden = !chaptered;
    $("guideSound").hidden = voice.hidden = !apollo && mission !== sputnik1;
    for (const id of ["eventGuide", "eventHint"])
      $(id).hidden = chaptered;
    panel.hidden = false;
    $("guideStart").setAttribute("aria-pressed", "true");
    setupNavigation(mission);
    if (apollo) return startApollo(fresh);
    webcast.panel.hidden = mission.id !== "starlink313";
    if (mission === sputnik1) radio.volume = .65;
    if (chaptered && fresh) playStep(0);
    else seek(current());
    frame(current(), mission, false);
  }
  return {
    frame, start, suspend, seek, showIssue,
    nextIssue: mission => mission === activeMission ? nextIssue : undefined,
    issueFor: key => issues.find(issue => issue.key === key),
    get focus() { return focus; },
    // Export samples the guide without advancing its UI or skipping gaps.
    chapterAt(mission, t) {
      if (mission !== activeMission || !steps || focus || !issuePanel.hidden) return;
      const step = steps.findLast(step => step.start <= t);
      if (step && step !== releasedChapter && t < step.end) return step;
    },
    releaseCamera(zoom = false) {
      focus = undefined;
      releasedChapter = zoom ? steps?.[index] : undefined;
    },
  };
}
