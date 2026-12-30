import { CatmullRomCurve3, MathUtils, Matrix4, Quaternion, Vector3 as V } from "three";

const { smoothstep: smooth, lerp } = MathUtils;
const { sin, cos, PI } = Math;

// Metres in the suit frame, just below the helmet bearing.
export const fanSwitch = new V(.042, .324, .164);

// Centreline of the handrail in lockShell. Use the same arc-length
// stations as the swept tube, including its curved return at the sill.
const path = new CatmullRomCurve3([
  [1.7, .968], [1.734, 1.14], [1.93, 1.167], [2.63, 1.167],
  [3.088, .902], [3.48, .613], [3.586, .489],
].map(([y, z]) => new V(.409, y, z)));
const rail = path.getSpacedPoints(21);

export function handrail(y) {
  const other = y > 3.72, u = other ? 7.44 - y : y;
  const j = rail.findIndex(p => p.y >= u);
  const a = rail[j - 1], b = rail[j];
  const point = a.clone().lerp(b, (u - a.y) / (b.y - a.y));
  const tangent = b.clone().sub(a).normalize();
  if (other) {
    point.y = y;
    tangent.z *= -1;
  }
  return { point, tangent };
}

// The two rails end before the docking plane. Place the hands on either
// side of that gap and between the stand-offs. Free a glove before
// swinging it in an arc. The opposite shoulder pulls on a fixed grip.
const holds = [
  [2.014, 2.38, 2.773, 3.018, 3.376, 4.046, 4.435, 4.692, 5.074],
  [2.358, 2.781, 3.018, 3.39, 3.967, 4.456, 4.69, 5.017, 5.447],
].map(row => row.map(handrail));

// The position and hinge of the folding entry rail are estimated. Both
// the visible tube and the grip targets rotate about the starboard rail.
export const entryRail = { x: .409, y: 5.24, z: 1.175, radius: .344, half: .307 };
export function railAngle(t, e) {
  return 1.18 * (smooth(t - e.swingIn, 0, 5) - smooth(t - e.swingIn, 20, 26));
}

function sill(pose, i, reach) {
  const sign = i ? 1 : -1;
  const y = pose.age < 100 ? 2.2 : 5.24;
  const point = new V(.162, y + sign * .294, 1.131);
  return { point, tangent: new V(-sign * .294, .162, 0).normalize(),
    reach, lift: 0, closed: reach, brace: true };
}

export function handPlacement(pose, i) {
  const { age, first, step, coast } = pose;
  // Brace while the waist passes the lip. The near glove leaves
  // first, giving the other arm the last push into free flight.
  if (age < (first ? 28 : 16)) {
    const brace = (first ? 13.2 : 6.9) + .53 * i;
    const release = (first ? 21.8 : 11.6) + .65 * i;
    const reach = smooth(age, brace, brace + 3.6) - smooth(age, release, release + 3.7);
    return sill(pose, i, reach);
  }
  if (age >= (first ? 199 : 211)) {
    // Khrunov checks his drift with both hands to look back. Yeliseyev
    // tucks both hands in and passes the rim without stopping.
    const reach = first ? smooth(age, 201 + i, 206 + i)
      - smooth(age, 221 + i, 225 + i) : 0;
    return sill(pose, i, reach);
  }
  const phase = Math.max(0, (step + i - 1) / 2);
  const k = Math.min(7, Math.floor(phase));
  const stroke = smooth(phase - k, .029, .474);
  const lift = sin(PI * stroke);
  const a = holds[i][k], b = holds[i][k + 1];
  const point = a.point.clone().lerp(b.point, stroke);
  const tangent = a.tangent.clone().lerp(b.tangent, stroke).normalize();
  point.x += .056 * lift * (i ? 1 : -1);
  point.z += .102 * lift;
  let reach = smooth(age, (first ? 46 : 16) + i * 3, (first ? 56 : 27) + i * 3)
    - smooth(age, first ? 182 + i : 195.25 + 1.7 * i, first ? 188 + i : 205 + 2 * i);
  if (first && i) reach *= 1 - pose.fan;
  if (first && age >= 169) {
    const grab = smooth(age, i ? 169 : 175.5, i ? 174.6 : 180.7);
    const bar = entryRail;
    const target = new V(bar.x + bar.radius * cos(pose.rail),
      bar.y + (i ? .185 : -.165), bar.z + bar.radius * sin(pose.rail));
    point.lerp(target, grab);
    point.z += .084 * sin(PI * grab);
    tangent.lerp(new V(0, 1, 0), grab).normalize();
    const arc = Math.max(lift, sin(PI * grab));
    return { point, tangent, reach, lift: arc, closed: reach * (1 - smooth(arc, 0, .58)) };
  }
  return { point, tangent, reach, lift, closed: reach * (1 - coast) * (1 - smooth(lift, 0, .58)) };
}

// Constant drift between a short impulse and a controlled stop. Integrate
// the two velocity ramps so interrupted playback has the same momentum.
function glide(age, begin, end, ramp) {
  const t = MathUtils.clamp(age - begin, 0, end - begin);
  const r = end - begin - t;
  const travel = end - begin - ramp;
  if (t < ramp) return t * t / (2 * ramp * travel);
  if (r < ramp) return 1 - r * r / (2 * ramp * travel);
  return (t - .5 * ramp) / travel;
}

function departure(age, first, snag) {
  if (!first) return .21 + 1.022 * glide(age, 0, 9, 2.4) + .902 * glide(age, 11.7, 16, 1.5);
  const push = 1.022 * glide(age, 0, 16, 4) + .445 * glide(age, 21, 30, 3);
  return .21 + push + (snag
    ? -.139 * smooth(age, 31, 35) + .596 * glide(age, 37, 47, 3)
    : .457 * glide(age, 27, 47, 3));
}

function ingress(age, first) {
  if (!first) return 1.924 * glide(age, 211, 240, 4);
  return .902 * glide(age, 197, 208, 3.9) + 1.022 * glide(age, 223, 240, 5);
}

// Momentum carries the body past each grip. The hands have separate
// clocks for their reach and return. Slow down at the break in the rails
// to transfer safety clips, then push away from the first ship.
export function evaPose(t, e, first) {
  // The other crew member watches from the Soyuz 5 opening and
  // withdraws into the lock before the electrical lead changes hands.
  const elapsed = t - (first ? e.khrunov : e.yeliseyev);
  const assist = t - e.khrunov;
  const observing = !first && assist >= 85 && assist <= 239;
  const age = observing
    ? 11.25 * (glide(assist, 85, 101, 3) - glide(assist, 221, 239, 4)) : elapsed;
  const active = observing || (age >= 0 && age <= 240);
  const watch = observing ? smooth(age, 5, 11) : 0;
  const snag = first && e.snag != null;
  const caught = snag ? smooth(t, e.snag - 3, e.snag) - smooth(t, e.snag + 6, e.snag + 13) : 0;
  const fan = first && e.fan != null
    ? smooth(t, e.fan, e.fan + 4) - smooth(t, e.fan + 7, e.fan + 12) : 0;
  const exit = smooth(age, first ? 47 : 16, first ? 58 : 29);
  const arrive = first ? smooth(age, 179, 197) : smooth(age, 194, 211);
  const turn = exit - arrive;
  const coast = first ? 0 : smooth(age, 104, 110) - smooth(age, 119, 127);
  const traverse = smooth(age, first ? 65 : 35, first ? 175 : 201);
  const passage = traverse + .018 * sin(2 * PI * traverse);
  const step = 16 * passage;
  const fraction = passage - .0027 * sin(2 * PI * passage * 16);
  const y = 2.2 + 3.04 * fraction;
  const joint = smooth(1.52 - Math.abs(y - 3.72), .05, 1.46);
  // Follow the changing slope of the two hulls. At the join the lead
  // shoulder dips first so the trailing arm still has room to flex.
  const bank = Math.sin(2 * PI * fraction) * smooth(joint, 0, .32);
  const pull = sin(PI * 2 * (step - .21));
  const phase = first ? 0 : 1.8;
  const angle = turn * (1.55 + .52 * joint - .19 * coast
    + .038 * sin(age * .24 + phase) + .024 * pull);
  const x = turn * (.027 + .054 * sin(PI * (step - .3)) + .027 * sin(.19 * age + phase));
  const z = departure(age, first, snag) - ingress(age, first) + .049 * bank ** 2
    + .168 * sin(PI * turn) - turn * (.486 + .346 * joint - .194 * coast + .017 * pull);
  const position = new V(x, y, z);
  // The first suit pivots around the raised rail. The second leaves
  // the fixed rail with a little roll, straightening as the pack passes.
  const sweep = first ? smooth(age, 175, 181) - smooth(age, 181, 196) : 0;
  position.z += .068 * sweep;
  const glance = first ? smooth(age, 207, 214) - smooth(age, 219, 229) : 0;
  const squeeze = first ? smooth(age, 2, 12) - smooth(age, 18, 27)
    : smooth(age, 1, 8) - smooth(age, 10, 16);
  const drift = !first ? smooth(age, 207, 220) - smooth(age, 230, 240) : 0;
  const roll = .35 * watch + .084 * squeeze - .21 * glance + drift * (.19 + .15 * sin(.17 * age));
  // Suit +X is the leading shoulder. At the hatch the helmet points
  // outward (+Z ship axis), then the body turns to face the handrails.
  const quaternion = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(
    new V(0, 1, 0), new V(sin(angle), 0, cos(angle)), new V(cos(angle), 0, -sin(angle))));
  const lean = turn * (.055 * sin(.26 * age + phase) - .042 * cos(PI * step));
  const twist = turn * (.061 * sin(PI * step - .4) + .094 * coast - .416 * bank);
  quaternion.multiply(new Quaternion().setFromAxisAngle(new V(0, 0, 1), lean));
  quaternion.multiply(new Quaternion().setFromAxisAngle(new V(0, 1, 0), twist + roll));
  const head = new V(0, .544, 0).applyQuaternion(quaternion).add(position);
  const chest = new V(0, .172, 0).applyQuaternion(quaternion).add(position);
  return { active, first, age, position, quaternion, head, chest, fraction, step, turn, coast, fan, caught,
    sweep, glance, squeeze, drift, observing, watch, rail: railAngle(t, e) };
}
