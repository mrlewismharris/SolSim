# Orbit

A Go HTTP server serves a Three.js ISS simulator. Open http://127.0.0.1:8080 after starting it from this folder.

On this Windows checkout, run `./run.ps1` in PowerShell. It prefers the workspace Go installation under .tools and builds the browser assets. For a fresh checkout use Go 1.23+ and Node 22+ with the following commands.

    npm ci
    npm run build
    go run .

To use a different address, pass `-addr 127.0.0.1:8090` to the Go program. For browser checks, start the app on the default port and run `npm test` with Microsoft Edge installed. The tests save captures under screenshots/.

## Using the simulator

The clock opens UTC date, pause, direction and speed controls. The Live button synchronises to the system clock. Drag the scene to move the camera and scroll or use the vertical slider to change field of view. Bird’s eye remains pointed down. In Ground view select the coordinates to set an observer or choose the point beneath the station. ISS lock centres the sightline even below the horizon, where the station is hidden by Earth.

## Data and limitations

- The server requests [CelesTrak ISS elements](https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE) every two hours. A bundled snapshot is available before the first successful refresh. The information dialog shows the element epoch. Satellite.js uses SGP4 to estimate motion. The warning appears beyond three days from the epoch. Beyond 30 days the simulation omits drag. Past and future positions are illustrative away from the epoch, without historical state vectors, reboosts or manoeuvres.
- [NASA/JSC/Integrated Graphics, Operations, and Analysis Laboratory](https://science.nasa.gov/3d-resources/international-space-station-iss-d-igoal/) provided the ISS model. Geometry was simplified, textures resized and the file compressed for browser use. Station attitude and panel orientation are illustrative. Direct light follows the simulated Sun, scaling with the visible fraction of its disc above Earth's limb. A filtered 2048 × 2048 shadow map models self-shadowing. Earthshine and sunrise colouring are approximations.
- [Solar System Scope](https://www.solarsystemscope.com/textures/) Earth, cloud, night and Moon textures are blended and shaded under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The three 8K Earth maps are compressed as AVIF. Clouds are static.
- Orbital views stream the visible area from [NASA GIBS](https://earthdata.nasa.gov/gibs). Blue Marble Shaded Relief supplies regional detail, Landsat WELD true colour (2000 composite) supplies close-ups over land, and VIIRS Night Lights (2016) supplies city lights. These are reference images independent of simulation time. The renderer falls back to the local maps for missing tiles, wide views and playback faster than 10×. Up to four tiles download concurrently and the last 48 decoded tiles are cached. Two geographically aligned texture sets blend over about 620 ms when detail changes. Use `npm run test:tiles` with the server running to test delayed downloads, failed requests, zoom reversals and orbit drags in Edge.
- Astronomy Engine supplies Sun and Moon positions, equatorial rotations and apparent sidereal time. Ground scenery is procedural. Observer geometry uses a spherical Earth approximation. The map uses Natural Earth via world-atlas.
- Star data adapted from [David Nash / Astronexus, HYG 4.1](https://github.com/astronexus/HYG-Database/tree/main/hyg). The converted catalogue in `public/hyg-v41.bin` is distributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). To rebuild it, run `python scripts/stars.py path/to/hygdata_v41.csv`. The script omits the Sun, sorts by apparent magnitude, fills missing colour indices and packs eight fields per star as 32-bit floats.
- Star positions include linear motion from J2000, precession, nutation and Earth rotation. The renderer uses magnitude and colour index for an approximate visual appearance and reveals fainter stars when zooming. It omits annual parallax, aberration and atmospheric refraction. At extreme zoom the field may contain no catalogued stars.
- Orbital sunglint uses the NASA GIBS MODIS Water Mask, with a bundled 5120 × 2560 mosaic and on-demand tiles up to the 250 m level. Small rivers, seasonal water, sea ice and shoreline changes may be missing. Wave slopes and lens effects are simulated. Ground view uses an illustrative waterfront.



## View options

Use **V** or the sliders button next to fullscreen to show or hide panels. Preferences are saved in this browser. Restore defaults resets all the switches.

- Place labels use [Natural Earth populated places](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-populated-places/) and country label coordinates. The local index loads on demand. Ground view shows bearings and approximate distances to nearby towns, without terrain visibility checks.
- Network activity shows browser resource completions over 30 seconds of real time, including cached responses. Each trace shows the rolling count and latest source. Hover for the request path. ISS data tracks requests to the Go server, which caches CelesTrak data separately. Local position calculations and server-side polling do not produce browser requests.
- With the server running, use `npm run test:panels` to check the switches, label projection, activity counts, responsive layout and night lighting.

Scroll over the scene to zoom smoothly around the pointer. The slider and +/− controls zoom about the current view centre. ISS lock keeps the station centred in ground view. Reset or zoom all the way out to restore centred framing. Run `npm run test:zoom` to check pointer anchoring, the zoom transition and ISS lock.

Shift + left drag pans the framing. Middle drag turns the camera in place around its local Y axis. Drag left to turn counterclockwise, or right to turn clockwise. Vertical movement is ignored. Left drag still orbits or looks around. Bird’s-eye stays pointed down and Horizon stays level with the horizon. Disable ISS lock in ground view to pan or turn freely.

## Sky targets

Open **Sky** (telescope icon) and select a target. **Lock on** centres it at the current magnification. **Go to** turns towards it over two seconds, fits the object and keeps tracking. Drag or use **Unlock** to release. Orbital views switch to free look, while the ISS target uses the ground observer. Earth blocks objects below the horizon unless you tick **See through Earth**. This is a visual override and does not change the simulation clock.

Free look and ground view support up to 100,000×, other views up to 48×. These are digital field-of-view ratios, with finite surface detail. Astronomy Engine computes observer-relative directions, illumination and rotation axes. Cloud patterns, surface longitudes, ring shading, stellar brightness and the enlarged solar disc are illustrative. Planet and Sun maps are compressed adaptations of [Solar System Scope](https://www.solarsystemscope.com/textures/) textures under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Planet sizes use radii from the [NASA planetary fact sheets](https://nssdc.gsfc.nasa.gov/planetary/factsheet/).

Enable **Constellations** and expand **Sky cultures** to compare colour-coded patterns. The selected patterns share the stars' projected positions. A few Chinese line endpoints outside the HYG catalogue and three deep-sky clusters are omitted. Sky culture data in `sky-data.json` was adapted from the following Stellarium sources under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The adapted data retains that licence.

- [Modern](https://github.com/Stellarium/stellarium/tree/master/skycultures/modern) by the Stellarium team.
- [Chinese](https://github.com/Stellarium/stellarium/tree/master/skycultures/chinese) by Karrie Berglund and Sun Shuwei.
- [Norse](https://github.com/Stellarium/stellarium/tree/master/skycultures/norse) by Jonas Persson.
- [Hawaiian starlines](https://github.com/Stellarium/stellarium/tree/master/skycultures/hawaiian_starlines) developed by Nainoa Thompson following teaching by Mau Piailug. Stellarium implementation by Darren Kamalu, Christopher Blake, Jonah Apo, Nicholas Koanui, Brenden Aila and the Celestial Navigation class at Kamehameha Schools Kapalama.

The conversion in `scripts/sky.py` selects names and line paths and translates Hipparcos IDs into indices in the HYG 4.1 buffer. Named targets come from the same HYG source. Run `npm run test:sky` to check target changes, tracking, zoom and multi-culture selection in Edge.

## Estimated ISS communications

In Ground track, the amber line connects the ISS to a relay region (diamond) and then to a ground terminal (square). Press V and toggle Estimated TDRS link to hide or restore it.

The simulation uses [NASA’s nominal TDRS longitudes](https://nssdc.gsfc.nasa.gov/multi/tdrs.html) and [ISS ground terminals](https://www.nasa.gov/missions/station/the-international-space-station-20-years-of-communications-excellence/). It picks the nearest relay with line of sight on both legs, using a spherical Earth. East and West feed White Sands, and Z over the Indian Ocean feeds Guam. The same model runs at all simulation dates. It does not track individual spacecraft, operational schedules, antenna pointing, or outages.

Run npm run test:relay with the server running to check the three regions, date-line wrapping, and visibility toggle.
