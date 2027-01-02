export default [
  ["missions", null, "Missions", "Replay a launch, follow a landing or watch a guided flight.", "missions", [
    "Open *☰ → [browser|Explore Missions]*. Select a flight to preview it.",
    "Choose [standard|Standard Launch] to set your own pace or [guided|Launch Guided Mission] for a tour.",
    "In [control|Mission control], select an [events|event] or drag the [timeline] to jump.",
    "Tick [auto|Auto-Switch Cameras] for changing angles, or [mission-camera|choose a camera].",
    "Use *Hide* for more space. [leave|Leave the replay] to go back to the live ISS."
  ], {
    "Choose a flight": [
      "[wright] — compare all four trials with the flight profile and original photographs.",
      "[spirit] — cross the Atlantic and land at Le Bourget after dark.",
      "[sputnik] — watch the boosters separate and hear the first satellite’s signal.",
      "[vostok] — follow the harness and empty capsule to separate landings.",
      "[soyuz] — switch between the Historical and Planned returns.",
      "[apollo] — land Eagle, then bring Columbia home.",
      "[blackbird] — time two passes over Edwards and inspect the inlet unstart.",
      "[discovery] — deploy Hubble from Discovery and glide to Runway 22.",
      "[artemis] — fly Orion past the Moon twice and follow its skip entry.",
      "[falcon] — follow Falcon 9 to a drone ship or track 21 satellites.",
      "[artemis-ii] — approach the upper stage and watch Earth set behind the Moon.",
      "[starship] — watch two tower catches and 24 individual releases.",
      "[griffin] — try a predicted Moon landing with two rovers."
    ],
    "While you watch": [
      "Use [highlights] to skip quiet stretches at 1×.",
      "Read the [engines|engine dots] and [badges|timing labels] alongside the flight.",
      "Save a still in [photo] or render a clip with [cinematic].",
      "For either Starlink flight, [payload|switch satellites] without starting again."
    ]
  }],
  ["browser", "missions", "Explore Missions", "Compare flights by program, vehicle or era.", "missions", [
    "Select *☰ → Explore Missions*.",
    "Use *View* to choose *Split view*, *Gallery* or *Timeline*. Split view opens first and shows up to 50 flights per page. SolSim remembers your view and last selected mission.",
    "Sorting starts at *Recommended* and remembers your last choice. Choose *Recently Added* for the latest additions to SolSim. *Oldest first* and *Newest first* sort by launch date.",
    "Type *Falcon*, *1969* or *rover*. Check one or more programs, eras or mission types. Each badge shows the mission type.",
    "Select a flight to preview it. In *Gallery*, pick a photo and use *Back to gallery* to return to the grid.",
    "For [soyuz], select *Historical* for the emergency return or *Planned* for a simulated soft landing.",
    "Choose [standard] or [guided|Launch Guided Mission]. If Starlink 6-2 is waiting, let the satellite catalogue load.",
    "Use *Clear filters and search* to see every flight again."
  ]],
  ["standard", "missions", "Standard Launch", "Start before liftoff and choose what to watch.", "standard", [
    "Open *☰ → Explore Missions*. Pick a flight and select *Standard Launch*.",
    "Pause with `Space` or let the countdown finish.",
    "Choose a [manual|camera] or tick [auto].",
    "Select an event or use [restart|Restart] to see the launch again.",
    "For help along the way, press *Guided mission* in [control]."
  ]],
  ["guided", "missions", "Guided missions", "Let SolSim pick key moments and explain what is happening.", "guided", [
    "Open *☰ → Explore Missions*. Choose a flight and *Launch Guided Mission*.",
    "Open *Guided mission* in [control] to follow an existing replay from the current time. From LIVE or outside the flight dates, *Start guided replay* takes you to the countdown.",
    "On smaller screens, switch between *Timeline* and *Guide*. Choose *Less* to collapse the details and keep captions and navigation visible.",
    "Keep *1×* and [highlights] on to skip gaps.",
    "Use [chapters|the guide list or arrows] to change scenes. Check [auto] for automatic views.",
    "An orange exclamation mark means the clock has stopped for an equipment close-up. Choose *Continue* or *Play* to resume at the selected speed. Rewind past the event to see it again.",
    "On larger screens, drag the guide title to move it. Select *×* to end the guide and keep the replay. At the end, *Replay guide* takes you back to the first highlight."
  ], {"Extras by flight": [
    "[wright] pairs the flight with original photographs.",
    "[spirit] pauses at wing icing and [blackbird] at an inlet unstart.",
    "[soyuz] pauses seven times in Historical mode. Planned runs without those stops.",
    "[sputnik|Sputnik 1] includes a radio recording and an aerial photograph of the launch site.",
    "[vostok] and Historical [soyuz] have short TV excerpts. Use *Jump to recording*, then *Watch TV excerpt* and *Play*.",
    "[archive|Apollo 11] adds spacecraft TV, the moonwalk broadcast and [audio|radio calls].",
    "[discovery] includes twelve NASA TV excerpts and stops at four equipment problems.",
    "[artemis] and [artemis-ii] stream selected NASA footage at 1× with matching automatic camera views.",
    "[falcon] and [webcast|Starlink Group 31-3] have optional webcasts. Griffin-1 has written highlights."
  ]}],
  ["highlights", "guided", "Highlights", "Skip long gaps or watch every second.", "guided", [
    "Start a [guided|guided mission]. Find *Highlights* above the chapter or event list.",
    "Tick it and play at *1×*. The clock jumps between selected moments.",
    "Some ascent sequences play straight through to keep camera changes together.",
    "If you seek between highlights, check the next time. *Resume highlights* jumps forward. *Play continuously* starts from here.",
    "Each flight remembers its choice until you reload."
  ]],
  ["chapters", "guided", "Chapters and guided events", "Jump to a scene with its explanation.", "guided", [
    "Open the list at the bottom of the *Guided mission* window.",
    "Pick a chapter or event. For example, choose *Above the Eiffel Tower* on [spirit].",
    "Use *‹* and *›* to go back or forward. Playback resumes at *1×*.",
    "Guided events can start a few seconds early so you see the action.",
    "For the exact event time, use [events|the event list] in Mission control."
  ]],
  ["control", "missions", "Mission control", "Use the replay controls without leaving the flight.", "phase", [
    "Launch a mission. If the panel is hidden, select *Mission control* near the bottom.",
    "Read *T−* for time before liftoff and *T+* for elapsed time.",
    "Use [playback|playback controls], [timeline|the slider] or [events|event buttons] to move through the flight.",
    "Use [phases|Jump to phase] to skip ahead. The Starlink flights offer a [payload|satellite selector] instead.",
    "Set the [dock|panel position] or hide the panel while you watch."
  ], {"What the numbers mean": [
    "Read [flight-data|stage, height and speed] below the controls.",
    "Compare [badges|event times and path labels]. They can differ.",
    "Check [engines|engine indicators] for the active stage."
  ]}],
  ["playback", "control", "Replay playback", "Change the speed or freeze a mission in progress.", "phase", [
    "Use the middle play or pause button under the mission clock.",
    "Choose a rate beside the buttons. While paused, the new speed takes effect when you press Play.",
    "Select a negative rate to [reverse]. Check *T+* as it counts down.",
    "Choose *1×* for guide sound and video. Use [restart|Restart] to return to launch."
  ]],
  ["restart", "control", "Restart a replay", "Watch the final countdown again.", "phase", [
    "Show *Mission control*. Select *↻*, the first control below the timer.",
    "Playback returns to the standard start at *1×*. For example, [spirit] starts 50 seconds before takeoff.",
    "To start further back, choose an earlier [events|event].",
    "For Apollo’s full recorded countdown, use the first [archive|guide chapter]."
  ]],
  ["timeline", "control", "Mission timeline", "Seek to a moment between named events.", "phase", [
    "Select the mission clock to enter an elapsed time such as *102:46:03*, or type the number of seconds.",
    "Pause and drag the slider. With the slider in focus, use the arrow keys for one second per press, or a tenth of a second on Starlink. Hold Shift for ten seconds.",
    "Use Page Up or Page Down to move one minute at a time. Home and End reach the first and last events.",
    "Read the mission timer as you move. Release at the moment you want. Pause to see fractions of a second.",
    "For a long journey, choose [phases|a phase] first, then fine-tune.",
    "Use [playback|the speed control] to watch the next few seconds slowly."
  ]],
  ["events", "control", "Mission events", "Jump straight to ignition, separation or touchdown.", "timeline", [
    "Scroll through the event list in *Mission control*.",
    "Hover, tap or focus an event to read its UTC time. The [badges|badge] gives the timing source.",
    "Tab into the list at the current event. Browse with the arrow keys, then press Enter to jump.",
    "Select the event. If you chose another vehicle manually, use the *Show* button beside the camera status to see the event’s subject.",
    "Use the buttons either side of play for the previous or next event.",
    "With [dock|Mission control at the bottom], scroll across the row of events."
  ]],
  ["phases", "control", "Jump to phase", "Cross days of flight with one choice.", "phase", [
    "Open *Jump to phase* below the slider in Mission control. On [soyuz], look below the scenario selector.",
    "Try *First apogee* on Sputnik 1 or *Powered descent* for a lunar landing.",
    "The menu returns to its prompt. Check the highlighted event and clock for the new position.",
    "For smaller jumps or the Starlink flights, use [events|the event list]."
  ]],
  ["dock", "control", "Move or hide Mission control", "Make space for the rocket or the guide.", "bottom", [
    "Find the position list next to *Mission control*.",
    "Choose *Left*, *Bottom* or *Right*. Narrow portrait screens use *Bottom*. Short landscape screens use a side panel. SolSim restores your preferred size and position when space allows.",
    "Select *Hide* to clear the panel. Playback continues.",
    "Select *Mission control* near the bottom to reopen it.",
    "Move the separate [windows|guide window] by its title."
  ]],
  ["flight-data", "control", "Flight data", "Read the stage, height and speed at the current instant.", "payload", [
    "Look just below the playback buttons.",
    "Check the stage name before comparing values. The camera may now follow a different vehicle.",
    "Look for *Moon* when the reference changes to the lunar surface.",
    "During rover operations, read the distance from the lander in metres and speed in feet per second with metres per second in brackets.",
    "Use [badges|the path label] to see how the path was made."
  ]],
  ["badges", "control", "Recorded, reconstructed and predicted", "Tell a recorded event time from an estimated flight path.", "timeline", [
    "Read the badge by the title for the path. Read each row for its time.",
    "*Recorded* — the event time comes from a mission record.",
    "*Reconstructed* — the path or time is an estimate based on published information.",
    "*Predicted* — the flight follows a proposed scenario.",
    "Sputnik 1 and Apollo 11 can have recorded times and reconstructed motion. Griffin-1 and the Planned return scenario for [soyuz] use predicted events."
  ]],
  ["engines", "control", "Engine indicators", "See which engines are firing as the replay runs.", "engines", [
    "Jump to *Liftoff*. Look for the engine diagrams near the ground track.",
    "White dots are firing. Grey dots are idle. The count shows active engines out of the total.",
    "*Throttle* averages the firing engines in each group. On rockets, *Fuel* estimates how much of that group’s planned burn time remains, weighted by throttle and engine count. It excludes reserves.",
    "[spirit] and [blackbird] use estimated aircraft fuel levels. Watch the Blackbird’s fuel rise at tanker contact.",
    "Hover over a label or bar for details. Tap an engine group or focus it with Tab to see all its readings. Tap again or press Escape to dismiss.",
    "Try [starship|Starship] → *Booster landing burn* to see the count change.",
    "Pause or rewind. The dots and exhaust follow the same clock.",
    "The firing sequence is simulated."
  ]],
  ["leave", "control", "Leave a replay", "Go back to the live station view.", "live", [
    "If the guide is open, select *×* on it.",
    "Press `/`. Find *ISS* and select *Go to* to change subjects.",
    "Select the status by the clock or choose *Return to live* under the date.",
    "Check for *LIVE*. [dock|Hide] alone only closes the timeline."
  ]],
  ["mission-camera", "missions", "Mission cameras", "Follow the broadcast or hold a single angle.", "auto", [
    "Open *Mission control*. Find the camera list below the slider or phase menu.",
    "Use [auto] to let the view change with the action.",
    "Choose a [manual|manual camera] to hold one angle while available.",
    "For split flights, [booster|follow the booster], [ship|stay with Ship 43] or [pair|switch Apollo craft]."
  ]],
  ["auto", "mission-camera", "Auto-Switch Cameras", "Follow the action hands-free as the mission clock changes.", "auto", [
    "In *Mission control*, tick *Auto-Switch Cameras* under the camera list.",
    "Play or jump to a new event. The list shows the current angle.",
    "Rewind to watch the same cut again. Between scheduled shots the view can return to third person.",
    "To take over, select a camera or drag the view. Choose *Resume auto* to rejoin the sequence."
  ], {"Try a sequence": [
    "[apollo] — launch film, Earth and lunar views from Columbia and [eva|the moonwalk].",
    "[artemis] — engine deck, solar wing, lunar horizon, heat shield and waterline.",
    "[artemis-ii] — docking camera, Earthset, solar eclipse and recovery from the air.",
    "[falcon] — upper stage, booster and drone ship.",
    "[starship] — staging, releases and both catches.",
    "[griffin] — pad and onboard views through lander separation."
  ]}],
  ["manual", "mission-camera", "Choose a camera", "Hold a ground or onboard view during a flight phase.", "manual", [
    "Choose an [events|event] first. Pause while you set up the view.",
    "Open the camera list. Select an available angle. This turns off [auto].",
    "Try *Starlink 6-2 → Stage 2 ignition → Merlin Vacuum*.",
    "Grey option? Check the phase and which stage you’re following.",
    "Pick *Third person* to orbit freely or tick *Auto-Switch Cameras* to follow the schedule."
  ]],
];
