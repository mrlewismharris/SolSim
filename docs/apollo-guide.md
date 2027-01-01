# Apollo 11 archive guide

[SolSim’s chapter list](../src/spacecraft/apollo-guide.mjs) uses seconds relative to 1969-07-16 13:32:00 UTC. The 30 viewing windows add up to 16 minutes 19 seconds. The normal replay clock drives the guide. **Highlights** jumps across the gaps at 1×, while continuous playback keeps the original spacing.

## Launch site

Choose **Crawler rollout** in third person to see the Vehicle Assembly Building, the open high bay and the adjacent Launch Control Center. Orbiting behind the high bay temporarily hides the buildings to keep Saturn V visible. **Pad 39A** shows the launcher on its pedestals. Select **Engine deck** at T−7 seconds to compare the tail service mast beside the outboard F-1 with camera 005 in the launch film. At liftoff the mast stays fixed while the [umbilical arm swings up into its protective hood](https://www.nasa.gov/wp-content/uploads/static/history/afj/pdf/saturn-V-step-by-step.pdf#page=96).

The buildings, mobile launcher and pad are procedural reconstructions. Dimensions follow the [Apollo 11 press kit](https://science.nasa.gov/wp-content/uploads/2023/09/Apollo_11.pdf#page=166) (printed pages 162–165), the [pad cutaway](https://ntrs.nasa.gov/api/citations/19730024594/downloads/19730024594.pdf#page=29) and [NASA's hardstand description](https://www.nasa.gov/image-article/early-construction-of-launch-pad-39a/). The [mobile launcher reference](https://www.apollomaniacs.com/apollo/mobile_launcher_en.htm) and [Saturn V flight manual](https://www.ibiblio.org/apollo/Documents/MSFC-MAN-508%20Saturn%20V%20Flight%20Manual%20SA-508%201-March-1970.pdf#page=188) informed the tower levels and moving hardware. Building offsets, individual fittings, arm travel and timing are approximate. The aerial imagery beneath the models shows modern facilities.

## Mission track and communications

The **Ground track** panel becomes **Mission track** during the Apollo 11 replay. Drag the title to move it or drag its lower-right corner to resize it. During independent flight, choose **Eagle** or **Columbia** to change the camera, telemetry and highlighted track together. The cyan marker follows the selected vehicle. Violet marks the other vehicle or a spent stage.

Solid lines show recent flight on each globe or the completed part of the current transfer. Dashes show the projected course. The panel zooms out during translunar and trans-Earth injection, closes in at the replay’s lunar boundary and returns to Earth on approach. Transfer arcs use reconstructed radial progress. Body sizes, separations and the effect of course corrections are exaggerated for readability. Nearby markers are offset to keep them distinct. The stage paths interpolate to the estimated Atlantic impact points in the [AS-506 flight evaluation, table 4-4](https://ibiblio.org/apollo/Documents/lvfea-AS506-Apollo11.pdf#page=60). S-IC and S-II remain for ten replay seconds after impact. The S-IVB disposal branch is schematic and leaves the inset at lunar approach.

The gold line runs from the vehicle through the receiver (diamond) to Houston (square). NASCOM represents the ground network. The lunar close-up shows the Earth end off the left limb. A broken red line indicates a gap, blackout or interrupted direct link. Between passes the diamond indicates the next receiver. Dotted violet shows estimated VHF line of sight between vehicles, including during a lunar blackout. A gold vehicle-to-vehicle link marks Collins passing instructions to Eagle during documented losses of direct contact.

- The [Apollo 11 communications supplement](https://www.apollojournals.org/afj/ap11fj/pdf/19770072018_as11-mr-supp10-comms.pdf) gives tracking handovers during launch and injection, antenna outages and entry blackout times. The [technical voice transcript](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11transcript_tec.html) supplies approximate station passes, descent relays and recovery calls. The [press kit](https://science.nasa.gov/wp-content/uploads/2023/09/Apollo_11.pdf#page=182) gives the planned positions of the tracking ships. Aircraft icons are schematic.
- **Est. coverage** picks the highest of Goldstone, Madrid and Honeysuckle as seen from the reconstructed path. Lunar occultation is evaluated separately for each vehicle. [Madrid supported landing and lunar liftoff](https://www.nasa.gov/directorates/somd/space-communications-navigation-program/space-communications-and-navigation-exploration-enabled-then-and-now/). The display represents one route at a time. Concurrent receiving antennas, all terrestrial circuits and short dropouts are outside its scope.
- The green EVA television route follows the [Houston TV switch calls](https://honeysucklecreek.net/Apollo_11/comms_transcript.html) relative to the first clear picture. [CSIRO describes the Australian relay through Sydney and Intelsat](https://www.parkes.atnf.csiro.au/people/sar049/papers/JMS_63.pdf#page=4). Very brief switches are omitted.

## Lunar approach and landing

During the lunar leg, the Earth altitude readout includes a second block for lunar altitude, latitude and longitude. Below 0.62 mi (1 km) the height above the landing datum is shown in metres. At 20:17:03 UTC on 20 July, the reconstructed descent puts Eagle about 21 m above that datum.

The lunar globe uses the high-resolution Moon map with procedural relief. Near Tranquility Base, the terrain follows the curvature of the Moon and fades into the distant surface. [Little West crater](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.gaits.html) and [its depth](https://science.nasa.gov/image-article/apod-2007-july-20-apollo-11-east-crater-panorama/) informed the local model. Individual rocks, intervening slopes and smaller craters are illustrative.

## Lunar EVA

Follow **Eagle**, enable **Auto-Switch Cameras** and choose **Foot of ladder** in **Jump to phase**. At 1× the first step follows 47 seconds later. Select **Lunar EVA · follow crew** to use the close-ups independently of the launch cameras. **Third person** returns to the orbit view.

Try **Lunar mobility tests** for Aldrin’s change of gait or **Traverse to Little West crater** for Armstrong’s run to the rim. Footprints appear on contact and disappear in reverse order when you rewind.

The [first-step record](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.step.html), [mobility observations](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.mobility.html), [landing-site measurements](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11Photogrammetry.html) and [experiment and traverse timeline](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.clsout.html) guide these scenes. The 3D camera angles, intermediate paths, individual gestures, camera handoffs and the flag falling at liftoff are reconstructions. SolSim retains its existing first-step cue at 109:24:15 elapsed time.

## Engine effects

Try **TLI burn** for the single J-2 restart, **Lunar orbit insertion** for Columbia’s service engine and **Powered descent** for Eagle’s throttle changes. At **Dust visible**, watch the ground below Eagle. At **Return correction**, look for four small jets on the service module. The glow during **Atmospheric entry** comes from the gas flowing around Columbia’s heat shield.

The [Apollo 11 mission report](https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A11_MissionReport.pdf) and [mission timeline](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11i_Timeline.htm) inform the engine choices and firing windows. Plume brightness and colour are enhanced for visibility. Throttle interpolation, individual thruster selections, brief correction pulses and dust dispersal are visual estimates.

## Earth entry and splashdown

Choose **Atmospheric entry** and advance about 90 seconds. Columbia is travelling northeast over the Pacific in darkness. Its broad heat shield faces into the airflow and the glowing gas trails behind. The shield stays pointed along the flight path when you rewind, so the same instant looks the same in either direction.

By **Drogue deployment** the sky is lightening. Columbia reaches the ocean at 16:50:35 UTC on 24 July 1969, about nine minutes before local sunrise. The [NASA recovery account](https://www.nasa.gov/history/50-years-ago-hornet-3-the-recovery-of-apollo-11/) describes the predawn descent. The simulation uses the entry and landing positions in [Apollo 11 Mission Report, table 7-VII](https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A11_MissionReport.pdf#page=120). The path between them, the spacecraft’s turn after separation and the twilight colours are estimates. Speed after separation is relative to the rotating Earth.

## Broadcast cameras

Open the Apollo 11 timeline and check **Auto-Switch Cameras**. Choose **Launch Guided Mission** in Explore Missions to start at T−30 seconds. Open **Guided mission** during playback to keep your place. The camera follows mission time in either direction. Choosing a camera manually stops automatic cuts. Uncheck the box or select **Third person** to return to the usual orbit view.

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

See the [TV schedule and matching cameras](apollo-tv.md) for the transmissions from Columbia and the surface. During the EVA, **Auto-Switch Cameras** uses the ladder camera and then the tripod. Selecting **Lunar EVA · follow crew** manually keeps the astronauts in view independently of the TV sequence.

## Film and sound

These are excerpts of NASA records. The guide uses edited cuts, crops and compression for the small player. The launch-day crowd and Houston shots illustrate the people watching and supporting the mission. They are not timed to individual reactions. The flight model behind the guide is SolSim’s reconstruction.

| Material | Source | Edit |
| --- | --- | --- |
| Liftoff and spectators | [Kennedy Space Center film B-1372](https://images.nasa.gov/details/KSC-19690716-MH-NAS01-0001-Apollo_11_Launch_President_Johnson_Jack_King_Narration_Press_Site-B_1372) | Launch from 56:02.4, spectators from 24:26 in the small MP4. Sound supplied separately. |
| Houston | [Mission Control Center, film roll 1](https://images.nasa.gov/details/KSC-19690716-MH-NAS01-0001-Apollo_11_Mission_Control_Center_Film_Rolls1) | Silent film from 10:02. |
| Countdown and ascent | Apollo Flight Journal, [launch transcript](https://apollojournals.org/afj/ap11fj/01launch.html), [Jack King’s countdown](https://apollojournals.org/afj/ap11fj/audio/a11_t-0000135.mp3) and [air-to-ground recording](https://apollojournals.org/afj/ap11fj/audio/a11_0000000ag.mp3) | Countdown from 67.9 seconds. Ascent from 11.3 seconds, with the radio lowered under the countdown. |
| Landing and first step | Apollo Lunar Surface Journal [video index](https://apollojournals.org/alsj/a11/video11.html), [16 mm landing film](https://apollojournals.org/alsj/a11/a11f.1024502.mov) and [lunar TV](https://apollojournals.org/alsj/a11/a11.v1092338.mp4) | Picture and sound split for playback. The landing source uses time-lapse film with real-time radio. The first-step cue includes Armstrong’s words after he touches the surface. |
| Recovery | Apollo Flight Journal [entry and landing](https://apollojournals.org/afj/ap11fj/27day9-entry.html), [recovery recording](https://apollojournals.org/afj/ap11fj/audio/a11_1951503.mp3) | Continuous playback uses the same recording as the clips, which start at 187, 3,954 and 4,240 seconds. The radio splashdown report precedes the published event time used in SolSim. |
| Other radio | NASA Mission Control tapes, restored and indexed by [Apollo in Real Time](https://apolloinrealtime.org/11/), [tape ranges](https://github.com/bfeist/Apollo_11/blob/master/_website/_webroot/11/MOCRviz/data/tape_ranges.csv) | The numbered clips use CAPCOM left, HR1 channel 14. Their filenames give the chapter start in elapsed seconds. Continuous playback uses the left or right feed (14 or 15) according to the coverage on each reel. Some stretches contain only room noise or silence. |
| Launch recollection | NASA Marshall’s [interview with Jay Foster](https://www.youtube.com/watch?v=EBnZZw3Ko7c) | Optional YouTube embed. This retrospective is separate from the 1969 soundtrack. In Highlights the guide returns to the Houston chapter if the interview runs past it. |

## Photographs

The image credit in each card is its NASA frame identifier. Photos illustrate the corresponding phase, including some images made after the event.

- The [Apollo Lunar Surface Journal image library](https://apollojournals.org/alsj/a11/images11.html) supplied the AS11 magazine frames and S69-21698 and S69-39957 scans, except for the two return journey images below.
- The Apollo Flight Journal supplied [AS11-38-5648](https://apollojournals.org/afj/ap11fj/photos/38-o/hr/as11-38-5648.jpg) and [AS11-44-6692](https://apollojournals.org/afj/ap11fj/photos/44-v/hr/as11-44-6692.jpg) from the Image Science and Analysis Laboratory at NASA Johnson.
- The NASA Image and Video Library supplied [S69-39817](https://images.nasa.gov/details/S69-39817), [S69-40753](https://images.nasa.gov/details/S69-40753) and [S69-40023](https://images.nasa.gov/details/S69-40023).

## Speaker timing

The microphone shows the channel above the speaker. **CAPCOM** includes both sides of the crew–Houston conversation. **Flight loop** identifies internal controller exchanges, **Tracking network** covers station checks, and **Recovery** follows the handover to USS Hornet. **NASA PAO** identifies public affairs commentary. The White House telephone call and the optional interview have separate labels. Where a voice cannot be identified by name, the guide uses a role or call sign if known.

Each `radio.json` row holds mission elapsed seconds, duration in seconds, an index into `names` and an optional channel override. Playback uses the recording’s start time plus its current position. Each speaker stays visible until their cue ends, even when someone else interrupts. If two cues for the same person overlap, the newest supplies the subtitle.

The bundled excerpts have timing adjustments for edits and pauses. The countdown has separate cues because it overlaps the ascent recording. You can see Jack King and Neil Armstrong together around T+4 seconds. For the streamed calls, the guide uses timings prepared from the audio, the [channel 14 transcript](https://media.apolloinrealtime.org/A11/MOCR_audio/transcripts/CH14_transcript.txt) and the [channel 15 transcript](https://media.apolloinrealtime.org/A11/MOCR_audio/transcripts/CH15_transcript.txt). Timing work used automatic word alignment, audio levels and listening checks. The [landing transcript](https://apollojournals.org/alsj/a11/a11.landing.html) helps distinguish the crew from Houston during the program alarms.

The left feed on T884a carries noise, so the guide uses the right feed there. It keeps T884b through the suit checks at 108:23:17 because T886 starts with a gap. Each seek still uses the original reel start. The recovery net uses the Flight Journal recording from T+702,898 seconds, including the time before Hornet’s first call.

The manual review covered 833 passages flagged for overlapping cues or unclear speech. It separated quick replies, removed duplicate labels for echoes and split calls around radio dropouts. At T+369,440 seconds, Charlie Duke clears Eagle to continue while Buzz Aldrin reports on the batteries. At T+704,393 seconds, the public affairs commentary overlaps Photo 1 on the recovery net. Each voice has its own subtitle.

Static and cross-talk still make some words, speaker identities and cue boundaries uncertain. Some transcript entries have no clear counterpart on the selected feed. These can leave a gap in the labels even when background speech is audible.

Sources include the [Apollo Flight Journal](https://apollojournals.org/afj/ap11fj/), including the [Goldstone checks](https://apollojournals.org/afj/ap11fj/06day2-tv.html#0303024) and [Chuck Lewis covering CAPCOM](https://apollojournals.org/afj/ap11fj/25day8-reentry-stowage.html#1812655), the [Apollo Lunar Surface Journal](https://apollojournals.org/alsj/a11/a11.html), [Hamish Lindsay’s account of the 1202 alarm](https://www.honeysucklecreek.net/images/images_Apollo_11/Apollo_11_Essay_by_Hamish_Lindsay.pdf#page=49), the [recovery transcript](https://apollojournals.org/afj/ap11fj/27day9-entry.html#1951503) and [Apollo in Real Time](https://github.com/bfeist/Apollo_11).

## Comms subtitles

The **CC** button loads `subtitles.json` on first use. Keys use the call’s start time in `radio.json`, or `start/speakerIndex` for calls with identical start times. Short calls use a single string. Longer calls have a list of `[offset, text]` pairs, with offsets in seconds from the start of the cue. Each speaker’s captions advance independently, including during overlapping calls. The guide gives each overlapping speaker a separate named line. The countdown has separate captions in `apollo-guide.mjs`. At 1× the subtitles follow the audio position. Muting or pausing switches them to the replay clock so you can read in silence or scrub through a call. The optional YouTube interview uses the embedded player’s own caption controls.

The text draws on NASA’s [technical air-to-ground transcript](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11transcript_tec.html), [mission commentary](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11transcript_pao.html) and the recordings. **[indistinct]** marks speech that could not be resolved. An ellipsis can indicate a pause, an interruption or a fragment cut off by poor reception.

Run `npm run test:guide` to check that every cue stays within one recording, each phrase appears on its recorded boundary and the replay controls work in the browser. These checks use the prepared timings. They cannot identify voices from audio.
