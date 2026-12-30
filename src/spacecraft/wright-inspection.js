// Inspection cards follow the moving assemblies through the whole replay.
// The field and the camera have their own primary sources.
const museum = { label: "Smithsonian", url: "https://www.si.edu/object/nasm_A19610048000" };
const park = { label: "National Park Service", url: "https://www.nps.gov/places/3-four-powered-flights.htm" };
const plate = { label: "Library of Congress", url: "https://www.loc.gov/pictures/item/00652085/" };
function card(root, name, description, source = museum) {
  root.userData.inspection = {
    name, facts: "Kill Devil Hills · 17 December 1903", description, source, viewOnly: true,
  };
}

export function addWrightCards(plane, site, people) {
  card(plane.root, "1903 Wright Flyer",
    "The pilot lies beside the engine on the lower wing. The long skids carry the machine on the launch truck and take its weight on landing.");
  card(people.ground, "The crew on the sand",
    "One helper steadies an upright on the right wing. Five witnesses watched the first takeoff. The figures demonstrate their roles, with imagined appearances and gestures.", plate);
  card(people.pilot, "Prone flying position",
    "The pilot moves his hips sideways in a cradle to warp the wings. His left hand controls the elevator out front.", plate);
  card(site.root, "Kill Devil Hills",
    "A strong headwind and a long stretch of level sand made this site a useful testing ground. The modern memorial marks the approximate takeoff point.", park);
  const notes = {
    "Upper wing": "Cotton over wooden ribs forms a curved lifting surface. The Wrights used a slightly longer right wing to help balance the weight of the engine.",
    "Lower wing": "The outer bays flex. Twisting one trailing edge up and the other down changes the lift on the two sides and rolls the Flyer.",
    "Wright–Taylor four-cylinder engine": "The Wrights and their mechanic Charlie Taylor built a light, water-cooled gasoline engine for this machine in their bicycle shop.",
    "Twisted spruce blades": "The propellers act like rotating wings. Each blade twists along its length because the tip travels through the air faster than the root.",
    "Forward elevator": "The pilot changes pitch with these two surfaces. Orville called the assembly the front rudder and found it very easy to overcorrect.",
    "Double rear rudder": "The same cradle that warps the wings turns these two surfaces, helping the nose follow the bank.",
    "Hip cradle": "Moving the cradle from side to side pulls wires that twist the wings and steer the paired vertical rudders.",
  };
  plane.root.traverse(node => {
    if (notes[node.name]) card(node, node.name, notes[node.name]);
  });
  for (const name of ["Four-section launch rail", "Two-hub launching truck"]) {
    card(site.root.getObjectByName(name), name,
      "The truck carries the skids along a single 60-foot rail. The flight distance starts where the skids lift free. The truck remains on the ground.", park);
  }
  card(people.ground.getObjectByName("5 × 7 dry plate"), "Glass-plate camera",
    "Orville set up and aimed the camera before taking his place on the wing. John T. Daniels squeezed the bulb to release the shutter.", plate);
}
