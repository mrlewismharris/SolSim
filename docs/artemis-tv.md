# Artemis I on NASA TV

[Replay guide](missions.md#artemis-i) · [Guide with NASA TV](media/artemis-guide-tv.jpg) · [Paired launch frames](media/artemis-tv.jpg) · [Folded wing retest](media/artemis-wings-retest.mp4) · [All camera windows](artemis.md#camera-checklist)

Choose **Launch Guided Mission** and **1×**. The recordings start muted. Use **Unmute** for commentary. Turn **Highlights** off to see every cut during the countdown. **Hide video** stops the stream without changing the camera. Choose a manual camera or drag the scene at any time, then use **Resume auto** to rejoin the sequence.

The guide uses the [NASA Image and Video Library](https://images.nasa.gov/) recordings of the original live programs. The simulation controls playback. A seek, pause or equipment stop retimes the picture. Other speeds suspend streaming. The mission continues if a request fails. **Retry video** and the program link remain available. The recordings require a network connection. Standard playback and unrecorded gaps use no video.

## Source clocks

Video times are seconds from the start of the archive's `~medium.mp4` rendition. Use these offsets with the [coverage table](../src/spacecraft/artemis-archive.mjs). Other edits of the broadcasts, including YouTube, have different lead-ins. Flight times below are elapsed SI seconds from 2022-11-16 06:47:44 UTC.

| Recording | Alignment point | Evidence and limits |
| --- | --- | --- |
| [KSC live launch coverage, full program](https://images.nasa.gov/details/KSC-20221116-VP-MMS01-0001-Artemis_I_Live_Launch_Coverage_4K_FULL_PROGRAM_lowbitrate) | 11901.967 at liftoff | First solid booster flash, frame 357059 at 30 fps. Fully bright one frame later. Checked the visible clock through 01:58:20. |
| [JSC outbound flyby, part 1](https://images.nasa.gov/details/jsc2022m000273_Artemis_I_Outbound_Powered_Flyby_Coverage_Part_1) | 9253.1 at outbound burn | The announcer gives 15 seconds remaining at 9238.1. Approximate to a second. The broadcast uses animation during the loss of signal behind the Moon. |
| [JSC distant orbit insertion](https://images.nasa.gov/details/jsc2022m000275_Artemis_I_Distant_Retrograde_Insertion_Coverage_221125) | 1345 at ignition | Announcement, confirmation at 1356 and cutoff call near 1443 constrain this to about 10 s. Solar wing view, animated burn at 1353, wing again at 1408. |
| [JSC departure from lunar orbit](https://images.nasa.gov/details/art001m1503352130-Artemis_I_Orion_Prepares_to_Leave_DRO_221201_1732085) | 1404.5 at ignition | Image jolts 106 s apart, consistent with the 105.1 s burn. Estimated within 2 s. The array remains visible. |
| [JSC entry, splashdown and recovery](https://images.nasa.gov/details/jsc2023m000058_Artemis_I_Entry_Splashdown_Recovery_Coverage_221211_720) | 3615 at service separation and 6022.3 at splash | Countdown and onboard image, then first white spray on the long lens. See [descent](#entry-and-splashdown). |

The launch program plays from T−60 to +534, +1150 to +1520, +3116 to +3258 and +5160 to +7057 s. Studio features and long gaps interrupt flight coverage. The guide leaves those intervals to the model. There is no continuous 25-day recording here. The second lunar flyby is reconstructed without a verified full program in the NASA library.

## Launch camera checks

The [launch cuts](../src/camera/artemis-launch.mjs) use the first incoming frame at a cut and the midpoint of each short dissolve. SolSim switches directly. The replay rounds to the nearest millisecond. Its timing precision exceeds the recording’s 33 ms frame spacing. Network buffering and rendering can delay the displayed frame. Playback continues through buffering. The guide corrects small delays by adjusting video speed by up to 4% and seeks again if the error exceeds 0.14 s at 1×.

The [isolated camera inventory](https://images-assets.nasa.gov/video/KSC-20221116-MH-AJN01-0001-Artemis_I_Isolated_Launch_Views-3314595/metadata.json) names the feeds. The visible 917, 907 and 808 labels and [isolated views by camera](https://www.youtube.com/watch?v=lLALLUyd-nI) help identify the angles. The tower lies north of the stack. Its position to the left of the upper stage places 917 and 907 on the west side. The two skirts straddle the four core nozzles on 808. The first setup south of the stack placed the lens behind the tail masts. Moving it to the north side cleared the sightline.

Positions are **reconstructed**, in metres south, up and west of the pad centre at the nozzle plane. Heights include a curvature correction when converted to world coordinates. The model uses a fixed position per lens, pans towards the moving vehicle and varies the focal length. The airborne view is a single approximate vantage point. No surveyed lens coordinates, optical calibration or aircraft track were available.

| Camera | Origin (m) | Available (s) | Automatic intervals (s) |
| --- | --- | --- | --- |
| Launch complex | 2720, −22, 90 | −60 to 6 | −60 to −52.8 |
| Upper umbilicals 917 | −73, 97, 142 | −60 to 1.6 | −52.8 to −36.333 |
| Profile 907 | 116, −12, 430 | −60 to 3 | −36.333 to −19.933 |
| Skirts 808 | −13.8, 1.68, 0.48 | −60 to 1.6 | −19.933 to 1.6 |
| Tower looking down | −12.9, 103, 1.8 | −60 to 5 | 1.6 to 4.867 |
| Across the lagoon | 4740, −22, 2930 | −60 to 15.067 | 4.867 to 15.067 |
| Coast tracker | 5800, −18, −310 | 15.067 to 45.933 | 15.067 to 31.633 and 37.833 to 45.933 |
| Southern range | 15900, −20, 9400 | 31.633 to 105.8 | 31.633 to 37.833, 55.433 to 62.6, 73.033 to 94.4 and 100.967 to 105.8 |
| Wide tracker | 6800, −22, 1100 | 45.933 to 73.033 | 45.933 to 55.433 and 62.6 to 73.033 |
| Aft | 2390, −19, −2810 | 94.4 to 140.133 | 94.4 to 100.967, 105.8 to 120.4 and 131 to 140.133 |
| Booster trail | 22200, −17, 21900 | 120.4 to 164.833 | 120.4 to 131 and 140.133 to 164.833 |
| Airborne | 34500, 14400, −63000 | 164.833 to 232.5 | 164.833 to 182 and 205.6 to 232.5 |

The broadcast’s lights and plume often saturate the picture. SolSim retains visible hardware, including the three departing panels under the tracker and title card at 182–205.6 s. The tracker’s UTC stamp lags the program by about three seconds near the release. The model follows flight data through the delayed cutoff animation. There are no simulated studio, logo or signal-loss cuts. In space and during entry, camera choices reflect visible hardware and real body directions. Some angles differ from NASA’s animations.

### Projection check

The measurements below compare projected landmarks with approximate readings on 490 × 276 reference frames. The [camera tests](../tests/test-artemis-cameras.mjs) use the same unshifted 16:9 frustum and no zoom. These are fitting targets. They do not independently establish the physical baseline. The [paired images](media/artemis-tv.jpg) use the production 1280 × 800 viewport. A visible guide can widen or shift a shot to leave the subject clear.

| Feature | NASA, approx. | Original Auto | Revised Auto |
| --- | ---: | ---: | ---: |
| Opening stack height / frame height | 39% | 65.0% | 39.4% |
| 917 adapter axis from left / width | 69% | 50.9% | 69.0% |
| 907 signed tower-to-stack spacing / width | 11.8% | −28.6% | 11.9% |
| 808 skirt centre spacing / width | 58.6% | 4.5% | 58.8% |

The [reference guide, p. 15](https://www.nasa.gov/wp-content/uploads/2023/05/artemis-i-reference-guide-inter.pdf#page=15) gives the 22.5 ft engine section. The light skin now extends 6.858 m from the model's aft datum. Camera 808 shows the shielded engine section between the skirts. The seam and fitting locations are estimates. Reduced floodlight exposure on 917, 907 and 808 keeps the lit surfaces readable before ignition. The lagoon lens uses filtered water and a broken reflection to replace bright horizontal bands in the shallow view.

## Orion release

The original replay took JSC’s first sample at 08:44:51.150 as physical separation. The launch animation separates at archive 18794.967, T+6893.000. Onboard imagery already shows a free upper stage at 18798.733, T+6896.767. The elapsed clock is continuous across these shots. The [trajectory design, p. 5](https://ntrs.nasa.gov/api/citations/20205005150/downloads/AAS20649_Artemis1_Trajectory_Design_Optimization.pdf#page=5) also suggests about ten minutes from upper stage cutoff to release.

The replay uses **08:42:37 UTC, reconstructed**. The exact instant of spring release is unverified. The estimated release precedes the first trajectory sample by 134.15 s. The [orbital fit](artemis-orbit.md#insertion-and-departure) still uses each published time. The independent [auxiliary separation burn, table 1](https://ntrs.nasa.gov/api/citations/20240003648/downloads/382_BELAIR_ARTEMIS_I_ENGINE_PERFORMANCE_FINAL.pdf#page=2) remains at 08:46:44 UTC.

## Entry and splashdown

The [recovery program captions](https://images-assets.nasa.gov/video/jsc2023m000058_Artemis_I_Entry_Splashdown_Recovery_Coverage_221211_720/jsc2023m000058_Artemis_I_Entry_Splashdown_Recovery_Coverage_221211_720.srt) give 11:00:11 Central, or **17:00:11 UTC**, for service module separation. The spoken time is at video 3630–3636 s. Its caption cues run about 70 s late. Aligning by caption timestamps would displace the footage.

Entry at 4820.3 s, drogues near 5772.5, the main deployment sequence near 5844.8 and the distant camera at 5932.3 anchor a continuous video clock. The guide adjusts video rate between these points, approximately 0.90–1.14×, leaving the flight clock unchanged. The last 90 s play at normal speed to first spray at **6022.3 s**, checked in three NASA renditions. The distant view is consistent with a recovery ship but the platform is unconfirmed.

## Reproduction

In a production run with NASA audio enabled, nine samples at roughly 0.75 s intervals from T−0.894 to T+5.132 measured a maximum absolute difference of 0.090 s between the media clock and requested video time. The first two samples were still seeking. This measures browser clocks, not the exact frame on the display. Initial loading and a network outage can produce larger delays.

Run `ARTEMIS_AUDIT=1 npm run test:artemis` to record manual endpoints and automatic cuts in Chromium. This exercises the offline fallback. Use `ARTEMIS_TV=1 node tests/test-artemis.mjs` after building to test the live NASA endpoints, pause, audio toggle, hide and restore, rewind, five recordings, speed changes and mission exit. The production review used Chromium with Metal, 1280 × 800 desktop, 390 × 844 portrait and 844 × 390 landscape. The [wing clip](media/artemis-wings-retest.mp4) includes the 1600 × 1000 depth retest and the adjusted Guided framing.
