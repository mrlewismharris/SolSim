# Mission guide

[Back to SolSim](../README.md) · [Apollo 11](#apollo-11) · [Starlink 6-2](#starlink-6-2) · [Starlink Group 31-3](#starlink-group-31-3) · [Griffin-1](#griffin-1)

Open **Main menu → Explore Missions** and choose a flight. **Standard Launch** starts five seconds before liftoff. **Launch Guided Mission** adds timed chapters. In **Mission control**, drag the timeline to seek or select an event. Hover over the timeline for UTC.

White dots indicate firing engines and grey dots indicate idle engines. The dots and exhaust follow the same clock, even in reverse. Firing sequences are estimates.

## How to read mission data

The badge beside the title describes the flight path. Each timeline badge describes the **event time** independently of the animated motion.

- **Recorded** — A time documented in a historical mission record, such as Apollo 11 touchdown.
- **Reconstructed** — A historical path or estimated event time assembled from published information. This covers the Apollo 11, Starlink 6-2 and Starlink Group 31-3 trajectories.
- **Predicted** — An illustrative flight plan generated before the mission. All Griffin-1 times and motion use this label, including after the scenario date passes.

## Apollo 11

16 July 1969, 13:32 UTC. **Jump to phase** for rollout, launch, lunar landing, EVA, ascent, docking and splashdown. Camera follows Eagle after undocking.

For the [moonwalk](apollo-guide.md#lunar-eva), follow **Eagle**, enable **Auto-Switch Cameras** and jump to **Foot of ladder** or **Lunar mobility tests**.

Between undocking and redocking, select **Eagle** or **Columbia** in Mission track to follow that spacecraft. Choose **Focus** beside the other craft to frame both. A dashed marker shows its direction when the Moon blocks the view. Click the active **Focus** again, drag or zoom to release.

Timing — [NASA SP-4029, Apollo by the Numbers](https://www.nasa.gov/wp-content/uploads/2023/04/sp-4029.pdf#page=115), [NASA’s rollout record](https://www.flickr.com/photos/nasacommons/47100795144/) and [Apollo Flight Journal](https://apollojournals.org/afj/ap11fj/27day9-entry.html).

Descent — [Apollo Lunar Surface Journal](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.landing.html) altitude and velocity callouts. Intermediate lateral drift estimated.

### Apollo 11 guided mission

Open **Apollo 11 → Mission control → Guided mission**. Starting near launch rewinds to T−30 seconds for the original countdown. **Highlights** plays 30 chapters at 1× and skips the gaps. Turn it off for continuous mission time. Use the chapter menu or the arrows to jump, or drag the window by its title to move it.

The guide plays archival films, photographs and radio recordings. Beside the microphone, each channel label appears above the active speakers’ names or call signs. When voices overlap, each name stays visible until that person’s call ends. **CAPCOM** covers both Houston and the astronauts. Flight controllers, tracking stations, recovery crews and public affairs commentary have separate labels. The guide shows **Listening** between identified calls. Pause, reverse and speeds other than 1× silence the recordings.

Select **CC** beside the sound button for English subtitles. Long calls advance phrase by phrase. The subtitles follow the conversation at 1×, even when muted. When people speak at once, each subtitle starts with the speaker’s name. Pause to read a line or drag the timeline to another call. Select **CC** again to hide them. The guide marks unclear speech and gaps in the transcript. Static and overlapping voices can make some timings uncertain.

During the countdown, tick **Include spectator interview** to queue the optional [NASA interview with Jay Foster](https://www.youtube.com/watch?v=EBnZZw3Ko7c) recorded decades later. You can also start it from the spectators card. Playing it lowers the radio volume.

Chapter material is bundled locally. Between chapters, the guide streams the CAPCOM loop from [Apollo in Real Time](https://apolloinrealtime.org/11/) where available. The interview requires YouTube. See [archive sources and timing notes](apollo-guide.md).

## Starlink 6-2

[19 April 2023](https://spaceflightnow.com/2023/04/19/falcon-9-starlink-6-2-coverage/), 14:31 UTC. Falcon 9 carries [21 satellites](https://planet4589.org/space/con/star/sg82/). Search for a payload and choose **Replay launch**, or switch satellites in **Mission control** without restarting. Select **Follow booster recovery** for landing.

**Guided mission** enables **Auto-Switch Cameras**. The [SpaceX webcast](https://www.youtube.com/watch?v=kpoMcjTvylk&t=541s) guides the estimated pad, tracker, interstage, Merlin Vacuum, grid fin and drone ship shots. The replay alternates views during split screens. Later orbit and payload views are illustrative.

The [published mission schedule](https://spacex.com.pl/files/2023-04/starlink-group-6-2-press-kit.pdf#page=2) guides release timing. Gold dots on the ground track mark the other payloads. Jump to 30 minutes, 6 hours or 24 hours after release to see the group spread out.

Separation and orbit raising are illustrative. Over one simulated day, 18 paths blend into orbits extrapolated from individual catalogue elements. STARLINK-30096, 30090 and 30097 have no bundled elements. Their estimated paths end at 24 hours, independent of their actual retirement dates.

While viewing a Starlink, enable **Sky → Starlink links · estimated**. The lines show up to three nearby candidates in line of sight, with arrows indicating bearings to distant or off-screen neighbours. The first day uses the launch group. Later views use the wider catalogue. SpaceX describes [optical intersatellite links](https://starlink.com/technology), but actual routing and link activation times are unknown.

## Starlink Group 31-3

[Starship Flight 16](https://www.spacex.com/launches/starship-flight-16/) launched from Starbase Pad 2 on [21 December 2026](https://nextspaceflight.com/launches/details/8435/). Select **Booster 23 catch** or **Ship 43 catch** to watch either stage return. **Follow Ship 43** keeps the camera on the dispenser during deployment.

**Guided mission** starts one minute before liftoff with **Auto-Switch Cameras** enabled. Choose a camera for a manual view. The launch and both catches use approximate angles and cuts from the broadcast. **Watch webcast** loads the [launch](https://www.youtube.com/watch?v=sZ1Q-9AcoAs&t=3109s) and [return](https://www.youtube.com/watch?v=gF_CCoCEYy8&t=41120s) replays from Space Affairs on YouTube. Video follows the mission clock at 1×. Use the timestamped link if embedding is unavailable.

The **Booster** and **Ship** dials show which Raptors are firing in white. The same estimated sequence drives all 39 nozzles in 3D. Try **Booster landing burn** to see the active engines change during the close-up, or select **Ship · engine deck** for orbital insertion.

**Watch hot staging** starts four seconds before separation. The view moves from inside the booster ring to the ship’s engine skirt as the stages part.

**Rocket ↔ Starlink · estimated** shows bearings and distances to up to three nearby Starlinks above the vehicle’s local horizon. The lines show possible connections based on catalogue orbits. Actual communications are unknown.

Select one of the 24 Starlink V3 spacecraft and choose **Watch selected release**. Follow the satellite from inside the bay to the exterior slot and then look back at the ship from the V3. These camera positions and the dispenser mechanism are illustrative. The replay estimates release order and spacing across the published deployment window, then blends each path into its own [supplemental elements](../data/starlink-v3.json) over the next day. Group 31-1 and 31-2 share the deployed model but have no launch replay.

## Griffin-1

Search for Griffin-1 or CubeRover. **Jump to phase** takes you to the launch, lunar approach, powered descent, either rover deployment and individual surface activities. Use 1× for deployment and accelerated time for the cruise. The camera follows the active rover and shows its ground distance from Griffin and speed.

In **Mission control**, tick **Auto-Switch Cameras** beside **Jump to phase**. Choose a ground or onboard view from the camera menu to take manual control. Unavailable views are greyed out. The [camera schedule](#griffin-1-camera-schedule) follows mission time, including when you rewind.

Open **Mission control → Guided mission** or choose **Launch Guided Mission** in Explore Missions. **Highlights** is above the event selector. Leave it checked to skip gaps at 1×, or uncheck it for continuous playback. Each guide remembers its own choice until you reload.

### Griffin-1 camera schedule

The Falcon Heavy scene uses an estimated modern layout of LC-39A. [NASA’s description of the launch complex](https://www.nasa.gov/wp-content/uploads/2015/10/commercial_crew_press_kit_2.pdf#page=28) informed the integration hangar, rail approach, transporter erector and flame trench. The night launch uses [NROL-97](https://www.spacex.com/launches/nrol97) as a visual reference. Cold vapour drifts from the stack before ignition, then steam rolls from both trench exits as the exhaust lights the pad. The simulation estimates the wind, smoke and lighting.

The camera positions and cuts are estimates for the simulation. Ground views draw on [Kennedy’s press site](https://asd.gsfc.nasa.gov/archive/sm3b/launch-info/kennedy-part1.html), [Banana Creek](https://www.kennedyspacecenter.com/launches-and-events/see-a-launch/launch-viewing-locations/), [beach tracking sites southeast of Pad 39A](https://netspublic.grc.nasa.gov/main/FINAL%20_EA_Shoreline_Aug%2017_2015.pdf#page=91) and [optical tracking at Patrick Space Force Base](https://www.nasa.gov/wp-content/uploads/static/saa/domestic/35281_KCA-4559-33%20Rev%20Basic.pdf#page=1). The two close pad views simulate unmanned cameras.

| Phase | Automatic cuts in seconds from liftoff |
| --- | --- |
| Countdown | Press site from T−3600, Banana Creek at −60, pad perimeter at −18, engines at −6, perimeter at −0.5 |
| Ascent | Cape beach at +7, Banana Creek at +25, Patrick at +48, onboard looking aft at +68, beach at +84, Patrick at +116 |
| Booster and core separation | Side boosters at +148, Patrick at +166, upper stage looking aft at +217, departing core looking forward at +228.5, upper stage at +232.6 |
| Fairing release and burns | Payload bay at +248.5 to +258, upper stage at +509 to +520 and +4771 to +4784 |
| Griffin separation | Payload bay at +5075, Griffin looking back at +5085 through +5105 |

Between scheduled shots and after the last cut, the camera returns to third person.

### Griffin-1 assumptions and sources

The simulated launch on 6 January 2027 at 11:30 UTC, 14-day flight, landing near Mons Mouton at 85.50° S, 32.00° W, and five days of surface activity are scenario choices. [NASA lists early 2027 and the Nobile region](https://www.nasa.gov/event/clps-flight-astrobotics-griffin-mission-one/). Voyager describes [Falcon Heavy and a January target](https://voyagertechnologies.com/insights/testing-like-we-fly/), [site selection near Mons Mouton](https://voyagertechnologies.com/insights/how-voyager-chose-griffins-lunar-landing-site/) and [a minimum five-day surface objective](https://voyagertechnologies.com/insights/meet-voyagers-lunar-missions/).

The simulation joins an interpolated ascent, a 200 km parking orbit, a Keplerian transfer, a blended lunar approach, elliptical capture orbits, a 100 km polar orbit and a scripted descent from 15 km. It uses Astronomy Engine for lunar position and rotation. Burn timings, manoeuvre profiles, vehicle dimensions, local terrain and rover routes are approximate. This is a visual scenario without flight telemetry or a validated navigation solution. Some operations appear only as timeline events.

[Griffin hardware](https://www.astrobotic.com/lunar-delivery/landers/griffin-lander/) informed the propulsion and sensor layout. FLIP’s deck exit draws on an [Astrolab tether test](https://www.hou.usra.edu/meetings/leag2025/pdf/5034.pdf) and [its payload announcement](https://www.astrolab.space/2026/05/18/astrolab-announces-nasa-payloads-for-upcoming-mission-to-the-moon/). [Voyager’s CubeRover description](https://voyagertechnologies.com/insights/paving-the-way-to-lunar-mobility/) covers cable lowering, BEACON navigation and the drawbar pull test. Science events illustrate instrument activities without generating measurements.
