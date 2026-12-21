> **This application was written entirely by AI.**

# SolSim · Real-time Solar System Simulator

Browser-based solar system simulator built with Three.js and Go. Start at the ISS in real time, explore other worlds or replay missions forward and backward.

![Sunlit ISS modules and solar arrays above a layer of clouds](docs/media/iss-clouds.jpg)

| Solar flare over Earth's horizon | Himalayan terrain from orbit |
|---|---|
| ![Sunlight flares beside the silhouetted ISS above Earth's blue limb](docs/media/solar-flare.jpg) | ![Snow-covered Himalayan peaks between the dry plateau and green foothills](docs/media/himalayas.jpg) |

**Falcon 9 drone ship landing** · 8 seconds · [Download MP4](docs/media/drone-ship-landing.mp4)

https://github.com/user-attachments/assets/9ac0d1b9-8b0f-4ab5-ab30-205564c23182

## Quick start

**Requirements** · [Go](https://go.dev/dl/) 1.23+ · [Node.js](https://nodejs.org/) 22+ · WebGL 2 browser

**Internet** · Live orbital data, streamed imagery, weather and Wikipedia

```bash
git clone https://github.com/mrlewismharris/SolSim.git
cd SolSim
npm ci
npm run build
go run .
```

- Open [localhost:8080](http://localhost:8080).
- Custom port — `go run . -addr 127.0.0.1:8081`
- Windows PowerShell — `.\run.ps1` to build and launch

## Explore

- **Sky → Viewing** — ISS, satellites, Sun, planets, Pluto, moons or places. Search by name or NORAD ID.
- **Camera target** — track another object. **See through** reveals hidden targets. **Reset View** recentres the subject.
- **Search** — **Go to** changes subject. **View from current location** tracks a target. **Zoom to** gives a close-up. **Explore** opens a program.
- **Earth** — drag to centre a region, zoom to 2 m altitude, then look around. Nearby terrain is approximate.
- **Ground** — choose a site or coordinates. Mars defaults to [Pathfinder’s landing site](https://mars.nasa.gov/internal_resources/815/#page=3), the Moon to [Apollo 11’s Tranquility Base](https://nssdc.gsfc.nasa.gov/planetary/lunar/lunar_sites.html). **Teleport to Location** on Earth also tracks the ISS.
- **Ground track** — cyan ring = horizon, green wedge = camera bearing. Communication links are estimates.
- **View** — right-hand drawer for labels, interface scale, clouds, FPS, profiler and animated flights (50 ms–10 s, default 2 s). Drag floating panel headings to move, lower-right corners to resize.

## Controls

**‹ / ›** — undo or redo camera, target, playback, mission, panel and View changes. **View → History limit** saves the limit (1–200 actions, default 30). Reloading clears history.

| Input | Action |
|---|---|
| `/` · Enter | Search · go to first result |
| Click · double-click | Inspect · zoom in 2× |
| Shift + `,` · Shift + `.` | Zoom out · zoom in |
| Scroll · middle drag | Zoom toward cursor · rotate |
| Left drag · arrows | Orbit, look around or navigate Earth |
| Arrows in Bird’s Eye / Horizon | ← → rotate · ↑ ↓ pan |
| Shift + left drag or arrows | Pan, or orbit on globes |
| Space | Pause / resume |
| `,` · `.` | Step toward reverse · step toward forward, even while paused |
| V · H · F · Esc | View menu · toggle UI · toggle FPS · close panels |

## Mission replays

| Program | Mission | Start–end dates (UTC) | Implemented | Full mission | HQ |
| --- | --- | --- | :---: | :---: | :---: |
| Apollo | Apollo 11 | 1969-07-16 – 1969-07-24 | ✓ | ✓ | ✓ |
| Starlink | Starlink 6-2 | 2023-04-19 – 2023-04-19 | ✓ | ✓ | |
| Apollo | [Apollo 13](https://www.nasa.gov/mission/apollo-13/) · lunar flyby and emergency return | 1970-04-11 – 1970-04-17 | | | |
| Vostok | [Vostok 1](https://sma.nasa.gov/SignificantIncidents/assets/the-flight-of-vostok-1.pdf) · first human spaceflight | 1961-04-12 – 1961-04-12 | | | |
| Sputnik | [Sputnik 1](https://www.nasa.gov/history/65-years-ago-sputnik-ushers-in-the-space-age/) · first artificial satellite | 1957-10-04 – 1958-01-04 | | | |
| Space Shuttle | [STS-1](https://esrs.jsc.nasa.gov/SearchPhotos/Metadata/MissionList.htm) · first shuttle flight | 1981-04-12 – 1981-04-14 | | | |
| Apollo | [Apollo 8](https://www.nasa.gov/mission/apollo-8/) · first crewed lunar orbit | 1968-12-21 – 1968-12-27 | | | |

Dates run from liftoff through splashdown, landing, deployment or reentry, as applicable. **Full mission** means the replay covers the main flight from launch to that endpoint. **HQ** means detailed spacecraft models and a timeline grounded in mission records. The five proposed missions appear in suggested implementation order.

**Mission control** toggles the timeline. Both replays start at T−5 s. Click events or scrub to seek, hover for UTC, reverse to retrace the flight.

- **Sky → Apollo 11** · 16 July 1969, 13:32 UTC. **Jump to phase** for rollout, launch, lunar landing, EVA, ascent, docking and splashdown. Camera follows Eagle after undocking.
  - Timing — [NASA SP-4029, Apollo by the Numbers](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4029.pdf#page=115), [NASA’s rollout record](https://www.flickr.com/photos/nasacommons/47100795144/) and [Apollo Flight Journal](https://apollojournals.org/afj/ap11fj/27day9-entry.html).
  - Descent — [Apollo Lunar Surface Journal](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.landing.html) altitude and velocity callouts. Intermediate lateral drift estimated.
- **Sky → Go to launch** · [Starlink 6-2 on 19 April 2023](https://spaceflightnow.com/2023/04/19/falcon-9-starlink-6-2-coverage/), 14:31 UTC. Falcon 9 carrying STARLINK-30107 appears on the pad one hour before launch. Select **Follow booster recovery** for landing or **Return to live** for the current orbit.
  - Timing — [published mission schedule](https://spacex.com.pl/files/2023-04/starlink-group-6-2-press-kit.pdf#page=2). Estimated trajectory blends into the catalogue orbit over 24 hours after deployment.

Flight paths, staging, crew movements and recovery are reconstructions. Some events appear only on the timeline.

## Data and accuracy

- **Orbits** — SGP4 estimates degrade away from the orbital epoch. `/api/satellites` serves the catalogue, `/api/tle` the ISS.
- **Refresh** — server checks [CelesTrak](https://celestrak.org/NORAD/documentation/gp-data-formats.php) every 2 h 5 min. Repeated requests may return HTTP 403. Browser checks hourly.
- **Fallbacks** — [Caelo Works CelesTrak mirror](https://github.com/caelo-works/tle-mirror) → newer records from [SatNOGS DB](https://db.satnogs.org/api/tle/) → user cache (`orbit-solar-system`) → bundled December 2026 snapshot.
- **Planets and moons** — Astronomy Engine and approximate Kepler orbits from [JPL mean elements](https://ssd.jpl.nasa.gov/sats/elem/). Default radius of 2 km when [JPL physical parameters](https://ssd.jpl.nasa.gov/sats/phys_par/) omit it. Landscapes and atmospheres are illustrative.
- **Earth** — [NASA GIBS](https://www.earthdata.nasa.gov/data/tools/gibs) imagery, VIIRS night lights and bundled offline maps. Roads and lamps simulated.
- **Weather** — [Matt Eason’s Live Cloud Maps](https://github.com/matteason/live-cloud-maps) within ±3 h of now, otherwise bundled coverage. [NOAA GFS analysis](https://registry.opendata.aws/noaa-gfs-bdp-pds/) winds drive three cloud layers and shadows. Time travel reuses loaded weather.

## Assets and credits

- **Planet textures** — [Solar System Scope](https://www.solarsystemscope.com/textures/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
- **Earth close-ups** — Go to a city and zoom in during daylight. Options → Earth imagery prioritises USGS (contiguous US) and GSI (Japan) where available. Optional MapTiler fallback uses your quota. Use an origin-restricted browser key, saved in local storage until cleared.
- **Cape Canaveral** — [Sentinel-2A true-colour imagery](https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/17/R/NM/2023/4/S2A_17RNM_20230418_0_L2A/TCI.tif), 18 April 2023, ~10 m/pixel. Contains modified Copernicus Sentinel data (2023), reprojected to WGS 84 and compressed as WebP.
- **Spacecraft** — [NASA 3D Resources](https://github.com/nasa/NASA-3D-Resources) and [model credits](public/spacecraft/credits.md). Dedicated, shared or representative models with a generic fallback. Scale and attitude illustrative.
- **Apollo** — [NASA 3D Resources collection](https://science.nasa.gov/3d-resources/) models adapted for animation. [Saturn V](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Saturn%20V), [Eagle](https://science.nasa.gov/3d-resources/apollo-lunar-module/), [suited crew](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Astronaut) and the Apollo section of [Apollo–Soyuz](https://science.nasa.gov/3d-resources/apollo-soyuz/) as Columbia.

## Development

- **Source** — `src/main.js`, `src/{camera,rendering,earth,spacecraft,shaders,ui,styles}`
- **Resources** — `data/` catalogues, `public/` assets, `scripts/` generators, `docs/media/` previews
- **Tests** — from the repo root, `go test ./...` and browser suites in `tests/`, including `npm run test:views`, `npm run test:apollo` and `npm run test:launch`.
- **Profiling** — enable **V → Frame profiler**, then run `console.table(window.solSimProfile.stages)` in the browser console. GPU timings depend on WebGL support.
