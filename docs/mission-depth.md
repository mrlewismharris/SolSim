# Mission depth and surface checks

[Mission creation rules](mission-creation.md#prevent-z-fighting-and-clipping) · [Artemis I](artemis.md) · [Artemis II](artemis2.md) · [Artemis video](media/artemis-depth-retest.mp4) · [Other missions](#checks-across-the-catalogue)

## Why the surfaces flickered

Two faces can cover the same pixels and produce the same stored depth. As the viewpoint moves, rounding changes which face is visible. This is **z-fighting**. A near plane that cuts away foreground hardware is a different problem. Moving the plane farther out improves precision but can cut into objects close to the lens.

Both Artemis flights already used [missionNear](../src/camera/mission-depth.js). It treated most named views as onboard cameras, even hundreds of metres away. The earlier fix for the folded wings supplied a radius for that particular shot. It left the Earth, staging and helicopter views on the 4 cm setting. The pad, vehicle and solar wings also had surfaces sharing the same plane. More depth precision cannot separate identical positions.

## Shared implementation

- The [renderer](../src/rendering/scene.js) now gets a default near plane of one eighth of the lens-to-target range for exterior mission shots. The plane stays within half the terrain clearance, subject to a 4 cm minimum. Tracking a detached stage uses its actual distance from the lens. [Guided zooms](../src/camera/guide-focus.mjs) carry the interpolated distance and any foreground limit through the move.
- Ground tracking, free orbit and checked subject envelopes keep their own calculations. Use `onboard: true` for close mounts, or `nearLimit` in metres for a known foreground limit. The core camera has 55 cm of radial clearance and a 20 cm limit. The waterline view uses the ground calculation.
- [Painted markings](../src/spacecraft/hardware-detail.js) use depth testing and a one-unit polygon offset. The underlying shell creates the shadow in [baked assemblies](../src/spacecraft/griffin-hardware.js). The Artemis flags and lettering use filtered alpha so thin features can cover a fraction of a pixel. Structural parts keep their real depth.

A 24-bit perspective depth step at optical distance *z* is approximately *z² / (near × 16,777,215)* when the far plane is much farther away. These estimates describe the projection. Triangle slope, shader arithmetic and hardware precision also affect the rendered result.

| View | Range | Near plane before → after | Estimated depth step before → after |
| --- | ---: | ---: | ---: |
| Artemis I booster separation | 104.81 m | 0.04 → 13.10 m | 16.37 → 0.050 mm |
| Distant Earth view | 195 m | 0.04 → 24.38 m | 56.66 → 0.093 mm |
| Artemis II airborne recovery | 505.33 m | 0.04 → 63.17 m | 380.52 → 0.241 mm |

## Hardware changes

| Assembly | Change and check |
| --- | --- |
| [Mobile launcher and pad](../src/spacecraft/artemis-pad.js) | Ended the mast and shaft below the roof, opened the exhaust throat through each layer and inset concrete joints and painted strips. [Pad rays](../tests/test-artemis-pad.mjs) check the roof, deck, trench, hardstand, rails and crew escape hardware. |
| [SLS](../src/spacecraft/artemis-sls.js) | A continuous [barrel profile](../src/spacecraft/artemis-hardware.js) replaces overlapping rings on the cases, core, upper stage and engine bells. The booster lettering clears the stripes. The adapter rim appears when the stages part. [Checks](../tests/test-artemis-sls-surfaces.mjs) include the nested RL10 sleeves, staging and rewind. |
| [Orion](../src/spacecraft/artemis-orion.js) | Removed coincident rib caps and overlapping shell bands. Matched the tile cone to the shield, moved the flag clear of a window and separated nozzle outlets. [Checks](../tests/test-artemis-orion-surfaces.mjs) cover stowed and deployed wings, the cutaway and 18 markings per flight. |
| [Artemis II adapter](../src/spacecraft/artemis2-adapter.js) | Printed each docking cross on one face. The CubeSat rails project 3 mm past the foil at each end. |

## Motion retest

The [20-second comparison](media/artemis-depth-retest.mp4) shows the original build on the left and the revised build on the right. Both used Chromium with Metal, 1280 × 800, Standard replay, controls hidden, default lens magnification and the same mission timestamps. Each shot has 24 paired frames at 12 fps. Earth views advance at 30× and the others at 1×.

| Clip start | Mission and camera | Start in elapsed seconds | Inspection |
| --- | --- | ---: | --- |
| 00:00 | I · Core looking down | 2 | Tank edge, launcher deck and exhaust openings |
| 00:02 | I · Booster separation | 129.818 | Stripes, cable trays and the departing motor cases |
| 00:04 | I · Orion exterior | 6,841 | Solar frames and service module bands |
| 00:06 | I · Earth | 1,070,210 | Moving streaks along the service module ribs and foil cleared |
| 00:08 | I · Recovery | 2,199,171 | The waterline passes in front of the lower capsule as it bobs |
| 00:10 | II · Tower | −1 | Abort tower, lettering and access arm |
| 00:12 | II · Upper stage | 6,365.984 | RL10 extension, casing rings and wings |
| 00:14 | II · Docking | 13,524 | Single cross and clear annulus on approach |
| 00:16 | II · Earth | 415,188 | The windows, flag and panel edges stay legible |
| 00:18 | II · Helicopter | 783,157 | The flag, windows and rim stay intact as the capsule moves |

For a repeatable indication of flicker, count a pixel each time its 8-bit greyscale level changes by at least 24 from the preceding frame and returns within 8 levels of that first value on the next frame. The counts below sum the 22 three-frame comparisons per shot. Coordinates are left, top, width and height in each 960 × 644 labelled JPEG before video encoding. A moving edge or reflection can also trigger this measure. Use it alongside the geometry and sightline tests.

| Region | Crop in pixels | Before | After |
| --- | --- | ---: | ---: |
| I · Earth | 182, 273, 130, 162 | 2,763 | 7 |
| II · Earth | 221, 314, 110, 64 | 711 | 0 |
| II · Helicopter | 447, 343, 65, 34 | 1,557 | 248 |

### Downward view through the terrain change

The two downward views were also sampled at 6 fps from T−7 to T+75.83, 498 frames per flight. A small bright disc above the exhaust disappeared at exactly T+75 on Artemis II. The [local aerial inset](../src/spacecraft/artemis-terrain.js) remained visible after the wider Cape image faded, until the launch-site mesh left the scene. The inset now fades over 5 to 12.5 km of optical depth. The 3D structures keep their physical depth.

The [magnified retest](media/artemis-pad-depth-retest.mp4) shows T+70 through T+75.83 for Artemis I, then the same interval for Artemis II. The original is on the left. In the 28 × 28 pixel region starting at (307, 128) on a 640 × 400 image, mean absolute greyscale change across T+74.83 to T+75 fell from 1.89 to 0.80 on Artemis I and from 8.15 to 0.81 on Artemis II. The [browser regression](../tests/test-artemis.mjs) compares the same region on Artemis II at T+74.999 and T+75 to isolate the exact cut. Mean absolute RGB change was 6.57 on the original build and 0.35 after the fix. The test fails at 3 or above.

## Checks across the catalogue

The [30-second comparison](media/mission-depth-retest.mp4) starts with the Falcon fairing and two Apollo tower views. Watch the left edge of the frame as the Apollo cameras tilt up. The old near plane cuts across the tower, leaving beams suspended in the sky. On the right the beams stay connected to the decks. The remaining views cover the other eight missions, including both Soyuz 5 timelines.

The comparison uses the same saved baseline and revised production builds at 1120 × 700 in Chromium on macOS. Each two-second sequence advances the paused replay by 0.1 s per frame. The labels give elapsed mission time. The video shows 15 of 67 paired sequences, each scaled to 800 × 500 per side. Small seams can be narrower than a pixel at this scale. The geometry checks measure those directly.

| Mission | What changed | Video start and camera |
| --- | --- | --- |
| Starlink 6-2 | Moved the forward lens inside the closed lining. Gave barrel welds their own strip of wall, separated Merlin lips and replaced compressed solar panels with a single folded cover until deployment. | 0 s · forward, T+185 |
| Apollo 11 | Limited the near plane during the manual pan past the tower. Joined the aft cabin seam on Eagle, raised the suit catch, centred S-IVB trim and corrected the launcher supports, swing arms and flame deflector. | 2 s · overhead, T+6 and 4 s · tower, T+13.8 |
| Wright Flyer | Separated overlapping airframe, drive and site parts. Improved depth precision for the view from the photographic plate. | 6 s · motor, T−17 |
| Spirit of St. Louis | Separated radial engine parts, airfield roofs and doors, and Eiffel Tower braces. Checked the radial view at 8×. | 8 s · radial, T−40 |
| SR-71 | Cleared overlaps around the canopies, tanker markings, runway and roofs. Improved depth precision for the survey view. | 10 s · cockpit, T−33 and 12 s · boom, T+300 |
| Sputnik 1 | Separated launcher and payload details, support arms and rail surfaces at Site 1. | 14 s · reflector, T+324 |
| Vostok 1 | Corrected pad platforms, launcher joints and capsule hardware. Checked the seat after ejection. | 16 s · port, T−4140 |
| Soyuz 5 | Separated fin and pad parts. Kept the collapsed parachute straps distinct on both returns and checked the rescue models. | 18 s · landing, T+262497.2 and 20 s · planned deployment, T+537 |
| Starlink Group 31-3 | Integrated Starship barrel bands into the hull. Checked the articulated bay and the V3 payload through release. | 22 s · ring, T+141 and 24 s · slot, T+2087 |
| Griffin-1 | Separated deck trim, bay fittings, foot braces, the FLIP mast collar and CubeRover tread blocks. Checked the Falcon Heavy assembly and LC-39A. | 26 s · payload, T+250 and 28 s · external, T+1220404 |

The ten replays add 411 camera samples and 4,268 foreground hits to the depth suite. The tests also check overlapping triangles within a single material. Opposing faces are allowed where closed parts meet.

| Regression | Camera samples | Foreground hits | Additional checks |
| --- | ---: | ---: | --- |
| [Aircraft](../tests/test-aircraft-depth.mjs) | 24 | 333 | Expanded airfield instances, actual near and far planes, zoom and portrait views |
| [Baikonur](../tests/test-baikonur-depth.mjs) | 80 | 809 | Stacks and sites, docking, EVA, both recovery scenarios and rescue |
| [Apollo 11](../tests/test-apollo-depth.mjs) | 70 | 616 | Imported models, rollout, arm retraction, three screen widths and lunar EVA |
| [Griffin-1](../tests/test-griffin-depth.mjs) | 38 | 353 | Closed and open fairing, separation, restraints and rover deployment |
| [Falcon 9](../tests/test-falcon-depth.mjs) | 73 | 674 | Weld cross sections, engine clearance and array opening and rewind |
| [Starship](../tests/test-starship-depth.mjs) | 126 | 1,483 | Both catches, first and last satellite and three deployment shapes |

For example, the Falcon camera was 2.23 m from the centreline where the lining radius is about 2.13 m. The revised lens is 1.98 m from the centreline. In the Apollo overhead view at T+6, a frame member 1.70 m along the viewing axis fell behind a 2.99 m near plane. The camera now accounts for the width of its field of view and the gap beside the lens. The probe also respects the stage boundaries used by Apollo’s shaders so discarded copies of the GLB cannot obscure a real surface.

## Regression coverage and limits

Run `npm run test:depth` for the shared checks and all twelve replays, or `npm run test:artemis-depth` for both Artemis flights. The [camera test](../tests/test-artemis-depth.mjs) samples the start, midpoint and last usable instant of all 81 camera windows, specific releases and nine points on each of seven Guided moves. It checked 322 frames and 1,880 vehicle surface hits. Rays begin at the eye so a misplaced near plane cannot hide a failure.

The [shared probes](../tests/mission-depth-probes.mjs) also compare triangles within and across baked meshes using their transformed planes and overlapping area. Opposing faces can touch inside a closed joint. The pad check allows those contacts and the SLS check inspects both sides after booster release. The triangle scan covers visible, non-instanced standard meshes in the tested poses. Custom shaders, transparent effects, distant terrain, shadows and subpixel texture filtering still need a motion review. Sampling does not guarantee every pixel, time or graphics device.
