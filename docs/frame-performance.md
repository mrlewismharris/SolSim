# Frame performance · 2 January 2027

[Graphics roadmap](roadmap/earth-space-weather-and-graphics.md)

Cloud lighting and projected shadows dominated moving daytime Earth views at 2304 × 1440. During launches, the largest avoidable CPU cost was updating instruments. Long, isolated stalls came from decoding and uploading imagery, building vehicles and using new shader programs for the first time.

## Six-view comparison

The baseline was the working tree before this audit, including STS-31. The following means are in milliseconds. CPU and GPU columns pool two profiled runs per build in baseline, changed, changed, baseline order. Animation intervals come from a separate pair of runs with the profiler closed. The comparison covers the rendering, geometry and instrument changes. The subsequent booster shader change is measured separately below.

| View | CPU before → after | GPU before → after | Mean interval before → after | 99th percentile interval before → after |
| --- | ---: | ---: | ---: | ---: |
| ISS | 4.27 → 3.81 | 23.78 → 23.92 | 28.67 → 26.13 | 50.0 → 33.4 |
| ISS paused | 3.51 → 1.90 | 22.86 → 7.97 | 28.00 → 16.67 | 33.5 → 16.8 |
| Bird’s-eye | 3.49 → 2.47 | 23.78 → 23.56 | 29.12 → 27.21 | 33.4 → 33.4 |
| Apollo 11 liftoff | 9.61 → 6.66 | 27.98 → 25.73 | 32.32 → 30.98 | 50.0 → 50.0 |
| STS-31 liftoff | 8.59 → 5.54 | 24.62 → 22.72 | 27.52 → 26.91 | 33.4 → 33.4 |
| STS-31 at T+112450 s | 3.41 → 4.20 | 13.19 → 13.40 | 16.67 → 17.26 | 16.8 → 33.4 |

CPU time includes WebGL submission and waits. Whole-frame GPU queries exclude the browser compositor and 2D overlays. CPU and GPU work can overlap. The browser reports animation callbacks at roughly 16.7 ms increments. A separate interval sampler can miss the first frame after pressing Play, so check frame 1 in the downloaded profile for ignition stalls.

The paused view reached 60 fps. Moving views at this resolution still often missed the 16.7 ms budget. The ISS GPU averages were nearly unchanged and the STS-31 orbital run missed more refreshes. Short runs varied with system load. Small differences need more samples before drawing conclusions.

## Where the time went

- **Clouds.** In a diagnostic-only run, skipping the cloud lighting and shadow pass took the ISS whole-frame GPU average from about 25.2 to 12.4 ms. Skipping the main Earth draw separately gave 21.1 ms. Pass timers overlap, so adding them would overstate the cost. SolSim still renders both passes at their original resolutions. The cloud pass now runs before the multisampled scene and can reuse its result when time is paused, the terrain blend has settled and its inputs are unchanged.
- **Readouts.** Replacing text nodes triggered repeated style and layout work. Updating existing text nodes reduced the telemetry stage from 6.50 to 1.31 ms for Apollo 11 and from 5.04 to 1.12 ms for STS-31. Hidden navigation instruments skip drawing. The profiler reuses table cells.
- **Geometry.** Across ten sampled vehicle and site assemblies, vertex and index arrays totalled 83.1 MB after baking, down from 181.0 MB. The expanded triangle attributes matched across 2,484,296 triangles. Each scene uses only a subset of these buffers. A fully eclipsed model can also reuse its shadow texture until sunlight returns.
- **Starlink.** The optional link display used to rank the whole catalogue every ten simulation seconds. Retaining the nearest 32 in stable order reduced the median selection cost from 5.18 to 1.02 ms in a 10,535-entry CPU test with propagation stubbed out. The same peers still get propagated.

## Stalls and remaining work

- Large Earth map uploads took 113–203 ms apiece in a cold trace. Decoding flipped image bitmaps ahead of submission brought those calls to 42–79 ms in a follow-up trace. The first Cape Canaveral upload fell from 277 to 36 ms. These are individual WebGL calls, not end-to-end load times. The terrain atlas also avoids four blank 2048² uploads and lightning reuses storm cells when switching between reference and live imagery.
- At STS-31 ignition the renderer first linked the solid exhaust program and waited for shader information. Two 2304 × 1440 traces recorded 92.2 and 94.8 ms of CPU work in frame 1. Sharing the steam and smoke program alone left roughly 76 ms. Preparing the booster program during countdown brought frame 1 to 16.2 and 23.9 ms, with intervals of 33.4 and 33.3 ms. This moves initialization into mission setup. Direct seeks past ignition can still require first-use work.
- Cold starts and mission changes can still take hundreds of milliseconds. The ISS texture batch, vehicle construction and first use of other materials remain worth profiling separately. No graphics preset, shadow size, cloud sampling rate or geometry detail was reduced.

## Image checks

At 1440 × 900, all 16 fixed-time WebGL captures matched the original RGB values pixel for pixel. The sample covers day and night ISS and bird’s-eye views, the horizon, ground level, Apollo 11 at T+0, 3 and 1300 s, STS-31 at T+0, 3 and 112450 s and both Artemis missions at T+0 and 10 s. These comparisons exclude HTML controls and live weather.

## Repeat the audit

Run from the repository root with Playwright Chromium installed.

```sh
npm run build
DPR=1.6 node scripts/frame-audit.mjs
DPR=1.6 node scripts/frame-audit.mjs --plain
```

The script starts a local preview, blocks off-site requests, uses the bundled orbit catalogue and writes JSON interval samples and optional profiler logs under `screenshots/frames-<timestamp>/`. Set `BUILD_DIR` to compare an existing build, or use `DPR=1` for 1440 × 900. Check the printed renderer, physical buffer size and timer availability before comparing machines.

These measurements used Chromium 160.0.8195.19 with ANGLE Metal on an Apple A18 Pro, the default graphics settings and a 1440 × 900 viewport at 1.6×. Each view settled for 1.35 s before a 4.8 s sample. The ISS and bird’s-eye views start at 2026-12-17 13:10 UTC. The moving scenes play at 1×. External imagery and live feed latency are outside this comparison.
