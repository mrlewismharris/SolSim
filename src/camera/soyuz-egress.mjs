import { MathUtils, Vector3 as V } from "three";
import { airlinerPosition, rescuePose, waiting } from "../spacecraft/soyuz-search.mjs";

const { smoothstep: smooth, lerp } = MathUtils;

// East, height above the landing plane, south, in metres. The lens
// waits below the swept disc of the inward-opening hatch, then comes up
// through its centre. Brace on the rim, lean out, slide, drop and settle.
export function egressView(t, e) {
  const age = t - e.land;
  if (t < e.outside) {
    const shift = smooth(age, 19, 20.8), lift = smooth(age, 20.3, 23.2);
    const clear = smooth(age, 22.9, 25.7), lean = smooth(age, 25, 28.3);
    const slide = smooth(age, 28, 31), drop = smooth(age, 30.83, 31.76);
    const recover = smooth(age, 31.76, 33.83);
    const position = new V(
      -.135 * (1 - shift) + .256 * clear + .632 * lean + .589 * slide + .203 * drop,
      1.19 + .16 * shift + 1.193 * lift + .421 * clear - .134 * lean - .824 * slide - .918 * drop + .482 * recover,
      -.107 * (1 - shift) + .09 * Math.sin(lean * Math.PI) - .085 * slide + .085 * recover);
    const pitch = 1.363 - .205 * shift - 1.55 * lift - .86 * clear + .1 * lean + .42 * slide - .12 * drop + .57 * recover;
    const yaw = .71 * (1 - shift) + .71 * lift + .96 * clear + 1.218 * lean + .21 * slide - .31 * recover;
    const direction = new V(Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch));
    return { position, target: position.clone().add(direction), span: 1.09 };
  }

  if (t < e.airliner) {
    const tilt = smooth(t, e.outside + 2, e.outside + 8);
    const back = smooth(t, e.outside, e.airliner);
    return {
      position: new V(2.91 + back * 2.4, 1.19 - .34 * tilt, .61 + back * 2),
      target: new V(lerp(1.83, .36, tilt), .88 * tilt, 0),
      span: 1.19 + tilt * 2.46,
    };
  }
  if (t < e.reportPosition) {
    // Approach from the sunlit side and let the nose overtake the camera.
    const pass = smooth(t, e.airliner - 3, e.reportPosition + 3);
    const target = airlinerPosition(t, e);
    return {
      position: target.clone().add(new V(52 - 90 * pass, 17 + 15 * pass, 56)),
      target, span: 46 - 4 * pass, compactLift: .12,
    };
  }
  if (t < e.rescue) {
    // Steady the long lens around the zenith and bring the near plane
    // away from the observer for the aircraft's smaller details.
    const away = smooth(t, e.reportPosition, e.rescue);
    return {
      position: waiting.clone(), target: airlinerPosition(t, e),
      vertical: new V(0, 0, -1), span: 59 + 44 * away, longLens: true, compactLift: .085,
    };
  }
  const leader = rescuePose(t, e, 0).position;
  if (t < e.rescue + 6) {
    const centre = new V();
    for (let i = 0; i < 4; i++) centre.add(rescuePose(t, e, i).position);
    centre.multiplyScalar(.25).y += 6;
    return { position: waiting.clone(), target: centre, vertical: new V(-1, 0, 0), span: 39, compactLift: .12 };
  }
  if (t < e.rescueLand - 4) {
    const arc = smooth(t, e.rescue + 6, e.rescueLand - 4);
    return {
      position: leader.clone().add(new V(-10 - 9 * arc, 14 - 10 * arc, 22 - 12 * arc)),
      target: leader.clone().add(new V(0, 6.45, 0)), span: 21, compactLift: .045,
    };
  }
  if (t < e.approachCrew) {
    const down = smooth(t, e.rescueLand - .4, e.rescueLand + 4.1);
    const zoom = smooth(t, e.rescueLand, e.approachCrew);
    return {
      position: new V(6.8 + 4 * zoom, 1.32, 7.1),
      target: leader.clone().add(new V(1.1 - zoom, 5.86 - 4.97 * down, 0)),
      span: 19 - 13.7 * zoom, compactLift: .045,
    };
  }
  if (t < e.found - 4) {
    const pull = smooth(t, e.approachCrew, e.found - 4);
    return {
      position: new V(-7.8, 5.84 - pull * 2.53, 7.7),
      target: new V(7.8 - pull * 3.2, 1.02, -.35), span: 12.31 - pull * 4.52, compactLift: .11,
    };
  }
  // Return to the pilot's eye height against the capsule wall. Keep
  // the first pair of hands in frame as the party comes to a stop.
  const near = smooth(t, e.found - 4, e.found + .4);
  const glance = smooth(t, e.found + 2, e.found + 7);
  if (t >= e.found + 7) {
    // Finish from behind Soyuz. The group converges on the far side
    // of the capsule with the spent parachutes and tracks beyond.
    const wide = smooth(t, e.found + 7, e.end);
    return {
      position: new V(-4.4 - 3.4 * wide, 2.1 + 3 * wide, 4.75 + 3.75 * wide),
      target: new V(1.53, .96, 0),
      span: 4.85 + 3.64 * wide, compactLift: .1,
    };
  }
  return {
    position: waiting.clone(),
    target: new V(3.02, 1.21 + .17 * near, -.08 + .21 * glance),
    span: 1.48 + .73 * glance, compactLift: .095,
  };
}
