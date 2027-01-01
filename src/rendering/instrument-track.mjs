// Air routes cover very different distances. Frame the whole Atlantic
// crossing, the Blackbird course, or just the selected Wright trial.
const routes = new WeakMap();
function aircraftRoute({ state, sample }) {
  const { flight, mission } = state.pos;
  const run = flight.wright?.run;
  const key = run ?? mission;
  let route = routes.get(key);
  if (!route) {
    const start = run?.start ?? flight.e.pad, end = run?.stop ?? flight.e.end;
    const points = Array.from({ length: 241 }, (_, i) => {
      const time = start + (end - start) * i / 240;
      const { geo } = sample(new Date(mission.start + Math.round(time * 1000)));
      return { ...geo, time };
    });
    const lat = points.map(p => p.latitude), lon = points.map(p => p.longitude);
    const south = Math.min(...lat), north = Math.max(...lat);
    const west = Math.min(...lon), east = Math.max(...lon);
    const latitude = (north + south) / 2, longitude = (east + west) / 2;
    const cos = Math.cos(latitude);
    const span = Math.max(north - south, (east - west) * cos / 2) * 1.25;
    const region = { latitude, longitude, dx: 2 * span / cos, dy: span };
    route = { points, region };
    routes.set(key, route);
  }
  const middle = route.points.findLastIndex(point => point.time <= flight.t) + 1;
  const samples = route.points.slice();
  samples.splice(middle, 0, state.geo);
  return { samples, middle, region: route.region };
}

// A centred two-hour window fits a low lunar orbit. Reuse whole UTC
// minutes in both directions and never connect across the Earth transfer.
let lunar;
function lunarRoute({ date, state, sample, followColumbia }) {
  const { mission, flight } = state.pos;
  const minute = Math.floor(+date / 60000);
  const columbia = followColumbia ?? !!flight.eagle;
  if (lunar?.mission !== mission || lunar.columbia !== columbia || lunar.minute !== minute) {
    const old = lunar?.mission === mission && lunar.columbia === columbia ? lunar.points : null;
    const points = new Map();
    for (let i = minute - 60; i <= minute + 60; i++)
      points.set(i, old?.has(i) ? old.get(i) : sample(new Date(i * 60000)).pos.flight?.lunarGeo);
    lunar = { mission, minute, columbia, points };
  }
  const samples = [...lunar.points.values()];
  samples.splice(61, 0, flight.lunarGeo);
  return { samples, middle: 61 };
}

export function instrumentTrack(frame) {
  const { pos } = frame.state;
  if (pos.wright || pos.spirit || pos.sr71) return aircraftRoute(frame);
  if (pos.flight?.lunarGeo) return lunarRoute(frame);
  const samples = frame.track();
  return { samples, middle: Math.floor(samples.length / 2) };
}
