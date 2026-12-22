# Apollo 11 archive guide

[SolSim’s chapter list](../src/spacecraft/apollo-guide.mjs) uses seconds relative to 1969-07-16 13:32:00 UTC. The 30 viewing windows add up to 16 minutes 19 seconds. The normal replay clock drives the guide. **Highlights** jumps across the gaps at 1×, while continuous playback keeps the original spacing.

## Broadcast cameras

Open the Apollo 11 timeline and check **Auto-Switch Broadcast Cameras**. Start **Guided mission** to see the sequence from T−30 seconds, or scrub the timeline with the guide closed. The camera follows mission time in either direction. Choosing a camera manually stops automatic cuts. Uncheck the box or select **Third person** to return to the usual orbit view.

The cut times below approximate the launch coverage in [Kennedy Space Center film B-1372](https://images.nasa.gov/details/KSC-19690716-MH-NAS01-0001-Apollo_11_Launch_President_Johnson_Jack_King_Narration_Press_Site-B_1372), with range zero at about 56:32.4 in the small MP4. Brief signal interruptions are omitted. The camera sites and framing are reconstructed from the footage, [NASA’s description of the press site](https://asd.gsfc.nasa.gov/archive/sm3a/press-site.html) and the [American Society of Cinematographers’ account of the tracking coverage](https://theasc.com/article/flashback-photographing-apollo-11/). Individual network feeds could differ.

| Mission time | View |
| --- | --- |
| Arrival at Pad 39A | Wide press-site view, zooming in during the countdown |
| T−11.8 s | Tower view looking down at the launcher |
| T−7.7 s | Deck close-up of the F-1 engines at ignition |
| T−1.7 s | Pad perimeter, widening at liftoff |
| T+5.5 s | Tower camera 027 as the first stage passes |
| T+10 s | Cape tracker picking up the vehicle above the smoke |
| T+63 s | Long-range tracking from Patrick Air Force Base |
| T+167.3 s | Return to third person, five seconds after first-stage separation |

## Film and sound

These are excerpts of NASA records. The guide uses edited cuts, crops and compression for the small player. The launch-day crowd and Houston shots illustrate the people watching and supporting the mission. They are not timed to individual reactions. The flight model behind the guide is SolSim’s reconstruction.

| Material | Source | Edit |
| --- | --- | --- |
| Liftoff and spectators | [Kennedy Space Center film B-1372](https://images.nasa.gov/details/KSC-19690716-MH-NAS01-0001-Apollo_11_Launch_President_Johnson_Jack_King_Narration_Press_Site-B_1372) | Launch from 56:02.4, spectators from 24:26 in the small MP4. Sound supplied separately. |
| Houston | [Mission Control Center, film roll 1](https://images.nasa.gov/details/KSC-19690716-MH-NAS01-0001-Apollo_11_Mission_Control_Center_Film_Rolls1) | Silent film from 10:02. |
| Countdown and ascent | Apollo Flight Journal, [launch transcript](https://apollojournals.org/afj/ap11fj/01launch.html), [Jack King’s countdown](https://apollojournals.org/afj/ap11fj/audio/a11_t-0000135.mp3) and [air-to-ground recording](https://apollojournals.org/afj/ap11fj/audio/a11_0000000ag.mp3) | Countdown from 67.9 seconds. Ascent from 11.3 seconds, with the radio lowered under the countdown. |
| Landing and first step | Apollo Lunar Surface Journal [video index](https://apollojournals.org/alsj/a11/video11.html), [16 mm landing film](https://apollojournals.org/alsj/a11/a11f.1024502.mov) and [lunar TV](https://apollojournals.org/alsj/a11/a11.v1092338.mp4) | Picture and sound split for playback. The landing source uses time-lapse film with real-time radio. The first-step cue includes Armstrong’s words after he touches the surface. |
| Recovery | Apollo Flight Journal [entry and landing](https://apollojournals.org/afj/ap11fj/27day9-entry.html), [recovery recording](https://apollojournals.org/afj/ap11fj/audio/a11_1951503.mp3) | Clips start at 187, 3,954 and 4,240 seconds in the recording. The radio splashdown report precedes the published event time used in SolSim. |
| Other radio | NASA Mission Control tapes, restored and indexed by [Apollo in Real Time](https://apolloinrealtime.org/11/), [tape ranges](https://github.com/bfeist/Apollo_11/blob/master/_website/_webroot/11/MOCRviz/data/tape_ranges.csv) | CAPCOM left, HR1 channel 14. Numeric MP3 filenames give the chapter start in elapsed seconds. Continuous playback uses the same remote tape series in the gaps, subject to coverage and connectivity. Some stretches contain only room noise or silence. |
| Launch recollection | NASA Marshall’s [interview with Jay Foster](https://www.youtube.com/watch?v=EBnZZw3Ko7c) | Optional YouTube embed. This retrospective is separate from the 1969 soundtrack. In Highlights the guide returns to the Houston chapter if the interview runs past it. |

## Photographs

The image credit in each card is its NASA frame identifier. Photos illustrate the corresponding phase, including some images made after the event.

- The [Apollo Lunar Surface Journal image library](https://apollojournals.org/alsj/a11/images11.html) supplied the AS11 magazine frames and S69-21698 and S69-39957 scans, except for the two return journey images below.
- The Apollo Flight Journal supplied [AS11-38-5648](https://apollojournals.org/afj/ap11fj/photos/38-o/hr/as11-38-5648.jpg) and [AS11-44-6692](https://apollojournals.org/afj/ap11fj/photos/44-v/hr/as11-44-6692.jpg) from the Image Science and Analysis Laboratory at NASA Johnson.
- The NASA Image and Video Library supplied [S69-39817](https://images.nasa.gov/details/S69-39817), [S69-40753](https://images.nasa.gov/details/S69-40753) and [S69-40023](https://images.nasa.gov/details/S69-40023).

## Speaker timing

The local `radio.json` index stores elapsed seconds, approximate duration and speaker index for each call. Start times and names come from the [Apollo Flight Journal](https://apollojournals.org/afj/ap11fj/), the [Apollo Lunar Surface Journal](https://apollojournals.org/alsj/a11/a11.html) and the [Apollo in Real Time project](https://github.com/bfeist/Apollo_11) for recovery. The guide estimates most durations from word counts and gives precedence to the newest call. The label is an aid to following the conversation. Overlapping voices, unidentified control room chatter, recording offsets and edits can cause discrepancies.

Run `npm run test:guide` to check the archive references and replay controls with Playwright.
