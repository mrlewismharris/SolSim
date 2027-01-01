import * as T from "three";

const { smoothstep, lerp } = T.MathUtils;
const skins = new WeakMap();

// Astronaut.glb is a single connected T-pose with a separate visor. Measure
// the joints in metres after applying its 3DS axis conversion and scale.
// The pack extends behind both hips and shoulders. Keep it on the torso.
function skin(model, { body, head, left, right }) {
  if (skins.has(model)) return skins.get(model);
  const bounds = new T.Box3().setFromObject(model);
  const scale = 1.8 / (bounds.max.y - bounds.min.y);
  const transform = new T.Matrix4().makeScale(scale, scale, scale);
  transform.setPosition(0, -bounds.min.y * scale, 0);
  const parts = [];
  model.traverse((part) => {
    if (!part.isMesh) return;
    const geometry = part.geometry.clone().applyMatrix4(
      new T.Matrix4().multiplyMatrices(transform, part.matrixWorld),
    );
    const p = geometry.attributes.position;
    const joints = new T.Uint16BufferAttribute(p.count * 4, 4);
    const weights = new T.Float32BufferAttribute(p.count * 4, 4);
    function blend(i, a, b, amount) {
      joints.setXY(i, a.index, b.index);
      weights.setXY(i, 1 - amount, amount);
    }
    for (let i = 0; i < p.count; i++) {
      const x = Math.abs(p.getX(i)), y = p.getY(i), z = p.getZ(i);
      // Stand the horizontal catch 2 mm proud of the chest buckle.
      // The two textured faces in Astronaut.glb otherwise occupy one plane.
      if (p.getX(i) < 0 && (Math.abs(x - 0.096025) < 0.00001 || Math.abs(x - 0.068887) < 0.00001) &&
          y > 1.429 && y < 1.439 && Math.abs(z - 0.265614) < 0.00001)
        p.setZ(i, z + 0.002);
      const { arm, forearm, wrist, thigh, shin, boot } = p.getX(i) > 0 ? left : right;
      const pack = z < -0.106 || (y > 0.64 && x > 0.232 && z < -0.015);
      if (y < 0.93 && !pack) {
        if (y < 0.3) blend(i, boot, shin, smoothstep(y, 0.11, 0.23));
        else if (y < 0.6) blend(i, shin, thigh, smoothstep(y, 0.38, 0.56));
        else {
          const waist = smoothstep(y, 0.7, 0.93);
          const seam = 1 - smoothstep(x, 0, 0.09);
          blend(i, thigh, body, Math.max(waist, seam));
        }
      } else if (y > 1.46 && x < 0.21 && z > -0.135) {
        blend(i, body, head, smoothstep(y, 1.46, 1.477));
      } else if (y > 1.18 && z > -0.055 && x > 0.19) {
        if (x < 0.4) blend(i, body, arm, smoothstep(x, 0.19, 0.32));
        else if (x < 0.65) blend(i, arm, forearm, smoothstep(x, 0.425, 0.57));
        else blend(i, forearm, wrist, smoothstep(x, 0.69, 0.765));
      } else blend(i, body, body, 0);
    }
    geometry.setAttribute("skinIndex", joints);
    geometry.setAttribute("skinWeight", weights);
    // Include the forward reach and bent knees in the shadow camera fit.
    geometry.boundingBox = new T.Box3(
      new T.Vector3(-0.85, -0.32, -0.75), new T.Vector3(0.85, 2.2, 1.15),
    );
    parts.push({ geometry, material: part.material });
  });
  skins.set(model, parts);
  return parts;
}

export function createSuit(model) {
  const root = new T.Group(), bones = [];
  function joint(name, x, y, z) {
    const bone = new T.Bone();
    bone.name = name;
    bone.position.set(x, y, z);
    bone.updateMatrixWorld();
    const index = bones.push(bone) - 1;
    return { index, bone, rest: bone.position.clone() };
  }
  const body = joint("Torso", 0, 0.84, 0.064);
  const head = joint("Helmet", 0, 1.51, 0.05);
  function limbs(side, sign) {
    return {
      sign,
      thigh: joint(side + " hip", sign * 0.14, 0.84, 0.064),
      shin: joint(side + " knee", sign * 0.175, 0.47, 0.092),
      boot: joint(side + " ankle", sign * 0.218, 0.13, 0.065),
      arm: joint(side + " shoulder", sign * 0.24, 1.35, 0.078),
      forearm: joint(side + " elbow", sign * 0.5, 1.318, 0.088),
      wrist: joint(side + " wrist", sign * 0.73, 1.286, 0.102),
      palm: new T.Vector3(sign * 0.775, 1.257, 0.109),
    };
  }
  const left = limbs("Left", 1), right = limbs("Right", -1);
  const sides = [left, right];
  const skeleton = new T.Skeleton(bones);
  // A detached skeleton stays in the astronaut's own metre frame. Only the
  // two immutable weighted meshes are shared between Armstrong and Aldrin.
  for (const { geometry, material } of skin(model, { body, head, left, right })) {
    const mesh = new T.SkinnedMesh(geometry, material);
    mesh.bindMode = T.DetachedBindMode;
    mesh.bind(skeleton, new T.Matrix4());
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.boundingSphere = geometry.boundingBox.getBoundingSphere(new T.Sphere());
    root.add(mesh);
  }

  const axis = new T.Vector3(), pole = new T.Vector3();
  const from = new T.Vector3(), to = new T.Vector3();
  const hand = new T.Vector3(), grip = new T.Vector3();
  const rotation = new T.Euler();
  function onBody(out, point) {
    return out.copy(point).sub(body.rest).applyQuaternion(body.bone.quaternion)
      .add(body.bone.position);
  }
  function aim(joint, end, target) {
    from.subVectors(end, joint.rest).normalize();
    to.subVectors(target, joint.bone.position).normalize();
    joint.bone.quaternion.setFromUnitVectors(from, to);
  }

  // Two-link inverse kinematics. Project the bend direction perpendicular
  // to the line to the sole or glove, then locate the hinge by cosine law.
  function solve(upper, lower, end, target) {
    const start = upper.bone.position, hinge = lower.bone.position;
    const a = upper.rest.distanceTo(lower.rest), b = lower.rest.distanceTo(end);
    axis.subVectors(target, start);
    const d = T.MathUtils.clamp(axis.length(), Math.abs(a - b) + 0.001, a + b);
    axis.normalize();
    const along = (a * a - b * b + d * d) / (2 * d);
    pole.addScaledVector(axis, -axis.dot(pole)).normalize();
    hinge.copy(start).addScaledVector(axis, along)
      .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along)));
    aim(upper, lower.rest, hinge);
    aim(lower, end, target);
  }

  function pose(state) {
    const { time, swing, weight, walk, climb, reach, salute, bend, look } = state;
    const idle = Math.sin(1.47 * time) * (1 - walk) * (1 - climb);
    const lean = 0.065 + 0.065 * walk + 0.23 * climb + 0.48 * bend;
    body.bone.rotation.set(lean, 0.082 * swing + 0.16 * look, -0.04 * weight, "YXZ");
    body.bone.position.set(
      0.05 * weight + 0.005 * idle,
      0.823 + Math.min(state.left.y, state.right.y) - 0.08 * bend + 0.003 * idle,
      -0.061 - 0.045 * bend,
    );

    // Lower the pelvis only as far as necessary for the more extended leg.
    // The sole centre sits forward and outboard of the ankle joint.
    for (const side of sides) {
      const { sign, thigh, boot } = side;
      const foot = sign > 0 ? state.left : state.right;
      const ankle = boot.bone.position;
      // Rock the boot only while it clears the ground, flat on contact.
      const lift = walk * (1 - climb) * smoothstep(foot.y, 0, 0.07);
      boot.bone.rotation.set(-0.14 * sign * swing * lift, foot.yaw ?? 0, 0, "YXZ");
      ankle.set(-sign * 0.013, 0.13, -0.071)
        .applyQuaternion(boot.bone.quaternion).add(foot);
      const hip = onBody(thigh.bone.position, thigh.rest);
      const horizontal = (hip.x - ankle.x) ** 2 + (hip.z - ankle.z) ** 2;
      const height = Math.sqrt(Math.max(0, 0.71 ** 2 - horizontal));
      body.bone.position.y -= Math.max(0, hip.y - ankle.y - height);
    }
    onBody(head.bone.position, head.rest);
    head.bone.quaternion.setFromEuler(rotation.set(
      0.03 + 0.13 * reach - 0.11 * climb - 0.18 * bend + 0.013 * idle,
      0.54 * look, 0.018 * weight, "YXZ",
    )).premultiply(body.bone.quaternion);
    for (const side of sides) {
      const { sign, arm, forearm, wrist, palm, thigh, shin, boot } = side;
      const stride = sign * swing;
      onBody(thigh.bone.position, thigh.rest);
      pole.set(sign * 0.14, 0, 1);
      solve(thigh, shin, boot.rest, boot.bone.position);
      onBody(arm.bone.position, arm.rest);
      // Pressurised sleeves hold the gloves clear of the thighs. Arms
      // counter-swing, then close in front of the chest to handle tools.
      grip.set(
        sign * lerp(0.37 + 0.045 * walk, 0.15, reach),
        lerp(0.91 + 0.045 * walk, 1.12, reach) + 0.01 * idle,
        lerp(0.31 - 0.12 * stride, 0.55, reach),
      );
      onBody(hand, grip);
      if (sign < 0) {
        grip.set(-0.225, 1.656, 0.206);
        hand.lerp(onBody(grip, grip), salute);
        // Raise the glove in an arc that clears the chest controls.
        hand.z += 0.86 * salute * (1 - salute);
      }
      const rung = (state.gripHeight ?? 1.09) - 0.105 * stride;
      grip.set(sign * 0.235, rung, 0.09 + 0.46 * rung);
      hand.lerp(grip, climb);
      pole.set(sign * 0.55, -0.58, -0.77);
      if (sign < 0) pole.lerp(grip.set(-1, -0.21, 0.42), salute);
      solve(arm, forearm, palm, hand);
      wrist.bone.position.subVectors(wrist.rest, forearm.rest)
        .applyQuaternion(forearm.bone.quaternion).add(forearm.bone.position);
      wrist.bone.quaternion.setFromEuler(rotation.set(0, 0, sign < 0 ? -0.78 * salute : 0))
        .multiply(forearm.bone.quaternion);
    }
    for (const bone of bones) bone.updateMatrixWorld();
  }
  return { root, pose };
}
