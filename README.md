# Realtime ISS Simulator

A real-time, browser-based 3D International Space Station simulator built with Three.js and Go.

Explore Earth from orbit, track the ISS in real time, travel forwards and backwards through time, and discover celestial objects from the perspective of an astronaut.

![Earth and solar flare from orbit](1.jpg)

## Features

- **Real-time ISS tracking** using orbital data from CelesTrak.
- **Time travel** with configurable dates, times and playback speeds.
- **Five camera modes** including Bird's Eye, Horizon, Free Look, Third Person and Ground View.
- **Realistic Earth rendering** with high-resolution satellite imagery, clouds, city lights, ocean reflections and atmospheric effects.
- **Dynamic lighting** with solar lens flare, eclipses and realistic station shadows.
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
git clone https://github.com/mrlewismharris/iss-realtime-simulation.git
cd iss-realtime-simulation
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

## Controls

| Control | Action |
|---|---|
| Left click | Inspect an object |
| Left drag | Orbit or look around |
| Middle mouse drag | Rotate the camera |
| Shift + left drag | Pan the camera |
| Scroll wheel | Zoom towards the cursor |
| V | Open the View menu |
| / | Search for objects and places |
| Esc | Close open panels |

## Night lighting

NASA VIIRS night lights and the bundled night map guide the density of simulated neighbourhoods, roads and lamps. Individual roads and lamps are illustrative. Each cloud layer picks up a diffuse glow from the area below it. Thin clouds let more light through. Run `npm run test:lights` for orbital and close-up captures.

## Ground track

The cyan ring marks the geographic horizon from the current ISS altitude. The green wedge shows camera bearing, using screen up when looking straight down. Ground view places the wedge at the observer. Select **Centre ISS** to scroll the regional map with the station. The checkbox setting is saved locally.

## Clouds

Under **View (V)**, drag each layer’s opacity slider from 0% to 100%. Shadows fade with their layer. Switching a layer off preserves its opacity for next time. **Restore defaults** returns all three to 100%.

**View → Wind drift** moves clouds and shadows with the simulation clock. In Ground view, unlock the ISS, look up and select 60× or 600× to see the motion. Pause freezes drift and negative speeds reverse it.

Wind comes from the latest available [NOAA GFS analysis](https://registry.opendata.aws/noaa-gfs-bdp-pds/) at 850, 600 and 300 hPa. The browser checks for each six-hour cycle and downloads the east and north wind components and low, middle and high cloud fractions on a 1° grid. View lets you isolate the layers, centred at approximately 1.5, 4.2 and 9.2 km. Pressure surfaces vary in height, so these are representative altitudes. The View menu shows the model time in UTC. The offline reference is the 18 December 2026 06 UTC analysis. Each level stores signed 16-bit east and north wind in cm/s and cover in tenths of a percent. Time travel uses the loaded analysis rather than a historical weather archive or forecast. Cloud detail blends between successive hourly patterns to limit stretching and keep coverage near the satellite map. Run `npm run test:wind` to verify motion, pause and rewind.

**View → Cloud shadows** is on by default. It projects all three cloud layers onto land and water along the Sun’s direction. Ground view approximates distances to the hills and water. Run `npm run test:shadows` to compare daylight and night captures on port 8081.

The three translucent 2D cloud layers use [Matt Eason’s Live Cloud Maps](https://github.com/matteason/live-cloud-maps) for broad coverage within three hours of the present. The browser checks every three hours and shows the fetch time in UTC. Satellite observations can be older. The bundled map supplies reference coverage outside that window and when recent data is unavailable. Fine detail, heights and shadows are simulated. This is not a forecast or historical weather archive.

Run "npm run test:clouds" with the server on port 8081 or set ORBIT_URL to its address.

## Accuracy

Orbit uses SGP4 orbital propagation to estimate the position of the ISS. Historical and future positions become less accurate as the selected date moves away from the available orbital data.

Communication links are estimated using satellite visibility and ground station locations. They do not represent confirmed live NASA network assignments.
