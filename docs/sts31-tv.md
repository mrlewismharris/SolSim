# STS-31 recordings and camera timing

**Jump to recording** in the [mission guide](missions.md#mission-recordings) goes to the next excerpt. At 1×, choose **Unmute** to hear flight controllers, the crew and commentators. Pausing or seeking the simulation also moves the video. At other speeds the player suspends playback. The 12 clips run for 9 minutes 23 seconds in total and work offline. If a browser cannot play WebM, the guide still offers the archive link, a retry button and the simulated view.

## Source and timeline

NASA’s Goddard Space Flight Center published the [STS-31 Mission Highlights Resource Tape](https://svs.gsfc.nasa.gov/13081/) in 2018. It combines original 1990 NASA television, onboard images, control room shots and radio. NASA edited the programme, including the sound. No continuous, independently timecoded public feed was located. The [replay schedule](../src/spacecraft/sts31-archive.mjs) therefore aligns separate stretches by picture and event. Audio calls can lead or follow the visible action.

Times below are elapsed seconds from 24 April 1990 at 12:33:50.990 UTC. Each interval includes its first instant and excludes its last. Tape offsets refer to the WebM on the NASA page, rounded to 0.1 second. Clips retain the source speed. A narrow border was cropped, the picture reduced to 480 × 360 at 24 fps and the audio mixed to mono with short fades. The source's wake-up songs are excluded.

| Excerpt | Tape start (min:sec) | Replay start (s) | Length (s) | Reference for placement |
| --- | ---: | ---: | ---: | --- |
| Vent hood | 08:11.2 | −327 | 15 | Camera 160 looks up at the vent. Retraction time estimated. |
| Hold | 08:44.0 | −211 | 26 | The hold call at 08:52 comes about eight seconds into the clip. |
| Liftoff | 09:26.8 | −34 | 120 | Countdown superimposed on the pad, then ignition at the base of the stack near 10:00.8. |
| Booster separation | 11:33.5 | 113.75 | 22 | Both separation plumes appear at 11:45.5. |
| Lifting Hubble | 21:02.3 | 87069.01 | 28 | Reflections of the forward bay wall move across the telescope’s cover. |
| Mast deployment | 24:48.3 | 93240 | 22 | Goddard gives elapsed time as 1 day 1 hour 54 minutes at 24:38. |
| Antennas | 26:08.3 | 96969.01 | 22 | Shriver reports both dishes moving. |
| Port wing | 26:58.3 | 100569.01 | 40 | First motion call and copper-coloured blankets emerging. |
| Starboard wing | 31:24.1 | 105373.01 | 50 | The crew reports a stop around 32:08, a few seconds after the estimated halt. |
| Restart | 34:33.1 | 109438.01 | 15 | Close-up of renewed movement. The crew confirms it at 34:45. |
| Free flight | 36:35.1 | 111875.01 | 35 | The tape cuts from Houston to Hubble already clear of the arm. Release itself uses the reconstruction. |
| Approach and landing | 51:36.4 | 436462.26 | 168 | The turn to Runway 22, main wheels at about 53:19.4 and nose wheels at 53:31.4. |

The unberthing, appendage and free-flight excerpts illustrate phases. Exact synchronization of those movements with UTC is unverified. In particular the mast time is a minute-resolution call, and the flight day two edit omits much of the troubleshooting. The 27.75-second replay gap after T+86 accommodates the edited ascent sequence. Applying the liftoff offset to the entire tape would show booster separation about 21 seconds early.

The [mission report](https://ntrs.nasa.gov/citations/19920008146) on printed page 17 groups the aperture door with equipment deployed before release. The tape distinguishes the latch opening at 30:25 from the later command to open the door at 43:49. [NASA’s history, SP-4219, chapter 16, page 372](https://www.nasa.gov/history/SP-4219/Chapter16.html) confirms that the optics remained covered after release. The model keeps the cover shut during separation.

## Cut references

The [automatic views](../src/camera/sts31-broadcast.mjs) follow the shared clock in both directions. Switch times below come from frame changes in the NASA copy. Lens positions and zoom are estimates. No claim of exact camera calibration is made.

* At the hold, the pad view widens at T−209.08 and closes again at T−204.36. Where NASA cuts to the controllers, the replay stays on the vehicle. The Guided warning temporarily focuses on the oxygen connection.
* The countdown switches to a distant shot at T−31.23, the pad at −22.01, camera 170 on the engines at −16.75, the pad at −12.13, the engines again at −9.43 and the pad at −0.37. At +3.02 the distant camera shows Discovery climbing above the steam.
* Tracking starts at +8.66 and changes angle at +24.12. The replay keeps following the vehicle through the tape’s brief cloud obstruction. At +59.46 the TV switches to a more distant perspective. A wider simulation shot at +119.75 makes the departing boosters easier to see than in the bright plume on the original long lens.
* The bay and Hubble views substitute exterior shots for the reflection, crew window and onboard views. The solar-array camera follows the port and then the starboard mechanism. The free-flight view keeps Hubble centred through a cut to the crew cabin at about 36:52.
* Relative to main wheel contact, the approach switches to a frontal view at −42.46 seconds. A wide shot runs from −23.45 to −17.84. At −0.92 a port-side lens follows touchdown. At +5.20 the camera returns to the front for nose lowering and rollout. Exact tracking sites remain uncertain.

### Launch framing

These checks use a 4:3 perspective camera at the aspect ratio of the NASA copy. The first three rows measure height above the bottom edge as a percentage of picture height. The last measures the horizontal distance from the stack base to the tank tip as a percentage of picture width. The NASA values are estimates read from single frames of the local liftoff excerpt. Glare obscures the engine end during tracking.

| Feature | Mission time / excerpt time | NASA TV | Initial projection | Retest |
| --- | --- | ---: | ---: | ---: |
| Stack base | −18 s / 00:16 | ≈26% | 17% | 26% |
| Lightning mast tip | −18 s / 00:16 | ≈86% | 111% | 86% |
| Tank tip | +8.60 s / 00:42.60 | ≈80% | 115% | 80% |
| Stack span | +82 s / 01:56 | ≈34% | 12% | 36% |

Raising the pad aim point to 37 m and widening its vertical half-frame to 76 m brought the lightning mast into view. The press camera follows 77% of the rise, allowing the nose to approach the top of the frame just before the cut. The two later tracking views use estimated offsets of 22 km and 45 km with half-heights of 33 m and 36 m. This preserves a side view of the stack. The [camera tests](../tests/test-sts31-tv.mjs) check the projection either side of the tracking changes.

## Independent optical timings

The replay follows [flight report table I](https://ntrs.nasa.gov/citations/19920008146) for weight on wheels and stopping, and [NASA's mission summary, page 2-39](https://historycollection.jsc.nasa.gov/JSCHistoryPortal/history/reference/TM-2011-216142.pdf#page=57) for physical booster separation. The release command precedes separation. [JSC-24404, printed page 1 and appendices B and C](https://nara-media.s3.amazonaws.com/electronic-records/rg-255/RPTS/JSC_24404_LESC_28304.pdf) supplies separate optical readings. The last column subtracts the camera time from the simulation time. These readings check the event clock. They cannot establish the delay in the edited TV feed.

| Event | Replay UTC | Cameras | Optical UTC (seconds in the minute shown) | Difference (ms) |
| --- | --- | --- | --- | --- |
| 24 April, boosters | 12:35:56.740 | E208, E206, KTV-5 | 56.776, 56.807, 56.823 | −36, −67, −83 |
| 29 April, first main contact | 13:49:56.250 | DTV-3, DTV-1, DTV-2 | 56.981, 57.049, 57.115 | −731, −799, −865 |
| Nose contact | 13:50:08.250 | DTV-3, DTV-1 | 09.194, 09.229 | −944, −979 |
| Wheels stop | 13:50:58.250 | DTV-3, DTV-1 | 56.574, 59.712 | +1676, −1462 |

DTV-3 was near the threshold on the port side. Its report flags a poor angle for judging the stop. The summary also rounds launch to 12:33:52, 1.01 seconds after flight report zero. The time basis stays fixed throughout, preserving both the flight clock and these discrepancies.

## Stills and checks

NASA Johnson Space Center supplied [the catalogue view of the starboard cassette](https://images.nasa.gov/details/s31-10-035), [the crew](https://images.nasa.gov/details/S31-12-031), [low hover](https://images.nasa.gov/details/s31-04-027), [Sullivan suiting up](https://images.nasa.gov/details/s31-03-027), [the deployed wings](https://images.nasa.gov/details/S31-76-026), [Hubble drifting clear](https://images.nasa.gov/details/s31-76-039) and [the landing](https://images.nasa.gov/details/s31-s-135). Photos illustrate the corresponding flight phases and may precede or follow the exact event shown. See [NASA’s media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/).

[Archive tests](../tests/test-sts31-tv.mjs) check file durations, event offsets, chapter coverage, gaps, cuts and reverse seeks. Each local file was decoded in Chromium through the shared player with the network disabled, paused, scrubbed in both directions and played at 1×. The [guide test](../tests/test-guide-broadcasts.mjs) passed in the built replay at 1380 × 850 with external requests blocked. It decoded all 12 recordings, checked the selected cameras, played through liftoff, exercised a missing file and retry, then loaded the spacesuit photo. A separate layout check at 11 screen sizes from 320 × 560 to 1440 × 900 found no clipping of the paused T+121:16:05.265 readout in either the default or bottom dock.
