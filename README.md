> **This application was written entirely by AI.**

# SolSim · Real-time Solar System Simulator

Explore the solar system in your browser with Three.js and Go.

Orbit the planets and their moons, follow satellites around Earth, or watch the sky from a location on the ground. Start at the ISS in real time or use the clock to travel forwards and backwards.

![Sunlit ISS modules and solar arrays above a layer of clouds](docs/media/iss-clouds.jpg)

| Solar flare over Earth's horizon | Himalayan terrain from orbit |
|---|---|
| ![Sunlight flares beside the silhouetted ISS above Earth's blue limb](docs/media/solar-flare.jpg) | ![Snow-covered Himalayan peaks between the dry plateau and green foothills](docs/media/himalayas.jpg) |

**Falcon 9 drone ship landing** · 8 seconds · [Download MP4](docs/media/drone-ship-landing.mp4)

https://github.com/user-attachments/assets/9ac0d1b9-8b0f-4ab5-ab30-205564c23182

## Features

- **ISS and satellite tracking** with a cached orbital catalogue and refresh diagnostics.
- **Launch mission** for STARLINK-30107 with an animated Falcon 9, booster recovery and a scrollable mission timeline.
- **Time travel** with configurable dates, times and playback speeds.
- **Five camera modes** including Bird's Eye, Horizon, Free Look, Third Person and Ground View.
- **Realistic Earth rendering** with high-resolution satellite imagery, clouds, city lights, ocean reflections and atmospheric effects.
- **Dynamic lighting** with solar lens flare, eclipses and station shadows. Each planet and moon is lit from its own direction to the Sun, so Earth appears fully illuminated when viewed from the Sun.
- **Interactive astronomy** featuring the Sun, Moon, planets and thousands of accurately positioned stars.
- **Constellations** from multiple astronomical cultures.
- **Object search and tracking** with Wikipedia integration, animated fly-to and target locking.
- **Ground tracking** with orbital paths and estimated NASA communication links.
- **Customisable interface** with adjustable scaling and toggleable panels.

## Requirements

- [Go](https://go.dev/dl/) 1.23 or later
- [Node.js](https://nodejs.org/) 22 or later
- A modern browser with WebGL 2 support
- An internet connection for live orbital data, imagery and Wikipedia integration

## Installation

Clone the repository:

```bash
git clone https://github.com/mrlewismharris/SolSim.git
cd SolSim
```

Install the dependencies:

```bash
npm ci
```

Build the frontend:

```bash
npm run build
```

Start the Go web server:

```bash
go run .
```

Open **http://localhost:8080** in your browser.

### Using a different port

```bash
go run . -addr 127.0.0.1:8081
```

### Windows

Alternatively, Windows users can build and launch the simulator using PowerShell:

```powershell
.\run.ps1
```

## Project layout

Run the build, server and test commands from the repository root. The Go server and its catalogue tests share the root package so `go run .` and `go test ./...` work here.

| Directory | Contents |
| --- | --- |
| `src/` | Browser entry point in `main.js` |
| `src/camera/` | Orbit, flight and target tracking |
| `src/rendering/` | Scene, planets, surface views, stars and lighting |
| `src/earth/` | Earth imagery, clouds, wind and city lights |
| `src/spacecraft/` | Spacecraft models, fleet and launch simulation |
| `src/ui/` and `src/styles/` | Interface controls, overlays and stylesheets |
| `src/shaders/` | GLSL shaders |
| `data/` | Sky and moon catalogues, orbital snapshot and ISS fallback |
| `public/` | Static assets copied into the build |
| `scripts/` | Star and sky data generators |
| `tests/` | Browser tests, including `npm run test:views` |
| `docs/media/` | Images and videos for documentation |

## Automated tests

The [Tests workflow](https://github.com/mrlewismharris/SolSim/actions/workflows/tests.yml) runs on every push to any branch. You can also start it manually from the Actions tab.

GitHub runs `go test ./...` and `go vet ./...` alongside four browser jobs. Each job builds SolSim, starts the Go server and runs its share of `tests/test*.mjs` in Chromium. New suites matching that pattern are included automatically. A failed suite leaves the others running. Check the run summary for results and download the failed job’s logs and screenshots within seven days.

## Choosing a viewpoint

Press **/** to focus **Search SolSim**. Search by name or NORAD number. Coloured badges distinguish spacecraft, stars, planets, moons, places, missions and programs.

Press **Enter** or choose **Go to** to make the first result your primary subject. For example, type Mars and press Enter to orbit Mars. **View from current location** keeps your current viewpoint. In third person it frames both objects and tracks their angular midpoint until you drag, pan, zoom or unlock. Choose **Reset View** beside the zoom slider to centre the primary subject again. **Zoom to** gives a close-up from your current location.

Click an object and choose **Go to** in its information card to make the same trip. Open **View** with **V** to switch off **Animate View flights** or set **Flight duration** from 50 ms to 10 seconds. The default is 2 seconds. Shorter durations make flights faster. These settings are saved in your browser and leave **Zoom to** unchanged.

Choose **Explore** on a program to filter its entries. Apollo links to the lunar landing sites modelled here. Starlink includes the 6-2 simulation and catalogue satellites grouped by launch designator. Only entries with a simulated flight open a launch timeline.

Open **Sky → Viewing** to switch from the ISS to the Sun, any of the eight planets, Pluto or a moon. Drag to orbit the selected object. Use **Camera target** to point the camera at another object.

In third person, drag a globe to move the point under your pointer. The view follows the surface as it rotates. Earth place names and the available Mars and Moon landmarks appear by default in planetary views. **View → Place labels** overrides this preference.

Earth uses the ISS atmosphere, reflections, clouds, shadows and night lighting. Zoom up to 768× to stream local terrain from [NASA GIBS](https://www.earthdata.nasa.gov/data/tools/gibs). Offline, the bundled Earth maps remain available.

Close-ups load higher-resolution [Solar System Scope](https://www.solarsystemscope.com/textures/) maps ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Mercury, Mars and the Moon use 8192 × 4096 maps. Venus, Jupiter, Saturn and the Sun use 4096 × 2048 maps. Uranus and Neptune retain their 2K maps with illustrative procedural cloud bands at close range.

Type under **Viewing** to search the bundled place catalogue, selected space centres and ground receivers, or active satellites by name or NORAD number. **Go to** on a place flies above its home world and zooms in from orbit. Choose **Ground** to visit the selected site. To start tracking the ISS immediately, click a location on Earth or search for it in **Sky → Camera target**, then select **Teleport to Location**. The elevation readout tells you when the station is below the horizon.

The same satellite groups appear in **Camera target**. A distant satellite is marked with a dot and ring in third person. The status shows range and visibility. When Earth blocks the second target from a spacecraft, **See through Earth** switches on automatically. You can override it in Sky.

Drag a panel by its heading and resize it from its lower-right corner. The layout lasts for the current session. **View → Restore defaults** also resets panel positions and sizes.

### Launch mission

Open **Sky → Go to launch** to select **STARLINK-30107** in third person and set the simulator clock to five seconds before liftoff. You can also select the satellite in **Viewing** and use the normal time controls. Rewind through deployment and ascent to return to the pad. The rocket appears at 13:31 UTC, one hour before launch.

**Mission control** toggles the timeline. Hiding it leaves the camera, time and playback speed unchanged. Select an event or drag the slider to change simulation time. The camera stays with the payload unless you enable **Follow booster recovery**. Use **Return to live** to resume the current orbit.

This replay covers [Starlink 6-2 on 19 April 2023](https://spaceflightnow.com/2023/04/19/falcon-9-starlink-6-2-coverage/). It uses 14:31 UTC for liftoff and the [published mission schedule](https://spacex.com.pl/files/2023-04/starlink-group-6-2-press-kit.pdf#page=2) for key events. The models, trajectory, speed, altitude, separation motion and solar array deployment are illustrative estimates. After deployment, the simulator gradually aligns the estimated flight path with the catalogue orbit over 24 hours. Historical positions are approximate.

### Ground on other worlds

Choose a body under **Sky → Viewing**, then select **Ground**. Mars starts at [Pathfinder’s landing site](https://mars.nasa.gov/internal_resources/815/#page=3) and the Moon at [Apollo 11’s Tranquility Base](https://nssdc.gsfc.nasa.gov/planetary/lunar/lunar_sites.html). Select the location button to change coordinates or choose another landing site. Each body remembers your location until you reload.

Use **Camera target → View from current location** or **Zoom to** to follow objects from that location. Local landmarks show the bearing toward the site. Use **See through** to reveal a target below the horizon or behind haze. Landscapes and atmospheric colours are illustrative. The giant planets use cloud-top views and the Sun uses a photosphere view.

## Controls

| Control | Action |
|---|---|
| Space | Pause or resume at the selected speed |
| `.` | Step toward faster forward playback or slower reverse playback |
| `,` | Step toward slower forward playback or faster reverse playback |
| Left click | Inspect an object |
| Left drag | Orbit or look around |
| Middle mouse drag | Rotate the camera |
| Shift + left drag | Pan the view. On spacecraft the next orbit uses the detail at screen centre |
| Scroll wheel | Zoom towards the cursor. In third person the selected spacecraft detail stays in place as you orbit |
| V | Open the View menu |
| H | Hide or restore the interface, labels and markers while keeping camera controls active |
| F | Toggle the FPS counter |
| / | Focus global search |
| Esc | Close open panels |

While paused, use `,` or `.` to choose the speed for when you resume. Press `,` at 0.25× to switch to reverse at −1×. Press `.` at −1× to switch back.

## Frame profiling

Press **V** and scroll to the bottom of View. **FPS counter** and **Frame profiler** work independently. Both are off by default. The profiler refreshes about every 750 ms and ranks stages by the larger of their average CPU and GPU times. Bars are relative to the slowest stage.

CPU shows elapsed time in the simulation callback, including draw submission and any stalls. Peak shows the longest individual CPU measurement in the interval. GPU shows asynchronous samples of WebGL passes when supported. A dash means no sample. CPU and GPU can overlap, and the frame interval also includes work outside the callback and waiting for the display. Earth and clouds share one shader pass.

Run `console.table(window.solSimProfile.stages)` in the browser console with the profiler active to inspect every stage. Run `npm run test:profiler` to build and test the controls in Edge.

## Night lighting

NASA VIIRS night lights and the bundled night map guide the density of simulated neighbourhoods, roads and lamps. Individual roads and lamps are illustrative. Each cloud layer picks up a diffuse glow from the area below it. Thin clouds let more light through. Run `npm run test:lights` for orbital and close-up captures.

## Ground track

The cyan ring marks the geographic horizon from the selected spacecraft’s altitude. The green wedge shows camera bearing, using screen up when looking straight down. Ground view places the wedge at the observer. Select **Centre ISS** or **Centre satellite** to scroll the regional map with the spacecraft. The checkbox setting is saved locally.

## Clouds

Under **View (V)**, drag each layer’s opacity slider from 0% to 100%. Shadows fade with their layer. Switching a layer off preserves its opacity for next time. **Restore defaults** returns all three to 100%.

**View → Wind drift** moves clouds and shadows with the simulation clock. In Ground view, unlock the ISS, look up and select 100× or 1,000× to see the motion. Pause freezes drift and negative speeds reverse it.

Wind comes from the latest available [NOAA GFS analysis](https://registry.opendata.aws/noaa-gfs-bdp-pds/) at 850, 600 and 300 hPa. The browser checks for each six-hour cycle and downloads the east and north wind components and low, middle and high cloud fractions on a 1° grid. View lets you isolate the layers, centred at approximately 1.5, 4.2 and 9.2 km. Pressure surfaces vary in height, so these are representative altitudes. The View menu shows the model time in UTC. The offline reference is the 18 December 2026 06 UTC analysis. Each level stores signed 16-bit east and north wind in cm/s and cover in tenths of a percent. Time travel uses the loaded analysis rather than a historical weather archive or forecast. Cloud detail blends between successive hourly patterns to limit stretching and keep coverage near the satellite map. Run `npm run test:wind` to verify motion, pause and rewind.

**View → Cloud shadows** is on by default. It projects all three cloud layers onto land and water along the Sun’s direction. Ground view approximates distances to the hills and water. Run `npm run test:shadows` to compare daylight and night captures on port 8081.

The three translucent 2D cloud layers use [Matt Eason’s Live Cloud Maps](https://github.com/matteason/live-cloud-maps) for broad coverage within three hours of the present. The browser checks every three hours and shows the fetch time in UTC. Satellite observations can be older. The bundled map supplies reference coverage outside that window and when recent data is unavailable. Fine detail, heights and shadows are simulated. This is not a forecast or historical weather archive.

Run "npm run test:clouds" with the server on port 8081 or set ORBIT_URL to its address.

## Accuracy

Planetary views use Astronomy Engine. The other planets’ moons and Pluto’s moons follow approximate Kepler orbits using [JPL mean elements](https://ssd.jpl.nasa.gov/sats/elem/). These omit perturbations and precession. Where [JPL physical parameters](https://ssd.jpl.nasa.gov/sats/phys_par/) lack a radius, the model uses a 2 km placeholder. Moon surfaces outside Earth’s system and Pluto’s surface are illustrative.

The Go server serves the active catalogue at `/api/satellites` and extracts the ISS record from the same data for `/api/tle`. It checks [CelesTrak](https://celestrak.org/NORAD/documentation/gp-data-formats.php) every two hours and five minutes. Repeated downloads within the same update window can return HTTP 403. The last attempt and the catalogue persist in the `orbit-solar-system` directory under the operating system’s user cache.

If the primary request fails, the server tries the [Caelo Works CelesTrak mirror](https://github.com/caelo-works/tle-mirror) and checks [SatNOGS DB](https://db.satnogs.org/api/tle/) for newer elements on individual satellites. SatNOGS covers a subset of the catalogue. Updates are compared by orbital epoch, so an older record cannot replace a newer one. If all sources fail, the server retains cached elements or uses the bundled December 2026 snapshot. The browser loads the catalogue on startup and checks the server for catalogue updates hourly.

### Spacecraft models

Open **Sky → Viewing** for alphabetised groups of satellites with dedicated and shared NASA models, above the moon lists. **Representative models** lists one active satellite per simplified design, including each Starlink variant. The simulator matches NORAD IDs to [NASA 3D Resources](https://github.com/nasa/NASA-3D-Resources) models and loads them locally on demand. See [model credits](public/spacecraft/credits.md). Landsat 9, TDRS, GOES, GRACE-FO and NOAA 20–21 use representative family models. Recognised constellation names select simplified deployed designs, including Starlink, OneWeb and Iridium NEXT. The Viewing panel identifies the model type.

The generic spacecraft remains visible while assets load, if loading fails, or if a satellite has no match. Models are scaled to fit the camera. Attitude, panel angles and dimensions are illustrative.

Orbit uses SGP4 orbital propagation to estimate spacecraft positions. Historical and future positions become less accurate as the selected date moves away from the available orbital data.

Communication links are estimated using satellite visibility and ground station locations. They do not represent confirmed live NASA network assignments.
