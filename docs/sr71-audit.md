# SR-71 Blackbird · replay audit

[Mission guide](missions.md#sr-71-blackbird) · [28-second preview](media/sr71.mp4) · [Flight evidence](sr71-flight.md) · [Aircraft](sr71-aircraft.md) · [Beale and Edwards](sr71-terrain.md)

The replay is playable in Standard and Guided modes. **The overall Apollo 11 benchmark remains open.** Course length, runway registration, local imagery and several camera views show measurable improvements. The public accounts lack the time series needed to establish greater historical accuracy over the entire flight.

## Apollo 11 comparison

The baseline used a production build of Apollo 11 before adding the Blackbird. Reviewed the pad, F-1 deck, liftoff, first stage release, parking orbit, separate spacecraft, mains and splashdown. Both flights used Chromium at 1,280 × 800, device scale 1, default graphics, 1× zoom and the interface hidden. The [paired clip](media/sr71-comparison.mp4) shows Apollo on the left and the Blackbird on the right. Each shot spans two simulation seconds at 18 samples per second. These are equivalent tasks with different vehicle sizes and lens distances.

| Clip | Apollo 11 start (s) | SR-71 start (s) | Observation |
| --- | ---: | ---: | --- |
| 0–2 s | −33 | −44 | Launch site. Beale has a crowned, grooved runway, individual slab joints and rubber deposits. The surrounding aerial image resolves about 2.2 m per pixel against roughly 4.4 m around the Cape. Apollo has more complex service structures. |
| 2–4 s | −6.2 | −30 | Engine detail. Both J58 exhausts stay visible together with lit rings, separate nozzle petals and shock cells. The Apollo deck shows the underside of a single bell and startup haze at closer range. |
| 4–6 s | +0.8 | −1.8 | Liftoff. Both main wheel groups and their shadows stay legible against the concrete. The Saturn V is partly obscured by its launch cloud. |
| 6–8 s | +161.95 | +4 | Moving hardware. The folding gear occupies more screen space than the first stage in the default Apollo view. The two flights have different mechanisms. |
| 8–10 s | +749.33 | +2,137 | High-altitude chase. Panel boundaries, heat-darkened finishes and both exhausts remain visible above the relief. The lighting follows the solar ephemeris. |
| 10–12 s | +361,020 | +719 | Relative motion. Compare Eagle and Columbia with the tanker disconnect. The boom camera frames the contact point directly. |
| 12–14 s | +702,870 | +5,211.6 | Recovery. The Blackbird and inflating drag chute share the frame. Apollo's mains extend above the default view. |
| 14–16 s | +703,114.5 | +5,229 | Contact and release. Columbia splashes down. The Blackbird continues beyond its released canopy. The [preview](media/sr71.mp4) shows the revised wide view through collapse. |

### Measurement checks

- The [airframe fit](sr71-aircraft.md) is within 6.9 mm of NASA's rounded length, span and height. The parked wheelbase also matches the Army Corps drawing. The main gear station on that drawing is flagged as uncertain.
- On the same 3,657.6 m runway baseline, the [local WGS84 calculation](sr71-terrain.md) reduced the opposite threshold offset from 6.34 m using Apollo's mean-radius sphere to 0.41 m. Contemporary airfield structures and imagery remain approximations.
- The [course test](sr71-flight.md#quantitative-audit) independently sums 500 WGS84 chords per pass. Correcting the chart scale reduced the length error from +42.29 m to below 0.001 m per 25 km. The two simulated speeds average 3,529.56047 km/h, +0.00047 km/h against the fitted record. Equivalent geographic resampling of Apollo's Earth return differs from its model sphere by −42.67 m per 25 km. These are projection checks. The precision of the model does not establish where the historical gates lay.
- The flight test checks 53,041 samples. The revised descent reduced the estimated peak dynamic pressure from 91.43 to 32.03 kPa. The second exit is 9.84 ft above its entry and about Mach 3.235 against the pilot's recollection of Mach 3.2. The clock, pass splits, approach, tanker encounter, unstart side and chute timing are estimates. Apollo has many more individually recorded event times. No orbital phase, staging, payload deployment or independent radio time series applies to this record attempt.

## Camera checklist

The [camera schedule](../src/camera/sr71-broadcast.mjs) has 44 automatic shots. Times below are elapsed seconds from liftoff. Each shot runs until the next cut or the end at +5,260. **All** means every phase from −44 through +5,260. This includes departure, tanker contact and release, acceleration, both passes, reversal, descent, tower pass, approach, touchdown and rollout.

The production browser test plays across each cut at 1×. Manual motion samples at 1,280 × 800 used −44, −10, 0, 3.62, 72, 260, 300, 741.6, 972.3, 1,800, 2,128, 2,276, 2,605, 3,660, 3,662, 4,120, 4,959.7, 5,110, 5,204, 5,210, 5,216, 5,231.5 and 5,259.65 where available. The 12 selectable cameras were also inspected at 0.38× and 8×. Long intervals were sampled. The review does not cover every frame, orbit angle or combination of user-moved panels.

| View | Availability | Automatic starts | Findings and retest |
| --- | --- | --- | --- |
| Ground spectator | −28 to 0 | −21 | The lens tracks from 174 m beside the runway. The zoom finishes before rotation. |
| Runway tracker | −44 to 4 and 5,204 to 5,260 | −24, 5,205 | Moving lens tracks from beside the runway. The underside clears the ground through rotation, flare and touchdown. |
| Chase | All | −6, 740, 994.3, 1,499.3, 2,137, 2,486, 3,671, 4,966 | Widened the lens through the bank reversal to hold the tail and both jets. |
| Port wing | All | 3, 976.3, 2,240, 3,685.731, 4,956, 5,110 | Extended the first side view through most of the gear cycle. Rechecked the tower pass and approach. |
| Forward quarter | All | −44, 26, 2,112, 2,504, 3,648, 3,778, 4,980, 5,231.8 | Compact telemetry clears the tail. The camera crosses the nose continuously in the climb. |
| Tandem canopies | All | −33, 3,614 | Glazing, seats and suit details remain visible. No cockpit interior view is claimed. |
| J58 exhausts | All | −30, 967.3 | The 4 cm near plane initially produced gaps in the sky. Pinning sky depth to the far plane removed the holes. Inspected both nozzles and the right-hand power loss. |
| Starboard inlet | All | 1,480.3, 3,665 | The cone retracts in the climb. The guided inspection targets the nacelle at the unstart. |
| Dorsal camera | All | 15, 2,127, 4,940, 5,196 | Rechecked the sky fix, airfield departure and return. The canopies provide a fixed reference through the bank. |
| Overhead | All | 2,085, 2,256, 3,760 | Reversed the diagonal to move the tail clear of the course panel. Regional imagery softens outside Beale and Edwards. |
| Tanker formation | 260 to 742 | 265, 309, 726 | Moved the receiver away from the engine panel. At high magnification the lens follows the receiver port. |
| Refuelling boom | 260 to 742 | 293, 716 | The tip meets the port at +300 and stays attached until +720. Checked disconnect, separation and rewind. |
| Braking parachute | 5,210 to 5,231.9 | 5,211.55 | The lens now widens as the canopy falls behind. Both objects remain visible through collapse. |
| Third person, Bird’s eye, Free look and Horizon | All | Manual | Sampled orbit, overhead, nose and horizon views across all phases. Dragging leaves the automatic camera and Resume auto restores it. |
| Guided inlet inspection | +3,662 | Guided only | The clock stops first. The camera then approaches the starboard nacelle. Reduced motion moves directly to it. The warning clears on Continue or a chapter change. |

[Warning and controls at three sizes](media/sr71-inlet.jpg) · [Main gear folding before and after correction](media/sr71-gear.mp4). The gear clip compares an isolated sweep from extended to retracted. The production replay takes 14 seconds to retract. Correcting the direction and linkage removed the outward swing. The main tyre mesh gap stayed below 1.26 mm on the flat reference plane through rotation and landing. The terrain retest also checks the actual runway crown.

## Repeating the checks

Run `npm run test:sr71` for the flight, aircraft, terrain, 135,954 camera frames, production build and replay. Set `SR71_AUDIT=1` for the additional normal-speed cuts and screenshots in `screenshots/sr71-audit`. The mathematical camera checks include the [shared depth logic](../src/camera/mission-depth.js), camera availability, gimbal axes, lens clearance, inlet aim and boom contact.

The browser checks cover Standard and Guided launch, all 24 event jumps, restarting, manual selection, Resume auto, seeking, reverse playback and switching to Wright Flyer. Highlights and continuous playback stop at the same millisecond at 1× and 20×. The engine display changes from two powered J58s to one at the stop. The right side is illustrative. The warning and Continue control were checked at 1,280 × 800, 390 × 844 and 844 × 390. A separate Photo mode check saved a PNG during the first pass.
