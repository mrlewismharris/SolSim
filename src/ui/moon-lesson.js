import { apollo11, events as apollo } from "../spacecraft/apollo-events.mjs";
import { griffin1, events as griffin } from "../spacecraft/griffin-events.mjs";
import { astronomicalEvents } from "./astronomical-events.mjs";
import { lunarView } from "./lunar-view.js";
import { moonPhotos } from "./moon-photos.js";
import { learnPhotos } from "./learn-photos.js";

// The two readings share photographs and camera cues. Each has its own narration and notes.
// In ground view the clock shows the observing night, not the landing date.
const quarter = { time: Date.UTC(2026, 0, 26, 19) };
const crescent = { time: Date.UTC(2026, 0, 23, 18) };
const chapters = [
  {
    title: "Moon basics",
    guideTitle: "Where to stay",
    slides: [
      {
        documentary: {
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
        },
        hitchhiker: {
          title: "A quiet night on the Moon",
          text: [
            "For anyone wishing to get away from the noise of modern civilisation, the Moon offers nearly fifteen million square miles of absolute silence, except inside your helmet, where you can hear yourself breathing, an electric fan going round and a man in Texas asking if you can hear him.",
            "Our correspondent took a room on the Moon for the night and was delighted to discover that a lunar night lasts a fortnight. The management, who’d known this for some considerable time, had let him have the room for practically nothing and were charging him by the hour for the air.",
          ].join("\n\n"),
          promptBeforePhoto: true,
          prompt: [
            "The journey to have a family picnic on the Moon takes about three days each way because the Moon is 238,855 mi (384,400 km) from Earth (give or take 13,000 miles either side due to the elliptical orbit). Once you arrive, the Moon is 2,159 mi (3,475 km) across. You pick the best spot for your picnic blanket, but somehow still end up sitting next to your weird Uncle Jim.",
            "At the equator the Sun, 93 million mi (150 million km) away, can heat the ground to 121 °C (250 °F) by day. At night the temperature can fall to −133 °C (−208 °F). Somewhere in between there’s a perfectly lovely moment for a picnic, generally spent trying to get the little red strip of cellophane off the pork pie.",
          ].join("\n\n"),
        },
        photo: moonPhotos.earthrise,
      },
      {
        documentary: {
          title: "Before and after a single step",
          text: "Seven months later, down on that grey surface, Buzz Aldrin picked out a patch of ground nobody had trodden on. He photographed it, put his foot down, lifted it and took another picture. Even with Aldrin weighing just a sixth of what he weighed on Earth, the dust had picked up every ridge on the sole of his boot.",
          prompt: "Aldrin made the print for a soil experiment. Countless impacts have ground the surface rock into a loose layer called regolith.",
        },
        hitchhiker: {
          title: "The weight of a suitcase",
          text: "On his way up to the room our correspondent found he could lift, with one hand, a suitcase which had previously required the combined efforts of a porter and a man who’d stopped to see what the porter was swearing at. He swung it gaily over his shoulder. The distinction between weight, of which the suitcase had lost five sixths, and mass, of which it had lost absolutely none, was explained to him later by his dentist.",
          prompt: "The Moon consists of a small iron-rich core, a rocky mantle and crust, and a layer of fine dust called regolith which, given half a chance, will come indoors and distribute itself more evenly.",
        },
        photo: moonPhotos.surface,
        sky: crescent,
      },
      {
        documentary: {
          title: "A fortnight of daylight",
          text: "There’s no wind on the Moon to soften the edges of that footprint. There’s barely any air to carry heat from one place to another. At the equator, after a fortnight of sunshine, the ground is hot enough to boil a kettle back home. Then comes a fortnight of bitter cold.",
          prompt: "The Moon turns once in 27.3 days. As Earth and the Moon travel round the Sun, the Moon has to turn a little further to face the Sun again. Sunrise to sunrise takes 29½ days.",
        },
        hitchhiker: {
          title: "A slight delay in publication",
          text: "At the lunar equator it takes the Sun very nearly a fortnight to get from one side of the sky to the other, after which it goes away for a further fortnight. On the eleventh day of his visit our correspondent received a cable from his editor asking what the hell he meant by “later this afternoon”.",
          prompt: "With 29½ Earth days between sunrises, it’s advisable to find out just how early in the morning a fellow means to get up before accepting an invitation to stay the night.",
        },
        photo: moonPhotos.phases,
        sky: quarter,
      },
    ],
  },
  {
    title: "Names, stories and calendars",
    guideTitle: "Local information",
    slides: [
      {
        documentary: {
          title: "Luna and Selene",
          text: "There’s a Roman goddess tucked away in the word ‘lunar’. The Romans called her Luna, just as they did the Moon itself. The Greeks called her Selene. And if you’d made a map like this one, with all the craters carefully marked in, you could have called yourself a selenographer.",
          prompt: "The art of mapping the Moon is called selenography. This map dates from 1651.",
        },
        hitchhiker: {
          title: "The definite article",
          text: "His report, when it came, began with the observation that the Moon was a moon, for which he was paid at the usual rate of so much a word. He went on to explain that the ancient Greeks and Romans had named the Moon and a goddess in one go, the Greeks calling her Selene and the Romans Luna. The English, by a lucky accident of geography, had got away with calling it the Moon.",
          prompt: "The lucky accident is that the Earth has only one natural satellite. A letter addressed to “The Moon, Saturn” is liable to be delivered by an extremely old postman.",
        },
        photo: moonPhotos.map,
      },
      {
        documentary: {
          title: "A name for each night",
          text: "In te reo Māori, one word, marama, can mean both the Moon and a month. And in a traditional Māori calendar, each night of the month has a name of its own. So the name tells you roughly how much moonlight you can expect. It might also tell you whether it’s worth going fishing.",
          prompt: "Māori communities use local calendars called maramataka to guide fishing and planting. In many Muslim communities, the first sighting of a crescent marks a new month.",
        },
        hitchhiker: {
          title: "A question of dates",
          text: "In te reo Māori, marama can mean either the Moon or a month, an arrangement which will commend itself to anyone who’s ever attempted to explain to a visitor from another planet how long February is. The explanation usually goes quite well until the visitor, who’s been following it with the closest attention, asks which February.",
          prompt: "A Māori lunar calendar, or maramataka, can suggest a promising night for fishing, though there’s always the risk that the fish have been consulting the same calendar.",
        },
        photo: moonPhotos.calendar,
        sky: crescent,
      },
      {
        documentary: {
          title: "The rabbit in the Moon",
          text: "Once you’ve spotted the rabbit in the Moon, it’s quite hard to get the man’s face back. The same dark patches on the full Moon do very nicely for both. In one Chinese story, the Jade Rabbit is up there pounding the ingredients for an elixir of life for the goddess Chang’e.",
          prompt: "Two of the dark plains form the rabbit’s ears. In Japanese folklore the rabbit pounds rice to make mochi. This print dates from 1819.",
        },
        hitchhiker: {
          title: "The occupant",
          text: "There’s a splendid view of a rabbit on the Moon once somebody’s pointed out which of the dark bits are the ears. In both China and Japan he’s been seen pounding away at something in a mortar. According to one Chinese story he’s preparing the elixir of life for the goddess Chang’e, whereas in Japan, where the question of what to have for tea has also arisen, he’s making rice cakes.",
          prompt: "The rabbit in this Japanese print of 1819 owes a good deal of his apparent size to being in the foreground, a point rather glossed over in the prospectus of the Lunar Carrot Company.",
        },
        photo: moonPhotos.rabbit,
      },
      {
        documentary: {
          title: "News from New York",
          text: "In August 1835, a New York newspaper called The Sun announced that the Moon was inhabited by people with wings. An eminent astronomer, John Herschel, had apparently seen them through his new telescope in South Africa. Herschel was in South Africa all right. The paper had made up the winged people.",
          prompt: "An artist illustrated the newspaper hoax with a waterfall and a gathering of winged figures.",
        },
        hitchhiker: {
          title: "News of the inhabitants",
          text: "In August 1835 a New York newspaper called The Sun invented a race of winged people living on the Moon and very generously gave the credit for discovering them to the astronomer Sir John Herschel. News of the discovery travelled all the way from New York to the Cape of Good Hope before it had travelled the much shorter distance from the eyepiece of Sir John’s telescope to Sir John.",
          prompt: "According to one account, the man who showed Herschel a copy of the hoax was in South Africa buying animals for a menagerie and must have been frightfully disappointed.",
        },
        photo: moonPhotos.hoax,
        sky: quarter,
      },
      {
        documentary: {
          title: "A trip to the pictures",
          text: "As for the Man in the Moon, by 1902 he’d got a part in a film. In A Trip to the Moon, Georges Méliès packs a party of astronomers into a capsule and fires them out of an enormous cannon. The man’s face fills the screen just as the capsule lands slap in his eye.",
          prompt: "Two dark plains, the Sea of Rains and the Sea of Serenity, can look like a pair of eyes.",
        },
        hitchhiker: {
          title: "A view of the visitors",
          text: "As to what an inhabitant of the Moon might reasonably expect to see if he looked in our direction, the French film-maker Georges Méliès settled the matter in 1902. In A Trip to the Moon he put six astronomers into a large projectile, fired it out of a gun and photographed the expression on the face of the Man in the Moon as it caught him in the eye.",
          prompt: "The Sea of Rains and the Sea of Serenity do very well for eyes, though only the former gives any indication of what it’s like to have six astronomers in one.",
        },
        photo: moonPhotos.melies,
      },
    ],
  },
  {
    title: "Among the stars",
    guideTitle: "Onward connections",
    slides: [
      {
        documentary: {
          title: "An evening in Taurus",
          text: "Back here in Greenwich, it’s the evening of the twenty-seventh of January, 2026. That little knot of stars by the Moon is the Pleiades, in Taurus. Taurus is one of the constellations of the zodiac, the strip of sky where we see the Sun, Moon and planets go by. It’s worth remembering where those stars are.",
          prompt: "Western astrologers divide the zodiac into twelve signs. They associate your Moon sign, the Moon’s position at birth, with your emotions. The Moon rules Cancer in that tradition.",
        },
        hitchhiker: {
          title: "The time and place of birth",
          text: "It’s quite possible to meet a man on Earth who can tell you to within a fraction of a degree where the Moon was at ten past four on the morning he was born. The sign of the zodiac it was passing through is his Moon sign and, according to Western astrology, throws a good deal of light on why he’s so difficult to live with. For anyone being born this evening, the twenty-seventh of January, 2026, the Moon’s over there by the Pleiades in Taurus.",
          prompt: "The Moon itself gets through all twelve signs of the zodiac in under a month and has yet to be asked how it feels about any of them.",
        },
        photo: learnPhotos.zodiac,
        sky: { time: Date.UTC(2026, 0, 27, 20), field: 16 },
      },
      {
        documentary: {
          title: "Three nights later",
          text: "It’s Friday now, just three nights later. The Pleiades are still there in Taurus, but the Moon’s gone on into Gemini. That bright point close by is Jupiter. They look almost within touching distance. Light from the Moon has taken just over a second to reach us. Jupiter’s light has been on its way for well over half an hour.",
          prompt: "The Moon moves about 13° east each day against the stars. Its orbit tilts only 5° to Earth’s orbital plane, so it often appears near a planet. Voyager 1 caught Io and Europa against Jupiter’s clouds.",
        },
        hitchhiker: {
          title: "On the way to Jupiter",
          text: "Three evenings later the Moon has got as far as Gemini, where it appears to be within easy reach of Jupiter. Before getting out here for Jupiter, bear in mind that to a man sitting in a car on the cliffs of Dover, a fly on the windscreen may appear to be well on its way to France.",
          prompt: "Io and Europa, the two moons in Voyager’s photograph, are better placed to offer a connecting service since they actually go round Jupiter.",
        },
        photo: learnPhotos.assist,
        sky: { time: Date.UTC(2026, 0, 30, 22), field: 16 },
      },
    ],
  },
  {
    title: "Reading the lunar map",
    guideTitle: "A gazetteer of the Moon",
    slides: [
      {
        documentary: {
          title: "Sunrise on a mountain",
          text: "Now I’d like to take you right up to the line between day and night on the Moon. In 1609 Galileo spotted pinpricks of light on the dark side of that line. As he watched, they grew and joined the sunlit ground. He was watching the Sun come up on the mountaintops while the valleys were still in shadow.",
          prompt: "Thomas Harriot made the earliest surviving telescopic sketch of the Moon in 1609. The uneven line in Galileo’s drawing and the photograph is called the terminator.",
        },
        hitchhiker: {
          title: "An outbreak of mountains",
          text: "For centuries there were philosophers prepared to argue that the Moon was perfectly smooth, and in 1609 Galileo had the extreme bad manners to look. Through his telescope he saw bright specks out in the dark which gradually joined up with the sunlit part of the Moon. The Sun was coming up on the mountaintops while the valleys were still in shadow.",
          prompt: "The boundary between day and night is called the terminator, an unnecessarily alarming name for something you can hold up till eleven with a pair of lined curtains.",
        },
        photo: moonPhotos.telescope,
        sky: quarter,
      },
      {
        documentary: {
          title: "The Sea of Tranquillity",
          text: "By 1651, two Italian Jesuits had put names to much of this landscape. Francesco Grimaldi drew the map. Giovanni Riccioli gave the dark plains names that read like a weather forecast. There’s a Sea of Clouds, an Ocean of Storms and, over here, the Sea of Tranquillity.",
          prompt: "Mare Tranquillitatis on Riccioli’s 1651 map. The dark plain looked like water from Earth. Lava flooded an ancient impact basin here and cooled into a rock called basalt.",
        },
        hitchhiker: {
          title: "Seafront accommodation",
          text: "The Sea of Tranquillity is particularly recommended to the sort of person who, having paid a great deal extra for a room overlooking the sea, lies awake all night wondering whether it would be possible to have the damned thing switched off. Here a flood of lava cooled into a broad plain of dark basalt, and the sea has been off for several thousand million years.",
          prompt: "The Sea of Clouds and the Ocean of Storms, also marked on this map, offer a complete change of scenery without the slightest alteration in the weather.",
        },
        photo: moonPhotos.map,
        sky: { label: "Mare Tranquillitatis", lat: 8.35, lon: 30.83, zoom: 1.65 },
      },
      {
        documentary: {
          title: "A crater for Copernicus",
          text: "For the craters, Riccioli chose the names of astronomers. Now, he was quite convinced that the Earth stood still. Copernicus had argued that it went round the Sun. I rather like the fact that Riccioli gave one of the most conspicuous craters on the entire Moon to the man he disagreed with.",
          prompt: "Copernicus measures about 60 mi (96 km) across. Lunar Orbiter 2 caught the sunlight on the great steps in the crater walls.",
        },
        hitchhiker: {
          title: "Where to put Copernicus",
          text: "When Giovanni Riccioli published his lunar map in 1651 he was quite satisfied that the Earth stood still. Nicolaus Copernicus had suggested that it went round the Sun, a suggestion to which Riccioli devoted a formidable amount of time, thought and paper before putting Copernicus in a hole in the Moon.",
          prompt: "In fairness to Riccioli it’s a magnificent hole, 60 mi (96 km) across, with the sort of terraced seating that makes you wish somebody would put something on in the middle.",
        },
        photo: moonPhotos.copernicus,
        sky: { label: "Copernicus", lat: 9.62, lon: -20.08, diameter: 96, zoom: 3.2 },
      },
      {
        documentary: {
          title: "The rays of Tycho",
          text: "Another astronomer, Tycho Brahe, got the crater down here in the south. At full Moon it’s one of the easiest to find, thanks to those great white streaks radiating out from it. They’re trails of rock and dust thrown up by the impact that made the crater.",
          prompt: "In 1651 Riccioli named Tycho for the astronomer who charted the stars by eye. The International Astronomical Union adopted Tycho, Copernicus and Mare Tranquillitatis in 1935.",
        },
        hitchhiker: {
          title: "The extent of the damage",
          text: "Further south is the crater of Tycho, which is well worth visiting if only to get some idea of how widely distributed a place can be as a result of being hit very hard indeed. A good deal of what used to be here is now arranged in long pale streaks across other people’s craters.",
          prompt: "By the time Riccioli put the Danish astronomer Tycho Brahe’s name to the damage in 1651, Brahe had been dead for fifty years and had an excellent alibi.",
        },
        photo: moonPhotos.tycho,
        sky: { label: "Tycho", lat: -43.30, lon: -11.22, diameter: 85, zoom: 2.35 },
      },
    ],
  },
  {
    title: "Discoveries by moonlight",
    guideTitle: "Services to the Earth",
    slides: [
      {
        documentary: {
          title: "Round the far side",
          text: "Until 1959, the far side of the Moon was a blank on the map. The Moon turns once on its axis in exactly the time it takes to go round us, so we see much the same face night after night. To photograph the far side, the Soviet spacecraft Luna 3 went round the back, taking its own little darkroom with it.",
          prompt: "Luna 3 developed the film on board and radioed the first pictures home. This modern view shows the far side in daylight at new Moon. It has far fewer dark plains.",
        },
        hitchhiker: {
          title: "Instructions for a small experiment",
          text: "To see why the Moon keeps the same face towards the Earth, sit a friend in a swivel chair, ask him to watch you and walk round him facing inwards. By the time you’ve been round once you’ll have turned round once, which is exactly what the Moon does every twenty-seven days or so. Your friend, anxious to see what you’re up to, will probably have turned round too, which is why we should have specified an ordinary chair.",
          prompt: "In 1959 the Soviet spacecraft Luna 3 took the first pictures of the far side and developed them in its own darkroom, thereby saving itself a second trip to pick up the prints.",
        },
        photo: moonPhotos.farSide,
        view: () => ({ type: "camera", body: "Moon", time: Date.UTC(2026, 0, 18, 20), yaw: 0, pitch: 0 }),
      },
      {
        documentary: {
          title: "A piece of the early Moon",
          text: "This little white rock came back with Apollo 15. It’s a piece of the Moon’s early crust. There’s a remarkable family resemblance between the rocks the astronauts collected and the ones under our feet. Most scientists think another world collided with the young Earth. Out of the wreckage in orbit, the Moon gradually took shape.",
          prompt: "Earth and Moon rocks have almost exactly the same mix of heavy and light oxygen atoms, or isotopes. The white sample is Apollo 15’s Genesis Rock.",
        },
        hitchhiker: {
          title: "The return of a small stone",
          text: "The white stone in this photograph is a bit of the Moon which the crew of Apollo 15 brought back to the Earth. Whether they were actually bringing it back, in the sense in which you bring back a borrowed lawnmower, is an interesting question. When scientists examined the oxygen in the rocks they found almost exactly the same mixture of heavy and light oxygen atoms as they’d have found in the garden.",
          prompt: "Most scientists think the Moon grew out of debris from a collision with the young Earth, a collision of sufficient violence to make the subsequent exchange of names and addresses quite out of the question.",
        },
        photo: moonPhotos.rock,
        sky: { time: Date.UTC(2026, 0, 29, 21) },
      },
      {
        documentary: {
          title: "A few minutes without the Sun",
          text: "For a few minutes on the twenty-ninth of May, 1919, the Moon did astronomers a very good turn. It blocked out the Sun so they could photograph the stars right beside it. Compared with pictures of the same stars taken at night, their positions had shifted slightly. The Sun’s gravity had bent the starlight, just as Einstein had predicted.",
          prompt: "Two expeditions observed the 1919 eclipse, one in Brazil and one on the island of Príncipe. The photograph shows the Sun’s outer atmosphere during a total eclipse in 2024.",
        },
        hitchhiker: {
          title: "A favour for Albert Einstein",
          text: "On the twenty-ninth of May, 1919, the Moon very obligingly got in the way of the Sun just as two parties of astronomers, one in Brazil and the other on the island of Príncipe, were trying to photograph the stars immediately beside it. Compared with photographs taken at night, the stars were slightly out of place, to the enormous satisfaction of Albert Einstein, who’d worked out how far the Sun’s gravity ought to bend their light.",
          prompt: "The photograph here is of the eclipse of 2024, the Sun having consented to a number of further sittings in the meantime.",
        },
        photo: learnPhotos.eclipse,
        view: () => astronomicalEvents(1919, 5).find(event => event.type === "eclipse" && event.target === "Sun"),
      },
      {
        documentary: {
          title: "An eclipse on an ox bone",
          text: "In China, a much older record of eclipses survives on the shoulder blades of oxen. Five inscriptions tell us when the Sun went dark over the city of Anyang. Wind the clock back three thousand years at the rate the Earth turns today and the Moon’s shadow misses Anyang by thousands of miles. The Earth was spinning a little faster then.",
          prompt: "Those five solar eclipses helped us work out how much shorter a day used to be. The bone pictured here records a lunar eclipse, when Earth’s shadow fell on the Moon.",
        },
        hitchhiker: {
          title: "The whereabouts of Anyang",
          text: "There’s a rather nice way of finding out how fast the Earth was turning three thousand years ago, provided somebody made a note of an eclipse at the time. In the Chinese city of Anyang somebody did, on the shoulder blade of an ox. Wind the Earth backwards at its present speed and you get the eclipse all right, but you’re left with the awkward job of moving Anyang several thousand miles.",
          prompt: "Five solar eclipses helped establish that the Earth used to spin a little faster. This particular bone records a lunar eclipse, a distinction of some interest to astronomers and very little to the ox.",
        },
        photo: moonPhotos.bone,
      },
      {
        documentary: {
          title: "Timing the journey home",
          text: "It’s largely the drag of the tides that’s slowing the Earth down. And as the Earth slows, the Moon edges further away. We can measure that from here. A flash of laser light takes about two and a half seconds to reach a reflector on the Moon and come back. Each year the journey gets about a finger’s length longer.",
          prompt: "As tides slow Earth’s spin, the one-way distance to the Moon grows by about 3.8 cm (1.5 in) a year. Apollo 14’s crew set up this reflector in 1971.",
        },
        hitchhiker: {
          title: "A small discrepancy in the mileage",
          text: "Now one of the things that’s been slowing the Earth down is the drag of the tides raised by the Moon, which in the process has been edging quietly away. You can check up on it by bouncing a flash of laser light off one of the reflectors the astronauts left there. The round trip takes about two and a half seconds and is getting longer.",
          prompt: "Our correspondent, who travels on expenses, has asked whether the extra 3.8 cm (1.5 in) a year can be backdated to the formation of the Moon.",
        },
        photo: moonPhotos.laser,
      },
    ],
  },
  {
    title: "Landing sites",
    guideTitle: "Previous visitors",
    slides: [
      {
        documentary: {
          title: "Apollo 11 · Tranquility Base",
          text: "On the morning of the Apollo 11 landing, Mission Control in Houston had a small favour to ask. Would the crew keep an eye out for the Chinese Moon goddess Chang’e and her rabbit? A few hours later, Neil Armstrong and Buzz Aldrin brought Eagle down here, in the Sea of Tranquillity. Michael Collins was still circling overhead.",
          prompt: "The ring marks Tranquility Base, where humans first landed on the Moon on 20 July 1969. Eagle is too small to see from Earth. Next takes you down to the surface.",
        },
        hitchhiker: {
          title: "Apollo 11 · Concerning the rabbit",
          text: "On the day Neil Armstrong and Buzz Aldrin landed in the Sea of Tranquillity, Mission Control in Houston asked the crew of Apollo 11 to keep an eye out for Chang’e and her rabbit. Houston was able to specify that the rabbit would be standing on his hind legs in the shade of a cinnamon tree, but regretted that the information available didn’t extend to his name.",
          prompt: "The ring marks Tranquility Base, where Armstrong and Aldrin landed on 20 July 1969. Michael Collins went round the Moon in Columbia while the other two covered a much smaller area on foot.",
        },
        photo: moonPhotos.eagle,
        sky: { label: "Apollo 11", lat: 0.67416, lon: 23.47314 },
      },
      {
        documentary: {
          title: "Footsteps beside Eagle",
          text: "It’s early the following morning back in Britain. Down here beside Eagle, Armstrong and Aldrin have set out a panel to reflect laser light and a seismometer to pick up moonquakes. Almost straight away, scientists back on Earth could follow the movements of the two men. The instrument was picking up their footsteps.",
          prompt: "Apollo 11’s first moonwalk, 21 July 1969, 04:40 UTC. Drag to turn around in the reconstruction. The photograph shows Aldrin coming down the ladder earlier that morning.",
        },
        hitchhiker: {
          title: "Apollo 11 · A disturbance underfoot",
          text: "With their radios switched off, Armstrong and Aldrin could have stood shouting at one another all afternoon without making themselves heard, owing to an almost total absence of anything to shout through. Yet when they went for a walk their footsteps registered on the seismometer and were duly reported to a group of scientists back on Earth who’d been hoping for a moonquake.",
          prompt: "Buzz Aldrin had the advantage, as the second man down the ladder, of finding a photographer already in attendance.",
        },
        photo: moonPhotos.apollo11,
        view: () => ({ type: "camera", mission: apollo11, time: apollo11.start + apollo.data * 1000, yaw: 90, pitch: 20 }),
      },
      {
        documentary: {
          title: "Apollo 15 · A drive to Spur Crater",
          text: "Two years later, on the slopes of the lunar Apennines, David Scott and James Irwin went out for a drive. They’d brought a little electric car with them on Apollo 15. At one stop, by a crater called Spur, they spotted a white rock perched on another rock. It was the piece of ancient lunar crust we saw earlier.",
          prompt: "Scott and Irwin landed near Hadley Rille on 30 July 1971. They drove 17.5 mi (28.2 km) in three trips, collecting samples including the Genesis Rock.",
        },
        hitchhiker: {
          title: "Apollo 15 · A Sunday excursion",
          text: "The first people to take a car to the Moon were David Scott and James Irwin, who on Sunday the first of August, 1971, drove up into the lunar Apennines to look at a stone. It was the white one we mentioned earlier. They brought the stone back to Earth and left the car on the Moon, which gives you some idea of how interesting the stone was.",
          prompt: "Several readers have enquired about the price of a second-hand lunar rover with only 17.5 mi (28.2 km) on the clock, without saying where they want it delivered.",
        },
        photo: moonPhotos.apollo15,
        sky: { label: "Apollo 15", lat: 26.13239, lon: 3.63330, zoom: 3 },
      },
      {
        documentary: {
          title: "Apollo 17 · A flash of orange",
          text: "In December 1972, the geologist Harrison Schmitt noticed something odd where he’d scuffed the ground with his boot. Underneath the grey dust, the soil was orange. Gene Cernan slid up his gold sun visor to check the colour. Still orange. Back in the laboratory, the soil turned out to be full of tiny beads of volcanic glass.",
          prompt: "Apollo 17 landed in Taurus–Littrow on 11 December 1972. Schmitt found the orange soil at Shorty crater. The photograph shows him at another stop in the valley.",
        },
        hitchhiker: {
          title: "Apollo 17 · The colour of the dirt",
          text: "In December 1972 Harrison Schmitt, a geologist, called Gene Cernan over to see some orange soil he’d just scuffed up at the edge of Shorty crater. Cernan had a good look at it through his gold sun visor and, feeling that this was hardly giving the stuff a chance to be any other colour, pushed the visor up. Practically the entire Moon turned grey with the interesting exception of the patch of soil he’d been asked to look at.",
          prompt: "You’d need a microscope to examine the beads of volcanic glass that gave the soil its colour. The small white object beside the boulder, at another stop on the trip, is a full-sized geologist.",
        },
        photo: moonPhotos.apollo17,
        sky: { label: "Apollo 17", lat: 20.1911, lon: 30.7723, zoom: 3 },
      },
      {
        documentary: {
          title: "Blue Ghost 1 · A shadow in the Sea of Crises",
          text: "More than fifty years on, it’s the shadow that gives this landing site away. At one end of that long black line in the photograph there’s a tiny white dot. That’s Blue Ghost, a robotic lander. It had been sitting in the Sea of Crises for less than ten hours when a passing spacecraft took this picture.",
          prompt: "Firefly’s Blue Ghost 1 landed in Mare Crisium, the Sea of Crises, on 2 March 2025. NASA’s Lunar Reconnaissance Orbiter took the photograph.",
        },
        hitchhiker: {
          title: "Blue Ghost 1 · Wish you were here",
          text: "Less than ten hours after a small spacecraft called Blue Ghost settled in the Sea of Crises on the second of March, 2025, another spacecraft passed overhead and took its photograph. This is the sort of photograph usually sent home with a small cross on it and a long letter explaining that the cross is in slightly the wrong place.",
          prompt: "In the little white square you’ll find a long black shadow, to one end of which NASA’s Lunar Reconnaissance Orbiter has just managed to attach a speck of spacecraft.",
        },
        photo: moonPhotos.blueGhost,
        sky: { label: "Blue Ghost 1", lat: 18.562, lon: 61.81, zoom: 2.25 },
      },
      {
        documentary: {
          title: "Griffin-1 · Five seconds to go",
          text: "Down by the south pole the Sun barely clears the horizon. In places, even at midday, the shadow of a crater wall stretches right across the floor. Some of that ground is so cold that ice can survive there. We’ve paused this simulation of the Griffin lander just five seconds before it touches down near Mons Mouton.",
          prompt: "Press Play to land at 85.5° south. In SolSim, Griffin later lowers CubeRover on cables. The picture shows the other rover, FLIP.",
        },
        hitchhiker: {
          title: "Griffin-1 · The provision of ice",
          text: "Anyone wondering why people go to the trouble of looking for ice on the Moon is invited to carry a fortnight’s supply of drinking water upstairs. Near the south pole the Sun is so low that the bottoms of some craters are permanently in shadow and ice can survive there for an exceedingly long time. In this simulation Griffin is five seconds from touching down near Mons Mouton.",
          prompt: "Press Play to land at 85.5° south, or take as long as you like to look round, this being one of the few occasions on which the ground can be prevailed upon to wait.",
        },
        photo: moonPhotos.griffin,
        view: () => ({ type: "camera", mission: griffin1, time: griffin1.start + (griffin.touch - 5) * 1000, yaw: -135, pitch: 27 }),
      },
    ],
  },
  {
    title: "Keep exploring",
    guideTitle: "The return journey",
    slides: [
      {
        documentary: {
          title: "The colour photograph",
          text: "Back on Apollo 8, Jim Lovell’s found the colour film. And now it’s Bill Anders, the man who was in such a hurry, telling Lovell to calm down. There’s the picture. Everyone alive that Christmas Eve was on that little blue and white globe, apart from the three men looking out of the windows. Thank you for listening.",
        },
        hitchhiker: {
          title: "Checking out",
          text: "On the way home our correspondent asked the man in Texas what the thin blue haze round the edge of the Earth was. On being told that it was air, he asked how much it cost. There was a long pause during which he could hear his own breathing and the little electric fan going round, and then the man in Texas said, “What, all of it?” Thank you for listening.",
          prompt: "Having inspected all 14.6 million square miles (37.8 million square kilometres), the Guide’s hotel inspector has amended “peace and quiet” to “quiet”.",
        },
        photo: moonPhotos.earthrise,
        related: { lessons: ["eclipse", "zodiac"], missions: [apollo11, griffin1] },
      },
    ],
  },
];

// Both editions keep the same lesson ID for ground view and the library selection.
function edition(title, useGuide = false) {
  const parts = chapters.map(({ title, guideTitle, slides }) => ({
    title: useGuide ? guideTitle : title,
    slides: slides.map(({ documentary, hitchhiker, ...scene }) => ({
      ...scene, ...(useGuide ? hitchhiker : documentary),
      view: scene.view ?? (() => lunarView(scene.sky)),
    })),
  }));
  const steps = parts.flatMap(({ title, slides }) => slides.map(slide => ({ ...slide, chapter: title })));
  return { id: "moon", title, chapters: parts, steps };
}

export const moonLesson = {
  ...edition("The Moon/Luna"),
  badge: "Earth Moon",
  intro: "The documentary opens aboard Apollo 8 as Earth rises over the Moon. In the Hitchhiker’s Guide, our correspondent books a room on the Moon for one very long night.",
  cover: moonPhotos.full,
  hitchhiker: edition("Hitchhiker’s Guide to the Moon", true),
};
