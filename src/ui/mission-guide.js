import { apollo11, events } from "../spacecraft/apollo-events.mjs";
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
const elapsed = (ms) => (ms - apollo11.start) / 1000;
const chapterIndex = (t) => chapters.findLastIndex((c) => c.start <= t);

// Text tours use the replay's own event times, including the predicted
// Griffin timeline. Leave time before each event to see it happen.
function eventTour(mission, setTime, rate, highlights) {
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
  const steps = mission.events.filter(([key]) => notes[key]);
  const select = $("guidedEvents");
  select.replaceChildren(...steps.map(([, , label], i) => new Option(label, i)));
  const start = (i) => steps[i][1] - (i ? 4 : 0);
  const jump = (i) => {
    followEvent(mission, steps[i][0]);
    setTime(mission.start + start(i) * 1000, 1);
  };
  select.onchange = () => jump(select.selectedIndex);
  $("eventBack").onclick = () => jump(select.selectedIndex - 1);
  $("eventForward").onclick = () => jump(select.selectedIndex + 1);
  const continuousUntil = mission.payloads ? steps.find(([key]) => key === "seco")[1] + 4 : -Infinity;
  let last, previous, skipping = false;
  return (date) => {
    const t = (+date - mission.start) / 1000;
    const i = Math.max(0, steps.findLastIndex((_, index) => start(index) <= t));
    if (last !== i) {
      last = i;
      select.selectedIndex = i;
      $("eventExplanation").textContent = notes[steps[i][0]];
      $("eventBack").disabled = !i;
      $("eventForward").disabled = i === steps.length - 1;
    }
    const stop = steps[i][1] + 20;
    // Leave the webcast cuts intact from countdown through ship cutoff.
    const enabled = highlights.checked && rate() === 1 && t >= continuousUntil;
    // Resume highlights from a gap, but leave manual seeks alone while
    // playback continues. Never advance the clock during pause or rewind.
    const crossed = previous < stop && t - previous < 3;
    if (enabled && t >= stop && (!skipping || crossed) && i + 1 < steps.length)
      jump(i + 1);
    skipping = enabled;
    previous = t;
  };
}

// Use the simulation clock even after a scrub, a dropped frame or a slow load.
// Avoid replacing an in-flight seek with another seek every animation frame.
function track(element) {
  let source,
    blocked = false;
  function sync(src, offset, playing) {
    if (src !== source) {
      element.pause();
      blocked = false;
      source = src;
      if (src) element.src = src;
      else {
        element.removeAttribute("src");
        element.load();
      }
    }
    if (!src) return;
    if (!playing && !element.paused) element.pause();
    if (
      !element.seeking &&
      Math.abs(offset - element.currentTime) > (playing ? 0.32 : 0.08)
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
      source &&
      !element.paused &&
      !element.ended &&
      !element.seeking &&
      element.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA,
  };
}

// Only contact YouTube after the viewer explicitly opens a video.
let youtube;
function loadYouTube() {
  return (youtube ??= new Promise((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT);
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      youtube = undefined;
      reject();
    };
    document.head.append(script);
  }));
}

// The guide owns the simulation clock. Loading a recording never delays a
// highlight or changes the viewer's replay speed.
function flight16Replay(rate) {
  const panel = $("flight16Replay"), button = $("flight16Watch");
  const host = $("flight16Player"), link = $("flight16Link"), status = $("flight16Status");
  let player, source, time, playing, lastSeek, ready = false;
  function close() {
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
      source = time.id;
      player = new YT.Player(mount, {
        videoId: source,
        playerVars: { playsinline: 1, start: time.seconds },
        events: {
          onReady: ({ target }) => {
            if (player !== target) return;
            target.mute();
            ready = true;
            lastSeek = -Infinity;
          },
          onError: ({ target }) => { if (player === target) failed(); },
        },
      });
    } catch { if (mount.isConnected) failed(); }
  };
  function sync(t) {
    const next = flight16Video(t);
    if (!next.available) {
      if (!host.hidden) close();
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

export function missionGuide(current, setTime, rate) {
  const webcast = flight16Replay(rate);
  const panel = $("guide"),
    select = $("guideChapters"),
    highlights = $("guideHighlights");
  const film = $("guideFilm"),
    photo = $("guidePhoto"),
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
  let tour, activeMission;
  let calls,
    subtitles,
    captionsOn = false,
    loadingSubtitles = false,
    muted = false,
    shown,
    previousTime,
    player,
    speaking = false,
    restart = false;
  const placeholder = new Option("Jump to a chapter…", "");
  placeholder.disabled = true;
  select.add(placeholder);
  chapters.forEach((chapter, i) =>
    select.add(
      new Option(`${i + 1}. ${chapter.title}  ·  ${clock(chapter.start)}`, i),
    ),
  );
  const playChapter = (i) => {
    if (!chapters[i]) return;
    if (!interview.hidden) stopInterview();
    previousTime = undefined;
    setTime(apollo11.start + chapters[i].start * 1000, 1);
  };
  select.onchange = () => {
    if (select.value !== "") playChapter(+select.value);
    select.blur();
  };
  $("guideNext").onclick = () =>
    playChapter(
      (shown ? chapters.indexOf(shown) : chapterIndex(elapsed(current()))) + 1,
    );
  $("guidePrev").onclick = () =>
    playChapter(
      shown ? chapters.indexOf(shown) - 1 : chapterIndex(elapsed(current())),
    );
  highlights.onchange = () => {
    highlightChoices.set(activeMission, highlights.checked);
    if (!tour && highlights.checked && !shown)
      playChapter((chapterIndex(elapsed(current())) + 1) % chapters.length);
  };

  function stopInterview() {
    player?.destroy();
    player = null;
    speaking = restart = false;
    interview.replaceChildren();
    interview.hidden = true;
    $("guideLink").hidden = true;
    $("guideWatch").textContent = "Watch Jay Foster · NASA on YouTube";
    shown = undefined;
  }
  function finishInterview() {
    const next = chapters.indexOf(shown) + 1;
    stopInterview();
    if (highlights.checked && elapsed(current()) >= chapters[next].start)
      playChapter(next);
  }
  $("guideWatch").onclick = async () => {
    if (!interview.hidden) return finishInterview();
    $("guideInclude").checked = false;
    film.hidden = true;
    if (rate() !== 1) setTime(current(), 1);
    interview.hidden = $("guideLink").hidden = false;
    $("guideWatch").textContent = "Close interview";
    const mount = document.createElement("div");
    interview.replaceChildren(mount);
    try {
      const YT = await loadYouTube();
      if (!mount.isConnected) return;
      player = new YT.Player(mount, {
        videoId: "EBnZZw3Ko7c",
        playerVars: { playsinline: 1, autoplay: 1 },
        events: {
          onReady: ({ target }) => {
            if (muted) target.mute();
            if (rate() !== 1) target.pauseVideo();
          },
          onStateChange: ({ data, target }) => {
            if (target !== player) return;
            speaking = data === YT.PlayerState.PLAYING;
            if (data === YT.PlayerState.ENDED) finishInterview();
          },
          onError: () => {
            speaking = false;
          },
        },
      });
    } catch {
      if (mount.isConnected) mount.textContent = "Interview unavailable here.";
    }
  };

  function close() {
    panel.hidden = true;
    tour = activeMission = null;
    webcast.close();
    webcast.panel.hidden = true;
    $("guideInclude").checked = false;
    $("guideStart").setAttribute("aria-pressed", "false");
    stopInterview();
    video.clear();
    narration.clear();
    loop.clear();
    previousTime = undefined;
  }
  $("guideClose").onclick = close;
  cc.onclick = async () => {
    captionsOn = !captionsOn;
    cc.setAttribute("aria-pressed", String(captionsOn));
    cc.title = captionsOn ? "Hide comms subtitles" : "Show comms subtitles";
    subtitle.hidden = !captionsOn;
    subtitle.textContent = "";
    if (!captionsOn || subtitles || loadingSubtitles) return;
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

  function startApollo() {
    if (!calls)
      fetch(archive + "radio.json")
        .then((r) => r.json())
        .then((data) => {
          calls = data;
        })
        .catch(() => {
          calls = null;
        });
    const t = elapsed(current());
    if (t < 90 || t >= events.end) playChapter(0);
    else if (highlights.checked) {
      const i = chapterIndex(t);
      playChapter(t < chapters[i].end ? i : i + 1);
    }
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
      frame(current(), apollo11, false);
    }
  };

  function story(chapter, i) {
    if (chapter && shown === chapter) return;
    $("guidePrev").disabled = i < 0 || (i === 0 && !!chapter);
    $("guideNext").disabled = i >= chapters.length - 1;
    if (shown === chapter) return;
    shown = chapter;
    $("guideStory").hidden = !chapter;
    select.value = chapter ? i : "";
    film.hidden = photo.hidden = true;
    if (!chapter) return;
    const { media, title, caption } = chapter;
    $("guideTitle").textContent = title;
    $("guideCaption").textContent = caption;
    $("guideQueue").hidden = media !== "launch.mp4";
    $("guideWatch").hidden = media !== "spectators.mp4";
    const still = media && !media.endsWith(".mp4");
    $("guideCredit").textContent = still
      ? "NASA · " + media
      : media === "step.mp4"
        ? "NASA TV"
        : media
          ? "NASA film"
          : "Flight log";
    if (still) {
      photo.src = archive + media + ".jpg";
      photo.alt = title;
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

  function frame(date, mission, live) {
    if (panel.hidden) return;
    if (mission !== activeMission || live) return close();
    if (tour) {
      if (mission.id === "starlink313") webcast.sync((+date - mission.start) / 1000);
      return tour(date);
    }
    const t = elapsed(date),
      speed = rate(),
      playing = speed === 1;
    const i = chapterIndex(t);
    const chapter = i >= 0 && t < chapters[i].end ? chapters[i] : null;
    const jump =
      previousTime != null && (t < previousTime - 0.1 || t > previousTime + 2);
    previousTime = t;
    if (!interview.hidden && (jump || (speed && !playing))) stopInterview();
    if (!playing && speaking) {
      restart = true;
      player.pauseVideo();
    } else if (playing && restart) {
      restart = false;
      player.playVideo();
    }
    if (
      interview.hidden &&
      playing &&
      highlights.checked &&
      !jump &&
      shown &&
      !chapter &&
      t >= shown.end
    ) {
      if (i === chapters.length - 1) {
        setTime(apollo11.start + events.end * 1000, 0);
        return;
      }
      // Never initiate a remote tape request on the frame between highlights.
      return playChapter(i + 1);
    }
    if (interview.hidden) story(chapter, i);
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
    const movie = interview.hidden && chapter?.media?.endsWith(".mp4");
    video.sync(
      movie ? archive + chapter.media : undefined,
      movie ? t - chapter.start : 0,
      playing,
    );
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

    // Each recording has its own clock, including the quieter radio
    // underneath the countdown or interview. Muted and paused CC follows
    // the replay clock because the media elements are stopped.
    const readAlong = captionsOn && ((muted && playing) || !speed);
    const interviewing = speaking || restart;
    const receiving = audible && loop.active();
    const radioTime = receiving ? audio.start + radio.currentTime : t;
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
        if (subtitles === null || calls === null) text = "Subtitles unavailable";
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
          : loop.failed() || narration.failed()
            ? "Audio unavailable"
            : channel
              ? "Listening"
              : "Radio quiet";
    showSpeakers(voices, channel, status);
  }
  function start(mission) {
    if (!panel.hidden) return close();
    activeMission = mission;
    highlights.checked = highlightChoices.get(mission) ?? true;
    const apollo = mission === apollo11;
    for (const id of [
      "apolloGuide", "guideCC", "guideSound", "guideVoice", "apolloNavigation",
    ])
      $(id).hidden = !apollo;
    for (const id of ["eventGuide", "eventExplanation", "eventHint"])
      $(id).hidden = apollo;
    panel.hidden = false;
    $("guideStart").setAttribute("aria-pressed", "true");
    if (apollo) return startApollo();
    tour = eventTour(mission, setTime, rate, highlights);
    webcast.panel.hidden = mission.id !== "starlink313";
    frame(current(), mission, false);
  }
  return { frame, start };
}
