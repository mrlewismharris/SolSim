import { Group, Vector3 } from "three";
import { createAirliner } from "./soyuz-airliner.js";
import { createRescuer } from "./soyuz-rescuer.js";
import { createRescueChute } from "./soyuz-rescue-chute.js";
import { createTrail, surfaceHeight } from "./soyuz-footprints.js";
import { airlinerPosition, pilotSteps, rescuePose, rescuePrints, team } from "./soyuz-search.mjs";

function jumper(parent, height, index) {
  const member = createRescuer(parent, index);
  const chute = createRescueChute(parent, index);
  const trail = createTrail(parent, height, rescuePrints(index));
  const anchors = [new Vector3(), new Vector3()];
  const { start, yaw } = team[index];
  const atRest = start.clone();
  atRest.y = height(start.x, start.z);
  function update(t, e) {
    const state = rescuePose(t, e, index);
    const { position, angle, age } = state;
    member.root.position.copy(position);
    member.root.position.y += age < 0 ? atRest.y : height(position.x, position.z);
    member.root.rotation.y = angle;
    member.update({ t, ...state });
    // Fly with the soldier, then leave the silk and lines where he
    // landed. Each riser drops from the shoulder at its own release.
    chute.root.position.copy(age < 0 ? member.root.position : atRest);
    for (let i = 0; i < 2; i++) {
      const detached = age >= (i ? 3.15 : 2.3);
      const anchor = anchors[i].copy(detached ? member.release[i] : member.anchors[i]);
      if (detached) anchor.applyAxisAngle(up, yaw);
      else anchor.applyQuaternion(member.root.quaternion);
    }
    chute.update({ t, age, left: anchors[0], right: anchors[1] });
    trail(age);
  }
  return { member, chute, update };
}
const up = new Vector3(0, 1, 0);

export function createSearch(ground, surface) {
  const height = surfaceHeight(surface);
  const pilot = createTrail(ground, height, pilotSteps);
  const party = new Group();
  ground.add(party);
  const aircraft = createAirliner(ground);
  let jumpers;
  return (t, e) => {
    pilot(t - e.outside);
    aircraft.root.visible = t >= e.outside && t < e.rescue;
    if (aircraft.root.visible) {
      aircraft.root.position.copy(airlinerPosition(t, e));
      aircraft.update(t);
    }
    // The team comes from a separate search aircraft off screen,
    // after the airliner has reported the position and continued on.
    party.visible = t >= e.rescue;
    if (t >= e.airliner) jumpers ??= team.map((_, i) => jumper(party, height, i));
    if (party.visible) for (const person of jumpers) person.update(t, e);
  };
}
