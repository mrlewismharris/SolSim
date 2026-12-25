> **This application was written entirely by AI.**

# SolSim · Real-time Solar System Simulator

Browser-based solar system simulator built with Three.js and Go. Start at the ISS in real time, explore other worlds or replay missions forward and backward.

[Changelog](changelog.md) · [Roadmap](roadmap.md)

![Sunlight flares beside the ISS as a green aurora arcs over Earth's horizon](docs/media/iss-aurora.jpg)

| Starship Flight 16 · 33 Raptors at T+00:00:25 | Starlink V3 above a thunderstorm |
|---|---|
| <img src="docs/media/starship-t-plus-25.jpg" width="480" alt="Ground view of all 33 Super Heavy engines firing, with the exhaust shortened to show each nozzle"> | <img src="docs/media/starlink-v3-lightning.gif" width="480" alt="Lightning flashes in the clouds below STARLINK-40083 on Earth's night side"> |

**[All four launches](docs/media/mission-launches.mp4)** · 16 seconds · 1080p MP4

Each clip runs from T−00:00:00 to T+00:00:04, with the mission name in the lower left.

[![Launches of Apollo 11, Starlink 6-2, Starlink Group 31-3 and Griffin-1](docs/media/mission-launches-preview.jpg)](docs/media/mission-launches.mp4)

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

- **Main menu** — Select the hamburger button to the left of Undo and Redo for Explore Missions, Solar system, Sky and targets, Settings, Keybindings and About SolSim.
- **Solar system** — Press the orbit icon above Reset View, or zoom out from a planet to 0.4× and scroll out quickly past the stop. Drag to rotate, Shift-drag to pan, and select a world to visit it. The Solar system panel toggles orbit lines. Use × or the orbit icon to return. The view uses the simulation clock, with enlarged bodies and compressed orbital spacing.

- **Sky → Viewing** — ISS, satellites, Sun, planets, Pluto, moons or places. Search by name or NORAD ID.
- **Camera target** — track another object. **See through** reveals hidden targets. **Reset View** recentres the subject.
- **Planetary and lunar orbiters** — Choose **Go to** to orbit the spacecraft with the mouse, pan with Shift + drag or switch to Bird’s eye, Horizon or Free look. Telemetry and both ground track maps use the orbiter’s illustrative orbit around its own world. **Ground** visits that world and switching back returns to the spacecraft.
- **Search** — **Go to** changes subject. **Focus** tracks a target. **Zoom to** gives a close-up. **Explore** opens a program.
- **Satellite tracking** — In 3rd person, go to Earth or another world, search for one of its spacecraft and choose **Focus**. The globe turns to follow the satellite. Drag or zoom to release it. **Settings → Panels & overlays → Satellite orbit lines** hides or shows the path without interrupting tracking. Lines are on by default. Earth paths use the orbital catalogue. Other worlds use the simulator’s illustrative science orbits.
- **Earth** — drag to centre a region, zoom to 2 m altitude, then look around. Nearby terrain is approximate.
- **Ground** — search by place name on Earth, choose a landing site or enter coordinates. Press Enter to use the first match, or select a result and click **Set location**. Mars defaults to [Pathfinder’s landing site](https://mars.nasa.gov/internal_resources/815/#page=3), the Moon to [Apollo 11’s Tranquility Base](https://nssdc.gsfc.nasa.gov/planetary/lunar/lunar_sites.html). **Teleport to Location** on Earth also tracks the ISS.
- **Ground track** — The cyan ring shows the horizon and the green wedge shows the camera bearing. Select the amber square on the map or globe, or the caption below, for ground station details. In the 3D view, cyan dashes travel toward the station and amber dashes return to the satellite. An arrow indicates a station off-screen or beyond the horizon. The animation illustrates data flow. Select the diamond to learn about the estimated relay.
- **Settings** — right-hand drawer for scroll zoom speed (objects default to 100%, planets to 25%), labels, interface scale, clouds, aurora, FPS, profiler and animated flights (50 ms–10 s, default 2 s). Drag floating panel headings to move, lower-right corners to resize.
- **Settings → Camera & zoom → Bloom amount** — Adjust the glow around rocket exhaust, the Sun and other bright highlights from 0% (off) to 250%. The default is 100%.
- **Settings → Atmosphere → Planetary auroras** — Watch the northern lights from orbit or face north in Ground view at 64° N, 19° E on 21 December 2026 around 23:00 UTC. The simulated curtains follow the playback clock and are independent of live space weather. For a clearer view, turn off the cloud layers.
  - Both of Earth's polar regions light up at night. Look for polar ovals on Jupiter and Saturn, strongly tilted ovals on Uranus and Neptune, and patchy nightside glows on Venus and Mars.
  - The patterns and intensities are illustrative. Enhanced colours make ultraviolet and infrared emissions visible. Mercury's violet patches represent X-ray fluorescence at the surface, so they don't appear in the sky.

## Controls

Open **Keybindings** with the keyboard icon beside **Settings**. Search by action or key, select a shortcut and press the new combination. Use × to clear it or **Restore defaults** to reset all shortcuts. Changes are saved in this browser. The table below shows the defaults.

**‹ / ›** — undo or redo camera, target, playback, mission, panel and settings changes. **Settings → History limit** saves the limit (1–200 actions, default 30). Reloading clears history.

Press **C** to toggle **Smooth camera**. Under **Settings → Camera & zoom**, raise **Smoothness** for a longer glide when rotating, panning or zooming. Lower it for a quicker response. Smoothing starts off, remembers your preference and works while playback is paused. **Animate camera flights** controls automatic transitions separately.

| Input | Action |
|---|---|
| `/` · Enter | Search · go to first result |
| Click · double-click | Inspect · zoom in 2× |
| Shift + `,` · Shift + `.` | Zoom out · zoom in |
| Ctrl + ↑ · Ctrl + ↓ | Zoom in · zoom out |
| C | Toggle smooth camera |
| Scroll · middle drag | Zoom toward cursor · rotate |
| Left drag · arrows | Orbit, look around or navigate Earth |
| Arrows in Bird’s Eye / Horizon | ← → rotate · ↑ ↓ pan |
| Shift + left drag or arrows | Pan, or orbit on globes |
| Space | Pause / resume |
| `,` · `.` | Step toward reverse · step toward forward, even while paused |
| S · H · F · Esc | Settings menu · toggle UI · toggle FPS · close panels |

## Mapped Missions

| Program | Mission | Launch | Implemented | Full mission | HQ Models | Guided Mission |
| --- | --- | --- | :---: | :---: | :---: | :---: |
| Apollo | Apollo 11 | 1969-07-16 | ✓ | ✓ | ✓ | ✓ |
| Starlink | Starlink 6-2 | 2023-04-19 | ✓ | ✓ | | ✓ |
| Starlink | [Starlink Group 31-3](https://www.spacex.com/launches/starship-flight-16/) · Starship Flight 16 | 2026-12-21 | ✓ | ✓ | ✓ | ✓ |
| CLPS | Griffin-1 · predicted | 2027-01-06 | ✓ | ✓ | ✓ | ✓ |
| Apollo | [Apollo 13](https://www.nasa.gov/mission/apollo-13/) · lunar flyby and emergency return | 1970-04-11 | | | | |
| Vostok | [Vostok 1](https://sma.nasa.gov/SignificantIncidents/assets/the-flight-of-vostok-1.pdf) · first human spaceflight | 1961-04-12 | | | | |
| Sputnik | [Sputnik 1](https://www.nasa.gov/history/65-years-ago-sputnik-ushers-in-the-space-age/) · first artificial satellite | 1957-10-04 | | | | |
| Space Shuttle | [STS-1](https://esrs.jsc.nasa.gov/SearchPhotos/Metadata/MissionList.htm) · first shuttle flight | 1981-04-12 | | | | |
| Apollo | [Apollo 8](https://www.nasa.gov/mission/apollo-8/) · first crewed lunar orbit | 1968-12-21 | | | | |

[Full mission roadmap and satellite inventory](roadmap.md)

**Engine indicators** use white dots for firing engines and grey dots for idle ones. The display and 3D exhaust follow the same simulation clock, including during rewinds. Apollo switches between Saturn stages, Columbia and Eagle. The reaction control system (RCS) rows represent the modelled aft, forward and lateral jets. Griffin shows the three Falcon Heavy cores separately, then the upper stage and lander. The firing sequences are reconstructions or scenario estimates.

Launch dates use UTC. The Griffin-1 date is a scenario assumption. **Full mission** covers launch through the main flight objective or recovery. **HQ Models** identifies detailed spacecraft models. **Guided Mission** adds timed chapters with explanations. Apollo 11 also includes archival media and commentary. The five proposed missions appear in suggested implementation order.

Open **Main menu → Explore Missions** and choose **Standard Launch** or **Launch Guided Mission**. **Mission control** toggles the timeline. Standard launches start at T−5 s. Click events or scrub to seek, hover for UTC, reverse to retrace the flight.

- **Apollo 11** · 16 July 1969, 13:32 UTC. **Jump to phase** for rollout, launch, lunar landing, EVA, ascent, docking and splashdown. Camera follows Eagle after undocking.
  - Between undocking and redocking, select **Eagle** or **Columbia** in Mission track to follow that spacecraft. Choose **Focus** beside the other craft to frame both. A dashed marker shows its direction when the Moon blocks the view. Click the active **Focus** again, drag or zoom to release.
  - Timing — [NASA SP-4029, Apollo by the Numbers](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4029.pdf#page=115), [NASA’s rollout record](https://www.flickr.com/photos/nasacommons/47100795144/) and [Apollo Flight Journal](https://apollojournals.org/afj/ap11fj/27day9-entry.html).
  - Descent — [Apollo Lunar Surface Journal](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.landing.html) altitude and velocity callouts. Intermediate lateral drift estimated.
- **Starlink 6-2** · [19 April 2023](https://spaceflightnow.com/2023/04/19/falcon-9-starlink-6-2-coverage/), 14:31 UTC. Falcon 9 carries [21 satellites](https://planet4589.org/space/con/star/sg82/). Search for a payload and choose **Replay launch**, or switch satellites in **Mission control** without restarting. Select **Follow booster recovery** for landing.
  - **Guided mission** enables **Auto-Switch Cameras**. The [SpaceX webcast](https://www.youtube.com/watch?v=kpoMcjTvylk&t=541s) guides the estimated pad, tracker, interstage, Merlin Vacuum, grid fin and drone ship shots. The replay alternates views during split screens. Later orbit and payload views are illustrative.
  - The [published mission schedule](https://spacex.com.pl/files/2023-04/starlink-group-6-2-press-kit.pdf#page=2) guides release timing. Gold dots on the ground track mark the other payloads. Jump to 30 minutes, 6 hours or 24 hours after release to see the group spread out.
  - Separation and orbit raising are illustrative. Over one simulated day, 18 paths blend into orbits extrapolated from individual catalogue elements. STARLINK-30096, 30090 and 30097 have no bundled elements. Their estimated paths end at 24 hours, independent of their actual retirement dates.
  - While viewing a Starlink, enable **Sky → Starlink links · estimated**. The lines show up to three nearby candidates in line of sight, with arrows indicating bearings to distant or off-screen neighbours. The first day uses the launch group. Later views use the wider catalogue. SpaceX describes [optical intersatellite links](https://starlink.com/technology), but actual routing and link activation times are unknown.

- **Starlink Group 31-3** · [Starship Flight 16](https://www.spacex.com/launches/starship-flight-16/) launched from Starbase Pad 2 on [21 December 2026](https://nextspaceflight.com/launches/details/8435/). Select **Booster 23 catch** or **Ship 43 catch** to watch either stage return. **Follow Ship 43** keeps the camera on the dispenser during deployment.
  - **Guided mission** starts one minute before liftoff with **Auto-Switch Cameras** enabled. Choose a camera for a manual view. The launch and both catches use approximate angles and cuts from the broadcast. **Watch webcast** loads the [launch](https://www.youtube.com/watch?v=sZ1Q-9AcoAs&t=3109s) and [return](https://www.youtube.com/watch?v=gF_CCoCEYy8&t=41120s) replays from Space Affairs on YouTube. Video follows the mission clock at 1×. Use the timestamped link if embedding is unavailable.
  - The **Booster** and **Ship** dials show which Raptors are firing in white. The same estimated sequence drives all 39 nozzles in 3D. Try **Booster landing burn** to see the active engines change during the close-up, or select **Ship · engine deck** for orbital insertion.
  - **Watch hot staging** starts four seconds before separation. The view moves from inside the booster ring to the ship’s engine skirt as the stages part.
  - **Rocket ↔ Starlink · estimated** shows bearings and distances to up to three nearby Starlinks above the vehicle’s local horizon. The lines show possible connections based on catalogue orbits. Actual communications are unknown.
  - Select one of the 24 Starlink V3 spacecraft and choose **Watch selected release**. Follow the satellite from inside the bay to the exterior slot and then look back at the ship from the V3. These camera positions and the dispenser mechanism are illustrative. The replay estimates release order and spacing across the published deployment window, then blends each path into its own [supplemental elements](data/starlink-v3.json) over the next day. Group 31-1 and 31-2 share the deployed model but have no launch replay.

- **Griffin-1** · Search for Griffin-1 or CubeRover. **Jump to phase** takes you to the launch, lunar approach, powered descent, either rover deployment and individual surface activities. Use 1× for deployment and accelerated time for the cruise. The camera follows the active rover and shows its ground distance from Griffin and speed.
  - In **Mission control**, tick **Auto-Switch Cameras** beside **Jump to phase**. Choose a ground or onboard view from the camera menu to take manual control. Unavailable views are greyed out. The [camera schedule](#griffin-1-camera-schedule) follows mission time, including when you rewind.
  - Open **Mission control → Guided mission** or choose **Launch Guided Mission** in Explore Missions. **Highlights** is above the event selector. Leave it checked to skip gaps at 1×, or uncheck it for continuous playback. Each guide remembers its own choice until you reload.

### Griffin-1 camera schedule

The Falcon Heavy scene uses an estimated modern layout of LC-39A. [NASA’s description of the launch complex](https://www.nasa.gov/wp-content/uploads/2015/10/commercial_crew_press_kit_2.pdf#page=28) informed the integration hangar, rail approach, transporter erector and flame trench. The night launch uses [NROL-97](https://www.spacex.com/launches/nrol97) as a visual reference. Cold vapour drifts from the stack before ignition, then steam rolls from both trench exits as the exhaust lights the pad. The simulation estimates the wind, smoke and lighting.

The camera positions and cuts are estimates for the simulation. Ground views draw on [Kennedy’s press site](https://asd.gsfc.nasa.gov/archive/sm3b/launch-info/kennedy-part1.html), [Banana Creek](https://www.kennedyspacecenter.com/launches-and-events/see-a-launch/launch-viewing-locations/), [beach tracking sites southeast of Pad 39A](https://netspublic.grc.nasa.gov/main/FINAL%20_EA_Shoreline_Aug%2017_2015.pdf#page=91) and [optical tracking at Patrick Space Force Base](https://www.nasa.gov/wp-content/uploads/static/saa/domestic/35281_KCA-4559-33%20Rev%20Basic.pdf#page=1). The two close pad views simulate unmanned cameras.

| Phase | Automatic cuts in seconds from liftoff |
| --- | --- |
| Countdown | Press site from T−3600, Banana Creek at −60, pad perimeter at −18, engines at −6, perimeter at −0.5 |
| Ascent | Cape beach at +7, Banana Creek at +25, Patrick at +48, onboard looking aft at +68, beach at +84, Patrick at +116 |
| Booster and core separation | Side boosters at +148, Patrick at +166, upper stage looking aft at +217, departing core looking forward at +228.5, upper stage at +232.6 |
| Fairing release and burns | Payload bay at +248.5 to +258, upper stage at +509 to +520 and +4771 to +4784 |
| Griffin separation | Payload bay at +5075, Griffin looking back at +5085 through +5105 |

Between scheduled shots and after the last cut, the camera returns to third person.

### Apollo 11 guided mission

Open **Apollo 11 → Mission control → Guided mission**. Starting near launch rewinds to T−30 seconds for the original countdown. **Highlights** plays 30 chapters at 1× and skips the gaps. Turn it off for continuous mission time. Use the chapter menu or the arrows to jump, or drag the window by its title to move it.

The guide plays archival films, photographs and radio recordings. The microphone shows the likely speaker from the transcripts. Call durations are approximate and the control room loop includes other voices. Pause, reverse and speeds other than 1× silence the recordings. During the countdown, tick **Include spectator interview** to queue the optional [NASA interview with Jay Foster](https://www.youtube.com/watch?v=EBnZZw3Ko7c) recorded decades later. You can also start it from the spectators card. Playing it lowers the radio volume.

Chapter material is bundled locally. Between chapters, the guide streams the CAPCOM loop from [Apollo in Real Time](https://apolloinrealtime.org/11/) where available. The interview requires YouTube. See [archive sources and timing notes](docs/apollo-guide.md).

### How to read mission data

The badge beside the title describes the flight path. Each timeline badge describes the **event time** independently of the animated motion.

- **Recorded** — A time documented in a historical mission record, such as Apollo 11 touchdown.
- **Reconstructed** — A historical path or estimated event time assembled from published information. This covers the Apollo 11, Starlink 6-2 and Starlink Group 31-3 trajectories.
- **Predicted** — An illustrative flight plan generated before the mission. All Griffin-1 times and motion use this label, including after the scenario date passes.

### Griffin-1 assumptions and sources

The simulated launch on 6 January 2027 at 11:30 UTC, 14-day flight, landing near Mons Mouton at 85.50° S, 32.00° W, and five days of surface activity are scenario choices. [NASA lists early 2027 and the Nobile region](https://www.nasa.gov/event/clps-flight-astrobotics-griffin-mission-one/). Voyager describes [Falcon Heavy and a January target](https://voyagertechnologies.com/insights/testing-like-we-fly/), [site selection near Mons Mouton](https://voyagertechnologies.com/insights/how-voyager-chose-griffins-lunar-landing-site/) and [a minimum five-day surface objective](https://voyagertechnologies.com/insights/meet-voyagers-lunar-missions/).

The simulation joins an interpolated ascent, a 200 km parking orbit, a Keplerian transfer, a blended lunar approach, elliptical capture orbits, a 100 km polar orbit and a scripted descent from 15 km. It uses Astronomy Engine for lunar position and rotation. Burn timings, manoeuvre profiles, vehicle dimensions, local terrain and rover routes are approximate. This is a visual scenario without flight telemetry or a validated navigation solution. Some operations appear only as timeline events.

[Griffin hardware](https://www.astrobotic.com/lunar-delivery/landers/griffin-lander/) informed the propulsion and sensor layout. FLIP’s deck exit draws on an [Astrolab tether test](https://www.hou.usra.edu/meetings/leag2025/pdf/5034.pdf) and [its payload announcement](https://www.astrolab.space/2026/05/18/astrolab-announces-nasa-payloads-for-upcoming-mission-to-the-moon/). [Voyager’s CubeRover description](https://voyagertechnologies.com/insights/paving-the-way-to-lunar-mobility/) covers cable lowering, BEACON navigation and the drawbar pull test. Science events illustrate instrument activities without generating measurements.

## Data and accuracy

- **Orbits** — SGP4 estimates degrade away from the orbital epoch. `/api/satellites` serves the catalogue, `/api/tle` the ISS.
- **Refresh** — server checks [CelesTrak](https://celestrak.org/NORAD/documentation/gp-data-formats.php) every 2 h 5 min. Repeated requests may return HTTP 403. Browser checks hourly.
- **Fallbacks** — [Caelo Works CelesTrak mirror](https://github.com/caelo-works/tle-mirror) → newer records from [SatNOGS DB](https://db.satnogs.org/api/tle/) → user cache (`orbit-solar-system`) → bundled December 2026 snapshot.
- **Planets and moons** — Astronomy Engine and approximate Kepler orbits from [JPL mean elements](https://ssd.jpl.nasa.gov/sats/elem/). Default radius of 2 km when [JPL physical parameters](https://ssd.jpl.nasa.gov/sats/phys_par/) omit it. Landscapes and atmospheres are illustrative.
- **Earth** — [NASA GIBS](https://www.earthdata.nasa.gov/data/tools/gibs) imagery, VIIRS night lights and bundled offline maps. Roads and lamps simulated.
- **Weather** — [Matt Eason’s Live Cloud Maps](https://github.com/matteason/live-cloud-maps) within ±3 h of now, otherwise bundled coverage. [NOAA GFS analysis](https://registry.opendata.aws/noaa-gfs-bdp-pds/) winds drive three cloud layers and shadows. Time travel reuses loaded weather.
- **Lightning** — Deep cloud cover and wind determine where simulated storms appear. The model targets [44 flashes per second worldwide, roughly 90% over land](https://svs.gsfc.nasa.gov/hyperwall/index/data/events/2012/2012-ams/lightning.txt.html), with [different average rates for land and ocean storms](https://ntrs.nasa.gov/api/citations/20110016037/downloads/20110016037.pdf). About 22% reach the surface, within the [National Weather Service estimate](https://www.weather.gov/media/ctp/Spotter%20Newsletters/Spring2021.pdf#page=6). Watch for forked bolts below nearby clouds in Ground view and illuminated cloud tops from orbit. **Settings → Atmosphere → Lightning flashes** controls both effects. Reduced motion switches them off by default.

## Assets and credits

- **Planet textures** — [Solar System Scope](https://www.solarsystemscope.com/textures/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
- **Moon textures** — NASA Visualization Technology Applications and Development (VTAD) surface maps from [Io](https://science.nasa.gov/resource/io-3d-model/), [Europa](https://science.nasa.gov/resource/europa-3d-model/), [Ganymede](https://science.nasa.gov/resource/ganymede-3d-model/), [Callisto](https://science.nasa.gov/resource/callisto-3d-model/), [Enceladus](https://science.nasa.gov/resource/enceladus-3d-model/), [Tethys](https://science.nasa.gov/resource/tethys-3d-model/), [Dione](https://science.nasa.gov/resource/dione-3d-model/), [Rhea](https://science.nasa.gov/resource/rhea-3d-model/), [Titan](https://science.nasa.gov/resource/titan-3d-model/) and [Iapetus](https://science.nasa.gov/resource/iapetus-3d-model/). [Mimas](https://science.nasa.gov/resource/mimas-global-map-june-2017/) uses Cassini mosaic PIA17214 from NASA/JPL-Caltech/Space Science Institute. SolSim uses 512-pixel WebP previews and loads the original-resolution maps as JPEGs on approach.
- **Earth close-ups** — Go to a city and zoom in during daylight. Settings → Earth imagery prioritises USGS (contiguous US) and GSI (Japan) where available. Optional MapTiler fallback uses your quota. Use an origin-restricted browser key, saved in local storage until cleared.
- **Cape Canaveral** — Bundled [USGS and USDA NAIP Plus aerial imagery](https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer) covers the launch area at about 4.4 m/pixel. LC-39A and SLC-40 have nested 1.1 m and 0.27 m/pixel textures. These figures describe the texture grid. Survey detail varies and the imagery shows modern facilities, including during historical replays. Wider launch views use [Sentinel-2A true colour](https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/17/R/NM/2023/4/S2A_17RNM_20230418_0_L2A/TCI.tif), 18 April 2023, about 10 m/pixel. Contains modified Copernicus Sentinel data (2023), reprojected to WGS 84 and compressed as WebP.
- **Spacecraft** — [NASA 3D Resources](https://github.com/nasa/NASA-3D-Resources), [ESA Science Satellite Fleet](https://scifleet.esa.int/) and [Space Radar](https://models.spaceradar.ai/). All nine planetary and lunar orbiters have dedicated models. Earth satellite families share designs by generation. See [model credits and limitations](public/spacecraft/credits.md). Scale and attitude are illustrative.
- **Apollo** — [NASA 3D Resources collection](https://science.nasa.gov/3d-resources/) models adapted for animation. [Saturn V](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Saturn%20V), [Eagle](https://science.nasa.gov/3d-resources/apollo-lunar-module/), [suited crew](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Astronaut) and the Apollo section of [Apollo–Soyuz](https://science.nasa.gov/3d-resources/apollo-soyuz/) as Columbia.

## Development

- **Source** — `src/main.js`, `src/{camera,rendering,earth,spacecraft,shaders,ui,styles}`
- **Resources** — `data/` catalogues, `public/` assets, `scripts/` generators, `docs/media/` previews
- **Tests** — from the repo root, `go test ./...` and browser suites in `tests/`, including `npm run test:views`, `npm run test:apollo`, `npm run test:griffin` and `npm run test:launch`.
- **Profiling** — enable **S → Performance → Frame profiler**, then run `console.table(window.solSimProfile.stages)` in the browser console. GPU timings depend on WebGL support.
