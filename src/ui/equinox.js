import { EquatorFromVector, GeoVector, RotateVector, Rotation_EQJ_EQD, SiderealTime } from "astronomy-engine";
import { ageAt, ageJump, marchEquinox, sunConstellation } from "./ages.mjs";
import { showCulture } from "../rendering/patterns.js";
import "../styles/equinox.css";

const $ = id => document.getElementById(id);
export const yearLabel = year => year < 1 ? (1 - year) + " BC" : String(year);

// HTML dates have no year zero. For BC dates accept the same fields as text
// so even 29 February 1 BC (astronomical year zero) can be entered.
function setEra(bc) {
  $("whenEra").value = bc ? "BC" : "AD";
  const input = $("when");
  const value = input.value;
  const type = bc ? "text" : "datetime-local";
  if (input.type !== type) input.type = type;
  input.placeholder = "YYYY-MM-DD HH:MM:SS";
  input.value = bc ? value.replace("T", " ") : value.replace(" ", "T");
  input.setCustomValidity("");
}
export function writeTime(ms) {
  const date = new Date(ms);
  const year = date.getUTCFullYear();
  setEra(year < 1);
  const suffix = date.toISOString().slice(-20, -5);
  const value = String(year < 1 ? 1 - year : year).padStart(4, "0") + suffix;
  $("when").value = year < 1 ? value.replace("T", " ") : value;
}
function readTime() {
  const input = $("when"), bc = $("whenEra").value === "BC";
  input.setCustomValidity("");
  const parts = input.value.trim().match(/^(\d{1,4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d)(?::(\d\d))?)?$/);
  if (parts) {
    const [, number, month, day, hour, minute, second] = parts.map(part => Number(part ?? 0));
    const year = bc ? 1 - number : number;
    const date = new Date(0);
    date.setUTCFullYear(year, month - 1, day);
    date.setUTCHours(hour, minute, second);
    if (number > 0 && number <= (bc ? 6001 : 8000) && hour < 24 && minute < 60 && second < 60 &&
        date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day)
      return +date;
  }
  input.setCustomValidity(bc ? "Enter a date from 6001 BC to 1 BC as YYYY-MM-DD HH:MM:SS." : "Enter a date from AD 1 to AD 8000.");
  input.reportValidity();
}

// Follow the meridian under the Sun at each jump. The same ground latitude
// keeps the camera oriented consistently as the equinox moves among the stars.
export function solarBackdrop(ms) {
  const date = new Date(ms);
  const { ra } = EquatorFromVector(RotateVector(Rotation_EQJ_EQD(date), GeoVector("Sun", date, true)));
  const lon = ((ra - SiderealTime(date)) * 15 + 540) % 360 - 180;
  return { type: "zodiac", time: ms, target: "Sun", lat: 35, lon, location: "Sun against the stars" };
}
export function setupEquinox(current, setTime, visit, view) {
  const bar = $("ageBar"), prev = $("previousAge"), next = $("nextAge");
  function jump(time) {
    if (time == null) return;
    $("timePanel").hidden = true;
    visit(solarBackdrop(time));
    showCulture("modern");
  }
  $("when").oninput = () => $("when").setCustomValidity("");
  $("whenEra").onchange = () => setEra($("whenEra").value === "BC");
  $("timeForm").onsubmit = e => {
    e.preventDefault();
    const ms = readTime();
    if (ms != null) {
      setTime(ms, 0);
      $("timePanel").hidden = true;
    }
  };
  $("showEquinox").onclick = () => {
    const ms = readTime();
    if (ms != null) jump(marchEquinox(new Date(ms).getUTCFullYear()));
  };
  $("ageEquinox").onclick = () => jump(marchEquinox(new Date(current()).getUTCFullYear()));
  prev.onclick = () => jump(ageJump(current(), -1));
  next.onclick = () => jump(ageJump(current(), 1));
  const describe = ms => ageAt(ms).name + " · " + yearLabel(new Date(ms).getUTCFullYear());
  let last = -Infinity, lastPaint = -Infinity;
  return (date, now) => {
    bar.classList.toggle("solarBackdrop", view.skyEvent?.type === "zodiac");
    const hidden = !$("patterns").checked || !!view.system;
    if (bar.hidden !== hidden) { bar.hidden = hidden; last = -Infinity; }
    if (hidden || +date === last || (now - lastPaint < 150 && Math.abs(+date - last) < 60000)) return;
    last = +date;
    lastPaint = now;
    const age = ageAt(last);
    const back = ageJump(last, -1), forward = ageJump(last, 1);
    prev.disabled = back == null;
    next.disabled = forward == null;
    prev.title = back == null ? "Earliest age in range" :
      (back === age.start ? (age.clipped ? "First available equinox" : "Start of this age") : "Previous age") + " · " + describe(back);
    next.title = forward == null ? "Last age in range" : "Next age · " + describe(forward);
    $("ageName").textContent = "Age of " + age.name;
    $("ageSun").textContent = "Sun in " + sunConstellation(last) + " · " + yearLabel(date.getUTCFullYear());
  };
}
