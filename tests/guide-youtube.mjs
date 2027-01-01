// Install in the browser context. Exercise the real guide without network
// access, adverts or reliance on a third-party account or player state.
export function installYouTubeDouble() {
  window.YT = {
    Player: class {
      constructor(node, { videoId, playerVars, events }) {
        this.frame = document.createElement("iframe");
        node.replaceWith(this.frame);
        this.cueVideoById(videoId, playerVars.start);
        queueMicrotask(() => events.onReady({ target: this }));
      }
      cueVideoById(id, t) {
        this.frame.dataset.video = id;
        this.seekTo(t);
      }
      getCurrentTime() {
        return this.time;
      }
      seekTo(t) {
        this.time = t;
        this.frame.dataset.seconds = t;
      }
      mute() {
        this.frame.dataset.muted = "yes";
      }
      pauseVideo() {
        this.frame.dataset.playing = "no";
      }
      playVideo() {
        this.frame.dataset.playing = "yes";
      }
      destroy() {
        this.frame.remove();
        window.playerDestroyed = true;
      }
    },
  };
}
