# SolSim roadmap

[Back to SolSim](README.md) · [Features](#features) · [Missions](#missions) · [Test Flights, Inner Atmospheric, Failed, and Scrubbed Missions](#test-flights-inner-atmospheric-failed-and-scrubbed-missions) · [Satellites](#satellites)

## Features

### Exploration

| Feature | Description | Priority |
| --- | --- | --- |
| First-person spacecraft views | Look through the ISS Cupola, Apollo command module windows or spacecraft-mounted cameras. Let users look around and return to the exterior view. | Medium |
| Launch site exploration | Move freely between launch site viewpoints, inspect pad hardware at ground level and watch liftoff from a spot you choose. | Medium |
| Space debris toggle | Show or hide tracked debris and spent rocket stages. Filter by object type, altitude and size where data is available. | Medium |
| Satellite constellation explorer | Select a constellation to explore its orbital shells, coverage and inter-satellite links. Label estimated coverage and communication delays. | Medium |

### Missions and cameras

| Feature | Description | Priority |
| --- | --- | --- |
| Multi-camera mission view | Show synchronised feeds side by side. Follow the booster and upper stage through separation, add a ground camera and expand any feed to fill the view. | Medium |
| Mission telemetry graphs | Extend Sputnik 1’s altitude profile to all replays. Plot speed, acceleration, engine activity and estimated fuel alongside altitude. Select a point to seek all cameras to that moment. | Medium |
| Dynamic atmospheric re-entry | Vary plasma, heating, turbulence and the wake with vehicle speed, atmospheric density and attitude. | Medium |
| Cinematic mode | Add smooth transitions between automatic shots. Hide playback controls and let viewers keep the mission clock and engine indicators on screen. | Medium |
| Camera path editor | Start with a simple workflow. Save a start view and an end view, choose a duration and preview the flight. Offer presets for common moves, with optional keyframes, easing and focus controls for more complex paths. | Medium |
| Photo mode | Pause the simulation, frame a shot, adjust exposure, field of view, bloom and depth of field, then capture a high-resolution image with optional overlays. | Medium |

### Earth, space weather and graphics

| Feature | Description | Priority |
| --- | --- | --- |
| Day and night terminator | Toggle the daylight boundary and twilight bands on planetary globes and ground-track maps. Mark sunrise and sunset along a spacecraft’s path. | Medium |
| Historical Earth | Extend the 1957 reconstruction of Tyuratam and the Aral Sea to other places and dates. Add archived weather, show source dates in the view and flag gaps filled with modern imagery or estimates. | Medium |
| Live space weather for auroras | Use current solar and geomagnetic observations to drive the intensity and extent of Earth’s auroras. Show the observation time and indicate when the simulator falls back to illustrative activity. | Medium |
| Adaptive graphics quality | Let users set a target frame rate. Gradually adjust 3D resolution and expensive effects as rendering load changes, keeping the interface sharp and preserving manual settings. | Medium |

### Settings and search

| Feature | Description | Priority |
| --- | --- | --- |
| Settings search and submenus | Search settings by name or keyword and jump straight to the matching control. Group related options into collapsible submenus and keep **Low quality** at the top for quick access. | Medium |
| Search action tooltips | Extend the **Focus** hints to **Go to** and **Zoom to** in search results. Explain the difference between changing subjects and moving in for a close-up on hover and keyboard focus. | Medium |
| Recent searches and selections | Show recent queries and clicked results when Search opens. Keep a short history in a first-party cookie with controls to clear or disable it. Avoid accounts, tracking identifiers and server-side history storage. | Medium |

## Missions

| Program | Mission | Launch | Implemented | Full mission | HQ Models | Guided Mission |
| --- | --- | --- | :---: | :---: | :---: | :---: |
| Sputnik | [Sputnik 1](docs/missions.md#sputnik-1) · first artificial satellite | 1957-10-04 | ✓ | ✓ | ✓ | ✓ |
| Apollo | Apollo 11 | 1969-07-16 | ✓ | ✓ | ✓ | ✓ |
| Starlink | Starlink 6-2 | 2023-04-19 | ✓ | ✓ | | ✓ |
| Starlink | [Starlink Group 31-3](https://www.spacex.com/launches/starship-flight-16/) · Starship Flight 16 | 2026-12-21 | ✓ | ✓ | ✓ | ✓ |
| CLPS | Griffin-1 · predicted | 2027-01-06 | ✓ | ✓ | ✓ | ✓ |
| Apollo | **[Apollo 13](https://www.nasa.gov/mission/apollo-13/)** · lunar flyby and emergency return | 1970-04-11 | | | | |
| Vostok | **[Vostok 1](https://science.nasa.gov/resource/yuri-gagarin-first-human-in-space/)** · first human spaceflight, by Yuri Gagarin | 1961-04-12 | | | | |
| Space Shuttle | **[STS-1](https://www.nasa.gov/mission/sts-1/)** · first Space Shuttle flight | 1981-04-12 | | | | |
| Apollo | **[Apollo 8](https://www.nasa.gov/mission/apollo-8/)** · first crewed lunar orbit | 1968-12-21 | | | | |
| Voyager | **[Voyager 1](https://science.nasa.gov/mission/voyager/voyager-1/)** · Jupiter and Saturn flybys, then the crossing into interstellar space | 1977-09-05 | | | | |
| Mars exploration | **[Mars 2020](https://science.nasa.gov/mission/mars-2020-perseverance/)** · Perseverance’s landing and Ingenuity’s first flight on Mars | 2020-07-30 | | | | |
| Apollo | **[Apollo 17](https://www.nasa.gov/missions/apollo/apollo-17-mission-details/)** · lunar rover traverses in the Taurus–Littrow valley | 1972-12-07 | | | | |
| Voskhod | **[Voskhod 2](https://www.nasa.gov/humans-in-space/space-station-20th-spacewalking-history/)** · first spacewalk, by Alexei Leonov | 1965-03-18 | | | | |
| Saturn exploration | **[Cassini–Huygens](https://science.nasa.gov/mission/cassini-huygens/)** · Saturn orbit and Huygens’ descent to Titan | 1997-10-15 | | | | |
| Vostok | **[Vostok 6](https://starchild.gsfc.nasa.gov/docs/StarChild/whos_who_level2/tereshkova.html)** · Valentina Tereshkova, first woman in space | 1963-06-16 | | | | |
| Space Shuttle | **[STS-31](https://www.nasa.gov/mission/sts-31/)** · Hubble deployment from Discovery | 1990-04-24 | | | | |
| Comet exploration | **[Rosetta](https://www.esa.int/missions/about-us/directorates/science/rosetta/rosetta)** · Philae’s landing on comet 67P | 2004-03-02 | | | | |
| Crew Dragon | **[Demo-2](https://www.nasa.gov/news-release/nasa-astronauts-launch-from-america-in-historic-test-flight-of-spacex-crew-dragon/)** · first crewed Dragon flight to the ISS | 2020-05-30 | | | | |
| Viking | **[Viking 1](https://science.nasa.gov/mission/viking-1/)** · landing and surface experiments on Mars | 1975-08-20 | | | | |
| Apollo–Soyuz | **[Apollo test flight](https://www.nasa.gov/apollo-soyuz-test-project/)** · docking with Soyuz 19 | 1975-07-15 | | | | |
| Chang’e | **[Chang’e 4](https://science.nasa.gov/resource/first-look-change-4/)** · first soft landing on the Moon’s far side | 2018-12-07 | | | | |
| Planetary defence | **[DART](https://science.nasa.gov/mission/dart/)** · impact that changed the orbit of Dimorphos | 2021-11-24 | | | | |
| Chandrayaan | **[Chandrayaan-3](https://www.isro.gov.in/ISRO_EN/Release_of_Chandrayaan-3_science_data_to_the_Scientific_Community.html)** · Vikram and Pragyan near the lunar south pole | 2023-07-14 | | | | |
| Artemis | **[Artemis I](https://www.nasa.gov/mission/artemis-i/)** · Orion’s uncrewed trip around the Moon and back | 2022-11-16 | | | | |
| Sputnik | **[Sputnik 2](https://www.nasa.gov/history/60-years-ago-the-first-animal-in-orbit/)** · Laika, the first animal to orbit Earth | 1957-11-03 | | | | |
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
| Ranger | Ranger 7 · *suggestion* | 1964-07-28 | | | | |
| Voskhod | Voskhod 1 · *suggestion* | 1964-10-12 | | | | |
| Mariner | Mariner 4 · *suggestion* | 1964-11-28 | | | | |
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
| Apollo–Soyuz | Soyuz 19 · *suggestion* | 1975-07-15 | | | | |
| Viking | Viking 2 · *suggestion* | 1975-09-09 | | | | |
| Luna | Luna 24 · *suggestion* | 1976-08-09 | | | | |
| Voyager | Voyager 2 · *suggestion* | 1977-08-20 | | | | |
| Salyut | Salyut 6 · *suggestion* | 1977-09-29 | | | | |
| Venera | Venera 13 · *suggestion* | 1981-10-30 | | | | |
| Venera | Venera 14 · *suggestion* | 1981-11-04 | | | | |
| Salyut | Salyut 7 · *suggestion* | 1982-04-19 | | | | |
| Space Shuttle | STS-7 · *suggestion* | 1983-06-18 | | | | |
| Mir | Mir core module · *suggestion* | 1986-02-19 | | | | |
| Venus exploration | Magellan · *suggestion* | 1989-05-04 | | | | |
| Jupiter exploration | Galileo · *suggestion* | 1989-10-18 | | | | |
| Mars exploration | Mars Observer · *suggestion* | 1992-09-25 | | | | |
| Space Shuttle | STS-61 · Hubble servicing · *suggestion* | 1993-12-02 | | | | |
| Space Shuttle | STS-71 · Mir docking · *suggestion* | 1995-06-27 | | | | |
| Mars exploration | Mars Global Surveyor · *suggestion* | 1996-11-07 | | | | |
| Mars exploration | Mars Pathfinder · Sojourner · *suggestion* | 1996-12-04 | | | | |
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
| Crew Dragon | Demo-1 · *suggestion* | 2019-03-02 | | | | |
| Chandrayaan | Chandrayaan-2 · *suggestion* | 2019-07-22 | | | | |
| Heliophysics | Solar Orbiter · *suggestion* | 2020-02-10 | | | | |
| Mars exploration | Hope · Al-Amal · *suggestion* | 2020-07-19 | | | | |
| Mars exploration | Tianwen-1 · Zhurong · *suggestion* | 2020-07-23 | | | | |
| Crew Dragon | Crew-1 · *suggestion* | 2020-11-16 | | | | |
| Earth observation | Sentinel-6 Michael Freilich · *suggestion* | 2020-11-21 | | | | |
| Chang’e | Chang’e 5 · *suggestion* | 2020-11-23 | | | | |
| Tiangong | Tianhe · *suggestion* | 2021-04-29 | | | | |
| Shenzhou | Shenzhou 12 · *suggestion* | 2021-06-17 | | | | |
| Crew Dragon | Inspiration4 · *suggestion* | 2021-09-16 | | | | |
| Earth observation | Landsat 9 · *suggestion* | 2021-09-27 | | | | |
| Discovery | Lucy · *suggestion* | 2021-10-16 | | | | |
| Space astronomy | James Webb Space Telescope · *suggestion* | 2021-12-25 | | | | |
| Lunar exploration | CAPSTONE · *suggestion* | 2022-06-28 | | | | |
| Jupiter exploration | Juice · *suggestion* | 2023-04-14 | | | | |
| Space astronomy | Euclid · *suggestion* | 2023-07-01 | | | | |
| Lunar exploration | SLIM · *suggestion* | 2023-09-06 | | | | |
| Discovery | Psyche · *suggestion* | 2023-10-13 | | | | |
| CLPS | IM-1 · Odysseus · *suggestion* | 2024-02-15 | | | | |
| Chang’e | Chang’e 6 · *suggestion* | 2024-05-03 | | | | |
| Planetary defence | Hera · *suggestion* | 2024-10-07 | | | | |
| Jupiter exploration | Europa Clipper · *suggestion* | 2024-10-14 | | | | |
| CLPS | Blue Ghost Mission 1 · *suggestion* | 2025-01-15 | | | | |
| Artemis | Artemis II · *suggestion* | 2026-04-01 | | | | |

### Live engine indicators

All five playable missions use the same firing sequence for the [engine indicators](src/ui/engine-display.js) and the 3D exhausts. White dots show firing engines and grey dots show idle ones. Pause, scrub or rewind to inspect a burn. The bars show throttle and estimated fuel remaining. Press `B` for the flight gimbal. After dragging the camera, choose **Resume auto** to rejoin the automatic shots at the current mission time.

- **Sputnik 1** shows 16 main chambers on the four side boosters and four on the core. The boosters’ steering chambers shut down at T+116.38 s. The booster main engines receive the cutoff command at T+117.005 s, about half a second before the upper joints release.
- **Apollo 11** follows the three Saturn V stages, then shows Columbia and Eagle’s main engines and modelled attitude thrusters. Try powered descent to watch Eagle’s descent engine fire.
- **Griffin-1** shows all three Falcon Heavy cores separately. After the side boosters separate, the display follows the centre core, upper stage and seven lander engines.

### Sputnik 1 replay

Follow the [20 guided chapters](docs/missions.md#sputnik-1) from Tyuratam to re-entry, or choose among 13 camera angles as the flight progresses. Look down at Site 1 during liftoff, pause **Korolev cross** at T+118.7 s to see the uneven booster departure, then watch PS-1 separate at T+314.5 s. The [historical audit](docs/sputnik-history.md) distinguishes recorded times from reconstructed motion.

Open **Ground track → Range log** to compare the climb with 17 optical positions and 16 speed readings. In orbit, **Radio log** compares 52 crossings of 40° N. The largest timing errors are 0.848 s for the 27 northbound crossings used in the phase fit and 2.400 s for the 25 southbound crossings held out of that fit. See the [tracking checks and limits](docs/sputnik-orbit.md#checks-and-limits).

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

## Test Flights, Inner Atmospheric, Failed, and Scrubbed Missions

The Launch column shows the flight or event date, including scrubbed attempts and cancellations.

| Flight or programme | Launch | Implemented | Full Mission | HQ Models | Guided Mission | Type | Milestone or outcome |
| --- | --- | :---: | :---: | :---: | :---: | --- | --- |
| **[Wright Flyer](https://www.nps.gov/articles/firstflight.htm)** | 1903-12-17 | | | | | Flight test | The Wright brothers made the first sustained, controlled, powered aeroplane flights |
| **[Starship SN15](https://www.spacex.com/launches/starship-sn15-flight-test)** | 2021-05-05 | | | | | Landing test | First successful high-altitude Starship flight from launch through landing at Boca Chica |
| **[Montgolfier balloon over Paris](https://www.guinnessworldrecords.com/world-records/385167-first-free-manned-balloon-flight)** | 1783-11-21 | | | | | Balloon | Jean-François Pilâtre de Rozier and the Marquis d’Arlandes made the first untethered human flight |
| **[Bell X-1 · sound barrier](https://www.nasa.gov/aeronautics/first-generation-x-1/)** | 1947-10-14 | | | | | Record | Chuck Yeager reached Mach 1.06 at 43,000 feet in the first confirmed supersonic flight |
| **[Blériot XI](https://www.rafmuseum.org.uk/blog/louis-bl-riot-and-the-first-channel-crossing/)** | 1909-07-25 | | | | | Crossing | Louis Blériot made the first aeroplane crossing of the English Channel, landing at Dover |
| **[Goddard’s first liquid-fuelled rocket](https://www.nasa.gov/history/95-years-ago-goddards-first-liquid-fueled-rocket/)** | 1926-03-16 | | | | | Rocket test | Robert Goddard’s rocket flew for 2.5 seconds and landed in a cabbage field in Auburn, Massachusetts |
| **[SR-71 Blackbird · speed record](https://www.af.mil/News/Article-Display/Article/909026/sr-71-pilots-crew-relive-absolute-speed-record/)** | 1976-07-28 | | | | | Record | Eldon Joersz and George Morgan averaged 2,193 mph on the record course |
| **[Alcock and Brown’s Vickers Vimy](https://blog.sciencemuseum.org.uk/the-first-non-stop-transatlantic-flight/)** | 1919-06-14 | | | | | Crossing | First non-stop flight across the Atlantic, from Newfoundland to Ireland |
| **[X-15 · Flight 91](https://www.nasa.gov/reference/x-15/)** | 1963-08-22 | | | | | Suborbital | Joe Walker set the programme’s altitude record at 354,200 feet, about 108 km |
| **[Vanguard TV-3](https://www.nasa.gov/history/sputnik/chronology.html)** | 1957-12-06 | | | | | Launch failure | The US satellite launcher rose briefly and exploded on the pad |
| **[Spirit of St. Louis](https://www.guinnessworldrecords.com/world-records/first-solo-transatlantic-flight)** | 1927-05-20 | | | | | Crossing | Charles Lindbergh made the first solo non-stop flight across the Atlantic, from New York to Paris |
| **[V-1 · ground launch](https://www.si.edu/object/nasm_A19720633000)** | 1942-12-24 | | | | | Flight test | First ground launch of the Fieseler Fi 103 flying bomb at Peenemünde-West |
| **[Enterprise · free flight 1](https://www.nasa.gov/wp-content/uploads/static/history/SP-4012/vol3/table2.56.htm)** | 1977-08-12 | | | | | Glide test | Fred Haise and Gordon Fullerton glided to touchdown after release from the Boeing 747 carrier |
| **[N1 5L](https://www.nasa.gov/history/50-years-ago-national-goal-nears-fulfillment/)** | 1969-07-03 | | | | | Launch failure | The second Soviet Moon rocket fell back onto its launch pad at Baikonur |
| **[New Shepard NS-2](https://www.blueorigin.com/missions/ns-2)** | 2015-11-23 | | | | | Suborbital | The booster returned from above 100 km to land upright in West Texas |
| **[A-12 OXCART · Black Shield](https://www.cia.gov/stories/story/oxcart-vs-blackbird-do-you-know-the-difference/)** | 1967-05-31 | | | | | Reconnaissance | Mele Vojvodich left Okinawa in heavy rain for the first A-12 mission over North Vietnam |
| **[Soyuz T-10-1](https://ntrs.nasa.gov/api/citations/20200004673/downloads/20200004673.pdf#page=10)** | 1983-09-26 | | | | | Pad abort | The escape tower pulled two cosmonauts clear of a burning rocket |
| **[Artemis I · first attempt](https://www.nasa.gov/blogs/missions/2022/08/29/launch-attempt-scrubbed/)** | 2022-08-29 | | | | | Scrub | Teams could not confirm that all four main engines had cooled sufficiently |
| **[Apollo 18 and 19](https://www.nasa.gov/history/50-years-ago-preparations-for-apollo-14-15-and-16/)** | 1970-09-02 | | | | | Cancelled mission | NASA cut the original flights 15 and 19, then renumbered 16–18 as 15–17 |
| **[X-20 Dyna-Soar](https://www.nro.gov/Portals/65/documents/foia/declass/mol/6.pdf#page=1)** | 1963-12-10 | | | | | Cancelled programme | The US Air Force switched from a piloted space glider to an orbiting laboratory |
| [Gusmão’s model balloon](https://www.gov.br/esg/pt-br/composicao/divisao-de-memoria-institucional-e-biblioteca-dmib/copy_of_memoria-institucional/patronos-do-caepe-ate-2024.pdf#page=19) | 1709-08-08 | | | | | Balloon | Gusmão demonstrated a small paper balloon before the Portuguese court in Lisbon |
| [Montgolfier No. 4](https://www.fai.org/sites/default/files/documents/rpt_f_first_flights.pdf#page=1) | 1783-06-04 | | | | | Balloon | The Montgolfier brothers launched an uncrewed hot-air balloon in Annonay |
| [Charlière No. 1](https://www.fai.org/sites/default/files/documents/rpt_f_first_flights.pdf#page=1) | 1783-08-27 | | | | | Balloon | An uncrewed hydrogen balloon drifted from Paris to Gonesse |
| [Le Réveillon](https://en.chateauversailles.fr/discover/history/key-dates/first-hot-air-balloon-flight) | 1783-09-19 | | | | | Balloon | A sheep, a duck and a cockerel flew from Versailles |
| [Tethered ascent in Paris](https://www.guinnessworldrecords.com/world-records/first-manned-flight) | 1783-10-15 | | | | | Balloon | A Montgolfier balloon lifted a person above Réveillon’s workshop |
| [Charlière No. 2](https://library.si.edu/exhibition/fantastic-worlds/age-of-the-aeronaut) | 1783-12-01 | | | | | Balloon | Jacques Charles and Nicolas-Louis Robert made the first crewed hydrogen balloon flight |
| [Le Gustave](https://www.guinnessworldrecords.com/world-records/381512-first-female-passenger-in-a-balloon) | 1784-06-04 | | | | | Balloon | Élisabeth Thible became the first woman to fly in a free balloon over Lyon |
| [La Caroline](https://www.fai.org/sites/default/files/documents/rpt_f_first_flights.pdf#page=2) | 1784-07-15 | | | | | Balloon | An elongated balloon tested steering between Saint-Cloud and Meudon |
| [Blanchard and Jeffries](https://www.bbml.org.uk/the-collection/collection-item/the-first-channel-crossing-by-air-1785/) | 1785-01-07 | | | | | Crossing | First English Channel crossing by air, from Dover to France in a hydrogen balloon |
| [Rozier’s hybrid balloon](https://www.fai.org/sites/default/files/documents/rpt_f_first_flights.pdf#page=3) | 1785-06-15 | | | | | Failed crossing | Pilâtre de Rozier and Pierre Romain died attempting the Channel crossing from France |
| [Blanchard’s Philadelphia ascent](https://www.faa.gov/blog/clearedfortakeoff/first-flight-america) | 1793-01-09 | | | | | Balloon | Jean-Pierre Blanchard made the first crewed balloon flight in the United States |
| [Garnerin’s descent](https://www.guinnessworldrecords.com/world-records/381515-first-parachute-jump-from-a-balloon) | 1797-10-22 | | | | | Parachute | André-Jacques Garnerin made a parachute descent from a balloon over Paris |
| [Giffard dirigible](https://www.fai.org/sites/default/files/documents/rpt_f_first_flights.pdf#page=5) | 1852-09-24 | | | | | Airship | Henri Giffard flew his steam-powered airship from Paris towards Trappes |
| [Enterprise](https://siarchives.si.edu/blog/civil-war-reconnaissance-takes-flight) | 1861-06-18 | | | | | Balloon | Thaddeus Lowe demonstrated aerial reconnaissance above Washington, DC |
| [Mammoth](https://www.metoffice.gov.uk/research/library-and-archive/archive-hidden-treasures/james-glaisher) | 1862-09-05 | | | | | Balloon | James Glaisher lost consciousness at altitude and Henry Coxwell brought the balloon down |
| [Le Neptune](https://www.fai.org/sites/default/files/documents/rpt_f_first_flights.pdf#page=6) | 1870-09-23 | | | | | Balloon | Claude-Jules Duruof carried mail out of besieged Paris |
| [La France](https://www.museeairespace.fr/aller-plus-haut/collections/nacelle-du-dirigeable-la-france/) | 1884-08-09 | | | | | Airship | Renard and Krebs brought their electric airship back to its starting point at Chalais-Meudon |
| [Langley Aerodrome No. 5](https://www.si.edu/object/langley-aerodrome-number-5%3Anasm_A19050001000) | 1896-05-06 | | | | | Flight test | Langley’s steam-powered model flew without a pilot and landed on water |
| [Otto Lilienthal’s final glide](https://www.deutsches-museum.de/en/flugwerft-schleissheim/exhibition/early-aviation/lilienthal-gleiter) | 1896-08-09 | | | | | Glider | The German gliding pioneer suffered fatal injuries during a test flight |
| [Zeppelin LZ 1](https://blog.nationalmuseum.ch/en/2020/07/zeppelin-flight/) | 1900-07-02 | | | | | Airship | Count Zeppelin’s first rigid airship lifted off over Lake Constance |
| [Wright glider at Kitty Hawk](https://www.wright-brothers.org/Information_Desk/Help_with_Homework/Help_with_Homework_Intro/Timeline%201899-1905.pdf#page=3) | 1900-10-22 | | | | | Glider | Wilbur Wright made short piloted glides over the dunes |
| [Langley quarter-scale Aerodrome](https://www.si.edu/object/langley-quarter-scale-aerodrome%3Anasm_A19050003000) | 1901-06-18 | | | | | Flight test | Two flights tested a miniature petrol-powered version of Langley’s aircraft |
| [Santos-Dumont No. 6](https://www.fai.org/page/fai-individual-discipline-awards) | 1901-10-19 | | | | | Airship | Alberto Santos-Dumont rounded the Eiffel Tower to win the Deutsch prize |
| [Great Aerodrome, first attempt](https://sirismm.si.edu/EADpdfs/NASM.XXXX.0494.pdf#page=11) | 1903-10-07 | | | | | Failed test | Charles Manly and Langley’s full-size machine fell into the Potomac on launch |
| [Great Aerodrome, second attempt](https://sirismm.si.edu/EADpdfs/NASM.XXXX.0494.pdf#page=11) | 1903-12-08 | | | | | Failed test | The rebuilt aircraft broke apart on its second catapult launch |
| [Wright Flyer II](https://www.loc.gov/collections/wilbur-and-orville-wright-papers/articles-and-essays/the-wilbur-and-orville-wright-timeline-1846-to-1948/1901-to-1910/) | 1904-09-20 | | | | | Flight test | Wilbur Wright flew a complete circle over Huffman Prairie |
| [Wright Flyer III](https://www.nps.gov/daav/learn/historyculture/huffman-prairie-flying-field.htm) | 1905-10-05 | | | | | Flight test | Wilbur Wright covered more than 24 miles in circuits over Huffman Prairie |
| [Santos-Dumont 14-bis](https://www.gov.br/cbpf/pt-br/divulgacao-cientifica/livros/santosdumont.pdf#page=15) | 1906-10-23 | | | | | Flight test | A 60 m flight at Bagatelle in Paris won the Archdeacon prize |
| [14-bis distance trials](https://www.gov.br/cbpf/pt-br/divulgacao-cientifica/livros/santosdumont.pdf#page=12) | 1906-11-12 | | | | | Record | Santos-Dumont flew 220 m in 21 seconds at Bagatelle |
| [Farman’s closed circuit](https://fai.org/sites/default/files/documents/cia-hof-santos-dumont-alberto.pdf#page=18) | 1908-01-13 | | | | | Record | Henri Farman flew a 1 km circuit in France |
| [Silver Dart](https://parks.canada.ca/culture/designation/evenement-event/premier-vol-first-flying) | 1909-02-23 | | | | | Flight test | Canada’s first powered aeroplane flight took off from the ice of Baddeck Bay |
| [London to Manchester](https://www.rafmuseum.org.uk/documents/ALD-London/London%20to%20Manchester%20air%20race%20part%20two%20FINAL%20-%20Louis.pdf#page=1) | 1910-04-27 | | | | | Air race | Louis Paulhan beat Claude Grahame-White in a Farman biplane |
| [The Wright brothers together](https://www.nps.gov/articles/timeline-of-aviation-history-in-our-national-parks.htm) | 1910-05-25 | | | | | Flight test | Orville and Wilbur shared an aeroplane for the only time |
| [Chávez’s Alpine flight](https://www.swissinfo.ch/eng/sci-tech/village-recalls-record-flight-on-flimsy-wings/28407836) | 1910-09-23 | | | | | Crossing | Jorge Chávez crossed the Alps by aeroplane but crashed on landing in Italy |
| [Dayton to Columbus](https://www.ohiohistory.org/ohio-aviation-firsts-first-air-cargo-shipment/) | 1910-11-07 | | | | | Cargo | A Wright aeroplane carried silk from Dayton to Columbus, Ohio |
| [Allahabad air post](https://www.guinnessworldrecords.com/world-records/106718-first-airmail-flight) | 1911-02-18 | | | | | Airmail | Henri Pequet carried official airmail from Allahabad to Naini in India |
| [Vin Fiz](https://sirismm.si.edu/EADpdfs/NASM.2007.0002.pdf#page=3) | 1911-09-17 | | | | | Crossing | Calbraith Rodgers set out from New York to cross the United States by aeroplane |
| [Harriet Quimby’s Blériot](https://www.faa.gov/sites/faa.gov/files/about/history/pioneers/Harriet_Quimby.pdf#page=2) | 1912-04-16 | | | | | Crossing | Quimby became the first woman to pilot an aeroplane across the English Channel |
| [Garros’s Morane-Saulnier](https://www.fai.org/news/centenary-first-flight-across-mediterranean-sea-roland-garros) | 1913-09-23 | | | | | Crossing | First non-stop Mediterranean flight, from Fréjus to Bizerte |
| [St Petersburg–Tampa Airboat Line](https://www.iata.org/en/about/history/force-for-good/flying-100-years) | 1914-01-01 | | | | | Airliner | A scheduled passenger service opened across Tampa Bay in Florida |
| [Eduardo Newbery](https://www.argentina.gob.ar/node/417875) | 1916-06-24 | | | | | Balloon | Bradley and Zuloaga flew over the Andes from Santiago to near Uspallata |
| [Curtiss NC-4](https://www.guinnessworldrecords.com/world-records/first-transatlantic-flight) | 1919-05-08 | | | | | Crossing | First flight across the Atlantic, in stages from New York via Newfoundland and the Azores |
| [R34](https://www.nms.ac.uk/discover-catalogue/stowaways-and-cats-the-first-transatlantic-flight-from-britain-to-the-united-states) | 1919-07-02 | | | | | Airship | The airship crossed the Atlantic westbound from Scotland to Long Island |
| [Vickers Vimy G-EAOU](https://www.nfsa.gov.au/collection/item/ross-smith-flight-london-australia-london-take) | 1919-11-12 | | | | | Crossing | Ross and Keith Smith and their crew flew from England to Australia in stages |
| [Lisbon to Rio de Janeiro](https://cultura.marinha.pt/en/museumarinha_web/exposicoes_web/pavilhao-galeotas/Pages/aviacao-naval-travessia-aerea-atlantico.aspx) | 1922-03-30 | | | | | Crossing | Coutinho and Cabral used three seaplanes to complete the first South Atlantic air crossing |
| [Bessie Coleman at Curtiss Field](https://womenshistory.si.edu/blog/pilot-bessie-coleman-lands-newest-quarter) | 1922-09-03 | | | | | Air display | Coleman made her US air show debut on Long Island |
| [Douglas World Cruisers](https://www.guinnessworldrecords.com/world-records/first-circumnavigation-by-aircraft) | 1924-04-06 | | | | | Circumnavigation | Two Douglas seaplanes completed the first flight around the world in stages from Seattle |
| [Norge](https://www.visitsvalbard.com/en/about-svalbard/history-and-culture/historical-expeditions) | 1926-05-11 | | | | | Airship | The airship left Ny-Ålesund for Alaska and passed over the North Pole the next day |
| [Junkers W 33 Bremen](https://www.askaboutireland.ie/reading-room/environment-geography/transport/the-flight-of-the-bremen/) | 1928-04-12 | | | | | Crossing | First non-stop westbound Atlantic crossing by aeroplane, from Ireland to Greenly Island |
| [Southern Cross](https://www.awm.gov.au/visit/exhibitions/fiftyaustralians/28) | 1928-05-31 | | | | | Crossing | Charles Kingsford Smith’s crew crossed the Pacific from California to Australia in stages |
| [Lippisch Ente](https://www.nasa.gov/history/95-years-ago-first-human-rocket-powered-aircraft-flight/) | 1928-06-11 | | | | | Flight test | Fritz Stamer made the first piloted flight in a rocket-powered aircraft |
| [Friendship](https://www.si.edu/object/nasm_A19640152000) | 1928-06-17 | | | | | Crossing | Amelia Earhart crossed the Atlantic as a passenger from Newfoundland to Wales |
| [Cierva C.8L-II](https://vertipedia.vtol.org/milestones/getMilestone/milestoneID/43) | 1928-09-18 | | | | | Rotorcraft | An autogyro made the first rotorcraft crossing of the English Channel |
| [Graf Zeppelin](https://www.fai.org/sites/default/files/documents/rpt_r_round_the_world.pdf#page=1) | 1929-08-07 | | | | | Airship | The airship set off from Lakehurst on a round-the-world flight |
| [Opel RAK.1](https://www.nasa.gov/history/95-years-ago-first-human-rocket-powered-aircraft-flight/) | 1929-09-30 | | | | | Flight test | Fritz von Opel demonstrated a rocket plane in public and landed hard after 75 seconds |
| [Floyd Bennett](https://www.faa.gov/sites/faa.gov/files/about/history/people/Ford_Trimotor.pdf#page=2) | 1929-11-28 | | | | | Polar flight | Richard Byrd and his crew flew a Ford Trimotor over the South Pole |
| [Amy Johnson’s Jason](https://blog.sciencemuseum.org.uk/wonderful-miss-johnson/) | 1930-05-05 | | | | | Crossing | Johnson became the first woman to fly solo from England to Australia |
| [Piccard and Kipfer](https://www.fai.org/news/fai-celebrates-90th-anniversary-auguste-piccard-breaking-stratospheric-barrier) | 1931-05-27 | | | | | Balloon | A sealed gondola carried the two balloonists into the stratosphere from Augsburg |
| [Winnie Mae with Harold Gatty](https://www.si.edu/object/nasm_A19360030000) | 1931-06-23 | | | | | Circumnavigation | Wiley Post and his navigator flew around the world in under nine days |
| [Miss Veedol](https://www.thisdayinaviation.com/3-5-october-1931/) | 1931-10-04 | | | | | Crossing | First non-stop Pacific flight, from Japan to Washington state with a belly landing |
| [Earhart’s Lockheed Vega 5B](https://www.guinnessworldrecords.com/world-records/first-flight-across-the-atlantic-solo-female-) | 1932-05-20 | | | | | Crossing | First solo non-stop Atlantic flight by a woman, from Newfoundland to Northern Ireland |
| [Piccard and Cosyns](https://www.fai.org/news/fai-celebrates-90th-anniversary-auguste-piccard-breaking-stratospheric-barrier) | 1932-08-18 | | | | | Balloon | A second stratospheric ascent broke Piccard’s own altitude record |
| [Earhart’s US crossing](https://www.si.edu/object/nasm_A19670093000) | 1932-08-24 | | | | | Crossing | Earhart flew solo non-stop from Los Angeles to Newark |
| [Boeing 247](https://www.boeing.com/content/dam/boeing/v2/company/history/pdf/Boeing_Products.pdf#page=39) | 1933-02-08 | | | | | Airliner | First flight of Boeing’s all-metal twin-engine airliner |
| [Houston–Mount Everest expedition](https://www.guinnessworldrecords.com/world-records/first-flight-over-everest) | 1933-04-03 | | | | | Record | Two open-cockpit biplanes made the first flights over Everest |
| [Winnie Mae solo](https://timeandnavigation.si.edu/navigating-air/early-air-navigators/two-men-in-a-hurry/winnie-mae) | 1933-07-15 | | | | | Circumnavigation | Wiley Post left New York on the first solo flight around the world |
| [MacRobertson Trophy](https://guides.slv.vic.gov.au/velvet/macrobertson) | 1934-10-20 | | | | | Air race | Scott and Campbell Black won the England–Melbourne race in a DH.88 Comet |
| [Earhart’s Pacific flight](https://www.guinnessworldrecords.com/world-records/first-flight-from-hawaii-to-north-america) | 1935-01-11 | | | | | Crossing | Amelia Earhart flew solo from Honolulu to Oakland without stopping |
| [Douglas Sleeper Transport](https://www.si.edu/object/nasm_A19530075000) | 1935-12-17 | | | | | Airliner | The sleeper version of the DC-3 made its maiden flight |
| [Supermarine Spitfire](https://www.rafmuseum.org.uk/blog/the-first-flight-of-the-spitfire/) | 1936-03-05 | | | | | Flight test | Joseph Summers took prototype K5054 on its maiden flight |
| [Beryl Markham’s Vega Gull](https://collections.ingenium.ca/en/id/CAVM-14456/) | 1936-09-04 | | | | | Crossing | Markham flew solo westbound from England and landed in Nova Scotia |
| [Jean Batten’s Percival Gull](https://nzhistory.govt.nz/jean-batten-reaches-auckland-after-epic-solo-flight) | 1936-10-05 | | | | | Crossing | Batten flew solo from England to New Zealand in stages |
| [Hindenburg · final crossing](https://www.airships.net/hindenburg/disaster/) | 1937-05-03 | | | | | Airship | The airship left Frankfurt for Lakehurst, where it caught fire on arrival on 6 May |
| [Earhart’s Lockheed Electra](https://text-message.blogs.archives.gov/2017/07/12/the-japanese-governments-offer-of-assistance-to-help-find-amelia-earhart-july-1937/) | 1937-07-02 | | | | | Lost flight | Amelia Earhart and Fred Noonan disappeared en route from Lae to Howland Island |
| [Yankee Clipper](https://www.panam.org/explorations/first-mail-yankee-clipper) | 1939-05-20 | | | | | Airmail | Pan American opened its transatlantic flying boat mail service |
| [Heinkel He 176](https://www.nasa.gov/history/95-years-ago-first-human-rocket-powered-aircraft-flight/) | 1939-06-20 | | | | | Flight test | First flight of an aircraft powered solely by a liquid-fuel rocket |
| [Heinkel He 178](https://landesmuseum-mv.de/en/exhibit/model-of-a-heinkel-he-178-turbo-jet-aeroplane/) | 1939-08-27 | | | | | Flight test | First turbojet-powered flight at Rostock |
| [Sikorsky VS-300](https://news.lockheedmartin.com/2014-09-12-Igor-Sikorsky-s-VS-300-Helicopter-Transformed-Aviation-75-Years-Ago) | 1939-09-14 | | | | | Rotorcraft | Igor Sikorsky tested his helicopter in a low tethered hover |
| [Gloster E.28/39](https://www.rafmuseum.org.uk/documents/research/RAF-Historical-Society-Journals/Journal-39.pdf#page=20) | 1941-05-15 | | | | | Flight test | Britain’s experimental jet W4041/G made its maiden flight |
| [Messerschmitt Me 262](https://www.nationalmuseum.af.mil/Visit/Museum-Exhibits/Fact-Sheets/Display/Article/196266/messerschmitt-me-262a-schwalbe/) | 1942-07-18 | | | | | Flight test | The Me 262 flew on jet power alone for the first time |
| [Boeing XB-29](https://www.museumofflight.org/exhibits-and-events/aircraft/boeing-b-29-superfortress) | 1942-09-21 | | | | | Flight test | The first Superfortress prototype took off from Boeing Field in Seattle |
| [Bell XP-59A Airacomet](https://www.aftc.af.mil/Portals/55/Documents/Historian/E-Books/Ad%20Inexplorata.pdf#page=69) | 1942-10-01 | | | | | Flight test | America’s first turbojet aircraft lifted off during a taxi test at Rogers Dry Lake |
| [A4 / V-2 at Peenemünde](https://en.wikipedia.org/wiki/MW_18014) | 1942-10-03 | | | | | Rocket test | An early high-altitude test flight over the Baltic Sea |
| [V-1 · glide test](https://scholarworks.indianapolis.iu.edu/bitstreams/489f278a-5cb5-45c3-b855-12332fed69c8/download#page=31) | 1942-10-28 | | | | | Flight test | A Focke-Wulf Fw 200 dropped an unpowered Fieseler Fi 103 prototype |
| [V-1 · air launch](https://www.si.edu/object/nasm_A19720633000) | 1942-12-10 | | | | | Flight test | A Focke-Wulf Fw 200 released the powered Fi 103 at Peenemünde |
| [Lockheed XP-80](https://www.aftc.af.mil/Portals/55/Documents/Historian/E-Books/Ad%20Inexplorata.pdf#page=69) | 1944-01-08 | | | | | Flight test | First flight of the Shooting Star prototype |
| [V-2 MW 18014](https://en.wikipedia.org/wiki/MW_18014) | 1944-06-20 | | | | | Rocket test | Vertical test from Peenemünde to well above 100 km |
| [Bell X-1 · first glide](https://www.nasa.gov/aeronautics/first-generation-x-1/) | 1946-01-19 | | | | | Flight test | Jack Woolams glided to Pinecastle Field after release from a B-29 |
| [White Sands V-2](https://www.nasa.gov/history/75-years-ago-first-launch-of-a-two-stage-rocket/) | 1946-04-16 | | | | | Rocket test | First launch of a captured V-2 at the New Mexico range |
| [V-2 camera flight](https://www.nasa.gov/history/20-years-ago-first-image-of-earth-from-mars-and-other-postcards-of-home/) | 1946-10-24 | | | | | Research | First photographs of Earth from space, taken on 35 mm film |
| [Bell X-1 · first powered flight](https://www.nasa.gov/aeronautics/first-generation-x-1/) | 1946-12-09 | | | | | Flight test | Chalmers Goodlin reached Mach 0.79 in the second aircraft |
| [V-2 fruit fly flight](https://www.nasa.gov/space-science-and-astrobiology-at-ames/interesting-fact-of-the-month-current/interesting-fact-of-the-month-2023/) | 1947-02-20 | | | | | Research | Fruit flies returned alive by parachute after a cosmic radiation experiment |
| [White Sands V-2 deviation](https://www.nasa.gov/history/75-years-ago-first-launch-of-a-two-stage-rocket/) | 1947-05-29 | | | | | Launch failure | A wayward test flight ended near Ciudad Juárez in Mexico |
| [Hughes H-4 Hercules](https://www.evergreenmuseum.org/exhibit/the-spruce-goose/) | 1947-11-02 | | | | | Flight test | The Spruce Goose made its only flight over Long Beach harbour |
| [Bumper 1](https://www.nasa.gov/history/75-years-ago-first-launch-of-a-two-stage-rocket/) | 1948-05-13 | | | | | Rocket test | A V-2 carried an unfilled WAC Corporal to test stage separation |
| [Bumper 2](https://www.nasa.gov/history/75-years-ago-first-launch-of-a-two-stage-rocket/) | 1948-08-19 | | | | | Launch failure | A fuel supply problem cut the booster flight short |
| [Bumper 3](https://www.nasa.gov/history/75-years-ago-first-launch-of-a-two-stage-rocket/) | 1948-09-30 | | | | | Launch failure | The upper stage exploded just before separation |
| [Bumper 4](https://www.nasa.gov/history/75-years-ago-first-launch-of-a-two-stage-rocket/) | 1948-11-01 | | | | | Launch failure | The V-2 tail section broke up during the climb |
| [Bumper 5](https://www.nasa.gov/history/75-years-ago-first-launch-of-a-two-stage-rocket/) | 1949-02-24 | | | | | Rocket test | The WAC Corporal upper stage sent back temperature data from a record 244 miles up |
| [Lucky Lady II](https://www.pope.af.mil/News/Article-Display/Article/242821/historian-highlights-lucky-lady-ii/) | 1949-02-26 | | | | | Circumnavigation | A Boeing B-50 made the first non-stop flight around the world with aerial refuelling |
| [Bumper 6](https://www.nasa.gov/history/75-years-ago-first-launch-of-a-two-stage-rocket/) | 1949-04-21 | | | | | Launch failure | The upper stage stayed attached when the booster cut out early |
| [V-2 · Albert II](https://www.nasa.gov/history/a-brief-history-of-animals-in-space/) | 1949-06-14 | | | | | Research | The rhesus monkey reached space but died on impact |
| [De Havilland Comet](https://www.baesystems.com/heritage/page/de-havilland-dh-106-comet-1-and-2) | 1949-07-27 | | | | | Airliner | First flight of the prototype jet airliner |
| [Bumper 8](https://www.nasa.gov/history/75-years-ago-first-launch-of-a-two-stage-rocket/) | 1950-07-24 | | | | | Rocket test | First rocket launch from Cape Canaveral, ahead of Bumper 7 |
| [Bumper 7](https://www.nasa.gov/history/75-years-ago-first-launch-of-a-two-stage-rocket/) | 1950-07-29 | | | | | Rocket test | Final two-stage Bumper test at Cape Canaveral |
| [Bell X-5 · first flight](https://www3.nasa.gov/specials/armstrong-milestones/) | 1951-06-20 | | | | | Flight test | Debut of the experimental jet with variable wing sweep |
| [Bell X-5 · wing sweep](https://www3.nasa.gov/specials/armstrong-milestones/) | 1951-07-27 | | | | | Flight test | Jean Ziegler changed the angle of the wings in flight for the first time |
| [Aerobee · Yorick](https://www.nasa.gov/history/a-brief-history-of-animals-in-space/) | 1951-09-20 | | | | | Research | Recovery of a monkey and 11 mice after a high-altitude flight |
| [BOAC Comet](https://www.rafmuseum.org.uk/our-collection/supporting-research/archive-exhibitions/comet-enters-service/) | 1952-05-02 | | | | | Airliner | The first commercial jet airliner service left London for Johannesburg |
| [F-86 Sabre · Jacqueline Cochran](https://www.nationalww2museum.org/war/articles/aviation-pioneer-jacqueline-cochran) | 1953-05-18 | | | | | Record | First woman to break the sound barrier |
| [Douglas D-558-II Skyrocket](https://www3.nasa.gov/specials/armstrong-milestones/) | 1953-11-20 | | | | | Record | Scott Crossfield became the first pilot to exceed Mach 2 |
| [Douglas X-3 Stiletto](https://www3.nasa.gov/specials/armstrong-milestones/) | 1954-10-27 | | | | | Research | Joe Walker’s jet suddenly pitched and yawed during a roll |
| [Pencil rocket](https://www.isas.jaxa.jp/e/japan_s_history/) | 1955-04-12 | | | | | Rocket test | Japan’s first space research rocket flew horizontally at Kokubunji |
| [Lockheed U-2 · Article 341](https://www.cia.gov/legacy/museum/artifact/piece-of-metal-from-u-2-article-341/) | 1955-08-01 | | | | | Flight test | Tony LeVier unexpectedly lifted off during a taxi test in Nevada |
| [U-2 · first Soviet overflight](https://www.cia.gov/resources/csi/static/U2-Russian-Officer-Remembers.pdf#page=2) | 1956-07-04 | | | | | Reconnaissance | The CIA began U-2 overflights of the Soviet Union from Wiesbaden |
| [Bell X-2 · Frank Everest](https://www.nasa.gov/aeronautics/bell-x-2/) | 1956-07-23 | | | | | Record | Frank Everest reached Mach 2.87 during a study of aerodynamic heating |
| [Bell X-2 · Iven Kincheloe](https://www.nasa.gov/image-article/bell-x-2-46-674-ramp-with-b-50-crew/) | 1956-09-07 | | | | | Record | High-altitude ascent to 126,200 feet |
| [Bell X-2 · Mach 3](https://www3.nasa.gov/specials/armstrong-milestones/) | 1956-09-27 | | | | | Record | Mel Apt became the first pilot to exceed Mach 3 and died in the ensuing crash |
| [Bell X-1E](https://www3.nasa.gov/specials/armstrong-milestones/) | 1957-10-08 | | | | | Research | Joe Walker took the last X-1 variant to its top speed of Mach 2.24 |
| [Bell X-1B](https://www3.nasa.gov/specials/armstrong-milestones/) | 1957-11-27 | | | | | Research | Flight test of the reaction controls intended for the X-15 |
| [Vanguard TV-3BU](https://www.nasa.gov/history/sputnik/chronology.html) | 1958-02-05 | | | | | Launch failure | The backup vehicle also failed to put a satellite in orbit |
| [Thor-Able Reentry 1](https://www.nasa.gov/history/a-brief-history-of-animals-in-space/) | 1958-04-23 | | | | | Launch failure | First Mouse in Able experiment lost shortly after launch |
| [Mirage III A 01 · first flight](https://www.dassault-aviation.com/en/passion/aircraft/military-dassault-aircraft/mirage-iii/) | 1958-05-12 | | | | | Flight test | Roland Glavany took off from Melun-Villaroche in the French prototype |
| [F-104A Starfighter](https://www.nationalmuseum.af.mil/Visit/Museum-Exhibits/Fact-Sheets/Display/Article/198067/lockheed-f-104c-starfighter/) | 1958-05-18 | | | | | Record | A speed run set a world record of 1,404 mph |
| [Pioneer 0 · Able 1](https://science.nasa.gov/mission/pioneer-0-able1/) | 1958-08-17 | | | | | Launch failure | The first US lunar attempt ended 74 seconds into ascent |
| [Luna · first impact attempt](https://science.nasa.gov/moon/missions/) | 1958-09-23 | | | | | Launch failure | The first Soviet attempt to hit the Moon failed during launch |
| [Luna · second impact attempt](https://science.nasa.gov/moon/missions/) | 1958-10-11 | | | | | Launch failure | Another launch failure on the same day as the US Pioneer 1 flight |
| [Mirage III A · Mach 2](https://timeline.dassault-aviation.com/en/magic-years/) | 1958-10-24 | | | | | Record | Roland Glavany took the French delta-wing aircraft to Mach 2 |
| [Jet Clipper America](https://www.panam.org/images/FirstPerson/1958-First-Jet-to-Paris-1.pdf#page=1) | 1958-10-26 | | | | | Airliner | Pan Am launched Boeing 707 service from New York to Paris |
| [Luna · third impact attempt](https://science.nasa.gov/moon/missions/) | 1958-12-04 | | | | | Launch failure | Last unsuccessful launch before Luna 1 flew past the Moon |
| [Jupiter · Gordo](https://www.nasa.gov/history/a-brief-history-of-animals-in-space/) | 1958-12-13 | | | | | Suborbital | Search crews never found the squirrel monkey’s capsule in the Atlantic |
| [Avro CF-105 Arrow](https://www.canada.ca/en/air-force/services/aircraft/cf-105.html?wbdisable=true) | 1959-02-20 | | | | | Cancelled programme | Canada ended the interceptor project before the Iroquois-powered sixth aircraft flew |
| [Jupiter · Able and Baker](https://www.nasa.gov/history/a-brief-history-of-animals-in-space/) | 1959-05-28 | | | | | Suborbital | Both monkeys survived the flight and recovery at sea |
| [X-15 · first glide](https://www3.nasa.gov/specials/armstrong-milestones/) | 1959-06-08 | | | | | Flight test | Scott Crossfield glided to a landing after release from a B-52 |
| [Mercury Little Joe 1](https://www.nasa.gov/wp-content/uploads/static/history/SP-4001/p2a.htm) | 1959-08-21 | | | | | Pad anomaly | The escape rocket fired 31 minutes before the scheduled launch |
| [Mercury Big Joe 1](https://www.nasa.gov/missions/project-mercury/project-mercury-uncrewed-missions/) | 1959-09-09 | | | | | Suborbital | An Atlas sent a test capsule over the Atlantic to test its heat shield |
| [X-15 · first powered flight](https://www.nasa.gov/history/x15/chrono.html) | 1959-09-17 | | | | | Flight test | The second X-15 flew under rocket power |
| [Mercury Little Joe 6](https://www.nasa.gov/missions/project-mercury/project-mercury-uncrewed-missions/) | 1959-10-04 | | | | | Rocket test | First flight of the booster with a dummy Mercury capsule |
| [Mercury Little Joe 1A](https://www.nasa.gov/missions/project-mercury/project-mercury-uncrewed-missions/) | 1959-11-04 | | | | | Abort test | Capsule recovered, but the escape missed peak aerodynamic load |
| [Mercury Little Joe 2](https://www.nasa.gov/missions/project-mercury/project-mercury-uncrewed-missions/) | 1959-12-04 | | | | | Abort test | Sam the rhesus monkey rode through a high-altitude escape |
| [F-104C Starfighter](https://www.nationalmuseum.af.mil/Visit/Museum-Exhibits/Fact-Sheets/Display/Article/198067/lockheed-f-104c-starfighter/) | 1959-12-14 | | | | | Record | A climb to 103,395 feet set a jet altitude record |
| [Mercury Little Joe 1B](https://www.nasa.gov/missions/project-mercury/project-mercury-uncrewed-missions/) | 1960-01-21 | | | | | Abort test | Miss Sam returned from a low-altitude escape trial at Wallops Island |
| [Blue Streak](https://hansard.parliament.uk/Commons/1960-04-13/debates/0479656f-729e-41e2-9aa1-ae61f36b1cc0/Long-RangeBallisticMissile%28BlueStreak%29) | 1960-04-13 | | | | | Cancelled programme | Britain dropped the rocket’s military role and considered a satellite launcher |
| [U-2 · Francis Gary Powers](https://www.cia.gov/legacy/museum/artifact/u-2-model-used-by-francis-gary-powers/) | 1960-05-01 | | | | | Reconnaissance | Soviet forces shot down Powers near Sverdlovsk |
| [Mercury Beach Abort](https://www.nasa.gov/missions/project-mercury/project-mercury-uncrewed-missions/) | 1960-05-09 | | | | | Abort test | The escape tower pulled a capsule clear from ground level |
| [Mercury–Atlas 1](https://www.nasa.gov/missions/project-mercury/project-mercury-uncrewed-missions/) | 1960-07-29 | | | | | Launch failure | The rocket broke up during ascent before the re-entry test |
| [Excelsior III](https://www.holloman.af.mil/News/Display/Article/318811/anniversary-of-a-record-jump/) | 1960-08-16 | | | | | Parachute | Joe Kittinger jumped from a balloon more than 31 km above New Mexico |
| [Hawker P.1127 · tethered hover](https://collection.sciencemuseumgroup.org.uk/objects/co30012/hawker-p-1127-vstol-experimental-aircraft-aircraft-aeroplanes-research-aircraft-vertical-take-off-and-landing-aircraft-prototypes) | 1960-10-21 | | | | | Flight test | The Harrier precursor lifted off vertically on tethers |
| [Mercury Little Joe 5](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4012v2.pdf#page=56) | 1960-11-08 | | | | | Abort test | The escape and tower jettison motors fired early |
| [X-15 · XLR99 debut](https://www.nasa.gov/history/x15/chrono.html) | 1960-11-15 | | | | | Flight test | First flight with the new rocket engine |
| [Hawker P.1127 · free hover](https://dunsfoldairfield.org/p-1127/) | 1960-11-19 | | | | | Flight test | Prototype XP831 hovered without tethers for the first time |
| [Mercury–Redstone 1](https://www.nasa.gov/missions/project-mercury/project-mercury-uncrewed-missions/) | 1960-11-21 | | | | | Launch failure | The rocket settled back on the pad before the escape tower flew off alone |
| [Mercury–Redstone 1A](https://www.nasa.gov/history/SP-4001/app4.htm) | 1960-12-19 | | | | | Suborbital | The refurbished capsule completed the ballistic flight |
| [Mercury–Redstone 2](https://www.nasa.gov/history/a-brief-history-of-animals-in-space/) | 1961-01-31 | | | | | Suborbital | Ham became the first chimpanzee in space |
| [Mercury–Atlas 2](https://www.nasa.gov/history/SP-4001/app4.htm) | 1961-02-21 | | | | | Suborbital | A steep re-entry tested the heat shield and capsule structure |
| [X-15 · Mach 4](https://www3.nasa.gov/specials/armstrong-milestones/) | 1961-03-07 | | | | | Record | Bob White took the aircraft beyond four times the speed of sound |
| [Mercury Little Joe 5A](https://www.nasa.gov/history/SP-4001/app4.htm) | 1961-03-18 | | | | | Abort test | A second attempt to test escape at peak aerodynamic pressure fell short |
| [Mercury–Redstone BD](https://www.nasa.gov/history/mercury-redstone-launch-vehicle/) | 1961-03-24 | | | | | Rocket test | Booster development flight between Ham’s test and Alan Shepard’s launch |
| [Mercury–Atlas 3](https://www.nasa.gov/history/SP-4001/app4.htm) | 1961-04-25 | | | | | Launch abort | The capsule escaped a failed orbital launch and flew again on Mercury–Atlas 4 |
| [Mercury Little Joe 5B](https://www.nasa.gov/history/SP-4001/app4.htm) | 1961-04-28 | | | | | Abort test | The refitted 5A capsule completed the escape test |
| [Freedom 7](https://www.nasa.gov/history/may-5-1961-alan-shepard-becomes-the-first-american-in-space/) | 1961-05-02 | | | | | Scrub | Bad weather delayed Alan Shepard’s first launch attempt by three days |
| [X-15 · Mach 5](https://www3.nasa.gov/specials/armstrong-milestones/) | 1961-06-23 | | | | | Record | Bob White crossed the hypersonic threshold |
| [Liberty Bell 7](https://www.nasa.gov/mission/mercury-redstone-4-liberty-bell-7/) | 1961-07-19 | | | | | Scrub | Weather stopped Gus Grissom’s countdown ten minutes before launch |
| [X-15 · 200,000 feet](https://www3.nasa.gov/specials/armstrong-milestones/) | 1961-10-11 | | | | | Record | Bob White took the rocket plane above 60 km |
| [Saturn I SA-1](https://www.nasa.gov/history/60-years-ago-first-launch-of-a-saturn-rocket/) | 1961-10-27 | | | | | Suborbital | First Saturn flight, with only the first stage powered |
| [X-15 · Mach 6](https://www.nasa.gov/history/x15/chrono.html) | 1961-11-09 | | | | | Record | The X-15 reached six times the speed of sound for the first time |
| [Friendship 7](https://www.nasa.gov/history/60-years-ago-john-glenn-the-first-american-to-orbit-the-earth-aboard-friendship-7/) | 1962-01-27 | | | | | Scrub | Thick cloud halted the count with John Glenn already aboard |
| [X-15 · Neil Armstrong](https://www3.nasa.gov/specials/armstrong-milestones/) | 1962-04-20 | | | | | Flight test | The longest X-15 flight lasted 12 minutes 28 seconds |
| [Saturn I SA-2](https://www.nasa.gov/wp-content/uploads/static/history/alsj/apsr-jsc-09423.pdf#page=25) | 1962-04-25 | | | | | Suborbital | Project Highwater released water from dummy stages to form an artificial cloud |
| [A-12 OXCART · first test flight](https://www.cia.gov/legacy/museum/exhibit/a-12-oxcart/) | 1962-04-26 | | | | | Flight test | The CIA’s secret successor to the U-2 took off at Groom Lake |
| [A-12 OXCART · official test](https://www.cia.gov/stories/story/ten-fascinating-cia-missions) | 1962-04-30 | | | | | Flight test | First official test flight in the Nevada desert |
| [A-12 OXCART · supersonic flight](https://www.cia.gov/resources/csi/static/b45f5f8f5e4937963d9e9931313d84a4/Archangel-CIAs-Supersonic-A-12-Reconnaissance-Aircraft.pdf#page=58) | 1962-05-04 | | | | | Flight test | The A-12 broke the sound barrier for the first time |
| [X-15 · 300,000 feet](https://www3.nasa.gov/specials/armstrong-milestones/) | 1962-07-17 | | | | | Record | Bob White qualified for US astronaut wings on the X-15’s first climb above 300,000 feet |
| [Mariner 1](https://science.nasa.gov/mission/mariner-1/) | 1962-07-22 | | | | | Launch failure | Range safety ended the first US attempt to reach Venus |
| [U-2 · Cuban Missile Crisis](https://www.nationalmuseum.af.mil/Visit/Museum-Exhibits/Fact-Sheets/Display/Article/197542/cuban-missile-crisis/) | 1962-10-14 | | | | | Reconnaissance | U-2 photographs revealed Soviet missile sites in Cuba |
| [X-15 · Mud Lake](https://www3.nasa.gov/specials/armstrong-milestones/) | 1962-11-09 | | | | | Flight test | Jack McKay made an emergency landing in Nevada after engine failure |
| [Saturn I SA-3](https://www.nasa.gov/wp-content/uploads/static/history/alsj/apsr-jsc-09423.pdf#page=25) | 1962-11-16 | | | | | Suborbital | A second Highwater experiment released water at a higher altitude |
| [Saturn I SA-4](https://www.nasa.gov/wp-content/uploads/static/history/alsj/apsr-jsc-09423.pdf#page=26) | 1963-03-28 | | | | | Suborbital | One engine shut down deliberately to test flight on the remaining seven |
| [Faith 7](https://ntrs.nasa.gov/api/citations/19880016045/downloads/19880016045.pdf#page=153) | 1963-05-14 | | | | | Scrub | Ground equipment and a tracking problem in Bermuda delayed Gordon Cooper’s flight |
| [Mercury-Atlas 10 · Freedom 7 II](https://www.nasa.gov/history/mercury-seven-astronaut-biographies/) | 1963-06-12 | | | | | Cancelled mission | NASA chose Gemini over a proposed three-day Mercury flight for Shepard |
| [X-15 · Flight 90](https://www.nasa.gov/wp-content/uploads/2021/04/88211main_h-1622.pdf#page=169) | 1963-07-19 | | | | | Suborbital | Joe Walker crossed the 100 km Kármán line and reached 347,800 feet |
| [A-12 OXCART · Mach 3](https://www.cia.gov/resources/csi/static/b45f5f8f5e4937963d9e9931313d84a4/Archangel-CIAs-Supersonic-A-12-Reconnaissance-Aircraft.pdf#page=58) | 1963-07-20 | | | | | Flight test | The A-12 reached three times the speed of sound for the first time |
| [Lockheed YF-12A](https://www.cia.gov/resources/csi/static/b45f5f8f5e4937963d9e9931313d84a4/Archangel-CIAs-Supersonic-A-12-Reconnaissance-Aircraft.pdf#page=58) | 1963-08-07 | | | | | Flight test | First flight of the interceptor variant of the A-12 |
| [M2-F1 · first free flight](https://www.nasa.gov/image-article/flight-research-pilots-73/) | 1963-08-16 | | | | | Lifting body | Milt Thompson released the wingless glider from its tow plane |
| [Véronique · Félicette](https://www.nasa.gov/history/a-brief-history-of-animals-in-space/) | 1963-10-18 | | | | | Research | The first cat in space returned to Earth by parachute |
| [Apollo Pad Abort 1](https://ntrs.nasa.gov/api/citations/19750013242/downloads/19750013242.pdf#page=471) | 1963-11-07 | | | | | Abort test | First Apollo escape trial at White Sands |
| [Nike-Apache at Thumba](https://www.isro.gov.in/FAQ.html) | 1963-11-21 | | | | | Sounding rocket | First launch from India’s equatorial rocket range |
| [X-15 · Flight 100](https://www.nasa.gov/wp-content/uploads/2021/04/88211main_h-1622.pdf#page=169) | 1964-01-28 | | | | | Flight test | Robert Rushworth reached Mach 5.34 on the hundredth flight |
| [Spirit of Columbus](https://www.si.edu/object/archives/sova-nasm-xxxx-1011) | 1964-03-19 | | | | | Circumnavigation | Jerrie Mock became the first woman to fly solo around the world |
| [F-104G Starfighter · Jacqueline Cochran](https://www.aflcmc.af.mil/NEWS/Article-Display/Article/3766090/this-week-in-aflcmc-history-6-12-may-2024/) | 1964-05-11 | | | | | Record | First woman to exceed Mach 2 |
| [Apollo A-001](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4012v2.pdf#page=57) | 1964-05-13 | | | | | Abort test | Little Joe II carried a test capsule through a transonic escape |
| [XB-70 Valkyrie · first flight](https://www.nasa.gov/wp-content/uploads/2021/09/124162main_fs-031-dfrc.pdf#page=7) | 1964-09-21 | | | | | Flight test | Al White and Joe Cotton flew the first prototype |
| [LLRV-1 · first flight](https://www.nasa.gov/history/60-years-ago-the-first-flight-of-the-lunar-landing-research-vehicle/) | 1964-10-30 | | | | | Flight test | Joe Walker lifted off at Edwards in the Lunar Landing Research Vehicle |
| [Lunar Landing Research Vehicle](https://www3.nasa.gov/specials/armstrong-milestones/) | 1964-10-30 | | | | | Flight test | Joe Walker made the first flight of NASA’s lunar landing simulator |
| [Apollo A-002](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4012v2.pdf#page=57) | 1964-12-08 | | | | | Abort test | Escape at peak aerodynamic pressure |
| [Gemini 2](https://www.nasa.gov/centers-and-facilities/johnson/60-years-ago-uncrewed-gemini-2-paves-the-way-for-the-first-crewed-mission/) | 1964-12-09 | | | | | Pad abort | The uncrewed Titan II shut down a second after ignition |
| [SR-71 Blackbird · first flight](https://www.nationalmuseum.af.mil/Visit/Museum-Exhibits/Fact-Sheets/Display/Article/198054/lockheed-sr-71a/) | 1964-12-22 | | | | | Flight test | The two-seat reconnaissance aircraft made its maiden flight |
| [BAC TSR-2](https://www.rafmuseum.org.uk/documents/collections/84-A-1171-TSR-2-XR220.pdf#page=2) | 1965-04-06 | | | | | Cancelled programme | Britain announced cancellation as crews prepared XR220 for its maiden flight |
| [Lockheed YF-12A · speed record](https://www.nationalmuseum.af.mil/Visit/Museum-Exhibits/Fact-Sheets/Display/Article/195733/1965-thompson-trophy/) | 1965-05-01 | | | | | Record | The Blackbird interceptor variant set a world speed record of 2,062 mph |
| [Apollo A-003](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4012v2.pdf#page=57) | 1965-05-19 | | | | | Abort test | An actual booster failure triggered the escape system |
| [Apollo Pad Abort 2](https://ntrs.nasa.gov/api/citations/19750013242/downloads/19750013242.pdf#page=471) | 1965-06-29 | | | | | Abort test | Second launch escape trial from ground level |
| [XB-70 Valkyrie · Mach 3](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4539.pdf#page=32) | 1965-10-14 | | | | | Flight test | The first prototype reached its design cruise speed |
| [Gemini VI](https://www.nasa.gov/mission/gemini-vi/) | 1965-10-25 | | | | | Cancelled mission | Loss of the Agena target ended the original docking plan |
| [Gemini VI-A](https://www.nasa.gov/history/sts-41d-and-the-first-space-shuttle-launch-pad-abort/) | 1965-12-12 | | | | | Pad abort | Wally Schirra kept the crew aboard when the Titan II shut down after ignition |
| [Apollo A-004](https://ntrs.nasa.gov/api/citations/19750013242/downloads/19750013242.pdf#page=471) | 1966-01-20 | | | | | Abort test | Final Little Joe II test of the Apollo escape system |
| [Apollo AS-201](https://www.nasa.gov/history/55-years-ago-apollo-as-201-test-flight/) | 1966-02-26 | | | | | Suborbital | First Saturn IB flight tested the command and service modules |
| [M-21 and D-21 · first release](https://www.cia.gov/resources/csi/static/b45f5f8f5e4937963d9e9931313d84a4/Archangel-CIAs-Supersonic-A-12-Reconnaissance-Aircraft.pdf#page=59) | 1966-03-05 | | | | | Flight test | A modified Blackbird launched the D-21 drone in flight |
| [Gemini IX](https://www.nasa.gov/mission/gemini-ix/) | 1966-05-17 | | | | | Scrub | Stafford and Cernan stayed on the pad after their Agena failed to reach orbit |
| [Gemini IX-A](https://www.nasa.gov/mission/gemini-ix/) | 1966-06-01 | | | | | Scrub | Ground equipment failed after the replacement docking target reached orbit |
| [XB-70 Valkyrie · collision](https://www.nasa.gov/wp-content/uploads/2021/09/124162main_fs-031-dfrc.pdf#page=7) | 1966-06-08 | | | | | Flight test | A mid-air collision destroyed the second prototype |
| [M2-F2 · first glide](https://www.nasa.gov/aeronautics/nasa-aircraft/lifting-bodies/) | 1966-07-12 | | | | | Lifting body | Milt Thompson flew the heavy lifting body after release from a B-52 |
| [M-21 and D-21 · final test](https://www.cia.gov/resources/csi/static/b45f5f8f5e4937963d9e9931313d84a4/Archangel-CIAs-Supersonic-A-12-Reconnaissance-Aircraft.pdf#page=59) | 1966-07-30 | | | | | Flight test | The drone collided with its carrier aircraft after separation, killing one crew member |
| [Apollo AS-202](https://ntrs.nasa.gov/api/citations/19750013242/downloads/19750013242.pdf#page=472) | 1966-08-25 | | | | | Suborbital | A second Saturn IB re-entry trial brought the command module down in the Pacific |
| [Gemini XI · first attempt](https://ntrs.nasa.gov/api/citations/19880016045/downloads/19880016045.pdf#page=172) | 1966-09-09 | | | | | Scrub | A small leak in the Titan’s oxidiser tank forced a delay |
| [Gemini XI · second attempt](https://ntrs.nasa.gov/api/citations/19880016045/downloads/19880016045.pdf#page=172) | 1966-09-10 | | | | | Scrub | A suspected autopilot fault held up Conrad and Gordon again |
| [HL-10 · first flight](https://www.nasa.gov/aeronautics/nasa-aircraft/lifting-bodies/) | 1966-12-22 | | | | | Lifting body | Bruce Peterson took the Northrop prototype on its first glide |
| [Apollo 1 · AS-204](https://www.nasa.gov/mission/apollo-1/) | 1967-01-27 | | | | | Ground test | Gus Grissom, Ed White and Roger Chaffee died in a cabin fire during a countdown test |
| [LLRV-1 · Neil Armstrong](https://www.nasa.gov/history/astronaut-armstrong-survives-llrv-crash/) | 1967-03-27 | | | | | Training | Armstrong’s first practice flight in the lunar landing simulator |
| [M2-F2 · landing accident](https://www.nasa.gov/aeronautics/nasa-aircraft/lifting-bodies/) | 1967-05-10 | | | | | Lifting body | Bruce Peterson survived a crash at the end of the 16th glide |
| [A-12 OXCART · Pacific crossing](https://www.cia.gov/resources/csi/static/b45f5f8f5e4937963d9e9931313d84a4/Archangel-CIAs-Supersonic-A-12-Reconnaissance-Aircraft.pdf#page=43) | 1967-05-22 | | | | | Ferry flight | The first A-12 left for Kadena on a non-stop flight across the Pacific |
| [Sikorsky HH-3E Atlantic flight](https://www.thisdayinaviation.com/31-may-1-june-1967/) | 1967-05-31 | | | | | Rotorcraft | Two helicopters crossed from New York to Paris non-stop with aerial refuelling |
| [X-15A-2 · speed record](https://www.nasa.gov/reference/x-15/) | 1967-10-03 | | | | | Record | Pete Knight reached Mach 6.7, about 4,520 mph |
| [X-15 · Michael Adams](https://www.nasa.gov/aeronautics/x-15/) | 1967-11-15 | | | | | Flight test | Adams recovered from a spin but died in the subsequent dive |
| [Rohini RH-75](https://www.isro.gov.in/FAQ.html) | 1967-11-20 | | | | | Sounding rocket | First flight of an Indian-built sounding rocket |
| [A-12 OXCART · BX6847](https://www.cia.gov/resources/csi/static/b45f5f8f5e4937963d9e9931313d84a4/Archangel-CIAs-Supersonic-A-12-Reconnaissance-Aircraft.pdf#page=59) | 1968-01-26 | | | | | Reconnaissance | The first A-12 overflight of North Korea located the captured USS Pueblo |
| [SR-71 Blackbird · first mission](https://www.cia.gov/resources/csi/static/b45f5f8f5e4937963d9e9931313d84a4/Archangel-CIAs-Supersonic-A-12-Reconnaissance-Aircraft.pdf#page=59) | 1968-03-21 | | | | | Reconnaissance | First operational SR-71 flight over North Vietnam |
| [A-12 OXCART · BX6858](https://www.cia.gov/resources/csi/static/b45f5f8f5e4937963d9e9931313d84a4/Archangel-CIAs-Supersonic-A-12-Reconnaissance-Aircraft.pdf#page=59) | 1968-05-06 | | | | | Reconnaissance | The 29th and last Black Shield mission flew over North Korea |
| [LLRV-1 · emergency ejection](https://www.nasa.gov/history/astronaut-armstrong-survives-llrv-crash/) | 1968-05-06 | | | | | Training | Neil Armstrong ejected from the lunar landing simulator moments before impact |
| [A-12 OXCART · retirement](https://www.cia.gov/resources/csi/static/b45f5f8f5e4937963d9e9931313d84a4/Archangel-CIAs-Supersonic-A-12-Reconnaissance-Aircraft.pdf#page=59) | 1968-06-21 | | | | | Ferry flight | The last A-12 flight delivered the aircraft to storage in California |
| [X-15 · Flight 199](https://www.nasa.gov/history/x15/chrono.html) | 1968-10-24 | | | | | Flight test | The final flight closed the X-15 programme |
| [Tupolev Tu-144](https://www.nasa.gov/wp-content/uploads/2021/09/120315main_FS-062-DFRC.pdf#page=2) | 1968-12-31 | | | | | Airliner | Maiden flight of the Soviet supersonic airliner prototype |
| [Boeing 747 RA001](https://www.museumofflight.org/exhibits-and-events/aircraft/boeing-747-121) | 1969-02-09 | | | | | Airliner | The prototype jumbo jet began flight testing |
| [N1 3L](https://russianspaceweb.com/n1.html) | 1969-02-21 | | | | | Launch failure | The first N1 lunar rocket test ended about 69 seconds after liftoff |
| [Concorde 001](https://www.baesystems.com/en-uk/story/remembering-concorde) | 1969-03-02 | | | | | Airliner | The first Concorde prototype took off from Toulouse |
| [Concorde 002](https://www.baesystems.com/en-uk/story/remembering-concorde) | 1969-04-09 | | | | | Airliner | Brian Trubshaw flew the British prototype from Filton to Fairford |
| [X-24A · first glide](https://www.nasa.gov/aeronautics/nasa-aircraft/lifting-bodies/) | 1969-04-17 | | | | | Lifting body | Jerauld Gentry tested the three-finned lifting body without power |
| [Manned Orbiting Laboratory](https://www.nasa.gov/history/55-years-ago-manned-orbiting-laboratory-cancellation/) | 1969-06-10 | | | | | Cancelled programme | The US cancelled its crewed reconnaissance station before astronauts flew aboard |
| [Black Arrow R0](https://wightaviationmuseum.org.uk/black-arrow-history/) | 1969-06-28 | | | | | Launch failure | The British launcher lost steering on its first test at Woomera |
| [Concorde 001 at Mach 1](https://aerospacebristol.org/news/2024/9/30/on-this-day-concorde-001-broke-through-the-sound-barrier-for-the-first-time) | 1969-10-01 | | | | | Flight test | Concorde 001 exceeded the speed of sound for the first time |
| [YF-12A · NASA debut](https://www.nasa.gov/wp-content/uploads/2021/09/fs-047-dfrc-04-20-20.pdf#page=3) | 1969-12-11 | | | | | Research | First joint NASA and US Air Force research flight of aircraft 935 |
| [Apollo 20](https://www.nasa.gov/history/50-years-ago-nasa-cancels-apollo-20-mission/) | 1970-01-04 | | | | | Cancelled mission | NASA cancelled a Moon landing to free a Saturn V for Skylab |
| [HL-10 · speed record](https://www.nasa.gov/aeronautics/nasa-aircraft/lifting-bodies/) | 1970-02-18 | | | | | Lifting body | Peter Hoag reached Mach 1.86, the fastest flight in the lifting body series |
| [HL-10 · altitude record](https://www.nasa.gov/aeronautics/nasa-aircraft/lifting-bodies/) | 1970-02-27 | | | | | Lifting body | Bill Dana climbed to 90,303 feet, the highest flight in the series |
| [Black Arrow R1](https://wightaviationmuseum.org.uk/black-arrow-history/) | 1970-03-04 | | | | | Suborbital | A two-stage flight from Woomera carried a dummy payload |
| [X-24A · powered flight](https://www.nasa.gov/aeronautics/nasa-aircraft/lifting-bodies/) | 1970-03-19 | | | | | Lifting body | Jerauld Gentry made the first rocket-powered flight of the X-24A |
| [M2-F3 · first glide](https://www.nasa.gov/aeronautics/nasa-aircraft/lifting-bodies/) | 1970-06-02 | | | | | Lifting body | Bill Dana tested the rebuilt M2-F2 with a third fin |
| [Black Arrow R2](https://wightaviationmuseum.org.uk/black-arrow-history/) | 1970-09-02 | | | | | Launch failure | The first orbital attempt failed to deliver the Orba satellite |
| [Boeing 2707 SST](https://www.jec.senate.gov/reports/92nd%20Congress/Federal%20Transportation%20Policy%20-%20The%20SST%20Again%20%28594%29.pdf#page=5) | 1971-03-24 | | | | | Cancelled programme | The US Senate voted to stop federal funding for a supersonic airliner |
| [N1 6L](https://russianspaceweb.com/n1.html) | 1971-06-27 | | | | | Launch failure | The third N1 carried mock lunar spacecraft and failed after 50 seconds |
| [Black Arrow](https://hansard.parliament.uk/Commons/1971-07-29/debates/7a5b7413-e7b6-4192-bf92-5780a7586700/NationalSpaceTechnologyProgramme) | 1971-07-29 | | | | | Cancelled programme | Britain announced that the upcoming satellite launch would be the rocket’s last |
| [Airbus A300B1](https://www.airbus.com/en/about-us/our-history) | 1972-10-28 | | | | | Airliner | The first Airbus prototype took to the air |
| [N1 7L](https://russianspaceweb.com/n1.html) | 1972-11-23 | | | | | Launch failure | The last N1 flew for about 107 seconds, longer than its predecessors |
| [M2-F3 · speed record](https://www.nasa.gov/aeronautics/nasa-aircraft/lifting-bodies/) | 1972-12-13 | | | | | Lifting body | Bill Dana took the M2-F3 to its top speed of Mach 1.6 |
| [M2-F3 · final flight](https://www.nasa.gov/aeronautics/nasa-aircraft/lifting-bodies/) | 1972-12-20 | | | | | Lifting body | John Manke set the aircraft’s altitude record of 71,500 feet |
| [Concorde eclipse chase](https://images.cnrs.fr/en/photo/19930001_0643) | 1973-06-30 | | | | | Research | Concorde 001 followed the Moon’s shadow over Africa during a total solar eclipse |
| [X-24B · first glide](https://www.nasa.gov/aeronautics/nasa-aircraft/lifting-bodies/) | 1973-08-01 | | | | | Lifting body | John Manke tested the reshaped X-24 without power |
| [X-24B · powered flight](https://www.nasa.gov/aeronautics/nasa-aircraft/lifting-bodies/) | 1973-11-15 | | | | | Lifting body | John Manke flew the X-24B under rocket power for the first time |
| [SR-71 Blackbird · New York to London](https://www.nasa.gov/wp-content/uploads/2023/04/1974.pdf#page=171) | 1974-09-01 | | | | | Record | Atlantic crossing in 1 hour 56 minutes |
| [SR-71 Blackbird · London to Los Angeles](https://www.nasa.gov/wp-content/uploads/2023/04/1974.pdf#page=171) | 1974-09-13 | | | | | Record | The westbound record flight took 3 hours 47 minutes |
| [X-24B · speed record](https://www.nasa.gov/aeronautics/nasa-aircraft/lifting-bodies/) | 1974-10-25 | | | | | Lifting body | Mike Love reached Mach 1.75 in the redesigned lifting body |
| [F-15 Streak Eagle](https://www.nationalmuseum.af.mil/Visit/Museum-Exhibits/Fact-Sheets/Display/Article/197972/mcdonnell-douglas-f-15-streak-eagle/%20/mcdonnell-douglas-f-15-streak-eagle/) | 1975-02-01 | | | | | Record | The stripped-down aircraft climbed to 30 km in under three and a half minutes |
| [Soyuz 18a](https://www.nasa.gov/wp-content/uploads/2023/03/entry-landing-mishap-technical-brief-ochmo.pdf#page=6) | 1975-04-05 | | | | | Launch abort | A staging failure forced a steep ballistic return with two cosmonauts aboard |
| [X-24B · altitude record](https://www.nasa.gov/aeronautics/nasa-aircraft/lifting-bodies/) | 1975-05-22 | | | | | Lifting body | John Manke reached 74,100 feet |
| [X-24B · runway landing](https://www3.nasa.gov/specials/armstrong-milestones/) | 1975-08-05 | | | | | Lifting body | John Manke glided to a concrete runway at Edwards, demonstrating a future Shuttle landing technique |
| [X-24B · final powered flight](https://www.nasa.gov/aeronautics/nasa-aircraft/lifting-bodies/) | 1975-09-23 | | | | | Lifting body | Bill Dana flew the last rocket-powered sortie in NASA’s lifting body series |
| [Concorde enters service](https://aerospacebristol.org/news/2025/1/24/supersonic-travel-became-reality-49-years-ago) | 1976-01-21 | | | | | Airliner | British Airways flew to Bahrain and Air France to Rio via Dakar |
| [SR-71 Blackbird · altitude record](https://www.af.mil/About-Us/The-Book/Devices/igphoto/2000587008/) | 1976-07-28 | | | | | Record | A separate record flight reached 85,069 feet in level flight |
| [Enterprise · first ferry test](https://www.nasa.gov/wp-content/uploads/static/history/SP-4012/vol3/table2.56.htm) | 1977-02-18 | | | | | Captive flight | First flight of the uncrewed shuttle prototype atop its Boeing 747 carrier |
| [Enterprise · first crewed test](https://www.nasa.gov/wp-content/uploads/static/history/SP-4012/vol3/table2.56.htm) | 1977-06-18 | | | | | Captive flight | Fred Haise and Gordon Fullerton flew aboard the attached orbiter |
| [Gossamer Condor](https://www.si.edu/exhibitions/gossamer-condor-event-exhib-5075) | 1977-08-23 | | | | | Human power | A pedal-powered flight around a figure of eight won the first Kremer Prize |
| [Enterprise · free flight 2](https://www.nasa.gov/wp-content/uploads/static/history/SP-4012/vol3/table2.56.htm) | 1977-09-13 | | | | | Glide test | Joe Engle and Richard Truly took their first turn at a free landing |
| [Enterprise · free flight 3](https://www.nasa.gov/wp-content/uploads/static/history/SP-4012/vol3/table2.56.htm) | 1977-09-23 | | | | | Glide test | Last approach with the streamlined tail cone fitted |
| [Enterprise · free flight 4](https://www.nasa.gov/wp-content/uploads/static/history/SP-4012/vol3/table2.56.htm) | 1977-10-12 | | | | | Glide test | First approach with simulated main engines in place of the tail cone |
| [Enterprise · free flight 5](https://www.nasa.gov/wp-content/uploads/static/history/SP-4012/vol3/table2.56.htm) | 1977-10-26 | | | | | Glide test | Haise and Fullerton closed the series with a two-minute glide |
| [Aeroflot Tu-144](https://www.nasa.gov/wp-content/uploads/2021/09/120315main_FS-062-DFRC.pdf#page=2) | 1977-11-01 | | | | | Airliner | Supersonic passenger service began between Moscow and Alma-Ata |
| [Have Blue](https://www.holloman.af.mil/News/Display/Article/317620/december-1st-is-an-historic-day-for-stealth-fighters/) | 1977-12-01 | | | | | Flight test | Secret flight of the stealth demonstrator over Nevada |
| [Quo Vadis](https://www.fai.org/sites/default/files/documents/rpt_08_1976-1983.pdf#page=3) | 1978-01-27 | | | | | Balloon | A hot-air balloon crossed the Andes from Río Blanco to Argentina |
| [Double Eagle II](https://www.wagmtv.com/2023/08/11/45th-anniversary-first-successful-transatlantic-balloon-flight/) | 1978-08-11 | | | | | Balloon | First Atlantic balloon crossing, from Presque Isle in Maine to France |
| [Gossamer Albatross](https://www.nasa.gov/image-article/gossamer-albatross/) | 1979-06-12 | | | | | Human power | First human-powered flight across the English Channel |
| [STS-1 · Columbia](https://www.nasa.gov/history/40-years-ago-the-countdown-begins-for-sts-1-first-launch-attempt-scrubbed/) | 1981-04-10 | | | | | Scrub | A software problem stopped the first Space Shuttle launch attempt |
| [F-117A Nighthawk](https://www.nationalmuseum.af.mil/Visit/Museum-Exhibits/Fact-Sheets/Display/Article/198056/lockheed-f-117a-nighthawk/) | 1981-06-18 | | | | | Flight test | First flight of the F-117A stealth aircraft |
| [Solar Challenger](https://www.si.edu/exhibitions/solar-challenger%3Aevent-exhib-3493) | 1981-07-07 | | | | | Solar power | Solar cells powered an English Channel crossing |
| [STS-2 · Columbia](https://www.nasa.gov/mission/sts-2/) | 1981-11-04 | | | | | Scrub | A countdown hold revealed high oil pressure in two auxiliary power units |
| [Double Eagle V](https://www.fai.org/sites/default/files/documents/rpt_f_first_flights.pdf#page=10) | 1981-11-10 | | | | | Balloon | First Pacific balloon crossing, from Japan to California |
| [STS-41D · Discovery](https://www.nasa.gov/history/sts-41d-and-the-first-space-shuttle-launch-pad-abort/) | 1984-06-26 | | | | | Pad abort | The first Shuttle pad abort stopped Discovery’s maiden flight four seconds before liftoff |
| [Rosie O’Grady](https://www.guinnessworldrecords.com/world-records/first-solo-atlantic-crossing-in-a-helium-balloon) | 1984-09-14 | | | | | Balloon | Joe Kittinger made the first solo Atlantic balloon crossing, from Maine to Italy |
| [Boeing 720 · Controlled Impact Demonstration](https://www3.nasa.gov/specials/armstrong-milestones/) | 1984-12-01 | | | | | Research | NASA deliberately crash-landed a remotely piloted airliner to study post-crash fires |
| [Grumman X-29 · first flight](https://www.nasa.gov/aeronautics/nasa-aircraft/x-29-demonstrator/) | 1984-12-14 | | | | | Flight test | Debut of the forward-swept-wing demonstrator |
| [STS-51F · Challenger](https://www.nasa.gov/history/sts-41d-and-the-first-space-shuttle-launch-pad-abort/) | 1985-07-12 | | | | | Pad abort | A slow coolant valve triggered a shutdown after all three main engines lit |
| [Grumman X-29 · Mach 1](https://www3.nasa.gov/specials/armstrong-milestones/) | 1985-12-13 | | | | | Flight test | The X-29 reached the speed of sound for the first time |
| [STS-61C · booster warning](https://www.nasa.gov/mission/sts-61c/) | 1985-12-19 | | | | | Scrub | A false hydraulic warning stopped Columbia’s countdown at 14 seconds |
| [STS-61C · oxygen loss](https://www.nasa.gov/mission/sts-61c/) | 1986-01-06 | | | | | Scrub | An accidental loss of liquid oxygen halted the retry at 31 seconds |
| [STS-61C · landing sites](https://www.nasa.gov/mission/sts-61c/) | 1986-01-07 | | | | | Scrub | Bad weather closed emergency landing options in Spain and Senegal |
| [STS-51L · wind delay](https://sma.nasa.gov/sma-disciplines/accllp/challenger) | 1986-01-27 | | | | | Scrub | Strong winds ruled out launch after crews resolved a mechanical problem |
| [STS-51L · Challenger](https://www.nasa.gov/mission/sts-51L/) | 1986-01-28 | | | | | Launch failure | Challenger broke apart 73 seconds after liftoff, killing all seven crew members |
| [Shuttle-Centaur](https://www.nasa.gov/history/SP-4219/Chapter15.html) | 1986-06-19 | | | | | Cancelled programme | NASA dropped the Shuttle upper stage intended for Galileo and Ulysses |
| [Dutch Viking](https://www.fai.org/sites/default/files/documents/rpt_f_first_flights.pdf#page=11) | 1986-08-31 | | | | | Balloon | A hybrid balloon crossed the Atlantic from Newfoundland to the Netherlands |
| [Rutan Voyager](https://www.si.edu/object/nasm_A19880548000) | 1986-12-14 | | | | | Circumnavigation | Dick Rutan and Jeana Yeager flew around the world non-stop without refuelling |
| [Airbus A320](https://www.airbus.com/en/products-services/commercial-aircraft/passenger-aircraft/a320-family) | 1987-02-22 | | | | | Airliner | Maiden flight of the fly-by-wire single-aisle jet |
| [F/A-18 HARV](https://www3.nasa.gov/specials/armstrong-milestones/) | 1987-04-02 | | | | | Research | First flight of NASA’s high-angle-of-attack research aircraft |
| [Virgin Atlantic Flyer](https://www.bbml.org.uk/timeline/) | 1987-07-02 | | | | | Balloon | The first hot-air balloon across the Atlantic ditched in the Irish Sea |
| [MIT Daedalus 88](https://news.mit.edu/2008/daedalus-0422) | 1988-04-23 | | | | | Human power | Kanellos Kanellopoulos pedalled from Crete to just off Santorini |
| [Aloha Airlines 243](https://www.ntsb.gov/investigations/Pages/DCA88MA054.aspx) | 1988-04-28 | | | | | Emergency | The crew landed the 737 on Maui after part of the upper fuselage tore away |
| [Buran · flight 1K1](https://www.buran-energia.com/bourane-buran/bourane-versvol-1erVol.php) | 1988-10-29 | | | | | Scrub | A fault stopped the Soviet spaceplane’s first countdown with 51 seconds to go |
| [Grumman X-29 · second aircraft](https://www.nasa.gov/aeronautics/nasa-aircraft/x-29-demonstrator/) | 1989-05-23 | | | | | Flight test | The second demonstrator began flight testing |
| [B-2 Spirit](https://www.af.mil/About-Us/Fact-Sheets/Display/Article/104482/b-2-spirit/) | 1989-07-17 | | | | | Flight test | Maiden flight of the stealth flying wing |
| [F-15 · self-repairing flight controls](https://www3.nasa.gov/specials/armstrong-milestones/) | 1989-12-12 | | | | | Research | First test flight of a system designed to compensate for failed control surfaces |
| [STS-36 · Atlantis](https://www.nasa.gov/mission/sts-36/) | 1990-02-25 | | | | | Scrub | A range safety computer malfunction stopped the classified launch |
| [SR-71 Blackbird · delivery to the Smithsonian](https://www.si.edu/object/nasm_A19920072000) | 1990-03-06 | | | | | Record | Los Angeles to Washington, DC in 1 hour 4 minutes 20 seconds |
| [STS-31 · Discovery](https://www.nasa.gov/mission/sts-31/) | 1990-04-10 | | | | | Scrub | A faulty valve delayed Hubble’s ride to orbit with four minutes to go |
| [X-31 · first flight](https://www3.nasa.gov/specials/armstrong-milestones/) | 1990-10-11 | | | | | Flight test | The joint US and German programme began flight testing |
| [Pacific Flyer](https://www.fai.org/sites/default/files/documents/rpt_p_pacific_ocean.pdf#page=1) | 1991-01-16 | | | | | Balloon | Per Lindstrand and Richard Branson crossed the Pacific by hot-air balloon from Japan to Canada |
| [Star Flyer I and II](https://www.guinnessworldrecords.com/world-records/63133-hot-air-balloon-first-flight-over-mount-everest) | 1991-10-21 | | | | | Balloon | Two hot-air balloons flew over the summit of Everest |
| [The Earth We Love](https://www.fai.org/sites/default/files/documents/rpt_f_first_flights.pdf#page=12) | 1992-04-23 | | | | | Balloon | Masahiko Fujita crossed the Bering Strait from Russia to Alaska |
| [Hermes](https://api.parliament.uk/historic-hansard/written-answers/1992/nov/26/european-space-agency) | 1992-11-10 | | | | | Cancelled programme | European ministers replaced the spaceplane project with a three-year study |
| [STS-55 · Columbia](https://www.nasa.gov/history/sts-41d-and-the-first-space-shuttle-launch-pad-abort/) | 1993-03-22 | | | | | Pad abort | An engine pressure reading halted the count three seconds before launch |
| [X-31 · Herbst manoeuvre](https://www3.nasa.gov/specials/armstrong-milestones/) | 1993-04-29 | | | | | Flight test | The second X-31 turned through 180 degrees after stalling |
| [Buran](https://www.fplib.org/partners/mwade/craft/buran.htm) | 1993-06-30 | | | | | Cancelled programme | Russia ended its Shuttle programme after a single uncrewed orbital flight |
| [STS-51 · Discovery](https://www.nasa.gov/history/sts-41d-and-the-first-space-shuttle-launch-pad-abort/) | 1993-08-12 | | | | | Pad abort | A hydrogen flow sensor triggered an automatic shutdown on the third attempt |
| [DC-X · flight 1](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4012v7.pdf#page=194) | 1993-08-18 | | | | | Rocket hop | Delta Clipper climbed 46 m and landed vertically |
| [DC-X · flight 2](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4012v7.pdf#page=194) | 1993-09-11 | | | | | Rocket hop | A 92 m hop studied control close to the ground |
| [DC-X · flight 3](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4012v7.pdf#page=194) | 1993-09-30 | | | | | Rocket hop | A half-roll during a climb to 370 m |
| [Boeing 777](https://www.boeing.com/features/2024/06/an-everett-icon-former-test-pilot-relives-the-first-777-flight-and-sees-a-legacy-that-keeps-soaring) | 1994-06-12 | | | | | Airliner | The twin-engine widebody made its first flight from Paine Field |
| [DC-X · flight 4](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4012v7.pdf#page=194) | 1994-06-20 | | | | | Rocket hop | A full propellant load and radar-guided descent |
| [DC-X · flight 5](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4012v7.pdf#page=194) | 1994-06-27 | | | | | Flight abort | Automatic landing after a hydrogen explosion |
| [STS-68 · Endeavour](https://www.nasa.gov/history/30-years-ago-sts-68-the-second-space-radar-lab-mission/) | 1994-08-18 | | | | | Pad abort | The last Shuttle pad abort came just 1.8 seconds before liftoff |
| [X-31 · loss of the first aircraft](https://www3.nasa.gov/specials/armstrong-milestones/) | 1995-01-19 | | | | | Flight test | Karl-Heinz Lang ejected after icing caused the flight computer to receive false readings |
| [DC-X · flight 6](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4012v7.pdf#page=194) | 1995-05-16 | | | | | Rocket hop | First climb above 1 km after repairs |
| [DC-X · flight 7](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4012v7.pdf#page=194) | 1995-06-12 | | | | | Rocket hop | First use of attitude thrusters to tilt the vehicle in flight |
| [DC-X · flight 8](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4012v7.pdf#page=194) | 1995-07-12 | | | | | Rocket hop | A turnaround manoeuvre ended with a hard landing that cracked the outer shell |
| [MD-11 · thrust-only landing](https://www3.nasa.gov/specials/armstrong-milestones/) | 1995-08-29 | | | | | Research | NASA landed an airliner using engine power alone to steer |
| [Jimi](https://www.fai.org/sites/default/files/documents/rpt_f_first_flights.pdf#page=12) | 1995-12-12 | | | | | Balloon | Bill Arras made a free balloon flight in Antarctica from Patriot Hills |
| [Long March 3B · Intelsat 708](https://www.govinfo.gov/content/pkg/GPO-CRPT-105hrpt851/pdf/GPO-CRPT-105hrpt851-2-7.pdf#page=2) | 1996-02-15 | | | | | Launch failure | The launcher veered off course and crashed near Xichang seconds after liftoff |
| [DC-XA · flight 1](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4012v7.pdf#page=194) | 1996-05-18 | | | | | Rocket hop | The rebuilt Clipper caught fire during a slow landing |
| [Ariane 5 · flight 501](https://www.esa.int/articles/about-us/directorates/science/cluster-overview) | 1996-06-04 | | | | | Launch failure | Europe’s new launcher broke up with the four Cluster spacecraft aboard |
| [DC-XA · flight 2](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4012v7.pdf#page=194) | 1996-06-07 | | | | | Rocket hop | A 590 m flight to measure structural loads |
| [DC-XA · flight 3](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4012v7.pdf#page=194) | 1996-06-08 | | | | | Rocket hop | A record 3,140 m climb just 26 hours after the previous flight |
| [DC-XA · flight 4](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4012v7.pdf#page=194) | 1996-07-31 | | | | | Landing failure | A landing leg failed to extend and the vehicle toppled over |
| [Delta II · GPS IIR-1](https://spaceflightnow.com/2018/09/15/early-morning-launch-closes-book-on-delta-2-legacy/) | 1997-01-17 | | | | | Launch failure | A navigation satellite launch ended in an explosion over Cape Canaveral |
| [X-38 · captive flight](https://www3.nasa.gov/specials/armstrong-milestones/) | 1997-07-30 | | | | | Flight test | First flight with the crew return prototype attached to its carrier aircraft |
| [F-22 Raptor](https://www.edwards.af.mil/News/Article/394313/there-at-the-beginning-celebrating-15-years-of-f-22-flight/) | 1997-09-07 | | | | | Flight test | Paul Metz flew the first F-22 above Marietta, Georgia |
| [SR-71 Blackbird · LASRE](https://www.nasa.gov/image-article/first-flight-of-sr-71-lasre/) | 1997-10-31 | | | | | Research | NASA’s first flight carrying the linear aerospike experiment |
| [X-38 · first free flight](https://www3.nasa.gov/specials/armstrong-milestones/) | 1998-03-12 | | | | | Lifting body | The crew return prototype glided to a landing under a steerable parafoil |
| [Breitling Orbiter 3](https://www.fai.org/news/10-year-anniversary-breitling-orbiter-3) | 1999-03-01 | | | | | Balloon | Bertrand Piccard and Brian Jones circled the globe non-stop by balloon |
| [NF-15B · intelligent flight controls](https://www.nasa.gov/wp-content/uploads/2015/01/601288main_NASAsContributionsToAeronauticsVolume1-ebook.pdf#page=731) | 1999-03-19 | | | | | Research | Jim Smolka and Gerard Schkolnik flew NASA’s first test of the adaptive control system |
| [STS-93 · Chandra](https://www.nasa.gov/mission/sts-93/) | 1999-07-20 | | | | | Scrub | A false hydrogen alarm stopped the launch seconds before engine start |
| [STS-93 · second attempt](https://www.nasa.gov/mission/sts-93/) | 1999-07-22 | | | | | Scrub | Weather at Kennedy delayed the X-ray telescope by another day |
| [SR-71 Blackbird · final flight](https://www.nasa.gov/image-article/sr-71-takeoff-with-afterburner/) | 1999-10-09 | | | | | Demonstration | NASA 844 made the last SR-71 flight at the Edwards air show |
| [Lockheed Martin X-33](https://www.spaceflightnow.com/news/n0103/01x33/index2.html) | 2001-03-01 | | | | | Cancelled programme | NASA ended funding for the reusable launcher demonstrator before its first flight |
| [Orbital X-34](https://www.spaceflightnow.com/news/n0103/01x33/index2.html) | 2001-03-01 | | | | | Cancelled programme | NASA halted the air-launched rocket plane after captive flights beneath a TriStar |
| [GSLV-D1](https://www.spaceflightnow.com/news/n0104/09gslv/) | 2001-03-28 | | | | | Pad abort | An automatic stop caught a booster problem one second before India’s first GSLV launch |
| [X-43A · Flight 1](https://www3.nasa.gov/specials/armstrong-milestones/) | 2001-06-02 | | | | | Flight test | NASA terminated the flight over the Pacific after the booster lost control |
| [X-38 · final drop](https://www3.nasa.gov/specials/armstrong-milestones/) | 2001-12-13 | | | | | Lifting body | An astronaut steered the prototype remotely before an autonomous lakebed landing |
| [Spirit of Freedom](https://www.guinnessworldrecords.com/world-records/first-circumnavigation-by-balloon-solo) | 2002-06-19 | | | | | Balloon | Steve Fossett made the first solo balloon flight around the world |
| [X-53 Active Aeroelastic Wing](https://www3.nasa.gov/specials/armstrong-milestones/) | 2002-11-15 | | | | | Research | First test flight of the modified F/A-18A built to study wing warping |
| [Ariane 5 ECA · flight 157](https://www.esa.int/Enabling_Support/Space_Transportation/Flight_157_postponed_a_few_days) | 2002-11-28 | | | | | Scrub | A missing signal from the pad prevented the main engine from starting |
| [SpaceShipOne · first glide](https://scaled.com/portfolio/spaceshipone/) | 2003-08-07 | | | | | Glide test | First free flight after release from White Knight |
| [Concorde 216](https://aerospacebristol.org/the-story-of-concorde-2) | 2003-11-26 | | | | | Airliner | The last Concorde flight took Alpha Foxtrot from Heathrow to Filton |
| [SpaceShipOne · first powered flight](https://scaled.com/portfolio/spaceshipone/) | 2003-12-17 | | | | | Flight test | Rocket-powered climb on the centenary of the Wrights’ first flight |
| [Hubble Servicing Mission 4](https://asd.gsfc.nasa.gov/archive/hubble/news/archive.html) | 2004-01-16 | | | | | Cancellation reversed | NASA cancelled the final repair flight, later reinstated as STS-125 |
| [Rosetta · first attempt](https://www.esa.int/articles/about-us/directorates/science/rosetta/the-making-of-an-ariane-5-launch) | 2004-02-26 | | | | | Scrub | High winds over Kourou grounded Rosetta’s Ariane 5 |
| [Rosetta · second attempt](https://www.esa.int/articles/about-us/directorates/science/27-february) | 2004-02-27 | | | | | Scrub | Missing insulation sent Ariane 5 back to the assembly building |
| [X-43A · Flight 2](https://www.nasa.gov/news-release/nasa-dryden-flight-research-center-news-room-news-releases-nasas-x-43a-proves-hypersonic-scramjet-flight/) | 2004-03-27 | | | | | Research | First successful free flight of NASA’s scramjet demonstrator |
| [SpaceShipOne · first spaceflight](https://scaled.com/portfolio/spaceshipone/) | 2004-06-21 | | | | | Suborbital | Mike Melvill crossed 100 km on the first privately funded human spaceflight |
| [SpaceShipOne · X Prize flight 1](https://scaled.com/portfolio/spaceshipone/) | 2004-09-29 | | | | | Suborbital | First of two qualifying flights above 100 km |
| [SpaceShipOne · X Prize flight 2](https://scaled.com/portfolio/spaceshipone/) | 2004-10-04 | | | | | Suborbital | A second trip to space in five days won the Ansari X Prize |
| [X-43A · Flight 3](https://www3.nasa.gov/specials/armstrong-milestones/) | 2004-11-16 | | | | | Record | The last X-43A reached Mach 9.6 over the Pacific |
| [Virgin Atlantic GlobalFlyer](https://www.si.edu/object/virgin-atlantic-global-flyer%3Anasm_A20070018000) | 2005-02-28 | | | | | Circumnavigation | Steve Fossett flew solo around the world non-stop without refuelling |
| [Airbus A380](https://www.airbus.com/en/products-services/commercial-aircraft/passenger-aircraft/a380) | 2005-04-27 | | | | | Airliner | First flight of the full-length double-deck airliner |
| [AS350 B3 on Everest](https://www.guinnessworldrecords.com/world-records/63069-highest-helicopter-landing) | 2005-05-14 | | | | | Rotorcraft | Didier Delsalle landed on the summit and took off again |
| [STS-114 · Discovery](https://www.nasa.gov/mission/sts-114/) | 2005-07-13 | | | | | Scrub | A fuel sensor failed a check during the Shuttle’s return-to-flight countdown |
| [GlobalFlyer distance record](https://www.si.edu/object/virgin-atlantic-global-flyer%3Anasm_A20070018000) | 2006-02-08 | | | | | Record | Fossett flew around the world from Florida and continued to Bournemouth |
| [Falcon 1 · FalconSat-2](https://www.spaceflightnow.com/falcon/f1/060324failure.html) | 2006-03-24 | | | | | Launch failure | SpaceX’s first rocket fell back towards the Pacific shortly after liftoff |
| [GSLV-F02](https://www.isro.gov.in/ISRO_EN/INSAT_4C.html) | 2006-07-10 | | | | | Launch failure | India lost the INSAT-4C communications satellite on ascent |
| [X-48B](https://www3.nasa.gov/specials/armstrong-milestones/) | 2007-07-20 | | | | | Flight test | First flight of the scale model with a blended wing and body |
| [US Airways 1549](https://www.ntsb.gov/investigations/Pages/DCA09MA026.aspx) | 2009-01-15 | | | | | Emergency | The crew ditched an A320 in the Hudson after bird strikes caused a near-total loss of thrust |
| [Ares I-X · countdown](https://ntrs.nasa.gov/api/citations/20100017233/downloads/20100017233.pdf?attachment=true#page=2) | 2009-10-27 | | | | | Scrub | Ships in the range, a stuck cover and clouds cost the test rocket its launch window |
| [Ares I-X](https://ntrs.nasa.gov/citations/20110011063) | 2009-10-28 | | | | | Rocket test | A single test flight of the Constellation programme’s crew launcher prototype |
| [Boeing 787 Dreamliner](https://www.boeing.com/content/dam/boeing/v2/company/history/pdf/Boeing-Chronology.pdf#page=101) | 2009-12-15 | | | | | Airliner | The first 787 flew from Paine Field in Washington state |
| [Orion Pad Abort 1](https://www.nasa.gov/mission/pad-abort-1/) | 2010-05-06 | | | | | Abort test | The escape system carried a test capsule away from a pad at White Sands |
| [X-51A Waverider · first flight](https://www.af.mil/About-Us/Fact-Sheets/Display/Article/104467/x-51a-waverider/) | 2010-05-26 | | | | | Research | Scramjet-powered flight off the coast of southern California |
| [Solar Impulse HB-SIA](https://www.fai.org/news/ten-years-ago-borschberg-flew-9235m-onboard-solar-impulse) | 2010-07-07 | | | | | Solar power | André Borschberg kept a solar aircraft aloft through the night |
| [SOFIA · first science flight](https://www3.nasa.gov/specials/armstrong-milestones/) | 2010-11-30 | | | | | Research | A telescope aboard a modified Boeing 747SP began airborne observations |
| [GSLV-F06](https://www.isro.gov.in/ISRO_EN/mission_GSLVF06.html?timeline=timeline) | 2010-12-25 | | | | | Launch failure | India’s GSAT-5P communications satellite was lost during launch |
| [Dragon COTS Demo 2+](https://spaceflightnow.com/falcon9/003/120519abort/) | 2012-05-19 | | | | | Pad abort | Falcon 9 shut down half a second before its first launch to the space station |
| [X-48C · first flight](https://www.nasa.gov/aeronautics/x-48-research-all-good-things-must-come-to-an-end/) | 2012-08-07 | | | | | Flight test | The redesigned hybrid wing prototype began its test series |
| [Grasshopper · flight 1](https://en.wikipedia.org/wiki/Falcon_9_prototypes) | 2012-09-21 | | | | | Rocket hop | SpaceX’s prototype lifted 1.8 m and settled back on its legs |
| [Red Bull Stratos](https://www.guinnessworldrecords.com/world-records/107930-first-human-to-break-the-sound-barrier-in-freefall) | 2012-10-14 | | | | | Parachute | Felix Baumgartner broke the sound barrier in free fall over New Mexico |
| [New Shepard · pad escape](https://www.blueorigin.com/news/blue-origin-conducts-successful-pad-escape-test) | 2012-10-19 | | | | | Abort test | First test of the capsule’s escape system from the launch pad in West Texas |
| [Grasshopper · flight 2](https://en.wikipedia.org/wiki/Falcon_9_prototypes) | 2012-11-01 | | | | | Rocket hop | An eight-second hop to 5.4 m |
| [Grasshopper · flight 3](https://en.wikipedia.org/wiki/Falcon_9_prototypes) | 2012-12-17 | | | | | Rocket hop | A 40 m climb and return in under half a minute |
| [Grasshopper · flight 4](https://en.wikipedia.org/wiki/Falcon_9_prototypes) | 2013-03-07 | | | | | Rocket hop | Doubled the previous flight’s height to 80 m |
| [X-48C · final flight](https://www.nasa.gov/aeronautics/x-48-research-all-good-things-must-come-to-an-end/) | 2013-04-09 | | | | | Flight test | Flight 122 closed the combined X-48B and X-48C series |
| [Grasshopper · flight 5](https://en.wikipedia.org/wiki/Falcon_9_prototypes) | 2013-04-17 | | | | | Rocket hop | Climb to 250 m and return in 58 seconds |
| [X-51A Waverider · final flight](https://www.af.mil/About-Us/Fact-Sheets/Display/Article/104467/x-51a-waverider/) | 2013-05-01 | | | | | Research | The fourth and final test met the programme’s hypersonic flight goals |
| [AeroVelo Atlas](https://www.aerovelo.com/mission-log/2015/8/9/aerovelo-officially-awarded-ahs-sikorsky-prize) | 2013-06-13 | | | | | Human power | A 64-second flight by a pedal-powered helicopter won the Sikorsky Prize |
| [Airbus A350-900](https://mediaassets.airbus.com/pm_38_788_788346-gucfgfdly0.pdf#page=4) | 2013-06-14 | | | | | Airliner | First flight of the A350 family |
| [Grasshopper · flight 6](https://en.wikipedia.org/wiki/Falcon_9_prototypes) | 2013-06-14 | | | | | Rocket hop | A 325 m flight tested a new navigation system |
| [Prandtl-D](https://www3.nasa.gov/specials/armstrong-milestones/) | 2013-06-27 | | | | | Research | The experimental glider turned into a bank without a rudder |
| [Proton-M · GLONASS](https://spaceflightnow.com/news/n1307/01proton/) | 2013-07-02 | | | | | Launch failure | The rocket toppled after liftoff with three navigation satellites |
| [Grasshopper · flight 7](https://en.wikipedia.org/wiki/Falcon_9_prototypes) | 2013-08-13 | | | | | Rocket hop | Sideways diversion and return to the launch pad |
| [Grasshopper · flight 8](https://en.wikipedia.org/wiki/Falcon_9_prototypes) | 2013-10-07 | | | | | Rocket hop | Final and highest flight, reaching 744 m above McGregor, Texas |
| [F9R Dev1 · flight 1](https://en.wikipedia.org/wiki/Falcon_9_prototypes) | 2014-04-17 | | | | | Rocket hop | Grasshopper’s successor flew to 250 m |
| [F9R Dev1 · flight 2](https://en.wikipedia.org/wiki/Falcon_9_prototypes) | 2014-05-01 | | | | | Rocket hop | First kilometre-high vertical landing test in the series |
| [F9R Dev1 · flight 3](https://en.wikipedia.org/wiki/Falcon_9_prototypes) | 2014-06-17 | | | | | Rocket hop | First grid fin test during a 1 km hop |
| [F9R Dev1 · flight 5](https://en.wikipedia.org/wiki/Falcon_9_prototypes) | 2014-08-22 | | | | | Flight failure | Flight termination destroyed the prototype over the test range |
| [Alan Eustace’s stratospheric jump](https://www.guinnessworldrecords.com/world-records/107938-highest-freefall-parachute-jump) | 2014-10-24 | | | | | Parachute | A helium balloon lifted Eustace to more than 41 km for his parachute descent |
| [Antares Orb-3 · countdown](https://spaceflightnow.com/2014/10/27/errant-boat-scrubs-antares-launch-from-virginia/) | 2014-10-27 | | | | | Scrub | A boat entered the exclusion zone off Virginia, delaying the Cygnus launch |
| [Antares Orb-3](https://svs.gsfc.nasa.gov/10147) | 2014-10-28 | | | | | Launch failure | An explosion at Wallops destroyed the Cygnus cargo flight shortly after liftoff |
| [VSS Enterprise](https://www.ntsb.gov/investigations/pages/DCA15MA019.aspx) | 2014-10-31 | | | | | Flight failure | SpaceShipTwo broke up over the Mojave Desert, killing co-pilot Michael Alsbury |
| [Orion EFT-1](https://www.nasa.gov/news-release/orion-flight-test-nasa-tv-coverage-reset-for-friday-dec-5/) | 2014-12-04 | | | | | Scrub | Valve problems kept the Delta IV Heavy on the pad until the following day |
| [GSLV Mk III-X · CARE](https://www.isro.gov.in/gslvmk3.html) | 2014-12-18 | | | | | Suborbital | An Indian crew module demonstrator re-entered and splashed down in the Bay of Bengal |
| [Solar Impulse 2 world flight](https://www.fai.org/news/10th-anniversary-solar-impulse-round-the-world-flight) | 2015-03-09 | | | | | Solar power | The solar-powered circumnavigation began in Abu Dhabi |
| [New Shepard NS-1](https://www.blueorigin.com/missions/ns-1) | 2015-04-29 | | | | | Rocket test | First development flight of the reusable suborbital system |
| [Crew Dragon · pad abort](https://www.nasa.gov/news-release/spacex-demonstrates-astronaut-escape-system-for-crew-dragon-spacecraft-2/) | 2015-05-06 | | | | | Abort test | The capsule flew clear of the pad at Cape Canaveral and landed in the Atlantic |
| [Falcon 9 · CRS-7](https://www.nasa.gov/blogs/spacestation/2015/06/28/spacex-crs-7-status/) | 2015-06-28 | | | | | Launch failure | The rocket broke up during a Dragon cargo launch to the space station |
| [Solar Impulse 2 Pacific leg](https://impulse-foundation.com/exploration/solar-impulse/adventure/leg-8-nagoya-to-hawaii) | 2015-06-29 | | | | | Solar power | André Borschberg flew from Nagoya to Hawaii without stopping |
| [Airbus E-Fan](https://flyer.co.uk/airbus-e-fan-completes-channel-flight/) | 2015-07-10 | | | | | Electric flight | The twin-motor electric aircraft crossed the Channel from Lydd to Calais |
| [Prandtl-D No. 3](https://www3.nasa.gov/specials/armstrong-milestones/) | 2015-10-28 | | | | | Research | First flight of the enlarged glider with a 25-foot wingspan |
| [New Shepard NS-3](https://www.blueorigin.com/missions/ns-3) | 2016-01-22 | | | | | Suborbital | The same booster flew to space and landed again |
| [Falcon 9 · SES-9](https://spaceflightnow.com/2016/02/29/falcon-9-grounded-again-after-last-second-abort/) | 2016-02-28 | | | | | Pad abort | All nine engines started then shut down on the third attempt |
| [New Shepard NS-4](https://www.blueorigin.com/missions/ns-4) | 2016-04-02 | | | | | Suborbital | A third flight to space on the same hardware |
| [RLV-TD · HEX](https://www.isro.gov.in/SpaceOnWheels.html) | 2016-05-23 | | | | | Flight test | India’s winged demonstrator glided back through the atmosphere at hypersonic speed |
| [New Shepard NS-5](https://www.blueorigin.com/missions/ns-5) | 2016-06-19 | | | | | Landing test | The capsule landed with just two of three parachutes deployed |
| [Solar Impulse 2 Atlantic leg](https://impulse-foundation.com/exploration/solar-impulse/adventure/leg-15-new-york-to-seville) | 2016-06-20 | | | | | Solar power | Bertrand Piccard crossed from New York to Seville using solar power |
| [Falcon 9 · Amos-6](https://spaceflightnow.com/2016/09/01/spacex-rocket-and-israeli-satellite-destroyed-in-launch-pad-explosion/) | 2016-09-01 | | | | | Ground failure | An explosion destroyed the launcher and satellite during preparations for a static fire |
| [New Shepard NS-6](https://www.blueorigin.com/missions/ns-6) | 2016-10-05 | | | | | Abort test | In-flight capsule escape followed by a successful booster landing |
| [MAXUS 9](https://www.esa.int/Enabling_Support/Space_Engineering_Technology/Shaping_the_Future/Supersonic_parachute_test_on_a_MAXUS_flight) | 2017-04-07 | | | | | Sounding rocket | A supersonic parachute experiment flew from Esrange in Sweden |
| [Ariane 5 · VA239](https://spaceflightnow.com/2017/09/05/video-ariane-5-countdown-halted-after-engine-start/) | 2017-09-05 | | | | | Pad abort | The main engine shut down before booster ignition with two satellites aboard |
| [New Shepard NS-7](https://www.blueorigin.com/missions/ns-7) | 2017-12-12 | | | | | Suborbital | First flight of Crew Capsule 2.0 |
| [New Shepard NS-8](https://www.blueorigin.com/missions/ns-8) | 2018-04-29 | | | | | Suborbital | The NS-7 vehicle flew again and the capsule reached 107 km |
| [ISRO crew escape system](https://www.isro.gov.in/SpaceOnWheels.html) | 2018-07-05 | | | | | Abort test | A pad abort trial at Sriharikota ended with recovery of the test capsule |
| [Zephyr S](https://www.airbus.com/sites/g/files/jlcbta136/files/b89084d5fc46b9d30329bbb8ae900ed6_Photo-Release-UAS-25072018-ENG.pdf#page=1) | 2018-07-11 | | | | | Solar power | The uncrewed aircraft spent more than two weeks aloft after launch in Arizona |
| [New Shepard NS-9](https://www.blueorigin.com/missions/ns-9) | 2018-07-18 | | | | | Abort test | The escape motor fired at high altitude after booster separation |
| [Parker Solar Probe](https://science.nasa.gov/blogs/parker-solar-probe/2018/08/11/parker-solar-probe-new-launch-date-is-aug-12/) | 2018-08-11 | | | | | Scrub | A launch limit violation put Delta IV Heavy on hold until the window closed |
| [Perlan 2](https://perlanproject.org/perlan-2-soars-above-76000-feet/) | 2018-09-02 | | | | | Glider | The glider climbed above 76,000 feet in mountain waves over Patagonia |
| [Soyuz MS-10](https://www.nasa.gov/blogs/stationreport/2018/10/11/iss-daily-summary-report-10-11-2018/) | 2018-10-11 | | | | | Launch abort | Alexey Ovchinin and Nick Hague landed safely after a booster malfunction |
| [VSS Unity VP-03](https://bynder.virgingalactic.com/m/75f84c450bde5827/original/Virgin-Galactic-Fact-Sheet-JAN-2024.pdf#page=3) | 2018-12-13 | | | | | Suborbital | First Unity flight above the US 50-mile astronaut threshold |
| [New Shepard NS-10](https://www.blueorigin.com/missions/ns-10) | 2019-01-23 | | | | | Research | Eight NASA payloads rode into microgravity |
| [VSS Unity VF-01](https://bynder.virgingalactic.com/m/75f84c450bde5827/original/Virgin-Galactic-Fact-Sheet-JAN-2024.pdf#page=3) | 2019-02-22 | | | | | Suborbital | Beth Moses joined two pilots to evaluate the passenger cabin |
| [New Shepard NS-11](https://www.blueorigin.com/missions/ns-11) | 2019-05-02 | | | | | Research | Fifth flight of the same rocket, carrying 38 experiments |
| [Orion Ascent Abort-2](https://www.nasa.gov/mission/ascent-abort-2/) | 2019-07-02 | | | | | Abort test | A supersonic escape trial off the Florida coast |
| [Chandrayaan-2](https://www.isro.gov.in/CHANDRAYAAN%20_2_LAUNCH_RESCHEDULED.html) | 2019-07-15 | | | | | Scrub | India halted the lunar countdown after spotting a fault about an hour before launch |
| [Starhopper · first free flight](https://www.space.com/spacex-starship-key-milestones) | 2019-07-25 | | | | | Rocket hop | The untethered prototype rose about 20 m at Boca Chica |
| [Starhopper · final hop](https://www.space.com/spacex-starship-key-milestones) | 2019-08-27 | | | | | Rocket hop | A 150 m climb and sideways transfer to a separate landing pad |
| [Starliner · pad abort](https://www.nasa.gov/news-release/boeings-starliner-completes-pad-abort-test-for-commercial-crew/) | 2019-11-04 | | | | | Abort test | The uncrewed capsule landed at White Sands under two main parachutes |
| [New Shepard NS-12](https://www.blueorigin.com/missions/ns-12) | 2019-12-11 | | | | | Research | The ninth commercial payload flight carried the programme’s 100th customer |
| [Crew Dragon · in-flight abort](https://www.nasa.gov/missions/station/commercial-crew/nasa-coverage-of-spacex-crew-dragon-launch-escape-test/) | 2020-01-19 | | | | | Abort test | Dragon separated from a Falcon 9 during ascent and splashed down safely |
| [Crew Dragon Demo-2](https://www.nasa.gov/blogs/stationreport/2020/05/27/iss-daily-summary-report-5-27-2020/) | 2020-05-27 | | | | | Scrub | Weather delayed the first crewed Dragon launch from Florida |
| [Starship SN5](https://www.space.com/spacex-starship-key-milestones) | 2020-08-04 | | | | | Rocket hop | A 150 m climb followed by a sideways move to the landing pad |
| [Delta IV Heavy · NROL-44](https://spaceflightnow.com/2020/10/01/delta-4-heavy-launch-aborted-at-t-minus-7-seconds/) | 2020-08-29 | | | | | Pad abort | A pressure regulator problem halted the count after one main engine lit |
| [Starship SN6](https://www.spacex.com/launches/starship-sn6) | 2020-09-03 | | | | | Rocket hop | Second prototype to complete the 150 m flight |
| [New Shepard NS-13](https://www.blueorigin.com/missions/ns-13) | 2020-10-13 | | | | | Suborbital | NASA tested sensors for descent and landing on the booster’s seventh flight |
| [Starship SN8](https://www.spacex.com/content) | 2020-12-09 | | | | | Landing failure | First high-altitude belly-flop descent ended in a hard landing |
| [VSS Unity VF-02](https://en.wikipedia.org/wiki/VSS_Unity) | 2020-12-12 | | | | | Flight abort | The crew glided back after an aborted ignition |
| [New Shepard NS-14](https://www.blueorigin.com/missions/ns-14) | 2021-01-14 | | | | | Suborbital | First flight of an upgraded passenger cabin ahead of crewed tests |
| [Starship SN9](https://www.spacex.com/updates/starship-sn9-flight-test) | 2021-02-02 | | | | | Landing failure | The vehicle failed to complete its flip to vertical before impact |
| [Starship SN10](https://www.spacex.com/content) | 2021-03-03 | | | | | Flight test | The vehicle landed upright but exploded minutes later |
| [Starship SN11](https://www.elonx.net/list-of-starship-test-flights/) | 2021-03-30 | | | | | Flight failure | Loss during the landing manoeuvre in thick fog |
| [New Shepard NS-15](https://www.blueorigin.com/missions/ns-15) | 2021-04-14 | | | | | Suborbital | Boarding and recovery rehearsal around an uncrewed flight |
| [VSS Unity 21](https://bynder.virgingalactic.com/m/75f84c450bde5827/original/Virgin-Galactic-Fact-Sheet-JAN-2024.pdf#page=3) | 2021-05-22 | | | | | Suborbital | First Unity spaceflight from Spaceport America in New Mexico |
| [VSS Unity 22](https://bynder.virgingalactic.com/m/75f84c450bde5827/original/Virgin-Galactic-Fact-Sheet-JAN-2024.pdf#page=3) | 2021-07-11 | | | | | Suborbital | Two pilots and four mission specialists evaluated the passenger experience |
| [New Shepard NS-16](https://www.blueorigin.com/missions/ns-16) | 2021-07-20 | | | | | Suborbital | Wally Funk, Oliver Daemen and the Bezos brothers flew on the first crewed trip |
| [Starliner OFT-2](https://www.nasa.gov/blogs/commercialcrew/2021/08/03/nasa-boeing-standing-down-on-aug-4-starliner-launch-attempt/) | 2021-08-03 | | | | | Scrub | Unexpected valve readings stopped the uncrewed flight to the space station |
| [Zara Rutherford’s Shark UL](https://www.guinnessworldrecords.com/world-records/674438-youngest-person-to-circumnavigate-by-aircraft-solo-female) | 2021-08-18 | | | | | Circumnavigation | Rutherford flew west from Belgium on a solo microlight journey around the world |
| [New Shepard NS-17](https://www.blueorigin.com/missions/ns-17) | 2021-08-26 | | | | | Research | Second flight of NASA’s lunar landing sensor experiment |
| [Firefly Alpha · first flight](https://spaceflightnow.com/2021/09/03/fireflys-alpha-rocket-explodes-on-inaugural-test-launch/) | 2021-09-02 | | | | | Launch failure | The launcher broke up during its maiden climb from Vandenberg |
| [Spirit of Innovation](https://www.rolls-royce.com/media/press-releases/2021/15-09-2021-rr-all-electric-spirit-of-innovation-takes-to-the-skies-for-the-first-time.aspx) | 2021-09-15 | | | | | Electric flight | Rolls-Royce began flight tests with a 400 kW electric aircraft |
| [New Shepard NS-18](https://www.blueorigin.com/missions/ns-18) | 2021-10-13 | | | | | Suborbital | William Shatner flew with three other passengers |
| [Spirit of Innovation speed run](https://www.rolls-royce.com/media/press-releases/2022/20-01-2022-the-spirit-of-innovation-officially-breaks-speed-record.aspx) | 2021-11-16 | | | | | Record | The electric aircraft averaged 555.9 km/h over a 3 km course |
| [New Shepard NS-19](https://www.blueorigin.com/missions/ns-19) | 2021-12-11 | | | | | Suborbital | First six-person flight, including Alan Shepard’s daughter Laura |
| [Mack Rutherford’s Shark](https://www.guinnessworldrecords.com/news/2022/8/mack-rutherford-becomes-youngest-pilot-to-fly-solo-around-the-world-714440) | 2022-03-23 | | | | | Circumnavigation | Rutherford set off from Bulgaria to circle the globe solo in a microlight |
| [New Shepard NS-20](https://www.blueorigin.com/missions/ns-20) | 2022-03-31 | | | | | Suborbital | Blue Origin engineer Gary Lai flew with five other passengers |
| [Luna 25, 26 and 27](https://www.esa.int/media-advisories/news-media/media/media-advisories/n-16-2022-redirecting-esa-programmes-in-response-to-geopolitical-crisis) | 2022-04-13 | | | | | Cancelled partnership | ESA withdrew from three planned collaborations with Russia on lunar exploration |
| [New Shepard NS-21](https://www.blueorigin.com/news/new-shepard-ns-32-mission) | 2022-06-04 | | | | | Suborbital | Evan Dick returned to space, this time with Katya Echazarreta and four others |
| [ExoMars 2022](https://agenceurope.eu/en/bulletin/article/12993/28/esa-council-terminates-cooperation-with-roscosmos-for-exomars-mission) | 2022-07-12 | | | | | Cancelled partnership | ESA ended the joint rover and landing platform mission with Roscosmos |
| [New Shepard NS-22](https://www.blueorigin.com/missions/ns-22) | 2022-08-04 | | | | | Suborbital | First space travellers from Egypt and Portugal |
| [Artemis I · second attempt](https://www.nasa.gov/blogs/artemis/2022/09/03/artemis-i-launch-attempt-scrubbed/) | 2022-09-03 | | | | | Scrub | A liquid hydrogen leak stopped core-stage fuelling |
| [New Shepard NS-23](https://www.blueorigin.com/missions/ns-23) | 2022-09-12 | | | | | Launch abort | The escape system saved the uncrewed capsule after a booster failure |
| [Eviation Alice](https://www.magnix.aero/detail/magnix-powers-eviation-s-all-electric-alice-aircraft-for-historic-first-flight) | 2022-09-27 | | | | | Electric flight | The electric commuter aircraft flew for eight minutes at Moses Lake, Washington |
| [Vikram-S · Prarambh](https://www.isro.gov.in/mission_prarambh.html) | 2022-11-18 | | | | | Suborbital | Skyroot’s privately developed rocket flew from Sriharikota |
| [GeoCarb](https://assets.science.nasa.gov/content/dam/science/esd/earth-observer/2022/EO%20Nov-Dec%202022-Color%20508_0.pdf#page=30) | 2022-11-28 | | | | | Cancelled mission | NASA announced plans to end development of the greenhouse gas observatory |
| [ZeroAvia Dornier 228](https://zeroavia.com/do228-first-flight/) | 2023-01-19 | | | | | Flight test | A test flight at Kemble used a hydrogen-electric motor on one wing |
| [Mitsubishi SpaceJet](https://www.mhi.com/notice/notice_230207.html) | 2023-02-07 | | | | | Cancelled programme | Mitsubishi halted development of Japan’s regional passenger jet |
| [H3 test flight 1](https://www.jaxa.jp/press/2023/02/20230217-1_j.html) | 2023-02-17 | | | | | Pad abort | An automated check blocked booster ignition on Japan’s new launcher |
| [Crew Dragon Crew-6](https://www.nasa.gov/blogs/crew-6/2023/03/01/nasa-spacex-move-forward-with-march-2-launch-to-space-station/) | 2023-02-27 | | | | | Scrub | An unusual reading in the ignition fluid supply halted the countdown |
| [Juice](https://esoc.esa.int/looking-back-juice-launch-esa-mission-control) | 2023-04-13 | | | | | Scrub | Lightning risk at Kourou delayed the Jupiter probe by a day |
| [Starship Flight 1 · countdown](https://spaceflightnow.com/2023/04/17/spacexs-starship-test-flight-delayed-until-thursday-after-valve-problem/) | 2023-04-17 | | | | | Scrub | A valve problem on Super Heavy delayed the first integrated flight |
| [Starship Flight 1](https://www.spacex.com/launches/starship-flight-1/) | 2023-04-20 | | | | | Launch failure | First integrated flight ended before stage separation |
| [Falcon Heavy · ViaSat-3 Americas](https://spaceflightnow.com/2023/04/28/spacex-clears-falcon-heavy-for-liftoff-after-launch-pad-lightning-strike/) | 2023-04-27 | | | | | Scrub | Lightning struck the pad tower during a storm that grounded Falcon Heavy |
| [Falcon Heavy · ViaSat-3 retry](https://spaceflightnow.com/2023/04/28/falcon-9-falcon-heavy-o3b-mpower-viasat-americas/) | 2023-04-28 | | | | | Scrub | A last-minute stop prevented a second SpaceX launch that evening |
| [VSS Unity 25](https://bynder.virgingalactic.com/m/75f84c450bde5827/original/Virgin-Galactic-Fact-Sheet-JAN-2024.pdf#page=3) | 2023-05-25 | | | | | Suborbital | Six people flew the final assessment before commercial service |
| [Galactic 01](https://bynder.virgingalactic.com/m/75f84c450bde5827/original/Virgin-Galactic-Fact-Sheet-JAN-2024.pdf#page=4) | 2023-06-29 | | | | | Suborbital | Virgin Galactic’s first commercial flight carried an Italian research team |
| [Ariane 5 · final flight](https://spaceflightnow.com/2023/07/04/europes-workhorse-ariane-5-rocket-to-retire-after-27-years-service/) | 2023-07-04 | | | | | Scrub | Weather delayed the European launcher’s farewell by a day |
| [Janus](https://science.nasa.gov/blogs/janus/2023/07/11/nasa-to-store-janus-spacecraft-mission-to-study-asteroid-systems/) | 2023-07-11 | | | | | Cancelled mission | NASA ordered the twin probes stored after a delay put their asteroid targets out of reach |
| [Galactic 02](https://investors.virgingalactic.com/news/news-details/2023/Virgin-Galactic-Broadens-Access-to-Space-with-First-Private-Astronaut-Mission-Galactic-02/default.aspx) | 2023-08-10 | | | | | Suborbital | A mother and daughter flew together on the first private astronaut service |
| [H-IIA F47 · XRISM and SLIM](https://uk.investing.com/news/world-news/japan-suspends-launch-of-rocket-carrying-moon-lander-because-of-winds-3135919) | 2023-08-28 | | | | | Scrub | Strong winds above Tanegashima delayed a telescope and Moon lander |
| [Galactic 03](https://bynder.virgingalactic.com/m/75f84c450bde5827/original/Virgin-Galactic-Fact-Sheet-JAN-2024.pdf#page=4) | 2023-09-08 | | | | | Suborbital | Beth Moses accompanied three private passengers aboard Unity |
| [Galactic 04](https://bynder.virgingalactic.com/m/75f84c450bde5827/original/Virgin-Galactic-Fact-Sheet-JAN-2024.pdf#page=4) | 2023-10-06 | | | | | Suborbital | Namira Salim flew with Ron Rosano and Trevor Beattie |
| [Gaganyaan TV-D1](https://www.isro.gov.in/media_isro/pdf/AnnualReport/Annual_Report_2023_24_English.pdf#page=76) | 2023-10-21 | | | | | Abort test | The crew escape system separated in flight for a Bay of Bengal recovery |
| [Galactic 05](https://bynder.virgingalactic.com/m/75f84c450bde5827/original/Virgin-Galactic-Fact-Sheet-JAN-2024.pdf#page=4) | 2023-11-02 | | | | | Research | Alan Stern and Kellie Gerardi conducted research on board Unity |
| [Starship Flight 2](https://www.spacex.com/launches/starship-flight-2/) | 2023-11-18 | | | | | Flight test | Hot staging separated the vehicles before both were lost |
| [Virgin Atlantic Flight100](https://www.gov.uk/government/news/the-future-of-flight-takes-off-as-virgin-airliner-crosses-atlantic-solely-powered-by-sustainable-aviation-fuel) | 2023-11-28 | | | | | Flight test | A Boeing 787 flew from Heathrow to New York on 100% sustainable aviation fuel |
| [New Shepard NS-24](https://www.blueorigin.com/missions/ns-24) | 2023-12-19 | | | | | Suborbital | Return to flight with research payloads after the NS-23 abort |
| [Galactic 06](https://investors.virgingalactic.com/news/news-details/2024/Virgin-Galactic-Completes-11th-Successful-Spaceflight/default.aspx) | 2024-01-26 | | | | | Suborbital | Private astronauts occupied all four seats in Unity’s cabin for the first time |
| [KAIROS · flight 1](https://www.investing.com/news/world-news/japans-space-one-kairos-rocket-explodes-on-inaugural-flight-3335207) | 2024-03-13 | | | | | Launch failure | Space One’s first orbital attempt ended seconds after liftoff in Japan |
| [Starship Flight 3](https://www.spacex.com/launches/starship-flight-3/) | 2024-03-14 | | | | | Flight test | First Starship atmospheric re-entry, with contact lost during descent |
| [Soyuz MS-25](https://www.nasa.gov/blogs/spacestation/2024/03/21/nasa-science-to-launch-on-spacexs-dragon-soyuz-crew-launch-update/) | 2024-03-21 | | | | | Scrub | A low voltage reading triggered an automatic stop at Baikonur |
| [Boom XB-1 · first flight](https://boomsupersonic.com/news/inaugural-first-flight-xb1-supersonic-demonstrator) | 2024-03-22 | | | | | Flight test | The supersonic demonstrator made its maiden flight at Mojave |
| [Starliner Crew Flight Test · first attempt](https://www.nasa.gov/blogs/commercialcrew/2024/05/07/nasas-boeing-crew-flight-test-targets-new-launch-date-2/) | 2024-05-06 | | | | | Scrub | An oscillating valve on the Centaur upper stage halted the countdown |
| [New Shepard NS-25](https://www.blueorigin.com/missions/ns-25) | 2024-05-19 | | | | | Suborbital | Former US astronaut candidate Ed Dwight reached space |
| [Starliner Crew Flight Test · second attempt](https://www.nasa.gov/blogs/spacestation/2024/06/01/nasa-boeing-crew-flight-test-launch-scrubs-saturday/) | 2024-06-01 | | | | | Scrub | A ground computer failed to enter the required launch configuration |
| [dearMoon](https://www.space.com/japanese-billionaire-cancels-spacex-starship-moon-dearmoon-flight) | 2024-06-01 | | | | | Cancelled mission | Yusaku Maezawa called off the proposed Starship flight around the Moon with artists |
| [Starship Flight 4](https://www.spacex.com/launches/starship-flight-4/) | 2024-06-06 | | | | | Flight test | Booster and ship both reached the water under control |
| [Galactic 07](https://en.wikipedia.org/wiki/VSS_Unity) | 2024-06-08 | | | | | Suborbital | Final powered Unity flight of the 2024 series |
| [New Shepard NS-26](https://www.blueorigin.com/missions/ns-26) | 2024-08-29 | | | | | Suborbital | Researcher Rob Ferl flew with five other passengers |
| [OSAM-1](https://www.nasa.gov/mission/on-orbit-servicing-assembly-and-manufacturing-1/) | 2024-10-01 | | | | | Cancelled mission | NASA began shutting down its robotic satellite servicing and refuelling project |
| [Starship Flight 5](https://www.spacex.com/launches/starship-flight-5/) | 2024-10-13 | | | | | Landing test | The launch tower caught the returning Super Heavy booster for the first time |
| [New Shepard NS-27](https://www.blueorigin.com/missions/ns-27) | 2024-10-23 | | | | | Rocket test | The second vehicle cleared to carry people made its debut with 12 payloads |
| [Starship Flight 6](https://www.spacex.com/launches/starship-flight-6/) | 2024-11-19 | | | | | Flight test | An engine restarted in space while the booster diverted to the Gulf |
| [New Shepard NS-28](https://www.blueorigin.com/missions/ns-28) | 2024-11-22 | | | | | Suborbital | Science presenter Emily Calandrelli flew with returning passengers Sharon and Marc Hagle |
| [KAIROS · flight 2](https://en.wikipedia.org/wiki/Space_One_KAIROS) | 2024-12-18 | | | | | Launch failure | A second attempt from Spaceport Kii ended during ascent |
| [New Glenn NG-1](https://www.blueorigin.com/news/new-glenn-ng-1-mission) | 2025-01-13 | | | | | Scrub | Ice in a purge line halted the first attempt to launch New Glenn |
| [Starship Flight 7](https://www.spacex.com/launches/starship-flight-7/) | 2025-01-16 | | | | | Flight failure | The tower caught the booster, but the new upper stage broke up on ascent |
| [Boom XB-1 · Mach 1](https://boomsupersonic.com/news/boom-achieves-supersonic-flight) | 2025-01-28 | | | | | Flight test | The demonstrator broke the sound barrier for the first time |
| [New Shepard NS-29](https://www.blueorigin.com/missions/ns-29) | 2025-02-04 | | | | | Research | Capsule rotation gave experiments about two minutes of simulated lunar gravity |
| [New Shepard NS-30](https://www.blueorigin.com/missions/ns-30) | 2025-02-25 | | | | | Suborbital | Jesús Calleja joined returning passenger Lane Bess on the tenth crewed flight |
| [Starship Flight 8 · countdown](https://spaceflightnow.com/launch/starship-flight-8/) | 2025-03-03 | | | | | Scrub | A Super Heavy issue stopped the countdown at Starbase |
| [Starship Flight 8](https://www.spacex.com/launches/starship-flight-8/) | 2025-03-06 | | | | | Flight failure | A third booster catch accompanied another upper-stage loss |
| [SPHEREx and PUNCH](https://science.nasa.gov/blogs/spherex/2025/03/10/nasas-spherex-punch-launch-scrubs-due-to-weather-data-flow-issue-2/) | 2025-03-10 | | | | | Scrub | Weather and a data flow problem held up the shared Falcon 9 launch |
| [Crew Dragon Crew-10](https://www.nasa.gov/blogs/commercialcrew/2025/03/12/nasas-spacex-crew-10-scrubbed-due-to-ground-system-issue/) | 2025-03-12 | | | | | Scrub | A hydraulic problem in a ground support arm delayed the crew’s departure |
| [Spectrum · Going Full Spectrum](https://isaraerospace.com/press/isar-aerospace-lifts-off-successfully-during-first-test-flight-of-orbital-launch-vehicle) | 2025-03-30 | | | | | Launch failure | Isar Aerospace’s first flight from Andøya ended after about 30 seconds |
| [New Shepard NS-31](https://www.blueorigin.com/missions/ns-31) | 2025-04-14 | | | | | Suborbital | Six women flew together, including aerospace engineer Aisha Bowe |
| [Starship Flight 9](https://www.spacex.com/launches/starship-flight-9/) | 2025-05-27 | | | | | Flight test | First reflight of a Super Heavy booster |
| [New Shepard NS-32](https://www.blueorigin.com/missions/ns-32) | 2025-05-31 | | | | | Suborbital | Teacher Aymette Medina Jorge and radiologist Gretchen Green flew together |
| [New Shepard NS-33](https://www.blueorigin.com/missions/ns-33) | 2025-06-29 | | | | | Suborbital | Allie and Carl Kuehner shared the capsule with four other passengers |
| [New Shepard NS-34](https://www.blueorigin.com/missions/ns-34) | 2025-08-03 | | | | | Suborbital | Meteorologist Deborah Martorell joined five fellow passengers |
| [Starship Flight 10](https://www.spacex.com/launches/starship-flight-10/) | 2025-08-26 | | | | | Flight test | Starship deployed simulated satellites before splashdown in the Indian Ocean |
| [New Shepard NS-35](https://www.blueorigin.com/missions/ns-35) | 2025-09-18 | | | | | Research | More than 40 student, NASA and commercial payloads flew from West Texas |
| [New Shepard NS-36](https://www.blueorigin.com/missions/ns-36) | 2025-10-08 | | | | | Suborbital | The six-person flight brought the programme to 80 individual space travellers |
| [Starship Flight 11](https://www.spacex.com/launches/starship-flight-11/) | 2025-10-13 | | | | | Flight test | The final second-generation ship tested a banked turn during descent |
| [X-59 Quesst · first flight](https://www.nasa.gov/aeronautics/x-59-first-supersonic-flight/) | 2025-10-28 | | | | | Flight test | NASA began testing its quiet supersonic research aircraft in flight |
| [New Glenn NG-2 · clouds](https://spaceflightnow.com/2025/11/08/live-coverage-blue-origin-to-launch-nasas-mars-bound-escapade-mission/) | 2025-11-09 | | | | | Scrub | Clouds over Florida delayed the twin ESCAPADE Mars probes |
| [New Glenn NG-2 · space weather](https://spaceflightnow.com/2025/11/11/live-coverage-blue-origin-targets-nov-12-new-glenn-launch-following-weekend-weather-scrub/) | 2025-11-12 | | | | | Scrub | Elevated solar activity blocked the next attempt to send ESCAPADE to Mars |
| [New Shepard NS-37](https://www.blueorigin.com/missions/ns-37) | 2025-12-20 | | | | | Suborbital | Michaela Benthaus became the first wheelchair user to fly to space |
| [New Shepard NS-38](https://www.blueorigin.com/missions/ns-38) | 2026-01-22 | | | | | Suborbital | Six passengers flew the first New Shepard mission of 2026 |
| [Starship Flight 12](https://www.spacex.com/launches/starship-flight-12/) | 2026-05-22 | | | | | Flight test | First flight of the V3 ship and booster from Starbase Pad 2 |
| [X-59 Quesst · first supersonic flight](https://www.nasa.gov/aeronautics/x-59-first-supersonic-flight/) | 2026-06-05 | | | | | Flight test | Jim Less reached Mach 1.1 on a flight from Edwards |
| [Starship Flight 13](https://www.spacex.com/launches/starship-flight-13/) | 2026-07-24 | | | | | Flight test | The ship remained intact after a soft splashdown in the Indian Ocean |

## Satellites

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

The satellite table’s **1,670 rows** cover **15,826 Earth-orbit records** across the [bundled TLE catalogue](data/satellites.tle.gz) and [Starlink V3 supplement](data/starlink-v3.json), nine [planetary and lunar orbiters](src/spacecraft/orbiters.js), nine additional model assignments and three replay-only payloads. All 15,826 bundled records have a viewer model. The viewer labels 186 unidentified objects with [launch examples](src/spacecraft/catalogue-matches.js). The live catalogue changes with each refresh. Search by name or NORAD number in SolSim to find individual fleet members.

- **Reading the list** — ISS and planetary orbiters come first, then detailed models, representative designs, large catalogue families and individual entries. Each block is alphabetical. A number after · is a NORAD ID. × gives the number of spacecraft in a group. A date range spans its earliest and latest launches.
- **Grouping** — Repeated designs and bulk series share rows. Generic series use the catalogue name prefix. Unnamed objects from the same launch share its international designator. Counts cover the bundled members only unless marked otherwise.
- **Dead/retired** — ✓ marks a nonoperational or deorbited spacecraft, or a fully retired group. A blank means at least one spacecraft remains in service, including partial, standby, spare and extended service under [CelesTrak’s status definitions](https://celestrak.org/satcat/status.php). Four groups have retired members, with one each in Planet Dove (Flock), Starlink V2 Mini (other launches) and JILIN, and two in Starlink V1. Orbiting body gives the simulated or historical host, even after a mission ended.
- **Launch mission added** — ✓ marks a playable launch. [Starlink 6-2](src/spacecraft/missions.js) lets you follow any of its [21 payloads](data/starlink62.json). Eighteen transition to catalogue orbits and three have replay-only paths. [Starlink Group 31-3](#starlink-group-31-3-replay) covers all 24 V3 deployments. The ISS model does not imply an assembly launch replay.
- **High quality model** — ✓ marks a [dedicated model](public/spacecraft/credits.md). ✓ shared marks detailed designs reused across a family. BeiDou uses detailed designs for 28 MEO and three IGSO spacecraft in the third generation and illustrative platforms for the other eight. Illustrative entries use approximate geometry. **Launch example** shows a representative payload from the same launch when the individual object is unidentified. ISS module records show the station assembly. **†** means a [model assignment](src/spacecraft/satellite-models.js) exists without a bundled orbit record. Replay vehicles and spent stages are covered by the mission table.

The three [Starlink V3 launch groups](https://space.skyrocket.de/doc_sdat/starlink-v3.htm) use [CelesTrak supplemental elements](https://celestrak.org/NORAD/elements/supplemental/) derived from SpaceX ephemerides. The 24 December 2026 snapshot has 52 six-digit NORAD IDs and 24 temporary SupGP identifiers for Group 31-3. Search for “Starlink V3” to find all 76 spacecraft by launch group. The viewer uses the bundled snapshot offline and keeps the selected spacecraft in view when a refresh replaces its temporary ID with a NORAD number. For Group 31-3, choose **Watch selected release** in Mission control to see a specific deployment. The [published flight timeline](https://www.spacex.com/launches/starship-flight-16/) sets the deployment window. Individual release times, order, early trajectories and hardware dimensions are estimates. Suborbital test payloads are excluded.

Launch dates and status use [CelesTrak SATCAT](https://celestrak.org/pub/satcat.csv), consulted 22 December 2026, matched by NORAD ID and checked against each bundled launch designator. See the [field definitions](https://celestrak.org/satcat/satcat-format.php). Historical launch dates in the proposed backlog use the same catalogue or the linked mission records. Replays use the [simulator’s mission definitions](src/spacecraft/missions.js).

The planetary and lunar orbiter views are illustrative. See NASA’s [Mars Odyssey](https://science.nasa.gov/mission/odyssey/), [MAVEN](https://science.nasa.gov/mission/maven/), [Juno](https://science.nasa.gov/mission/juno/), [Cassini](https://science.nasa.gov/mission/Cassini/) and [LRO](https://science.nasa.gov/mission/lro/) records and ESA’s [Trace Gas Orbiter](https://www.esa.int/missions/about-us/directorates/human-and-robotic-exploration/mars/exomars/trace-gas-orbiter) for mission context.
