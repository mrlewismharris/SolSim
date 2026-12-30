import { learnPhotos } from "../learn-photos.js";
import { moonPhotos } from "../moon-photos.js";
import { apollo11 } from "../../spacecraft/apollo-events.mjs";

const photos = {
  marble: {
    src: "/learn/earth/marble.webp",
    alt: "The Apollo 17 crew photographed Africa, the Arabian Peninsula and the white curve of Antarctica on the way to the Moon.",
    credit: "NASA · Apollo 17",
    url: "https://science.nasa.gov/resource/the-blue-marble/",
    position: "50% 50%",
  },
  pacific: {
    src: "/learn/earth/pacific.webp",
    alt: "The Pacific fills almost the entire sunlit face of Earth in Galileo’s December 1990 view.",
    credit: "NASA/JPL",
    url: "https://science.nasa.gov/photojournal/earth-pacific-ocean/",
    position: "50% 50%",
  },
  shadow: {
    src: "/learn/earth/shadow.webp",
    alt: "A partly eclipsed Moon hangs above Earth’s blue horizon in a photograph taken from the space station in May 2021.",
    credit: "NASA · Expedition 65",
    url: "https://science.nasa.gov/resource/the-moon-pictured-during-a-lunar-eclipse/",
    position: "50% 50%",
  },
  nile: {
    src: "/learn/earth/nile.webp",
    alt: "Lights trace the Nile north through Egypt and fan out across the delta in this night view from Suomi NPP.",
    credit: "NASA Earth Observatory · Jesse Allen and Robert Simmon",
    url: "https://science.nasa.gov/earth/earth-observatory/city-lights-illuminate-the-nile-79807/",
    position: "50% 50%",
  },
  egypt: {
    src: "/learn/earth/egypt.webp",
    alt: "The Nile and its delta lie west of the Sinai Peninsula in this wide view from the space station.",
    credit: "NASA · Expedition 60",
    url: "https://science.nasa.gov/earth/earth-observatory/fisheye-over-sinai-147993/",
    position: "50% 50%",
  },
  twilight: {
    src: "/learn/earth/twilight.webp",
    alt: "The tops of clouds catch the last light of day as Earth turns into darkness.",
    credit: "NASA · Expedition 2",
    url: "https://science.nasa.gov/image-article/apod-2024-december-27-planet-earth-at-twilight/",
    position: "50% 50%",
  },
  himalaya: {
    src: "/learn/earth/himalaya.webp",
    alt: "Snow, rock and the long shadows of the peaks around Everest, seen by the Earth Observing-1 satellite.",
    credit: "NASA Earth Observatory · Jesse Allen and Robert Simmon",
    url: "https://science.nasa.gov/earth/earth-observatory/the-worlds-tallest-mountain-82578/",
    position: "50% 50%",
  },
  ire: {
    src: "/learn/earth/ire.webp",
    alt: "Hot lava stands out in a Landsat view of the eruption near Grindavík in southwest Iceland.",
    credit: "NASA Earth Observatory · Lauren Dauphin/USGS",
    url: "https://science.nasa.gov/earth/earth-observatory/fresh-flows-spread-across-iceland-152631/",
    position: "50% 50%",
  },
  ozone: {
    src: "/learn/earth/ozone.webp",
    alt: "A satellite map shows a large area of low ozone in dark blue over Antarctica on 3 October 1985.",
    credit: "NASA/GSFC · Greg Shirah and Paul Newman",
    url: "https://science.nasa.gov/svs/maximum-ozone-hole-area-for-1985/",
    position: "50% 50%",
  },
  night: {
    src: "/learn/earth/night.webp",
    alt: "The Sun peeks above a thin band of orange and blue air in a space station photograph.",
    credit: "NASA · Expedition 70",
    url: "https://science.nasa.gov/earth/earth-observatory/sunrise-from-the-station-152259/",
    position: "50% 50%",
  },
  earthsky: {
    src: "/learn/earth/earthsky.webp",
    alt: "An arrow identifies Earth in the twilight sky over Gale crater in this image from the Curiosity rover.",
    credit: "NASA/JPL-Caltech/MSSS/TAMU",
    url: "https://science.nasa.gov/photojournal/bright-evening-star-seen-from-mars-is-earth/",
    position: "50% 50%",
  },
  pale: {
    src: "/learn/earth/pale.webp",
    alt: "Voyager 1’s reprocessed portrait of Earth as a faint speck in a streak of scattered sunlight.",
    credit: "NASA/JPL-Caltech",
    url: "https://science.nasa.gov/photojournal/pale-blue-dot-revisited/",
    position: "50% 50%",
  },
};

const solstice = month => ({ lat: 9, lon: 83, time: Date.UTC(2026, month, 21, 12) });

export default {
  intro: "How would you measure a planet without leaving it? Compare shadows along the Nile, watch the Arctic change seasons and try to spot life on Earth from space.",
  cover: photos.marble,
  chapters: [
    {
      title: "How big is home?",
      slides: [
        {
          title: "Before the Blue Marble",
          text: "In 1972 the crew of Apollo 17 looked back on their way to the Moon and took this photograph. They could see almost all of Africa at once. How did people work out the shape and size of Earth when all they could see was the view from the ground?",
          facts: [
            ["Equatorial diameter", "7,926 mi (12,756 km)"],
            ["Avg. from the Sun", "93 million mi (150 million km)"],
            ["Sunrise to sunrise", "24 hours on average"],
            ["Year", "About 365¼ days"],
            ["Avg. surface", "About 15 °C (59 °F)"],
          ],
          prompt: "Look for the Red Sea, the narrow strip of water between Africa and Arabia. We’ll start just to the west, in Egypt.",
          photo: photos.marble,
          scene: { lat: -19, lon: 36, time: Date.UTC(1972, 11, 7, 10) },
        },
        {
          title: "A planet casts a shadow",
          text: "During a lunar eclipse, Earth passes between the Sun and the Moon. Watch the edge of Earth’s shadow as it moves across the Moon. More than 2,300 years ago, Aristotle pointed out that the edge always looked curved. That’s just what you’d expect from a ball.",
          prompt: "Press Play to let the shadow advance. This is the March 2026 eclipse seen from Honolulu. The photograph shows an earlier eclipse from orbit.",
          photo: photos.shadow,
          view: () => ({
            type: "eclipse", target: "Moon", lat: 21.31, lon: -157.86, location: "Honolulu",
            time: Date.UTC(2026, 2, 3, 10, 22), speed: 100,
          }),
        },
        {
          title: "No shadow at noon",
          text: "A round Earth raised another question. How far would you have to travel to go all the way around it? Eratosthenes found a way to estimate that distance. He heard that at noon on the longest day of the year, the Sun shone straight down a well in Syene, now Aswan.",
          prompt: "Picture a stick standing upright beside that well. With the Sun directly overhead, the stick’s shadow would almost disappear.",
          photo: photos.egypt,
          scene: { label: "Aswan", lat: 24.09, lon: 32.90, zoom: 4, time: Date.UTC(2026, 5, 21, 10) },
        },
        {
          title: "A shadow in Alexandria",
          text: "Farther north, in Alexandria, a stick still cast a shadow at noon that day. The Sun was about 7.2 degrees from overhead. That’s one fiftieth of a full circle. If the two towns were one fiftieth of the way around Earth, Eratosthenes could multiply the distance between them by 50.",
          facts: [
            ["Northward distance", "About 500 mi (800 km)"],
            ["Around Earth", "About 25,000 mi (40,000 km)"],
          ],
          prompt: "Follow the lights of the Nile north to the fan of the delta. Alexandria sits at the western edge of that fan.",
          photo: photos.nile,
          scene: { label: "Alexandria", lat: 31.2, lon: 29.92, zoom: 4, time: Date.UTC(2026, 5, 21, 10) },
        },
      ],
    },
    {
      title: "The ground moves",
      slides: [
        {
          title: "When Earth became a planet",
          text: "The English name Earth comes from a word for the ground. In Greek stories the ground itself was a goddess, Gaia. For centuries, many astronomers put a motionless Earth at the centre of the heavens. In 1543 Nicolaus Copernicus published a model in which Earth travelled around the Sun alongside the other planets.",
          prompt: "Find Earth’s highlighted orbit. Which two planets travel around the Sun inside that loop?",
          photo: moonPhotos.earthrise,
          scene: { system: true },
        },
        {
          title: "A clock in the sky",
          text: "Earth also turns once a day. A camera left pointing north for hours records stars drawing circles around a spot very close to Polaris, the North Star. That spot marks the direction of Earth’s spin axis.",
          prompt: "The stars appear to turn. How could you tell whether the ground beneath the camera was moving instead?",
          photo: learnPhotos.precession,
          scene: { lat: 74, lon: -20 },
        },
        {
          title: "Paris turns beneath a pendulum",
          text: "In 1851 Léon Foucault hung a long pendulum inside the Panthéon in Paris. As the weight swung back and forth, its path slowly changed direction across the floor. The building was turning with Earth. Foucault had made Earth’s rotation visible indoors.",
          prompt: "Press Play to watch Paris turn from sunlight into darkness. Each place crosses the boundary between day and night at a different time.",
          photo: photos.twilight,
          scene: { label: "Panthéon, Paris", lat: 48.846, lon: 2.346, time: Date.UTC(2026, 2, 20, 16), speed: 1000 },
        },
        {
          title: "Which stars are behind the Sun?",
          text: "Earth’s daily spin carries the Sun across our sky. Earth’s yearly orbit changes which stars lie behind the Sun. In this view from May, the Sun appears in Taurus. Over a year its path, called the ecliptic, crosses thirteen constellations in the band of sky we call the zodiac.",
          prompt: "The simulation hides daylight to reveal the stars. Look for the Pleiades, the cluster in the photograph, in Taurus.",
          photo: learnPhotos.zodiac,
          scene: { sky: true },
        },
      ],
    },
    {
      title: "Six months apart",
      slides: [
        {
          title: "Midnight in June",
          text: "The line from the South Pole to the North Pole tilts about 23.4 degrees away from upright as Earth orbits the Sun. In June the northern end leans towards the Sun. The Arctic gets so much daylight that in some places the Sun never sets.",
          prompt: "Trace the boundary of night towards the top of the globe. Does it reach the North Pole? Keep your eye on that spot and go to December.",
          photo: learnPhotos.seasons,
          scene: solstice(5),
        },
        {
          title: "The same view in December",
          text: "Six months later Earth is on the other side of the Sun. Its axis still points towards the same stars, so now the south leans into the sunlight. While the Arctic is dark, the Sun stays up all day at the South Pole.",
          prompt: "Go back one slide and compare the poles. The two hemispheres have opposite seasons even though they’re almost exactly the same distance from the Sun.",
          photo: photos.marble,
          scene: solstice(11),
        },
        {
          title: "An ocean with a hopeful name",
          text: "Watch how much land disappears when you turn towards the Pacific. Water covers about 71% of Earth’s surface. In 1520, after a difficult passage around South America, Ferdinand Magellan’s expedition met calm seas. Magellan gave the ocean a name that means ‘peaceful’.",
          prompt: "The Galileo spacecraft saw this side of Earth on its way to Jupiter. Look for the few patches of land near the edges of the photograph.",
          photo: photos.pacific,
          scene: { lat: -5, lon: -155, time: Date.UTC(2026, 2, 20, 22) },
        },
      ],
    },
    {
      title: "An ocean opens",
      slides: [
        {
          title: "Could the Atlantic close up?",
          text: "Now look at the Atlantic. Can you imagine fitting the bulge of Brazil into the bend in Africa’s west coast? In 1912 Alfred Wegener proposed that the continents had once been joined. Fossils of the same animals on opposite shores helped him make his case.",
          prompt: "Wegener had a problem. What could move an entire continent? Part of the answer lay under the water between them.",
          photo: photos.marble,
          scene: { lat: -5, lon: -23, time: Date.UTC(2026, 2, 20, 14) },
        },
        {
          title: "A recording in the rock",
          text: "Down the middle of the Atlantic runs a chain of underwater mountains. Molten rock rises there, cools and records the direction of Earth’s magnetic field. That field has reversed many times. Ships found matching stripes of magnetism on either side of the ridge. New ocean floor was forming and moving outwards.",
          prompt: "In Iceland the ridge rises above sea level. The orange glow in this satellite picture comes from lava near Grindavík in 2024.",
          photo: photos.ire,
          scene: { label: "Grindavík", lat: 63.84, lon: -22.43, zoom: 3.6, time: Date.UTC(2026, 5, 21, 14) },
        },
        {
          title: "Where the plates meet",
          text: "Earth’s thin crust and the top of its rocky mantle form moving slabs called plates. In Iceland two plates pull apart. In Asia two plates push together. As India presses into the rest of Asia, the crust crumples and thickens, raising the Himalayas.",
          prompt: "The ring marks Mount Everest. In the satellite image, use the long shadows to pick out the ridges between glaciers.",
          photo: photos.himalaya,
          scene: { label: "Mount Everest", lat: 27.988, lon: 86.925, zoom: 3.6, time: Date.UTC(2026, 5, 21, 6) },
        },
        {
          title: "A compass points inside Earth",
          text: "The magnetic stripes on the ocean floor preserve a signal from far below the plates. Under the mantle, liquid iron flows around a solid inner core. Moving metal carries electric currents that generate Earth’s magnetic field. That field guides charged particles towards the poles, where they can light up the air.",
          prompt: "Look at the green ribbon photographed from the space station. The light comes from gases high above the clouds.",
          photo: learnPhotos.aurora,
          view: () => ({ type: "aurora", lat: 64, lon: 19, location: "Northern Sweden", time: Date.UTC(2026, 11, 21, 23) }),
        },
      ],
    },
    {
      title: "Looking for life at home",
      slides: [
        {
          title: "Sixteen sunrises",
          text: "Astronauts aboard the International Space Station can see about sixteen sunrises in a day. In the photograph, sunlight picks out a thin layer of air above the horizon. Near the ground, about 78% of the dry air is nitrogen and 21% is oxygen. Even some of the gases in the remaining 1% matter enormously.",
          prompt: "Press Play to follow the station. One lap around Earth takes roughly 90 minutes.",
          photo: photos.night,
          view: () => ({ type: "camera", mode: "third", speed: 100 }),
        },
        {
          title: "A hole in a shield",
          text: "High in the atmosphere, a gas called ozone absorbs much of the Sun’s harmful ultraviolet light. In 1985 scientists at Halley Station reported a dramatic springtime drop in ozone over Antarctica. Measurements from the Nimbus 7 satellite showed how far the thinning extended.",
          prompt: "The dark blue patch on the map marks low ozone in October 1985. October is spring in the southern hemisphere.",
          photo: photos.ozone,
          scene: { lat: -74, lon: -15, time: Date.UTC(1985, 9, 3, 13) },
        },
        {
          title: "A test for a passing spacecraft",
          text: "In 1990 Galileo flew past Earth to pick up speed on its way to Jupiter. Carl Sagan and his colleagues tried an experiment. If they knew nothing about Earth, could Galileo’s instruments tell them that something lived here?",
          prompt: "Imagine you could measure gases, colours and radio signals from space. Which would convince you there was life below?",
          photo: photos.pacific,
          scene: { lat: -8, lon: -161, time: Date.UTC(1990, 11, 12, 23) },
        },
        {
          title: "The giveaway was on the radio",
          text: "Galileo found oxygen and methane together in the air. Those gases react with one another, so something had to keep replacing them. The spacecraft also picked up radio signals in very narrow bands of frequencies. That was an especially strong clue that someone down there had built a transmitter.",
          prompt: "Now look at Earth in the Martian twilight, photographed by the Curiosity rover. How much could you tell from that speck of light alone?",
          photo: photos.earthsky,
          scene: { system: true, time: Date.UTC(2014, 0, 31) },
        },
        {
          title: "Smaller than a pixel",
          text: "In 1990 Voyager 1 looked back from about 3.7 billion mi (6 billion km) away. Earth took up less than one pixel in the photograph we call the Pale Blue Dot. The well in Aswan, the stick in Alexandria and every place you’ve ever been fit inside that speck. Thank you for listening.",
          photo: photos.pale,
          scene: { lat: 25, lon: 31, time: Date.UTC(2026, 5, 21, 10) },
          related: { lessons: ["moon", "Mars", "seasons", "aurora"], missions: [apollo11] },
        },
      ],
    },
  ],
};
