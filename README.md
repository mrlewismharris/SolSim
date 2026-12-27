# SolSim

Explore the solar system in 3D from your browser. Start at the ISS in real time, track satellites or replay a mission from launch to recovery.

[User guide](https://mrlewismharris.github.io/SolSim/) · [Quick start](#quick-start) · [Learn](#learn) · [Missions](#missions) · [Roadmap](roadmap.md) · [Changelog](changelog.md)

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

## Learn

Open **☰ → Learn**, choose a topic and select **Start Lesson**. Explore auroras, constellations and the zodiac, axial precession, orbital mechanics, gravity assists, seasons or eclipses.

Use **Back** and **Next** to move between demonstrations. Switch between **Diagram** and **Photo** to compare illustrations with real images. In **Experiment**, try changing an orbit’s altitude or passing Jupiter on the opposite side. **Reset demonstration** restores the view.

### Explore the equinox ages

Open **Sky → Constellations** and select the age name at the top to pause at the March equinox. The gold line traces the Sun’s annual path. Short marks show constellation boundaries.

From 2026, **‹** takes you to the start of the age of Pisces in 68 BC. Press it again there for the start of Aries. From Pisces, **›** advances to Aquarius in AD 2598. These dates are [model estimates](docs/sources.md#learn-and-equinox-ages).

To compare a specific year, open the date in the top bar, choose **AD** or **BC**, enter a date and select **View March equinox for this year**. The simulation clock loops from 6001 BC to AD 8000.

## Calendar

Open **☰ → Calendar** to browse upcoming events or choose a month from 1900 to 2299. Times are UTC.

- **Launches** · Follow a countdown, check for schedule changes and open available webcasts. **Replays** includes recent recordings and SolSim’s simulated missions.
- **Eclipses, conjunctions and meteor showers** · Choose **View in sky** to pause at the event from a suggested location. Press Space to play at 1×. Try the total solar eclipse on 12 August 2026.
- **Reminders** · Set an alert on a future event. Keep SolSim open to receive it. Countdowns and reminders use real time, independent of simulation speed.

The [launch feed](docs/sources.md) supplies schedules and status updates. Live vehicle telemetry is unavailable. Sky events and built-in replays work without the feed.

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
