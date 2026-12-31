import { apollo11, events as apollo } from "../spacecraft/apollo-events.mjs";
import { griffin1, events as griffin } from "../spacecraft/griffin-events.mjs";
import { astronomicalEvents } from "./astronomical-events.mjs";
import { lunarView } from "./lunar-view.js";
import { moonPhotos } from "./moon-photos.js";
import { learnPhotos } from "./learn-photos.js";

// In ground view the clock shows the observing night, not the landing date.
const quarter = { time: Date.UTC(2026, 0, 26, 19) };
const crescent = { time: Date.UTC(2026, 0, 23, 18) };
const chapters = [
  {
    title: "Moon basics",
    slides: [
      {
        title: "Colour film for Apollo 8",
        text: "On Christmas Eve, 1968, Bill Anders was taking black and white photographs of craters. Apollo 8 was coming round the Moon for the fourth time when, just above that grey horizon, up came the Earth. Anders got one picture. And on the cabin recording you can hear him urging Jim Lovell to find some colour film before the Earth slips out of sight.",
        facts: [
          ["Diameter", "2,159 mi (3,475 km)"],
          ["Avg. from Earth", "238,855 mi (384,400 km)"],
          ["Avg. from the Sun", "93 million mi (150 million km)"],
          ["Equator by day", "121 °C (250 °F)"],
          ["Equator at night", "−133 °C (−208 °F)"],
        ],
        prompt: "Earth’s only natural satellite has a rocky crust and mantle around a small, iron-rich core. At the equator, daylight and darkness each last about two Earth weeks.",
        photo: moonPhotos.earthrise,
      },
      {
        title: "Before and after a single step",
        text: "Seven months later, down on that grey surface, Buzz Aldrin picked out a patch of ground nobody had trodden on. He photographed it, put his foot down, lifted it and took another picture. Even with Aldrin weighing just a sixth of what he weighed on Earth, the dust had picked up every ridge on the sole of his boot.",
        prompt: "Aldrin made the print for a soil experiment. Countless impacts have ground the surface rock into a loose layer called regolith.",
        photo: moonPhotos.surface,
        sky: crescent,
      },
      {
        title: "A fortnight of daylight",
        text: "There’s no wind on the Moon to soften the edges of that footprint. There’s barely any air to carry heat from one place to another. At the equator, after a fortnight of sunshine, the ground is hot enough to boil a kettle back home. Then comes a fortnight of bitter cold.",
        prompt: "The Moon turns once in 27.3 days. As Earth and the Moon travel round the Sun, the Moon has to turn a little further to face the Sun again. Sunrise to sunrise takes 29½ days.",
        photo: moonPhotos.phases,
        sky: quarter,
      },
    ],
  },
  {
    title: "Names, stories and calendars",
    slides: [
      {
        title: "Luna and Selene",
        text: "There’s a Roman goddess tucked away in the word ‘lunar’. The Romans called her Luna, just as they did the Moon itself. The Greeks called her Selene. And if you’d made a map like this one, with all the craters carefully marked in, you could have called yourself a selenographer.",
        prompt: "The art of mapping the Moon is called selenography. This map dates from 1651.",
        photo: moonPhotos.map,
      },
      {
        title: "A name for each night",
        text: "In te reo Māori, one word, marama, can mean both the Moon and a month. And in a traditional Māori calendar, each night of the month has a name of its own. So the name tells you roughly how much moonlight you can expect. It might also tell you whether it’s worth going fishing.",
        prompt: "Māori communities use local calendars called maramataka to guide fishing and planting. In many Muslim communities, the first sighting of a crescent marks a new month.",
        photo: moonPhotos.calendar,
        sky: crescent,
      },
      {
        title: "The rabbit in the Moon",
        text: "Once you’ve spotted the rabbit in the Moon, it’s quite hard to get the man’s face back. The same dark patches on the full Moon do very nicely for both. In one Chinese story, the Jade Rabbit is up there pounding the ingredients for an elixir of life for the goddess Chang’e.",
        prompt: "Two of the dark plains form the rabbit’s ears. In Japanese folklore the rabbit pounds rice to make mochi. This print dates from 1819.",
        photo: moonPhotos.rabbit,
      },
      {
        title: "News from New York",
        text: "In August 1835, a New York newspaper called The Sun announced that the Moon was inhabited by people with wings. An eminent astronomer, John Herschel, had apparently seen them through his new telescope in South Africa. Herschel was in South Africa all right. The paper had made up the winged people.",
        prompt: "An artist illustrated the newspaper hoax with a waterfall and a gathering of winged figures.",
        photo: moonPhotos.hoax,
        sky: quarter,
      },
      {
        title: "A trip to the pictures",
        text: "As for the Man in the Moon, by 1902 he’d got a part in a film. In A Trip to the Moon, Georges Méliès packs a party of astronomers into a capsule and fires them out of an enormous cannon. The man’s face fills the screen just as the capsule lands slap in his eye.",
        prompt: "Two dark plains, the Sea of Rains and the Sea of Serenity, can look like a pair of eyes.",
        photo: moonPhotos.melies,
      },
    ],
  },
  {
    title: "Among the stars",
    slides: [
      {
        title: "An evening in Taurus",
        text: "Back here in Greenwich, it’s the evening of the twenty-seventh of January, 2026. That little knot of stars by the Moon is the Pleiades, in Taurus. Taurus is one of the constellations of the zodiac, the strip of sky where we see the Sun, Moon and planets go by. It’s worth remembering where those stars are.",
        prompt: "Western astrologers divide the zodiac into twelve signs. They associate your Moon sign, the Moon’s position at birth, with your emotions. The Moon rules Cancer in that tradition.",
        photo: learnPhotos.zodiac,
        sky: { time: Date.UTC(2026, 0, 27, 20), field: 16 },
      },
      {
        title: "Three nights later",
        text: "It’s Friday now, just three nights later. The Pleiades are still there in Taurus, but the Moon’s gone on into Gemini. That bright point close by is Jupiter. They look almost within touching distance. Light from the Moon has taken just over a second to reach us. Jupiter’s light has been on its way for well over half an hour.",
        prompt: "The Moon moves about 13° east each day against the stars. Its orbit tilts only 5° to Earth’s orbital plane, so it often appears near a planet. Voyager 1 caught Io and Europa against Jupiter’s clouds.",
        photo: learnPhotos.assist,
        sky: { time: Date.UTC(2026, 0, 30, 22), field: 16 },
      },
    ],
  },
  {
    title: "Reading the lunar map",
    slides: [
      {
        title: "Sunrise on a mountain",
        text: "Now I’d like to take you right up to the line between day and night on the Moon. In 1609 Galileo spotted pinpricks of light on the dark side of that line. As he watched, they grew and joined the sunlit ground. He was watching the Sun come up on the mountaintops while the valleys were still in shadow.",
        prompt: "Thomas Harriot made the earliest surviving telescopic sketch of the Moon in 1609. The uneven line in Galileo’s drawing and the photograph is called the terminator.",
        photo: moonPhotos.telescope,
        sky: quarter,
      },
      {
        title: "The Sea of Tranquillity",
        text: "By 1651, two Italian Jesuits had put names to much of this landscape. Francesco Grimaldi drew the map. Giovanni Riccioli gave the dark plains names that read like a weather forecast. There’s a Sea of Clouds, an Ocean of Storms and, over here, the Sea of Tranquillity.",
        prompt: "Mare Tranquillitatis on Riccioli’s 1651 map. The dark plain looked like water from Earth. Lava flooded an ancient impact basin here and cooled into a rock called basalt.",
        photo: moonPhotos.map,
        sky: { label: "Mare Tranquillitatis", lat: 8.35, lon: 30.83, zoom: 1.65 },
      },
      {
        title: "A crater for Copernicus",
        text: "For the craters, Riccioli chose the names of astronomers. Now, he was quite convinced that the Earth stood still. Copernicus had argued that it went round the Sun. I rather like the fact that Riccioli gave one of the most conspicuous craters on the entire Moon to the man he disagreed with.",
        prompt: "Copernicus measures about 60 mi (96 km) across. Lunar Orbiter 2 caught the sunlight on the great steps in the crater walls.",
        photo: moonPhotos.copernicus,
        sky: { label: "Copernicus", lat: 9.62, lon: -20.08, diameter: 96, zoom: 3.2 },
      },
      {
        title: "The rays of Tycho",
        text: "Another astronomer, Tycho Brahe, got the crater down here in the south. At full Moon it’s one of the easiest to find, thanks to those great white streaks radiating out from it. They’re trails of rock and dust thrown up by the impact that made the crater.",
        prompt: "In 1651 Riccioli named Tycho for the astronomer who charted the stars by eye. The International Astronomical Union adopted Tycho, Copernicus and Mare Tranquillitatis in 1935.",
        photo: moonPhotos.tycho,
        sky: { label: "Tycho", lat: -43.30, lon: -11.22, diameter: 85, zoom: 2.35 },
      },
    ],
  },
  {
    title: "Discoveries by moonlight",
    slides: [
      {
        title: "Round the far side",
        text: "Until 1959, the far side of the Moon was a blank on the map. The Moon turns once on its axis in exactly the time it takes to go round us, so we see much the same face night after night. To photograph the far side, the Soviet spacecraft Luna 3 went round the back, taking its own little darkroom with it.",
        prompt: "Luna 3 developed the film on board and radioed the first pictures home. This modern view shows the far side in daylight at new Moon. It has far fewer dark plains.",
        photo: moonPhotos.farSide,
        view: () => ({ type: "camera", body: "Moon", time: Date.UTC(2026, 0, 18, 20), yaw: 0, pitch: 0 }),
      },
      {
        title: "A piece of the early Moon",
        text: "This little white rock came back with Apollo 15. It’s a piece of the Moon’s early crust. There’s a remarkable family resemblance between the rocks the astronauts collected and the ones under our feet. Most scientists think another world collided with the young Earth. Out of the wreckage in orbit, the Moon gradually took shape.",
        prompt: "Earth and Moon rocks have almost exactly the same mix of heavy and light oxygen atoms, or isotopes. The white sample is Apollo 15’s Genesis Rock.",
        photo: moonPhotos.rock,
        sky: { time: Date.UTC(2026, 0, 29, 21) },
      },
      {
        title: "A few minutes without the Sun",
        text: "For a few minutes on the twenty-ninth of May, 1919, the Moon did astronomers a very good turn. It blocked out the Sun so they could photograph the stars right beside it. Compared with pictures of the same stars taken at night, their positions had shifted slightly. The Sun’s gravity had bent the starlight, just as Einstein had predicted.",
        prompt: "Two expeditions observed the 1919 eclipse, one in Brazil and one on the island of Príncipe. The photograph shows the Sun’s outer atmosphere during a total eclipse in 2024.",
        photo: learnPhotos.eclipse,
        view: () => astronomicalEvents(1919, 5).find(event => event.type === "eclipse" && event.target === "Sun"),
      },
      {
        title: "An eclipse on an ox bone",
        text: "In China, a much older record of eclipses survives on the shoulder blades of oxen. Five inscriptions tell us when the Sun went dark over the city of Anyang. Wind the clock back three thousand years at the rate the Earth turns today and the Moon’s shadow misses Anyang by thousands of miles. The Earth was spinning a little faster then.",
        prompt: "Those five solar eclipses helped us work out how much shorter a day used to be. The bone pictured here records a lunar eclipse, when Earth’s shadow fell on the Moon.",
        photo: moonPhotos.bone,
      },
      {
        title: "Timing the journey home",
        text: "It’s largely the drag of the tides that’s slowing the Earth down. And as the Earth slows, the Moon edges further away. We can measure that from here. A flash of laser light takes about two and a half seconds to reach a reflector on the Moon and come back. Each year the journey gets about a finger’s length longer.",
        prompt: "As tides slow Earth’s spin, the one-way distance to the Moon grows by about 3.8 cm (1.5 in) a year. Apollo 14’s crew set up this reflector in 1971.",
        photo: moonPhotos.laser,
      },
    ],
  },
  {
    title: "Landing sites",
    slides: [
      {
        title: "Apollo 11 · Tranquility Base",
        text: "On the morning of the Apollo 11 landing, Mission Control in Houston had a small favour to ask. Would the crew keep an eye out for the Chinese Moon goddess Chang’e and her rabbit? A few hours later, Neil Armstrong and Buzz Aldrin brought Eagle down here, in the Sea of Tranquillity. Michael Collins was still circling overhead.",
        prompt: "The ring marks Tranquility Base, where humans first landed on the Moon on 20 July 1969. Eagle is too small to see from Earth. Next takes you down to the surface.",
        photo: moonPhotos.eagle,
        sky: { label: "Apollo 11", lat: 0.67416, lon: 23.47314 },
      },
      {
        title: "Footsteps beside Eagle",
        text: "It’s early the following morning back in Britain. Down here beside Eagle, Armstrong and Aldrin have set out a panel to reflect laser light and a seismometer to pick up moonquakes. Almost straight away, scientists back on Earth could follow the movements of the two men. The instrument was picking up their footsteps.",
        prompt: "Apollo 11’s first moonwalk, 21 July 1969, 04:40 UTC. Drag to turn around in the reconstruction. The photograph shows Aldrin coming down the ladder earlier that morning.",
        photo: moonPhotos.apollo11,
        view: () => ({ type: "camera", mission: apollo11, time: apollo11.start + apollo.data * 1000, yaw: 90, pitch: 20 }),
      },
      {
        title: "Apollo 15 · A drive to Spur Crater",
        text: "Two years later, on the slopes of the lunar Apennines, David Scott and James Irwin went out for a drive. They’d brought a little electric car with them on Apollo 15. At one stop, by a crater called Spur, they spotted a white rock perched on another rock. It was the piece of ancient lunar crust we saw earlier.",
        prompt: "Scott and Irwin landed near Hadley Rille on 30 July 1971. They drove 17.5 mi (28.2 km) in three trips, collecting samples including the Genesis Rock.",
        photo: moonPhotos.apollo15,
        sky: { label: "Apollo 15", lat: 26.13239, lon: 3.63330, zoom: 3 },
      },
      {
        title: "Apollo 17 · A flash of orange",
        text: "In December 1972, the geologist Harrison Schmitt noticed something odd where he’d scuffed the ground with his boot. Underneath the grey dust, the soil was orange. Gene Cernan slid up his gold sun visor to check the colour. Still orange. Back in the laboratory, the soil turned out to be full of tiny beads of volcanic glass.",
        prompt: "Apollo 17 landed in Taurus–Littrow on 11 December 1972. Schmitt found the orange soil at Shorty crater. The photograph shows him at another stop in the valley.",
        photo: moonPhotos.apollo17,
        sky: { label: "Apollo 17", lat: 20.1911, lon: 30.7723, zoom: 3 },
      },
      {
        title: "Blue Ghost 1 · A shadow in the Sea of Crises",
        text: "More than fifty years on, it’s the shadow that gives this landing site away. At one end of that long black line in the photograph there’s a tiny white dot. That’s Blue Ghost, a robotic lander. It had been sitting in the Sea of Crises for less than ten hours when a passing spacecraft took this picture.",
        prompt: "Firefly’s Blue Ghost 1 landed in Mare Crisium, the Sea of Crises, on 2 March 2025. NASA’s Lunar Reconnaissance Orbiter took the photograph.",
        photo: moonPhotos.blueGhost,
        sky: { label: "Blue Ghost 1", lat: 18.562, lon: 61.81, zoom: 2.25 },
      },
      {
        title: "Griffin-1 · Five seconds to go",
        text: "Down by the south pole the Sun barely clears the horizon. In places, even at midday, the shadow of a crater wall stretches right across the floor. Some of that ground is so cold that ice can survive there. We’ve paused this simulation of the Griffin lander just five seconds before it touches down near Mons Mouton.",
        prompt: "Press Play to land at 85.5° south. In SolSim, Griffin later lowers CubeRover on cables. The picture shows the other rover, FLIP.",
        photo: moonPhotos.griffin,
        view: () => ({ type: "camera", mission: griffin1, time: griffin1.start + (griffin.touch - 5) * 1000, yaw: -135, pitch: 27 }),
      },
    ],
  },
  {
    title: "Keep exploring",
    slides: [
      {
        title: "The colour photograph",
        text: "Back on Apollo 8, Jim Lovell’s found the colour film. And now it’s Bill Anders, the man who was in such a hurry, telling Lovell to calm down. There’s the picture. Everyone alive that Christmas Eve was on that little blue and white globe, apart from the three men looking out of the windows. Thank you for listening.",
        photo: moonPhotos.earthrise,
        related: { lessons: ["eclipse", "zodiac"], missions: [apollo11, griffin1] },
      },
    ],
  },
];

export const moonLesson = {
  id: "moon",
  title: "The Moon/Luna",
  badge: "Earth Moon",
  intro: "Start aboard Apollo 8 as Earth rises over the Moon, then explore lunar craters and landing sites.",
  cover: moonPhotos.full,
  chapters,
  steps: chapters.flatMap(({ title, slides }) => slides.map(slide => ({
    ...slide, chapter: title, view: slide.view ?? (() => lunarView(slide.sky)),
  }))),
};
