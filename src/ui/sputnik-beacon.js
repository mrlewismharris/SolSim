// Peak amplitude per 40 ms of NASA's 4.392 s Sputnik excerpt, normalised
// across both channels. The cursor follows the same clock as the player.
const peaks = [
  7, 28, 38, 35, 32, 31, 11, 13, 13, 11, 26, 13, 15, 13, 15, 11, 11, 50, 49, 50, 60, 63,
  56, 12, 11, 13, 11, 11, 13, 11, 14, 12, 16, 12, 13, 13, 18, 76, 86, 90, 98, 84, 21, 11,
  15, 13, 11, 15, 11, 11, 13, 14, 13, 12, 10, 13, 91, 99, 99, 100, 99, 11, 10, 10, 13, 15,
  14, 10, 12, 11, 13, 13, 12, 20, 90, 91, 91, 91, 93, 73, 11, 12, 10, 11, 12, 17, 13, 15,
  11, 13, 11, 18, 77, 70, 77, 71, 66, 19, 12, 12, 12, 11, 9, 12, 10, 12, 10, 17, 10, 7,
];

const display = document.getElementById("sputnikBeacon");
const canvas = display.querySelector("canvas");
const ctx = canvas.getContext("2d");
export function beaconDisplay(show, elapsed) {
  if (display.hidden === show) display.hidden = !show;
  if (!show) return;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const x = elapsed * 125;
  for (let i = 0; i < peaks.length; i++) {
    const height = Math.max(2, peaks[i] * .64);
    ctx.fillStyle = 5*i <= x ? "#70ebc2" : "#557e95";
    ctx.fillRect(5*i, 36-height/2, 3, height);
  }
  ctx.fillStyle = "#efffff";
  ctx.fillRect(x, 0, 2, 72);
}
