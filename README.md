# SolSim

Explore the solar system in 3D from your browser. Start at the ISS in real time, track satellites or replay a mission from launch to recovery.

[User guide](https://mrlewismharris.github.io/SolSim/) · [Quick start](#quick-start) · [Missions](#missions) · [Roadmap](roadmap.md) · [Changelog](changelog.md)

![Sunlight flares beside the ISS as a green aurora arcs over Earth's horizon](docs/media/iss-aurora.jpg)

| Starship Flight 16 · 33 Raptors at T+00:00:25 | Starlink V3 above a thunderstorm |
|---|---|
| <img src="docs/media/starship-t-plus-25.jpg" width="480" alt="Ground view of all 33 Super Heavy engines firing, with the exhaust shortened to show each nozzle"> | <img src="docs/media/starlink-v3-lightning.gif" width="480" alt="Lightning flashes in the clouds below STARLINK-40083 on Earth's night side"> |

**The first four seconds of each launch** · [Download MP4](docs/media/mission-launches.mp4)

https://github.com/user-attachments/assets/3c95bd17-852c-4c33-a65e-b93d62c5ff9e

## Quick start

Install [Go](https://go.dev/dl/) 1.23+ and [Node.js](https://nodejs.org/) 22+. Use a browser with WebGL 2.

```bash
git clone https://github.com/mrlewismharris/SolSim.git
cd SolSim
npm ci
npm run build
go run .
```

Open [localhost:8080](http://localhost:8080). For a different port, use `go run . -addr 127.0.0.1:8081`.

On Windows, you can run `.\run.ps1` from the cloned folder to install dependencies, build and start SolSim.

## Missions

Open **☰ → Explore Missions**. Choose **Standard Launch** to control the replay or **Launch Guided Mission** for timed chapters. Select an event on the timeline to jump straight to it.

| Mission | What to watch |
|---|---|
| Apollo 11 | Follow Eagle to the lunar surface, then rejoin Columbia for the flight home. |
| Starlink 6-2 | Switch between the Falcon 9 booster landing and the deployment of 21 satellites. |
| Starlink Group 31-3 | Watch Starship deploy 24 V3 satellites and see the tower catch each stage at Starbase. |
| Griffin-1 | Follow a simulated lunar landing and the deployment of two rovers. |

The first three replays reconstruct historical flights. Griffin-1 uses a predicted flight plan. See the [mission guide](docs/missions.md) for camera controls, timing and sources.

## Controls

| Input | Action |
|---|---|
| `/` | Search by name or NORAD ID. Choose **Go to** to change subjects or **Focus** to track a target. |
| Drag · Shift + drag · Scroll | Rotate, pan or zoom |
| Space | Pause or resume |
| `,` · `.` | Slow down or speed up playback. Keep pressing `,` to reverse. |
| `H` · `S` | Toggle the interface or open settings |

Open **☰ → Keybindings** to view or change shortcuts. For better performance, enable **Low quality** at the top of **Settings**.

## Data and credits

SolSim uses live orbital data when available and falls back to bundled data offline. Lightning, auroras and spacecraft communications are simulated. See [data sources and asset credits](docs/sources.md).

Built with Three.js and Go · Written entirely by AI · [MIT license](LICENSE)
