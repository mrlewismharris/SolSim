const $ = (id) => document.getElementById(id);

// Use the simulation clock even after a scrub, a dropped frame or a slow load.
// Avoid replacing an in-flight seek with another seek every animation frame.
export function track(element, { playingTolerance = .32, pausedTolerance = .08 } = {}) {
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
export function archiveReplay() {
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
    enabled = true;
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
    if (clip.silent && !film.muted) mute(true);
    const label = (clip.source ?? "NASA TV") + " · " + clip.title + " ↗";
    if (recording !== clip.id || source.textContent !== label) {
      recording = clip.id;
      film.setAttribute("aria-label", "NASA " + mission.title + " · " + clip.title);
      source.href = clip.href ?? "https://images.nasa.gov/details/" + clip.id;
      source.textContent = label;
    }
    const fast = speed !== 0 && speed !== 1;
    if (enabled && !fast) {
      movie.sync(clip.src, clip.seconds, speed === 1, clip.end);
      // Correct smaller decoding delays without flushing the video
      // buffer at every cut. A scrub still goes straight to the frame.
      const lag = clip.seconds - film.currentTime;
      const nudge = speed === 1 && film.readyState >= 3 && Math.abs(lag) > .04 ? Math.sign(lag) * .04 : 0;
      const rate = (clip.rate ?? 1) + nudge;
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
    if (film.hidden !== hide) film.hidden = hide;
    const silent = hide || !!clip.silent;
    if (sound.hidden !== silent) sound.hidden = silent;
    if (toggle.getAttribute("aria-expanded") !== String(!hide))
      toggle.setAttribute("aria-expanded", String(!hide));
    return !hide && film.readyState >= 2;
  }
  return { sync, close, pause: () => film.pause() };
}

// Only contact YouTube after the viewer explicitly opens a video.
let youtube;
export function loadYouTube() {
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

// Opening the player opts into this guide's webcast. Unmount it in gaps
// so a short excerpt cannot continue into unrelated footage or end cards.
export function webcastReplay() {
  const panel = $("flight16Replay"), button = $("flight16Watch");
  const host = $("flight16Player"), link = $("flight16Link"), status = $("flight16Status");
  let player, source, clip, met, speed, lastSeek, readyTimer, linkSecond;
  let enabled = false, ready = false, suspended = false;
  const atNormalSpeed = "Video follows the mission at 1×";

  function unload() {
    clearTimeout(readyTimer);
    const old = player;
    player = source = undefined;
    ready = suspended = false;
    old?.destroy();
    host.replaceChildren();
    host.hidden = true;
    status.textContent = "";
    button.textContent = clip?.excerpt ? "Watch TV excerpt" : "Watch webcast";
    button.setAttribute("aria-expanded", "false");
  }
  function close() {
    enabled = false;
    unload();
    clip = undefined;
    panel.hidden = true;
  }
  function failed() {
    enabled = false;
    unload();
    status.textContent = "Player unavailable. Retry or use the link to watch on YouTube.";
  }
  async function open() {
    host.hidden = false;
    $("guideBody").scrollTop = 0;
    button.setAttribute("aria-expanded", "true");
    button.textContent = clip.excerpt ? "Close excerpt" : "Close webcast";
    status.textContent = "Loading YouTube…";
    const mount = document.createElement("div");
    host.replaceChildren(mount);
    try {
      const YT = await loadYouTube();
      if (!mount.isConnected) return;
      readyTimer = setTimeout(failed, 10000);
      source = clip.id;
      player = new YT.Player(mount, {
        videoId: source,
        playerVars: {
          playsinline: 1, start: Math.floor(clip.seconds),
          ...(clip.end != null ? { end: Math.ceil(clip.end) } : {}),
        },
        events: {
          onReady: ({ target }) => {
            if (player !== target) return;
            clearTimeout(readyTimer);
            target.mute();
            ready = true;
            align(true);
          },
          onError: ({ target }) => { if (player === target) failed(); },
          onAutoplayBlocked: ({ target }) => { if (player === target) failed(); },
        },
      });
    } catch { if (mount.isConnected) failed(); }
  }
  button.onclick = () => {
    enabled = !enabled;
    if (enabled) open();
    else unload();
  };

  function align(force) {
    const now = performance.now();
    const run = speed === 1;
    // An iframe can be ready while the video is still unstarted (−1),
    // cued (5), or buffering (3). Repeated seeks during startup can keep
    // larger recordings from ever displaying their first frame.
    const state = player.getPlayerState?.();
    const waiting = state === -1 || state === 5 || state === 3;
    const note = !run ? atNormalSpeed
      : waiting ? "Waiting for YouTube… The link opens this moment directly." : "Approximate sync · 1×";
    if (status.textContent !== note) status.textContent = note;
    if (source !== clip.id) {
      source = clip.id;
      player.cueVideoById(source, clip.seconds);
    } else if (waiting) {
      if (!force) return;
    } else if (force || (now - lastSeek > 1200 &&
      Math.abs(player.getCurrentTime() - clip.seconds) > (run ? .7 : .15))) {
      player.seekTo(clip.seconds, true);
    } else return;
    lastSeek = now;
    if (run) player.playVideo();
    else player.pauseVideo();
  }
  function sync(next, t, rate, jump) {
    if (!next) {
      if (!host.hidden || status.textContent) unload();
      if (!panel.hidden) panel.hidden = true;
      clip = undefined;
      return;
    }
    if (panel.hidden) panel.hidden = false;
    const changed = next.id !== clip?.id;
    const second = Math.floor(next.seconds);
    if (changed || second !== linkSecond) {
      linkSecond = second;
      link.href = "https://www.youtube.com/watch?v=" + next.id + "&t=" + second + "s";
    }
    // Seeking straight from one excerpt to another can change the end
    // marker within a single upload. Give YouTube the new playback bounds.
    if (!host.hidden && next.end !== clip?.end) unload();
    if (changed || next.title !== clip.title) {
      if (!enabled) {
        button.textContent = next.excerpt ? "Watch TV excerpt" : "Watch webcast";
        status.textContent = "";
      }
      link.textContent = next.source + " · " + next.title + " ↗";
      host.setAttribute("aria-label", next.title);
    }
    // Catch countdown holds and clock resets even when the same ID spans
    // both shots. Use fractional offsets for the player, whole seconds for links.
    const reset = changed || jump || speed !== rate ||
      Math.abs(next.seconds - clip.seconds - (t - met)) > .1;
    clip = next;
    met = t;
    speed = rate;
    const fast = rate !== 0 && rate !== 1;
    if (button.disabled !== (fast && !enabled)) button.disabled = fast && !enabled;
    if (fast && !suspended) {
      if (!host.hidden) unload();
      suspended = true;
      status.textContent = atNormalSpeed;
      if (enabled) button.textContent = clip.excerpt ? "Close excerpt" : "Close webcast";
    } else if (!fast && suspended) {
      suspended = false;
      status.textContent = "";
    }
    if (!enabled || fast) return;
    if (host.hidden) open();
    else if (ready) align(reset);
    return ready;
  }
  return { sync, close };
}
