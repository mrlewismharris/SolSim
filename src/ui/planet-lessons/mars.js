// Image credits and sources are in docs/learn/mars.md.
const photos = {
  disc: {
    src: "/learn/mars/disc.webp",
    alt: "Mars Global Surveyor recorded the dark patch of Syrtis Major just left of centre on Christmas Day 2003.",
    credit: "NASA/JPL/MSSS",
    url: "https://science.nasa.gov/photojournal/mars-on-25-december-2003/",
    position: "50% 51%",
  },
  canyon: {
    src: "/learn/mars/canyon.webp",
    alt: "A Viking mosaic shows Valles Marineris stretching across Mars in a chain of deep, parallel troughs.",
    credit: "NASA/JPL/USGS",
    url: "https://science.nasa.gov/photojournal/valles-marineris/",
    position: "50% 50%",
  },
  pole: {
    src: "/learn/mars/pole.webp",
    alt: "Dark troughs curl through the bright northern ice cap in a Mars Global Surveyor mosaic.",
    credit: "NASA/JPL-Caltech/MSSS",
    url: "https://science.nasa.gov/photojournal/northern-ice-cap-of-mars/",
    position: "50% 50%",
  },
  viking: {
    src: "/learn/mars/viking.webp",
    alt: "A pink sky above red ground strewn with rocks in Viking 1’s first colour view from Chryse Planitia.",
    credit: "NASA/JPL",
    url: "https://science.nasa.gov/photojournal/first-color-image-from-viking-lander-1/",
    position: "50% 62%",
  },
  sublimation: {
    src: "/learn/mars/sublimation.webp",
    alt: "The two insets enlarge the same corner of the trench on sols 20 and 24. The lumps in the first have disappeared in the second.",
    credit: "NASA/JPL-Caltech/UArizona/Texas A&M",
    url: "https://science.nasa.gov/photojournal/ice-on-mars-now-its-gone/",
    position: "50% 0%",
  },
  phobos: {
    src: "/learn/mars/phobos.webp",
    alt: "Stickney crater dominates the lower right of this enhanced-colour portrait of Phobos by Mars Reconnaissance Orbiter.",
    credit: "NASA/JPL-Caltech/University of Arizona",
    url: "https://science.nasa.gov/photojournal/phobos-from-5800-kilometers-color/",
    position: "50% 59%",
  },
  trench: {
    src: "/learn/mars/trench.webp",
    alt: "Small lumps lie in shadow near the lower left of the trench that Phoenix photographed on sol 20.",
    credit: "NASA/JPL-Caltech/UArizona/Texas A&M",
    url: "https://science.nasa.gov/photojournal/ice-on-mars-now-you-see-it/",
    position: "50% 80%",
  },
  pebbles: {
    src: "/learn/mars/pebbles.webp",
    alt: "Fragments of rock cemented together in the broken outcrop of Hottah, seen in Curiosity’s white-balanced image.",
    credit: "NASA/JPL-Caltech/MSSS",
    url: "https://science.nasa.gov/photojournal/remnants-of-ancient-streambed-on-mars-white-balanced-view/",
    position: "50% 59%",
  },
  gale: {
    src: "/learn/mars/gale.webp",
    alt: "Thin, flaky layers of rock above part of the Curiosity rover in Gale Crater.",
    credit: "NASA/JPL-Caltech/MSSS",
    url: "https://science.nasa.gov/photojournal/curiositys-mastcam-views-flaky-streambed-rocks/",
    position: "50% 44%",
  },
  delta: {
    src: "/learn/mars/delta.webp",
    alt: "An orbital map of Jezero’s branching delta with colours marking different minerals, including clays and carbonates.",
    credit: "NASA/JPL-Caltech/MSSS/JHU-APL",
    url: "https://science.nasa.gov/photojournal/chemical-alteration-by-water-jezero-crater-delta/",
    position: "50% 49%",
  },
  cliff: {
    src: "/learn/mars/cliff.webp",
    alt: "A dark, flat-topped remnant of the delta seen from Perseverance’s landing site in Jezero Crater.",
    credit: "NASA/JPL-Caltech/ASU/MSSS",
    url: "https://science.nasa.gov/photojournal/perseverance-view-of-the-delta-in-jezero-crater/",
    position: "50% 40%",
  },
  selfie: {
    src: "/learn/mars/selfie.webp",
    alt: "Perseverance on the right and its small helicopter Ingenuity to the left, on the floor of Jezero Crater.",
    credit: "NASA/JPL-Caltech/MSSS",
    url: "https://science.nasa.gov/photojournal/perseverances-selfie-with-ingenuity/",
    position: "50% 49%",
  },
  twilight: {
    src: "/learn/mars/twilight.webp",
    alt: "A blue glow above the horizon in Spirit’s enhanced-colour view of twilight in Gusev Crater.",
    credit: "NASA/JPL/Texas A&M/Cornell",
    url: "https://science.nasa.gov/photojournal/twilight-at-gusev/",
    position: "50% 70%",
  },
  opposition: {
    src: "/learn/mars/opposition.webp",
    alt: "Three views from the Hubble Space Telescope show different faces of Mars in February 1995.",
    credit: "JPL/NASA/STScI",
    url: "https://science.nasa.gov/photojournal/mars-at-opposition/",
    position: "50% 38%",
  },
};

const phoenix = { lat: 68.22, lon: 234.25, time: Date.UTC(2025, 3, 10, 15), zoom: 1.65, label: "Phoenix landing site" };
const gale = { lat: -4.59, lon: 137.44, time: Date.UTC(2025, 3, 11, 0), zoom: 1.65, label: "Gale Crater" };
const jezero = { lat: 18.44, lon: 77.45, time: Date.UTC(2025, 3, 11, 4), zoom: 1.65, label: "Jezero Crater" };

export default {
  intro: "Could you recognise a river if all the water had gone? Dig with Phoenix, examine a pebble with Curiosity and follow an ancient river into a lake on Mars.",
  cover: photos.disc,
  chapters: [
    {
      title: "A day on Mars",
      slides: [
        {
          title: "Where would you look for water?",
          text: "Imagine setting off on foot across this stony plain. There’s no rain in sight. Under your boots are a solid crust, a mantle of hot rock and, far below, a metal-rich core. Somewhere on this cold, dusty planet we’re going to find a riverbed.",
          facts: [
            ["Mean diameter", "4,213 mi (6,780 km)"],
            ["Mean Sun distance", "142 million mi (228 million km)"],
            ["From Earth, 13 Mar 2027", "68 million mi (109 million km)"],
            ["Median surface temperature", "−65 °C (−85 °F)"],
          ],
          photo: photos.viking,
        },
        {
          title: "An extra forty minutes",
          text: "A day from noon to noon on Mars is called a sol. It lasts about 24 hours and 40 minutes. Some rover teams on Earth keep Mars time. Start work at nine on Monday morning and by Thursday you’ll be starting at nearly eleven.",
          prompt: "If you kept Mars time for a fortnight, would you still be getting up in daylight?",
          scene: { lat: -7, yaw: -22, zoom: 1.1 },
          photo: photos.selfie,
        },
        {
          title: "Winter falls out of the air",
          text: "Mars tilts much as Earth does, so it has familiar seasons. They stretch across a year of 687 Earth days. At the winter pole it gets cold enough for carbon dioxide, the main gas in the thin air, to freeze onto the ground.",
          prompt: "Look for the dark spirals in the photograph. These are troughs cut into the northern ice cap.",
          scene: { lat: 86, lon: 0, time: Date.UTC(2025, 3, 11, 8), zoom: 1.65, label: "North polar cap" },
          photo: photos.pole,
        },
      ],
    },
    {
      title: "Reading a red light",
      slides: [
        {
          title: "The red one",
          text: "Ancient Egyptians called the planet Her Desher, the red one. The Romans saw the colour of blood and named it for Mars, their god of war. The colour comes from iron minerals in the dust reacting with oxygen, much as an old nail rusts.",
          scene: { lat: -21, yaw: 3 },
          photo: photos.disc,
        },
        {
          title: "A visitor in Leo",
          text: "In this view from Flagstaff, look for an orange point among the stars of Leo, the Lion. You can see Mars with the naked eye. Traditional Western astrology pairs Mars with Aries and Scorpio. Those associations stay the same as the planet moves through different constellations of the zodiac.",
          prompt: "Sketch a triangle between Mars and two nearby stars. Try drawing it again a week later.",
          scene: { sky: true },
          photo: photos.opposition,
        },
        {
          title: "An orbit that refused to fit",
          text: "As Earth overtakes Mars, the red planet seems to double back against the stars. Tycho Brahe measured its position with extraordinary care. Johannes Kepler spent years trying to fit those measurements to a circle. An ellipse finally worked, with the Sun a little off centre.",
          prompt: "Kepler’s insight applies to every planet that orbits the Sun.",
          scene: { system: true },
          photo: photos.disc,
        },
        {
          title: "Canals across a desert?",
          text: "In 1877 Giovanni Schiaparelli drew lines he called canali, Italian for channels. Percival Lowell thought a civilisation had dug canals across Mars. The markings seemed convincing through a telescope, yet spacecraft found no such network. What would count as good evidence for flowing water?",
          prompt: "Compare the dark patches in Hubble’s three views. Imagine trying to draw their edges through a much smaller telescope.",
          scene: { lat: -13, yaw: -15, zoom: 1.2 },
          photo: photos.opposition,
        },
      ],
    },
    {
      title: "Where to dig",
      slides: [
        {
          title: "A tempting wrong turn",
          text: "Mariner 9 reached Mars in 1971. The immense canyon system named in its honour, Valles Marineris, runs for about 2,500 miles (4,000 km). A river might seem an obvious explanation. In fact, much of this chasm opened as the crust stretched and split.",
          scene: { lat: -13.74, lon: 300.8, time: Date.UTC(2025, 3, 10, 12), zoom: 1.65, label: "Valles Marineris" },
          photo: photos.canyon,
        },
        {
          title: "The Golden Plain",
          text: "On 20 July 1976, Viking 1 landed in Chryse Planitia, the Golden Plain. Here’s the first colour picture it sent back, taken the following day. We can see loose rocks and reddish soil for quite a distance. How could we find out what lies just beneath them?",
          scene: { lat: 22.27, lon: 312.05, time: Date.UTC(2025, 3, 10, 12), zoom: 1.65, label: "Viking 1 · Chryse Planitia" },
          photo: photos.viking,
        },
        {
          title: "Looking through soil from orbit",
          text: "From orbit, Mars Odyssey counted tiny particles called neutrons escaping from the ground. Hydrogen slows neutrons down, so the spacecraft could map patches rich in hydrogen. Water contains hydrogen. Close to the poles, scientists suspected there was ice just a short dig below the surface.",
          prompt: "A map like this can suggest where to send a lander. What could the lander do to test the idea?",
          scene: { body: "Mars Odyssey" },
          photo: photos.pole,
        },
        {
          title: "Take a good look at this trench",
          text: "In 2008 the Phoenix lander dug into the far northern plains with a scoop. The team nicknamed this little trench Dodo-Goldilocks. A few pale lumps turned up near the bottom. Salt can look white too, so the team kept watching.",
          prompt: "Look into the shadow at the lower left of the trench. We’ll take a closer look at that corner in the next picture.",
          scene: phoenix,
          photo: photos.trench,
        },
        {
          title: "Four sols later",
          text: "Compare the two close-ups. The little lumps on the left have disappeared from the picture on the right. Salt would have stayed put. Exposed to the thin Martian air, water ice can turn straight into vapour. That’s called sublimation. Did that water ever flow? Let’s head closer to the equator.",
          scene: phoenix,
          photo: photos.sublimation,
        },
      ],
    },
    {
      title: "Follow the river",
      slides: [
        {
          title: "A broken pavement in Gale Crater",
          text: "In 2012 Curiosity landed in Gale Crater and came across what looked like a broken pavement. The team named it Hottah after a lake in Canada. Look closely at the broken edge. The rock is full of smaller stones cemented together.",
          prompt: "What would wear down their sharp corners? The largest pieces are too heavy for the wind to carry.",
          scene: gale,
          photo: photos.pebbles,
        },
        {
          title: "How water rounds a pebble",
          text: "Water can roll pebbles along a streambed, knocking them against one another until their edges round off. The size and shape of the gravel at Hottah tell us a stream once flowed here. Elsewhere in Gale, Curiosity found the fine layers of sediment left in ancient lakes.",
          prompt: "These thin flakes may have formed in a stream or a small pond. Imagine how gently the last grains settled.",
          scene: gale,
          photo: photos.gale,
        },
        {
          title: "A river seen from above",
          text: "At another crater, Mars Reconnaissance Orbiter picked out a fan of branching channels. When a river reaches a lake, the water slows and drops some of its load. Sand and mud build out into a delta. Here those deposits contain clays and carbonates.",
          prompt: "The colours in this orbital picture map minerals. Trace a branch from the narrow end of the fan towards the open basin.",
          scene: { body: "Mars Reconnaissance Orbiter" },
          photo: photos.delta,
        },
        {
          title: "A lake called Jezero",
          text: "Jezero Crater takes its name from a town in Bosnia and Herzegovina. In several Slavic languages, jezero means lake. Perseverance landed here in February 2021. From ground level a surviving piece of that great fan looks like a flat-topped hill.",
          prompt: "Find the dark ledge in the photograph. It once formed part of a much larger delta.",
          scene: jezero,
          photo: photos.cliff,
        },
        {
          title: "The smallest member of the team",
          text: "Look just to the left of Perseverance in this selfie. On 19 April 2021, little Ingenuity made the first powered, controlled flight on another planet. It went on to scout routes for the rover and completed 72 flights in all.",
          scene: jezero,
          photo: photos.selfie,
        },
      ],
    },
    {
      title: "Evening on Mars",
      slides: [
        {
          title: "Two moons overhead",
          text: "Asaph Hall discovered the two little moons of Mars in 1877. He named them Phobos and Deimos after the sons of Ares, the Greek god of war. Here’s Phobos, the bigger moon. The great hollow near the lower right of the photograph is Stickney crater.",
          scene: { body: "Phobos" },
          photo: photos.phobos,
        },
        {
          title: "A blue glow at dusk",
          text: "In Gusev Crater the rover Spirit stayed awake after sunset to take this picture. Fine dust scatters blue light close to the direction of the Sun. Even after the Sun has slipped below the horizon, a blue glow tells you where it went down.",
          scene: { lat: -14.57, lon: 175.48, time: Date.UTC(2025, 3, 10, 20), zoom: 1.65, label: "Spirit · Gusev Crater" },
          photo: photos.twilight,
        },
        {
          title: "A pocketful of evidence",
          text: "Thanks for exploring Mars with me. A few pieces of ice vanished and a handful of pebbles kept the shape of a stream. Next time you walk by a river, look down. Would you recognise the riverbed if the water disappeared?",
          prompt: "Compare the rivers and glaciers of Earth, or explore the spacecraft that mapped Mars from above.",
          photo: photos.pebbles,
          related: { lessons: ["Earth", "seasons"], spacecraft: ["Mars Odyssey", "Mars Reconnaissance Orbiter", "MAVEN"] },
        },
      ],
    },
  ],
};
