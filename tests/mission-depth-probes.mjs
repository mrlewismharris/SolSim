import assert from "node:assert/strict";
import { Box3, PerspectiveCamera, Raycaster, Triangle, Vector3 } from "three";
import { missionNear } from "../src/camera/mission-depth.js";

// Use the production projection and the post-animation, baked meshes.
// Measure depth along the optical axis, including at the edges of the frame.
// Start rays at the lens so geometry lost to near clipping is still detected.
export function probeMissionShot(root, shot, id, label, clearance, aspect = 1.6) {
  const { position, target, up, tangent, range = position.distanceTo(target) } = shot;
  const near = shot.near ?? missionNear(position.length(), shot, id, clearance);
  const camera = new PerspectiveCamera(shot.fov ?? 360 * Math.atan(tangent) / Math.PI,
    aspect, near, shot.far ?? position.length() + 16000);
  camera.position.copy(position);
  camera.up.copy(up);
  camera.lookAt(target);
  camera.updateMatrixWorld();
  const axis = camera.getWorldDirection(new Vector3());
  const surfaces = [];
  root.updateMatrixWorld();
  root.traverseVisible(mesh => {
    if (mesh.isMesh && mesh.material.depthWrite && !mesh.material.isShaderMaterial &&
        !mesh.material.userData.paintedDecal) surfaces.push(mesh);
  });
  const ray = new Raycaster();
  const depth = z => Math.round((new Vector3(0, 0, -z).applyMatrix4(camera.projectionMatrix).z + 1) * .5 * 0xffffff);
  const codes = depth(range) - depth(range - .001);
  assert(near > 0 && near < range && range < camera.far, label);
  if (!shot.ground && !shot.onboard && shot.nearLimit == null && shot.near == null)
    assert(codes >= 3, label + " loses millimetre detail at the subject");
  let samples = 0;
  // Avoid symmetry lines where two triangles legitimately share an edge.
  const columns = [-.78, -.21, .003, .18, .73];
  // On ultrawide monitors a nearby structure may only cross a corner.
  if (aspect > 2) columns.push(-.985, .985);
  for (const x of columns) for (const y of [-.85, -.3, .017, .24, .81]) {
    ray.setFromCamera({ x, y }, camera);
    const [hit, next] = ray.intersectObjects(surfaces, false).filter(({ object, point }) => {
      // Apollo splits imported GLBs at the same station in its colour
      // and shadow shaders. Raycaster sees the discarded copies too.
      const bounds = object.userData.stageBounds;
      if (!bounds) return true;
      const level = object.worldToLocal(point.clone()).y;
      return level >= bounds[0] && level < bounds[1];
    });
    if (!hit) continue;
    samples++;
    const cosine = axis.dot(ray.ray.direction);
    assert(hit.distance * cosine > near, label + " clips foreground at " + [x, y]);
    if (!next || hit.object.material === next.object.material) continue;
    const a = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    const b = next.face.normal.clone().transformDirection(next.object.matrixWorld);
    if (Math.abs(a.dot(b)) > .9999) {
      assert(depth(next.distance * cosine) > depth(hit.distance * cosine),
        label + " has coplanar or unresolved finishes at " + [x, y]);
    }
  }
  return samples;
}

// For coplanar triangles, an edge of either triangle can separate the
// pair. An edge or a point in common is a joint, not overlapping area.
function separated(a, b, normal) {
  return a.some((p, i) => {
    const axis = a[(i + 1) % 3].clone().sub(p).cross(normal).normalize();
    const edge = axis.dot(p);
    const inside = Math.sign(axis.dot(a[(i + 2) % 3]) - edge);
    return b.every(q => inside * (axis.dot(q) - edge) < .00001);
  });
}

export function checkFaces(root, { opposing = true } = {}) {
  const name = mesh => mesh.name || (mesh.parent ? name(mesh.parent) : mesh.type);
  root.updateMatrixWorld();
  const planes = new Map();
  root.traverseVisible(mesh => {
    if (!mesh.isMesh || !mesh.material?.isMeshStandardMaterial || mesh.isInstancedMesh) return;
    const { index, attributes } = mesh.geometry;
    for (let i = 0; i < (index?.count ?? attributes.position.count); i += 3) {
      const p = [0, 1, 2].map(j => new Vector3()
        .fromBufferAttribute(attributes.position, index ? index.getX(i + j) : i + j)
        .applyMatrix4(mesh.matrixWorld));
      const normal = Triangle.getNormal(...p, new Vector3());
      if (!normal.lengthSq()) continue;
      // Include opposing caps inside the baked geometry. Round to the
      // precision of Float32 positions near the 80 m stack station.
      if (opposing && normal.toArray().find(x => Math.abs(x) > .1) < 0) normal.negate();
      const key = [...normal.toArray(), normal.dot(p[0])].map(x => Math.round(x * 1e5)).join();
      if (!planes.has(key)) planes.set(key, []);
      const faces = planes.get(key);
      const box = new Box3().setFromPoints(p).expandByScalar(.000005);
      for (const face of faces) {
        if (!face.box.intersectsBox(box)) continue;
        if (separated(p, face.p, normal) || separated(face.p, p, normal)) continue;
        assert.fail(`Coincident faces on ${name(mesh)} and ${name(face.mesh)} near ${p[0].toArray()}`);
      }
      faces.push({ box, p, mesh });
    }
  });
}
