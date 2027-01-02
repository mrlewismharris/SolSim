// Each entry gives its address, parent, title, summary, illustration and steps.
// [address] links to a guide. [address|label] uses a shorter link in a sentence.
export default [
  ["start", null, "First steps", "Take your first look around the International Space Station.", "start", [
    "Open SolSim. You start beside the *ISS* in real time.",
    "Press `Space` to pause. Drag to turn the view.",
    "Point at a solar panel. Scroll in to see it up close.",
    "Select [reset-view] on the right. Press `Space` to resume."
  ], {
    "Where next?": [
      "Open the [menu] for flights, settings and shortcuts.",
      "Use [search|Search] to visit Saturn or [missions|replay a launch].",
      "Lost your place? [history|Undo] the last change or search for *ISS* → *Go to*."
    ]
  }],
  ["menu", "start", "Main menu", "Open a flight, change views or find a setting.", "menu", [
    "Select *☰* at the top left, beside the history arrows.",
    "Choose [missions|Explore Missions] for a replay.",
    "Choose [learn] for an interactive lesson.",
    "Open [calendar] for launches, eclipses, conjunctions and meteor showers.",
    "Choose [solar-system|Solar system] for the whole system or [sky|Sky and targets] for one object.",
    "Choose [photo] for a still or [cinematic] for a video.",
    "Open *What’s New* to see recent changes. A blue dot marks unread updates.",
    "Open [settings], [keys|Keybindings] or [about|About SolSim] near the bottom.",
    "Select *User Guide* to open this wiki in a new tab.",
    "Press `Esc` or click outside to close."
  ], {"Browse the flight catalogue": [
    "Select *Catalogue* at the top of this guide. In *Missions*, choose *Main missions*, *Test flights & events* or *Concept Missions*. Select *All* to see every replay. Search by vehicle or site.",
    "Choose *All guides → With broadcast* to find replays with TV or webcast footage. The *Guide Includes Broadcast* column also counts short excerpts.",
    "In *Satellites*, try a name or NORAD ID. Filter by parent body, model or launch replay. Select a launch replay to find it in Missions.",
    "Open *Mission roadmap* to see which missions are playable. Choose *Test flights & events* to browse aviation records, test flights, failures, scrubs and cancellations.",
    "Choose *Concept Missions* for future missions and shelved concepts. Filter by destination or real-world project status and select a name to read the source."
  ]}],
  ["learn", "menu", "Learn", "Try a guided experiment in the simulation.", "learn", [
    "Open *☰ → Learn*. Choose a topic, read the outline and select *Start Lesson*.",
    "Select *Planets and Moons* and choose *Explore Lessons*. Planets with multiple moons have separate moon lists. Use *Back* to return to your previous selection.",
    "Choose any planet, the dwarf planet *Pluto* or *The Moon/Luna* directly below *Earth*. Select a chapter or start at the beginning. In the guide, select the chapter name to jump to a slide or select the picture to enlarge it.",
    "For *The Moon/Luna*, select *Start Lesson* to open the 26-slide documentary with Apollo 8’s Earthrise photograph.",
    "Follow a planet’s highlighted orbit, then look for its ring on a chart of the sky. The guide identifies the observing location. The final slide links to other lessons and selected spacecraft.",
    "In the shorter lessons, switch between *Diagram* and *Photo*. The orbital mechanics and gravity assist lessons have an interactive *Experiment*.",
    "Collapse the guide for a wider view. Drag, zoom or press `Space` to play. Expand the guide and select *Reset demonstration* to restore the view.",
    "Use the left square bracket key for *Back* and the right square bracket key for *Next*. Change these shortcuts in [keys|Keybindings] under *Lessons*. Select the lesson title to browse other topics or *×* to close."
  ], {
    "Experiments to try": [
      "In *Jupiter*, choose *Four wandering stars*. Compare the positions of Io, Europa, Ganymede and Callisto on consecutive nights. Which has changed sides?",
      "In *Mars*, choose *Follow the river*. Examine the rounded pebbles at Gale Crater, then compare Perseverance’s view from Jezero.",
      "In *Earth*, choose *Six months apart*. Compare the boundary of night in June and December.",
      "In *The Moon/Luna*, choose *Reading the lunar map*. Follow the rings from the Sea of Tranquillity to Copernicus and Tycho. Use *Reset demonstration* to zoom in from the full disc.",
      "In *The Moon/Luna*, choose *Landing sites*. Find the Apollo 11 ring in the Sea of Tranquillity, then choose *Next* to stand beside Eagle.",
      "In *Orbital mechanics*, raise *Altitude*. How do the speed and time for one orbit change?",
      "In *Gravity assists*, choose *Pass behind* and then *Pass ahead*. Compare the spacecraft’s speed relative to the Sun before and after each pass.",
      "In *Axial precession*, use the [ages|age controls] to compare March equinoxes thousands of years apart."
    ]
  }],
  ["calendar", "menu", "Calendar", "Follow a launch or watch a sky event from a suggested location.", "calendar", [
    "Open *☰ → Calendar*. Choose *Upcoming* or pick a year, month and day in *Month*. Times are UTC.",
    "Use the filters to show launches, eclipses, conjunctions or meteor showers.",
    "Try *August 2026 → 12 → Total solar eclipse*. Choose *View in sky* to pause at the peak. Press `Space` to play at 1×.",
    "Use [history|Undo] to go back to your previous view."
  ], {
    "Launches and reminders": [
      "Select *Follow launch* to keep its countdown or status visible when you close Calendar. Click the banner to reopen the flight. The × stops following.",
      "Look for webcast links and recordings when available. *Replays* also includes [missions|simulated flights]. Launch Library 2 supplies schedule and status updates. Flight paths are estimates or reconstructions.",
      "Choose a lead time and select *Remind me*. Keep SolSim open to see the alert. It uses real time even when the simulation is paused.",
      "Open *Reminders* to change or remove an alert. This browser saves your choices."
    ]
  }],
  ["history", "start", "Undo and redo", "Step back through a change without losing your place.", "toolbar", [
    "Use *‹* beside the main menu to undo.",
    "Use *›* to redo. Grey arrows mean there are no more steps.",
    "Try it after a camera move. The clock keeps running.",
    "A new action clears the redo list. Change [history-limit|the limit] to keep more steps."
  ]],
  ["history-limit", "history", "History limit", "Choose how many changes you can undo and redo.", "interface", [
    "Press `S`. Set *History limit* to 1–200. The default is 30.",
    "Undo and redo share that limit. Lowering it drops older steps.",
    "The limit stays in this browser. Reloading clears the steps."
  ]],
  ["about", "start", "About SolSim", "Check how recent a satellite position is.", "about", [
    "View the *ISS* or an Earth satellite.",
    "Open *☰ → About SolSim* or select the *i* button.",
    "Check *Data source* and *Last updated*.",
    "Compare *Last attempt* with *Next refresh* if the data looks old.",
    "Close with *×*. See [live] for position limits."
  ]],

  ["search", null, "Search and explore", "Find a world, spacecraft, place or mission by name.", "results", [
    "Press `/` or select *Search* at the top left.",
    "Type *Mars* or a satellite number such as *25544*.",
    "Check the label beside each result. Narrow the list with [filters].",
    "Choose [go-to|Go to] to visit, [focus|Focus] to track or [zoom-to|Zoom to] for a closer view."
  ], {"Other results": [
    "Choose [programs|Explore] to browse a program.",
    "Choose *Go to* beside a mission to [standard|start its replay].",
    "Choose [replay-launch|Replay launch] beside a supported payload.",
    "Use `↑` and `↓` to move, `Enter` to choose or `Esc` to close."
  ]}],
  ["filters", "search", "Search filters", "Show only the kinds of results you want.", "search", [
    "Open *Search*. Clear *All* to untick every category.",
    "Tick one or more categories. Try *Moons* and type *Europa*.",
    "Choose *Show more* at the bottom for the next results.",
    "No matches? Tick *All*, then try a shorter name.",
    "Clear the text to see suggested destinations."
  ]],
  ["go-to", "search", "Go to", "Move the camera to a new subject.", "results", [
    "Search for *Mars*. Select *Go to* beside the *Planet* result.",
    "Drag to turn Mars. Scroll to move closer.",
    "For a place, choose [ground|Ground] after the flight to stand there.",
    "For a star or constellation, the camera turns toward it.",
    "Use [history|Undo] to return. Adjust the transition in [flights|camera flights]."
  ]],
  ["inspect", "search", "Object details", "Identify something you can see in the 3D view.", "inspect", [
    "Pause with `Space` if the object is moving.",
    "Click once on a craft, star, globe or place label.",
    "Read the name and facts. Open the source link for more.",
    "Use an available action such as [go-to], [focus] or [zoom-to].",
    "For an Earth location, try [teleport].",
    "Select *×* or press `Esc` to close."
  ]],
  ["programs", "search", "Program explorer", "Browse related flights, landing sites and spacecraft.", "program", [
    "Search for *Apollo* or *Starlink*.",
    "Choose *Explore* beside the *Program* result.",
    "Type in *Filter items* to narrow this list.",
    "Browse [apollo-program|Apollo landing sites] or [starlink-program|Starlink spacecraft]."
  ]],
  ["apollo-program", "programs", "Apollo program", "Pick a lunar site or replay Apollo 11.", "apollo-program", [
    "Search for *Apollo*. Choose *Explore* beside the program.",
    "Use *Go to* on the [apollo|Apollo 11 flight] to launch Saturn V.",
    "For a fixed spot, look for *Moon · Surface site* under the result.",
    "Choose *Go to*, then [ground|Ground] to stand at the site."
  ]],
  ["starlink-program", "programs", "Starlink program", "Find a launch or a single Starlink from one list.", "program", [
    "Press `/`. Enter *Starlink* and choose *Explore* on the program row.",
    "Filter by a name or number, or [groups|browse launch groups].",
    "Use *Go to* on a satellite for its current orbit or [replay-launch] where available.",
    "Choose a mission result for [falcon] or [starship]."
  ]],
  ["groups", "starlink-program", "Starlink launch groups", "Find satellites that launched together.", "groups", [
    "Open *Search → Starlink → Explore* on the program row.",
    "Select *Browse launch groups*. Filter by a launch code such as *2023-056*.",
    "Choose *Explore* on a group. Filter again for one satellite.",
    "Select *Back to program* to leave the group.",
    "Use *Browse spacecraft* for the full list. Only some groups have [replay-launch|launch replays]."
  ]],
  ["solar-system", "search", "Solar system", "See the planets together, then fly to one.", "system", [
    "Select *☰ → Solar system* or the orbit icon above [reset-view].",
    "Drag to rotate. Hold `Shift` and drag to pan. Scroll to zoom.",
    "Toggle [planet-lines|Orbit trajectory lines] to show paths.",
    "Select a planet or its name to [worlds|visit it].",
    "To return without choosing, select *×* or *☰ → Return to previous view*."
  ], {"Scale": ["Distances are compressed. Worlds are enlarged so you can pick them."]}],
  ["planet-lines", "solar-system", "Planet orbit lines", "Trace each planet’s path around the Sun.", "system", [
    "Open *☰ → Solar system*.",
    "Tick *Orbit trajectory lines* in the Solar system panel.",
    "Drag to tilt the view. Speed up [time|time] to watch the planets move.",
    "Untick for a clear view. Use [orbit-lines] for a spacecraft path."
  ]],
  ["worlds", "solar-system", "Planets, moons and the Sun", "Turn a globe, find a landmark or look up from the surface.", "planet", [
    "Press `/`. Search for *Saturn*, *Europa* or *Sun* and choose *Go to*.",
    "In [third], drag across the globe. Scroll toward a detail.",
    "Turn on [labels] to find named sites where available.",
    "Try [surfaces|Ground] for a surface view or [orbiters|follow an orbiter] overhead."
  ]],
  ["earth", "worlds", "Earth close-ups", "Go from a whole-Earth view to a single location.", "earth", [
    "Use *Search → Earth → Go to*.",
    "Drag the globe to bring a region into view.",
    "Point at the region and scroll in. Pause briefly for sharper [imagery].",
    "Near the surface, drag to look around. Use [reset-view] to pull back.",
    "For a named place, [places|search by location] first."
  ]],
  ["satellites", "search", "Satellites and the ISS", "Ride along with a spacecraft in Earth orbit.", "start", [
    "Press `/`. Enter a name or NORAD number. Try *ISS* or *25544*.",
    "Choose *Go to*. Drag around the model in [third].",
    "Read [telemetry|telemetry] and follow the [track].",
    "Use [sky|Sky → Viewing] to browse spacecraft with models. Some share a representative model.",
    "For a Starlink, try [links|estimated links]."
  ]],
  ["orbiters", "satellites", "Planetary and lunar orbiters", "Follow a probe or watch it move around its planet.", "orbiter", [
    "Search for *Mars Reconnaissance Orbiter*. Use *Go to* to travel with it.",
    "Check the Mars ground track and the probe’s [telemetry|telemetry].",
    "For a wider view, visit *Mars* in [third]. Search for the probe again.",
    "Choose *Focus* to follow it around Mars. Enable [orbit-lines] to see its path.",
    "Try *Juno* from Jupiter or *Lunar Reconnaissance Orbiter* from the Moon."
  ]],

  ["sky", null, "Sky and targets", "Keep one object in view while you look at another.", "sky", [
    "Select *Sky* at the top or *☰ → Sky and targets*.",
    "Set [viewing|Viewing] to the *ISS*. Reopen *Sky* if it closes.",
    "Pick the *Moon* as the [target|Camera target].",
    "Select [focus|Focus] for both objects or [zoom-to|Zoom to] to look closer.",
    "Read [visibility|visibility] below the buttons. Use *Unlock* to stop following."
  ], {"Explore the sky": [
    "Find [stars|a star] or draw [constellations].",
    "Viewing a Starlink? Turn on [links|estimated links]."
  ]}],
  ["viewing", "sky", "Viewing", "Choose the object you travel with.", "viewing", [
    "Open *Sky*. Use the top list under *Viewing*.",
    "Or type in the field below it. Try *Juno*.",
    "Select a match to move the view. Check the [track] for its path.",
    "Reopen *Sky* to set a separate [target|camera target]."
  ]],
  ["target", "sky", "Camera target", "Choose where the camera points.", "target", [
    "Open *Sky* and leave *Viewing* on your current subject.",
    "Under *Camera target*, type a name or use the lower list.",
    "Select a match. Check its [visibility|visibility] before aiming.",
    "Use [focus] or [zoom-to]. A grey option can be the subject itself."
  ]],
  ["focus", "sky", "Focus", "Track a target without changing the object you’re viewing.", "focus", [
    "In [third], open *Sky*. Set *Camera target* to *Moon*.",
    "Select *Focus*. The camera frames both objects together.",
    "With a planet and its own satellite, the globe turns to follow the orbit.",
    "Select *Unlock* in *Sky* or drag to release. Zooming also releases a paired view."
  ], {"From the ground": [
    "Use [ground|Ground] first, then *Focus* to follow a target across the sky.",
    "If the target is hidden, check [through]."
  ]}],
  ["zoom-to", "sky", "Zoom to", "Turn toward a target and bring it closer.", "closeup", [
    "Search for the *Moon* or choose it in *Sky → Camera target*.",
    "Select *Zoom to*. Wait for the camera to settle.",
    "Outside Ground, the view can change to [free] to aim at the target.",
    "Scroll to adjust the framing. Use *Sky → Unlock* to stop tracking.",
    "To orbit the Moon instead, use [go-to]."
  ]],
  ["visibility", "sky", "Target visibility", "Check whether a target is above the horizon or hidden.", "visibility", [
    "Pick a *Camera target* in *Sky*. Read the line below *Focus*.",
    "*Above horizon* means look up. A negative angle puts the target below the horizon.",
    "*Behind Earth* means Earth blocks the view.",
    "Change [time|time] or your [location|location]. To keep looking, try [through]."
  ]],
  ["through", "visibility", "See through Earth", "Reveal a tracked object on the far side.", "visibility", [
    "Choose a hidden star or planet and select *Focus* or *Zoom to*.",
    "Open *Sky*. Tick *See through Earth* when it appears.",
    "On another world the label uses its name. Some paired views switch this on automatically.",
    "Untick to restore the surface or select *Unlock*."
  ]],
  ["stars", "sky", "Stars", "Find a named star or identify a point of light.", "orion", [
    "Press `/`. Type *Sirius*. Choose *Zoom to*.",
    "Or open *Sky → Camera target* and browse *Named stars*.",
    "Click a star in the scene for [inspect|details]. A faint star may have only a catalogue number.",
    "Switch on [constellations] to see nearby patterns."
  ]],
  ["constellations", "sky", "Constellations", "Draw star patterns and centre one in the view.", "orion", [
    "Open *Sky*. Tick *Constellations*.",
    "Search for *Orion* or *Southern Cross*. Select the constellation result.",
    "Choose *Zoom to* to fit the pattern. Its sky culture turns on automatically.",
    "Select the age name at the top to [ages|see the Sun at the March equinox].",
    "Compare [cultures] or untick *Constellations* to hide the lines."
  ]],
  ["ages", "constellations", "Equinox ages", "See how axial precession moves the March equinox through the zodiac.", "ages", [
    "Open *Sky* and tick *Constellations*. The bar at the top shows the equinox age and the Sun’s constellation on the current date.",
    "Select the age name between the arrows to pause at that year’s March equinox. The dashed gold line marks the ecliptic, the Sun’s annual path across the sky.",
    "Look for short marks where the path crosses constellation boundaries. Zoom in near a mark to see which side holds the Sun’s centre.",
    "Select *‹* to return to the start of this age. Select *‹* again there to reach the previous age. Select *›* to go to the start of the next age."
  ], {
    "Compare three March equinoxes": [
      "Open [date|Simulation time]. Choose *BC*, enter *0200-03-01 00:00:00* and select *View March equinox for this year*. The Sun is in Aries.",
      "Switch to *AD* and try 2026 and 2326. Both equinoxes fall in Pisces. From 2026, *‹* takes you to the first Pisces equinox in 68 BC. From there, *›* takes you to the first Aquarius equinox in AD 2598.",
      "SolSim starts each age at the first March equinox with the Sun’s centre inside a new constellation. The dates are model estimates. The clock starts partway through the age of Gemini."
    ]
  }],
  ["cultures", "constellations", "Sky cultures", "Compare different ways of connecting the same stars.", "cultures", [
    "Open *Sky → Sky cultures*.",
    "Tick Modern Western, Chinese, Norse or Hawaiian starlines.",
    "Select several to overlay them. Match the lines to the coloured dots.",
    "Clear the last tick to hide all patterns."
  ]],
];
