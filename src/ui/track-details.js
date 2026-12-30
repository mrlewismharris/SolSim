import { Vector3 } from "three";
import { showItem } from "./inspect.js";

const source = {
  label: "NASA · ISS communications",
  url: "https://www.nasa.gov/missions/station/the-international-space-station-20-years-of-communications-excellence/",
};

function inspect(route, terminal, event) {
  if (!route) return;
  const { name, lon, terminal: station } = route;
  const direction = (value) => Math.abs(value) + "° " + (value < 0 ? "W" : "E");
  const link = "At selection, SolSim estimated a link from the ISS via TDRS " + name +
    " to " + station.name + ". Actual assignments may differ.";
  const item = terminal ? {
    name: station.title,
    groundStation: true,
    facts: station.location + " · " + station.lat + "° N, " + direction(station.lon),
    description: station.description + "\n\n" + link,
    lat: station.lat,
    lon: station.lon,
    point: new Vector3().setFromSphericalCoords(
      1, (90 - station.lat) * Math.PI / 180, (90 + station.lon) * Math.PI / 180,
    ),
  } : {
    name: "TDRS " + name,
    facts: "Relay region · Equator, " + direction(lon),
    description: "The diamond marks a nominal relay position above the equator. A Tracking and Data Relay Satellite passes signals between the ISS and a ground station when they cannot see each other directly.\n\n" + link,
    viewOnly: true,
  };
  if (event.detail) return showItem({ ...item, source }, event.clientX, event.clientY);
  // Keyboard clicks have no pointer coordinates.
  const rect = event.currentTarget.getBoundingClientRect();
  showItem({ ...item, source }, rect.left + rect.width / 2, rect.top + rect.height / 2);
}

export function setupTrackDetails(flat, globe, caption) {
  let route;
  caption.onclick = (event) => inspect(route, true, event);

  function projection(canvas, label) {
    function button(terminal) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "trackMarker";
      el.hidden = true;
      el.onclick = (event) => inspect(route, terminal, event);
      canvas.parentElement.append(el);
      return el;
    }
    const relay = button(false), station = button(true);
    return (markers) => {
      const rect = markers?.rect;
      const { width, height } = canvas;
      // The resizable panel letterboxes both canvases with object-fit: contain.
      const scale = rect && Math.min(rect.width / width, rect.height / height);
      function place(el, point, name) {
        if (!point || !scale || point[0] < 0 || point[0] > width ||
            point[1] < 0 || point[1] > height) {
          if (!el.hidden) el.hidden = true;
          return;
        }
        if (el.hidden) el.hidden = false;
        el.style.left = 50 + 100 * (point[0] - width / 2) * scale / rect.width + "%";
        el.style.top = 50 + 100 * (point[1] - height / 2) * scale / rect.height + "%";
        if (el.title !== name) {
          el.title = name;
          el.setAttribute("aria-label", name + " details on " + label);
        }
      }
      place(relay, markers?.satellite, "TDRS " + route?.name);
      place(station, markers?.terminal, route?.terminal.title);
    };
  }
  const mapMarkers = projection(flat, "map");
  const globeMarkers = projection(globe, "globe");
  return (map, sphere) => {
    route = map?.relay;
    mapMarkers(map);
    globeMarkers(sphere);
  };
}
