import { directAircraft } from "../rendering/cinematic-frame.js";
import { aimAircraft, landmarkProgress } from "../camera/guide-focus.mjs";
import * as T from "three";
import { cameraTime, frameCapture } from "../camera/photo.js";
import { spiritRotation, spiritFrame, spiritFocusFrame } from "../camera/spirit-broadcast.mjs";
import { createSpiritModel } from "./spirit-model.js";
import { prepareSpiritTerrain } from "./spirit-terrain.js";
import { spiritWeather } from "./spirit-weather.js";

function setup() {
  const scene = new T.Scene();
  const plane = createSpiritModel(), terrain = prepareSpiritTerrain();
  const weather = spiritWeather(scene);
  scene.add(plane.group, terrain.group);
  const source = { label:"Smithsonian National Air and Space Museum", url:"https://www.si.edu/object/nasm_A19280021000" };
  plane.group.userData.inspection = {
    name: "Spirit of St. Louis", facts: "Ryan NYP · N-X-211", source, viewOnly:true,
    description: "The main fuel tanks sit between the engine and the cockpit. To see ahead, Charles Lindbergh could use a periscope or turn the aircraft slightly and look out a side window.",
  };
  const details = {
    "Wright J-5C": ["Wright Whirlwind", "All nine cylinders sit in the airstream for cooling. This one engine carried the Spirit from New York to Paris in 33½ hours."],
    "Clark Y wing": ["46 ft span", "Two pairs of struts brace the long wing. Its three tanks held part of the 450 US gallons of petrol aboard at departure."],
    "Leading edge ice": ["Reconstructed icing", "Sleet began freezing to the aircraft in a cloud. A rough coating of ice disrupts airflow over the wing. Lindbergh turned back to find clear air."],
    "Propeller": ["Standard Steel · 8 ft 9 in", "The two blades turn with the engine crankshaft. Jump to Engine start and step forward to see them begin to turn."],
    "Earth inductor": ["Compass generator", "Airflow turns the cups on the rear deck. The generator senses Earth’s magnetic field to help the pilot keep a steady heading."],
    "Rudder": ["Directional control", "The rudder swings right during the reconstructed sideslip. This lets the pilot look past the fuel tanks on final approach."],
    "Tail skid": ["Fixed landing gear", "The tail rests on a skid. Drag from the skid helps slow the Spirit on grass after landing."],
  };
  plane.group.traverse(node => {
    const info = details[node.name];
    if (info) node.userData.inspection = { name:node.name, facts:info[0], description:info[1], source, viewOnly:true };
  });
  return { scene, plane, terrain, weather };
}

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let model;
export function drawSpirit(renderer, camera, f, view, layout, daylight, moonlight) {
  model ??= setup();
  const { scene, plane, terrain, weather } = model;
  plane.update(f);
  plane.group.rotation.copy(spiritRotation(f));
  const { bottom, landmark } = layout;
  // Keep the near wingtip clear of the track panel on wide displays.
  const extra = T.MathUtils.smoothstep(innerWidth-layout.left-layout.right,400,660);
  const clearance = landmark ? 352 : 136;
  // Above the portrait drawer, the engine gauge and gimbal occupy both
  // lower corners and the telemetry sits just above the tower.
  const portraitFocus = bottom && landmark;
  const left = layout.left + (layout.left && !bottom ? clearance*extra : 0);
  const right = Math.max(0,layout.right - (layout.right > 360 ? 56*extra : 0));
  const room = layout.room ?? {
    width: Math.max(.26,(innerWidth-left-right)/innerHeight),
    height: Math.max(.22,1-(bottom+(portraitFocus ? 242 : 139))/innerHeight),
  };
  let progress = 0;
  const focus = f.guideFocus;
  if (focus?.key === "ice" && view.mode === "third") {
    const now = cameraTime(view);
    focus.start ??= now;
    progress = reduced.matches ? 1 : T.MathUtils.smootherstep(now-focus.start,120,1720);
  }
  const shot = landmark
    ? spiritFocusFrame(landmark, room, landmarkProgress(landmark))
    : spiritFrame(f,view,room,progress);
  // The tail shot already tracks the landmark. Lock manual turn and pan
  // without applying the shared flight to a remote camera position.
  const framing = aimAircraft(camera, shot, view, room, null, landmark ? 1 : progress);
  const shift = portraitFocus ? 0 : (left-right)/(2*innerHeight);
  const lift = (bottom + (layout.left ? 62*extra : 0))/(2*innerHeight);
  camera.setViewOffset(camera.aspect,1,-view.offset.x*framing/2-shift,
    view.offset.y*framing/2+lift,camera.aspect,1);
  directAircraft(camera, view, plane.group, f, 7);
  frameCapture(camera,view);
  camera.updateMatrixWorld();
  terrain.update(f,camera,daylight);
  weather(f,camera,daylight,moonlight);
  renderer.clear();
  renderer.render(scene,camera);
  return { shift, lift, plane:plane.group, scene };
}
