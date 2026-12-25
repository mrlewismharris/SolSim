# SolSim roadmap

[Back to SolSim](README.md) · [Features](#features) · [Missions](#missions) · [Satellites](#satellites)

## Features

The **Main menu** opens from the hamburger button to the left of Undo and Redo. Use it to open Explore Missions, Solar system, Sky and targets, Settings, Keybindings or About SolSim. Search still finds individual missions.

### Top priorities

| Feature | Description | Priority |
| --- | --- | --- |
| GPU profiling and frame rate optimisation | Extend the [frame profiler](src/ui/profiler.js) with whole-frame GPU timing and peak costs alongside the existing per-pass averages. Identify expensive rendering passes and optimise them. Compare frame rates and frame-time spikes before and after changes in orbit, at launch and during re-entry. Show when GPU timing is unavailable. | High |

### Calendar, learning and exploration

| Feature | Description | Priority |
| --- | --- | --- |
| Launch and astronomical events calendar | Open Calendar from the main menu. Combine live launch tracking, countdowns, schedule changes and optional reminders with eclipses, conjunctions and meteor showers. Filter by event type. Follow a launch from countdown to replay, or jump to an astronomical event’s time and suggested viewing location. Distinguish estimated trajectories from live tracking data. | Medium |
| Interactive Learn mode | Open **Learn** from the main menu. Browse illustrated lessons on auroras, constellations and the zodiac, axial precession, orbital mechanics, gravity assists, seasons and eclipses. **Start Lesson** opens a step-by-step guide with narration, diagrams, photographs and Back and Next controls. Move the simulation to each demonstration and let learners change the time, camera or orbit to explore the effect. | Medium |
| First-person spacecraft views | Look through the ISS Cupola, Apollo command module windows or spacecraft-mounted cameras. Let users look around and return to the exterior view. | Medium |
| Launch site exploration | Explore launch complexes at ground level. Visit viewing platforms, inspect pad hardware and watch liftoff from a chosen vantage point. | Medium |
| Space debris toggle | Show or hide tracked debris and spent rocket stages. Filter by object type, altitude and size where data is available. | Medium |
| Satellite constellation explorer | Select a constellation to explore its orbital shells, coverage and inter-satellite links. Label estimated coverage and communication delays. | Medium |

### Missions and cameras

| Feature | Description | Priority |
| --- | --- | --- |
| Multi-camera mission view | Show synchronised feeds side by side. Follow the booster and upper stage through separation, add a ground camera and expand any feed to fill the view. | Medium |
| Mission telemetry graphs | Plot altitude, speed, acceleration and engine activity against mission time. Show estimated propellant remaining where available. Select a point to seek all cameras to that moment. | Medium |
| Dynamic atmospheric re-entry | Vary plasma, heating, turbulence and the wake with vehicle speed, atmospheric density and attitude. | Medium |
| Cinematic mode | Automatically frame subjects and transition between shots. Hide distracting controls while keeping optional mission time and engine indicators visible. | Medium |
| Camera path editor | Start with a simple workflow. Save a start view and an end view, choose a duration and preview the flight. Offer presets for common moves, with optional keyframes, easing and focus controls for more complex paths. | Medium |
| Photo mode | Pause the simulation, frame a shot, adjust exposure, field of view, bloom and depth of field, then capture a high-resolution image with optional overlays. | Medium |
| Resume automatic cameras | When a manual drag interrupts automatic shots, offer **Resume automatic cameras** in the 3D view. Rejoin the shot for the current mission time without restarting playback. | Medium |

### Earth, space weather and graphics

| Feature | Description | Priority |
| --- | --- | --- |
| Day and night terminator | Toggle the daylight boundary and twilight bands on planetary globes and ground-track maps. Mark sunrise and sunset along a spacecraft’s path. | Medium |
| Historical Earth | Render Earth with archived imagery and weather for the simulated date where available. Identify the data date and flag gaps filled with illustrative or modern imagery. | Medium |
| Live space weather for auroras | Use current solar and geomagnetic observations to drive the intensity and extent of Earth’s auroras. Show the observation time and indicate when the simulator falls back to illustrative activity. | Medium |
| Adaptive graphics quality | Let users set a target frame rate. Gradually adjust 3D resolution and expensive effects as rendering load changes, keeping the interface sharp and preserving manual settings. | Medium |

### Settings and search

| Feature | Description | Priority |
| --- | --- | --- |
| Settings search and submenus | Search settings by name or keyword and jump straight to the matching control. Group related options into collapsible submenus and keep **Low quality** at the top for quick access. | Medium |
| Search action tooltips | Explain **Go to** (change the viewing subject), **Focus** (track the target from the current subject) and **Zoom to** (move in for a close-up) on hover and keyboard focus. | Medium |
| Recent searches and selections | Show recent queries and clicked results when Search opens. Keep a short history in a first-party cookie with controls to clear or disable it. Avoid accounts, tracking identifiers and server-side history storage. | Medium |

### Available graphics settings

- **3D resolution** scales the scene independently of the interface. At 100% it uses native resolution. The 720p, 1080p, 1440p, 2160p and 8K shortcuts preserve the browser’s aspect ratio. Values above 100% enable supersampling. Choose a stretch filter for the final image.
- **Low quality** sets 3D resolution to 75% and disables clouds, auroras, shadows and other costly effects. It defaults on when the browser reports at most 4 GB of device memory or four logical processors. Turning it off restores individual settings.

## Missions

The first nine rows match [Mapped Missions](README.md#mapped-missions). The first four are playable from **Main menu → Explore Missions**. The next five retain the README’s proposed order. The remaining 199 entries are *suggestions* in launch order, open for prioritisation.

Launch dates are UTC. Griffin-1 uses the simulator’s predicted scenario date. A tick indicates a feature available in the replay. **Full mission** covers the main objective or recovery. **HQ Models** means detailed vehicles. **Guided Mission** includes timed chapters. A blank means the feature has yet to be implemented. A satellite model alone does not count as a replay.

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
| Sputnik | Sputnik 2 · *suggestion* | 1957-11-03 | | | | |
| Explorer | Explorer 1 · *suggestion* | 1958-02-01 | | | | |
| Vanguard | Vanguard 1 · *suggestion* | 1958-03-17 | | | | |
| Sputnik | Sputnik 3 · *suggestion* | 1958-05-15 | | | | |
| Luna | Luna 1 · *suggestion* | 1959-01-02 | | | | |
| Luna | Luna 2 · *suggestion* | 1959-09-12 | | | | |
| Luna | Luna 3 · *suggestion* | 1959-10-04 | | | | |
| Sputnik | Sputnik 5 · *suggestion* | 1960-08-19 | | | | |
| Mercury | [Freedom 7](https://www.nasa.gov/mission/mercury-redstone-3-freedom-7/) · *suggestion* | 1961-05-05 | | | | |
| Mercury | [Liberty Bell 7](https://www.nasa.gov/mission/mercury-redstone-4-liberty-bell-7/) · *suggestion* | 1961-07-21 | | | | |
| Vostok | Vostok 2 · *suggestion* | 1961-08-06 | | | | |
| Mercury | Friendship 7 · *suggestion* | 1962-02-20 | | | | |
| Mercury | Aurora 7 · *suggestion* | 1962-05-24 | | | | |
| Vostok | Vostok 3 · *suggestion* | 1962-08-11 | | | | |
| Vostok | Vostok 4 · *suggestion* | 1962-08-12 | | | | |
| Mariner | Mariner 2 · *suggestion* | 1962-08-27 | | | | |
| Mercury | Sigma 7 · *suggestion* | 1962-10-03 | | | | |
| Mercury | Faith 7 · *suggestion* | 1963-05-15 | | | | |
| Vostok | Vostok 5 · *suggestion* | 1963-06-14 | | | | |
| Vostok | Vostok 6 · *suggestion* | 1963-06-16 | | | | |
| Ranger | Ranger 7 · *suggestion* | 1964-07-28 | | | | |
| Voskhod | Voskhod 1 · *suggestion* | 1964-10-12 | | | | |
| Mariner | Mariner 4 · *suggestion* | 1964-11-28 | | | | |
| Voskhod | Voskhod 2 · *suggestion* | 1965-03-18 | | | | |
| Ranger | Ranger 9 · *suggestion* | 1965-03-21 | | | | |
| Gemini | Gemini 3 · *suggestion* | 1965-03-23 | | | | |
| Gemini | Gemini 4 · *suggestion* | 1965-06-03 | | | | |
| Gemini | Gemini 5 · *suggestion* | 1965-08-21 | | | | |
| Venera | Venera 3 · *suggestion* | 1965-11-16 | | | | |
| Gemini | Gemini 7 · *suggestion* | 1965-12-04 | | | | |
| Gemini | Gemini 6A · *suggestion* | 1965-12-15 | | | | |
| Luna | Luna 9 · *suggestion* | 1966-01-31 | | | | |
| Gemini | Gemini 8 · *suggestion* | 1966-03-16 | | | | |
| Surveyor | Surveyor 1 · *suggestion* | 1966-05-30 | | | | |
| Gemini | Gemini 9A · *suggestion* | 1966-06-03 | | | | |
| Gemini | Gemini 10 · *suggestion* | 1966-07-18 | | | | |
| Lunar Orbiter | Lunar Orbiter 1 · *suggestion* | 1966-08-10 | | | | |
| Gemini | Gemini 11 · *suggestion* | 1966-09-12 | | | | |
| Gemini | Gemini 12 · *suggestion* | 1966-11-11 | | | | |
| Surveyor | Surveyor 3 · *suggestion* | 1967-04-17 | | | | |
| Soyuz | Soyuz 1 · *suggestion* | 1967-04-23 | | | | |
| Venera | Venera 4 · *suggestion* | 1967-06-12 | | | | |
| Mariner | Mariner 5 · *suggestion* | 1967-06-14 | | | | |
| Lunar Orbiter | Lunar Orbiter 5 · *suggestion* | 1967-08-01 | | | | |
| Apollo | Apollo 4 · *suggestion* | 1967-11-09 | | | | |
| Surveyor | Surveyor 7 · *suggestion* | 1968-01-07 | | | | |
| Apollo | Apollo 5 · *suggestion* | 1968-01-22 | | | | |
| Apollo | Apollo 6 · *suggestion* | 1968-04-04 | | | | |
| Apollo | Apollo 7 · *suggestion* | 1968-10-11 | | | | |
| Soyuz | Soyuz 4 · *suggestion* | 1969-01-14 | | | | |
| Mariner | Mariner 6 · *suggestion* | 1969-02-25 | | | | |
| Apollo | Apollo 9 · *suggestion* | 1969-03-03 | | | | |
| Mariner | Mariner 7 · *suggestion* | 1969-03-27 | | | | |
| Apollo | Apollo 10 · *suggestion* | 1969-05-18 | | | | |
| Apollo | Apollo 12 · *suggestion* | 1969-11-14 | | | | |
| Venera | Venera 7 · *suggestion* | 1970-08-17 | | | | |
| Luna | Luna 16 · *suggestion* | 1970-09-12 | | | | |
| Luna | Luna 17 · *suggestion* | 1970-11-10 | | | | |
| Apollo | Apollo 14 · *suggestion* | 1971-01-31 | | | | |
| Salyut | Salyut 1 · *suggestion* | 1971-04-19 | | | | |
| Mariner | Mariner 9 · *suggestion* | 1971-05-30 | | | | |
| Soyuz | Soyuz 11 · *suggestion* | 1971-06-06 | | | | |
| Apollo | Apollo 15 · *suggestion* | 1971-07-26 | | | | |
| Pioneer | Pioneer 10 · *suggestion* | 1972-03-03 | | | | |
| Venera | Venera 8 · *suggestion* | 1972-03-27 | | | | |
| Apollo | Apollo 16 · *suggestion* | 1972-04-16 | | | | |
| Apollo | Apollo 17 · *suggestion* | 1972-12-07 | | | | |
| Pioneer | Pioneer 11 · *suggestion* | 1973-04-06 | | | | |
| Skylab | Skylab 1 · *suggestion* | 1973-05-14 | | | | |
| Skylab | Skylab 2 · *suggestion* | 1973-05-25 | | | | |
| Skylab | Skylab 3 · *suggestion* | 1973-07-28 | | | | |
| Mariner | Mariner 10 · *suggestion* | 1973-11-03 | | | | |
| Skylab | Skylab 4 · *suggestion* | 1973-11-16 | | | | |
| Salyut | Salyut 3 · *suggestion* | 1974-06-24 | | | | |
| Salyut | Salyut 4 · *suggestion* | 1974-12-26 | | | | |
| Venera | Venera 9 · *suggestion* | 1975-06-08 | | | | |
| Venera | Venera 10 · *suggestion* | 1975-06-14 | | | | |
| Apollo–Soyuz | Apollo test flight · *suggestion* | 1975-07-15 | | | | |
| Apollo–Soyuz | Soyuz 19 · *suggestion* | 1975-07-15 | | | | |
| Viking | Viking 1 · *suggestion* | 1975-08-20 | | | | |
| Viking | Viking 2 · *suggestion* | 1975-09-09 | | | | |
| Luna | Luna 24 · *suggestion* | 1976-08-09 | | | | |
| Voyager | Voyager 2 · *suggestion* | 1977-08-20 | | | | |
| Voyager | Voyager 1 · *suggestion* | 1977-09-05 | | | | |
| Salyut | Salyut 6 · *suggestion* | 1977-09-29 | | | | |
| Venera | Venera 13 · *suggestion* | 1981-10-30 | | | | |
| Venera | Venera 14 · *suggestion* | 1981-11-04 | | | | |
| Salyut | Salyut 7 · *suggestion* | 1982-04-19 | | | | |
| Space Shuttle | STS-7 · *suggestion* | 1983-06-18 | | | | |
| Mir | Mir core module · *suggestion* | 1986-02-19 | | | | |
| Venus exploration | Magellan · *suggestion* | 1989-05-04 | | | | |
| Jupiter exploration | Galileo · *suggestion* | 1989-10-18 | | | | |
| Space Shuttle | STS-31 · Hubble deployment · *suggestion* | 1990-04-24 | | | | |
| Mars exploration | Mars Observer · *suggestion* | 1992-09-25 | | | | |
| Space Shuttle | STS-61 · Hubble servicing · *suggestion* | 1993-12-02 | | | | |
| Space Shuttle | STS-71 · Mir docking · *suggestion* | 1995-06-27 | | | | |
| Mars exploration | Mars Global Surveyor · *suggestion* | 1996-11-07 | | | | |
| Mars exploration | Mars Pathfinder · Sojourner · *suggestion* | 1996-12-04 | | | | |
| Saturn exploration | Cassini–Huygens · *suggestion* | 1997-10-15 | | | | |
| Discovery | Lunar Prospector · *suggestion* | 1998-01-07 | | | | |
| ISS | Zarya · *suggestion* | 1998-11-20 | | | | |
| Space Shuttle | STS-88 · Unity · *suggestion* | 1998-12-04 | | | | |
| Discovery | Stardust · *suggestion* | 1999-02-07 | | | | |
| Space Shuttle | STS-93 · Chandra deployment · *suggestion* | 1999-07-23 | | | | |
| Shenzhou | Shenzhou 1 · *suggestion* | 1999-11-19 | | | | |
| Space astronomy | XMM-Newton · *suggestion* | 1999-12-10 | | | | |
| Earth observation | Terra · *suggestion* | 1999-12-18 | | | | |
| Space Shuttle | STS-98 · Destiny · *suggestion* | 2001-02-07 | | | | |
| Mars exploration | 2001 Mars Odyssey · *suggestion* | 2001-04-07 | | | | |
| Space Shuttle | STS-104 · Quest · *suggestion* | 2001-07-12 | | | | |
| Earth observation | Aqua · *suggestion* | 2002-05-04 | | | | |
| Hayabusa | Hayabusa · *suggestion* | 2003-05-09 | | | | |
| Mars exploration | Mars Express · Beagle 2 · *suggestion* | 2003-06-02 | | | | |
| Mars exploration | Spirit · *suggestion* | 2003-06-10 | | | | |
| Mars exploration | Opportunity · *suggestion* | 2003-07-08 | | | | |
| Shenzhou | Shenzhou 5 · *suggestion* | 2003-10-15 | | | | |
| Comet exploration | Rosetta · Philae · *suggestion* | 2004-03-02 | | | | |
| Earth observation | Aura · *suggestion* | 2004-07-15 | | | | |
| Mercury exploration | MESSENGER · *suggestion* | 2004-08-03 | | | | |
| Space astronomy | Neil Gehrels Swift Observatory · *suggestion* | 2004-11-20 | | | | |
| Space Shuttle | STS-114 · *suggestion* | 2005-07-26 | | | | |
| Mars exploration | Mars Reconnaissance Orbiter · *suggestion* | 2005-08-12 | | | | |
| Venus exploration | Venus Express · *suggestion* | 2005-11-09 | | | | |
| New Frontiers | New Horizons · *suggestion* | 2006-01-19 | | | | |
| Heliophysics | Hinode · *suggestion* | 2006-09-22 | | | | |
| Heliophysics | THEMIS · *suggestion* | 2007-02-17 | | | | |
| Mars exploration | Phoenix · *suggestion* | 2007-08-04 | | | | |
| Discovery | Dawn · *suggestion* | 2007-09-27 | | | | |
| Chang’e | Chang’e 1 · *suggestion* | 2007-10-24 | | | | |
| Space astronomy | Fermi Gamma-ray Space Telescope · *suggestion* | 2008-06-11 | | | | |
| Shenzhou | Shenzhou 7 · *suggestion* | 2008-09-25 | | | | |
| Heliophysics | IBEX · *suggestion* | 2008-10-19 | | | | |
| Chandrayaan | Chandrayaan-1 · *suggestion* | 2008-10-22 | | | | |
| Discovery | Kepler · *suggestion* | 2009-03-07 | | | | |
| Space Shuttle | STS-125 · Hubble servicing · *suggestion* | 2009-05-11 | | | | |
| Lunar exploration | Lunar Reconnaissance Orbiter · LCROSS · *suggestion* | 2009-06-18 | | | | |
| Heliophysics | Solar Dynamics Observatory · *suggestion* | 2010-02-11 | | | | |
| Chang’e | Chang’e 2 · *suggestion* | 2010-10-01 | | | | |
| Dragon | COTS Demo 1 · *suggestion* | 2010-12-08 | | | | |
| Space Shuttle | STS-135 · *suggestion* | 2011-07-08 | | | | |
| Jupiter exploration | Juno · *suggestion* | 2011-08-05 | | | | |
| Tiangong | Tiangong-1 · *suggestion* | 2011-09-29 | | | | |
| Earth observation | Suomi NPP · *suggestion* | 2011-10-28 | | | | |
| Mars exploration | Mars Science Laboratory · Curiosity · *suggestion* | 2011-11-26 | | | | |
| Dragon | COTS Demo 2+ · *suggestion* | 2012-05-22 | | | | |
| Shenzhou | Shenzhou 9 · *suggestion* | 2012-06-16 | | | | |
| Dragon | CRS-1 · *suggestion* | 2012-10-08 | | | | |
| Earth observation | Landsat 8 · *suggestion* | 2013-02-11 | | | | |
| Mars exploration | Mars Orbiter Mission · Mangalyaan · *suggestion* | 2013-11-05 | | | | |
| Mars exploration | MAVEN · *suggestion* | 2013-11-18 | | | | |
| Chang’e | Chang’e 3 · *suggestion* | 2013-12-01 | | | | |
| Space astronomy | Gaia · *suggestion* | 2013-12-19 | | | | |
| Earth observation | GPM Core Observatory · *suggestion* | 2014-02-27 | | | | |
| Earth observation | OCO-2 · *suggestion* | 2014-07-02 | | | | |
| Hayabusa | Hayabusa2 · *suggestion* | 2014-12-03 | | | | |
| Orion | Exploration Flight Test 1 · *suggestion* | 2014-12-05 | | | | |
| Heliophysics | Magnetospheric Multiscale · *suggestion* | 2015-03-13 | | | | |
| Mars exploration | ExoMars · Trace Gas Orbiter and Schiaparelli · *suggestion* | 2016-03-14 | | | | |
| New Frontiers | OSIRIS-REx / OSIRIS-APEX · *suggestion* | 2016-09-08 | | | | |
| Tiangong | Tiangong-2 · *suggestion* | 2016-09-15 | | | | |
| Earth observation | GOES-R · *suggestion* | 2016-11-19 | | | | |
| Earth observation | CYGNSS · *suggestion* | 2016-12-15 | | | | |
| Space astronomy | TESS · *suggestion* | 2018-04-18 | | | | |
| Mars exploration | InSight · *suggestion* | 2018-05-05 | | | | |
| Earth observation | GRACE Follow-On · *suggestion* | 2018-05-22 | | | | |
| Heliophysics | Parker Solar Probe · *suggestion* | 2018-08-12 | | | | |
| Earth observation | ICESat-2 · *suggestion* | 2018-09-15 | | | | |
| Mercury exploration | BepiColombo · *suggestion* | 2018-10-20 | | | | |
| Chang’e | Chang’e 4 · *suggestion* | 2018-12-07 | | | | |
| Crew Dragon | Demo-1 · *suggestion* | 2019-03-02 | | | | |
| Chandrayaan | Chandrayaan-2 · *suggestion* | 2019-07-22 | | | | |
| Heliophysics | Solar Orbiter · *suggestion* | 2020-02-10 | | | | |
| Crew Dragon | Demo-2 · *suggestion* | 2020-05-30 | | | | |
| Mars exploration | Hope · Al-Amal · *suggestion* | 2020-07-19 | | | | |
| Mars exploration | Tianwen-1 · Zhurong · *suggestion* | 2020-07-23 | | | | |
| Mars exploration | Mars 2020 · Perseverance and Ingenuity · *suggestion* | 2020-07-30 | | | | |
| Crew Dragon | Crew-1 · *suggestion* | 2020-11-16 | | | | |
| Earth observation | Sentinel-6 Michael Freilich · *suggestion* | 2020-11-21 | | | | |
| Chang’e | Chang’e 5 · *suggestion* | 2020-11-23 | | | | |
| Tiangong | Tianhe · *suggestion* | 2021-04-29 | | | | |
| Shenzhou | Shenzhou 12 · *suggestion* | 2021-06-17 | | | | |
| Crew Dragon | Inspiration4 · *suggestion* | 2021-09-16 | | | | |
| Earth observation | Landsat 9 · *suggestion* | 2021-09-27 | | | | |
| Discovery | Lucy · *suggestion* | 2021-10-16 | | | | |
| Planetary defence | DART · *suggestion* | 2021-11-24 | | | | |
| Space astronomy | James Webb Space Telescope · *suggestion* | 2021-12-25 | | | | |
| Lunar exploration | CAPSTONE · *suggestion* | 2022-06-28 | | | | |
| Artemis | Artemis I · *suggestion* | 2022-11-16 | | | | |
| Jupiter exploration | Juice · *suggestion* | 2023-04-14 | | | | |
| Space astronomy | Euclid · *suggestion* | 2023-07-01 | | | | |
| Chandrayaan | Chandrayaan-3 · *suggestion* | 2023-07-14 | | | | |
| Lunar exploration | SLIM · *suggestion* | 2023-09-06 | | | | |
| Discovery | Psyche · *suggestion* | 2023-10-13 | | | | |
| CLPS | IM-1 · Odysseus · *suggestion* | 2024-02-15 | | | | |
| Chang’e | Chang’e 6 · *suggestion* | 2024-05-03 | | | | |
| Planetary defence | Hera · *suggestion* | 2024-10-07 | | | | |
| Jupiter exploration | Europa Clipper · *suggestion* | 2024-10-14 | | | | |
| CLPS | Blue Ghost Mission 1 · *suggestion* | 2025-01-15 | | | | |
| Artemis | Artemis II · *suggestion* | 2026-04-01 | | | | |

### Live engine indicators

All four playable missions use the same firing sequence for the [engine indicators](src/ui/engine-display.js) and the 3D exhausts. White dots show firing engines and grey dots show idle ones. Pause, scrub or rewind to inspect a burn. The sequences are reconstructions or scenario estimates.

- **Apollo 11** follows the three Saturn V stages, then shows Columbia and Eagle’s main engines and modelled attitude thrusters. Try powered descent to watch Eagle’s descent engine fire.
- **Griffin-1** shows all three Falcon Heavy cores separately. After the side boosters separate, the display follows the centre core, upper stage and seven lander engines.

### Starlink 6-2 replay

**Launch Guided Mission** enables [11 automatic camera angles](src/camera/falcon-broadcast.mjs) from the SLC-40 tower to satellite deployment. The sequence follows the [SpaceX webcast](https://www.youtube.com/watch?v=kpoMcjTvylk&t=541s), alternating between stages during split screens. The late orbit trim and deployment views are illustrative.

- **Booster entry burn** shows the centre Merlin and two opposing engines firing. **Landing burn** uses the centre engine alone. The upper-stage dial stays active through the drone ship landing.
- **Merlin Vacuum** shows the heated nozzle extension. The launch views use local USGS aerial imagery, a moving strongback and detailed service platforms.

### Starlink Group 31-3 replay

[Starship Flight 16](src/spacecraft/starship-flight.js) runs from Starbase Pad 2 through both tower catches. The reconstructed pad includes moving tower arms, a water deluge and terrain based on USGS aerial imagery. The guided mission includes [automatic camera cuts](src/camera/starship-broadcast.mjs) and optional [launch](https://www.youtube.com/watch?v=sZ1Q-9AcoAs) and [return](https://www.youtube.com/watch?v=gF_CCoCEYy8) recordings.

- **Booster** and **Ship** show all [39 Raptor positions](src/spacecraft/raptors.js). Jump to **Booster landing burn** to watch the reconstructed firing pattern step down from 12 engines to five and then two.
- **Watch hot staging** switches from inside the booster ring to the ship’s engine skirt as the stages separate.
- **Watch selected release** follows any of the 24 V3 satellites through the payload bay and dispenser, then looks back at Ship 43 from the satellite. Each satellite transitions to its own catalogue orbit.
- **Rocket ↔ Starlink · estimated** shows distances and bearings to up to three satellites above the rocket’s local horizon. Actual radio traffic is unknown.

## Satellites

The **1,670 rows** below cover **15,826 Earth-orbit records** across the [bundled TLE catalogue](data/satellites.tle.gz) and [Starlink V3 supplement](data/starlink-v3.json), nine [planetary and lunar orbiters](src/spacecraft/orbiters.js), nine additional model assignments and three replay-only payloads. All 15,826 bundled records have a viewer model. The viewer labels 186 unidentified objects with [launch examples](src/spacecraft/catalogue-matches.js). The live catalogue changes with each refresh. Search by name or NORAD number in SolSim to find individual fleet members.

- **Reading the list** — ISS and planetary orbiters come first, then detailed models, representative designs, large catalogue families and individual entries. Each block is alphabetical. A number after · is a NORAD ID. × gives the number of spacecraft in a group. A date range spans its earliest and latest launches.
- **Grouping** — Repeated designs and bulk series share rows. Generic series use the catalogue name prefix. Unnamed objects from the same launch share its international designator. Counts cover the bundled members only unless marked otherwise.
- **Dead/retired** — ✓ marks a nonoperational or deorbited spacecraft, or a fully retired group. A blank means at least one spacecraft remains in service, including partial, standby, spare and extended service under [CelesTrak’s status definitions](https://celestrak.org/satcat/status.php). Four groups have retired members, with one each in Planet Dove (Flock), Starlink V2 Mini (other launches) and JILIN, and two in Starlink V1. Orbiting body gives the simulated or historical host, even after a mission ended.
- **Launch mission added** — ✓ marks a playable launch. [Starlink 6-2](src/spacecraft/missions.js) lets you follow any of its [21 payloads](data/starlink62.json). Eighteen transition to catalogue orbits and three have replay-only paths. [Starlink Group 31-3](#starlink-group-31-3-replay) covers all 24 V3 deployments. The ISS model does not imply an assembly launch replay.
- **High quality model** — ✓ marks a [dedicated model](public/spacecraft/credits.md). ✓ shared marks detailed designs reused across a family. BeiDou uses detailed designs for 28 MEO and three IGSO spacecraft in the third generation and illustrative platforms for the other eight. Illustrative entries use approximate geometry. **Launch example** shows a representative payload from the same launch when the individual object is unidentified. ISS module records show the station assembly. **†** means a [model assignment](src/spacecraft/satellite-models.js) exists without a bundled orbit record. Replay vehicles and spent stages are covered by the mission table.

| Name | Launch date | Dead/retired | Launch mission added | Orbiting body | High quality model |
| --- | --- | :---: | :---: | --- | :---: |
| International Space Station (ISS / Zarya) · 25544 | 1998-11-20 |  |  | Earth | ✓ |
| Cassini · 25008 | 1997-10-15 | ✓ |  | Saturn | ✓ |
| ExoMars Trace Gas Orbiter · 41388 | 2016-03-14 |  |  | Mars | ✓ |
| Juno · 37773 | 2011-08-05 |  |  | Jupiter | ✓ |
| Lunar Reconnaissance Orbiter · 35315 | 2009-06-18 |  |  | Moon | ✓ |
| Mars Express · 27816 | 2003-06-02 |  |  | Mars | ✓ |
| Mars Odyssey · 26734 | 2001-04-07 | ✓ |  | Mars | ✓ |
| Mars Reconnaissance Orbiter · 28788 | 2005-08-12 |  |  | Mars | ✓ |
| MAVEN · 39378 | 2013-11-18 | ✓ |  | Mars | ✓ |
| Venus Express · 28901 | 2005-11-09 | ✓ |  | Venus | ✓ |
| AQUA · 27424 | 2002-05-04 |  |  | Earth | ✓ |
| ARTEMIS P1 (THEMIS B) † · 30581 | 2007-02-17 |  |  | Moon | ✓ |
| ARTEMIS P2 (THEMIS C) † · 30582 | 2007-02-17 |  |  | Moon | ✓ |
| AURA · 28376 | 2004-07-15 |  |  | Earth | ✓ |
| Chandra X-ray Observatory (CXO) · 25867 | 1999-07-23 |  |  | Earth | ✓ |
| CYGNSS CYGFM01 · 41887 | 2016-12-15 |  |  | Earth | ✓ |
| CYGNSS CYGFM02 · 41886 | 2016-12-15 |  |  | Earth | ✓ |
| CYGNSS CYGFM03 · 41891 | 2016-12-15 |  |  | Earth | ✓ |
| CYGNSS CYGFM04 · 41885 | 2016-12-15 |  |  | Earth | ✓ |
| CYGNSS CYGFM05 · 41884 | 2016-12-15 |  |  | Earth | ✓ |
| CYGNSS CYGFM06 † · 41889 | 2016-12-15 | ✓ |  | Earth | ✓ |
| CYGNSS CYGFM07 · 41890 | 2016-12-15 |  |  | Earth | ✓ |
| CYGNSS CYGFM08 · 41888 | 2016-12-15 |  |  | Earth | ✓ |
| Fermi Gamma-ray Space Telescope (FGRST) · 33053 | 2008-06-11 |  |  | Earth | ✓ |
| GOES 16 · 41866 | 2016-11-19 |  |  | Earth | ✓ shared |
| GOES 17 · 43226 | 2018-03-01 |  |  | Earth | ✓ shared |
| GOES 18 · 51850 | 2022-03-01 |  |  | Earth | ✓ shared |
| GOES 19 · 60133 | 2024-06-25 |  |  | Earth | ✓ shared |
| GPM Core Observatory · 39574 | 2014-02-27 |  |  | Earth | ✓ |
| GRACE-FO 1 · 43476 | 2018-05-22 |  |  | Earth | ✓ shared |
| GRACE-FO 2 · 43477 | 2018-05-22 |  |  | Earth | ✓ shared |
| HINODE (SOLAR-B) · 29479 | 2006-09-22 |  |  | Earth | ✓ |
| Hubble Space Telescope (HST) · 20580 | 1990-04-24 |  |  | Earth | ✓ |
| ICESat-2 · 43613 | 2018-09-15 |  |  | Earth | ✓ |
| Interstellar Boundary Explorer (IBEX) † · 33401 | 2008-10-19 |  |  | Earth | ✓ |
| LANDSAT 8 · 39084 | 2013-02-11 |  |  | Earth | ✓ |
| LANDSAT 9 · 49260 | 2021-09-27 |  |  | Earth | ✓ shared |
| MMS 1 · 40482 | 2015-03-13 |  |  | Earth | ✓ |
| MMS 2 · 40483 | 2015-03-13 |  |  | Earth | ✓ |
| MMS 3 · 40484 | 2015-03-13 |  |  | Earth | ✓ |
| MMS 4 · 40485 | 2015-03-13 |  |  | Earth | ✓ |
| Neil Gehrels Swift Observatory † · 28485 | 2004-11-20 | ✓ |  | Earth | ✓ |
| NOAA 20 (JPSS-1) · 43013 | 2017-11-18 |  |  | Earth | ✓ shared |
| NOAA 21 (JPSS-2) · 54234 | 2022-11-10 |  |  | Earth | ✓ shared |
| OCO-2 · 40059 | 2014-07-02 |  |  | Earth | ✓ |
| Sentinel-6A Michael Freilich · 46984 | 2020-11-21 |  |  | Earth | ✓ |
| SENTINEL-6B · 66514 | 2025-11-17 |  |  | Earth | ✓ |
| Solar Dynamics Observatory (SDO) · 36395 | 2010-02-11 |  |  | Earth | ✓ |
| SUOMI NPP · 37849 | 2011-10-28 | ✓ |  | Earth | ✓ |
| TDRS 10 † · 27566 | 2002-12-05 | ✓ |  | Earth | ✓ shared |
| TDRS 11 · 39070 | 2013-01-31 |  |  | Earth | ✓ shared |
| TDRS 12 · 39504 | 2014-01-24 |  |  | Earth | ✓ shared |
| TDRS 13 · 42915 | 2017-08-18 |  |  | Earth | ✓ shared |
| TDRS 3 · 19548 | 1988-09-29 |  |  | Earth | ✓ shared |
| TDRS 5 · 21639 | 1991-08-02 |  |  | Earth | ✓ shared |
| TDRS 6 · 22314 | 1993-01-13 |  |  | Earth | ✓ shared |
| TDRS 7 · 23613 | 1995-07-13 |  |  | Earth | ✓ shared |
| TDRS 8 · 26388 | 2000-06-30 |  |  | Earth | ✓ shared |
| TDRS 9 † · 27389 | 2002-03-08 | ✓ |  | Earth | ✓ shared |
| TERRA † · 25994 | 1999-12-18 | ✓ |  | Earth | ✓ |
| THEMIS A · 30580 | 2007-02-17 |  |  | Earth | ✓ |
| THEMIS D · 30797 | 2007-02-17 |  |  | Earth | ✓ |
| THEMIS E · 30798 | 2007-02-17 |  |  | Earth | ✓ |
| Transiting Exoplanet Survey Satellite (TESS) † · 43435 | 2018-04-18 |  |  | Earth | ✓ |
| Amazon Leo (Kuiper) × 391 | 2025-04-28 to 2026-07-02 |  |  | Earth | ✓ shared |
| GPS (NAVSTAR) × 40 | 1997-07-23 to 2026-04-21 |  |  | Earth | ✓ shared · IIR, IIF, III |
| Iridium NEXT × 80 | 2017-01-14 to 2023-05-20 |  |  | Earth | ✓ shared |
| Lemur-2 × 89 | 2017-07-14 to 2026-07-07 |  |  | Earth | Illustrative 3U |
| OneWeb × 651 | 2019-02-27 to 2024-10-20 |  |  | Earth | ✓ shared |
| Planet Dove (Flock) × 89 | 2023-11-11 to 2025-11-28 |  |  | Earth | Illustrative 3U |
| Starlink 6-2 · other bundled payloads × 17 | 2023-04-19 |  | ✓ | Earth | ✓ shared |
| Starlink 6-2 · replay only (30096, 30090, 30097) × 3 | 2023-04-19 | ✓ | ✓ | Earth | ✓ shared |
| Starlink Direct to Cell × 636 | 2024-01-03 to 2025-06-13 |  |  | Earth | ✓ shared · V2 Mini |
| Starlink V1 series × 3,044 | 2019-11-11 to 2023-07-16 |  |  | Earth | ✓ shared |
| Starlink V2 Mini · other launches × 6,837 | 2023-05-19 to 2026-07-11 |  |  | Earth | ✓ shared |
| Starlink V3 · Group 31-1 × 26 | 2026-09-28 |  |  | Earth | ✓ shared · V3 |
| Starlink V3 · Group 31-2 × 26 | 2026-11-13 |  |  | Earth | ✓ shared · V3 |
| Starlink V3 · Group 31-3 × 24 | 2026-12-21 |  | ✓ | Earth | ✓ shared · V3 |
| STARLINK-30107 · Starlink 6-2 · 56287 | 2023-04-19 |  | ✓ | Earth | ✓ shared |
| Tiangong · CSS (MENGTIAN) · 54216 | 2022-10-31 |  |  | Earth | ✓ |
| Tiangong · CSS (TIANHE) · 48274 | 2021-04-29 |  |  | Earth | ✓ |
| Tiangong · CSS (WENTIAN) · 53239 | 2022-07-24 |  |  | Earth | ✓ |
| 2021-091 · objects by launch ID × 2 | 2021-10-14 |  |  | Earth | ✓ 1 shared, 1 illustrative |
| 2022-023 · objects by launch ID × 6 | 2022-03-05 |  |  | Earth | Launch example |
| 2023-003 · objects by launch ID × 2 | 2023-01-09 |  |  | Earth | Illustrative |
| 2023-069 · objects by launch ID × 2 | 2023-05-21 |  |  | Earth | Illustrative |
| 2023-072 · objects by launch ID × 3 | 2023-05-25 |  |  | Earth | Launch example |
| 2023-081 · objects by launch ID × 2 | 2023-06-07 |  |  | Earth | Launch example |
| 2023-085 · objects by launch ID × 10 | 2023-06-15 |  |  | Earth | Launch example |
| 2023-091 · objects by launch ID × 11 | 2023-06-27 |  |  | Earth | Launch example |
| 2023-104 · objects by launch ID × 2 | 2023-07-23 |  |  | Earth | Illustrative |
| 2023-117 · objects by launch ID × 2 | 2023-08-10 |  |  | Earth | Launch example |
| 2024-018 · objects by launch ID × 3 | 2024-01-28 |  |  | Earth | 2 illustrative, 1 launch example |
| 2024-085 · objects by launch ID × 2 | 2024-05-07 |  |  | Earth | Illustrative |
| 2024-092 · objects by launch ID × 9 | 2024-05-16 |  |  | Earth | Illustrative |
| 2024-094 · objects by launch ID × 4 | 2024-05-20 |  |  | Earth | Illustrative |
| 2024-105 · objects by launch ID × 5 | 2024-05-30 |  |  | Earth | Illustrative |
| 2024-110 · objects by launch ID × 2 | 2024-06-06 |  |  | Earth | Illustrative |
| 2024-153 · objects by launch ID × 5 | 2024-08-29 |  |  | Earth | 3 launch examples, 2 illustrative |
| 2024-173 · objects by launch ID × 3 | 2024-09-24 |  |  | Earth | Launch example |
| 2024-174 · objects by launch ID × 5 | 2024-09-24 |  |  | Earth | 3 launch examples, 2 illustrative |
| 2024-199 · objects by launch ID × 8 | 2024-11-04 |  |  | Earth | 1 illustrative, 7 launch examples |
| 2024-205 · objects by launch ID × 15 | 2024-11-11 |  |  | Earth | 9 launch examples, 6 illustrative |
| 2024-226 · objects by launch ID × 2 | 2024-11-30 |  |  | Earth | Illustrative |
| 2025-012 · objects by launch ID × 2 | 2025-01-17 |  |  | Earth | Launch example |
| 2025-013 · objects by launch ID × 5 | 2025-01-20 |  |  | Earth | 1 launch example, 4 illustrative |
| 2025-055 · objects by launch ID × 8 | 2025-03-17 |  |  | Earth | 2 launch examples, 6 illustrative |
| 2025-108 · objects by launch ID × 6 | 2025-05-21 |  |  | Earth | 5 launch examples, 1 illustrative |
| 2025-155 · objects by launch ID × 9 | 2025-07-25 |  |  | Earth | Launch example |
| 2025-180 · objects by launch ID × 5 | 2025-08-19 |  |  | Earth | Launch example |
| 2025-197 · objects by launch ID × 3 | 2025-09-05 |  |  | Earth | 2 launch examples, 1 illustrative |
| 2025-226 · objects by launch ID × 3 | 2025-10-11 |  |  | Earth | Illustrative |
| 2025-234 · objects by launch ID × 3 | 2025-10-19 |  |  | Earth | Launch example |
| 2025-274 · objects by launch ID × 3 | 2025-11-26 |  |  | Earth | Launch example |
| 2025-284 · objects by launch ID × 2 | 2025-12-05 |  |  | Earth | Illustrative |
| 2025-292 · objects by launch ID × 7 | 2025-12-10 |  |  | Earth | Launch example |
| 2025-313 · objects by launch ID × 22 | 2025-12-28 |  |  | Earth | ✓ 1 shared, 4 illustrative, 17 launch examples |
| 2026-027 · objects by launch ID × 7 | 2026-02-12 |  |  | Earth | 6 launch examples, 1 illustrative |
| 2026-052 · objects by launch ID × 7 | 2026-03-16 |  |  | Earth | Launch example |
| 2026-106 · objects by launch ID × 5 | 2026-05-15 |  |  | Earth | Launch example |
| 2026-134 · objects by launch ID × 8 | 2026-06-15 |  |  | Earth | Launch example |
| AAC series × 6 | 2023-01-03 to 2023-11-11 |  |  | Earth | Illustrative |
| AEHF series × 6 | 2010-08-14 to 2020-03-26 |  |  | Earth | ✓ shared |
| AEROCUBE series × 10 | 2014-06-19 to 2025-03-15 |  |  | Earth | Illustrative |
| AETHER series × 11 | 2023-11-11 to 2026-01-11 |  |  | Earth | ✓ shared · 2 variants |
| APRIZESAT series × 10 | 2004-06-29 to 2014-06-19 |  |  | Earth | ✓ shared |
| APSTAR series × 6 | 2012-03-31 to 2023-01-12 |  |  | Earth | Illustrative |
| ASIASAT series × 6 | 2003-04-12 to 2017-09-28 |  |  | Earth | Illustrative |
| ASTRA series × 11 | 2006-04-20 to 2024-06-20 |  |  | Earth | Illustrative |
| BANDWAGON series × 13 | 2024-12-21 to 2025-11-02 |  |  | Earth | 2 illustrative, 11 launch examples |
| BEIDOU series × 39 | 2010-01-16 to 2024-09-19 |  |  | Earth | ✓ 31 shared, 8 illustrative |
| BRO series × 16 | 2022-01-13 to 2026-07-07 |  |  | Earth | Illustrative |
| CAPELLA series × 9 | 2023-08-23 to 2026-03-30 |  |  | Earth | ✓ shared |
| CARTOSAT series × 7 | 2008-04-28 to 2019-11-27 |  |  | Earth | ✓ shared · 2 variants |
| CENTISPACE series × 33 | 2018-09-29 to 2026-06-17 |  |  | Earth | Illustrative · 2 variants |
| CHECKMATE series × 9 | 2023-04-02 to 2023-09-02 |  |  | Earth | Illustrative |
| CHUANGXIN series × 11 | 2003-10-21 to 2023-12-05 |  |  | Earth | Illustrative |
| CONNECTA series × 17 | 2023-01-03 to 2026-01-11 |  |  | Earth | Illustrative |
| COSMOS · numbered entries × 81 | 2001-12-28 to 2026-04-23 |  |  | Earth | ✓ 40 shared, 41 illustrative |
| DIRECTV series × 6 | 2002-05-07 to 2015-05-27 |  |  | Earth | Illustrative |
| ECHOSTAR series × 11 | 2006-02-15 to 2026-03-10 |  |  | Earth | Illustrative |
| EUTELSAT series × 28 | 2005-12-29 to 2024-03-30 |  |  | Earth | ✓ 13 shared, 15 illustrative |
| EXPRESS series × 12 | 2009-02-11 to 2021-12-13 |  |  | Earth | ✓ 8 shared, 4 illustrative |
| FENGYUN series × 13 | 2008-05-27 to 2025-12-26 |  |  | Earth | ✓ shared · 6 variants |
| FORMOSAT series × 9 | 2017-08-24 to 2025-11-28 |  |  | Earth | ✓ shared · 2 of 9, 7 illustrative |
| FOSSASAT series × 8 | 2025-01-14 to 2026-07-07 |  |  | Earth | ✓ shared · 3U |
| GALAXY series × 15 | 2002-06-15 to 2023-08-03 |  |  | Earth | Illustrative · 5 platforms |
| Galileo (GSAT) series × 32 | 2011-10-21 to 2025-12-17 |  |  | Earth | ✓ shared · 2 variants |
| GAOFEN series × 36 | 2013-04-26 to 2025-10-26 |  |  | Earth | ✓ shared · 2 of 36, 34 illustrative |
| GEESAT series × 63 | 2022-06-02 to 2025-09-24 |  |  | Earth | ✓ shared |
| GEOSCAN series × 6 | 2025-07-25 |  |  | Earth | ✓ shared · 3U |
| GHGSAT series × 9 | 2021-01-24 to 2025-06-23 |  |  | Earth | ✓ shared · 2 variants |
| GLOBALSTAR series × 28 | 2007-05-29 to 2022-06-19 |  |  | Earth | ✓ shared · 2 variants |
| GLONASS (COSMOS) series × 25 | 2007-10-26 to 2025-09-13 |  |  | Earth | ✓ shared · 3 variants |
| GONETS series × 23 | 2012-07-28 to 2022-10-22 |  |  | Earth | ✓ shared |
| GRUS series × 13 | 2018-12-27 to 2026-07-07 |  |  | Earth | ✓ shared · 2 variants |
| GSAT series × 17 | 2011-05-20 to 2024-11-18 |  |  | Earth | ✓ GSAT-6, 16 illustrative |
| HAIYANG series × 10 | 2007-04-11 to 2026-07-01 |  |  | Earth | ✓ shared · 6 variants |
| HAWK series × 39 | 2018-12-03 to 2026-03-30 |  |  | Earth | ✓ shared · 2 variants |
| HEAD series × 6 | 2017-11-14 to 2023-08-14 |  |  | Earth | ✓ HEAD-1, 5 illustrative |
| HERMES series × 6 | 2025-03-15 |  |  | Earth | ✓ shared |
| HULIANWANG series × 198 | 2023-07-09 to 2026-06-17 |  |  | Earth | Illustrative |
| ICEYE series × 52 | 2018-12-03 to 2026-07-07 |  |  | Earth | ✓ shared |
| INMARSAT series × 13 | 1996-04-03 to 2021-12-22 |  |  | Earth | ✓ shared · 5 variants |
| INTELSAT series × 26 | 2001-08-30 to 2023-04-07 |  |  | Earth | ✓ 35e, 37e and 40e · 23 illustrative |
| ION series × 19 | 2021-01-24 to 2026-07-07 |  |  | Earth | ✓ shared |
| IRIDE series × 31 | 2025-01-14 to 2026-05-03 |  |  | Earth | ✓ shared · 2 variants |
| IRNSS series × 7 | 2013-07-01 to 2018-04-11 |  |  | Earth | ✓ shared |
| JCSAT series × 9 | 2006-04-12 to 2020-02-18 |  |  | Earth | ✓ 17 and 18 · 7 illustrative |
| JILIN series × 41 | 2015-10-07 to 2026-04-14 |  |  | Earth | ✓ shared · 29 of 41, 12 illustrative |
| KINEIS series × 25 | 2024-06-20 to 2025-03-18 |  |  | Earth | ✓ shared |
| KOREASAT series × 6 | 2006-08-22 to 2024-11-11 |  |  | Earth | Illustrative · 4 platforms |
| LEGION series × 6 | 2024-05-02 to 2025-02-04 |  |  | Earth | ✓ shared |
| NINGXIA series × 10 | 2019-11-13 to 2021-07-09 |  |  | Earth | ✓ shared |
| NUSAT series × 18 | 2022-04-01 to 2026-03-30 |  |  | Earth | ✓ shared |
| O3B series × 30 | 2013-06-25 to 2025-07-22 |  |  | Earth | ✓ shared · 2 variants |
| ORBCOMM series × 14 | 1997-12-23 to 2015-12-22 |  |  | Earth | ✓ shared · 2 variants |
| PELICAN series × 9 | 2023-11-11 to 2026-07-07 |  |  | Earth | ✓ shared |
| PIESAT series × 12 | 2023-03-30 to 2024-12-16 |  |  | Earth | Illustrative · 2 variants |
| PRAETORIAN series × 21 | 2025-09-10 |  |  | Earth | ✓ shared · York |
| QIANFAN series × 238 | 2024-08-06 to 2026-07-05 |  |  | Earth | ✓ shared |
| QPS series × 9 | 2023-12-15 to 2025-12-21 |  |  | Earth | ✓ shared |
| RASSVET series × 15 | 2026-03-23 |  |  | Earth | ✓ shared |
| Rodnik-S (COSMOS) series × 23 | 2005-12-21 to 2025-11-25 |  |  | Earth | Illustrative |
| SAUDICOMSAT series × 7 | 2004-06-29 to 2007-04-17 |  |  | Earth | ✓ shared |
| SAUDISAT series × 6 | 2002-12-20 to 2018-12-07 |  |  | Earth | ✓ 4 shared, 2 illustrative |
| SBIRS series × 6 | 2011-05-07 to 2022-08-04 |  |  | Earth | ✓ shared |
| SCS series × 12 | 2025-05-14 |  |  | Earth | ✓ shared |
| SES series × 20 | 2009-05-16 to 2023-03-17 |  |  | Earth | Illustrative |
| SHIJIAN series × 25 | 2004-09-08 to 2026-06-16 |  |  | Earth | ✓ 3 shared, 22 illustrative |
| SHIYAN series × 41 | 2004-04-18 to 2026-03-27 |  |  | Earth | ✓ 3 shared, 38 illustrative |
| SITRO series × 41 | 2023-06-27 to 2025-12-28 |  |  | Earth | Illustrative |
| SKYSAT series × 14 | 2013-11-21 to 2018-12-03 |  |  | Earth | ✓ shared |
| SPACEMOBILE series × 9 | 2024-09-12 to 2026-06-17 |  |  | Earth | ✓ shared |
| STRIX series × 8 | 2022-09-15 to 2026-06-26 |  |  | Earth | ✓ shared |
| SUPERVIEW series × 13 | 2018-01-09 to 2026-03-25 |  |  | Earth | Illustrative |
| TEVEL2 series × 9 | 2025-03-15 |  |  | Earth | Illustrative |
| TIANHUI series × 14 | 2019-04-29 to 2025-12-30 |  |  | Earth | Illustrative |
| TIANLIAN series × 7 | 2016-11-22 to 2025-04-27 |  |  | Earth | ✓ shared |
| TIANMU series × 20 | 2023-03-22 to 2024-01-05 |  |  | Earth | Illustrative |
| TIANPING series × 7 | 2022-03-30 to 2025-04-03 |  |  | Earth | Illustrative |
| TIANQI series × 29 | 2019-06-05 to 2026-01-15 |  |  | Earth | Illustrative |
| TIANYI series × 6 | 2025-05-17 |  |  | Earth | ✓ shared |
| TJS series × 24 | 2015-09-12 to 2026-06-23 |  |  | Earth | Illustrative |
| TOMORROW series × 11 | 2024-08-16 to 2026-01-11 |  |  | Earth | Illustrative |
| TRANSPORTER series × 36 | 2024-03-04 to 2026-03-30 |  |  | Earth | 6 illustrative, 30 launch examples |
| TURKSAT series × 6 | 2008-06-12 to 2024-07-08 |  |  | Earth | Illustrative |
| WGS series × 10 | 2007-10-11 to 2019-03-16 |  |  | Earth | ✓ shared |
| WILDFIRE series × 10 | 2023-09-02 |  |  | Earth | ✓ shared |
| YAM series × 14 | 2021-06-30 to 2026-07-07 |  |  | Earth | ✓ 13 shared, 1 illustrative |
| YAOGAN series × 163 | 2007-05-25 to 2026-03-15 |  |  | Earth | Illustrative |
| YUNHAI series × 18 | 2016-11-11 to 2024-03-26 |  |  | Earth | Illustrative |
| YUNYAO series × 9 | 2024-01-11 to 2025-03-21 |  |  | Earth | Illustrative |
| ZHONGXING series × 17 | 2008-06-09 to 2025-02-22 |  |  | Earth | Illustrative |
| 2021-050D · 48843 | 2021-06-11 |  |  | Earth | Illustrative |
| 2022-056B · 52717 | 2022-05-20 |  |  | Earth | Illustrative |
| 2022-089C · 64627 | 2022-08-01 |  |  | Earth | Illustrative |
| 2023-048A · 56157 | 2023-03-31 |  |  | Earth | Illustrative |
| 2023-189A · 58502 | 2023-12-04 |  |  | Earth | Illustrative |
| 2024-095A · 59810 | 2024-05-21 |  |  | Earth | Launch example |
| 2024-166B · 61180 | 2024-09-17 |  |  | Earth | Illustrative |
| 239ALFEROV (RS61S) · 64881 | 2025-07-25 |  |  | Earth | Illustrative |
| 6GSTARLAB · 66683 | 2025-11-28 |  |  | Earth | Illustrative |
| A-SEANSAT-PG1 · 57197 | 2023-06-27 |  |  | Earth | Illustrative |
| ABS-2 · 39508 | 2014-02-06 |  |  | Earth | Illustrative |
| ABS-2A (MONGOLSAT-1) · 41588 | 2016-06-15 |  |  | Earth | Illustrative |
| ABS-3A · 40424 | 2015-03-02 |  |  | Earth | Illustrative |
| ABS-4 (MOBISAT-1) · 28184 | 2004-03-13 |  |  | Earth | Illustrative |
| ABS-6 · 25924 | 1999-09-26 |  |  | Earth | Illustrative |
| AC1-001 · 66744 | 2025-11-28 |  |  | Earth | ✓ shared |
| AC1-002 · 66745 | 2025-11-28 |  |  | Earth | ✓ shared |
| AC1-003 · 66689 | 2025-11-28 |  |  | Earth | ✓ shared |
| ACCENTURE-1 · 66767 | 2025-11-28 |  |  | Earth | Illustrative |
| ACS3 · 59588 | 2024-04-23 |  |  | Earth | Illustrative |
| AE1A · 68487 | 2026-03-30 |  |  | Earth | Illustrative |
| AE1C · 62649 | 2025-01-14 |  |  | Earth | Illustrative |
| AE2A · 64591 | 2025-06-23 |  |  | Earth | Illustrative |
| AE3VA · 64563 | 2025-06-23 |  |  | Earth | Illustrative |
| AE5RA · 66685 | 2025-11-28 |  |  | Earth | Illustrative |
| AE5RB · 66693 | 2025-11-28 |  |  | Earth | Illustrative |
| AE5RC · 66677 | 2025-11-28 |  |  | Earth | Illustrative |
| AEPEX · 68506 | 2026-03-30 |  |  | Earth | Illustrative |
| AFR-1 · 56964 | 2023-06-12 |  |  | Earth | ✓ shared |
| AGGIESAT6 (AGS6) · 68634 | 2026-04-07 |  |  | Earth | Illustrative |
| AGILA · 62456 | 2024-12-29 |  |  | Earth | ✓ shared |
| AIGLONSAT-1 · 68437 | 2026-03-30 |  |  | Earth | Illustrative |
| AII-BRAVO · 48270 | 2021-04-29 |  |  | Earth | Illustrative |
| AISSAT 4 · 68454 | 2026-03-30 |  |  | Earth | Illustrative |
| AIST-2T 1 · 67253 | 2025-12-28 |  |  | Earth | Illustrative |
| AIST-2T 2 · 67254 | 2025-12-28 |  |  | Earth | Illustrative |
| AISTECHSAT 2 · 43768 | 2018-12-03 |  |  | Earth | Illustrative |
| AJISAI (EGS) · 16908 | 1986-08-12 |  |  | Earth | ✓ shared |
| AL MUNTHER · 63240 | 2025-03-15 |  |  | Earth | Illustrative |
| AL YAH 3 · 43174 | 2018-01-25 |  |  | Earth | Illustrative |
| ALCOMSAT 1 · 43039 | 2017-12-10 |  |  | Earth | Illustrative |
| ALICE · 39467 | 2013-12-06 |  |  | Earth | Illustrative |
| ALISIO-1 · 58562 | 2023-12-01 |  |  | Earth | Illustrative |
| ALOS-2 · 39766 | 2014-05-24 |  |  | Earth | ✓ shared |
| ALOS-4 (DAICHI-4) · 60182 | 2024-07-01 |  |  | Earth | ✓ shared |
| ALPHASAT · 39215 | 2013-07-25 |  |  | Earth | Illustrative |
| ALSAT-1B · 41785 | 2016-09-26 |  |  | Earth | ✓ shared |
| ALSAT-2A · 36798 | 2010-07-12 |  |  | Earth | ✓ shared |
| ALSAT-2B · 41786 | 2016-09-26 |  |  | Earth | ✓ shared |
| ALSAT-3A · 67474 | 2026-01-15 |  |  | Earth | Illustrative |
| ALSAT-3B · 67646 | 2026-01-31 |  |  | Earth | Illustrative |
| ALTAIR (RS65S) · 61779 | 2024-11-04 |  |  | Earth | Illustrative |
| AMAZONAS 2 · 35942 | 2009-10-01 |  |  | Earth | Illustrative |
| AMAZONAS 3 · 39078 | 2013-02-07 |  |  | Earth | Illustrative |
| AMAZONAS 4A · 39616 | 2014-03-22 |  |  | Earth | Illustrative |
| AMAZONAS 5 · 42934 | 2017-09-11 |  |  | Earth | Illustrative |
| AMAZONAS NEXUS · 55508 | 2023-02-07 |  |  | Earth | Illustrative |
| AMAZONIA 1 · 47699 | 2021-02-28 |  |  | Earth | ✓ shared |
| AMC-14 · 32708 | 2008-03-14 |  |  | Earth | Illustrative |
| AMC-15 · 28446 | 2004-10-14 |  |  | Earth | Illustrative |
| AMC-6 · 26580 | 2000-10-21 |  |  | Earth | Illustrative |
| AMOS-17 · 44479 | 2019-08-06 |  |  | Earth | Illustrative |
| AMOS-3 · 32794 | 2008-04-28 |  |  | Earth | ✓ shared |
| AMOS-4 · 39237 | 2013-08-31 |  |  | Earth | Illustrative |
| ANDESITE · 45726 | 2020-06-13 |  |  | Earth | Illustrative |
| ANDURIL-216 · 69879 | 2026-07-07 |  |  | Earth | Illustrative |
| ANGOSAT 2 · 54033 | 2022-10-12 |  |  | Earth | Illustrative |
| ANIK F1R · 28868 | 2005-09-08 |  |  | Earth | Illustrative |
| ANIK F2 · 28378 | 2004-07-18 |  |  | Earth | Illustrative |
| ANIK F3 · 31102 | 2007-04-09 |  |  | Earth | Illustrative |
| ANIK G1 · 39127 | 2013-04-15 |  |  | Earth | Illustrative |
| ANISCSAT-1 · 66671 | 2025-11-28 |  |  | Earth | Illustrative |
| ANSER FOLLOWER 1 · 58019 | 2023-10-09 |  |  | Earth | Illustrative |
| ANSER FOLLOWER 2 · 58018 | 2023-10-09 |  |  | Earth | Illustrative |
| ANSER LEADER-S · 62644 | 2025-01-14 |  |  | Earth | Illustrative |
| APEX ARIES 1 · 59129 | 2024-03-04 |  |  | Earth | Illustrative |
| ARABSAT-5A · 36745 | 2010-06-26 |  |  | Earth | Illustrative |
| ARABSAT-5C · 37810 | 2011-09-21 |  |  | Earth | Illustrative |
| ARABSAT-6A · 44186 | 2019-04-11 |  |  | Earth | Illustrative |
| ARABSAT-7B (BADR-8) · 56757 | 2023-05-27 |  |  | Earth | ✓ shared |
| ARASE (ERG) · 41896 | 2016-12-20 |  |  | Earth | ✓ shared |
| ARCSAT-1 · 52161 | 2022-04-01 |  |  | Earth | Illustrative |
| ARCSTONE · 64540 | 2025-06-23 |  |  | Earth | Illustrative |
| ARCTIC WEATHER SATELLITE · 60543 | 2024-08-16 |  |  | Earth | ✓ shared |
| ARCTURUS · 56371 | 2023-05-01 |  |  | Earth | ✓ shared |
| ARICA-2 · 68796 | 2026-04-23 |  |  | Earth | Illustrative |
| ARIRANG-2 (KOMPSAT-2) · 29268 | 2006-07-28 |  |  | Earth | ✓ shared |
| ARIRANG-3 (KOMPSAT-3) · 38338 | 2012-05-17 |  |  | Earth | ✓ shared |
| ARIRANG-5 (KOMPSAT-5) · 39227 | 2013-08-22 |  |  | Earth | ✓ shared |
| ARKTIKA-M 1 · 47719 | 2021-02-28 |  |  | Earth | Illustrative |
| ARKTIKA-M 2 · 58584 | 2023-12-16 |  |  | Earth | Illustrative |
| ARSAT 1 · 40272 | 2014-10-16 |  |  | Earth | Illustrative |
| ARSAT 2 · 40941 | 2015-09-30 |  |  | Earth | Illustrative |
| ARVAKER-1 · 63252 | 2025-03-15 |  |  | Earth | Illustrative |
| ARVAKER-2 · 64567 | 2025-06-23 |  |  | Earth | Illustrative |
| ARVAKER-3 · 64566 | 2025-06-23 |  |  | Earth | Illustrative |
| ASBM-1 · 60422 | 2024-08-12 |  |  | Earth | Illustrative |
| ASBM-2 · 60423 | 2024-08-12 |  |  | Earth | Illustrative |
| ASCENT · 51287 | 2021-12-07 |  |  | Earth | Illustrative |
| ASIASTAR · 26107 | 2000-03-21 |  |  | Earth | Illustrative |
| ASNARO · 40298 | 2014-11-06 |  |  | Earth | ✓ shared |
| ASNARO-2 · 43152 | 2018-01-17 |  |  | Earth | ✓ shared |
| ASO-S · 54029 | 2022-10-08 |  |  | Earth | ✓ shared |
| ASRTU-1 (AO-123) · 61781 | 2024-11-04 |  |  | Earth | Illustrative |
| ASTRANIS UTILITYSAT · 62454 | 2024-12-29 |  |  | Earth | ✓ shared |
| ASTROCAST 0.1 · 43798 | 2018-12-03 |  |  | Earth | Illustrative |
| ASTROCAST-0401 · 55110 | 2023-01-03 |  |  | Earth | Illustrative |
| ASTROCAST-0402 · 55109 | 2023-01-03 |  |  | Earth | Illustrative |
| ASTROCAST-0403 · 55111 | 2023-01-03 |  |  | Earth | Illustrative |
| ASTROCAST-0404 · 55112 | 2023-01-03 |  |  | Earth | Illustrative |
| ASTROSAT · 40930 | 2015-09-28 |  |  | Earth | ✓ shared |
| AT&T T-16 · 44333 | 2019-06-20 |  |  | Earth | Illustrative |
| ATHENA · 46275 | 2020-09-03 |  |  | Earth | Illustrative |
| ATHENA EPIC · 64871 | 2025-07-23 |  |  | Earth | Illustrative |
| ATHENA-FIDUS · 39509 | 2014-02-06 |  |  | Earth | Illustrative |
| AUTCUBE 2 · 43681 | 2018-10-29 |  |  | Earth | Illustrative |
| AVION KALUGA 650 · 57195 | 2023-06-27 |  |  | Earth | Illustrative |
| AZERSPACE 1 · 39079 | 2013-02-07 |  |  | Earth | Illustrative |
| AZERSPACE 2 (IS-38) · 43632 | 2018-09-25 |  |  | Earth | Illustrative |
| BADR-4 · 29526 | 2006-11-08 |  |  | Earth | Illustrative |
| BADR-5 · 36592 | 2010-06-03 |  |  | Earth | Illustrative |
| BADR-7 (ARABSAT-6B) · 41029 | 2015-11-10 |  |  | Earth | Illustrative |
| BALKAN-1 · 62611 | 2025-01-14 |  |  | Earth | Illustrative |
| BALKAN-2 · 69024 | 2026-05-03 |  |  | Earth | Illustrative |
| BALKAN-3 · 69903 | 2026-07-07 |  |  | Earth | Illustrative |
| BANGABANDHUSAT-1 · 43463 | 2018-05-11 |  |  | Earth | Illustrative |
| BASIL · 65301 | 2025-08-23 |  |  | Earth | Illustrative |
| BB 1 · 56171 | 2023-04-02 |  |  | Earth | Illustrative |
| BB 2 · 56170 | 2023-04-02 |  |  | Earth | Illustrative |
| BB3 · 57760 | 2023-09-02 |  |  | Earth | Illustrative |
| BB4 · 57757 | 2023-09-02 |  |  | Earth | Illustrative |
| BEE-1000 · 66650 | 2025-11-26 |  |  | Earth | Illustrative |
| BEESAT-1 · 35933 | 2009-09-23 |  |  | Earth | Illustrative |
| BEIJING 1 · 28890 | 2005-10-27 |  |  | Earth | Illustrative |
| BEIJING-3B · 53587 | 2022-08-24 |  |  | Earth | Illustrative |
| BELINTERSAT-1 · 41238 | 2016-01-15 |  |  | Earth | Illustrative |
| BESSA · 68836 | 2026-03-30 |  |  | Earth | Illustrative |
| BIFROST-DNK · 64588 | 2025-06-23 |  |  | Earth | Illustrative |
| BIOMASS · 63772 | 2025-04-29 |  |  | Earth | ✓ shared |
| BIRKELAND · 55015 | 2023-01-03 |  |  | Earth | Illustrative |
| BISONSAT · 40974 | 2015-10-08 |  |  | Earth | Illustrative |
| BLACK KITE-1 · 66741 | 2025-11-28 |  |  | Earth | Illustrative |
| BLACK KITE-2 · 68474 | 2026-03-30 |  |  | Earth | Illustrative |
| BLACKCAT · 67369 | 2026-01-11 |  |  | Earth | Illustrative |
| BLACKJACK ACES-1 · 56956 | 2023-06-12 |  |  | Earth | Illustrative |
| BLACKJACK ACES-2 · 56955 | 2023-06-12 |  |  | Earth | Illustrative |
| BLACKJACK ACES-3 · 56950 | 2023-06-12 |  |  | Earth | Illustrative |
| BLUEBON · 62688 | 2025-01-14 |  |  | Earth | Illustrative |
| BLUEWALKER-3 · 53807 | 2022-09-11 |  |  | Earth | Illustrative |
| BNU-1 (JINGSHI 1) · 44529 | 2019-09-12 |  |  | Earth | Illustrative |
| BOHR · 69917 | 2026-07-07 |  |  | Earth | Illustrative |
| BOTSAT-1 · 63216 | 2025-03-15 |  |  | Earth | Illustrative |
| BRISAT · 41591 | 2016-06-18 |  |  | Earth | Illustrative |
| BRITE-AUSTRIA · 39091 | 2013-02-25 |  |  | Earth | Illustrative |
| BRITE-CA1 (TORONTO) · 40020 | 2014-06-19 |  |  | Earth | Illustrative |
| BRITE-PL2 (HEWELIUSZ) · 40119 | 2014-08-19 |  |  | Earth | Illustrative |
| BSAT-2A · 26720 | 2001-03-08 |  |  | Earth | Illustrative |
| BSAT-3B · 37207 | 2010-10-28 |  |  | Earth | Illustrative |
| BSAT-3C (JCSAT-110R) · 37776 | 2011-08-06 |  |  | Earth | Illustrative |
| BSAT-4A · 42951 | 2017-09-29 |  |  | Earth | Illustrative |
| BSAT-4B · 46112 | 2020-08-15 |  |  | Earth | Illustrative |
| BSLT-3 · 69009 | 2026-05-03 |  |  | Earth | Illustrative |
| BUCCANEER MM · 63245 | 2025-03-15 |  |  | Earth | ✓ shared |
| BUFENG 1A · 44310 | 2019-06-05 |  |  | Earth | Illustrative |
| BUFENG 1B · 44311 | 2019-06-05 |  |  | Earth | Illustrative |
| BUGSAT-1 (TITA) · 40014 | 2014-06-19 |  |  | Earth | Illustrative |
| BULGARIASAT-1 · 42801 | 2017-06-23 |  |  | Earth | Illustrative |
| BUSANSAT · 68989 | 2026-05-03 |  |  | Earth | Illustrative |
| BUZZER-1 · 62609 | 2025-01-14 |  |  | Earth | Illustrative |
| CALSPHERE 1 · 900 | 1964-10-06 |  |  | Earth | Illustrative |
| CALSPHERE 2 · 902 | 1964-10-06 |  |  | Earth | Illustrative |
| CALSPHERE 4A · 1520 | 1965-08-13 |  |  | Earth | Illustrative |
| CAMOES · 68507 | 2026-03-30 |  |  | Earth | Illustrative |
| CANVAS · 68635 | 2026-04-07 |  |  | Earth | Illustrative |
| CANX-2 · 32790 | 2008-04-28 |  |  | Earth | ✓ shared |
| CANX-4 · 40055 | 2014-06-30 |  |  | Earth | ✓ shared |
| CANX-5 · 40056 | 2014-06-30 |  |  | Earth | ✓ shared |
| CARBONITE 1 (CBNT-1) · 40718 | 2015-07-10 |  |  | Earth | Illustrative |
| CARBSAR · 67397 | 2026-01-11 |  |  | Earth | ✓ shared |
| CAS-2T & KS-1Q · 41847 | 2016-11-09 |  |  | Earth | Illustrative |
| CAS500-1 · 47932 | 2021-03-22 |  |  | Earth | ✓ shared |
| CAS500-2 · 69013 | 2026-05-03 |  |  | Earth | ✓ shared |
| CAS500-3 · 66655 | 2025-11-26 |  |  | Earth | Illustrative |
| CAS500-4 · 69869 | 2026-07-07 |  |  | Earth | Illustrative |
| CASSIOPE · 39265 | 2013-09-29 |  |  | Earth | ✓ shared |
| CATCH-1 · 60088 | 2024-06-22 |  |  | Earth | Illustrative |
| CBERS 4 · 40336 | 2014-12-07 |  |  | Earth | ✓ shared |
| CBERS 4A · 44883 | 2019-12-20 |  |  | Earth | ✓ shared |
| CE-SAT-IE · 58987 | 2024-02-17 |  |  | Earth | Illustrative |
| CELESTIS-02 & TAURUS R/B · 25160 | 1998-02-10 |  |  | Earth | Illustrative |
| CELESTIS-17 & SHERPA-FX1 · 47486 | 2021-01-24 |  |  | Earth | Illustrative |
| CELTEE 1 · 41850 | 2016-11-11 |  |  | Earth | Illustrative |
| CENTAURI-1 · 43809 | 2018-12-03 |  |  | Earth | Illustrative |
| CENTAURI-6 · 59451 | 2024-04-07 |  |  | Earth | Illustrative |
| CENTAURI-7 · 62708 | 2025-01-14 |  |  | Earth | Illustrative |
| CENTAURI-8 · 62714 | 2025-01-14 |  |  | Earth | Illustrative |
| CENTAURI-9 · 69924 | 2026-07-07 |  |  | Earth | Illustrative |
| CFOSAT · 43662 | 2018-10-29 |  |  | Earth | ✓ shared |
| CHAMRAN-1 · 61072 | 2024-09-14 |  |  | Earth | Illustrative |
| CHEOPS · 44874 | 2019-12-18 |  |  | Earth | ✓ shared |
| CHINASAT 16 (SJ-13) · 42662 | 2017-04-12 |  |  | Earth | Illustrative |
| CHINASAT 3B · 64062 | 2025-05-20 |  |  | Earth | Illustrative |
| CHINASAT 9B · 49125 | 2021-09-09 |  |  | Earth | Illustrative |
| CHINASAT 9C · 64470 | 2025-06-20 |  |  | Earth | Illustrative |
| CHUANG XIN 26 (CX-26) · 69972 | 2026-07-10 |  |  | Earth | Illustrative |
| CHUTIAN-2 A · 66409 | 2025-11-09 |  |  | Earth | Illustrative |
| CHUTIAN-2 B · 66410 | 2025-11-09 |  |  | Earth | Illustrative |
| CINEMA · 38764 | 2012-09-13 |  |  | Earth | Illustrative |
| CLOUDCT-PRECURSOR · 69939 | 2026-07-07 |  |  | Earth | Illustrative |
| CMS-01 · 47256 | 2020-12-17 |  |  | Earth | Illustrative |
| CMS-02 (GSAT-24) · 52903 | 2022-06-22 |  |  | Earth | Illustrative |
| CMS-03 (GSAT-7R) · 66311 | 2025-11-02 |  |  | Earth | Illustrative |
| CO3D 1 · 64903 | 2025-07-26 |  |  | Earth | ✓ shared |
| CO3D 2 · 64902 | 2025-07-26 |  |  | Earth | ✓ shared |
| CO3D 3 · 64900 | 2025-07-26 |  |  | Earth | ✓ shared |
| CO3D 4 · 64901 | 2025-07-26 |  |  | Earth | ✓ shared |
| COLIBRI-S (RS67S) · 61746 | 2024-11-04 |  |  | Earth | Illustrative |
| COMSATBW-1 · 35943 | 2009-10-01 |  |  | Earth | Illustrative |
| COMSATBW-2 · 36582 | 2010-05-21 |  |  | Earth | Illustrative |
| CONTECSAT-1 · 59117 | 2024-03-04 |  |  | Earth | Illustrative |
| CONTINUUM-1 · 55045 | 2023-01-03 |  |  | Earth | Illustrative |
| CORIOLIS · 27640 | 2003-01-06 |  |  | Earth | ✓ shared |
| CORVUS BC1 · 42847 | 2017-07-14 |  |  | Earth | Illustrative |
| CORVUS BC2 · 42846 | 2017-07-14 |  |  | Earth | Illustrative |
| CORVUS BC4 · 43767 | 2018-12-03 |  |  | Earth | Illustrative |
| COSMIC · 66658 | 2025-11-26 |  |  | Earth | Illustrative |
| COSMO · 68460 | 2026-03-30 |  |  | Earth | Illustrative |
| COSMO-SKYMED 1 · 31598 | 2007-06-08 |  |  | Earth | ✓ shared |
| COSMO-SKYMED 2 · 32376 | 2007-12-09 |  |  | Earth | ✓ shared |
| COSMO-SKYMED 3 · 33412 | 2008-10-25 |  |  | Earth | ✓ shared |
| COSMO-SKYMED 4 · 37216 | 2010-11-06 |  |  | Earth | ✓ shared |
| COSMOS 1989 (ETALON 1) · 19751 | 1989-01-10 |  |  | Earth | ✓ shared |
| COSMOS 2024 (ETALON 2) · 20026 | 1989-05-31 |  |  | Earth | ✓ shared |
| COSMOS 2493 (SKRL-756 1) · 39490 | 2013-12-28 |  |  | Earth | Illustrative |
| COSMOS 2494 (SKRL-756 2) · 39491 | 2013-12-28 |  |  | Earth | Illustrative |
| COSMOS 2510 (EKS 1) · 41032 | 2015-11-17 |  |  | Earth | ✓ shared |
| COSMOS 2517 (GEO-IK 2) · 41579 | 2016-06-04 |  |  | Earth | ✓ shared |
| COSMOS 2518 (EKS 2) · 42719 | 2017-05-25 |  |  | Earth | ✓ shared |
| COSMOS 2541 (EKS 3) · 44552 | 2019-09-26 |  |  | Earth | ✓ shared |
| COSMOS 2546 (EKS 4) · 45608 | 2020-05-22 |  |  | Earth | ✓ shared |
| COSMOS 2552 (EKS 5) · 49503 | 2021-11-25 |  |  | Earth | ✓ shared |
| COSMOS 2563 (EKS 6) · 54223 | 2022-11-02 |  |  | Earth | ✓ shared |
| COSMOS 2595 (MOZHAETS 6) · 65589 | 2025-09-13 |  |  | Earth | Illustrative |
| CROCUBE · 62394 | 2024-12-21 |  |  | Earth | Illustrative |
| CRYOSAT 2 · 36508 | 2010-04-08 |  |  | Earth | ✓ shared |
| CS1 · 49261 | 2021-09-27 |  |  | Earth | Illustrative |
| CS2 · 49262 | 2021-09-27 |  |  | Earth | Illustrative |
| CSC-1 · 58022 | 2023-10-09 |  |  | Earth | Illustrative |
| CSC-2 · 58021 | 2023-10-09 |  |  | Earth | Illustrative |
| CSG-1 · 44873 | 2019-12-18 |  |  | Earth | ✓ shared |
| CSG-2 · 51444 | 2022-01-31 |  |  | Earth | ✓ shared |
| CSG-3 · 67304 | 2026-01-03 |  |  | Earth | ✓ shared |
| CSTP 1.1 (STC 1.1) · 57202 | 2023-06-27 |  |  | Earth | Illustrative |
| CSTP 1.2 (STC 1.2) · 57186 | 2023-06-27 |  |  | Earth | Illustrative |
| CTC-0 · 62401 | 2024-12-21 |  |  | Earth | Illustrative |
| CUAVA-2 · 60527 | 2024-08-16 |  |  | Earth | Illustrative |
| CUBEBEL 2 (EU11S) · 57175 | 2023-06-27 |  |  | Earth | Illustrative |
| CUBEBUG-2 (LO-74) · 39440 | 2013-11-21 |  |  | Earth | Illustrative |
| CUBEL · 47448 | 2021-01-24 |  |  | Earth | Illustrative |
| CUBESAT XI-IV (CO-57) · 27848 | 2003-06-30 |  |  | Earth | Illustrative |
| CUBESAT XI-V · 28895 | 2005-10-27 |  |  | Earth | Illustrative |
| CUBESX-HSE 3 (RS42S) · 57178 | 2023-06-27 |  |  | Earth | Illustrative |
| CUBY-1 · 69902 | 2026-07-07 |  |  | Earth | Illustrative |
| CUBY-2 · 69881 | 2026-07-07 |  |  | Earth | Illustrative |
| CUBY-3 · 69875 | 2026-07-07 |  |  | Earth | Illustrative |
| CUBY-4 · 69874 | 2026-07-07 |  |  | Earth | Illustrative |
| CUBY-5 · 69907 | 2026-07-07 |  |  | Earth | Illustrative |
| CUPID · 49264 | 2021-09-27 |  |  | Earth | Illustrative |
| CURIUM ONE · 60242 | 2024-07-09 |  |  | Earth | Illustrative |
| CUTE-1 (CO-55) · 27844 | 2003-06-30 |  |  | Earth | Illustrative |
| CUTE-1.7+APD II (CO-65) · 32785 | 2008-04-28 |  |  | Earth | Illustrative |
| CYBERCUBE · 69938 | 2026-07-07 |  |  | Earth | Illustrative |
| DAMPE · 41173 | 2015-12-17 |  |  | Earth | ✓ shared |
| DAQI-1 · 52257 | 2022-04-15 |  |  | Earth | Illustrative |
| DAQI-2 · 68760 | 2026-04-17 |  |  | Earth | Illustrative |
| DB CHARMS ND · 68455 | 2026-03-30 |  |  | Earth | Illustrative |
| DB GME UT (DB-GLOBE MI*) · 68459 | 2026-03-30 |  |  | Earth | Illustrative |
| DB SKYFORGE CORE TU · 68445 | 2026-03-30 |  |  | Earth | Illustrative |
| DB-PFW · 68466 | 2026-03-30 |  |  | Earth | Illustrative |
| DB-WALI-WMU · 68443 | 2026-03-30 |  |  | Earth | Illustrative |
| DCS-1 · 67263 | 2025-12-28 |  |  | Earth | Illustrative |
| DCUBED-1 (ARAQYS-D1) · 67364 | 2026-01-11 |  |  | Earth | Illustrative |
| DEAR-5 · 67070 | 2025-12-13 |  |  | Earth | Illustrative |
| DEIMOS · 60526 | 2024-08-16 |  |  | Earth | Illustrative |
| DEIMOS-1 · 35681 | 2009-07-29 |  |  | Earth | Illustrative |
| DEIMOS-2 · 40013 | 2014-06-19 |  |  | Earth | ✓ shared |
| DEKART · 46493 | 2020-09-28 |  |  | Earth | Illustrative |
| DEMO8 (TENZING) · 48951 | 2021-06-30 |  |  | Earth | Illustrative |
| DISCO-2 · 68431 | 2026-03-30 |  |  | Earth | Illustrative |
| DISKSAT A · 67222 | 2025-12-18 |  |  | Earth | ✓ shared |
| DISKSAT B · 67220 | 2025-12-18 |  |  | Earth | ✓ shared |
| DISKSAT C · 67219 | 2025-12-18 |  |  | Earth | ✓ shared |
| DISKSAT D · 67221 | 2025-12-18 |  |  | Earth | ✓ shared |
| DIWATA-2B · 43678 | 2018-10-29 |  |  | Earth | Illustrative |
| DLR-TUBSAT · 25757 | 1999-05-26 |  |  | Earth | Illustrative |
| DMC3-FM1 · 40715 | 2015-07-10 |  |  | Earth | ✓ shared |
| DMC3-FM2 · 40716 | 2015-07-10 |  |  | Earth | ✓ shared |
| DMC3-FM3 · 40717 | 2015-07-10 |  |  | Earth | ✓ shared |
| DMSP 5D-3 F16 (USA 172) · 28054 | 2003-10-18 |  |  | Earth | ✓ shared |
| DMSP 5D-3 F17 (USA 191) · 29522 | 2006-11-04 |  |  | Earth | ✓ shared |
| DMSP 5D-3 F18 (USA 210) · 35951 | 2009-10-18 |  |  | Earth | ✓ shared |
| DOJO · 65302 | 2025-08-23 |  |  | Earth | Illustrative |
| DONGPO 08 · 54686 | 2022-12-09 |  |  | Earth | Illustrative |
| DONGPO 09 · 54685 | 2022-12-09 |  |  | Earth | Illustrative |
| DONGPO 10 · 54689 | 2022-12-09 |  |  | Earth | Illustrative |
| DOORY-SAT · 58500 | 2023-12-04 |  |  | Earth | Illustrative |
| DRAGRACER 2 (AUGURY) · 46955 | 2020-11-20 |  |  | Earth | Illustrative |
| DRESDEN · 65297 | 2025-08-23 |  |  | Earth | Illustrative |
| DRISHTI · 69010 | 2026-05-03 |  |  | Earth | Illustrative |
| DROID.002 · 63223 | 2025-03-15 |  |  | Earth | Illustrative |
| DROR 1 · 64784 | 2025-07-13 |  |  | Earth | Illustrative |
| DRUMS · 49401 | 2021-11-09 |  |  | Earth | Illustrative |
| DS-EO · 52935 | 2022-06-30 |  |  | Earth | ✓ shared |
| DS-SAR · 57481 | 2023-07-30 |  |  | Earth | ✓ shared |
| DSN-3 (KIRAMEKI-3) · 61733 | 2024-11-04 |  |  | Earth | Illustrative |
| DSX · 44344 | 2019-06-25 |  |  | Earth | ✓ shared |
| DTC TEST OBJECT A · 69472 | 2026-06-09 |  |  | Earth | Illustrative |
| DTC TEST OBJECT B · 69473 | 2026-06-09 |  |  | Earth | Illustrative |
| DTUSAT-2 · 40030 | 2014-06-19 |  |  | Earth | Illustrative |
| DUBAISAT-1 · 35682 | 2009-07-29 |  |  | Earth | ✓ shared |
| DUBAISAT-2 · 39419 | 2013-11-21 |  |  | Earth | ✓ shared |
| DUMMY SAT 3 · 59479 | 2024-04-11 |  |  | Earth | Illustrative |
| DUPLEX · 66906 | 1998-11-20 |  |  | Earth | ✓ shared |
| DUTHSAT-2 · 64530 | 2025-06-23 |  |  | Earth | Illustrative |
| DX1 · 40071 | 2014-07-08 |  |  | Earth | Illustrative |
| E3T-1 (E3TESTER-1) · 66662 | 2025-11-26 |  |  | Earth | Illustrative |
| EAGLET-I · 43790 | 2018-12-03 |  |  | Earth | Illustrative |
| EARTHCARE · 59908 | 2024-05-28 |  |  | Earth | ✓ shared |
| EDDA-1 · 69017 | 2026-05-03 |  |  | Earth | Illustrative |
| EDISON-1 · 62610 | 2025-01-14 |  |  | Earth | Illustrative |
| EDRS-C · 44475 | 2019-08-06 |  |  | Earth | Illustrative |
| EGYPTSAT-A (MISRSAT-A) · 44047 | 2019-02-21 |  |  | Earth | ✓ shared |
| EINSTEIN PROBE · 58753 | 2024-01-09 |  |  | Earth | ✓ shared |
| ELARASAT MMS-1 · 64539 | 2025-06-23 |  |  | Earth | Illustrative |
| ELEKTRO-L 2 · 41105 | 2015-12-11 |  |  | Earth | ✓ shared |
| ELEKTRO-L 3 · 44903 | 2019-12-24 |  |  | Earth | ✓ shared |
| ELEKTRO-L 4 · 55506 | 2023-02-05 |  |  | Earth | ✓ shared |
| ELEKTRO-L 5 · 67756 | 2026-02-12 |  |  | Earth | ✓ shared |
| ELEVATION-1 · 62677 | 2025-01-14 |  |  | Earth | Illustrative |
| EMISAR · 68427 | 2026-03-30 |  |  | Earth | Illustrative |
| EMISAT · 44078 | 2019-04-01 |  |  | Earth | Illustrative |
| ENMAP · 52159 | 2022-04-01 |  |  | Earth | ✓ shared |
| ENSHI XIDA SHANQUAN · 64962 | 2025-07-29 |  |  | Earth | Illustrative |
| EOS-08 · 60454 | 2024-08-16 |  |  | Earth | ✓ shared |
| EOS-4 · 51656 | 2022-02-14 |  |  | Earth | ✓ shared |
| EOS-6 (OCEANSAT-3) · 54361 | 2022-11-26 |  |  | Earth | ✓ shared |
| EOSSAT-1 · 55053 | 2023-01-03 |  |  | Earth | ✓ shared |
| ERMIS-1 · 68468 | 2026-03-30 |  |  | Earth | Illustrative |
| ERMIS-2 · 68420 | 2026-03-30 |  |  | Earth | Illustrative |
| ERMIS-3 · 68425 | 2026-03-30 |  |  | Earth | Illustrative |
| ERNST · 60528 | 2024-08-16 |  |  | Earth | Illustrative |
| EROS C3 · 54880 | 2022-12-30 |  |  | Earth | ✓ shared |
| ES'HAIL 1 · 39233 | 2013-08-29 |  |  | Earth | Illustrative |
| ES'HAIL 2 · 43700 | 2018-11-15 |  |  | Earth | Illustrative |
| ESEO · 43792 | 2018-12-03 |  |  | Earth | Illustrative |
| ET-001A · 69925 | 2026-07-07 |  |  | Earth | Illustrative |
| ET-001B · 69941 | 2026-07-07 |  |  | Earth | Illustrative |
| ET-001C · 69942 | 2026-07-07 |  |  | Earth | Illustrative |
| ETIHAD-SAT · 63226 | 2025-03-15 |  |  | Earth | ✓ shared |
| ETRSS-1 · 44880 | 2019-12-20 |  |  | Earth | Illustrative |
| ETV-A1 · 51060 | 2022-01-13 |  |  | Earth | Illustrative |
| EUCROPIS · 43807 | 2018-12-03 |  |  | Earth | ✓ shared |
| EWS-G2 (GOES 15) · 36411 | 2010-03-04 |  |  | Earth | Illustrative |
| EWS-G3 (GOES 14) · 35491 | 2009-06-27 |  |  | Earth | Illustrative |
| EXACTVIEW-1 (ADS-1B) · 38709 | 2012-07-22 |  |  | Earth | ✓ shared |
| EXCITE · 43819 | 2018-12-03 |  |  | Earth | Illustrative |
| EXO-0 · 59175 | 2023-11-11 |  |  | Earth | Illustrative |
| EYCORE-1 · 69011 | 2026-05-03 |  |  | Earth | Illustrative |
| EYESAT A (AO-27) · 22825 | 1993-09-26 |  |  | Earth | ✓ shared |
| EZIE-A · 63247 | 2025-03-15 |  |  | Earth | Illustrative |
| EZIE-B · 63250 | 2025-03-15 |  |  | Earth | Illustrative |
| EZIE-C · 63249 | 2025-03-15 |  |  | Earth | Illustrative |
| FALCON EYE 2 · 47226 | 2020-12-02 |  |  | Earth | Illustrative |
| FALCONSAT-10 · 58291 | 2023-11-11 |  |  | Earth | Illustrative |
| FALCONSAT-6 · 43815 | 2018-12-03 |  |  | Earth | Illustrative |
| FASTSAT-HSV01 (USA 220) · 37225 | 2010-11-20 |  |  | Earth | ✓ shared |
| FEMTO-1 · 68419 | 2026-03-30 |  |  | Earth | Illustrative |
| FFLY01 · 65320 | 2025-08-26 |  |  | Earth | Illustrative |
| FFLY02 · 65322 | 2025-08-26 |  |  | Earth | Illustrative |
| FFLY03 · 65319 | 2025-08-26 |  |  | Earth | Illustrative |
| FGN-100-D2 · 66299 | 2025-11-02 |  |  | Earth | Illustrative |
| FGN-100-D3 · 68464 | 2026-03-30 |  |  | Earth | Illustrative |
| FIREFLY-1 · 62701 | 2025-01-14 |  |  | Earth | Illustrative |
| FIREFLY-2 · 62704 | 2025-01-14 |  |  | Earth | Illustrative |
| FIREFLY-3 · 62710 | 2025-01-14 |  |  | Earth | Illustrative |
| FIRESAT 0 (MUSAT-4) · 63256 | 2025-03-15 |  |  | Earth | ✓ shared |
| FIRESAT1 · 69886 | 2026-07-07 |  |  | Earth | ✓ shared |
| FIRESAT2 · 69873 | 2026-07-07 |  |  | Earth | ✓ shared |
| FIRESAT3 · 69890 | 2026-07-07 |  |  | Earth | ✓ shared |
| FLAMINGO-1 · 67391 | 2026-01-11 |  |  | Earth | Illustrative |
| FLORIPASAT-1 · 44885 | 2019-12-20 |  |  | Earth | Illustrative |
| FLTSATCOM 8 (USA 46) · 20253 | 1989-09-25 |  |  | Earth | ✓ shared |
| FLYING LAPTOP · 42831 | 2017-07-14 |  |  | Earth | Illustrative |
| FLYLAB1 · 68472 | 2026-03-30 |  |  | Earth | Illustrative |
| FLYLAB2 · 68503 | 2026-03-30 |  |  | Earth | Illustrative |
| FM-5 · 35493 | 2009-06-30 |  |  | Earth | Illustrative |
| FM-6 · 39360 | 2013-10-25 |  |  | Earth | Illustrative |
| FORESAIL-1 PRIME · 66778 | 2025-11-28 |  |  | Earth | Illustrative |
| FOREST-16 (SOWITASGOHT) · 68998 | 2026-05-03 |  |  | Earth | Illustrative |
| FOREST-17 (TELPERION) · 68988 | 2026-05-03 |  |  | Earth | Illustrative |
| FOREST-18 (MANGOSHRIKH*) · 68999 | 2026-05-03 |  |  | Earth | Illustrative |
| FOREST-19 (PATADASTRA) · 69001 | 2026-05-03 |  |  | Earth | Illustrative |
| FOREST-3 · 62682 | 2025-01-14 |  |  | Earth | Illustrative |
| FORGESTAR-1 · 64546 | 2025-06-23 |  |  | Earth | Illustrative |
| FORTE · 24920 | 1997-08-29 |  |  | Earth | ✓ shared |
| FOSSASA-2E23 · 66788 | 2025-11-28 |  |  | Earth | ✓ shared · FOSSASat 3U |
| FOURIER · 65298 | 2025-08-23 |  |  | Earth | Illustrative |
| FOX-1A (AO-85) · 40967 | 2015-10-08 |  |  | Earth | Illustrative |
| FOX-1CLIFF (AO-95) · 43770 | 2018-12-03 |  |  | Earth | Illustrative |
| FRONTIERSAT · 69015 | 2026-05-03 |  |  | Earth | Illustrative |
| FSI-SAT2 · 68792 | 2026-04-23 |  |  | Earth | Illustrative |
| FUNCUBE-1 (AO-73) · 39444 | 2013-11-21 |  |  | Earth | Illustrative |
| GALAPAGOS-UTE-SWSU · 67279 | 2025-12-28 |  |  | Earth | Illustrative |
| GARAI-A · 62635 | 2025-01-14 |  |  | Earth | Illustrative |
| GARAI-B (UNAMUNO) · 68463 | 2026-03-30 |  |  | Earth | Illustrative |
| GCOM-C (SHIKISAI) · 43065 | 2017-12-23 |  |  | Earth | ✓ shared |
| GCOM-W1 (SHIZUKU) · 38337 | 2012-05-17 |  |  | Earth | ✓ shared |
| GEISAT PRECURSOR · 56934 | 2023-06-12 |  |  | Earth | Illustrative |
| GEMINI-POLLUX · 69000 | 2026-05-03 |  |  | Earth | Illustrative |
| GEMS2-AMETHYST · 68505 | 2026-03-30 |  |  | Earth | Illustrative |
| GEN1A-1 · 69004 | 2026-05-03 |  |  | Earth | ✓ shared |
| GEN1A-2 · 69005 | 2026-05-03 |  |  | Earth | ✓ shared |
| GENA-OT · 66774 | 2025-11-28 |  |  | Earth | Illustrative |
| GENMAT-1 · 58276 | 2023-11-11 |  |  | Earth | Illustrative |
| GEO-KOMPSAT-2A · 43823 | 2018-12-04 |  |  | Earth | ✓ shared |
| GEO-KOMPSAT-2B · 45246 | 2020-02-18 |  |  | Earth | ✓ shared |
| GEOEYE 1 · 33331 | 2008-09-06 |  |  | Earth | ✓ shared |
| GESAT GEN1 · 62612 | 2025-01-14 |  |  | Earth | Illustrative |
| GHOST-3 · 56958 | 2023-06-12 |  |  | Earth | ✓ shared |
| GHOST-4 · 59133 | 2024-03-04 |  |  | Earth | ✓ shared |
| GHOST-5 · 59130 | 2024-03-04 |  |  | Earth | ✓ shared |
| GITAI-SC1 · 62388 | 2024-12-21 |  |  | Earth | Illustrative |
| GJZ 01 · 62290 | 2024-12-12 |  |  | Earth | Illustrative |
| GJZ 02 · 62291 | 2024-12-12 |  |  | Earth | Illustrative |
| GJZ 03 · 62292 | 2024-12-12 |  |  | Earth | Illustrative |
| GJZ 04 · 62293 | 2024-12-12 |  |  | Earth | Illustrative |
| GJZ 05 · 62294 | 2024-12-12 |  |  | Earth | Illustrative |
| GLOBAL-12 · 49772 | 2021-12-02 |  |  | Earth | ✓ shared |
| GLOBAL-13 · 49773 | 2021-12-02 |  |  | Earth | ✓ shared |
| GLOBAL-14 · 49469 | 2021-11-18 |  |  | Earth | ✓ shared |
| GLOBAL-16 · 49950 | 2021-12-09 |  |  | Earth | ✓ shared |
| GLOBAL-17 · 49949 | 2021-12-09 |  |  | Earth | ✓ shared |
| GLOBAL-18 · 52196 | 2022-04-02 |  |  | Earth | ✓ shared |
| GLOBAL-19 · 55982 | 2023-03-24 |  |  | Earth | ✓ shared |
| GLOBAL-2 · 43812 | 2018-12-03 |  |  | Earth | ✓ shared |
| GLOBAL-31 · 63027 | 2025-02-18 |  |  | Earth | ✓ shared |
| GLOBAL-32 · 64231 | 2025-06-02 |  |  | Earth | ✓ shared |
| GLOBAL-33 · 66554 | 2025-11-20 |  |  | Earth | ✓ shared |
| GLOBAL-34 · 68098 | 2026-03-05 |  |  | Earth | ✓ shared |
| GLOBAL-5 · 55983 | 2023-03-24 |  |  | Earth | ✓ shared |
| GLOBAL-9 · 47971 | 2021-03-22 |  |  | Earth | ✓ shared |
| GMS-T · 47346 | 2021-01-20 |  |  | Earth | ✓ shared |
| GNOMES-1 · 46266 | 2020-08-30 |  |  | Earth | ✓ shared |
| GNOMES-3 · 52158 | 2022-04-01 |  |  | Earth | ✓ shared |
| GNOMES-4 · 58462 | 2023-12-01 |  |  | Earth | ✓ shared |
| GNOMES-5 · 60574 | 2024-08-16 |  |  | Earth | ✓ shared |
| GOKTURK 1A · 41875 | 2016-12-05 |  |  | Earth | ✓ shared |
| GOKTURK 2 · 39030 | 2012-12-18 |  |  | Earth | ✓ shared |
| GOMX-1 · 39430 | 2013-11-21 |  |  | Earth | Illustrative |
| GOOD ANCESTOR KILAKILA · 64528 | 2025-06-23 |  |  | Earth | Illustrative |
| GOSAT (IBUKI) · 33492 | 2009-01-23 |  |  | Earth | ✓ shared |
| GOSAT 2 (IBUKI 1) · 43672 | 2018-10-29 |  |  | Earth | ✓ shared |
| GOSAT-GW (IBUKI GW) · 64694 | 2025-06-28 |  |  | Earth | ✓ shared |
| GRAVITAS · 68495 | 2026-03-30 |  |  | Earth | Illustrative |
| GRBBETA · 60237 | 2024-07-09 |  |  | Earth | Illustrative |
| GREENCUBE (IO-117) · 53109 | 2022-07-13 |  |  | Earth | Illustrative |
| GREGOIRE · 56946 | 2023-06-12 |  |  | Earth | Illustrative |
| GRITSS · 69931 | 2026-07-07 |  |  | Earth | Illustrative |
| GS-1 · 56372 | 2023-05-01 |  |  | Earth | Illustrative |
| GUANGCHUAN 01 · 62111 | 2024-11-27 |  |  | Earth | Illustrative |
| GUANGCHUAN 02 · 62112 | 2024-11-27 |  |  | Earth | Illustrative |
| GYEONGGISAT-1 · 66771 | 2025-11-28 |  |  | Earth | Illustrative |
| H2SAT (HEINRICH HERTZ) · 57213 | 2023-07-05 |  |  | Earth | Illustrative |
| HADES-SA (SPINNYONE) · 68446 | 2026-03-30 |  |  | Earth | Illustrative |
| HAISHAO-1 · 62190 | 2024-12-04 |  |  | Earth | Illustrative |
| HAMMER · 59148 | 2024-03-04 |  |  | Earth | Illustrative |
| HBTSS-SV1 · 58960 | 2024-02-14 |  |  | Earth | Illustrative |
| HBTSS-SV2 · 58955 | 2024-02-14 |  |  | Earth | Illustrative |
| HELIOS · 69021 | 2026-05-03 |  |  | Earth | Illustrative |
| HELLAS-SAT 2 · 27811 | 2003-05-13 |  |  | Earth | Illustrative |
| HELLAS-SAT 3 · 42814 | 2017-06-28 |  |  | Earth | Illustrative |
| HELLAS-SAT 4 & SGS-1 · 44034 | 2019-02-05 |  |  | Earth | Illustrative |
| HIBARI · 49400 | 2021-11-09 |  |  | Earth | Illustrative |
| HIMAWARI-8 · 40267 | 2014-10-07 |  |  | Earth | ✓ shared |
| HIMAWARI-9 · 41836 | 2016-11-02 |  |  | Earth | ✓ shared |
| HISAKI (SPRINT-A) · 39253 | 2013-09-14 |  |  | Earth | ✓ shared |
| HISPASAT 30W-5 · 37264 | 2010-12-29 |  |  | Earth | Illustrative |
| HISPASAT 30W-6 · 43228 | 2018-03-06 |  |  | Earth | Illustrative |
| HISPASAT 36W-1 · 41942 | 2017-01-28 |  |  | Earth | Illustrative |
| HJ-2A · 46478 | 2020-09-27 |  |  | Earth | ✓ shared |
| HJ-2B · 46479 | 2020-09-27 |  |  | Earth | ✓ shared |
| HJ-2E · 54035 | 2022-10-12 |  |  | Earth | Illustrative |
| HJ-2F · 57519 | 2023-08-08 |  |  | Earth | Illustrative |
| HODOYOSHI-3 · 40015 | 2014-06-19 |  |  | Earth | Illustrative |
| HODOYOSHI-4 · 40011 | 2014-06-19 |  |  | Earth | Illustrative |
| HOKUSHIN-1 · 69648 | 1998-11-20 |  |  | Earth | Illustrative |
| HONGHU 2 · 58555 | 2023-12-08 |  |  | Earth | Illustrative |
| HONGYAN 1 (CHONGQING) · 43914 | 2018-12-29 |  |  | Earth | Illustrative |
| HONGYUN 1 · 43871 | 2018-12-21 |  |  | Earth | Illustrative |
| HORACIO · 59098 | 2024-03-04 |  |  | Earth | Illustrative |
| HORIZONS-2 · 32388 | 2007-12-21 |  |  | Earth | Illustrative |
| HORIZONS-3E · 43633 | 2018-09-25 |  |  | Earth | Illustrative |
| HORS 1 · 57188 | 2023-06-27 |  |  | Earth | Illustrative |
| HORS 2 · 57196 | 2023-06-27 |  |  | Earth | Illustrative |
| HORS 3 (RS81S) · 61753 | 2024-11-04 |  |  | Earth | Illustrative |
| HORS 4 (RS82S) · 61754 | 2024-11-04 |  |  | Earth | Illustrative |
| HORS 5 · 67283 | 2025-12-28 |  |  | Earth | Illustrative |
| HORUS 1 · 55690 | 2023-02-24 |  |  | Earth | Illustrative |
| HORUS 2 · 55844 | 2023-03-13 |  |  | Earth | Illustrative |
| HOTSAT-2 · 68465 | 2026-03-30 |  |  | Earth | ✓ shared |
| HUANJING 1A (HJ-1A) · 33320 | 2008-09-06 |  |  | Earth | Illustrative |
| HUANJING 1B (HJ-1B) · 33321 | 2008-09-06 |  |  | Earth | Illustrative |
| HUBBLE 6 · 64562 | 2025-06-23 |  |  | Earth | Illustrative |
| HUBBLE 7 · 64592 | 2025-06-23 |  |  | Earth | Illustrative |
| HUCSAT · 69794 | 1998-11-20 |  |  | Earth | Illustrative |
| HULIANWAN GAOGUI-01 (H*) · 59069 | 2024-02-29 |  |  | Earth | Illustrative |
| HULIANWAN GAOGUI-02 (H*) · 60327 | 2024-08-01 |  |  | Earth | Illustrative |
| HULIANWAN GAOGUI-03 (H*) · 61503 | 2024-10-10 |  |  | Earth | Illustrative |
| HUNITY · 66670 | 2025-11-28 |  |  | Earth | ✓ shared |
| HUYGENS · 55093 | 2023-01-03 |  |  | Earth | Illustrative |
| HXMT (HUIYAN) · 42758 | 2017-06-15 |  |  | Earth | ✓ shared |
| HYDRA-2 · 67389 | 2026-01-11 |  |  | Earth | Illustrative |
| HYDRA-3 · 69022 | 2026-05-03 |  |  | Earth | Illustrative |
| HYDROGNSS-1 · 66762 | 2025-11-28 |  |  | Earth | Illustrative |
| HYDROGNSS-2 · 66763 | 2025-11-28 |  |  | Earth | Illustrative |
| HYLAS 1 · 37237 | 2010-11-26 |  |  | Earth | Illustrative |
| HYLAS 2 · 38741 | 2012-08-02 |  |  | Earth | Illustrative |
| HYLAS 4 · 43272 | 2018-04-05 |  |  | Earth | Illustrative |
| HYPERFIELD-1A · 60562 | 2024-08-16 |  |  | Earth | Illustrative |
| HYPERFIELD-1B · 64552 | 2025-06-23 |  |  | Earth | Illustrative |
| HYPERION GR-1 · 69883 | 2026-07-07 |  |  | Earth | Illustrative |
| HYPSO-2 · 60531 | 2024-08-16 |  |  | Earth | Illustrative |
| HYSIS · 43719 | 2018-11-29 |  |  | Earth | ✓ shared |
| ICO G1 · 32763 | 2008-04-14 |  |  | Earth | Illustrative |
| IHI-SAT2 · 66772 | 2025-11-28 |  |  | Earth | Illustrative |
| IHOPSAT-TD · 44859 | 2019-12-11 |  |  | Earth | Illustrative |
| IMAGE · 26113 | 2000-03-25 |  |  | Earth | ✓ shared |
| IMECE · 56178 | 2023-04-15 |  |  | Earth | ✓ shared |
| INHA-ROSAT · 66653 | 2025-11-26 |  |  | Earth | Illustrative |
| INNOCUBE (TUBSAT-31) · 62616 | 2025-01-14 |  |  | Earth | Illustrative |
| INNOSAT 16 (RS92S7) · 64878 | 2025-07-25 |  |  | Earth | Illustrative |
| INNOSAT 3 (RS92S0) · 64894 | 2025-07-25 |  |  | Earth | Illustrative |
| INSAT-3D · 39216 | 2013-07-25 |  |  | Earth | ✓ shared |
| INSAT-3DR · 41752 | 2016-09-08 |  |  | Earth | ✓ shared |
| INSAT-3DS · 58990 | 2024-02-17 |  |  | Earth | ✓ shared |
| IO-1 · 68498 | 2026-03-30 |  |  | Earth | Illustrative |
| IOD-2 · 64538 | 2025-06-23 |  |  | Earth | Illustrative |
| IONOSFERA-M 1 · 61735 | 2024-11-04 |  |  | Earth | ✓ shared |
| IONOSFERA-M 2 · 61736 | 2024-11-04 |  |  | Earth | ✓ shared |
| IONOSFERA-M 3 · 64876 | 2025-07-25 |  |  | Earth | ✓ shared |
| IONOSFERA-M 4 · 64877 | 2025-07-25 |  |  | Earth | ✓ shared |
| IPM 2 & BREEZE-M R/B · 47242 | 2020-12-14 |  |  | Earth | Illustrative |
| IPOS-TDSM · 69913 | 2026-07-07 |  |  | Earth | Illustrative |
| IRIS · 39197 | 2013-06-28 |  |  | Earth | ✓ shared |
| IRIS-F2 · 62684 | 2025-01-14 |  |  | Earth | Illustrative |
| IRIS-F3 · 62619 | 2025-01-14 |  |  | Earth | Illustrative |
| IRS-P5 (CARTOSAT-1) · 28649 | 2005-05-05 |  |  | Earth | ✓ shared |
| ISS (DESTINY) · 26700 | 2001-02-07 |  |  | Earth | ✓ shared |
| ISS (NAUKA) · 49044 | 2021-07-21 |  |  | Earth | ✓ shared |
| ISS (UNITY) · 25575 | 1998-12-04 |  |  | Earth | ✓ shared |
| ISS (ZVEZDA) · 26400 | 2000-07-12 |  |  | Earth | ✓ shared |
| ISS OBJECT YM · 69796 | 1998-11-20 |  |  | Earth | Illustrative |
| ISS OBJECT YN · 69797 | 1998-11-20 |  |  | Earth | Illustrative |
| ISS OBJECT YP · 69798 | 1998-11-20 |  |  | Earth | Illustrative |
| ISS OBJECT YQ · 69799 | 1998-11-20 |  |  | Earth | Illustrative |
| ISTSAT-1 · 60238 | 2024-07-09 |  |  | Earth | Illustrative |
| ITAMSAT (IO-26) · 22826 | 1993-09-26 |  |  | Earth | ✓ shared |
| ITASAT · 43786 | 2018-12-03 |  |  | Earth | Illustrative |
| ITUPSAT1 · 35935 | 2009-09-23 |  |  | Earth | Illustrative |
| IXPE · 49954 | 2021-12-09 |  |  | Earth | ✓ shared |
| JACK E · 66654 | 2025-11-26 |  |  | Earth | Illustrative |
| JACK K · 66659 | 2025-11-26 |  |  | Earth | Illustrative |
| JACK-002 · 68417 | 2026-03-30 |  |  | Earth | Illustrative |
| JACKAL X-1L-001 · 59127 | 2024-03-04 |  |  | Earth | Illustrative |
| JACKAL X-1L-002 · 59134 | 2024-03-04 |  |  | Earth | Illustrative |
| JACKAL-004 · 69012 | 2026-05-03 |  |  | Earth | Illustrative |
| JAM-E JAM 1 · 67757 | 2026-02-12 |  |  | Earth | Illustrative |
| JAS-2 (FO-29) · 24278 | 1996-08-17 |  |  | Earth | ✓ shared |
| JASON-3 · 41240 | 2016-01-17 |  |  | Earth | ✓ shared |
| JAY-C · 62668 | 2025-01-14 |  |  | Earth | Illustrative |
| JAY-D1 · 62669 | 2025-01-14 |  |  | Earth | Illustrative |
| JAY-D2 · 62665 | 2025-01-14 |  |  | Earth | Illustrative |
| JB-3 3 (ZY 2C) · 28470 | 2004-11-06 |  |  | Earth | Illustrative |
| JEN-1 · 69006 | 2026-05-03 |  |  | Earth | Illustrative |
| JIAOTONG VDES · 54588 | 2022-12-07 |  |  | Earth | Illustrative |
| JINJUSAT-1B · 63210 | 2025-03-15 |  |  | Earth | Illustrative |
| JUGNU · 37839 | 2011-10-12 |  |  | Earth | Illustrative |
| JUPITER 3 (ECHOSTAR 24) · 57479 | 2023-07-29 |  |  | Earth | Illustrative |
| JY1SAT (JO-97) · 43803 | 2018-12-03 |  |  | Earth | Illustrative |
| K-HERO · 66660 | 2025-11-26 |  |  | Earth | ✓ shared |
| KAKUSHIN RISING OBJECT B · 68793 | 2026-04-23 |  |  | Earth | Launch example |
| KAKUSHIN RISING OBJECT C · 68794 | 2026-04-23 |  |  | Earth | Launch example |
| KAKUSHIN RISING OBJECT H · 68799 | 2026-04-23 |  |  | Earth | Illustrative |
| KANOPUS-V 3 · 43180 | 2018-02-01 |  |  | Earth | Illustrative |
| KANOPUS-V 4 · 43181 | 2018-02-01 |  |  | Earth | Illustrative |
| KANOPUS-V 5 · 43876 | 2018-12-27 |  |  | Earth | Illustrative |
| KANOPUS-V 6 · 43877 | 2018-12-27 |  |  | Earth | Illustrative |
| KANOPUS-V-IK · 42825 | 2017-07-14 |  |  | Earth | Illustrative |
| KANYINI · 60556 | 2024-08-16 |  |  | Earth | Illustrative |
| KAZEOSAT 1 · 39731 | 2014-04-30 |  |  | Earth | ✓ shared |
| KAZEOSAT 2 · 40010 | 2014-06-19 |  |  | Earth | ✓ shared |
| KAZSAT-2 · 37749 | 2011-07-15 |  |  | Earth | Illustrative |
| KAZSAT-3 · 39728 | 2014-04-28 |  |  | Earth | Illustrative |
| KAZSTSAT · 43783 | 2018-12-03 |  |  | Earth | Illustrative |
| KENT RIDGE 1 · 41167 | 2015-12-16 |  |  | Earth | Illustrative |
| KESTREL-0A · 64624 | 2025-06-26 |  |  | Earth | Illustrative |
| KHALIFASAT · 43676 | 2018-10-29 |  |  | Earth | ✓ shared |
| KHAYYAM · 53370 | 2022-08-09 |  |  | Earth | ✓ shared |
| KITA-36 · 69909 | 2026-07-07 |  |  | Earth | Illustrative |
| KITA-53 · 69904 | 2026-07-07 |  |  | Earth | Illustrative |
| KKS-1 (KISEKI) · 33499 | 2009-01-23 |  |  | Earth | Illustrative |
| KL-ALPHA A · 44785 | 2019-11-17 |  |  | Earth | ✓ shared |
| KL-ALPHA B · 44786 | 2019-11-17 |  |  | Earth | ✓ shared |
| KL-BETA A · 49059 | 2021-08-04 |  |  | Earth | ✓ shared |
| KL-BETA B · 49060 | 2021-08-04 |  |  | Earth | ✓ shared |
| KNACKSAT-2 · 67683 | 1998-11-20 |  |  | Earth | ✓ shared |
| KOMPSAT-3A · 40536 | 2015-03-25 |  |  | Earth | ✓ shared |
| KOMPSAT-7 · 66820 | 2025-12-01 |  |  | Earth | ✓ shared |
| KONDOR-FKA NO. 1 · 56756 | 2023-05-26 |  |  | Earth | ✓ shared |
| KONDOR-FKA NO. 2 · 62138 | 2024-11-29 |  |  | Earth | ✓ shared |
| KORSAT-1 · 59452 | 2024-04-07 |  |  | Earth | Illustrative |
| KORSAT-2 · 62377 | 2024-12-21 |  |  | Earth | Illustrative |
| KORSAT-3 · 63630 | 2025-04-22 |  |  | Earth | Illustrative |
| KORSAT-4 · 66293 | 2025-11-02 |  |  | Earth | Illustrative |
| KORSAT-7 · 58463 | 2023-12-01 |  |  | Earth | Illustrative |
| KOSAR · 61769 | 2024-11-04 |  |  | Earth | Illustrative |
| KOSEN-1 · 49402 | 2021-11-09 |  |  | Earth | Illustrative |
| KOSTKA · 69935 | 2026-07-07 |  |  | Earth | Illustrative |
| KOWSAR 1.5 · 67264 | 2025-12-28 |  |  | Earth | Illustrative |
| KOYO · 69916 | 2026-07-07 |  |  | Earth | Illustrative |
| KOYOH · 58464 | 2023-12-01 |  |  | Earth | Illustrative |
| KSLV-II DUMMY · 52895 | 2022-06-21 |  |  | Earth | Illustrative |
| KSM1-A · 46912 | 2020-11-07 |  |  | Earth | Illustrative |
| KSM1-B · 46914 | 2020-11-07 |  |  | Earth | Illustrative |
| KSM1-C · 46906 | 2020-11-07 |  |  | Earth | Illustrative |
| KSM1-D · 46907 | 2020-11-07 |  |  | Earth | Illustrative |
| KUWAITSAT-1 · 55103 | 2023-01-03 |  |  | Earth | Illustrative |
| KUZGTU 1 (RS47S) · 57217 | 2023-06-27 |  |  | Earth | Illustrative |
| KX-09 · 44520 | 2019-08-30 |  |  | Earth | Illustrative |
| LAGEOS 1 · 8820 | 1976-05-04 |  |  | Earth | ✓ shared |
| LAGEOS 2 · 22195 | 1992-10-22 |  |  | Earth | ✓ shared |
| LAOSAT 1 · 41034 | 2015-11-20 |  |  | Earth | Illustrative |
| LAPAN-A3 · 41603 | 2016-06-22 |  |  | Earth | Illustrative |
| LAPAN-TUBSAT · 29709 | 2007-01-10 |  |  | Earth | Illustrative |
| LARES · 38077 | 2012-02-13 |  |  | Earth | ✓ shared |
| LARES-2 · 53105 | 2022-07-13 |  |  | Earth | ✓ shared |
| LARETS · 27944 | 2003-09-27 |  |  | Earth | ✓ shared |
| LASARSAT · 62391 | 2024-12-21 |  |  | Earth | Illustrative |
| LATINSAT A · 27612 | 2002-12-20 |  |  | Earth | Illustrative |
| LATINSAT B · 27606 | 2002-12-20 |  |  | Earth | Illustrative |
| LCS 1 · 1361 | 1965-05-06 |  |  | Earth | ✓ shared |
| LDPE-2 · 54219 | 2022-11-01 |  |  | Earth | Illustrative |
| LEAP-1 · 65321 | 2025-08-26 |  |  | Earth | Illustrative |
| LEMU NGE · 60532 | 2024-08-16 |  |  | Earth | Illustrative |
| LEMUR-1 · 40044 | 2014-06-19 |  |  | Earth | Illustrative |
| LEMUR-2 CALLUM-K-J · 67366 | 2026-01-11 |  |  | Earth | Illustrative |
| LEMUR-2 FIKRETDENGIZ · 67363 | 2026-01-11 |  |  | Earth | Illustrative |
| LEO 1 (LEO VANTAGE 1) · 43113 | 2018-01-12 |  |  | Earth | ✓ shared |
| LEO 3 · 57392 | 2023-07-18 |  |  | Earth | ✓ shared |
| LEO EXPRESS 1 · 58301 | 2023-11-11 |  |  | Earth | ✓ shared |
| LEO EXPRESS 2 · 62673 | 2025-01-14 |  |  | Earth | ✓ shared |
| LEO EXPRESS 3 · 66687 | 2025-11-28 |  |  | Earth | ✓ shared |
| LEONAV-1 · 69937 | 2026-07-07 |  |  | Earth | Illustrative |
| LES-5 · 2866 | 1967-07-01 |  |  | Earth | ✓ shared |
| LIDE · 64869 | 2025-07-23 |  |  | Earth | Illustrative |
| LILACSAT-2 · 40908 | 2015-09-19 |  |  | Earth | Illustrative |
| LILIUM-2 · 66679 | 2025-11-28 |  |  | Earth | Illustrative |
| LILIUM-3 · 66770 | 2025-11-28 |  |  | Earth | Illustrative |
| LIME · 62648 | 2025-01-14 |  |  | Earth | Illustrative |
| LING QIAO · 40136 | 2014-09-04 |  |  | Earth | Illustrative |
| LINGQIAO VIDEO A · 40959 | 2015-10-07 |  |  | Earth | Illustrative |
| LINGQIAO VIDEO B · 40960 | 2015-10-07 |  |  | Earth | Illustrative |
| LINUSS1 · 55246 | 2022-11-01 |  |  | Earth | Illustrative |
| LINUSS2 · 55247 | 2022-11-01 |  |  | Earth | Illustrative |
| LIZZIESAT-1 (LS-1) · 59132 | 2024-03-04 |  |  | Earth | Illustrative |
| LIZZIESAT-2 (LS-2) · 62383 | 2024-12-21 |  |  | Earth | Illustrative |
| LIZZIESAT-3 (LS-3) · 63233 | 2025-03-15 |  |  | Earth | Illustrative |
| LKW-1 · 43034 | 2017-12-03 |  |  | Earth | Illustrative |
| LKW-2 · 43080 | 2017-12-23 |  |  | Earth | Illustrative |
| LKW-3 · 43146 | 2018-01-13 |  |  | Earth | Illustrative |
| LKW-4 · 43236 | 2018-03-17 |  |  | Earth | Illustrative |
| LMRST-SAT · 40971 | 2015-10-08 |  |  | Earth | Illustrative |
| LOBACHEVSKY (RS83S) · 67284 | 2025-12-28 |  |  | Earth | Illustrative |
| LONGJIANG 3 · 56874 | 2023-06-09 |  |  | Earth | Illustrative |
| LOPEN · 60473 | 2024-08-16 |  |  | Earth | Illustrative |
| LPNTSAT-001 (IOD-1) · 68408 | 2026-03-28 |  |  | Earth | Illustrative |
| LPNTSAT-002 (IOD-2) · 68409 | 2026-03-28 |  |  | Earth | Illustrative |
| LUCA (RS90S) · 67287 | 2025-12-28 |  |  | Earth | Illustrative |
| LUCAS (JDRS-1) · 47202 | 2020-11-29 |  |  | Earth | ✓ shared |
| LUCH-5A · 37951 | 2011-12-11 |  |  | Earth | Illustrative |
| LUCH-5B · 38977 | 2012-11-02 |  |  | Earth | Illustrative |
| LUCH-5V · 39727 | 2014-04-28 |  |  | Earth | Illustrative |
| LUCH-5X (OLYMP-K 2) · 55841 | 2023-03-12 |  |  | Earth | Illustrative |
| LUDI TANCE 1-01A (L-SA*) · 51284 | 2022-01-25 |  |  | Earth | Illustrative |
| LUDI TANCE 1-01B (L-SA*) · 51822 | 2022-02-26 |  |  | Earth | Illustrative |
| LUDI TANCE-4 01A · 57624 | 2023-08-12 |  |  | Earth | Illustrative |
| LUMELITE-4 · 56309 | 2023-04-22 |  |  | Earth | Illustrative |
| LUNA-1 · 66777 | 2025-11-28 |  |  | Earth | Illustrative |
| LUNA-2 · 68470 | 2026-03-30 |  |  | Earth | Illustrative |
| LUOJIA-1 01 · 43485 | 2018-06-02 |  |  | Earth | ✓ shared |
| LUR-1 · 60506 | 2024-08-16 |  |  | Earth | Illustrative |
| LUSAT (LO-19) · 20442 | 1990-01-22 |  |  | Earth | ✓ shared |
| LYNK TOWER 3 · 55046 | 2023-01-03 |  |  | Earth | ✓ shared |
| LYNK TOWER 4 · 55034 | 2023-01-03 |  |  | Earth | ✓ shared |
| LYNK TOWER 5 · 59121 | 2024-03-04 |  |  | Earth | ✓ shared |
| LYNK TOWER 6 · 59123 | 2024-03-04 |  |  | Earth | ✓ shared |
| LYRA-1 · 62664 | 2025-01-14 |  |  | Earth | Illustrative |
| LYRA-3 · 64577 | 2025-06-23 |  |  | Earth | Illustrative |
| LYRA-4 · 64691 | 2025-06-28 |  |  | Earth | Illustrative |
| M-SEL/CORTEZ · 63231 | 2025-03-15 |  |  | Earth | Illustrative |
| M2 PATHFINDER · 45727 | 2020-06-13 |  |  | Earth | Illustrative |
| MACSAT (FINCH 1) · 58024 | 2023-10-09 |  |  | Earth | Illustrative |
| MAGNARO-II · 68798 | 2026-04-23 |  |  | Earth | Illustrative |
| MAKERSAT 0 · 43016 | 2017-11-18 |  |  | Earth | Illustrative |
| MALLIGYONG-1 · 58400 | 2023-11-21 |  |  | Earth | Illustrative |
| MANDRAKE 2 ABLE · 48907 | 2021-06-30 |  |  | Earth | Illustrative |
| MANDRAKE 2 BAKER · 48908 | 2021-06-30 |  |  | Earth | Illustrative |
| MARAFON-D GVM · 59072 | 2024-02-29 |  |  | Earth | Illustrative |
| MARINA · 69920 | 2026-07-07 |  |  | Earth | Illustrative |
| MARMOTSAT · 69912 | 2026-07-07 |  |  | Earth | Illustrative |
| MAROC-TUBSAT · 27004 | 2001-12-10 |  |  | Earth | Illustrative |
| MARS-1 · 68830 | 2026-03-30 |  |  | Earth | Illustrative |
| MATS · 54227 | 2022-11-04 |  |  | Earth | Illustrative |
| MAUVE · 66756 | 2025-11-28 |  |  | Earth | Illustrative |
| MAVERIC · 69877 | 2026-07-07 |  |  | Earth | Illustrative |
| MBZ-SAT · 62626 | 2025-01-14 |  |  | Earth | ✓ shared |
| MEASAT 3D · 52904 | 2022-06-22 |  |  | Earth | Illustrative |
| MEASAT-3A · 35362 | 2009-06-21 |  |  | Earth | Illustrative |
| MEASAT-3B · 40147 | 2014-09-11 |  |  | Earth | Illustrative |
| MERAH PUTIH 2 · 58995 | 2024-02-20 |  |  | Earth | Illustrative |
| MERCURY ONE (M1) · 66742 | 2025-11-28 |  |  | Earth | Illustrative |
| MERIDIAN 10 · 52145 | 2022-03-22 |  |  | Earth | Illustrative |
| MERIDIAN 7 · 40296 | 2014-10-30 |  |  | Earth | Illustrative |
| MERIDIAN 8 · 44453 | 2019-07-30 |  |  | Earth | Illustrative |
| MERIDIAN 9 · 45254 | 2020-02-20 |  |  | Earth | Illustrative |
| MERIDIAN-M 21L · 68571 | 2026-04-03 |  |  | Earth | Illustrative |
| MESON-1 · 59131 | 2024-03-04 |  |  | Earth | Illustrative |
| METEOR-M 2 · 40069 | 2014-07-08 |  |  | Earth | ✓ shared |
| METEOR-M2 2 · 44387 | 2019-07-05 |  |  | Earth | ✓ shared |
| METEOR-M2 3 · 57166 | 2023-06-27 |  |  | Earth | ✓ shared |
| METEOR-M2 4 · 59051 | 2024-02-29 |  |  | Earth | ✓ shared |
| METEOSAT-10 (MSG-3) · 38552 | 2012-07-05 |  |  | Earth | ✓ shared |
| METEOSAT-11 (MSG-4) · 40732 | 2015-07-15 |  |  | Earth | ✓ shared |
| METEOSAT-12 (MTG-I1) · 54743 | 2022-12-13 |  |  | Earth | ✓ shared |
| METEOSAT-9 (MSG-2) · 28912 | 2005-12-21 |  |  | Earth | ✓ shared |
| METOP-B · 38771 | 2012-09-17 |  |  | Earth | ✓ shared |
| METOP-C · 43689 | 2018-11-07 |  |  | Earth | ✓ shared |
| METOP-SGA1 · 65159 | 2025-08-13 |  |  | Earth | ✓ shared |
| MEV-1 · 44625 | 2019-10-09 |  |  | Earth | ✓ shared |
| MEV-2 · 46113 | 2020-08-15 |  |  | Earth | ✓ shared |
| MEXSAT 3 · 39035 | 2012-12-19 |  |  | Earth | Illustrative |
| MICE-1 · 66684 | 2025-11-28 |  |  | Earth | Illustrative |
| MICROCARB · 64899 | 2025-07-26 |  |  | Earth | ✓ shared |
| MIKROGLOB-1 (PIRX-1) · 69895 | 2026-07-07 |  |  | Earth | Illustrative |
| MIMAN · 52900 | 2022-06-21 |  |  | Earth | Illustrative |
| MIMIR 1 · 68490 | 2026-03-30 |  |  | Earth | Illustrative |
| MINOTAUR 4 R/B · 68631 | 2026-04-07 |  |  | Earth | ✓ shared |
| MINXSS-2 · 43758 | 2018-12-03 |  |  | Earth | ✓ shared |
| MISR-C-1 · 68628 | 2026-04-07 |  |  | Earth | Illustrative |
| MISR-C-2 · 68633 | 2026-04-07 |  |  | Earth | Illustrative |
| MISR-D 1 · 69908 | 2026-07-07 |  |  | Earth | Illustrative |
| MISR-D 2 · 69915 | 2026-07-07 |  |  | Earth | Illustrative |
| MISRSAT-2 · 58497 | 2023-12-04 |  |  | Earth | Illustrative |
| MKA-PN 1 · 38711 | 2012-07-22 |  |  | Earth | Illustrative |
| MOHAMMED VI-A · 43005 | 2017-11-08 |  |  | Earth | Illustrative |
| MOHAMMED VI-B · 43717 | 2018-11-21 |  |  | Earth | Illustrative |
| MOLA · 59289 | 2024-03-21 |  |  | Earth | Illustrative |
| MOMENTUS-X1 · 44408 | 2019-07-05 |  |  | Earth | Illustrative |
| MONITOR-2 (RS39S) · 57184 | 2023-06-27 |  |  | Earth | Illustrative |
| MONITOR-3 (RS58S) · 57180 | 2023-06-27 |  |  | Earth | Illustrative |
| MONITOR-4 (RS57S) · 57182 | 2023-06-27 |  |  | Earth | Illustrative |
| MONOLITH · 49052 | 2021-07-29 |  |  | Earth | Illustrative |
| MORELOS 3 · 40946 | 2015-10-02 |  |  | Earth | ✓ shared |
| MOST · 27843 | 2003-06-30 |  |  | Earth | Illustrative |
| MOZHAETS 4 (RS22) · 27939 | 2003-09-27 |  |  | Earth | Illustrative |
| MR-1 · 67557 | 2026-01-22 |  |  | Earth | Illustrative |
| MR-2 · 67556 | 2026-01-22 |  |  | Earth | Illustrative |
| MTG-S1 · 64723 | 2025-07-01 |  |  | Earth | ✓ shared |
| MULE 4T · 67286 | 2025-12-28 |  |  | Earth | Illustrative |
| MUOS-1 · 38093 | 2012-02-24 |  |  | Earth | ✓ shared |
| MUOS-2 · 39206 | 2013-07-19 |  |  | Earth | ✓ shared |
| MUOS-3 · 40374 | 2015-01-21 |  |  | Earth | ✓ shared |
| MUOS-4 · 40887 | 2015-09-02 |  |  | Earth | ✓ shared |
| MUOS-5 · 41622 | 2016-06-24 |  |  | Earth | ✓ shared |
| MUSAT-2 · 59099 | 2024-03-04 |  |  | Earth | Illustrative |
| MUSAT-3ALPHA · 64573 | 2025-06-23 |  |  | Earth | Illustrative |
| N1-ATLAS · 68501 | 2026-03-30 |  |  | Earth | Illustrative |
| N2-P-BODY · 69929 | 2026-07-07 |  |  | Earth | Illustrative |
| NAHLA · 66764 | 2025-11-28 |  |  | Earth | Illustrative |
| NANOACE · 42844 | 2017-07-14 |  |  | Earth | Illustrative |
| NANOFF A · 58810 | 2023-12-01 |  |  | Earth | Illustrative |
| NANOFF B · 58755 | 2023-12-01 |  |  | Earth | Illustrative |
| NANOSAT 1B · 35685 | 2009-07-29 |  |  | Earth | ✓ shared |
| NANOSAT-1 · 28493 | 2004-12-18 |  |  | Earth | ✓ shared |
| NANOSATC-BR1 · 40024 | 2014-06-19 |  |  | Earth | Illustrative |
| NAOS · 65317 | 2025-08-26 |  |  | Earth | ✓ shared |
| NASBSAT-1 · 67289 | 2025-12-28 |  |  | Earth | Illustrative |
| NASBSAT-2 · 67285 | 2025-12-28 |  |  | Earth | Illustrative |
| NAVIGATOR · 69887 | 2026-07-07 |  |  | Earth | Illustrative |
| NEE-01 PEGASO · 39151 | 2013-04-26 |  |  | Earth | ✓ shared |
| NEE-02 KRYSAOR · 39441 | 2013-11-21 |  |  | Earth | ✓ shared |
| NEMO-HD · 46277 | 2020-09-03 |  |  | Earth | Illustrative |
| NEONSAT-1 · 59587 | 2024-04-23 |  |  | Earth | ✓ shared |
| NEONSAT-1A · 67614 | 2026-01-30 |  |  | Earth | ✓ shared |
| NEOSSAT · 39089 | 2013-02-25 |  |  | Earth | ✓ shared |
| NESS · 58020 | 2023-10-09 |  |  | Earth | Illustrative |
| NETSAT-1 · 46506 | 2020-09-28 |  |  | Earth | Illustrative |
| NETSAT-2 · 46507 | 2020-09-28 |  |  | Earth | Illustrative |
| NETSAT-3 · 46505 | 2020-09-28 |  |  | Earth | Illustrative |
| NETSAT-4 · 46504 | 2020-09-28 |  |  | Earth | Illustrative |
| NEXSAT-1 · 58921 | 2024-02-03 |  |  | Earth | Illustrative |
| NEXTSAT-1 · 43811 | 2018-12-03 |  |  | Earth | ✓ shared |
| NEXTSAT-2 · 56743 | 2023-05-25 |  |  | Earth | ✓ shared |
| NIGCOMSAT 1R · 38014 | 2011-12-19 |  |  | Earth | Illustrative |
| NIGERIASAT-2 · 37789 | 2011-08-17 |  |  | Earth | ✓ shared |
| NIGERIASAT-X · 37790 | 2011-08-17 |  |  | Earth | Illustrative |
| NIGHTJAR · 60535 | 2024-08-16 |  |  | Earth | Illustrative |
| NILESAT 201 · 36830 | 2010-08-04 |  |  | Earth | Illustrative |
| NILESAT 301 · 52817 | 2022-06-08 |  |  | Earth | Illustrative |
| NIMIQ 2 · 27632 | 2002-12-29 |  |  | Earth | Illustrative |
| NIMIQ 4 · 33373 | 2008-09-19 |  |  | Earth | Illustrative |
| NIMIQ 5 · 35873 | 2009-09-17 |  |  | Earth | Illustrative |
| NIMIQ 6 · 38342 | 2012-05-17 |  |  | Earth | Illustrative |
| NISAR · 65053 | 2025-07-30 |  |  | Earth | ✓ shared |
| NORBI · 46494 | 2020-09-28 |  |  | Earth | Illustrative |
| NORSAT 1 · 42826 | 2017-07-14 |  |  | Earth | ✓ shared |
| NORSAT 2 · 42828 | 2017-07-14 |  |  | Earth | ✓ shared |
| NORSAT 3 · 48272 | 2021-04-29 |  |  | Earth | ✓ shared |
| NORSAT 4 · 62702 | 2025-01-14 |  |  | Earth | ✓ shared |
| NOVA-1 · 69921 | 2026-07-07 |  |  | Earth | ✓ shared |
| NOVASAR 1 · 43619 | 2018-09-16 |  |  | Earth | Illustrative |
| NPSAT1 · 44340 | 2019-06-25 |  |  | Earth | Illustrative |
| NSS-10 · 28526 | 2005-02-03 |  |  | Earth | Illustrative |
| NSS-11 · 26554 | 2000-10-01 |  |  | Earth | Illustrative |
| NSS-12 · 36032 | 2009-10-29 |  |  | Earth | Illustrative |
| NSS-9 · 33749 | 2009-02-12 |  |  | Earth | Illustrative |
| NTS-3 · 65160 | 2025-08-13 |  |  | Earth | ✓ shared |
| NULINK-1 · 69002 | 2026-05-03 |  |  | Earth | Illustrative |
| NULINK-2 · 68994 | 2026-05-03 |  |  | Earth | Illustrative |
| NUSANTARA LIMA (NUSANT*) · 65588 | 2025-09-12 |  |  | Earth | Illustrative |
| NUSANTARA SATU · 44048 | 2019-02-22 |  |  | Earth | Illustrative |
| NUSANTARA TIGA (SATRIA) · 57045 | 2023-06-18 |  |  | Earth | Illustrative |
| NUSHSAT1 · 63211 | 2025-03-15 |  |  | Earth | Illustrative |
| NUSTAR · 38358 | 2012-06-13 |  |  | Earth | ✓ shared |
| NUVIEW ALPHA · 62455 | 2024-12-29 |  |  | Earth | ✓ shared |
| NUVIEW BRAVO · 62457 | 2024-12-29 |  |  | Earth | ✓ shared |
| NVS-01 (IRNSS-1J) · 56759 | 2023-05-29 |  |  | Earth | Illustrative |
| O/OREOS (USA 219) · 37224 | 2010-11-20 |  |  | Earth | Illustrative |
| OASIS ALPHA · 69936 | 2026-07-07 |  |  | Earth | Illustrative |
| OBSERVER-1A · 58323 | 2023-11-11 |  |  | Earth | Illustrative |
| OBZOR-R 1 · 67234 | 2025-12-25 |  |  | Earth | ✓ shared |
| OCEANSAT-2 · 35931 | 2009-09-23 |  |  | Earth | ✓ shared |
| OMNI-L1 · 52157 | 2022-04-01 |  |  | Earth | Illustrative |
| OMNI-L2 · 52771 | 2022-05-25 |  |  | Earth | Illustrative |
| OMNI-M1 · 26857 | 2001-06-19 |  |  | Earth | Illustrative |
| OOV-CUBE (TUBSAT-30) · 60240 | 2024-07-09 |  |  | Earth | Illustrative |
| OPS 5712 (P/L 153) · 2874 | 1967-05-31 |  |  | Earth | ✓ shared |
| OPS 5712 (P/L 160) · 2826 | 1967-05-31 |  |  | Earth | Illustrative |
| OPTICUBE 04 · 41851 | 2016-11-11 |  |  | Earth | Illustrative |
| OPTISAT · 68418 | 2026-03-30 |  |  | Earth | Illustrative |
| OPTOS · 39420 | 2013-11-21 |  |  | Earth | Illustrative |
| OPTUS 10 · 40146 | 2014-09-11 |  |  | Earth | Illustrative |
| OPTUS C1 · 27831 | 2003-06-11 |  |  | Earth | Illustrative |
| OPTUS D1 · 29495 | 2006-10-13 |  |  | Earth | Illustrative |
| OPTUS D3 · 35756 | 2009-08-21 |  |  | Earth | Illustrative |
| OPTUS-X (ADS-01) · 62006 | 2024-11-17 |  |  | Earth | Illustrative |
| ORBASTRO-PC-1 · 58258 | 2023-11-11 |  |  | Earth | Illustrative |
| ORBASTRO-TR5 · 63236 | 2025-03-15 |  |  | Earth | Illustrative |
| ORBITER SN3 · 56960 | 2023-06-12 |  |  | Earth | Illustrative |
| ORESAT0.5 · 60525 | 2024-08-16 |  |  | Earth | ✓ shared |
| ORIGAMISAT-2 · 68795 | 2026-04-23 |  |  | Earth | ✓ shared |
| ORS-5 SENSORSAT · 42921 | 2017-08-26 |  |  | Earth | Illustrative |
| OSCAR 7 (AO-7) · 7530 | 1974-11-15 |  |  | Earth | ✓ shared |
| OTB · 44341 | 2019-06-25 |  |  | Earth | Illustrative |
| OTB-3-GAZELLE · 54023 | 2022-10-07 |  |  | Earth | Illustrative |
| OTP-2 · 63235 | 2025-03-15 |  |  | Earth | Illustrative |
| OTTER · 62623 | 2025-01-14 |  |  | Earth | Illustrative |
| OTTER PUP 2 · 64537 | 2025-06-23 |  |  | Earth | Illustrative |
| OTTER SDM · 66678 | 2025-11-28 |  |  | Earth | Illustrative |
| OUT OF THE BOX (OOTB) · 68428 | 2026-03-30 |  |  | Earth | Illustrative |
| OUTPOST MISSION 2 · 58334 | 2023-11-11 |  |  | Earth | Illustrative |
| OVZON-3 · 58698 | 2024-01-03 |  |  | Earth | Illustrative |
| PACE · 58928 | 2024-02-08 |  |  | Earth | ✓ shared |
| PADRE · 64559 | 2025-06-23 |  |  | Earth | Illustrative |
| PAKSAT-MM1 · 59915 | 2024-05-30 |  |  | Earth | Illustrative |
| PAKTES 1A · 43529 | 2018-07-09 |  |  | Earth | Illustrative |
| PALISADE · 44634 | 2019-10-17 |  |  | Earth | Illustrative |
| PANDORA · 67395 | 2026-01-11 |  |  | Earth | ✓ shared |
| PANDORE · 63244 | 2025-03-15 |  |  | Earth | Illustrative |
| PARS 1 · 59065 | 2024-02-29 |  |  | Earth | Illustrative |
| PARUS-6U1 · 68456 | 2026-03-30 |  |  | Earth | Illustrative |
| PATHFINDER 1 · 41787 | 2016-09-26 |  |  | Earth | Illustrative |
| PAUSAT-1 · 62653 | 2025-01-14 |  |  | Earth | Illustrative |
| PAYLOAD B · 49113 | 2021-08-24 |  |  | Earth | Illustrative |
| PAZ · 43215 | 2018-02-22 |  |  | Earth | ✓ shared |
| PCSAT (NO-44) · 26931 | 2001-09-30 |  |  | Earth | ✓ shared |
| PE2_FLT1 (TYVAK-0261) · 59105 | 2024-03-04 |  |  | Earth | Illustrative |
| PE2_FLT2  (TYVAK-0262) · 59104 | 2024-03-04 |  |  | Earth | Illustrative |
| PEAKSAT · 68416 | 2026-03-30 |  |  | Earth | Illustrative |
| PEARL-1A · 68990 | 2026-05-03 |  |  | Earth | Illustrative |
| PEARL-1B · 68980 | 2026-05-03 |  |  | Earth | Illustrative |
| PERSEUS-M1 · 40039 | 2014-06-19 |  |  | Earth | Illustrative |
| PERSEUS-M2 · 40037 | 2014-06-19 |  |  | Earth | Illustrative |
| PERUSAT 1 · 41770 | 2016-09-16 |  |  | Earth | ✓ shared |
| PETREL · 69503 | 2026-06-12 |  |  | Earth | Illustrative |
| PEXT (BARD) · 64874 | 2025-07-23 |  |  | Earth | Illustrative |
| PHASE 3B (AO-10) · 14129 | 1983-06-16 |  |  | Earth | ✓ shared |
| PHASMA-DIRAC · 66681 | 2025-11-28 |  |  | Earth | Illustrative |
| PHASMA-LAMARR · 66673 | 2025-11-28 |  |  | Earth | Illustrative |
| PHI 1 · 66775 | 2025-11-28 |  |  | Earth | Illustrative |
| PHISAT 2 · 60470 | 2024-08-16 |  |  | Earth | Illustrative |
| PHOBOS · 68467 | 2026-03-30 |  |  | Earth | Illustrative |
| PIAST-M · 66758 | 2025-11-28 |  |  | Earth | Illustrative |
| PIAST-S1 · 66749 | 2025-11-28 |  |  | Earth | Illustrative |
| PIAST-S2 · 66757 | 2025-11-28 |  |  | Earth | Illustrative |
| PICO-01A003 · 58326 | 2023-11-11 |  |  | Earth | ✓ shared |
| PICO-02A021 · 60538 | 2024-08-16 |  |  | Earth | ✓ shared |
| PISAT · 41784 | 2016-09-26 |  |  | Earth | Illustrative |
| PLATERO · 58262 | 2023-11-11 |  |  | Earth | Illustrative |
| PLEIADES 1A · 38012 | 2011-12-17 |  |  | Earth | ✓ shared |
| PLEIADES 1B · 39019 | 2012-12-02 |  |  | Earth | ✓ shared |
| PLEIADES NEO 3 · 48268 | 2021-04-29 |  |  | Earth | ✓ shared |
| PLEIADES NEO 4 · 49070 | 2021-08-17 |  |  | Earth | ✓ shared |
| PODSAT · 43229 | 2018-03-06 |  |  | Earth | Illustrative |
| POEM · 52939 | 2022-06-30 |  |  | Earth | Illustrative |
| POEM-2 · 56308 | 2023-04-22 |  |  | Earth | Illustrative |
| POISK · 36086 | 2009-11-10 |  |  | Earth | ✓ shared |
| POLAR · 23802 | 1996-02-24 |  |  | Earth | ✓ shared |
| POLAR SCOUT YUKON · 43808 | 2018-12-03 |  |  | Earth | Illustrative |
| POLYITAN-1 · 40042 | 2014-06-19 |  |  | Earth | Illustrative |
| POLYTECH UNIVERSE-4 · 61747 | 2024-11-04 |  |  | Earth | Illustrative |
| POLYTECH-UNIVERSE 3 (R*) · 57191 | 2023-06-27 |  |  | Earth | Illustrative |
| POPACS 2 · 39269 | 2013-09-29 |  |  | Earth | ✓ shared |
| POPACS 3 · 39270 | 2013-09-29 |  |  | Earth | ✓ shared |
| POSAT-2 · 63488 | 2025-01-14 |  |  | Earth | Illustrative |
| POSIDONIA · 69922 | 2026-07-07 |  |  | Earth | Illustrative |
| PRC TEST SPACECRAFT 4 · 67689 | 2026-02-07 |  |  | Earth | Illustrative |
| PREFIRE-1 · 59965 | 2024-06-05 |  |  | Earth | ✓ shared |
| PREFIRE-2 · 59881 | 2024-05-25 |  |  | Earth | ✓ shared |
| PRETTY · 58023 | 2023-10-09 |  |  | Earth | Illustrative |
| PRISMA · 44072 | 2019-03-22 |  |  | Earth | ✓ shared |
| PROBA-1 · 26958 | 2001-10-22 |  |  | Earth | Illustrative |
| PROBA-2 · 36037 | 2009-11-02 |  |  | Earth | Illustrative |
| PROBA-3 CSC · 62256 | 2024-12-05 |  |  | Earth | ✓ shared |
| PROBA-3 OSC · 62258 | 2024-12-05 |  |  | Earth | ✓ shared |
| PROBA-V · 39159 | 2013-05-07 |  |  | Earth | ✓ shared |
| PROGRESS-MS 34 · 68837 | 2026-04-25 |  |  | Earth | ✓ shared |
| PROPCUBE 1 (FLORA) · 40976 | 2015-10-08 |  |  | Earth | Illustrative |
| PROPCUBE 3 · 40973 | 2015-10-08 |  |  | Earth | Illustrative |
| PROTOMETHEE · 58321 | 2023-11-11 |  |  | Earth | Illustrative |
| PROVES-ELECTRA · 69795 | 1998-11-20 |  |  | Earth | Illustrative |
| PROX-1 · 44339 | 2019-06-25 |  |  | Earth | Illustrative |
| PRSC-E03 · 68835 | 2026-04-25 |  |  | Earth | Illustrative |
| PRSC-EO1 · 62725 | 2025-01-17 |  |  | Earth | Illustrative |
| PRSC-S1 · 65055 | 2025-07-31 |  |  | Earth | Illustrative |
| PRSS-1 · 43530 | 2018-07-09 |  |  | Earth | Illustrative |
| PTD-4 (LISA-T) · 60565 | 2024-08-16 |  |  | Earth | Illustrative |
| PUJIANG 2 (PJ-2) · 52151 | 2022-03-29 |  |  | Earth | Illustrative |
| PULSAR-0 · 64541 | 2025-06-23 |  |  | Earth | ✓ shared |
| PUNCH-NFI (SMEX 15A) · 63178 | 2025-03-12 |  |  | Earth | ✓ shared |
| PUNCH-WFI 1 (SMEX 15B) · 63179 | 2025-03-12 |  |  | Earth | ✓ shared |
| PUNCH-WFI 2 (SMEX 15C) · 63181 | 2025-03-12 |  |  | Earth | ✓ shared |
| PUNCH-WFI 3 (SMEX 15D) · 63180 | 2025-03-12 |  |  | Earth | ✓ shared |
| PVCC · 58025 | 2023-10-09 |  |  | Earth | Illustrative |
| PVSAT · 52894 | 2022-06-21 |  |  | Earth | Illustrative |
| QB50P1 · 40025 | 2014-06-19 |  |  | Earth | Illustrative |
| QB50P2 · 40032 | 2014-06-19 |  |  | Earth | Illustrative |
| QIANKUN-1 · 57422 | 2023-07-22 |  |  | Earth | Illustrative |
| QMR-KWT-2 (RS95S) · 67291 | 2025-12-28 |  |  | Earth | Illustrative |
| QUBE · 60476 | 2024-08-16 |  |  | Earth | Illustrative |
| QUBE-II · 69023 | 2026-05-03 |  |  | Earth | Illustrative |
| QUETZSAT 1 · 37826 | 2011-09-29 |  |  | Earth | Illustrative |
| QUICK3 · 64558 | 2025-06-23 |  |  | Earth | Illustrative |
| QZS-1R (MICHIBIKI-1R) · 49336 | 2021-10-26 |  |  | Earth | ✓ shared |
| QZS-2 (MICHIBIKI-2) · 42738 | 2017-06-01 |  |  | Earth | ✓ shared |
| QZS-3 (MICHIBIKI-3) · 42917 | 2017-08-19 |  |  | Earth | ✓ shared |
| QZS-4 (MICHIBIKI-4) · 42965 | 2017-10-09 |  |  | Earth | ✓ shared |
| QZS-6 (MICHIBIKI-6) · 62876 | 2025-02-02 |  |  | Earth | ✓ shared |
| R2 · 46913 | 2020-11-07 |  |  | Earth | Illustrative |
| R5-S2 · 60207 | 2024-07-04 |  |  | Earth | Illustrative |
| R5-S4 · 60206 | 2024-07-04 |  |  | Earth | Illustrative |
| R5-S9 · 69901 | 2026-07-07 |  |  | Earth | Illustrative |
| RADARSAT-2 · 32382 | 2007-12-14 |  |  | Earth | ✓ shared |
| RADFXSAT (FOX-1B) · 43017 | 2017-11-18 |  |  | Earth | Illustrative |
| RADIO ROSTO (RS15) · 23439 | 1994-12-26 |  |  | Earth | Illustrative |
| RADUGA-1M 3 · 39375 | 2013-11-11 |  |  | Earth | ✓ shared |
| RAFS · 69923 | 2026-07-07 |  |  | Earth | Illustrative |
| RAISE 2 · 49397 | 2021-11-09 |  |  | Earth | Illustrative |
| RAISE-4 · 67073 | 2025-12-14 |  |  | Earth | Illustrative |
| RANDEV · 52898 | 2022-06-21 |  |  | Earth | Illustrative |
| RANGE-A · 43773 | 2018-12-03 |  |  | Earth | ✓ shared |
| RAPTOR1 · 58957 | 2024-02-14 |  |  | Earth | Illustrative |
| RAPTOR2 · 58959 | 2024-02-14 |  |  | Earth | Illustrative |
| RAPTOR3 · 58958 | 2024-02-14 |  |  | Earth | Illustrative |
| RAPTOR4 · 58956 | 2024-02-14 |  |  | Earth | Illustrative |
| RASAT · 37791 | 2011-08-17 |  |  | Earth | ✓ shared |
| RASCOM-QAF 1R · 36831 | 2010-08-04 |  |  | Earth | Illustrative |
| RAVAN · 41849 | 2016-11-11 |  |  | Earth | Illustrative |
| RAVEN · 69016 | 2026-05-03 |  |  | Earth | Illustrative |
| RAWHIDE-1 · 68629 | 2026-04-07 |  |  | Earth | Illustrative |
| RAWHIDE-2 · 68632 | 2026-04-07 |  |  | Earth | Illustrative |
| RAY 1.0 · 62627 | 2025-01-14 |  |  | Earth | ✓ shared |
| RCM-1 · 44322 | 2019-06-12 |  |  | Earth | ✓ shared |
| RCM-2 · 44324 | 2019-06-12 |  |  | Earth | ✓ shared |
| RCM-3 · 44323 | 2019-06-12 |  |  | Earth | ✓ shared |
| REAL · 64875 | 2025-07-23 |  |  | Earth | Illustrative |
| REIMEI (INDEX) · 28810 | 2005-08-23 |  |  | Earth | Illustrative |
| REPLICATOR 2 · 69927 | 2026-07-07 |  |  | Earth | Illustrative |
| RESOURCESAT-2 · 37387 | 2011-04-20 |  |  | Earth | ✓ shared |
| RESOURCESAT-2A · 41877 | 2016-12-07 |  |  | Earth | ✓ shared |
| RESURS-DK 1 · 29228 | 2006-06-15 |  |  | Earth | ✓ shared |
| RESURS-P 4 · 59371 | 2024-03-31 |  |  | Earth | ✓ shared |
| RESURS-P 5 · 62430 | 2024-12-25 |  |  | Earth | ✓ shared |
| RIGIDSPHERE 2 (LCS 4) · 5398 | 1971-08-07 |  |  | Earth | ✓ shared |
| RISAT-2B · 44233 | 2019-05-22 |  |  | Earth | Illustrative |
| RISAT-2BR1 · 44857 | 2019-12-11 |  |  | Earth | Illustrative |
| RISAT-2BR2 · 46905 | 2020-11-07 |  |  | Earth | Illustrative |
| RISING 2 · 39769 | 2014-05-24 |  |  | Earth | ✓ shared |
| ROADS 1 · 64535 | 2025-06-23 |  |  | Earth | Illustrative |
| ROADS 2 · 64549 | 2025-06-23 |  |  | Earth | Illustrative |
| ROBUSTA-3A (MEDITERRAN*) · 60243 | 2024-07-09 |  |  | Earth | Illustrative |
| ROCK · 60474 | 2024-08-16 |  |  | Earth | Illustrative |
| RROCI-2 · 59106 | 2024-03-04 |  |  | Earth | Illustrative |
| RS-44 & BREEZE-KM R/B · 44909 | 2019-12-26 |  |  | Earth | Illustrative |
| RSW-01 · 49112 | 2021-08-24 |  |  | Earth | Illustrative |
| RSW-02 · 49114 | 2021-08-24 |  |  | Earth | Illustrative |
| RUNNER-1 (TYVAK-1005) · 56953 | 2023-06-12 |  |  | Earth | Illustrative |
| S-NET A · 43188 | 2018-02-01 |  |  | Earth | ✓ shared |
| S-NET B · 43187 | 2018-02-01 |  |  | Earth | ✓ shared |
| S-NET C · 43189 | 2018-02-01 |  |  | Earth | ✓ shared |
| S-NET D · 43186 | 2018-02-01 |  |  | Earth | ✓ shared |
| S5 · 44065 | 2019-02-22 |  |  | Earth | Illustrative |
| SAKHACUBE-CHOLBON (RS1*) · 67290 | 2025-12-28 |  |  | Earth | Illustrative |
| SAL-E · 68458 | 2026-03-30 |  |  | Earth | Illustrative |
| SALSAT · 46495 | 2020-09-28 |  |  | Earth | Illustrative |
| SAMSAT-IONOSPHERE (RS7*) · 61784 | 2024-11-04 |  |  | Earth | Illustrative |
| SAOCOM 1A · 43641 | 2018-10-08 |  |  | Earth | ✓ shared |
| SAOCOM 1B · 46265 | 2020-08-30 |  |  | Earth | ✓ shared |
| SAPPHIRE · 39088 | 2013-02-25 |  |  | Earth | Illustrative |
| SAR-LUPE 2 · 31797 | 2007-07-02 |  |  | Earth | ✓ shared |
| SARAL · 39086 | 2013-02-25 |  |  | Earth | ✓ shared |
| SARI-1 · 66668 | 2025-11-28 |  |  | Earth | Illustrative |
| SARI-2 · 66669 | 2025-11-28 |  |  | Earth | Illustrative |
| SATELIOT_1 · 60550 | 2024-08-16 |  |  | Earth | Illustrative |
| SATELIOT_2 · 60534 | 2024-08-16 |  |  | Earth | Illustrative |
| SATELIOT_3 · 60552 | 2024-08-16 |  |  | Earth | Illustrative |
| SATELIOT_4 · 60537 | 2024-08-16 |  |  | Earth | Illustrative |
| SATGUS · 62713 | 2025-01-14 |  |  | Earth | Illustrative |
| SATMAR · 64551 | 2025-06-23 |  |  | Earth | Illustrative |
| SATORO-T3 · 64589 | 2025-06-23 |  |  | Earth | Illustrative |
| SBSS (USA 216) · 37168 | 2010-09-26 |  |  | Earth | Illustrative |
| SCATSAT 1 · 41790 | 2016-09-26 |  |  | Earth | ✓ shared |
| SCD 1 · 22490 | 1993-02-09 |  |  | Earth | Illustrative |
| SCD 2 · 25504 | 1998-10-23 |  |  | Earth | Illustrative |
| SCION-X (INSPIRESAT 6) · 69880 | 2026-07-07 |  |  | Earth | Illustrative |
| SCISAT 1 · 27858 | 2003-08-13 |  |  | Earth | ✓ shared |
| SCORPION (RS89S) · 67293 | 2025-12-28 |  |  | Earth | Illustrative |
| SDA_1664 · 65974 | 2025-10-15 |  |  | Earth | ✓ shared |
| SDA_1665 · 65975 | 2025-10-15 |  |  | Earth | ✓ shared |
| SDA_1666 · 65976 | 2025-10-15 |  |  | Earth | ✓ shared |
| SDA_1667 · 65977 | 2025-10-15 |  |  | Earth | ✓ shared |
| SDA_1668 · 65978 | 2025-10-15 |  |  | Earth | ✓ shared |
| SDA_1669 · 65979 | 2025-10-15 |  |  | Earth | ✓ shared |
| SDA_1670 · 65980 | 2025-10-15 |  |  | Earth | ✓ shared |
| SDA_1671 · 65981 | 2025-10-15 |  |  | Earth | ✓ shared |
| SDA_1672 · 65982 | 2025-10-15 |  |  | Earth | ✓ shared |
| SDA_1673 · 65983 | 2025-10-15 |  |  | Earth | ✓ shared |
| SDA_1674 · 65984 | 2025-10-15 |  |  | Earth | ✓ shared |
| SDA_1675 · 65985 | 2025-10-15 |  |  | Earth | ✓ shared |
| SDA_1676 · 65986 | 2025-10-15 |  |  | Earth | ✓ shared |
| SDA_1677 · 65987 | 2025-10-15 |  |  | Earth | ✓ shared |
| SDA_1678 · 65988 | 2025-10-15 |  |  | Earth | ✓ shared |
| SDA_1679 · 65989 | 2025-10-15 |  |  | Earth | ✓ shared |
| SDA_1680 · 65990 | 2025-10-15 |  |  | Earth | ✓ shared |
| SDA_1681 · 65991 | 2025-10-15 |  |  | Earth | ✓ shared |
| SDA_1682 · 65992 | 2025-10-15 |  |  | Earth | ✓ shared |
| SDA_1683 · 65993 | 2025-10-15 |  |  | Earth | ✓ shared |
| SDA_1684 · 65994 | 2025-10-15 |  |  | Earth | ✓ shared |
| SDGSAT 1 · 49387 | 2021-11-05 |  |  | Earth | Illustrative |
| SDS-4 · 38339 | 2012-05-17 |  |  | Earth | Illustrative |
| SEAHAWK-1 · 43820 | 2018-12-03 |  |  | Earth | Illustrative |
| SEDNA-1 · 60580 | 2024-08-16 |  |  | Earth | Illustrative |
| SEDNA-2 · 63153 | 2025-01-14 |  |  | Earth | ✓ shared |
| SEEDS II (CO-66) · 32791 | 2008-04-28 |  |  | Earth | Illustrative |
| SELENE · 69020 | 2026-05-03 |  |  | Earth | Illustrative |
| SEMI-1L · 66294 | 2025-11-02 |  |  | Earth | Illustrative |
| SEMI-1N · 66297 | 2025-11-02 |  |  | Earth | Illustrative |
| SEMI-1P · 66298 | 2025-11-02 |  |  | Earth | Illustrative |
| SENTINEL-1A · 39634 | 2014-04-03 |  |  | Earth | ✓ shared |
| SENTINEL-1C · 62261 | 2024-12-05 |  |  | Earth | ✓ shared |
| SENTINEL-1D · 66315 | 2025-11-04 |  |  | Earth | ✓ shared |
| SENTINEL-2A · 40697 | 2015-06-23 |  |  | Earth | ✓ shared |
| SENTINEL-2B · 42063 | 2017-03-07 |  |  | Earth | ✓ shared |
| SENTINEL-2C · 60989 | 2024-09-05 |  |  | Earth | ✓ shared |
| SENTINEL-3A · 41335 | 2016-02-16 |  |  | Earth | ✓ shared |
| SENTINEL-3B · 43437 | 2018-04-25 |  |  | Earth | ✓ shared |
| SENTINEL-5P · 42969 | 2017-10-13 |  |  | Earth | ✓ shared |
| SERT3 · 68499 | 2026-03-30 |  |  | Earth | Illustrative |
| SERVIS 2 · 36588 | 2010-06-02 |  |  | Earth | Illustrative |
| SGDC · 42692 | 2017-05-04 |  |  | Earth | Illustrative |
| SHARJAH-SAT-2 · 68444 | 2026-03-30 |  |  | Earth | Illustrative |
| SHARJAHSAT-1 · 55104 | 2023-01-03 |  |  | Earth | Illustrative |
| SHERPA-AC1 · 52763 | 2022-05-25 |  |  | Earth | Illustrative |
| SHERPA-FX2 & TAGSAT-2 · 48958 | 2021-06-30 |  |  | Earth | Illustrative |
| SHERPA-LTC2 · 53754 | 2022-09-05 |  |  | Earth | Illustrative |
| SHIKONGXING 01 · 65712 | 2025-09-24 |  |  | Earth | Illustrative |
| SHUNTIAN · 44886 | 2019-12-20 |  |  | Earth | Illustrative |
| SIGI · 62632 | 2025-01-14 |  |  | Earth | Illustrative |
| SINAH 1 · 28893 | 2005-10-27 |  |  | Earth | Illustrative |
| SINOD-D 1 · 40968 | 2015-10-08 |  |  | Earth | Illustrative |
| SINOD-D 3 · 40977 | 2015-10-08 |  |  | Earth | Illustrative |
| SIRION PATHFINDER-2 · 43759 | 2018-12-03 |  |  | Earth | Illustrative |
| SIT-2086 · 61764 | 2024-11-04 |  |  | Earth | Illustrative |
| SIT-HSE · 61763 | 2024-11-04 |  |  | Earth | Illustrative |
| SJ 16-02 · 41634 | 2016-06-29 |  |  | Earth | Illustrative |
| SJ-11-01 · 36088 | 2009-11-12 |  |  | Earth | Illustrative |
| SJ-11-02 · 37765 | 2011-07-29 |  |  | Earth | Illustrative |
| SJ-11-03 · 37730 | 2011-07-06 |  |  | Earth | Illustrative |
| SJ-11-05 · 39202 | 2013-07-15 |  |  | Earth | Illustrative |
| SJ-11-06 · 39624 | 2014-03-31 |  |  | Earth | Illustrative |
| SJ-11-07 · 40261 | 2014-09-28 |  |  | Earth | Illustrative |
| SJ-11-08 · 40286 | 2014-10-27 |  |  | Earth | Illustrative |
| SJ-12 · 36596 | 2010-06-15 |  |  | Earth | Illustrative |
| SJ-7 · 28737 | 2005-07-05 |  |  | Earth | Illustrative |
| SJ-9A · 38860 | 2012-10-14 |  |  | Earth | Illustrative |
| SJ-9B · 38861 | 2012-10-14 |  |  | Earth | Illustrative |
| SKIF-D · 54153 | 2022-10-22 |  |  | Earth | Illustrative |
| SKY MEXICO-1 · 40664 | 2015-05-27 |  |  | Earth | Illustrative |
| SKY MUSTER 1 (NBN1A) · 40940 | 2015-09-30 |  |  | Earth | Illustrative |
| SKY MUSTER 2 (NBN1B) · 41794 | 2016-10-05 |  |  | Earth | Illustrative |
| SKYBEE-A01 · 62671 | 2025-01-14 |  |  | Earth | Illustrative |
| SKYBEE-A02 · 64544 | 2025-06-23 |  |  | Earth | Illustrative |
| SKYCRAFT-4A · 64897 | 2025-07-23 |  |  | Earth | ✓ shared |
| SKYCRAFT-4B · 64872 | 2025-07-23 |  |  | Earth | ✓ shared |
| SKYCRAFT-4C · 64896 | 2025-07-23 |  |  | Earth | ✓ shared |
| SKYKRAFT-1A · 55054 | 2023-01-03 |  |  | Earth | ✓ shared |
| SKYKRAFT-1C · 55061 | 2023-01-03 |  |  | Earth | ✓ shared |
| SKYKRAFT-4D · 64898 | 2025-07-23 |  |  | Earth | ✓ shared |
| SKYKRAFT-4E · 65227 | 2025-07-23 |  |  | Earth | ✓ shared |
| SKYNET 5A · 30794 | 2007-03-11 |  |  | Earth | Illustrative |
| SKYNET 5B · 32294 | 2007-11-14 |  |  | Earth | Illustrative |
| SKYNET 5C · 33055 | 2008-06-12 |  |  | Earth | Illustrative |
| SKYNET 5D · 39034 | 2012-12-19 |  |  | Earth | Illustrative |
| SKYTERRA 1 · 37218 | 2010-11-14 |  |  | Earth | Illustrative |
| SMAP · 40376 | 2015-01-31 |  |  | Earth | ✓ shared |
| SMDC ONE 1.2 · 38759 | 2012-09-13 |  |  | Earth | Illustrative |
| SMDC ONE 2.4 · 39469 | 2013-12-06 |  |  | Earth | Illustrative |
| SMILE · 69123 | 2026-05-19 |  |  | Earth | ✓ shared |
| SMOS · 36036 | 2009-11-02 |  |  | Earth | ✓ shared |
| SNAP-3 JIMI · 40975 | 2015-10-08 |  |  | Earth | Illustrative |
| SNAPPY · 69014 | 2026-05-03 |  |  | Earth | Illustrative |
| SNIPE 2 · 56745 | 2023-05-25 |  |  | Earth | Illustrative |
| SNIPE 4 · 56744 | 2023-05-25 |  |  | Earth | Illustrative |
| SNUGLITE · 43784 | 2018-12-03 |  |  | Earth | Illustrative |
| SNUGLITE-II · 52899 | 2022-06-21 |  |  | Earth | Illustrative |
| SNUGLITE-III · 66661 | 2025-11-26 |  |  | Earth | Illustrative |
| SNUSAT-2 · 43782 | 2018-12-03 |  |  | Earth | Illustrative |
| SOAP · 63263 | 2025-03-15 |  |  | Earth | Illustrative |
| SOCRATES · 39768 | 2014-05-24 |  |  | Earth | Illustrative |
| SONATE-2 · 59112 | 2024-03-04 |  |  | Earth | Illustrative |
| SORAYA · 58817 | 2024-01-20 |  |  | Earth | Illustrative |
| SORCE · 27651 | 2003-01-25 |  |  | Earth | ✓ shared |
| SPACEEYE-T1 · 63229 | 2025-03-15 |  |  | Earth | Illustrative |
| SPACEVAN-001 · 58295 | 2023-11-11 |  |  | Earth | Illustrative |
| SPACEVAN-002 · 68424 | 2026-03-30 |  |  | Earth | Illustrative |
| SPAINSAT · 28945 | 2006-03-11 |  |  | Earth | Illustrative |
| SPAINSAT NG I · 62852 | 2025-01-30 |  |  | Earth | ✓ shared |
| SPARCS · 67386 | 2026-01-11 |  |  | Earth | Illustrative |
| SPARK 1 · 41900 | 2016-12-21 |  |  | Earth | Illustrative |
| SPARK 2 · 41901 | 2016-12-21 |  |  | Earth | Illustrative |
| SPAWAR-CAL-O · 43766 | 2018-12-03 |  |  | Earth | Illustrative |
| SPAWAR-CAL-OR · 43778 | 2018-12-03 |  |  | Earth | Illustrative |
| SPAWAR-CAL-R · 43776 | 2018-12-03 |  |  | Earth | Illustrative |
| SPEAR-1A · 69900 | 2026-07-07 |  |  | Earth | Illustrative |
| SPEAR-1B · 69888 | 2026-07-07 |  |  | Earth | Illustrative |
| SPEAR-1C · 69897 | 2026-07-07 |  |  | Earth | Illustrative |
| SPEQTRE · 66769 | 2025-11-28 |  |  | Earth | Illustrative |
| SPHEREX (MIDEX 9) · 63182 | 2025-03-12 |  |  | Earth | ✓ shared |
| SPHINX/FRAZIER · 63232 | 2025-03-15 |  |  | Earth | Illustrative |
| SPIP · 58298 | 2023-11-11 |  |  | Earth | Illustrative |
| SPIRONE · 66657 | 2025-11-26 |  |  | Earth | Illustrative |
| SPNEX · 66993 | 2025-12-10 |  |  | Earth | Illustrative |
| SPOQC · 68423 | 2026-03-30 |  |  | Earth | Illustrative |
| SPOT 6 · 38755 | 2012-09-09 |  |  | Earth | ✓ shared |
| SPOT 7 · 40053 | 2014-06-30 |  |  | Earth | ✓ shared |
| SRMSAT · 37841 | 2011-10-12 |  |  | Earth | Illustrative |
| SSOT · 38011 | 2011-12-17 |  |  | Earth | Illustrative |
| SSTL S1-4 · 43618 | 2018-09-16 |  |  | Earth | ✓ shared |
| ST-2 · 37606 | 2011-05-20 |  |  | Earth | Illustrative |
| STAR ONE C2 · 32768 | 2008-04-18 |  |  | Earth | Illustrative |
| STAR ONE C3 · 38991 | 2012-11-10 |  |  | Earth | Illustrative |
| STAR ONE C4 · 40733 | 2015-07-15 |  |  | Earth | Illustrative |
| STAR ONE D1 · 41904 | 2016-12-21 |  |  | Earth | Illustrative |
| STAR ONE D2 · 49055 | 2021-07-30 |  |  | Earth | Illustrative |
| STAR VIBE · 55009 | 2023-01-03 |  |  | Earth | Illustrative |
| STARCLOUD-1 · 66303 | 2025-11-02 |  |  | Earth | Illustrative |
| STARK · 65299 | 2025-08-23 |  |  | Earth | Illustrative |
| STARLETTE · 7646 | 1975-02-06 |  |  | Earth | ✓ shared |
| STARLING 1 · 57388 | 2023-07-18 |  |  | Earth | Illustrative |
| STARLING 2 · 57387 | 2023-07-18 |  |  | Earth | Illustrative |
| STARLING 3 · 57389 | 2023-07-18 |  |  | Earth | Illustrative |
| STARLING 4 · 57386 | 2023-07-18 |  |  | Earth | Illustrative |
| STARS (KUKAI) · 33498 | 2009-01-23 |  |  | Earth | ✓ shared |
| STARS-AO · 43679 | 2018-10-29 |  |  | Earth | Illustrative |
| STARS-X · 69502 | 2026-06-12 |  |  | Earth | ✓ shared |
| STELLA · 22824 | 1993-09-26 |  |  | Earth | ✓ shared |
| STEP CUBE LAB-II · 52897 | 2022-06-21 |  |  | Earth | Illustrative |
| STP-S29A OBJECT A · 68627 | 2026-04-07 |  |  | Earth | Illustrative |
| STPSAT-5 · 43762 | 2018-12-03 |  |  | Earth | Illustrative |
| STPSAT-6 · 49817 | 2021-12-07 |  |  | Earth | ✓ shared |
| STPSAT-7 · 68630 | 2026-04-07 |  |  | Earth | Illustrative |
| STRAND-1 · 39090 | 2013-02-25 |  |  | Earth | Illustrative |
| STRELA 3 · 37153 | 2010-09-08 |  |  | Earth | ✓ shared |
| STSAT-3 · 39422 | 2013-11-21 |  |  | Earth | Illustrative |
| SUCHAI-4 · 69911 | 2026-07-07 |  |  | Earth | Illustrative |
| SUOMI-100 · 43804 | 2018-12-03 |  |  | Earth | Illustrative |
| SUPERBIRD-B3 · 43271 | 2018-04-05 |  |  | Earth | Illustrative |
| SUPERBIRD-C2 · 33274 | 2008-08-14 |  |  | Earth | Illustrative |
| SURCAL 159 · 2872 | 1967-05-31 |  |  | Earth | Illustrative |
| SVOM · 60089 | 2024-06-22 |  |  | Earth | ✓ shared |
| SVYATOBOR 1 (RS60S) · 57187 | 2023-06-27 |  |  | Earth | Illustrative |
| SWARM A · 39452 | 2013-11-22 |  |  | Earth | ✓ shared |
| SWARM B · 39451 | 2013-11-22 |  |  | Earth | ✓ shared |
| SWARM C · 39453 | 2013-11-22 |  |  | Earth | ✓ shared |
| SWAS · 25560 | 1998-12-06 |  |  | Earth | ✓ shared |
| SWISSCUBE · 35932 | 2009-09-23 |  |  | Earth | Illustrative |
| SWOT · 54754 | 2022-12-16 |  |  | Earth | ✓ shared |
| SXM-10 · 64290 | 2025-06-07 |  |  | Earth | Illustrative |
| SXM-11 · 69728 | 2026-06-29 |  |  | Earth | Illustrative |
| SXM-7 · 47240 | 2020-12-13 |  |  | Earth | Illustrative |
| SXM-8 · 48838 | 2021-06-06 |  |  | Earth | Illustrative |
| SXM-9 · 62259 | 2024-12-05 |  |  | Earth | Illustrative |
| SYRACUSE 4A · 49333 | 2021-10-24 |  |  | Earth | Illustrative |
| SYRACUSE 4B · 57214 | 2023-07-05 |  |  | Earth | Illustrative |
| SZ-20 MODULE · 67481 | 2025-04-24 |  |  | Earth | ✓ shared |
| SZ-21 MODULE · 66515 | 2025-10-31 |  |  | Earth | ✓ shared |
| SZ-22 MODULE · 69328 | 2025-11-25 |  |  | Earth | ✓ shared |
| T.MICROSAT-1 · 66766 | 2025-11-28 |  |  | Earth | Illustrative |
| T.MICROSAT-2 · 68433 | 2026-03-30 |  |  | Earth | Illustrative |
| T1DES 1 (DRAGOON 1) · 64542 | 2025-06-23 |  |  | Earth | Illustrative |
| TACSAT 4 · 37818 | 2011-09-27 |  |  | Earth | ✓ shared |
| TAIJING-2 04 · 58820 | 2024-01-23 |  |  | Earth | Illustrative |
| TAIJING-3 02 · 58822 | 2024-01-23 |  |  | Earth | Illustrative |
| TAIJING-4 03 · 58823 | 2024-01-23 |  |  | Earth | Illustrative |
| TANAGER-1 · 60507 | 2024-08-16 |  |  | Earth | ✓ shared |
| TANDEM-X · 36605 | 2010-06-21 |  |  | Earth | ✓ shared |
| TANSAT · 41898 | 2016-12-21 |  |  | Earth | Illustrative |
| TANSTAAFL-2 · 62378 | 2024-12-21 |  |  | Earth | Illustrative |
| TAURUS-1 (JINNIUZUO 1) · 44530 | 2019-09-12 |  |  | Earth | Illustrative |
| TECHDEMOSAT-1 (TDS-1) · 40076 | 2014-07-08 |  |  | Earth | ✓ shared |
| TECHNOSAT · 42829 | 2017-07-14 |  |  | Earth | ✓ shared |
| TECHSAT 1B (GO-32) · 25397 | 1998-07-10 |  |  | Earth | Illustrative |
| TECMS · 53346 | 2022-08-04 |  |  | Earth | Illustrative |
| TEIKYOSAT-4 (OORURI) · 49396 | 2021-11-09 |  |  | Earth | Illustrative |
| TELEOS-2 · 56310 | 2023-04-22 |  |  | Earth | ✓ shared |
| TELKOM 3S · 41944 | 2017-02-14 |  |  | Earth | Illustrative |
| TELKOM 4 (MERAH PUTIH) · 43587 | 2018-08-07 |  |  | Earth | Illustrative |
| TELSTAR 11N · 34111 | 2009-02-26 |  |  | Earth | Illustrative |
| TELSTAR 12V · 41036 | 2015-11-24 |  |  | Earth | Illustrative |
| TELSTAR 18V · 43611 | 2018-09-10 |  |  | Earth | Illustrative |
| TELSTAR 19V · 43562 | 2018-07-22 |  |  | Earth | Illustrative |
| TEMPSAT 1 · 1512 | 1965-08-13 |  |  | Earth | Illustrative |
| TEN-KOH · 43677 | 2018-10-29 |  |  | Earth | ✓ shared |
| TEN-KOH 2 · 68261 | 2025-10-26 |  |  | Earth | Illustrative |
| TERRASAR-X · 31698 | 2007-06-15 |  |  | Earth | ✓ shared |
| TERRESTAR-1 · 35496 | 2009-07-01 |  |  | Earth | Illustrative |
| THAICOM 4 · 28786 | 2005-08-11 |  |  | Earth | Illustrative |
| THAICOM 6 · 39500 | 2014-01-06 |  |  | Earth | Illustrative |
| THAICOM 8 · 41552 | 2016-05-27 |  |  | Earth | Illustrative |
| THE ARAB SATELLITE 813 · 66994 | 2025-12-10 |  |  | Earth | ✓ shared |
| THEA · 43796 | 2018-12-03 |  |  | Earth | Illustrative |
| THEOS · 33396 | 2008-10-01 |  |  | Earth | Illustrative |
| THEOS-2 (T2V) · 58016 | 2023-10-09 |  |  | Earth | ✓ shared |
| THOR 5 · 32487 | 2008-02-11 |  |  | Earth | Illustrative |
| THOR 6 · 36033 | 2009-10-29 |  |  | Earth | Illustrative |
| THOR 7 · 40613 | 2015-04-26 |  |  | Earth | Illustrative |
| THURAYA-2 · 27825 | 2003-06-10 |  |  | Earth | Illustrative |
| THURAYA-3 · 32404 | 2008-01-15 |  |  | Earth | Illustrative |
| THURAYA-4 · 62483 | 2025-01-04 |  |  | Earth | ✓ shared |
| TIANQIN 1 (CAS-6) · 44879 | 2019-12-20 |  |  | Earth | ✓ shared |
| TIANSHI-01 · 68415 | 2026-03-30 |  |  | Earth | Illustrative |
| TIANTONG-1 1 · 41725 | 2016-08-05 |  |  | Earth | Illustrative |
| TIANTONG-1 2 · 46916 | 2020-11-12 |  |  | Earth | Illustrative |
| TIANTONG-1 3 · 47321 | 2021-01-19 |  |  | Earth | Illustrative |
| TIANYAN 01 · 44881 | 2019-12-20 |  |  | Earth | ✓ shared |
| TIANYAN 02 · 44882 | 2019-12-20 |  |  | Earth | ✓ shared |
| TIANYAN 23 · 63209 | 2025-03-15 |  |  | Earth | Illustrative |
| TIANZHOU-10 · 69049 | 2026-05-11 |  |  | Earth | ✓ shared |
| TIBA-1 · 44800 | 2019-11-26 |  |  | Earth | Illustrative |
| TIGER-7 · 59141 | 2024-03-04 |  |  | Earth | Illustrative |
| TIGER-8 · 59120 | 2024-03-04 |  |  | Earth | Illustrative |
| TIGRISAT · 40043 | 2014-06-19 |  |  | Earth | Illustrative |
| TIME FLIES · 64564 | 2025-06-23 |  |  | Earth | Illustrative |
| TIMED · 26998 | 2001-12-07 |  |  | Earth | ✓ shared |
| TIRSAT · 58989 | 2024-02-17 |  |  | Earth | Illustrative |
| TISAT 1 · 36799 | 2010-07-12 |  |  | Earth | Illustrative |
| TK-2 · 52150 | 2022-03-29 |  |  | Earth | Illustrative |
| TKSAT-1 (TUPAC KATARI) · 39481 | 2013-12-20 |  |  | Earth | Illustrative |
| TOM-1 · 69872 | 2026-07-07 |  |  | Earth | Illustrative |
| TOM-2 · 69914 | 2026-07-07 |  |  | Earth | Illustrative |
| TOM-3 · 69906 | 2026-07-07 |  |  | Earth | Illustrative |
| TORO · 60530 | 2024-08-16 |  |  | Earth | Illustrative |
| TORO-3 · 68481 | 2026-03-30 |  |  | Earth | Illustrative |
| TPA-1 · 64533 | 2025-06-23 |  |  | Earth | Illustrative |
| TRACERS 1 · 64870 | 2025-07-23 |  |  | Earth | ✓ shared |
| TRACERS 2 · 64873 | 2025-07-23 |  |  | Earth | ✓ shared |
| TRITON-1 · 39427 | 2013-11-21 |  |  | Earth | Illustrative |
| TROLL · 62658 | 2025-01-14 |  |  | Earth | Illustrative |
| TROOP-F3 · 68429 | 2026-03-30 |  |  | Earth | Illustrative |
| TSAT-1A · 59442 | 2024-04-07 |  |  | Earth | Illustrative |
| TURKMENALEM52E/MONACOSAT · 40617 | 2015-04-27 |  |  | Earth | Illustrative |
| TWILIGHT-1 OBJECT AH · 67394 | 2026-01-11 |  |  | Earth | Illustrative |
| TYCHE · 60496 | 2024-08-16 |  |  | Earth | Illustrative |
| TYVAK-0130 · 48606 | 2021-05-15 |  |  | Earth | Illustrative |
| TYVAK-0173 · 48892 | 2021-06-30 |  |  | Earth | Illustrative |
| TYVAK-182A · 48271 | 2021-04-29 |  |  | Earth | ✓ shared |
| UFO 10 (USA 146) · 25967 | 1999-11-23 |  |  | Earth | ✓ shared |
| UFO 11 (USA 174) · 28117 | 2003-12-18 |  |  | Earth | ✓ shared |
| UFO 2 (USA 95) · 22787 | 1993-09-03 |  |  | Earth | ✓ shared |
| UFO 4 (USA 108) · 23467 | 1995-01-29 |  |  | Earth | ✓ shared |
| UHETSAT · 58466 | 2023-12-01 |  |  | Earth | Illustrative |
| UK-DMC 2 · 35683 | 2009-07-29 |  |  | Earth | Illustrative |
| UKUBE-1 · 40074 | 2014-07-08 |  |  | Earth | Illustrative |
| UM5-EOSAT · 60555 | 2024-08-16 |  |  | Earth | Illustrative |
| UM5-RIBAT · 60554 | 2024-08-16 |  |  | Earth | Illustrative |
| UMBRA-07 · 58297 | 2023-11-11 |  |  | Earth | Illustrative |
| UMBRA-09 · 60541 | 2024-08-16 |  |  | Earth | Illustrative |
| UMBRA-10 · 60547 | 2024-08-16 |  |  | Earth | Illustrative |
| UMBRA-11 · 66748 | 2025-11-28 |  |  | Earth | Illustrative |
| UMBRA-12 · 67371 | 2026-01-11 |  |  | Earth | Illustrative |
| UMKA 1 (RS40S) · 57172 | 2023-06-27 |  |  | Earth | ✓ shared |
| UNICORN-2L · 58727 | 2023-12-01 |  |  | Earth | Illustrative |
| UNICORN-2R · 68477 | 2026-03-30 |  |  | Earth | Illustrative |
| UNICORN-2S · 68475 | 2026-03-30 |  |  | Earth | Illustrative |
| UNIFORM 1 · 39767 | 2014-05-24 |  |  | Earth | Illustrative |
| UNISAT-6 · 40012 | 2014-06-19 |  |  | Earth | Illustrative |
| UNISAT-7 · 47945 | 2021-03-22 |  |  | Earth | Illustrative |
| UOSAT 2 (UO-11) · 14781 | 1984-03-01 |  |  | Earth | ✓ shared |
| USA 115 (MILSTAR-1 2) · 23712 | 1995-11-06 |  |  | Earth | ✓ shared |
| USA 119 · 23893 | 1996-05-12 |  |  | Earth | Illustrative |
| USA 134 · 25019 | 1997-10-25 |  |  | Earth | ✓ shared |
| USA 153 · 26575 | 2000-10-20 |  |  | Earth | ✓ shared |
| USA 157 (MILSTAR-2 2) · 26715 | 2001-02-27 |  |  | Earth | ✓ shared |
| USA 164 (MILSTAR-2 3) · 27168 | 2002-01-16 |  |  | Earth | ✓ shared |
| USA 167 · 27691 | 2003-03-11 |  |  | Earth | ✓ shared |
| USA 169 (MILSTAR-2 4) · 27711 | 2003-04-08 |  |  | Earth | ✓ shared |
| USA 170 · 27875 | 2003-08-29 |  |  | Earth | ✓ shared |
| USA 271 · 41745 | 2016-08-19 |  |  | Earth | ✓ shared |
| USA 283 · 43339 | 2018-04-14 |  |  | Earth | Illustrative |
| USA 285 · 43445 | 2018-04-14 |  |  | Earth | Illustrative |
| USA 286 · 43446 | 2018-04-14 |  |  | Earth | Illustrative |
| USA 324 · 51280 | 2022-01-21 |  |  | Earth | ✓ shared |
| USA 325 · 51281 | 2022-01-21 |  |  | Earth | ✓ shared |
| USA 342 · 55263 | 2023-01-15 |  |  | Earth | Illustrative |
| UTMN 2 (RS27S) · 57203 | 2023-06-27 |  |  | Earth | Illustrative |
| UVSQ-SAT NG · 63251 | 2025-03-15 |  |  | Earth | Illustrative |
| UWE-3 · 39446 | 2013-11-21 |  |  | Earth | Illustrative |
| UWE-4 · 43880 | 2018-12-27 |  |  | Earth | Illustrative |
| VEERY-0G · 66675 | 2025-11-28 |  |  | Earth | Illustrative |
| VEGAFLY-1 · 68430 | 2026-03-30 |  |  | Earth | Illustrative |
| VELOX-CI · 41166 | 2015-12-16 |  |  | Earth | Illustrative |
| VERTECS · 69506 | 2026-06-12 |  |  | Earth | Illustrative |
| VIASAT-1 · 37843 | 2011-10-19 |  |  | Earth | Illustrative |
| VIASAT-2 · 42740 | 2017-06-01 |  |  | Earth | Illustrative |
| VIASAT-3 F1 · 56370 | 2023-05-01 |  |  | Earth | Illustrative |
| VIASAT-3 F2 · 66454 | 2025-11-14 |  |  | Earth | Illustrative |
| VIASAT-3 F3 · 68893 | 2026-04-29 |  |  | Earth | Illustrative |
| VICTUS HAZE PUMA · 69646 | 2026-06-19 |  |  | Earth | Illustrative |
| VIGORIDE-3 · 52760 | 2022-05-25 |  |  | Earth | Illustrative |
| VIGORIDE-5 · 55056 | 2023-01-03 |  |  | Earth | Illustrative |
| VIGORIDE-7 · 68473 | 2026-03-30 |  |  | Earth | Illustrative |
| VINASAT-1 · 32767 | 2008-04-18 |  |  | Earth | Illustrative |
| VINASAT-2 · 38332 | 2012-05-15 |  |  | Earth | Illustrative |
| VINDLER 2.1 · 68488 | 2026-03-30 |  |  | Earth | ✓ shared |
| VINDLER 2.2 · 68484 | 2026-03-30 |  |  | Earth | ✓ shared |
| VINDLER 2.3 · 68486 | 2026-03-30 |  |  | Earth | ✓ shared |
| VIREON-1 · 68434 | 2026-03-30 |  |  | Earth | Illustrative |
| VIREON-2 · 68421 | 2026-03-30 |  |  | Earth | Illustrative |
| VIZARD-ION (RS68S) · 61749 | 2024-11-04 |  |  | Earth | Illustrative |
| VIZARD-METEO (RS38S) · 57189 | 2023-06-27 |  |  | Earth | Illustrative |
| VNREDSAT 1 · 39160 | 2013-05-07 |  |  | Earth | Illustrative |
| VRSS-1 · 38782 | 2012-09-29 |  |  | Earth | ✓ shared |
| VRSS-2 · 42954 | 2017-10-09 |  |  | Earth | Illustrative |
| VSP RF A1 · 59135 | 2024-03-04 |  |  | Earth | Illustrative |
| VSP RF B1 · 59137 | 2024-03-04 |  |  | Earth | Illustrative |
| VSP RF C1 · 59136 | 2024-03-04 |  |  | Earth | Illustrative |
| VSP ROSE · 59124 | 2024-03-04 |  |  | Earth | Illustrative |
| WARATAH SEED-1 · 60469 | 2024-08-16 |  |  | Earth | Illustrative |
| WASEDA-SAT-ZERO-II · 68797 | 2026-04-23 |  |  | Earth | Illustrative |
| WEILAI 1R · 44884 | 2019-12-20 |  |  | Earth | Illustrative |
| WEINA 1A · 43169 | 2018-01-25 |  |  | Earth | Illustrative |
| WEINA 1B · 43279 | 2018-04-10 |  |  | Earth | Illustrative |
| WEINA 2 · 47303 | 2020-12-27 |  |  | Earth | Illustrative |
| WESTPAC · 25398 | 1998-07-10 |  |  | Earth | ✓ shared |
| WFOV (USA 332) · 52940 | 2022-07-01 |  |  | Earth | ✓ shared |
| WISDOM A · 66688 | 2025-11-28 |  |  | Earth | Illustrative |
| WNISAT 1R · 42835 | 2017-07-14 |  |  | Earth | Illustrative |
| WNISAT-1 · 39423 | 2013-11-21 |  |  | Earth | Illustrative |
| WORLDVIEW-1 (WV-1) · 32060 | 2007-09-18 |  |  | Earth | ✓ shared |
| WORLDVIEW-2 (WV-2) · 35946 | 2009-10-08 |  |  | Earth | ✓ shared |
| WORLDVIEW-3 (WV-3) · 40115 | 2014-08-13 |  |  | Earth | ✓ shared |
| WREN-1 · 60478 | 2024-08-16 |  |  | Earth | Illustrative |
| WSF-M · 59481 | 2024-04-11 |  |  | Earth | Illustrative |
| WT 1B · 44316 | 2019-06-05 |  |  | Earth | Illustrative |
| X-SAT · 37389 | 2011-04-20 |  |  | Earth | Illustrative |
| XCUBE-1 · 62400 | 2024-12-21 |  |  | Earth | Illustrative |
| XINGCHI-1 02A · 58496 | 2023-12-04 |  |  | Earth | Illustrative |
| XINGCHI-1 02B · 58498 | 2023-12-04 |  |  | Earth | Illustrative |
| XINGSHIDAI 20 · 58918 | 2024-02-03 |  |  | Earth | Illustrative |
| XINGYUN-2 01 · 45602 | 2020-05-12 |  |  | Earth | Illustrative |
| XINGYUN-2 02 · 45603 | 2020-05-12 |  |  | Earth | Illustrative |
| XINZHENGCHENG 01 · 68414 | 2026-03-30 |  |  | Earth | Illustrative |
| XINZHENGCHENG-01 · 68412 | 2026-03-30 |  |  | Earth | Illustrative |
| XIWANG-1 (HOPE-1) · 36122 | 2009-12-15 |  |  | Earth | Illustrative |
| XIWANG-5 02 · 67069 | 2025-12-13 |  |  | Earth | Illustrative |
| XM-5 · 37185 | 2010-10-14 |  |  | Earth | Illustrative |
| XMM-NEWTON · 25989 | 1999-12-10 |  |  | Earth | ✓ shared |
| XPOSAT · 58694 | 2024-01-01 |  |  | Earth | ✓ shared |
| XRISM · 57800 | 2023-09-06 |  |  | Earth | ✓ shared |
| XW-3 (CAS-9) · 50466 | 2021-12-26 |  |  | Earth | ✓ shared |
| YAHSAT 1A · 37393 | 2011-04-22 |  |  | Earth | Illustrative |
| YAHSAT 1B · 38245 | 2012-04-23 |  |  | Earth | Illustrative |
| YAMAL 202 · 28089 | 2003-11-24 |  |  | Earth | Illustrative |
| YAMAL 300K · 38978 | 2012-11-02 |  |  | Earth | Illustrative |
| YAMAL 401 · 40345 | 2014-12-15 |  |  | Earth | Illustrative |
| YAMAL 402 · 39022 | 2012-12-08 |  |  | Earth | Illustrative |
| YAMAL 601 · 44307 | 2019-05-30 |  |  | Earth | Illustrative |
| YIJIAN · 41899 | 2016-12-21 |  |  | Earth | Illustrative |
| YINHE-1 · 45024 | 2020-01-16 |  |  | Earth | Illustrative |
| YOUTHSAT · 37388 | 2011-04-20 |  |  | Earth | Illustrative |
| YUBILEINY (RS30) · 32953 | 2008-05-23 |  |  | Earth | Illustrative |
| YUXING-3 06 · 68199 | 2026-03-16 |  |  | Earth | Illustrative |
| Z-SAT · 49399 | 2021-11-09 |  |  | Earth | Illustrative |
| ZACUBE-1 (TSHEPISOSAT) · 39417 | 2013-11-21 |  |  | Earth | Illustrative |
| ZHANGHENG 1-01 (CSES-1) · 43194 | 2018-02-02 |  |  | Earth | ✓ shared |
| ZHANGHENG 1-02 (CSES-2) · 64393 | 2025-06-14 |  |  | Earth | ✓ shared |
| ZHEDA PIXING 1B · 37166 | 2010-09-22 |  |  | Earth | Illustrative |
| ZHEDA PIXING 1C · 37167 | 2010-09-22 |  |  | Earth | Illustrative |
| ZHIHUI TIANWANG-1 01A · 59705 | 2024-05-09 |  |  | Earth | Illustrative |
| ZHIHUI TIANWANG-1 01B · 59706 | 2024-05-09 |  |  | Earth | Illustrative |
| ZHIXING-2A · 58922 | 2024-02-03 |  |  | Earth | Illustrative |
| ZHUHAI-1 03B · 44536 | 2019-09-19 |  |  | Earth | Illustrative |
| ZHUHAI-1 03D · 44538 | 2019-09-19 |  |  | Earth | Illustrative |
| ZHUHAI-1 03E · 44539 | 2019-09-19 |  |  | Earth | Illustrative |
| ZHUHAI-1 OHS-02 · 43441 | 2018-04-26 |  |  | Earth | Illustrative |
| ZHUHAI-1 OVS-02 · 43440 | 2018-04-26 |  |  | Earth | Illustrative |
| ZIYUAN 1-02C (ZY 1-02C) · 38038 | 2011-12-22 |  |  | Earth | ✓ shared |
| ZIYUAN 3-02 (ZY 3-02) · 41556 | 2016-05-30 |  |  | Earth | Illustrative |
| ZIYUAN 3-03 (ZY 3-03) · 45939 | 2020-07-25 |  |  | Earth | Illustrative |
| ZIYUAN 3-04 (ZY 3-04) · 67131 | 2025-12-16 |  |  | Earth | Illustrative |
| ZORKIY-2M 1 · 57177 | 2023-06-27 |  |  | Earth | Illustrative |
| ZORKIY-2M-5 · 67295 | 2025-12-28 |  |  | Earth | Illustrative |
| ZORKIY-2M-VPE · 67252 | 2025-12-28 |  |  | Earth | Illustrative |
| ZORKY-2M 7 · 67268 | 2025-12-28 |  |  | Earth | Illustrative |
| ZY-1 02D · 44528 | 2019-09-12 |  |  | Earth | ✓ shared |
| ZY-1 02E · 50465 | 2021-12-26 |  |  | Earth | ✓ shared |

### Sources and scope

The three [Starlink V3 launch groups](https://space.skyrocket.de/doc_sdat/starlink-v3.htm) use [CelesTrak supplemental elements](https://celestrak.org/NORAD/elements/supplemental/) derived from SpaceX ephemerides. The 24 December 2026 snapshot has 52 six-digit NORAD IDs and 24 temporary SupGP identifiers for Group 31-3. Search for “Starlink V3” to find all 76 spacecraft by launch group. The viewer uses the bundled snapshot offline and keeps the selected spacecraft in view when a refresh replaces its temporary ID with a NORAD number. For Group 31-3, choose **Watch selected release** in Mission control to see a specific deployment. The [published flight timeline](https://www.spacex.com/launches/starship-flight-16/) sets the deployment window. Individual release times, order, early trajectories and hardware dimensions are estimates. Suborbital test payloads are excluded.

Launch dates and status use [CelesTrak SATCAT](https://celestrak.org/pub/satcat.csv), consulted 22 December 2026, matched by NORAD ID and checked against each bundled launch designator. See the [field definitions](https://celestrak.org/satcat/satcat-format.php). Historical launch dates in the proposed backlog use the same catalogue or the linked mission records. Replays use the [simulator’s mission definitions](src/spacecraft/missions.js).

The planetary and lunar orbiter views are illustrative. See NASA’s [Mars Odyssey](https://science.nasa.gov/mission/odyssey/), [MAVEN](https://science.nasa.gov/mission/maven/), [Juno](https://science.nasa.gov/mission/juno/), [Cassini](https://science.nasa.gov/mission/Cassini/) and [LRO](https://science.nasa.gov/mission/lro/) records and ESA’s [Trace Gas Orbiter](https://www.esa.int/missions/about-us/directorates/human-and-robotic-exploration/mars/exomars/trace-gas-orbiter) for mission context.
