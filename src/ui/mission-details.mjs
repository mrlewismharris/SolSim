import { artemis2Chapters } from "../spacecraft/artemis2-guide.mjs";
import { artemisChapters } from "../spacecraft/artemis-guide.mjs";
import { spiritChapters } from "../spacecraft/spirit-guide.mjs";
import { sr71Chapters } from "../spacecraft/sr71-guide.mjs";
import { wrightChapters } from "../spacecraft/wright-guide.mjs";
import { soyuzChapters } from "../spacecraft/soyuz-guide.mjs";
import { vostokChapters } from "../spacecraft/vostok-guide.mjs";
import { sputnikChapters } from "../spacecraft/sputnik-guide.mjs";
import { chapters } from "../spacecraft/apollo-guide.mjs";

// added is the order in which replays became playable in SolSim. Use the
// next number for new additions, sharing it for missions released together.
export const missionDetails = {
  spirit: {
    added: 8,
    program: "Transatlantic flights",
    type: "Aviation",
    aliases: "Spirit of St Louis Charles Lindbergh Lindy Ryan NYP NX211 N-X-211 New York Long Island Roosevelt Field Paris Le Bourget Orteig Prize solo nonstop Atlantic crossing",
    guide: `${spiritChapters.length} chapters from engine start to shutdown, with a close-up of wing icing`,
    image: "/missions/spirit.jpg",
    alt: "Simulated silver Ryan NYP Spirit of St. Louis in flight",
    description: "Clear the wires at Roosevelt Field, dodge sleet over the North Atlantic and pick out the lights of Paris. Follow Charles Lindbergh’s 33½-hour solo flight to Le Bourget.",
  },
  sr71: {
    added: 8,
    program: "Lockheed",
    type: "Aviation",
    aliases: "SR-71 SR71A Blackbird 61-7958 17958 Eldon Joersz George Morgan Beale Edwards California USAF speed record Mach 3",
    guide: `${sr71Chapters.length} chapters with both timed passes and a close-up of the inlet unstart`,
    image: "/missions/sr71.jpg",
    alt: "Simulated SR-71A Blackbird over California on the speed record flight",
    description: "Fly with Eldon Joersz and George Morgan over the Mojave. Cross the 25 km course twice and see how an inlet unstart threatened the second pass.",
  },
  wrightFlyer: {
    added: 6,
    program: "Early aviation",
    type: "Aviation",
    aliases: "Wilbur Wright Orville Wright Wright brothers Kitty Hawk Kill Devil Hills North Carolina Flyer I first powered flight biplane airplane aeroplane",
    guide: `${wrightChapters.length} chapters with three original photographs and all four flights`,
    image: "/missions/wright.jpg",
    alt: "The Flyer leaving the rail on 17 December 1903. John T. Daniels, Library of Congress.",
    description: "Follow four flights into a North Carolina headwind. Watch the crew steady the wing, see the skids lift off the rail and compare twelve seconds in the air with the final 852-foot run.",
  },
  sputnik1: {
    added: 5,
    program: "Sputnik",
    type: "Satellite",
    aliases: "Спутник 1 Первый искусственный спутник Земли PS-1 СССР Soviet USSR R7 8K71PS Baikonur Tyuratam Korolev first artificial satellite",
    guide: `${sputnikChapters.length} chapters with archival images and the original radio signal`,
    image: "/missions/sputnik.jpg",
    alt: "Simulated Sputnik 1 in orbit with Earth reflected in its polished shell",
    description: "Watch the R-7 lift off from the Kazakh steppe at night. Follow the four boosters as they fall away, hear Sputnik’s beeps and trace its shrinking orbit to re-entry.",
  },
  vostok1: {
    added: 6,
    program: "Vostok",
    type: "Earth orbit",
    aliases: "Восток 1 Юрий Гагарин Yuri Yury Gagarin 3KA 8K72K Vostok-K R7 Kedr Baikonur Tyuratam СССР Soviet USSR first human spaceflight first man in space",
    guide: `${vostokChapters.length} chapters with cabin TV and two separate landings`,
    image: "/missions/vostok.jpg",
    alt: "The spherical Vostok descent module and its instrument compartment above Earth",
    description: "Follow Yuri Gagarin’s flight from Baikonur. Watch the four boosters peel away, see why Vostok began to tumble after retrofire and follow the two parachute descents near the Volga.",
  },
  soyuz5: {
    added: 7,
    program: "Soyuz",
    type: "Earth orbit",
    aliases: "Союз 5 Союз-5 Volynov Борис Волынов Baikal Baykal Khrunov Yeliseyev Yeliseev Shatalov Soyuz 4 Soviet USSR 7K-OK 11A511 Baikonur EVA wire recorder nose first crash landing planned return airliner recovery rescue parachutists",
    guide: `${soyuzChapters.length} chapters with spacewalk TV, the failed separation and wire recorder`,
    image: "/missions/soyuz5.jpg",
    alt: "Soyuz 5 entering hatch first with the service module still attached",
    description: "Dock with Soyuz 4 and watch two cosmonauts cross between ships. Follow Boris Volynov through hatch-first re-entry and a crash landing, then watch the airborne rescue.",
  },
  artemis2: {
    added: 10,
    program: "Artemis",
    type: "Lunar flyby",
    aliases: "NASA CSA Artemis 2 ARTEMIS-II Orion Integrity Space Launch System SLS ICPS ESA European Service Module Kennedy Moon free return Reid Wiseman Victor Glover Christina Koch Jeremy Hansen Earthset Earthrise eclipse",
    guide: `${artemis2Chapters.length} chapters with NASA video, a docking camera and the lunar flyby`,
    image: "/missions/artemis2.jpg",
    alt: "Orion Integrity on its crewed flight around the Moon",
    description: "Fly past the upper stage with the crew of Integrity. Watch Earth set behind the Moon, follow a solar eclipse and return to the Pacific off San Diego.",
  },
  artemis1: {
    added: 9,
    program: "Artemis",
    type: "Lunar orbit",
    aliases: "NASA Artemis 1 ARTEMIS-I Orion Space Launch System SLS ESA European Service Module ICPS Kennedy Moon DRO distant retrograde orbit skip entry",
    guide: `${artemisChapters.length} chapters with both lunar flybys and a close-up of the heat shield`,
    image: "/missions/artemis.jpg",
    alt: "Simulated Orion with four solar wings deployed",
    description: "Launch from Kennedy at night and follow Orion around the Moon. Look back at Earth from a solar wing, then ride through two heating pulses on the way to the Pacific.",
  },
  apollo11: {
    added: 2,
    program: "Apollo",
    type: "Lunar landing",
    aliases: "NASA Moon landing lunar landing Apollo XI Saturn 5 launch Neil Armstrong Buzz Aldrin Michael Collins Tranquility Base Sea of Tranquillity moonwalk lunar surface lunar module LM command service module CSM",
    guide: `${chapters.length} chapters with NASA TV footage, radio and captions`,
    image: "/apollo/guide/AS11-40-5903.jpg",
    alt: "Buzz Aldrin on the Moon, photographed by Neil Armstrong. NASA.",
    description: "Ride Saturn V from Kennedy Space Center, follow Eagle to the Sea of Tranquility and return with Columbia for splashdown in the Pacific.",
  },
  starlink313: {
    added: 4,
    program: "Starlink",
    type: "Satellite",
    aliases: "SpaceX Super Heavy Starbase Starship Flight 16 Starlink 31-3 Starlink V3 Group 31-3 B23 S43 launch",
    guide: "Written highlights and an optional Flight 16 webcast",
    image: "/missions/starship.jpg",
    alt: "Simulated Starship Flight 16 lifting off beside the Starbase catch tower",
    description: "Fly Starship Flight 16 from Texas. Watch both stages return to the tower and follow any of 24 Starlink V3 satellites from the dispenser into orbit.",
  },
  "56287": {
    added: 1,
    program: "Starlink",
    type: "Satellite",
    aliases: "SpaceX launch Falcon 9 booster landing drone ship Starlink Group 6-2",
    guide: "Written highlights through deployment and an optional SpaceX webcast",
    image: "/missions/starlink.jpg",
    alt: "Simulated Falcon 9 above Earth at stage separation",
    description: "Follow Falcon 9 back to the drone ship or watch 21 Starlinks deploy. Choose any payload in Mission control and track the group as their orbits spread apart.",
  },
  griffin1: {
    added: 3,
    program: "Astrobotic",
    type: "Lunar landing",
    aliases: "Voyager Astrobotic FLIP BEACON CubeRover Moon Base Moon landing lunar landing Mons Mouton SpaceX launch Griffin 1",
    guide: "Written highlights through landing and rover operations",
    image: "/missions/griffin.jpg",
    alt: "Simulation of the FLIP rover beside the Griffin lander",
    description: "Fly a simulated Falcon Heavy launch and lunar landing near Mons Mouton. Watch FLIP and CubeRover explore the surface. The launch date and flight path are estimates.",
  },
};
