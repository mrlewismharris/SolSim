# Vostok 1 replay audit

[Mission guide](missions.md#vostok-1) · [Flight records and residuals](vostok-history.md) · [Vehicle](vostok-vehicle.md) · [Launch and landing sites](vostok-site.md)

**Playable · comparison open.** The reconstructed flight runs from the pad through two landings. The roadmap leaves the quality and completeness checks open. The strongest evidence concerns stage visibility, command and contact timing, and the fit of the orbital radius. Absolute ascent errors, the precise recovery landscape and the full moving-camera comparison remain unresolved.

## Apollo 11 benchmark

[Eight paired views](media/vostok-comparison.jpg) · [Five moving comparisons, 20 seconds](media/vostok-motion.mp4)

The video pairs four seconds each of ignition, liftoff, staging, spacecraft release and recovery. Each side uses the production canvas at 1280 × 720, sampled by seeking in 0.1 s increments and encoded at 10 frames per second. The clip shows changes in geometry and framing at mission speed. It cannot measure interactive frame pacing or resolve the 20 ms gap between the final booster contacts. [Image and model credits](sources.md) cover both missions.

The first inspection used Apollo 11 in the existing simulator at 1280 × 720. Further checks used the production renderer in Firefox, with the same graphics settings and the left dock for each pair. The comparisons use the replay's framing at 1× zoom, with Site 1 selected for the Vostok pad. Different lenses and vehicle sizes limit direct comparisons of fine detail. Times are elapsed seconds from each mission's own zero.

| Phase | Apollo 11 | Vostok 1 | Finding |
| --- | --- | --- | --- |
| Pad | −10 | −10 | Apollo's close view shows the paint and ribs well. Vostok's wider shot shows the rail approach, trench and retracting structures together. A close detail comparison remains open. |
| Engine area | −6.4 | −6.4 | Vostok looks up through the pit and shows all 20 main chambers at ignition. The Apollo engine-deck shot shows the skirt and a portion of the nozzles near the tower. |
| Liftoff | 1 | 1 | Exhaust obscures much of Saturn V. The railway angle keeps the stack visible as the support arms open. |
| Staging | 166 | 122.2 | The distant Apollo view gives little separation detail. All four boosters, the continuing core and the open gaps between them are visible in the cross. |
| Orbit | 810 | 810 | Apollo remains attached to S-IVB. Vostok's spherical shell, fittings, antenna silhouettes and reflected limb are distinct in independent flight. |
| Release | 11793 | 689 | Both pairs are visible. Vostok shows the gap opening directly over Earth. Apollo shows the relative motion against dark sky. |
| Entry | 702275.7 | 5730 | Apollo has particularly clear plasma against darkness. Vostok shows the darkened shell and a luminous wake in daylight. Neither view establishes more accurate heating. |
| Recovery | 703105 | 6350 | Vostok keeps both inflated harness canopies, lines and the field in frame. The top of the Apollo parachute assembly is outside the sampled view. |

### Comparable measurements

Apollo references are the [NASA launch vehicle description](https://www.nasa.gov/image-article/launch-of-apollo-11/) and [NASA SP-4029, Apollo 11 ascent and Earth orbit](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11a_Summary.htm). The Vostok pages linked above identify the engineering reports, tables and assumptions for each comparison.

| Check | Apollo 11 | Vostok 1 | Limit |
| --- | --- | --- | --- |
| Overall size | Saturn V mesh 110.778 m, +0.135 m from the rounded 363 ft | 38.360 m tall and 10.303 m across the fins, within 1 mm of the specified envelope | The Apollo difference is within half a foot of rounding. Neither check establishes the accuracy of every fitting. |
| Launch site | LC-39A, 28.6084° N, 80.6041° W | Site 1 within 16 m of Keldysh table 3. The support arms turn 3.779° by 0.4 s, within the reported 3.5°–4.1° | No equivalent survey of both pads. The arm motion uses the reported range as a constraint. |
| Timed events | S-IC cutoff 161.63 s and parking orbit 709.33 s | Block E cutoff 677.08 s and spacecraft release 687.10 s | Zero residual at these inputs. Vostok resolves the 20 ms delay between the release command and the push. The Block A separation time is uncertain. |
| Geocentric radius | Parking orbit 6557.00 to 6562.08 km, residuals −4.33 and −2.03 km | Release near perigee and first apogee 6559.48 and 6705.32 km, residuals +0.23 and +0.07 km | Vostok has a closer fit to the reported radii. The flight records helped constrain the solution. |
| Period and inertial speed | Model uses 88.18 min. Insertion speed about 7790 m/s, −3.1 m/s | Osculating period −2.05 s from 89.44 min. At release the difference is about −10 m/s | No advantage established for Vostok on these checks. |

The Apollo radius check samples the [parking orbit](../src/spacecraft/apollo-orbit.js) every 0.5 s between parking insertion and translunar ignition. SP-4029 gives 98.9 and 100.4 nautical miles above a 3443.934 nautical mile radius. Convert the sums at 1.852 km per nautical mile. Vostok uses the integrated geocentric distance and the historical 6378.245 km reference radius. The renderer maps the ellipsoidal height to the shared 6371 km visual globe. The comparison concerns the flight model.

### Independent crossing check

Replay minus reference, in seconds. Positive means late. The [16 held-out Energia parallels](vostok-history.md#independent-reconstruction-check) come from another reconstruction. No raw crossing series was available. The baseline propagates the earlier Runes elements with SGP4.

| Direction | Samples | Baseline bias / RMS / worst absolute | Replay bias / RMS / worst absolute |
| --- | ---: | ---: | ---: |
| Northbound | 6 | +55.46 / 55.55 / 61.56 | −37.12 / 37.38 / 46.04 |
| Southbound | 10 | +58.81 / 59.80 / 66.49 | −34.87 / 36.42 / 63.22 |

Both RMS errors improve. Both legs still run early. The [flight reconstruction](vostok-history.md) discusses the phase discrepancy, the recorded dawn call, the alternative entry solution and the conflicting accounts of touchdown. The replay uses the engineering report's separate 07:48 and 07:53 UTC landings. The harness and equipment represent the pilot's trajectory after ejection.

## Camera checklist

Manual availability includes both endpoints. An automatic interval ends when the next one begins. All values are elapsed seconds. The last column records desktop Firefox samples at 1637 × 834 or 1280 × 720. These were spot checks. **A complete 1× motion review, including the endpoints, both zoom limits and reverse cuts, remains open for every row.** The numerical pass evaluates each dedicated view at 1280 × 720, 390 × 844 and 844 × 390.

| Camera | Manual | Automatic | Inspected frames and retests |
| --- | --- | --- | --- |
| Site 1 · aerial | −5400 to 5 | −5400 to −4144.7, −3121.7 to −1623.7, −239.7 to −37 | −5400, −1872, −10. Moved the camera clear of the tower. Four of 14 sightlines were obstructed before the move, zero after. Retested daylight road colours at −10. |
| Hatch · access deck | −5400 to 0 | −4144.7 to −3121.7 | −4139.7. Hatch visible from the boarding platform. |
| Railway · launch | −5400 to 9 | −1623.7 to −239.7, −37 to −13.7, −3.4 to 5 | −1580, 1 and 3.95. Tower withdrawal, opening arms and lateral exhaust visible. |
| Engine pit · 20 chambers | −5400 to 1.5 | −13.7 to −3.4 | −6.4. The five clusters of four chambers and the illuminated pit are visible. |
| Range tracker | 0 to 90 | 5 to 9, 31 to 49 | 6. Stack clears the pad. Long-range tracking still needs visual inspection. |
| Climb · looking down | 4 to 119.5 | 9 to 31, 56.4 to 69.4 | 11, 29, 62. Retested after widening the view to include the nose and correcting the daylight material on the cloned relief. The historical patch remains visible. |
| Korolev cross | 107 to 132.7 | 112 to 131.7 | 119.74, 120.8, 122.2, 124. All four nose pivots and the developing gaps are visible. |
| Fairing · broadside | 145.64 to 167.55 | 149.64 to 165.55 | 155, 156.3, 157. Switched sides to avoid solar glare. Both halves and the exposed shell are visible on retest. |
| Block E · hot staging | 293.2 to 327.5 | 301.2 to 324.5 | 313.2, 314.8, 315.6. Block E and the receding lattice remain in view. |
| Spacecraft separation | 667.08 to 705.1 | 673.08 to 696.1 | 687.1, 689. Retested after the shell shader fix. Both objects visible. |
| Vostok · Earth limb | 687.1 to 5509.5 | 696.1 to 1076.3, 1102.3 to 2636.3, 2890.3 to 4076.3, 4756.5 to 5330.3 | 810, 2550, 3724, 3840. Reoriented the camera before dawn and saw the Sun emerge beside the shell on retest. |
| Cabin and instruments | 696.1 to 4738.5 | 1076.3 to 1102.3, 2636.3 to 2890.3, 4076.3 to 4679.5 | 1080. Corrected duplicate GLSL variable names that made the sphere disappear. Shell and reflections visible on retest. The [cabin TV excerpt](baikonur-tv.md#vostok-1) now holds an exterior hatch view for 26 s. Numerical checks confirm alignment at both ends and at the radio call. |
| TDU · retrofire | 4080.3 to 4738.5 | 4679.5 to 4728.5 | 4710. Firing indicator and engine visible. Rechecked the thrust direction numerically. |
| Module separation | 4728.5 to 5352.3 | 4728.5 to 4756.5, 5330.3 to 5351.3 | 4738.5, 5343. Combined stack and thermal separation inspected. |
| Ballistic entry | 5350.3 to 5858.5 | 5351.3 to 5852.5 | 5510, 5700, 5730. Scorch pattern visible through a velocity-aligned wake. |
| Ejection port | 5843.5 to 5864.5 | 5852.5 to 5863.1 | 5859, 5860.7, 5862. Open hatch, seat and sphere in frame. |
| Empty capsule | 5860.5 to 6380.3 | 5882.5 to 5890.5, 5908 to 5919.5, 6051.3 to 6068.3 | 5885, 5910.75, 6060.3, 6067. Widened the shot to include the drogue and main. Retested at deployment and contact. |
| Recovery parachutes | 5860.5 to 6380.3 | 5863.1 to 5882.5, 5890.5 to 5908, 5919.5 to 6051.3, 6068.3 to 6380.3 | 5866, 5905.7, 5922, 6110, 6350, 6375. Main and reserve share the frame. Checked the settled harness. |
| Third person | −5400 to 6380.3 | 49 to 56.4, 69.4 to 112, 131.7 to 149.64, 165.55 to 301.2, 324.5 to 673.08 | Standard ascent and manual orbit at dawn. Drag and Resume auto checked. Manual capsule selection after drag also covered in the model tests. |

Bird’s eye, Horizon, Free look and Ground are shared simulator modes. Their manual behaviour throughout the replay, especially ground-observer sightlines, remains to be reviewed. The [shared near-plane calculation](../src/camera/mission-depth.js) is used for the dedicated shots. The [camera tests](../tests/test-vostok-cameras.mjs) exercise the near plane, field of view, time windows, automatic cuts and selected geometry. They cannot detect shader compilation problems, flicker, terrain shimmer or other pixel-level defects.

## Verification record

- **Flight and rendering.** The four suites in `npm run test:vostok-model` passed. They include timing, orbital fits, terrain contact, hardware clearances, power and fuel, and 120,789 camera samples across three aspect ratios. Event, cut, chapter and window boundaries were revisited in reverse order at the boundary and 1 ms either side. The maximum mismatch between the vehicle axis and integrated braking direction fell from 1.49937° to 0.00000121°. The largest sampled rotation rate was 6.002°/s.
- **Controls.** Firefox ran a locally embedded copy of the production renderer. Standard and guided launches, search, event selection, scrub, 1× playback, ±10×, Highlights, continuous playback, dragging, Resume auto, restart and switching between missions were exercised. At T+6060.3 s the sphere read 0 m while the harness was still about 2.14 km above the field. Engine counts followed the 20, 4, 1 and 0 sequence through ascent, then 1 and 0 for braking.
- **Layouts.** At deployment the guide, chapter controls, play and timeline passed centre-point hit checks at 1280 × 720, 390 × 844 and 844 × 390 without guide overflow. Full caption and subject clearance across all chapters on small screens remains open.
- **Shared checks.** The production build, depth, engines, navigation, units and mission camera tests passed. The model and timeline checks preceding the browser portions of the Sputnik, Apollo and mission UI suites also ran. The sandbox denied the Vite preview server permission to listen on localhost and prevented Playwright Chromium from starting. The browser portions of those suites and the Vostok browser suite remain unverified.
- **Further review.** Run `VOSTOK_AUDIT=1 npm run test:vostok` where Vite and Playwright can run. The [browser test](../tests/test-vostok.mjs) records the replay with time markers, paired views, manual shots and automatic transitions under `screenshots/vostok-audit/`. Inspect the recordings at normal speed, especially the downward-facing climb, release clearances, the regional terrain blend and both ground contacts. Retain before-and-after clips for any moving defects.
