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

During the lunar leg, the Earth altitude readout includes a second block for lunar altitude, latitude and longitude. Below 1 km the height above the landing datum is shown in metres. At 20:17:03 UTC on 20 July, the reconstructed descent puts Eagle about 21 m above that datum.

The lunar globe uses the high-resolution Moon map with procedural relief. Near Tranquility Base, the terrain follows the curvature of the Moon and fades into the distant surface. [Little West crater](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.gaits.html) and [its depth](https://science.nasa.gov/image-article/apod-2007-july-20-apollo-11-east-crater-panorama/) informed the local model. Individual rocks, intervening slopes and smaller craters are illustrative.

## Engine effects

Try **TLI burn** for the single J-2 restart, **Lunar orbit insertion** for Columbia’s service engine and **Powered descent** for Eagle’s throttle changes. At **Dust visible**, watch the ground below Eagle. At **Return correction**, look for four small jets on the service module. The glow during **Atmospheric entry** comes from the gas flowing around Columbia’s heat shield.

The [Apollo 11 mission report](https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A11_MissionReport.pdf) and [mission timeline](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11i_Timeline.htm) inform the engine choices and firing windows. Plume brightness and colour are enhanced for visibility. Throttle interpolation, individual thruster selections, brief correction pulses and dust dispersal are visual estimates.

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
