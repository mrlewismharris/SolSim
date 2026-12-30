# SolSim

Explore the solar system in 3D from your browser. Start at the ISS in real time, track satellites or replay a mission from launch to recovery.

[User guide](https://mrlewismharris.github.io/SolSim/) · [Quick start](#quick-start) · [Learn](#learn) · [Missions](#missions) · [Roadmap](roadmap.md) · [Changelog](changelog.md)

![Sunlight flares beside the ISS as a green aurora arcs over Earth's horizon](docs/media/iss-aurora.jpg)

| Starship Flight 16 · 33 Raptors at T+00:00:25 | Starlink V3 above a thunderstorm |
|---|---|
| <img src="docs/media/starship-t-plus-25.jpg" width="480" alt="Ground view of all 33 Super Heavy engines firing, with the exhaust shortened to show each nozzle"> | <img src="docs/media/starlink-v3-lightning.gif" width="480" alt="Lightning flashes in the clouds below STARLINK-40083 on Earth's night side"> |

**Launch comparison · The first four seconds** · [Download MP4](docs/media/mission-launches.mp4)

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

Use **Back** (`[`) and **Next** (`]`) to change slides. Change the shortcuts in **Keybindings → Lessons**. Switch between **Diagram** and **Photo** to compare illustrations with real images. In **Experiment**, try changing an orbit’s altitude or passing Jupiter on the opposite side. **Reset demonstration** restores the view.

### Planets and Moons

Open **Learn**, select **Planets and Moons** and choose **Explore Lessons**. Pick any of the eight planets, the dwarf planet **Pluto** or **The Moon/Luna** directly below Earth. Choose **Start Lesson** or a chapter. Select the chapter name in the guide to jump to any slide, and select an image to enlarge it. These lessons are silent.

For **The Moon/Luna**, choose **Start Lesson** for the documentary or **Hitchhiker's Guide** for the comic travel guide. Both follow the same 26 scenes. Select the lesson title to return to Learn and choose the other version.

The [planet lessons](docs/sources.md#planet-lessons) include metric and imperial measurements, local photographs, constellation charts and interactive 3D views. Follow the search for water across Mars, compare Jupiter’s four largest moons a day apart or see the Arctic at opposite solstices. The last slide links to related lessons and, where available, spacecraft to explore.

The opening slide gives key Moon facts with metric and imperial measurements. Rings mark lunar features and landing sites as seen from Greenwich on a nearly full Moon night. Move between marked sites to pan across the surface. **Reset demonstration** replays the zoom from the full disc. The surface views use the [Apollo 11 reconstruction and Griffin-1 simulation](docs/missions.md). See [lesson sources](docs/sources.md#the-moonluna) and [image credits](docs/learn-photos.md#the-moonluna).

Planets with multiple moons have separate moon lists. Search within a menu by name, or use **Back** to return to your previous selection and scroll position. Unpublished lessons show **Coming Soon...**.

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
| [Wright Flyer](docs/missions.md#wright-flyer) · [Preview](docs/media/wright-crew.mp4) | Watch all four flights over the sand on 17 December 1903. Follow the wingtip attendant, look across the controls and compare the first takeoff with the original photograph. |
| [Sputnik 1](docs/missions.md#sputnik-1) | Watch the R-7 lift off at night, hear the first satellite’s radio signal and follow its orbit to re-entry. |
| [Vostok 1](docs/missions.md#vostok-1) | Follow Yuri Gagarin into orbit, watch the delayed separation and switch between two parachute descents. |
| [Soyuz 5](docs/missions.md#soyuz-5) · [Compare the returns](docs/media/soyuz-returns.mp4) | Follow the [spacewalks, capsule exit and parachute rescue](docs/media/soyuz-spacewalk-recovery.mp4). Compare the emergency return with a simulated soft landing. |
| Apollo 11 | Follow Eagle to the lunar surface, then rejoin Columbia for the flight home. |
| Starlink 6-2 | Switch between the Falcon 9 booster landing and the deployment of 21 satellites. |
| Starlink Group 31-3 | Watch Starship deploy 24 V3 satellites and see the tower catch each stage at Starbase. |
| Griffin-1 | Follow a simulated lunar landing and the deployment of two rovers. |

Griffin-1 and the Planned scenario for Soyuz 5 use predicted flight paths. The other replays reconstruct historical flights. See the [mission guide](docs/missions.md) for camera controls, timing and sources.

## Controls

Distances use miles first with kilometres in brackets. Speeds follow the same order, for example **4.78 mi/s (7.69 km/s)**. Close-up views still use metres for short distances.

| Input | Action |
|---|---|
| `/` | Search by name or NORAD ID. Choose **Go to** to change subjects or **Focus** to track a target. |
| Drag · Shift + drag · Scroll | Rotate, pan or zoom |
| Space | Pause or resume |
| `,` · `.` | Slow down or speed up playback. Keep pressing `,` to reverse. |
| `H` · `S` | Toggle the interface or open settings |

Open **☰ → Keybindings** to view or change shortcuts. For better performance, enable **Low quality** at the top of **Settings**.

Press `S` and choose **Interface → UI density** to change button height and panel spacing. Try **Ultra-Compact**, **Compact** (default), **Standard** or **Comfortable**. SolSim remembers your choice separately from **UI size**, which scales the whole interface.

## Data and credits

SolSim uses live orbital data when available and falls back to bundled data offline. Lightning, auroras and spacecraft communications are simulated. See [data sources and asset credits](docs/sources.md).

Built with Three.js and Go · Written entirely by AI · [MIT license](LICENSE)
