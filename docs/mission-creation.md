# Mission creation rules for AI agents

**Every new SolSim mission must surpass the current Apollo 11 mission in both visual quality and accuracy.** This requirement applies to the whole replay, from the first view to the final event. A stronger model cannot compensate for a less accurate trajectory, and a good orbital fit cannot excuse a visibly unstable launch.

## 1. Establish the Apollo 11 benchmark

Run [Apollo 11](apollo-guide.md) in the current build before designing the mission. Inspect the pad, engine deck, liftoff, staging, independent spacecraft, orbital views and return. Use the same viewport, graphics settings and comparable camera distances when reviewing the new mission.

| Area | Evidence required for the comparison |
| --- | --- |
| Visual quality | Paired views or clips showing improvements in geometry, materials, terrain, lighting, motion and framing. Include close-ups and moving shots. |
| Accuracy | Source-backed comparisons of dimensions, site layout, event timing and flight data. Quantify errors in comparable units where the records allow. |

Identify specific improvements in both areas. Compare equivalent tasks when the flights differ. For a scrub, for example, compare the pad, countdown and shutdown sequence. Explain any gaps in the evidence. If you cannot substantiate an improvement, report that part of the benchmark as unverified and keep it open.

## 2. Reconstruct the actual mission

- Establish the exact date, launch site, vehicle variant, payload, objectives and outcome. Cover the entire relevant flight, including failures, delays, anomalies, deployments, recovery or decay. For a scrub or cancellation, stop at the documented outcome.
- Prioritise flight reports, engineering drawings, mission logs, tracking records, film and dated imagery. Cross-check critical events against independent sources. Record links, page or table numbers, units, time conventions, disagreements and the reasons for your choices.
- Follow the [mission data labels](missions.md#how-to-read-mission-data). Grade event times separately from motion. A recorded cutoff time does not establish the exact trajectory between observations. Identify estimates, modern imagery, compressed intervals and predicted scenarios explicitly.
- Audit the finished replay against the original records. Check what the viewer sees, the instruments display and the guide says. Correct discrepancies in the underlying model and repeat the audit.

## 3. Build the vehicle, launch site and terrain

- **Vehicle and payload.** Match measured dimensions, proportions and stage interfaces. Check engine and nozzle counts, fairings, mounts, antennas, landing gear and other visible fittings against the flown configuration. Inspect the undersides, interiors exposed by separation and deployed spacecraft at the closest available zoom.
- **Launch geometry.** Verify coordinates, elevation, azimuth, vehicle orientation and the relationships between engines, supports, service structures and exhaust paths. Model the correct era’s towers, umbilicals, hold-downs, access routes, flame trench and nearby buildings. Check moving hardware for clearance throughout release.
- **Terrain and satellite imagery.** Use the best available licensed elevation data and imagery at pad, local and downrange scales. Register them to the same coordinates and height datum. Check against identifiable landmarks, period photographs and historical shorelines. Correct visible anachronisms and document remaining substitutions, imagery dates, resolution and credits.
- **Surface transitions.** Follow the ascent from ground level to the global view. Check for floating buildings, buried supports, duplicate structures baked into imagery, texture seams, abrupt changes in relief and shifts in scale or position. Repeat on descent where applicable.

See the Sputnik 1 [site reconstruction](sputnik-site.md) and [hardware audit](sputnik-vehicle.md) for examples of the required detail.

## 4. Reconstruct motion and separation

- Drive the vehicle, exhaust, instruments, ground track, guide, camera cuts and audio from the same mission clock and event data. Verify UTC, elapsed time, countdown, ignition, thrust changes, pitch and roll, peak dynamic pressure, cutoff and insertion against the available records.
- Distinguish commands from physical events. Model thrust decay, attachment release, joint motion, venting, braking, fairing departure, payload release and deployment in their actual order. Preserve documented delays and asymmetry.
- At each separation, verify the attachment points immediately before release. Each object must inherit the correct position, velocity and attitude, then follow its own forces and rotation. Check clearance, relative speed and distance over time. Inspect every departing part from both sides of the separation.
- Pause immediately before, at and after each event. Step through it, seek directly into it, rewind and play again. The same timestamp must reproduce the same state without jumps, intersections, duplicate hardware or lost subjects.

### Critical equipment issues in Guided mode

- Give every critical equipment issue a timed event in the affected scenario and include it in a guided chapter. Use the same event time as the physical model and instruments. Identify the affected part and explain what went wrong and why it matters. Label reconstructed details and avoid attributing a failure to a specific mechanism without evidence.
- During forward guided playback, **pause the simulation at the event, then animate a zoom onto the affected part**. Keep the vehicle, instruments, recordings and mission clock frozen throughout the move. Aim at the actual hardware in its current pose. Honour reduced motion by going straight to the close-up.
- Show an **orange exclamation mark (!)** beside the issue in the **Guided mission** window. Keep the explanation readable and provide **Continue**. Wait for the viewer to resume at their selected speed. Preserve manual camera control and allow a rewind to replay the stop.
- Keep Standard playback and scenarios without the issue uninterrupted. See the [Soyuz 5 guide](../src/spacecraft/soyuz-guide.mjs) and [part views](../src/camera/soyuz-broadcast.mjs) for an example.

## 5. Validate the trajectory and orbit

- Identify the tracked object and distinguish it from spent stages and other payloads. Document the epoch, time scale, units, reference frame, body shape and rotation. Check geographic versus geocentric latitude, altitude datum and surface-relative versus inertial velocity.
- Compare ascent positions, speeds and flight-path angles with observations. Check continuity across powered flight, coasting, staging and changes of reference body. Validate applicable orbital elements, period, apsides, inclination, ground track, manoeuvres and decay across the full replay.
- Separate observations used to fit the model from those reserved for validation. For crossings, compare the same latitude, direction, time convention and orbit. Report sample count, signed timing bias, RMS error and worst absolute error **separately for northbound and southbound passes**. Define the sign of the error.
- Compare before and after results on the same observations. Improve the weaker direction without degrading the stronger one. Investigate systematic errors in coordinates, timing, phase or precession before applying offsets. A fit at one latitude cannot establish accuracy elsewhere.
- Set regression tolerances from the evidence and preserve the checks in tests. Where data are sparse, document the supported interval, interpolation method and limits of any extrapolation. For a non-orbital flight, use the available trajectory and event measurements instead.

The Sputnik 1 [historical audit](sputnik-history.md) and [orbit validation](sputnik-orbit.md#checks-and-limits) show how to document competing accounts, held-out observations and remaining uncertainty.

## 6. Match the broadcast and audit every camera in motion

Whenever a mission broadcast or livestream is available, **always include it in the mission guide and match Auto-Switch Cameras to the broadcast cameras**. Use the original recording where available. Synchronise the video and automatic cuts to the same mission clock, including after pauses, jumps, rewind and Resume auto. Match each shot’s subject, position, direction, framing and zoom. Check the cuts and framing against timestamped reference frames. Record source links, time offsets, gaps and any approximate matches in the mission audit.

Distinguish live coverage from later footage. When the broadcast leaves the flight, loses signal or shows a view the simulator cannot reproduce, keep the relevant action visible and document the substitution. Provide playback controls, a source link and a fallback when video cannot play. The simulation must still work offline.

Register the recording windows and next available start in [the guide](../src/ui/mission-guide.js). Use the [shared players](../src/ui/guide-broadcast.js) and add timing, gap, rewind and camera tests to `npm run test:broadcasts`. Check actual playback alongside the simulation as well as the offline fallback.

Mark **Guide Includes Broadcast** in the relevant roadmap table when the guide includes a TV or webcast recording, even a short excerpt. Leave it blank for audio or photos alone. The catalogue reads this column from the roadmap.

Run the built replay in a browser. Make a checklist of **every automatic and manually selectable camera against every phase in which it is available**. Record the time range, viewport, findings and retest result. Watch each view in motion, including its first and last usable moments, cuts and changes of subject. Sample long coast intervals throughout the mission and inspect every transition at normal speed.

| View | Required inspection |
| --- | --- |
| Ground, tower, engine deck and tracking | Check sightlines, scale, lighting, shadows, plume origin, moving arms, foreground occlusion and long-range tracking. |
| Rocket-mounted, looking down | Watch continuously from ignition until the site leaves view. Inspect roofs, roads, pad edges and terrain for flicker, shimmer, clipping and sudden disappearance. |
| Staging and deployment | Review at normal speed and frame by frame. Keep the release mechanism and departing objects visible through the critical motion. |
| Chase, free orbit, onboard and close-up | Check framing, focus, surface detail, reflections and camera clearance at both zoom limits. Check the horizon and reference body during transfers. |
| Guided equipment close-ups | Watch the move from the preceding view. Check for obstruction, clipping and loss of the part behind the guide. Verify the camera points at the affected hardware on the frozen frame. |
| Landing, recovery or entry | Check contact with terrain or water, attitude, braking, dust, heating, breakup and the final frame against the evidence. |

### Prevent z-fighting and clipping

**Every new mission must use the shared depth calculation and pass surface checks before completion.** Apply these rules to the vehicle, payload, site, terrain and moving assemblies, including both sides of every separation.

- Route Auto, manual, orbit and Guided cameras through [missionNear](../src/camera/mission-depth.js). Supply the real lens position and target range. Leave exterior shots on the range-based default. Mark fixed site views with `ground: true`. Use `onboard: true` only where structure sits close to the lens. For a measured foreground limit use `nearLimit` in metres, or supply a verified `subjectRadius` for a bounded subject. Preserve clearance during transitions and verify the near and far planes at both zoom limits.
- Give each exposed surface one finish. Cut a band or inset into the shell, remove buried faces and duplicate caps, and check tapers, hinges, seams and mating faces in the final baked mesh. Prefer a single mipmapped texture for painted detail. When a separate marking is necessary, conform it to the skin and use [paintedDecal](../src/spacecraft/hardware-detail.js). Keep depth testing enabled. Never offset an entire vehicle to hide an overlap.
- Add the mission’s geometry and camera tests to `npm run test:depth` and its own model suite. Use the [shared probes](../tests/mission-depth-probes.mjs) to check coincident faces, visible surface depth and foreground clearance. Include targeted rays through thin trim, decals and joints before, during and after movement. Cover instanced or shader-driven surfaces separately. See the [Artemis retest](mission-depth.md) and [examples across the catalogue](mission-depth.md#checks-across-the-catalogue).
- Check the built replay in motion for flashing, shimmer, disappearing details and texture bleed. Include close, grazing and long-lens views, daylight and shadow, manual and automatic cuts, zoom, pause and rewind. Hold fixed cameras beyond the automatic cut through the widest pan. Check both sides of closures such as fairings and doors, including the last closed frame. Reproduce defects before editing. Save the camera, timestamp, viewport and matching before-and-after clips. Check filtering, shadows and terrain blending separately. Correct the cause, retest the same shot and check other missions affected by shared changes.

## 7. Verify the complete replay

- Exercise standard and guided launch, highlights and continuous playback, manual camera control, **Resume auto**, event jumps, seeking, rewind and speed changes. Test desktop and narrow portrait and landscape layouts. Confirm controls and captions leave the action visible.
- Test each critical issue at 1× and accelerated speed. Check the exact pause time, orange warning and close-up in Highlights and continuous playback. Resume, rewind across the same event, jump to another chapter and switch scenarios where available. Check the warning clears and the clock never skips or repeats a stop unintentionally.
- Check the selected subject, trajectory, clock, gimbal, engine indicators, estimated fuel and guide against the rendered flight. Check that leaving, restarting and switching missions clears the previous mission’s state.
- Add automated checks for geometry, timing, clearances, trajectory, camera availability and replay behaviour. Use the [Sputnik camera tests](../tests/test-sputnik-cameras.mjs) and [depth tests](../tests/test-mission-depth.mjs) as examples. Run the production build, the new mission’s tests and relevant shared suites such as `npm run test:depth`, `npm run test:engines`, `npm run test:mission-ui` and `npm run test:apollo`.
- Update the [mission guide](missions.md), [sources and credits](sources.md) and [roadmap](../roadmap.md). Put implemented missions first in date order, followed by 20 bold recommendations in priority order, then the remaining suggestions in date order. Follow the [repository commit instructions](../AGENTS.md#before-every-commit).

**Only mark the mission complete after both the visual and historical accuracy audits pass.** Report the Apollo 11 comparison, camera coverage, measured errors, fixes and retests, tests run and remaining uncertainties. Distinguish checks you performed from any that remain unverified.
