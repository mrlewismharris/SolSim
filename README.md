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
git clone https://github.com/mrlewismharris/iss-simulation.git
cd iss-simulation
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

## Accuracy

Orbit uses SGP4 orbital propagation to estimate the position of the ISS. Historical and future positions become less accurate as the selected date moves away from the available orbital data.

Communication links are estimated using satellite visibility and ground station locations. They do not represent confirmed live NASA network assignments.
