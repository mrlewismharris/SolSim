import { events as e } from "./apollo-events.mjs";

// A chapter is a viewing window, not a claim about a photo's shutter time.
// Keep the film and radio cues independent so a cut never restarts the loop.
export const chapters = [
  [
    -30,
    50,
    "launch.mp4",
    "Countdown to liftoff",
    "Jack King counts down at Kennedy. Watch the five F-1 engines light beneath Saturn V before the hold-down arms release.",
  ],
  [
    20,
    21,
    "spectators.mp4",
    "Apollo 11 spectators",
    "The view from the Kennedy press site on launch day. Former NASA employee Jay Foster later recalled watching the launch.",
  ],
  [
    41,
    22,
    "houston.mp4",
    "Mission Control, Houston",
    "Once Saturn V clears the tower, Houston takes over. The capsule communicator, or CAPCOM, speaks directly to the crew.",
  ],
  [
    e.split - 9,
    26,
    "S69-39957",
    "First stage separation",
    "The first stage falls away. The second stage lights, then the ring between the two stages drops free.",
  ],
  [
    e.tli - 7,
    33,
    null,
    "Leaving Earth orbit",
    "The third stage restarts. This burn lasts nearly six minutes and sends Apollo 11 towards the Moon.",
  ],
  [
    e.dock - 21,
    44,
    "AS11-36-5315",
    "Nose to nose",
    "Michael Collins has turned Columbia around. He lines up the docking probe with Eagle, still inside the rocket.",
  ],
  [
    e.extract - 6,
    27,
    "AS11-36-5327",
    "Extracting Eagle",
    "With the two spacecraft locked together, Columbia pulls Eagle out of the third stage. This is the crew’s view of the spent rocket.",
  ],
  [
    e.tv2 + 1020,
    28,
    "AS11-36-5368",
    "Earth on television",
    "During the second day’s broadcast the crew show viewers their shrinking home. This still comes from the crew’s Hasselblad.",
  ],
  [
    e.inspect + 510,
    24,
    "AS11-36-5385",
    "Through the tunnel",
    "Neil Armstrong floats in the narrow passage between the two spacecraft. The crew are inspecting Eagle on the way out.",
  ],
  [
    e.loi - 8,
    26,
    "AS11-36-5408",
    "Behind the Moon",
    "Out of radio contact, Columbia must fire its main engine to enter lunar orbit. This photograph is from the first orbit.",
  ],
  [
    e.undock - 8,
    32,
    "AS11-37-5444",
    "Two spacecraft",
    "Eagle separates with Armstrong and Buzz Aldrin aboard. Looking back from Eagle, the crew photograph Columbia, now flown by Collins alone.",
  ],
  [
    e.sep - 5,
    24,
    "AS11-44-6598",
    "Eagle from Columbia",
    "Collins inspects the lunar module from orbit. Its four legs are extended for landing.",
  ],
  [
    e.pdi - 8,
    32,
    null,
    "Powered descent",
    "Eagle’s descent engine starts braking the spacecraft. Its crew must lose almost all their orbital speed before touchdown.",
  ],
  [
    e.alarm1 - 8,
    41,
    "S69-39817",
    "Program alarm 1202",
    "Eagle’s computer is overloaded. Listen for Houston’s decision on whether the guidance system can continue the landing.",
  ],
  [
    e.touch - 40,
    76,
    "landing.mp4",
    "Tranquility Base",
    "Film from Aldrin’s window shows the final approach in time-lapse. The radio runs in real time. Listen for Aldrin’s contact call and Armstrong’s report to Houston.",
    "base",
  ],
  [
    e.step - 38,
    55,
    "step.mp4",
    "One small step",
    "The camera on Eagle sends these pictures back to Earth. Armstrong tests his footing on the ladder before stepping into the dust.",
  ],
  [
    e.secondStep - 22,
    42,
    "AS11-40-5868",
    "Aldrin joins Armstrong",
    "Armstrong turns his camera towards Eagle as Aldrin backs down the ladder. Both men are about to stand on the Moon together.",
  ],
  [
    e.flag - 7,
    27,
    "AS11-40-5875",
    "A flag in a vacuum",
    "A horizontal rod holds the flag out in the airless lunar environment. The creases are left over from packing.",
    "flag",
  ],
  [
    e.gear + 500,
    22,
    "AS11-40-5903",
    "In the visor",
    "Look closely at Aldrin’s gold visor. Its curved reflection captures Armstrong taking this photograph and the lunar module behind him.",
  ],
  [
    e.laser - 8,
    29,
    "AS11-40-5948",
    "Science at Tranquility Base",
    "Aldrin stands by the seismometer. The reflector in the background returns laser pulses to Earth so scientists can measure the Moon’s distance.",
    "laser",
  ],
  [
    e.close - 6,
    23,
    "AS11-37-5528",
    "Back inside Eagle",
    "With the samples aboard, the crew close the hatch and repressurise the cabin. Aldrin took this portrait of Armstrong after the walk.",
  ],
  [
    e.ascent - 12,
    38,
    null,
    "Leaving Tranquility Base",
    "The upper half of Eagle lifts off. The lower half stays on the Moon, serving one last purpose as a launch platform.",
    "ascent",
  ],
  [
    e.redock - 14,
    39,
    "AS11-44-6642",
    "Rendezvous",
    "Collins photographs the returning ascent stage with Earth beyond it. The crew and their samples must transfer back into Columbia.",
  ],
  [
    e.tei - 5,
    23,
    "AS11-38-5648",
    "Homeward bound",
    "The engine fires on the far side, beyond radio range. The crew took this photograph of the receding Moon after the burn.",
  ],
  [
    e.homeTrim - 10,
    25,
    null,
    "Refining the return",
    "A short course correction adjusts Columbia’s path towards the narrow corridor for atmospheric entry.",
  ],
  [
    e.entry - 6,
    25,
    "AS11-44-6692",
    "Earth fills the window",
    "The service module is gone. Columbia enters the atmosphere heat shield first. Ionised gas around the capsule interrupts radio contact.",
  ],
  [
    e.mains - 4,
    31,
    null,
    "Under the main parachutes",
    "After two small drogue chutes steady the capsule, three main parachutes slow Columbia for the Pacific.",
  ],
  [
    e.splash - 30,
    47,
    "S69-21698",
    "Pacific splashdown",
    "Recovery teams report splashdown. The photograph shows the crew and a Navy swimmer awaiting pickup beside Columbia.",
  ],
  [
    e.hornet - 8,
    25,
    "S69-40753",
    "Aboard USS Hornet",
    "The crew arrive aboard the recovery ship in isolation suits. A mobile quarantine facility is waiting for them.",
  ],
  [
    e.end - 22,
    22,
    "S69-40023",
    "Mission complete",
    "In Houston the flight controllers celebrate. The astronauts are back on Earth, eight days after they left Kennedy.",
  ],
].map(([start, duration, media, title, caption, landmark]) => ({
  start: Math.round(start),
  end: Math.round(start) + duration,
  media,
  title,
  caption,
  landmark,
}));

// NASA Mission Control recorder 1, CAPCOM left (14) or right (15).
// Use the feed with better coverage of the calls on each reel. In
// particular, T884a has only noise on the left feed.
// Recorder changes overlap. The optional last column is the handover
// time when a feed starts partway through a reel. Seeks always use the
// original tape start, including after a change of channel.
const tapes = [
  [-14403, 27000, "869", "U", 14],
  [-14403, 46265, "869", "U", 15, 27000],
  [46004, 106694, "872", "L", 15],
  [106280, 156750, "874", "U", 14],
  [156647, 216618, "876", "L", 15],
  [216312, 277166, "879", "U", 15],
  [276624, 337369, "882", "L", 15],
  [337014, 365816, "884a", "U", 15],
  [363510, 391144, "884b", "U", 14],
  [390165, 446370, "886", "L", 14, 390215],
  [446322, 506626, "888", "U", 14],
  [506285, 566468, "890", "L", 15],
  [566088, 625555, "648", "U", 15],
  [626793, 687200, "650", "L", 15],
  [686664, 709368, "652", "U", 14],
];

export const archive = import.meta.env?.BASE_URL
  ? import.meta.env.BASE_URL + "apollo/guide/"
  : "/apollo/guide/";
const recoveryStart = 702898; // 187 seconds before recovery.mp3
const excerpts = [
  [0, 91, "ascent"],
  [369900, 76, "contact"],
  [393817, 55, "walk"],
  [703085, 47, "recovery"],
];

export function radioAt(t, chapter) {
  if (t < 0 || t >= e.end) return null;
  const clip = excerpts.find(
    ([start, length]) => t >= start && t < start + length,
  );
  if (clip) return { src: archive + clip[2] + ".mp3", start: clip[0] };
  if (chapter) {
    // The two main engine burns on the far side have no air-to-ground loop.
    if (
      chapter.start === Math.round(e.loi - 8) ||
      chapter.start === Math.round(e.tei - 5)
    )
      return null;
    return { src: archive + chapter.start + ".mp3", start: chapter.start };
  }
  // The CAPCOM monitor carries other commentary over the recovery net.
  // Use the full recording that the three recovery excerpts come from.
  if (t >= recoveryStart) {
    return {
      start: recoveryStart,
      src: "https://apollojournals.org/afj/ap11fj/audio/a11_1951503.mp3",
    };
  }
  const tape = tapes.findLast(
    ([start, end, , , , handover = start]) => handover <= t && t < end,
  );
  if (!tape) return null;
  const [start, , id, side, channel] = tape;
  return {
    start,
    src: `https://media.apolloinrealtime.org/A11/MOCR_audio/T${id}_defluttered_mp3_16/defluttered_A11_T${id}_HR1${side}_CH${channel}.mp3`,
  };
}

// Seconds into countdown.mp3. Jack King's commentary overlaps the start
// of ascent.mp3, so keep its pauses separate from the air-to-ground cues.
const countdownSpeech = [
  [0.3, 1.8, "30 seconds and counting."],
  [4.3, 7.6, "Astronauts report it feels good. T-minus 25 seconds."],
  [10.7, 12.2, "20 seconds and counting."],
  [14.6, 17.8, "T-minus 15 seconds. Guidance is internal."],
  [17.8, 21.7, "12, 11, 10, 9…"],
  [21.7, 25.5, "Ignition sequence starts. 6, 5…"],
  [25.5, 30, "4, 3, 2, 1…"],
  [30, 32.8, "Zero. All engines running."],
  [32.8, 35.1, "Liftoff! We have a liftoff!"],
  [35.1, 38.6, "32 minutes past the hour. Liftoff on Apollo 11."],
];

export function countdownSubtitleAt(seconds) {
  const cue = countdownSpeech.find(
    ([start, end]) => start <= seconds && seconds < end,
  );
  return cue?.[2] ?? "";
}

export function countdownSpeakerAt(seconds) {
  return countdownSubtitleAt(seconds) ? "Jack King" : "";
}

// The primary loop carries both ends of the conversation. Individual calls can
// override the label when a side loop is audible.
export function radioChannelAt(t) {
  return t >= recoveryStart ? "Recovery" : "CAPCOM";
}

// The replay clock uses milliseconds. Round after adding the offset so a
// seek to an exact boundary doesn't leave the previous word on screen.
function cueTime(start, offset) {
  return Math.round((start + offset) * 1000) / 1000;
}

// Index the latest end reached through each row. A brief interruption can
// finish well before an earlier call, even after multiple intervening calls.
const endsByTape = new WeakMap();

export function radioVoicesAt(index, t, subtitles) {
  if (!index) return [];
  const { calls, names } = index;
  let ends = endsByTape.get(calls);
  if (!ends) {
    let latest = -Infinity;
    ends = calls.map(([start, duration]) => {
      latest = Math.max(latest, cueTime(start, duration));
      return latest;
    });
    endsByTape.set(calls, ends);
  }

  let low = 0,
    high = calls.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (calls[mid][0] <= t) low = mid + 1;
    else high = mid;
  }

  // Read newest first to keep one caption per person, then display in
  // speaking order so an interruption doesn't move the original speaker.
  const voices = [];
  for (let i = low - 1; i >= 0 && ends[i] > t; i--) {
    const [start, duration, who, channel = radioChannelAt(t)] = calls[i];
    if (t >= cueTime(start, duration)) continue;
    const speaker = names[who];
    if (voices.some((v) => v.speaker === speaker)) continue;
    const voice = { channel, speaker };
    // Each short phrase has its own audio boundaries. Simultaneous
    // starts use the speaker index to distinguish the two captions.
    const cue = subtitles?.[start] ?? subtitles?.[start + "/" + who];
    if (cue) {
      voice.subtitle =
        typeof cue === "string"
          ? cue
          : cue.findLast(([offset]) => cueTime(start, offset) <= t)[1];
    }
    voices.push(voice);
  }
  return voices.reverse();
}
